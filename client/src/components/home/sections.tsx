import { useQuery } from '@tanstack/react-query';
import { m } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import { ProjectCard } from '@/components/content/cards';
import { Backdrop } from '@/components/effects/Backdrop';
import { GlowField } from '@/components/effects/GlowField';
import { PromoCard } from '@/components/home/PromoCard';
import { ServicesBento } from '@/components/home/ServicesBento';
import { Accordion } from '@/components/ui/Accordion';
import { ButtonLink } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { CardSkeleton, EmptyState, ErrorState, Reveal, SectionHeading, Skeleton } from '@/components/ui/misc';
import { technologies } from '@/config/media';
import { processSteps, whyUs } from '@/config/site';
import { sendEvent } from '@/services/analytics';
import { publicQueries } from '@/services/public';
import { cn } from '@/utils/cn';

/* ===================== Какво разработваме (bento) ===================== */
export function ServicesSection() {
  const { data, isLoading, isError, refetch } = useQuery(publicQueries.services());
  const services = data ?? [];

  return (
    <section className="section" aria-labelledby="services-title">
      <div className="container-page">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <SectionHeading
            id="services-title"
            eyebrow="Какво разработваме"
            title={
              <>
                Технологии, изградени <span className="text-gradient">около вашия бизнес</span>
              </>
            }
            lead="Всяко направление започва с анализ на реалните нужди — така изграждаме решения, които се използват всеки ден, а не стоят забравени."
          />
          <Reveal delay={0.1}>
            <ButtonLink to="/services" variant="outline" iconRight={<ArrowRight className="size-4" />}>
              Всички услуги
            </ButtonLink>
          </Reveal>
        </div>

        {isLoading && <CardSkeleton count={4} className="mt-10 lg:grid-cols-4" />}
        {isError && (
          <div className="mt-10">
            <ErrorState onRetry={() => void refetch()} />
          </div>
        )}
        {!isLoading && !isError && services.length === 0 && (
          <EmptyState
            className="mt-10"
            title="Няма публикувани услуги"
            text="Добавете услуги от административния панел."
          />
        )}

        {services.length > 0 && <ServicesBento services={services} />}
      </div>
    </section>
  );
}

/* ========================= Избрани проекти ========================= */
export function ProjectsSection() {
  const { data, isLoading, isError, refetch } = useQuery(
    publicQueries.projects({ featured: true, limit: 5 }),
  );
  const projects = data ?? [];

  return (
    <section className="section relative overflow-hidden" aria-labelledby="projects-title">
      <Backdrop variant="section" />
      <div className="container-page relative">
        <SectionHeading
          id="projects-title"
          align="center"
          eyebrow="Избрани проекти"
          title={
            <>
              Решения, които <span className="text-gradient">работят в реална среда</span>
            </>
          }
          lead="Разгледайте типовете проекти, които изграждаме — от онлайн магазини до системи за управление на процеси."
        />

        {isLoading && <CardSkeleton count={3} className="mt-10" />}
        {isError && (
          <div className="mt-10">
            <ErrorState onRetry={() => void refetch()} />
          </div>
        )}
        {!isLoading && !isError && projects.length === 0 && (
          <EmptyState
            className="mt-10"
            title="Скоро тук ще има проекти"
            text="Добавете проекти от административния панел."
          />
        )}

        {projects.length > 0 && (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-6">
            {projects.map((p, i) => (
              <Reveal
                key={p._id}
                delay={0.06 * (i % 3)}
                className={cn(i < 2 ? 'lg:col-span-3' : 'lg:col-span-2')}
              >
                <ProjectCard project={p} large={i < 2} />
              </Reveal>
            ))}
          </div>
        )}

        <Reveal className="mt-10 flex justify-center">
          <ButtonLink
            to="/projects"
            variant="secondary"
            size="lg"
            iconRight={<ArrowRight className="size-4" />}
          >
            Всички проекти
          </ButtonLink>
        </Reveal>
      </div>
    </section>
  );
}

