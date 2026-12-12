import { api } from './api';

/**
 * Собствена лека аналитика. Без бисквитки, без fingerprinting, без IP.
 * visitorId се подава само при аналитично съгласие (вж. consent.ts).
 */

let entrySent = false;

type PageType = 'home' | 'service' | 'project' | 'blog' | 'page' | 'contact' | 'legal' | 'other';

export function classifyPath(path: string): { pageType: PageType; refSlug?: string } {
  if (path === '/') return { pageType: 'home' };
  const m = /^\/(services|projects|blog)\/([a-z0-9-]+)$/.exec(path);
  if (m)
    return {
      pageType: m[1] === 'services' ? 'service' : m[1] === 'projects' ? 'project' : 'blog',
      refSlug: m[2],
    };
  if (path === '/contact') return { pageType: 'contact' };
  if (['/privacy-policy', '/cookie-policy', '/terms'].includes(path)) return { pageType: 'legal' };
  return { pageType: 'page' };
}

function utm() {
  const p = new URLSearchParams(window.location.search);
  const clean = (v: string | null, max: number) =>
    v ? v.replace(/[^\p{L}\p{N}_\-.+ ]/gu, '').slice(0, max) || undefined : undefined;
  return {
    utmSource: clean(p.get('utm_source'), 100),
    utmMedium: clean(p.get('utm_medium'), 100),
    utmCampaign: clean(p.get('utm_campaign'), 150),
  };
}

export function sendPageView(path: string, vid?: string) {
  if (path.startsWith('/admin')) return;
  const isEntry = !entrySent;
  entrySent = true;
  const { pageType, refSlug } = classifyPath(path);
  void api('/analytics/pageview', {
    method: 'POST',
    keepalive: true,
    body: {
      path,
      pageType,
      refSlug,
      isEntry,
      referrer: isEntry && document.referrer ? document.referrer.slice(0, 500) : undefined,
      ...(isEntry ? utm() : {}),
      visitorId: vid,
    },
  }).catch(() => undefined);
}

export type TrackedEvent = 'cta_click' | 'phone_click' | 'email_click' | 'project_open' | 'service_open';

export function sendEvent(name: TrackedEvent, label?: string, vid?: string) {
  void api('/analytics/event', {
    method: 'POST',
    keepalive: true,
    body: { name, label: label?.slice(0, 120), path: window.location.pathname.slice(0, 300), visitorId: vid },
  }).catch(() => undefined);
}

/** Първоначален източник на посещението — запазва се за формата за запитване (само в паметта). */
export const landing = {
  path: typeof window !== 'undefined' ? window.location.pathname : '/',
  referrer: typeof document !== 'undefined' ? document.referrer : '',
  ...(typeof window !== 'undefined' ? utm() : {}),
};
