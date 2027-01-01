import { ArrowUpRight, Bot, History, Loader2, Send, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { apiClient, type StreamReference } from '../lib/apiClient';
import { saveConversation } from '../lib/firestoreRepo';
import type { AppRoute, ChatMessage, ConversationRecord, DataSnapshot } from '../shared/types';
import { formatCurrencyPKR } from '../shared/validation';

interface AIAssistantProps {
  mode: 'drawer' | 'page';
  scope: 'user' | 'admin';
  snapshot: DataSnapshot;
  userId?: string | null;
  conversations: ConversationRecord[];
  onConversationsChange: (list: ConversationRecord[]) => void;
  initialPrompt?: string;
  onConsumeInitialPrompt?: () => void;
  onNavigate: (route: AppRoute, itemId?: string) => void;
  onClose?: () => void;
}

const USER_SUGGESTIONS = [
  'Show available hostels on Park Road with mess facilities',
  'Compare the cheapest hostels in Hostel City',
  'Which services are listed inside Hostel City?',
  'Show restaurants on Park Road Commercial Strip',
  'Show upcoming approved events on Park Road',
];

const ADMIN_SUGGESTIONS = [
  'Summarize pending events waiting for approval',
  'List all current Park Road hostels and monthly rents',
  'Which service categories are currently covered in Hostel City?',
];

export function AIAssistant({
  mode,
  scope,
  snapshot,
  userId,
  conversations,
  onConversationsChange,
  initialPrompt,
  onConsumeInitialPrompt,
  onNavigate,
  onClose,
}: AIAssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | undefined>(undefined);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      void sendPrompt(initialPrompt.trim());
      onConsumeInitialPrompt?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  const resolveReferenceCard = (type: string, id: string) => {
    if (type === 'hostel') {
      const h = snapshot.hostels.find((x) => x.id === id);
      if (!h) return null;
      return {
        route: 'hostels' as AppRoute,
        title: h.name,
        meta: `${h.sector} · ${formatCurrencyPKR(h.monthlyRent)}/mo · ${h.messAvailable ? 'Mess available' : 'No mess'}`,
      };
    }
    if (type === 'restaurant') {
      const r = snapshot.restaurants.find((x) => x.id === id);
      if (!r) return null;
      return {
        route: 'restaurants' as AppRoute,
        title: r.name,
        meta: `${r.sector} · ${r.cuisine} · Avg ${formatCurrencyPKR(r.averageMealCost)}`,
      };
    }
    if (type === 'service') {
      const s = snapshot.services.find((x) => x.id === id);
      if (!s) return null;
      return {
        route: 'services' as AppRoute,
        title: s.name,
        meta: `${s.category} · ${s.sector} · ${s.priceInfo}`,
      };
    }
    if (type === 'ride') {
      const r = snapshot.rides.find((x) => x.id === id);
      if (!r) return null;
      return {
        route: 'rides' as AppRoute,
        title: `${r.origin} to ${r.destination}`,
        meta: `${r.type === 'offer' ? 'Ride offer' : 'Ride request'} · ${r.travelDate} · ${formatCurrencyPKR(r.contribution)}`,
      };
    }
    if (type === 'event') {
      const e = snapshot.events.find((x) => x.id === id);
      if (!e) return null;
      return {
        route: 'events' as AppRoute,
        title: e.title,
        meta: `${e.category} · ${e.eventDate} · ${e.entryFeeType}`,
      };
    }
    return null;
  };

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || inFlightRef.current) return;

    inFlightRef.current = true;
    setError(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    const assistantMsgId = `a-${Date.now() + 1}`;
    const placeholderMsg: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
      references: [],
    };

    const priorHistory = messages.slice(-4).map((m) => ({ role: m.role, content: m.content }));
    const nextHistory = [...messages, userMsg];
    setMessages([...nextHistory, placeholderMsg]);
    setInput('');
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    let accumulated = '';
    let receivedRefs: StreamReference[] = [];

    try {
      await apiClient.askAIStream(
        {
          message: trimmed,
          history: priorHistory,
          scope,
          snapshot,
          signal: controller.signal,
        },
        {
          onDelta: (chunk) => {
            accumulated += chunk;
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantMsgId ? { ...m, content: accumulated } : m))
            );
          },
          onReferences: (refs) => {
            receivedRefs = refs;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      references: refs.map((ref) => ({
                        ...ref,
                        label: resolveReferenceCard(ref.type, ref.id)?.title || ref.id,
                      })),
                    }
                  : m
              )
            );
          },
        }
      );

      const finalAssistantMsg: ChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        content: accumulated || 'Sorry, this information is currently not available in Hostel City.',
        timestamp: new Date().toISOString(),
        references: receivedRefs.map((ref) => ({
          ...ref,
          label: resolveReferenceCard(ref.type, ref.id)?.title || ref.id,
        })),
      };
      const updatedMessages = [...nextHistory, finalAssistantMsg];
      setMessages(updatedMessages);

      if (userId) {
        const title = (updatedMessages[0]?.content || 'Conversation').slice(0, 80);
        try {
          const savedId = await saveConversation(
            { userId, scope, title, messages: updatedMessages },
            activeConvId
          );
          if (savedId) {
            setActiveConvId(savedId);
            const record: ConversationRecord = { id: savedId, userId, scope, title, messages: updatedMessages };
            const others = conversations.filter((c) => c.id !== savedId);
            onConversationsChange([record, ...others].slice(0, 20));
          }
        } catch {
          // Keep chat usable if history persistence fails
        }
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => !(m.id === assistantMsgId && !m.content)));
      if (!(err instanceof Error && err.name === 'AbortError')) {
        setError(err instanceof Error ? err.message : 'Unable to reach the Hostel City AI Guide.');
      }
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  };

  const suggestions = scope === 'admin' ? ADMIN_SUGGESTIONS : USER_SUGGESTIONS;

  const content = (
    <div
      className={`flex flex-col bg-white dark:bg-[#181B1F] ${
        mode === 'drawer'
          ? 'h-full w-full max-w-md border-l border-[#E5E5E5] dark:border-[#2C323B] shadow-2xl'
          : 'w-full min-h-[calc(100vh-14rem)] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#E5E5E5] dark:border-[#2C323B] bg-white dark:bg-[#181B1F]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#111827] text-white dark:bg-[#F4F4F5] dark:text-[#111315] flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#0A0A0A] dark:text-[#F4F4F5] truncate">
              {scope === 'admin' ? 'Admin AI Assistant' : 'Hostel City AI Guide'}
            </h2>
            <p className="text-[11px] text-[#525252] dark:text-[#9CA3AF] truncate">
              {scope === 'admin'
                ? 'Authorized live Park Road view'
                : 'Park Road, Islamabad · Live verified records'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {userId && (
            <button
              type="button"
              onClick={() => setShowHistory((s) => !s)}
              className="p-2 rounded-lg text-[#525252] dark:text-[#9CA3AF] hover:bg-[#FAFAFA] dark:hover:bg-[#20242A] hover:text-[#0A0A0A] dark:hover:text-[#F4F4F5] transition-colors"
              aria-label="Toggle saved conversations"
              title="Saved conversations"
            >
              <History className="w-4 h-4" />
            </button>
          )}
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                abortRef.current?.abort();
                setMessages([]);
                setActiveConvId(undefined);
                setError(null);
              }}
              className="p-2 rounded-lg text-[#525252] dark:text-[#9CA3AF] hover:bg-[#FAFAFA] dark:hover:bg-[#20242A] hover:text-[#0A0A0A] dark:hover:text-[#F4F4F5] transition-colors"
              aria-label="Clear current chat"
              title="New conversation"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          {mode === 'drawer' && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-[#525252] dark:text-[#9CA3AF] hover:bg-[#FAFAFA] dark:hover:bg-[#20242A] hover:text-[#0A0A0A] dark:hover:text-[#F4F4F5] transition-colors"
              aria-label="Close AI Guide"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Saved History Selector */}
      {showHistory && userId && (
        <div className="border-b border-[#E5E5E5] dark:border-[#2C323B] bg-[#FAFAFA] dark:bg-[#20242A] px-4 py-2.5 max-h-44 overflow-y-auto themed-scroll">
          <p className="text-[11px] font-medium text-[#525252] dark:text-[#9CA3AF] mb-1.5">Saved conversations</p>
          {conversations.filter((c) => c.scope === scope).length === 0 ? (
            <p className="text-xs text-[#525252] dark:text-[#9CA3AF]">No saved conversations yet.</p>
          ) : (
            <div className="space-y-1">
              {conversations
                .filter((c) => c.scope === scope)
                .map((conv) => (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      setMessages(conv.messages);
                      setActiveConvId(conv.id);
                      setShowHistory(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-md text-xs text-[#303030] dark:text-[#CBD5E1] hover:bg-white dark:hover:bg-[#181B1F] border border-transparent hover:border-[#E5E5E5] dark:hover:border-[#2C323B] truncate"
                  >
                    {conv.title}
                  </button>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto themed-scroll px-4 py-3.5 space-y-3.5">
        {messages.length === 0 ? (
          <div className="space-y-3.5">
            <div className="bg-[#FAFAFA] dark:bg-[#20242A] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg p-3.5">
              <p className="text-sm font-medium text-[#0A0A0A] dark:text-[#F4F4F5]">Ask about Hostel City (Park Road)</p>
              <p className="mt-1 text-xs text-[#525252] dark:text-[#9CA3AF] leading-relaxed">
                Fast, grounded answers covering only Park Road hostels, services, restaurants, approved events, and ride-sharing links.
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-[#525252] dark:text-[#9CA3AF] mb-2">Suggested questions</p>
              <div className="grid grid-cols-1 gap-1.5">
                {suggestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendPrompt(q)}
                    className="text-left text-xs text-[#303030] dark:text-[#CBD5E1] bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg px-3 py-2 hover:border-[#111827] dark:hover:border-[#CBD5E1] hover:text-[#0A0A0A] dark:hover:text-[#F4F4F5] transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[90%] rounded-lg px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#111827] text-white dark:bg-[#F4F4F5] dark:text-[#111315]'
                    : 'bg-[#FAFAFA] dark:bg-[#20242A] border border-[#E5E5E5] dark:border-[#2C323B] text-[#0A0A0A] dark:text-[#F4F4F5]'
                }`}
              >
                {msg.content || (
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#525252] dark:text-[#9CA3AF]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Checking Hostel City records...
                  </span>
                )}
              </div>

              {msg.references && msg.references.length > 0 && (
                <div className="mt-2 w-full max-w-[95%] grid grid-cols-1 gap-1.5">
                  {msg.references.map((ref) => {
                    const card = resolveReferenceCard(ref.type, ref.id);
                    if (!card) return null;
                    return (
                      <button
                        key={`${ref.type}-${ref.id}`}
                        type="button"
                        onClick={() => {
                          onNavigate(card.route, ref.id);
                          if (mode === 'drawer') onClose?.();
                        }}
                        className="w-full text-left bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg px-3 py-2 hover:border-[#111827] dark:hover:border-[#CBD5E1] transition-colors flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#0A0A0A] dark:text-[#F4F4F5] truncate">{card.title}</p>
                          <p className="text-[11px] text-[#525252] dark:text-[#9CA3AF] truncate tabular-nums">{card.meta}</p>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-[#525252] dark:text-[#9CA3AF] shrink-0" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))
        )}

        {error && (
          <div
            role="alert"
            className="text-xs text-[#B91C1C] dark:text-[#F87171] bg-white dark:bg-[#20242A] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg px-3 py-2.5"
          >
            {error}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendPrompt(input);
        }}
        className="p-3 border-t border-[#E5E5E5] dark:border-[#2C323B] bg-white dark:bg-[#181B1F] flex items-center gap-2"
      >
        <label htmlFor={`ai-input-${mode}-${scope}`} className="sr-only">
          Ask Hostel City AI Guide
        </label>
        <input
          id={`ai-input-${mode}-${scope}`}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about Park Road hostels, services, food, or events..."
          className="flex-1 min-w-0 border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg px-3 py-2 text-sm text-[#0A0A0A] dark:text-[#F4F4F5] placeholder:text-[#737373] dark:placeholder:text-[#9CA3AF] bg-[#FAFAFA] dark:bg-[#20242A] focus:bg-white dark:focus:bg-[#181B1F] focus:border-[#111827] dark:focus:border-[#CBD5E1] outline-none"
          maxLength={600}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#111827] text-white dark:bg-[#F4F4F5] dark:text-[#111315] hover:bg-[#1F2937] dark:hover:bg-[#E5E7EB] disabled:opacity-40 transition-colors shrink-0"
          aria-label="Send message"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );

  if (mode === 'drawer') {
    return (
      <div
        className="fixed inset-0 z-50 flex justify-end bg-black/40 dark:bg-black/60"
        role="dialog"
        aria-modal="true"
        aria-label="Hostel City AI Guide"
        onClick={onClose}
      >
        <div className="h-full w-full max-w-md" onClick={(e) => e.stopPropagation()}>
          {content}
        </div>
      </div>
    );
  }

  return content;
}