/* ====================== Защо да работите с нас ====================== */
export function WhyUsSection() {
  return (
    <section className="section" aria-labelledby="why-title">
      <div className="container-page grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading
            id="why-title"
            eyebrow="Защо да работите с нас"
            title={
              <>
                Подход, който <span className="text-gradient">издържа във времето</span>
              </>
            }
            lead="Не обещаваме магии и не измисляме цифри. Обещаваме внимателен анализ, качествено изпълнение и партньор, който остава до вас."
          />
          <Reveal delay={0.1}>
            <PromoCard
              className="mt-10"
              label="Принципът ни"
              text="„Технологията е средство. Целта е бизнесът ви да работи по-лесно.“"
              to="/about"
              cta="Повече за нас"
            />
          </Reveal>
        </div>

        <ol className="relative space-y-4">
          {whyUs.map((item, i) => (
            <Reveal as="li" key={item.title} delay={0.04 * i}>
              <div className="flex gap-5 rounded-3xl p-5 sm:p-6">
                <span className="relative grid size-14 shrink-0 place-items-center rounded-2xl border border-white/10 bg-ink-800 text-brand">
                  <Icon name={item.icon} className="size-6" />
                </span>
                <div>
                  <h3 className="text-lg font-extrabold sm:text-xl">{item.title}</h3>
                  <p className="mt-1.5 text-fg-muted">{item.text}</p>
                </div>
              </div>
            </Reveal>
          ))}
          <Reveal as="li" delay={0.35}>
            <PromoCard
              label="Следваща стъпка"
              text={
                <>
                  Можем да започнем веднага — <br className="hidden sm:block" />
                  разкажете ни идеята си
                </>
              }
              to="/contact"
              cta="Изпрати запитване"
            />
          </Reveal>
        </ol>
      </div>
    </section>
  );
}

/* ============================ Как работим ============================ */
export function ProcessSection({ compact = false }: { compact?: boolean }) {
  return (
    <section className="section relative overflow-hidden" aria-labelledby="process-title">
      <div className="container-page relative">
        {!compact && (
          <SectionHeading
            id="process-title"
            align="center"
            eyebrow="Как работим"
            title={
              <>
                От идея до <span className="text-gradient">работещ продукт</span> в седем стъпки
              </>
            }
            lead="Прозрачен процес с ясни етапи и резултати — винаги знаете какво се случва и какво следва."
          />
        )}
        <ol className={cn('relative grid gap-5 sm:grid-cols-2 lg:grid-cols-4', !compact && 'mt-10')}>
          {processSteps.map((step, i) => (
            <Reveal as="li" key={step.title} delay={0.05 * i}>
              <div className="relative h-full rounded-3xl border border-white/[0.07] bg-ink-800/60 p-6">
                <span className="relative z-10 grid size-16 place-items-center rounded-2xl border border-brand/30 bg-ink-900 text-2xl font-extrabold">
                  <span className="text-gradient">{String(i + 1).padStart(2, '0')}</span>
                </span>
                <h3 className="mt-6 text-lg font-extrabold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-fg-muted">{step.text}</p>
              </div>
            </Reveal>
          ))}
          <Reveal as="li" delay={0.35}>
            <PromoCard
              compact
              className="h-full"
              label="Следваща стъпка"
              text="Можем да започнем веднага — разкажете ни идеята си"
              to="/contact"
              cta="Изпрати запитване"
            />
          </Reveal>
        </ol>
      </div>
    </section>
  );
}

/* ============================ Технологии ============================ */
const techNotes = [
  'Работим и с други езици, платформи и бази данни, когато проектът го изисква.',
  'Имате изисквания към кода? Съобразяваме се с вашите технологии, стандарти и съществуваща система.',
];

