import { getEnv, type Env } from '../config/env.js';
import { isDatabaseReady } from '../config/db.js';
import { logger } from '../config/logger.js';
import { SiteSettings, type SiteSettingsAttrs } from '../models/SiteSettings.js';

export interface AdSlotConfig {
  key: string;
  placement: string;
  provider: 'adsense' | 'custom' | 'partner';
  enabled: boolean;
  adsenseSlotId?: string;
  imageUrl?: string;
  linkUrl?: string;
  alt?: string;
  label?: string;
}

/** Ефективни настройки: стойностите от администраторския панел имат приоритет пред env. */
export interface EffectiveSettings {
  appName: string;
  appUrl: string;
  company: {
    name: string;
    legalName?: string;
    eik?: string;
    vatNumber?: string;
    address?: string;
    city?: string;
    country: string;
    email?: string;
    phone?: string;
    workingHours?: string;
    description: string;
  };
  social: { facebook?: string; instagram?: string; linkedin?: string; youtube?: string };
  seo: {
    defaultTitle: string;
    titleSuffix: string;
    defaultDescription: string;
    defaultOgImage: string;
    pages: Record<string, { title?: string; description?: string; ogImage?: string }>;
  };
  integrations: {
    googleAnalyticsId?: string;
    googleTagManagerId?: string;
    googleAdsId?: string;
    googleAdsConversionLabel?: string;
    metaPixelId?: string;
    googleSiteVerification?: string;
    bingSiteVerification?: string;
  };
  ads: { enabled: boolean; adsenseClientId?: string; slots: AdSlotConfig[] };
  captcha: { enabled: boolean; provider: Env['CAPTCHA_PROVIDER']; siteKey?: string };
  cookieConsentVersion: number;
}

const pick = (...values: (string | null | undefined)[]): string | undefined => {
  for (const v of values) if (typeof v === 'string' && v.trim() !== '') return v.trim();
  return undefined;
};

export const DEFAULT_DESCRIPTION =
  'Дигитално и софтуерно студио: изработка на уебсайтове, онлайн магазини, уеб приложения, CRM системи, системи за резервации и мобилни приложения.';

