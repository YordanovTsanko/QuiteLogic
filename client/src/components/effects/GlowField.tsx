import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

/**
 * Изолиран декоративен ефект с jQuery: светлинен ореол, който следва курсора и плавно
 * преминава през цветовете на марката.
 *
 * ВАЖНО: jQuery манипулира само собствения си <div data-glow-layer>, който React рендерира
 * празен и никога не обновява. React компонентите, state и останалото DOM дърво не се докосват.
 * jQuery се зарежда динамично (отделен chunk) и само ако устройството има фин курсор и
 * потребителят не е избрал намалено движение.
 */
export function GlowField({ children, className }: { children: ReactNode; className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const layer = layerRef.current;
    if (!host || !layer) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let disposed = false;
    let cleanup: (() => void) | undefined;

    void import('jquery').then(({ default: $ }) => {
      if (disposed) return;
      const $host = $(host);
      const $orb = $('<span/>').css({
        position: 'absolute',
        width: 420,
        height: 420,
        left: 0,
        top: 0,
        borderRadius: '50%',
        pointerEvents: 'none',
        opacity: 0,
        filter: 'blur(40px)',
        mixBlendMode: 'screen',
        transform: 'translate3d(-50%,-50%,0)',
        transition: 'opacity .5s ease',
        willChange: 'transform, background',
      });
      $(layer).append($orb);

      let hue = 0;
      let x = 0;
      let y = 0;
      let tx = 0;
      let ty = 0;
      let raf = 0;
      const loop = () => {
        x += (tx - x) * 0.12;
        y += (ty - y) * 0.12;
        hue = (hue + 0.35) % 360;
        // Преливане между лилаво (265°), magenta (300°) и синьо (220°).
        const h = 220 + ((Math.sin((hue * Math.PI) / 180) + 1) / 2) * 85;
        $orb.css({
          transform: `translate3d(${x - 210}px, ${y - 210}px, 0)`,
          background: `radial-gradient(circle, hsla(${h}, 90%, 65%, .42), transparent 65%)`,
        });
        raf = requestAnimationFrame(loop);
      };

      $host.on('mouseenter.glow', () => {
        $orb.css('opacity', 1);
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(loop);
      });
      $host.on('mousemove.glow', (e) => {
        const r = host.getBoundingClientRect();
        tx = (e.clientX ?? 0) - r.left;
        ty = (e.clientY ?? 0) - r.top;
      });
      $host.on('mouseleave.glow', () => {
        $orb.css('opacity', 0);
        setTimeout(() => cancelAnimationFrame(raf), 500);
      });

      cleanup = () => {
        cancelAnimationFrame(raf);
        $host.off('.glow');
        $orb.remove();
      };
    });

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  return (
    <div ref={hostRef} className={cn('relative isolate', className)}>
      <div
        ref={layerRef}
        data-glow-layer
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]"
        aria-hidden
      />
      {children}
    </div>
  );
}
