import type { AIStats, ChatMessage, DataSnapshot } from '../shared/types';

// Admin session token held strictly in JS memory (never localStorage or sessionStorage).
let adminBearerToken: string | null = null;

export function setAdminSessionToken(token: string | null): void {
  adminBearerToken = token;
}

export function getAdminSessionToken(): string | null {
  return adminBearerToken;
}

async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (adminBearerToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${adminBearerToken}`);
  }
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = typeof (data as { error?: string }).error === 'string'
      ? (data as { error: string }).error
      : `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export type StreamReference = {
  type: 'hostel' | 'restaurant' | 'service' | 'ride' | 'event';
  id: string;
  reason: string;
};

export const apiClient = {
  health: () =>
    requestJson<{ ok: boolean; aiProvider: string; aiModel: string; aiConfigured: boolean; timestamp: string }>(
      '/api/health'
    ),

  adminStatus: () =>
    requestJson<{ configured: boolean; source: 'env' | 'claimed' | null; needsFirstRunSetup: boolean }>(
      '/api/auth/admin/status'
    ),

  adminSetup: async (username: string, password: string) => {
    const data = await requestJson<{ token: string; username: string; expiresAt: number }>(
      '/api/auth/admin/setup',
      { method: 'POST', body: JSON.stringify({ username, password }) }
    );
    setAdminSessionToken(data.token);
    return data;
  },

  adminLogin: async (username: string, password: string) => {
    const data = await requestJson<{ token: string; username: string; expiresAt: number }>(
      '/api/auth/admin/login',
      { method: 'POST', body: JSON.stringify({ username, password }) }
    );
    setAdminSessionToken(data.token);
    return data;
  },

  adminMe: () =>
    requestJson<{ authenticated: boolean; username: string; expiresAt: number }>('/api/auth/admin/me'),

  adminLogout: async () => {
    await requestJson<{ ok: boolean }>('/api/auth/admin/logout', { method: 'POST' }).catch(() => null);
    setAdminSessionToken(null);
  },

  getAiStats: () => requestJson<AIStats>('/api/admin/ai-stats'),

  exportBackup: (format: 'json' | 'csv', snapshot: DataSnapshot) =>
    requestJson<{
      filename: string;
      mimeType: string;
      content: string;
      sha256: string;
      exportedAt: string;
      counts: Record<string, number>;
    }>('/api/admin/backup/export', {
      method: 'POST',
      body: JSON.stringify({ format, snapshot }),
    }),

  askAIStream: async (
    params: {
      message: string;
      history: Pick<ChatMessage, 'role' | 'content'>[];
      scope: 'user' | 'admin';
      snapshot: DataSnapshot;
      signal?: AbortSignal;
    },
    callbacks: {
      onDelta: (text: string) => void;
      onReferences: (refs: StreamReference[]) => void;
    }
  ): Promise<void> => {
    const headers = new Headers({ 'Content-Type': 'application/json' });
    if (adminBearerToken) {
      headers.set('Authorization', `Bearer ${adminBearerToken}`);
    }
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers,
      signal: params.signal,
      body: JSON.stringify({
        message: params.message,
        history: params.history,
        scope: params.scope,
        stream: true,
        context: {
          hostels: params.snapshot.hostels,
          restaurants: params.snapshot.restaurants,
          services: params.snapshot.services,
          rides: params.snapshot.rides,
          events: params.snapshot.events,
          reviews: params.snapshot.reviews,
          faqs: params.snapshot.settings.faqs,
        },
      }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      const msg = typeof (data as { error?: string }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed (${res.status})`;
      throw new Error(msg);
    }

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('text/event-stream') || !res.body) {
      const data = (await res.json()) as { reply?: string; references?: StreamReference[] };
      if (data.reply) callbacks.onDelta(data.reply);
      if (Array.isArray(data.references)) callbacks.onReferences(data.references);
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || !line.startsWith('data:')) continue;
        const payloadText = line.slice(5).trim();
        if (!payloadText) continue;
        try {
          const evt = JSON.parse(payloadText) as
            | { type: 'delta'; text: string }
            | { type: 'meta'; references?: StreamReference[] }
            | { type: 'error'; error: string }
            | { type: 'done' };
          if (evt.type === 'delta') {
            callbacks.onDelta(evt.text);
          } else if (evt.type === 'meta' && Array.isArray(evt.references)) {
            callbacks.onReferences(evt.references);
          } else if (evt.type === 'error') {
            throw new Error(evt.error || 'AI streaming failed.');
          }
        } catch (err) {
          if (err instanceof Error && !err.message.includes('JSON')) {
            throw err;
          }
        }
      }
    }
  },
};