export function TechSection() {
  return (
    <section className="section" aria-labelledby="tech-title">
      <div className="container-page grid items-center gap-14 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <SectionHeading
            id="tech-title"
            eyebrow="Технологии"
            title={
              <>
                Модерен стек, <span className="text-gradient">избран с причина</span>
              </>
            }
            lead="Използваме стабилни, широко поддържани технологии. Конкретният избор винаги зависи от проекта — не от модата."
          />
          <Reveal delay={0.1}>
            <div className="mt-8 rounded-3xl border border-brand/25 bg-brand/[0.07] p-6">
              <h3 className="font-extrabold">Това са основните ни технологии, но не единствените</h3>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-fg-muted">
                {techNotes.map((note) => (
                  <li key={note} className="flex gap-3">
                    <Check className="mt-1 size-4 shrink-0 text-success" strokeWidth={3} aria-hidden />
                    {note}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {technologies.map((t, i) => (
            <Reveal as="li" key={t.name} delay={0.03 * i}>
              <div className="flex h-full flex-col items-center rounded-2xl border border-white/[0.06] bg-ink-800/50 p-4 text-center">
                <img src={t.icon} alt="" width={56} height={56} loading="lazy" className="size-14" />
                <span className="mt-3 text-sm font-extrabold text-fg">{t.name}</span>
                <span className="mt-1 text-xs text-fg-dim">{t.description}</span>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* =============================== FAQ =============================== */
export function FaqSection() {
  const { data, isLoading, isError, refetch } = useQuery(publicQueries.faq());
  return (
    <section className="section" aria-labelledby="faq-title">
      <div className="container-page grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading
            id="faq-title"
            eyebrow="Често задавани въпроси"
            title={
              <>
                Отговори на <span className="text-gradient">важните въпроси</span>
              </>
            }
            lead="Не намирате отговор? Пишете ни — ще отговорим конкретно за вашия случай."
          />
          <Reveal delay={0.1}>
            <ButtonLink
              to="/contact"
              variant="outline"
              className="mt-8"
              iconRight={<ArrowRight className="size-4" />}
            >
              Задайте въпрос
            </ButtonLink>
          </Reveal>
        </div>
        <div>
          {isLoading && (
            <div className="space-y-3">
              {Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          )}
          {isError && <ErrorState onRetry={() => void refetch()} />}
          {data && data.length > 0 && (
            <Accordion
              defaultOpen={data[0]?._id}
              items={data.map((f) => ({ id: f._id, title: f.question, content: <p>{f.answer}</p> }))}
            />
          )}
          {data && data.length === 0 && <EmptyState title="Няма добавени въпроси" />}
        </div>
      </div>
    </section>
  );
}

/* ============================ Финален CTA ============================ */
export function FinalCta() {
  return (
    <section className="section" aria-labelledby="cta-title">
      <div className="container-page">
        <Reveal>
          <GlowField className="border-animated relative overflow-hidden rounded-[2rem] px-6 py-16 text-center sm:px-12 sm:py-24">
            <Backdrop variant="cta" className="rounded-[2rem]" />
            <m.div
              className="absolute -top-20 -right-20 size-72 rounded-full border border-white/10"
              animate={{ rotate: 360 }}
              transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
              aria-hidden
            >
              <span className="absolute top-6 left-1/2 size-3 rounded-full bg-magenta shadow-[0_0_20px_#e879f9]" />
            </m.div>
            <div className="relative mx-auto max-w-3xl">
              <h2 id="cta-title" className="h-section">
                Имаш идея? <span className="text-gradient-animated">Нека я превърнем в работещ продукт.</span>
              </h2>
              <p className="lead mx-auto mt-6 max-w-xl">
                Разкажете ни за проекта си. Ще се свържем с вас в рамките на работния ден с конкретни следващи
                стъпки.
              </p>
              <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
                <ButtonLink
                  to="/contact"
                  size="lg"
                  iconRight={<ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />}
                  onClick={() => sendEvent('cta_click', 'final-cta')}
                >
                  Изпрати запитване
                </ButtonLink>
                <ButtonLink to="/process" size="lg" variant="secondary">
                  Как работим
                </ButtonLink>
              </div>
            </div>
          </GlowField>
        </Reveal>
      </div>
    </section>
  );
}
