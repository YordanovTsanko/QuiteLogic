import { useEffect, useRef, type ReactNode } from 'react';

/** Празен слой в картата, който jQuery ефектът запълва. React никога не рендерира нищо в него. */
export function FxLayer() {
  return (
    <span
      data-fx-layer
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-[inherit]"
      aria-hidden
    />
  );
}

/**
 * jQuery ефект върху група карти: светлина и светещ контур, които следват курсора и осветяват
 * и съседните карти.
 *
 * jQuery пипа само елементите, които сам създава в [data-fx-layer] — DOM на React остава недокоснат.
 * Зарежда се само при мишка и без „намалено движение“. `version` се сменя, когато се сменят картите.
 */
export function CardFx({
  children,
  className,
  version,
}: {
  children: ReactNode;
  className?: string;
  version: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let disposed = false;
    let cleanup: (() => void) | undefined;

    void import('jquery').then(({ default: $ }) => {
      if (disposed) return;
      const $host = $(host);
      const layers = $host
        .find('[data-fx-layer]')
        .toArray()
        .map((el) => {
          const $light = $('<span class="fx-spot"/><span class="fx-edge"/>').appendTo(el);
          return { el, $light };
        });

      let px = 0;
      let py = 0;
      let raf = 0;
      const paint = () => {
        raf = 0;
        // Първо всички измервания, после всички промени — без излишни преизчислявания на оформлението.
        const rects = layers.map((l) => l.el.getBoundingClientRect());
        layers.forEach(({ $light }, i) => {
          const r = rects[i]!;
          $light.css({ '--x': `${px - r.left}px`, '--y': `${py - r.top}px` });
        });
      };

      $host.on('mouseenter.fx', () => layers.forEach((l) => l.$light.css('opacity', 1)));
      $host.on('mouseleave.fx', () => layers.forEach((l) => l.$light.css('opacity', 0)));
      $host.on('mousemove.fx', (e) => {
        px = e.clientX ?? 0;
        py = e.clientY ?? 0;
        if (!raf) raf = requestAnimationFrame(paint);
      });
      cleanup = () => {
        cancelAnimationFrame(raf);
        $host.off('.fx');
        layers.forEach((l) => $(l.el).empty());
      };
    });

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [version]);

  return (
    <div ref={hostRef} className={className}>
      {children}
    </div>
  );
}
