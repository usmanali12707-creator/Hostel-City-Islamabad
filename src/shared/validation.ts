// Validation constants kept strictly synchronized with firebase-blueprint.json and firestore.rules.
export const FIELD_LIMITS = {
  idMax: 128,
  nameMax: 120,
  titleMax: 140,
  sectorMax: 80,
  addressMax: 240,
  contactMax: 120,
  urlMax: 400,
  descriptionMax: 1200,
  commentMax: 800,
  shortTextMax: 100,
  arrayMax: 12,
  messagesMax: 40,
  faqMax: 15,
} as const;

export const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_REGEX = /^\d{2}:\d{2}$/;

export function sanitizeText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function isSafeHttpUrl(url: string): boolean {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function buildMapsSearchUrl(address: string, sector?: string): string {
  const query = [address, sector, 'Islamabad, Pakistan'].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function formatCurrencyPKR(amount: number): string {
  return `Rs. ${Math.max(0, Math.round(amount)).toLocaleString('en-PK')}`;
}

export const HOSTEL_CITY_AREA = 'Hostel City (Park Road)';

export function isHostelCitySector(sector?: string): boolean {
  return Boolean(sector && sector.toLowerCase().includes('hostel city'));
}

export function isParkRoadArea(sector?: string, address?: string): boolean {
  const combined = `${sector ?? ''} ${address ?? ''}`.toLowerCase();
  return combined.includes('hostel city') || combined.includes('park road');
}

export function truncateArray<T>(items: T[], max = FIELD_LIMITS.arrayMax): T[] {
  return items.slice(0, max);
}

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_REGEX = /^[+]?[0-9\s\-()]{7,20}$/;

export function parseEmailOrPhone(raw: string): {
  valid: boolean;
  contactType: 'email' | 'phone' | null;
  value: string;
} {
  const value = raw.trim().slice(0, 160);
  if (!value) return { valid: false, contactType: null, value: '' };
  if (value.includes('@')) {
    return {
      valid: value.length <= 160 && EMAIL_REGEX.test(value),
      contactType: 'email',
      value,
    };
  }
  const digits = value.replace(/\D/g, '');
  return {
    valid: digits.length >= 7 && digits.length <= 15 && PHONE_REGEX.test(value),
    contactType: 'phone',
    value,
  };
}
