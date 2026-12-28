import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ExternalLink, Lightbulb, Target } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { useParams } from 'react-router';
import { ProjectCard } from '@/components/content/cards';
import { GlowField } from '@/components/effects/GlowField';
import { PageHero } from '@/components/content/PageHero';
import { FinalCta } from '@/components/home/sections';
import { ButtonLink } from '@/components/ui/Button';
import { Badge, ErrorState, Reveal, Skeleton, SmartImage } from '@/components/ui/misc';
import { PageSpinner } from '@/components/ui/Spinner';
import { projectImage } from '@/config/media';
import { ApiError } from '@/services/api';
import { publicQueries } from '@/services/public';
import NotFoundPage from './NotFoundPage';

const Markdown = lazy(() => import('@/components/content/Markdown'));

export default function ProjectDetailPage() {
  const { slug = '' } = useParams();
  const { data, isLoading, error, refetch } = useQuery(publicQueries.project(slug));

  if (error instanceof ApiError && error.status === 404) return <NotFoundPage />;
  if (isLoading) return <PageSpinner />;
  if (error || !data)
    return (
      <div className="container-page pt-40">
        <ErrorState onRetry={() => void refetch()} />
      </div>
    );

  const gallery = data.gallery.filter((g) => g !== data.image);

  return (
    <>
      <PageHero
        eyebrow={data.category?.name ?? 'Проект'}
        crumbs={[{ label: 'Проекти', to: '/projects' }, { label: data.title }]}
        title={data.title}
        lead={data.summary}
      >
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {data.isPlaceholder && <Badge tone="gray">Примерен проект</Badge>}
          {data.technologies.map((t) => (
            <Badge key={t} tone="violet">
              {t}
            </Badge>
          ))}
        </div>
        {data.liveUrl && (
          <ButtonLink
            to={data.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            variant="secondary"
            className="mt-8"
            iconRight={<ExternalLink className="size-4" />}
          >
            Отвори сайта
          </ButtonLink>
        )}
      </PageHero>

      <section className="section">
        <div className="container-page">
          <Reveal className="border-animated rounded-[2rem]">
            <div className="glass overflow-hidden rounded-[2rem] p-2">
              <SmartImage
                src={projectImage(data.image)}
                alt={`${data.title} — основна визуализация`}
                priority
                width={1600}
                height={1000}
                className="aspect-[16/10] w-full rounded-[1.6rem] object-cover"
              />
            </div>
          </Reveal>

          {(data.challenge || data.solution) && (
            <div className="mt-12 grid gap-5 md:grid-cols-2">
              {data.challenge && (
                <Reveal className="rounded-3xl border border-white/[0.07] bg-ink-800/60 p-7">
                  <span className="grid size-12 place-items-center rounded-2xl bg-warning/15 text-warning">
                    <Target className="size-5" aria-hidden />
                  </span>
                  <h2 className="mt-5 text-xl font-extrabold">Предизвикателство</h2>
                  <p className="mt-3 leading-relaxed text-fg-muted">{data.challenge}</p>
                </Reveal>
              )}
              {data.solution && (
                <Reveal delay={0.08} className="rounded-3xl border border-white/[0.07] bg-ink-800/60 p-7">
                  <span className="grid size-12 place-items-center rounded-2xl bg-success/15 text-success">
                    <Lightbulb className="size-5" aria-hidden />
                  </span>
                  <h2 className="mt-5 text-xl font-extrabold">Решение</h2>
                  <p className="mt-3 leading-relaxed text-fg-muted">{data.solution}</p>
                </Reveal>
              )}
            </div>
          )}

          {data.description && (
            <Reveal className="mx-auto mt-10 max-w-3xl">
              <Suspense fallback={<Skeleton className="h-60" />}>
                <Markdown>{data.description}</Markdown>
              </Suspense>
            </Reveal>
          )}

          {gallery.length > 0 && (
            <div className="mt-10 grid gap-5 sm:grid-cols-2">
              {gallery.map((g, i) => (
                <Reveal
                  key={g}
                  delay={0.05 * i}
                  className="overflow-hidden rounded-3xl border border-white/[0.07]"
                >
                  <SmartImage
                    src={g}
                    alt={`${data.title} — изображение ${i + 2}`}
                    width={1600}
                    height={1000}
                    className="aspect-[16/10] w-full object-cover"
                  />
                </Reveal>
              ))}
            </div>
          )}

          <Reveal className="mt-(--section-gap)">
            <GlowField className="flex flex-col items-center gap-4 overflow-hidden rounded-3xl border border-white/[0.08] bg-ink-800/70 p-8 text-center sm:flex-row sm:justify-between sm:text-left">
              <div>
                <h2 className="text-xl font-extrabold">Искате подобно решение?</h2>
                <p className="mt-1 text-fg-muted">Разкажете ни за вашия проект и ще предложим подход.</p>
              </div>
              <ButtonLink to="/contact" iconRight={<ArrowRight className="size-4" />}>
                Обсъди проект
              </ButtonLink>
            </GlowField>
          </Reveal>
        </div>
      </section>

      {data.related && data.related.length > 0 && (
        <section className="section" aria-labelledby="related-projects">
          <div className="container-page">
            <h2 id="related-projects" className="text-2xl font-extrabold sm:text-3xl">
              Още проекти
            </h2>
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {data.related.map((p) => (
                <ProjectCard key={p._id} project={p} />
              ))}
            </div>
          </div>
        </section>
      )}
      <FinalCta />
    </>
  );
}
