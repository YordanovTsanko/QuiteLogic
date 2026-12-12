import type { PublicSettings } from '@/types/api';
import type { ConsentState } from './consent';

/**
 * Зареждане на външните маркетингови/аналитични инструменти.
 * Нищо не се зарежда преди изрично съгласие за съответната категория.
 * Google Consent Mode v2 е включен с „denied“ по подразбиране.
 */

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
    fbq?: ((...args: unknown[]) => void) & {
      callMethod?: unknown;
      queue?: unknown[];
      loaded?: boolean;
      version?: string;
      push?: unknown;
    };
    _fbq?: unknown;
    adsbygoogle?: unknown[];
  }
}

const loaded = new Set<string>();

function loadScript(id: string, src: string, attrs: Record<string, string> = {}) {
  if (loaded.has(id) || document.getElementById(id)) return;
  const s = document.createElement('script');
  s.id = id;
  s.async = true;
  s.src = src;
  for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v);
  document.head.appendChild(s);
  loaded.add(id);
}

function ensureGtag() {
  window.dataLayer = window.dataLayer ?? [];
  if (!window.gtag) {
    window.gtag = function gtag(...args: unknown[]) {
      // gtag изисква обекта arguments, а не масив.
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
      void args;
    };
    window.gtag('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
      wait_for_update: 500,
    });
  }
}

export function applyIntegrations(settings: PublicSettings, consent: ConsentState | null) {
  const i = settings.integrations ?? {};
  const analytics = Boolean(consent?.analytics);
  const marketing = Boolean(consent?.marketing);

  if (i.googleAnalyticsId || i.googleAdsId || i.googleTagManagerId) {
    if (!analytics && !marketing) {
      // Ако вече са заредени и съгласието е оттеглено — обновяваме Consent Mode.
      window.gtag?.('consent', 'update', {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
      return;
    }
    ensureGtag();
    window.gtag?.('consent', 'update', {
      analytics_storage: analytics ? 'granted' : 'denied',
      ad_storage: marketing ? 'granted' : 'denied',
      ad_user_data: marketing ? 'granted' : 'denied',
      ad_personalization: marketing ? 'granted' : 'denied',
    });

    if (i.googleTagManagerId && (analytics || marketing)) {
      window.dataLayer?.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      loadScript(
        'gtm',
        `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(i.googleTagManagerId)}`,
      );
    }
    const tagId = (analytics && i.googleAnalyticsId) || (marketing && i.googleAdsId) || undefined;
    if (tagId) {
      loadScript('gtag', `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tagId)}`);
      window.gtag?.('js', new Date());
      if (analytics && i.googleAnalyticsId)
        window.gtag?.('config', i.googleAnalyticsId, { anonymize_ip: true, send_page_view: false });
      if (marketing && i.googleAdsId) window.gtag?.('config', i.googleAdsId);
    }
  }

  if (i.metaPixelId && marketing && !window.fbq) {
    const fbq = function fbq(...args: unknown[]) {
      const self = fbq as unknown as { callMethod?: (...a: unknown[]) => void; queue: unknown[] };
      if (self.callMethod) self.callMethod(...args);
      else self.queue.push(args);
    } as unknown as NonNullable<Window['fbq']>;
    fbq.queue = [];
    fbq.loaded = true;
    fbq.version = '2.0';
    window.fbq = fbq;
    window._fbq = fbq;
    loadScript('meta-pixel', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', i.metaPixelId);
    window.fbq('track', 'PageView');
  } else if (i.metaPixelId && window.fbq) {
    window.fbq('consent', marketing ? 'grant' : 'revoke');
  }
}

/** Изпраща page view към GA4 (ако е позволено). */
export function trackExternalPageView(path: string, title: string) {
  window.gtag?.('event', 'page_view', {
    page_path: path,
    page_title: title,
    page_location: window.location.href,
  });
  window.fbq?.('track', 'PageView');
}

/** Конверсия при изпратено запитване (Google Ads + Meta Lead + GA4 събитие). */
export function trackConversion(settings: PublicSettings | undefined) {
  window.gtag?.('event', 'generate_lead', { currency: 'EUR' });
  const ads = settings?.integrations;
  if (ads?.googleAdsId && ads.googleAdsConversionLabel) {
    window.gtag?.('event', 'conversion', { send_to: `${ads.googleAdsId}/${ads.googleAdsConversionLabel}` });
  }
  window.fbq?.('track', 'Lead');
}

export function loadAdsense(clientId: string) {
  loadScript(
    'adsense',
    `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`,
    {
      crossorigin: 'anonymous',
    },
  );
}
