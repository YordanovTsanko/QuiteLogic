/**
 * Управление на съгласието за бисквитки (GDPR / ePrivacy).
 * Изборът се пази в localStorage (strictly necessary — без него не можем да запомним отказа).
 * Незадължителните инструменти се зареждат САМО след изрично съгласие за съответната категория.
 */

export type ConsentCategory = 'necessary' | 'analytics' | 'marketing';

export interface ConsentState {
  necessary: true;
  analytics: boolean;
  marketing: boolean;
  version: number;
  updatedAt: string;
}

const STORAGE_KEY = 'bs_cookie_consent';
const VISITOR_KEY = 'bs_vid';
const EVENT = 'bs:consent-change';
const OPEN_EVENT = 'bs:open-cookie-settings';

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function safeSet(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* частен режим / забранено хранилище */
  }
}
function safeRemove(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

/** Суровият запис (за useSyncExternalStore — стабилна стойност за сравнение). */
export function readConsentRaw(): string | null {
  return typeof window === 'undefined' ? null : safeGet(STORAGE_KEY);
}

export function parseConsent(raw: string | null, currentVersion: number): ConsentState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as ConsentState;
    // При промяна на версията на политиката искаме ново съгласие.
    if (parsed.version !== currentVersion) return null;
    return { ...parsed, necessary: true };
  } catch {
    return null;
  }
}

export function readConsent(currentVersion: number): ConsentState | null {
  return parseConsent(readConsentRaw(), currentVersion);
}

/** Абониране за промени в съгласието (в този таб и в други табове). */
export function subscribeConsent(cb: () => void) {
  const onStorage = (e: StorageEvent) => e.key === STORAGE_KEY && cb();
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener('storage', onStorage);
  };
}

export function saveConsent(
  choice: { analytics: boolean; marketing: boolean },
  version: number,
): ConsentState {
  const state: ConsentState = {
    necessary: true,
    analytics: choice.analytics,
    marketing: choice.marketing,
    version,
    updatedAt: new Date().toISOString(),
  };
  safeSet(STORAGE_KEY, JSON.stringify(state));
  if (!state.analytics) {
    safeRemove(VISITOR_KEY);
    clearCookies(/^(_ga|_gid|_gat)/);
  }
  if (!state.marketing) clearCookies(/^(_gcl|_fbp|_fbc|__gads|__gpi)/);
  window.dispatchEvent(new CustomEvent<ConsentState>(EVENT, { detail: state }));
  return state;
}

export function onConsentChange(fn: (s: ConsentState) => void) {
  const handler = (e: Event) => fn((e as CustomEvent<ConsentState>).detail);
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}

export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onOpenCookieSettings(fn: () => void) {
  window.addEventListener(OPEN_EVENT, fn);
  return () => window.removeEventListener(OPEN_EVENT, fn);
}

/** Анонимен идентификатор за уникални посетители — само при аналитично съгласие. */
export function visitorId(consent: ConsentState | null): string | undefined {
  if (!consent?.analytics) return undefined;
  if (
    navigator.doNotTrack === '1' ||
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl
  )
    return undefined;
  let id = safeGet(VISITOR_KEY);
  if (!id || !/^[a-zA-Z0-9-]{16,64}$/.test(id)) {
    id = crypto.randomUUID();
    safeSet(VISITOR_KEY, id);
  }
  return id;
}

/** При отказ от категория изтриваме бисквитките ѝ (Google Analytics; Google Ads, AdSense и Meta). */
function clearCookies(pattern: RegExp) {
  const names = document.cookie.split(';').map((c) => c.split('=')[0]?.trim() ?? '');
  const host = window.location.hostname;
  const domains = ['', host, `.${host}`, `.${host.split('.').slice(-2).join('.')}`];
  for (const name of names) {
    if (pattern.test(name)) {
      for (const d of domains) {
        document.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ''}`;
      }
    }
  }
}
