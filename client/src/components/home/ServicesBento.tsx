import { ArrowUpRight } from 'lucide-react';
import { useInView } from 'motion/react';
import { useRef } from 'react';
import { Link } from 'react-router';
import { CardFx, FxLayer } from '@/components/effects/CardFx';
import { PromoCard } from '@/components/home/PromoCard';
import { ServiceVisual } from '@/components/home/ServiceVisuals';
import { Icon } from '@/components/ui/Icon';
import { Reveal } from '@/components/ui/misc';
import { sendEvent } from '@/services/analytics';
import type { ServiceSummary } from '@/types/api';
import { cn } from '@/utils/cn';

type Size = 'hero' | 'wide' | 'small';

/** Подредба при 4 колони: голяма карта 2×2, широки 2×1 и малки 1×1 — запълва 4 реда без дупки. */
const LAYOUT: Size[] = ['hero', 'wide', 'small', 'small', 'wide', 'small', 'small', 'wide'];
const SPAN: Record<Size, string> = {
  hero: 'md:col-span-2 lg:row-span-2',
  wide: 'md:col-span-2',
  small: '',
};
const CELLS: Record<Size, number> = { hero: 4, wide: 2, small: 1 };

/** Последната карта запълва остатъка от реда при всякакъв брой услуги. */
function moreTileSpan(count: number): string {
  const used = LAYOUT.slice(0, count);
  const cells = used.reduce((sum, s) => sum + CELLS[s], 0);
  const lg = ['lg:col-span-4', 'lg:col-span-3', 'lg:col-span-2', 'lg:col-span-1'][cells % 4]!;
  const md = used.filter((s) => s === 'small').length % 2 === 0 ? 'md:col-span-2' : 'md:col-span-1';
  return `${md} ${lg}`;
}

function ServiceTile({ service, index, size }: { service: ServiceSummary; index: number; size: Size }) {
  const wide = size === 'wide';
  const hero = size === 'hero';
  return (
    <Link
      to={`/services/${service.slug}`}
      onClick={() => sendEvent('service_open', service.slug)}
      className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-b from-ink-800 to-ink-850 p-5 transition-[border-color,box-shadow] duration-500 hover:border-brand/40 hover:shadow-glow sm:p-7"
    >
      <span
        className="pointer-events-none absolute -top-28 -right-20 size-64 rounded-full bg-brand/15 blur-3xl transition-colors duration-700 group-hover:bg-magenta/25"
        aria-hidden
      />
      <FxLayer />
      <div className="relative flex items-center justify-between gap-4">
        <span
          className={cn(
            'grid size-12 place-items-center rounded-2xl text-white transition-transform duration-500 group-hover:scale-105',
            hero
              ? 'bg-gradient-to-br from-brand to-electric shadow-glow'
              : 'border border-white/10 bg-gradient-to-br from-brand/35 via-brand/10 to-electric/25',
          )}
        >
          <Icon name={service.icon} className="size-5.5" />
        </span>
        <span className="font-mono text-base font-bold text-fg-dim transition-colors duration-500 group-hover:text-magenta">
          {String(index + 1).padStart(2, '0')}
        </span>
      </div>

      <div
        className={cn(
          'relative mt-3 flex flex-1 flex-col gap-4 sm:mt-4',
          wide && 'sm:flex-row sm:items-center sm:gap-6',
        )}
      >
        <div
          className={cn(
            'transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.04]',
            hero && 'flex flex-1 items-center [&>svg]:max-h-[26rem]',
            wide && 'h-32 sm:order-2 sm:h-48 sm:w-[54%] sm:shrink-0',
            size === 'small' && 'h-26 sm:h-30',
          )}
        >
          <ServiceVisual icon={service.icon} />
        </div>
        <div className={cn('flex flex-col', !hero && 'flex-1', wide && 'sm:self-stretch')}>
          <h3 className={cn('font-extrabold', hero ? 'text-2xl sm:text-3xl' : 'text-xl')}>{service.title}</h3>
          <p
            className={cn('mt-3 leading-relaxed text-fg-muted', hero ? 'max-w-lg' : 'flex-1 text-[0.95rem]')}
          >
            {service.shortDescription}
          </p>
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold">
            Научете повече
            <ArrowUpRight
              className="size-4 transition-all duration-300 group-hover:text-magenta"
              aria-hidden
            />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function ServicesBento({ services }: { services: ServiceSummary[] }) {
  const ref = useRef<HTMLDivElement>(null);
  // Сценките се движат само докато секцията е на екрана.
  const inView = useInView(ref, { margin: '120px' });
  const shown = services.slice(0, LAYOUT.length);

  return (
    <div ref={ref} data-play={inView ? '1' : '0'} className="mt-10">
      <CardFx
        version={shown.map((s) => s._id).join()}
        className="grid grid-flow-dense gap-5 md:grid-cols-2 lg:grid-cols-4"
      >
        {shown.map((s, i) => {
          const size = LAYOUT[i]!;
          return (
            <Reveal key={s._id} delay={0.06 * (i % 4)} className={SPAN[size]}>
              <ServiceTile service={s} index={i} size={size} />
            </Reveal>
          );
        })}
        <Reveal delay={0.1} className={moreTileSpan(shown.length)}>
          <PromoCard
            className="h-full"
            label="Още направления"
            text="Системи за резервации, административни панели и още"
            to="/services"
            cta="Всички услуги"
          />
        </Reveal>
      </CardFx>
    </div>
  );
}
