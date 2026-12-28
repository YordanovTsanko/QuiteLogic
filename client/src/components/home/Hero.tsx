import { m } from 'motion/react';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { Backdrop } from '@/components/effects/Backdrop';
import { HeroDashboard } from '@/components/home/HeroDashboard';
import { ButtonLink } from '@/components/ui/Button';
import { sendEvent } from '@/services/analytics';

const ease = [0.16, 1, 0.3, 1] as const;

export function Hero() {
  return (
    <section
      className="relative overflow-hidden pt-(--page-top) pb-(--section-half)"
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

        <div className="animate-fade-up relative [animation-delay:200ms]">
          <div
            className="absolute inset-[8%] -z-10 rounded-full bg-[radial-gradient(circle,rgba(139,92,246,.55),transparent_65%)] blur-3xl"
            aria-hidden
          />
          <HeroDashboard className="lg:-mr-10 lg:-ml-4 2xl:-mr-20" />
        </div>
      </div>
    </section>
  );
}