export function buildEffectiveSettings(env: Env, doc: Partial<SiteSettingsAttrs> | null): EffectiveSettings {
  const c = doc?.company ?? {};
  const s = doc?.social ?? {};
  const seo = doc?.seo;
  const i = doc?.integrations ?? {};
  const ads = doc?.ads;
  const companyName = pick(c.name, env.COMPANY_NAME, env.APP_NAME) ?? 'Quiet Logic';

  const pagesRaw = seo?.pages as unknown;
  const pages: EffectiveSettings['seo']['pages'] = {};
  if (pagesRaw instanceof Map) {
    for (const [k, v] of pagesRaw) pages[k] = { ...(v as object) };
  } else if (pagesRaw && typeof pagesRaw === 'object') {
    Object.assign(pages, pagesRaw);
  }

  return {
    appName: env.APP_NAME,
    appUrl: env.APP_URL.replace(/\/$/, ''),
    company: {
      name: companyName,
      legalName: pick(c.legalName, env.COMPANY_LEGAL_NAME),
      eik: pick(c.eik, env.COMPANY_EIK),
      vatNumber: pick(c.vatNumber, env.COMPANY_VAT_NUMBER),
      address: pick(c.address, env.COMPANY_ADDRESS),
      city: pick(c.city, env.COMPANY_CITY),
      country: pick(c.country, env.COMPANY_COUNTRY) ?? 'България',
      email: pick(c.email, env.COMPANY_EMAIL),
      phone: pick(c.phone, env.COMPANY_PHONE),
      workingHours: pick(c.workingHours, env.COMPANY_WORKING_HOURS),
      description: pick(c.description) ?? DEFAULT_DESCRIPTION,
    },
    social: {
      facebook: pick(s.facebook, env.COMPANY_FACEBOOK_URL),
      instagram: pick(s.instagram, env.COMPANY_INSTAGRAM_URL),
      linkedin: pick(s.linkedin, env.COMPANY_LINKEDIN_URL),
      youtube: pick(s.youtube, env.COMPANY_YOUTUBE_URL),
    },
    seo: {
      defaultTitle: pick(seo?.defaultTitle) ?? `${companyName} — уебсайтове, онлайн магазини и софтуер`,
      titleSuffix: pick(seo?.titleSuffix) ?? companyName,
      defaultDescription: pick(seo?.defaultDescription) ?? DEFAULT_DESCRIPTION,
      defaultOgImage: pick(seo?.defaultOgImage) ?? '/images/og/og-default.png',
      pages,
    },
    integrations: {
      googleAnalyticsId: pick(i.googleAnalyticsId, env.GOOGLE_ANALYTICS_ID),
      googleTagManagerId: pick(i.googleTagManagerId, env.GOOGLE_TAG_MANAGER_ID),
      googleAdsId: pick(i.googleAdsId, env.GOOGLE_ADS_ID),
      googleAdsConversionLabel: pick(i.googleAdsConversionLabel, env.GOOGLE_ADS_CONVERSION_LABEL),
      metaPixelId: pick(i.metaPixelId, env.META_PIXEL_ID),
      googleSiteVerification: pick(i.googleSiteVerification, env.GOOGLE_SITE_VERIFICATION),
      bingSiteVerification: pick(i.bingSiteVerification, env.BING_SITE_VERIFICATION),
    },
    ads: {
      enabled: typeof ads?.enabled === 'boolean' ? ads.enabled : env.ADS_ENABLED,
      adsenseClientId: pick(ads?.adsenseClientId, env.ADSENSE_CLIENT_ID),
      slots: (ads?.slots ?? []).map((slot) => ({
        key: slot.key,
        placement: slot.placement,
        provider: (slot.provider ?? 'adsense') as AdSlotConfig['provider'],
        enabled: Boolean(slot.enabled),
        adsenseSlotId: slot.adsenseSlotId ?? undefined,
        imageUrl: slot.imageUrl ?? undefined,
        linkUrl: slot.linkUrl ?? undefined,
        alt: slot.alt ?? undefined,
        label: slot.label ?? undefined,
      })),
    },
    captcha: {
      enabled: env.CAPTCHA_ENABLED && Boolean(env.CAPTCHA_SITE_KEY && env.CAPTCHA_SECRET_KEY),
      provider: env.CAPTCHA_PROVIDER,
      siteKey: env.CAPTCHA_SITE_KEY,
    },
    cookieConsentVersion: env.COOKIE_CONSENT_VERSION,
  };
}

const CACHE_MS = 30_000;
let cache: { value: EffectiveSettings; at: number } | undefined;

export async function getSettings(): Promise<EffectiveSettings> {
  const env = getEnv();
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.value;
  let doc: Partial<SiteSettingsAttrs> | null = null;
  if (isDatabaseReady()) {
    try {
      doc = await SiteSettings.findOne({ key: 'main' }).lean<SiteSettingsAttrs>();
    } catch (err) {
      logger.warn({ err: (err as Error).message }, 'Настройките не можаха да се заредят от базата');
    }
  }
  const value = buildEffectiveSettings(env, doc);
  cache = { value, at: Date.now() };
  return value;
}

/** Синхронен достъп до последните заредени настройки (за CSP). */
export function getCachedSettings(): EffectiveSettings {
  return cache?.value ?? buildEffectiveSettings(getEnv(), null);
}

export function invalidateSettingsCache(): void {
  cache = undefined;
}

/** Публична част — без нищо чувствително. */
export function publicSettings(s: EffectiveSettings) {
  return {
    appUrl: s.appUrl,
    company: s.company,
    social: s.social,
    seo: {
      titleSuffix: s.seo.titleSuffix,
      defaultDescription: s.seo.defaultDescription,
      defaultOgImage: s.seo.defaultOgImage,
    },
    integrations: {
      googleAnalyticsId: s.integrations.googleAnalyticsId,
      googleTagManagerId: s.integrations.googleTagManagerId,
      googleAdsId: s.integrations.googleAdsId,
      googleAdsConversionLabel: s.integrations.googleAdsConversionLabel,
      metaPixelId: s.integrations.metaPixelId,
    },
    ads: {
      enabled: s.ads.enabled,
      adsenseClientId: s.ads.enabled ? s.ads.adsenseClientId : undefined,
      slots: s.ads.enabled ? s.ads.slots.filter((slot) => slot.enabled) : [],
    },
    captcha: s.captcha,
    cookieConsentVersion: s.cookieConsentVersion,
  };
}
