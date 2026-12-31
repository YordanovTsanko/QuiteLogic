import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Check, PackageCheck } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { Link, useParams } from 'react-router';
import { ServiceCard } from '@/components/content/cards';
import { PageHero } from '@/components/content/PageHero';
import { FinalCta } from '@/components/home/sections';
import { Accordion } from '@/components/ui/Accordion';
import { ButtonLink } from '@/components/ui/Button';
import { ErrorState, Reveal, Skeleton, SmartImage } from '@/components/ui/misc';
import { PageSpinner } from '@/components/ui/Spinner';
import { serviceImage } from '@/config/media';
import { ApiError } from '@/services/api';
import { publicQueries } from '@/services/public';
import NotFoundPage from './NotFoundPage';

const Markdown = lazy(() => import('@/components/content/Markdown'));

const PROJECT_TYPE_BY_SERVICE: Record<string, string> = {
  'izrabotka-na-uebsayt': 'website',
  'izrabotka-na-onlayn-magazin': 'ecommerce',
  'personaliziran-softuer': 'custom_software',
  'ueb-prilozheniya': 'web_app',
  'crm-i-biznes-sistemi': 'crm',
  'sistemi-za-rezervatsii': 'booking',
  'mobilni-prilozheniya': 'mobile_app',
  'avtomatizatsii-i-integratsii': 'automation',
  'tehnicheska-poddrazhka': 'support',
};

export default function ServiceDetailPage() {
  const { slug = '' } = useParams();
  const { data, isLoading, error, refetch } = useQuery(publicQueries.service(slug));

  if (error instanceof ApiError && error.status === 404) return <NotFoundPage />;
  if (isLoading) return <PageSpinner />;
  if (error || !data)
    return (
      <div className="container-page pt-40">
        <ErrorState onRetry={() => void refetch()} />
      </div>
    );

  const contactLink = `/contact?type=${PROJECT_TYPE_BY_SERVICE[data.slug] ?? 'other'}`;

  return (
    <>
      <PageHero
        eyebrow="Услуга"
        crumbs={[{ label: 'Услуги', to: '/services' }, { label: data.title }]}
        title={data.title}
        lead={data.shortDescription}
        aside={
          <div className="border-animated rounded-3xl">
            <div className="glass overflow-hidden rounded-3xl p-1.5">
              <SmartImage
                src={serviceImage(data.slug, data.image)}
                alt={`${data.title} — илюстрация`}
                priority
                width={800}
                height={600}
                className="aspect-[4/3] w-full rounded-[1.25rem] object-cover"
              />
            </div>
          </div>
        }
      >
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <ButtonLink to={contactLink} size="lg" iconRight={<ArrowRight className="size-5" />}>
            Поискай оферта
          </ButtonLink>
          <ButtonLink to="/projects" size="lg" variant="secondary">
            Виж проекти
          </ButtonLink>
        </div>
      </PageHero>

      <section className="section">
        <div className="container-page grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          <Reveal>
            <Suspense fallback={<Skeleton className="h-96" />}>
              <Markdown>{data.description}</Markdown>
            </Suspense>
          </Reveal>
          <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
            {data.features.length > 0 && (
              <Reveal className="rounded-3xl border border-white/[0.07] bg-ink-800/60 p-6 sm:p-7">
                <h2 className="text-lg font-extrabold">Какво включва</h2>
                <ul className="mt-5 space-y-3">
                  {data.features.map((f) => (
                    <li key={f} className="flex items-start gap-3 text-sm text-fg-muted">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-success/15 text-success">
                        <Check className="size-3" strokeWidth={3} aria-hidden />
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>
              </Reveal>
            )}
            {data.deliverables.length > 0 && (
              <Reveal
                delay={0.05}
                className="rounded-3xl border border-white/[0.07] bg-ink-800/60 p-6 sm:p-7"
              >
                <h2 className="flex items-center gap-2 text-lg font-extrabold">
                  <PackageCheck className="size-5 text-brand" aria-hidden /> Какво получавате
                </h2>
                <ul className="mt-5 space-y-2.5 text-sm text-fg-muted">
                  {data.deliverables.map((d, i) => (
                    <li key={d} className="flex gap-3">
                      <span className="font-mono font-bold text-brand">{String(i + 1).padStart(2, '0')}</span>
                      {d}
                    </li>
                  ))}
                </ul>
              </Reveal>
            )}
            {data.technologies.length > 0 && (
              <Reveal delay={0.1} className="rounded-3xl border border-white/[0.07] bg-ink-800/60 p-6 sm:p-7">
                <h2 className="text-lg font-extrabold">Технологии</h2>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {data.technologies.map((t) => (
                    <li
                      key={t}
                      className="rounded-full border border-white/10 px-3 py-1.5 text-xs font-bold text-fg-muted"
                    >
                      {t}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-sm leading-relaxed text-fg-muted">
                  Това са основните ни технологии, но не единствените. Работим и с други езици, платформи и
                  бази данни, когато проектът го изисква. Имате изисквания към кода? Съобразяваме се с вашите
                  технологии, стандарти и съществуваща система.
                </p>
              </Reveal>
            )}
          </aside>
        </div>
      </section>

      {data.faq.length > 0 && (
        <section className="section" aria-labelledby="svc-faq">
          <div className="container-page max-w-4xl">
            <h2 id="svc-faq" className="h-section text-center">
              Въпроси за <span className="text-gradient">{data.title.toLowerCase()}</span>
            </h2>
            <div className="mt-10">
              <Accordion
                items={data.faq.map((f, i) => ({
                  id: String(i),
                  title: f.question,
                  content: <p>{f.answer}</p>,
                }))}
              />
            </div>
          </div>
        </section>
      )}

      {data.related && data.related.length > 0 && (
        <section className="section" aria-labelledby="related-services">
          <div className="container-page">
            <div className="flex items-end justify-between gap-4">
              <h2 id="related-services" className="text-2xl font-extrabold sm:text-3xl">
                Други услуги
              </h2>
              <Link to="/services" className="text-sm font-bold text-fg-muted hover:text-fg">
                Всички →
              </Link>
            </div>
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {data.related.map((s, i) => (
                <ServiceCard key={s._id} service={s} index={i} />
              ))}
            </div>
          </div>
        </section>
      )}
      <FinalCta />
    </>
  );
}
