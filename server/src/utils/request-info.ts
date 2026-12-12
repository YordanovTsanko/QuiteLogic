export type DeviceType = 'desktop' | 'mobile' | 'tablet' | 'bot' | 'unknown';

const BOT_RE =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|headless|lighthouse|pagespeed|preview|monitor|curl|wget|python-requests|axios|node-fetch|go-http-client/i;

/** Груба класификация по User-Agent без fingerprinting и без външни библиотеки. */
export function detectDevice(userAgent: string | undefined): DeviceType {
  if (!userAgent) return 'unknown';
  if (BOT_RE.test(userAgent)) return 'bot';
  if (/ipad|tablet|kindle|silk|playbook|(android(?!.*mobile))/i.test(userAgent)) return 'tablet';
  if (/mobi|iphone|ipod|android|windows phone|blackberry|opera mini/i.test(userAgent)) return 'mobile';
  return 'desktop';
}

export type TrafficSource = 'direct' | 'search' | 'social' | 'referral' | 'campaign' | 'internal';

const SEARCH = [
  'google.',
  'bing.com',
  'duckduckgo.com',
  'yahoo.',
  'yandex.',
  'ecosia.org',
  'search.brave.com',
  'startpage.com',
];
const SOCIAL = [
  'facebook.com',
  'fb.com',
  'instagram.com',
  'linkedin.com',
  'lnkd.in',
  't.co',
  'twitter.com',
  'x.com',
  'youtube.com',
  'tiktok.com',
  'pinterest.',
  'reddit.com',
  'viber.com',
  'messenger.com',
];

export function referrerHost(referrer: string | undefined | null): string | undefined {
  if (!referrer) return undefined;
  try {
    const host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, '');
    return host || undefined;
  } catch {
    return undefined;
  }
}

export function classifySource(opts: {
  referrerHost?: string;
  ownHosts: string[];
  utmSource?: string;
  utmMedium?: string;
}): TrafficSource {
  if (opts.utmSource || opts.utmMedium) return 'campaign';
  const host = opts.referrerHost;
  if (!host) return 'direct';
  if (opts.ownHosts.some((h) => host === h || host.endsWith(`.${h}`))) return 'internal';
  if (SEARCH.some((s) => host.includes(s))) return 'search';
  if (SOCIAL.some((s) => host === s || host.endsWith(`.${s}`) || host.includes(s))) return 'social';
  return 'referral';
}
