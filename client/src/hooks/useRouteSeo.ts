import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { useConsent, useSiteSettings } from '@/app/providers';
import { sendPageView } from '@/services/analytics';
import { visitorId } from '@/services/consent';
import { trackExternalPageView } from '@/services/integrations';
import { publicQueries } from '@/services/public';
import type { PageMeta } from '@/types/api';

function upsertMeta(selector: string, create: () => HTMLElement, attr: string, value: string | undefined) {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!value) {
    el?.remove();
    return;
  }
  if (!el) {
    el = create();
    el.setAttribute('data-seo', '');
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

const metaName = (name: string) => () => {
  const m = document.createElement('meta');
  m.setAttribute('name', name);
  return m;
};
const metaProp = (prop: string) => () => {
  const m = document.createElement('meta');
  m.setAttribute('property', prop);
  return m;
};

/** Прилага метаданните към <head>. Сървърът ги е вградил при първото зареждане; тук ги обновяваме при навигация. */
export function applyMeta(
  meta: Pick<PageMeta, 'title' | 'description' | 'canonical' | 'ogImage' | 'noindex' | 'ogType' | 'jsonLd'>,
) {
  document.title = meta.title;
  upsertMeta('meta[name="description"]', metaName('description'), 'content', meta.description);
  upsertMeta(
    'link[rel="canonical"]',
    () => {
      const l = document.createElement('link');
      l.setAttribute('rel', 'canonical');
      return l;
    },
    'href',
    meta.canonical,
  );
  upsertMeta(
    'meta[name="robots"]',
    metaName('robots'),
    'content',
    meta.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large',
  );
  upsertMeta('meta[property="og:title"]', metaProp('og:title'), 'content', meta.title);
  upsertMeta('meta[property="og:description"]', metaProp('og:description'), 'content', meta.description);
  upsertMeta('meta[property="og:url"]', metaProp('og:url'), 'content', meta.canonical);
  upsertMeta('meta[property="og:image"]', metaProp('og:image'), 'content', meta.ogImage);
  upsertMeta('meta[property="og:type"]', metaProp('og:type'), 'content', meta.ogType);
  upsertMeta('meta[name="twitter:card"]', metaName('twitter:card'), 'content', 'summary_large_image');
  upsertMeta('meta[name="twitter:title"]', metaName('twitter:title'), 'content', meta.title);
  upsertMeta(
    'meta[name="twitter:description"]',
    metaName('twitter:description'),
    'content',
    meta.description,
  );
  upsertMeta('meta[name="twitter:image"]', metaName('twitter:image'), 'content', meta.ogImage);

  let ld = document.getElementById('seo-jsonld');
  if (!ld) {
    ld = document.createElement('script');
    ld.id = 'seo-jsonld';
    ld.setAttribute('type', 'application/ld+json');
    document.head.appendChild(ld);
  }
  ld.textContent = JSON.stringify(meta.jsonLd ?? []);
}

/**
 * Синхронизира SEO метаданните с текущия маршрут (единен източник — /api/v1/seo/meta)
 * и изпраща анонимно посещение към собствената аналитика.
 */
export function useRouteSeo() {
  const { pathname } = useLocation();
  const settings = useSiteSettings();
  const { consent } = useConsent();
  const { data } = useQuery(publicQueries.meta(pathname));

  useEffect(() => {
    if (data) applyMeta(data);
  }, [data]);

  useEffect(() => {
    sendPageView(pathname, visitorId(consent));
    // Външните инструменти получават page view само ако са заредени (т.е. при съгласие).
    const t = setTimeout(() => trackExternalPageView(pathname, document.title), 300);
    return () => clearTimeout(t);
    // consent нарочно не е зависимост — не искаме повторно отчитане при промяна на съгласието.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return { meta: data, settings };
}

/** Резервно заглавие за страници, чиито данни идват от API (докато мета-заявката се зарежда). */
export function useDocumentTitle(title: string | undefined, suffix?: string) {
  useEffect(() => {
    if (title) document.title = suffix ? `${title} | ${suffix}` : title;
  }, [title, suffix]);
}
