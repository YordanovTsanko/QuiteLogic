import { CheckCircle2 } from 'lucide-react';
import { PageHero } from '@/components/content/PageHero';
import { FaqSection, FinalCta } from '@/components/home/sections';
import { Reveal } from '@/components/ui/misc';
import { processSteps } from '@/config/site';

const details: string[][] = [
  [
    'Кратък разговор (онлайн или на място)',
    'Цели, аудитория и очаквания',
    'Първоначална препоръка за подход',
  ],
  ['Списък с функции и приоритети', 'Разделяне на етапи (MVP и следващи)', 'Оферта с ясен обхват и график'],
  ['Структура и потребителски пътеки', 'Интерактивен прототип', 'Визуален дизайн, съобразен с марката'],
  ['Кратки итерации с демонстрации', 'Достъп до тестова среда', 'Редовна обратна връзка'],
  ['Автоматизирани тестове', 'Проверка на различни устройства', 'Сигурност и производителност'],
  ['Домейн, HTTPS и deployment', 'Аналитика и Search Console', 'Обучение за административния панел'],
  ['Обновления и резервни копия', 'Наблюдение и бърза реакция', 'Планиране на нови функции'],
];

export default function ProcessPage() {
  return (
    <>
      <PageHero
        eyebrow="Процес"
        crumbs={[{ label: 'Процес' }]}
        title={
          <>
            Как превръщаме идеята в <span className="text-gradient">работещ продукт</span>
          </>
        }
        lead="Седем ясни етапа с конкретни резултати. Винаги знаете на какъв етап е проектът и какво следва."
      />
      <section className="section" aria-label="Етапи">
        <div className="container-page max-w-5xl">
          <ol className="relative space-y-6 before:absolute before:top-4 before:bottom-4 before:left-7 before:w-px before:bg-gradient-to-b before:from-brand before:via-magenta before:to-electric sm:before:left-9">
            {processSteps.map((step, i) => (
              <Reveal
                as="li"
                key={step.title}
                className="relative grid grid-cols-[3.5rem_1fr] gap-5 sm:grid-cols-[4.5rem_1fr] sm:gap-8"
              >
                <span className="relative z-10 grid size-14 place-items-center rounded-2xl border border-brand/40 bg-ink-900 text-lg font-extrabold shadow-glow sm:size-[4.5rem] sm:text-2xl">
                  <span className="text-gradient">{String(i + 1).padStart(2, '0')}</span>
                </span>
                <div className="rounded-3xl border border-white/[0.07] bg-ink-800/60 p-6 sm:p-8">
                  <h2 className="text-xl font-extrabold sm:text-2xl">{step.title}</h2>
                  <p className="mt-2 text-fg-muted">{step.text}</p>
                  <ul className="mt-5 grid gap-2.5 sm:grid-cols-3">
                    {details[i]?.map((d) => (
                      <li key={d} className="flex items-start gap-2 text-sm text-fg-muted">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                        {d}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>
      <FaqSection />
      <FinalCta />
    </>
  );
}
