import { m, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import type { PointerEvent } from 'react';
import { Backdrop } from '@/components/effects/Backdrop';
import { ButtonLink } from '@/components/ui/Button';
import { SmartImage } from '@/components/ui/misc';
import { media } from '@/config/media';
import { sendEvent } from '@/services/analytics';

const ease = [0.16, 1, 0.3, 1] as const;

export function Hero() {
  const reduced = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 80, damping: 20 });
  const sy = useSpring(my, { stiffness: 80, damping: 20 });
  const rotY = useTransform(sx, [-0.5, 0.5], [-6, 6]);
  const rotX = useTransform(sy, [-0.5, 0.5], [5, -5]);
  const chipX = useTransform(sx, [-0.5, 0.5], [-18, 18]);
  const chipY = useTransform(sy, [-0.5, 0.5], [-14, 14]);
  const chipXr = useTransform(chipX, (v) => -v);
  const chipYr = useTransform(chipY, (v) => -v);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };

  return (
    <section
      className="relative overflow-hidden pt-28 pb-20 sm:pt-36 lg:pt-40 lg:pb-28"
      aria-labelledby="hero-title"
    >
      <Backdrop variant="hero" />
      <div className="container-page relative grid items-center gap-14 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
        <div className="relative z-10">
          <span className="eyebrow animate-fade-up">
            <Sparkles className="size-3.5 text-magenta" aria-hidden />
            Дигитално и софтуерно студио
          </span>

          <h1 id="hero-title" className="h-display animate-fade-up mt-6 [animation-delay:80ms]">
            Създаваме <span className="text-gradient-animated">дигитални решения</span>, които движат бизнеса{' '}
            <span className="relative inline-block">
              <span className="text-gradient-animated">напред</span>
              <svg
                className="absolute -bottom-2 left-0 h-3 w-full"
                viewBox="0 0 200 12"
                preserveAspectRatio="none"
                aria-hidden
              >
                <m.path
                  d="M2 9 C 50 2, 150 2, 198 8"
                  fill="none"
                  stroke="url(#hero-underline)"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.2, delay: 0.7, ease }}
                />
                <defs>
                  <linearGradient id="hero-underline" x1="0" x2="1">
                    <stop offset="0" stopColor="#8b5cf6" />
                    <stop offset=".5" stopColor="#e879f9" />
                    <stop offset="1" stopColor="#3b82f6" />
                  </linearGradient>
                </defs>
              </svg>
            </span>
            .
          </h1>

          <p className="lead animate-fade-up mt-7 max-w-xl [animation-delay:180ms]">
            От модерни уебсайтове до персонализиран бизнес софтуер — проектираме, разработваме и изграждаме
            технологии според нуждите на вашия бизнес.
          </p>

          <div className="animate-fade-up mt-9 flex flex-col gap-3 [animation-delay:280ms] sm:flex-row">
            <ButtonLink
              to="/contact"
              size="lg"
              iconRight={<ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />}
              onClick={() => sendEvent('cta_click', 'hero-primary')}
            >
              Обсъди своя проект
            </ButtonLink>
            <ButtonLink
              to="/projects"
              size="lg"
              variant="secondary"
              onClick={() => sendEvent('cta_click', 'hero-projects')}
            >
              Разгледай проектите
            </ButtonLink>
          </div>

          <ul className="animate-fade-up mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-fg-muted [animation-delay:450ms]">
            {['Индивидуален подход', 'Чист и поддържаем код', 'Дългосрочна поддръжка'].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span className="grid size-5 place-items-center rounded-full bg-success/15 text-success">
                  <Check className="size-3" strokeWidth={3} aria-hidden />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>

        <m.div
          className="animate-fade-up relative [animation-delay:200ms] [perspective:1400px]"
          onPointerMove={onMove}
          onPointerLeave={() => {
            mx.set(0);
            my.set(0);
          }}
        >
          <div
            className="absolute inset-[8%] -z-10 rounded-full bg-[radial-gradient(circle,rgba(139,92,246,.55),transparent_65%)] blur-3xl"
            aria-hidden
          />
          <m.div
            style={reduced ? undefined : { rotateX: rotX, rotateY: rotY }}
            className="[transform-style:preserve-3d]"
          >
            <SmartImage
              src={media.hero.dashboard}
              alt="Визуализация на административно табло с графики и статистики"
              priority
              width={1400}
              height={980}
              className="h-auto w-full scale-[1.12] drop-shadow-[0_30px_60px_rgba(0,0,0,.55)] lg:scale-[1.18]"
            />
          </m.div>

          <m.div
            style={reduced ? undefined : { x: chipX, y: chipY }}
            className="glass absolute -bottom-6 -left-2 hidden items-center gap-3 rounded-2xl bg-ink-800/80 px-4 py-3 shadow-glow sm:flex lg:-left-10"
            aria-hidden
          >
            <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-success/70 to-cyan/60 text-white">
              <Check className="size-4" strokeWidth={3} />
            </span>
            <span className="text-sm">
              <span className="block font-bold text-fg">Тестове: преминали</span>
              <span className="text-xs text-fg-dim">Готово за публикуване</span>
            </span>
          </m.div>
          <m.div
            style={reduced ? undefined : { x: chipXr, y: chipYr }}
            className="glass absolute -top-6 left-6 hidden rounded-2xl bg-ink-800/80 px-4 py-3 shadow-glow sm:block lg:left-2"
            aria-hidden
          >
            <span className="block text-xs font-semibold text-fg-dim">Скорост на зареждане</span>
            <span className="mt-1 flex items-end gap-1">
              {[40, 60, 50, 75, 68, 90].map((h, i) => (
                <span
                  key={i}
                  className="w-2 rounded-sm bg-gradient-to-t from-brand to-magenta"
                  style={{ height: `${h * 0.28}px` }}
                />
              ))}
            </span>
          </m.div>
        </m.div>
      </div>
    </section>
  );
}
