import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, m } from 'motion/react';
import { useSearchParams } from 'react-router';
import { ProjectCard } from '@/components/content/cards';
import { PageHero } from '@/components/content/PageHero';
import { FinalCta } from '@/components/home/sections';
import { CardSkeleton, EmptyState, ErrorState } from '@/components/ui/misc';
import { publicQueries } from '@/services/public';
import { cn } from '@/utils/cn';

export default function ProjectsPage() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? '';
  const { data: categories } = useQuery(publicQueries.categories('project'));
  const { data, isLoading, isError, refetch } = useQuery(
    publicQueries.projects({ category: category || undefined }),
  );

  const chips = [{ slug: '', name: 'Всички' }, ...(categories ?? [])];

  return (
    <>
      <PageHero
        eyebrow="Портфолио"
        crumbs={[{ label: 'Проекти' }]}
        title={
          <>
            Проекти, които <span className="text-gradient">решават реални задачи</span>
          </>
        }
        lead="Уебсайтове, онлайн магазини, бизнес системи и мобилни приложения. Примерните проекти показват типа решения, които изграждаме."
      />

      <section className="section" aria-labelledby="projects-heading">
        <div className="container-page">
          <h2 id="projects-heading" className="sr-only">
            Списък с проекти
          </h2>
          <div
            role="group"
            aria-label="Филтър по категория"
            className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0"
          >
            {chips.map((c) => {
              const active = c.slug === category;
              return (
                <button
                  key={c.slug || 'all'}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setParams(c.slug ? { category: c.slug } : {}, { replace: true })}
                  className={cn(
                    'relative shrink-0 rounded-full border px-4 py-2.5 text-sm font-bold transition-colors',
                    active
                      ? 'border-brand text-fg'
                      : 'border-white/10 text-fg-muted hover:border-white/20 hover:text-fg',
                  )}
                >
                  {active && (
                    <m.span
                      layoutId="proj-chip"
                      className="absolute inset-0 -z-10 rounded-full bg-brand/25"
                      transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }}
                    />
                  )}
                  {c.name}
                </button>
              );
            })}
          </div>

          <div className="mt-10">
            {isLoading && <CardSkeleton count={6} />}
            {isError && <ErrorState onRetry={() => void refetch()} />}
            {data && data.length === 0 && (
              <EmptyState
                title="Няма проекти в тази категория"
                text="Изберете друга категория или разгледайте всички проекти."
              />
            )}
            {data && data.length > 0 && (
              <m.div layout className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                <AnimatePresence mode="popLayout">
                  {data.map((p, i) => (
                    <m.div
                      key={p._id}
                      layout
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.4, delay: 0.03 * i }}
                    >
                      <ProjectCard project={p} priority={i < 3} />
                    </m.div>
                  ))}
                </AnimatePresence>
              </m.div>
            )}
          </div>
        </div>
      </section>
      <FinalCta />
    </>
  );
}
