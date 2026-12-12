import { useEffect, useRef, useState } from 'react';
import { useConsent, useSiteSettings } from '@/app/providers';
import { env } from '@/config/site';
import { loadAdsense } from '@/services/integrations';
import { cn } from '@/utils/cn';

export type AdPlacement =
  'blog_post_top' | 'blog_post_middle' | 'blog_post_bottom' | 'blog_list' | 'info_sidebar';

/**
 * Модулно рекламно място. Правила:
 *  - По подразбиране рекламите са изключени (ADS_ENABLED=false / настройка в админ панела).
 *  - Използва се само в блог и информационни страници — никога в hero, форми или админ панела.
 *  - AdSense (с tracking) се зарежда само след маркетингово съгласие.
 *  - Lazy loading: слотът се активира едва когато наближи екрана; запазена височина срещу CLS.
 *  - Винаги е ясно обозначено като „Реклама“.
 */
export function AdSlot({ placement, className }: { placement: AdPlacement; className?: string }) {
  const settings = useSiteSettings();
  const { consent } = useConsent();
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  const slot = settings?.ads.enabled
    ? settings.ads.slots.find((s) => s.placement === placement && s.enabled)
    : undefined;

  useEffect(() => {
    if (!ref.current || visible) return;
    const io = new IntersectionObserver(([e]) => e?.isIntersecting && setVisible(true), {
      rootMargin: '300px',
    });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [visible, slot]);

  const canAdsense =
    slot?.provider === 'adsense' &&
    Boolean(settings?.ads.adsenseClientId && slot.adsenseSlotId) &&
    Boolean(consent?.marketing);

  useEffect(() => {
    if (!visible || !canAdsense || !settings?.ads.adsenseClientId) return;
    loadAdsense(settings.ads.adsenseClientId);
    try {
      (window.adsbygoogle = window.adsbygoogle ?? []).push({});
    } catch {
      /* AdSense не е готов — ще се опита при следващо зареждане */
    }
  }, [visible, canAdsense, settings?.ads.adsenseClientId]);

  // Development placeholder, когато рекламите не са конфигурирани.
  if (!slot) {
    if (!env.showAdPlaceholders) return null;
    return (
      <div
        className={cn(
          'my-10 grid min-h-[90px] place-items-center rounded-2xl border border-dashed border-white/15 text-xs font-bold tracking-wider text-fg-dim uppercase',
          className,
        )}
        aria-hidden
      >
        Рекламно място · {placement} · само в development
      </div>
    );
  }

  // AdSense без маркетингово съгласие → нищо (не зареждаме tracking реклами).
  if (slot.provider === 'adsense' && !canAdsense) return null;

  return (
    <aside ref={ref} aria-label="Реклама" className={cn('my-10', className)}>
      <p className="mb-2 text-[0.7rem] font-bold tracking-[0.18em] text-fg-dim uppercase">
        {slot.label || 'Реклама'}
      </p>
      <div className="min-h-[100px] overflow-hidden rounded-2xl border border-white/[0.06] bg-ink-800/50">
        {visible && slot.provider === 'adsense' && (
          <ins
            className="adsbygoogle block"
            style={{ display: 'block' }}
            data-ad-client={settings?.ads.adsenseClientId}
            data-ad-slot={slot.adsenseSlotId}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        )}
        {visible && slot.provider !== 'adsense' && slot.imageUrl && slot.linkUrl && (
          <a
            href={slot.linkUrl}
            target="_blank"
            rel={slot.provider === 'partner' ? 'sponsored noopener noreferrer' : 'noopener noreferrer'}
            className="block"
          >
            <img src={slot.imageUrl} alt={slot.alt ?? 'Реклама'} loading="lazy" className="h-auto w-full" />
          </a>
        )}
      </div>
    </aside>
  );
}
