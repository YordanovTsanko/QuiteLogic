import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { AdSlot } from '@/components/ads/AdSlot';
import { BlogCard } from '@/components/content/cards';
import { PageHero } from '@/components/content/PageHero';
import { CardSkeleton, EmptyState, ErrorState, Pagination, Reveal } from '@/components/ui/misc';
import { publicQueries } from '@/services/public';
import { cn } from '@/utils/cn';

export default function BlogPage() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const category = params.get('category') ?? '';
  const { data: categories } = useQuery(publicQueries.categories('blog'));
  const { data, isLoading, isError, refetch } = useQuery(
    publicQueries.posts({ page, category: category || undefined }),
  );

  const go = (next: { page?: number; category?: string }) => {
    const p = new URLSearchParams();
    const cat = next.category ?? category;
    if (cat) p.set('category', cat);
    if (next.page && next.page > 1) p.set('page', String(next.page));
    setParams(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <PageHero
        eyebrow="Блог"
        crumbs={[{ label: 'Блог' }]}
        title={
          <>
            Практични статии за <span className="text-gradient">уеб и бизнес софтуер</span>
          </>
        }
        lead="Съвети за планиране, изработка и развитие на уебсайтове, онлайн магазини и системи за бизнеса."
      />
      <section className="section" aria-labelledby="posts-heading">
        <div className="container-page">
          <h2 id="posts-heading" className="sr-only">
            Статии
          </h2>
          {(categories?.length ?? 0) > 0 && (
            <div
              role="group"
              aria-label="Категории"
              className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0"
            >
              {[{ slug: '', name: 'Всички' }, ...(categories ?? [])].map((c) => (
                <button
                  key={c.slug || 'all'}
                  type="button"
                  aria-pressed={c.slug === category}
                  onClick={() => go({ category: c.slug, page: 1 })}
                  className={cn(
                    'shrink-0 rounded-full border px-4 py-2.5 text-sm font-bold transition-colors',
                    c.slug === category
                      ? 'border-brand bg-brand/20 text-fg'
                      : 'border-white/10 text-fg-muted hover:text-fg',
                  )}
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}

          <div className="mt-10">
            {isLoading && <CardSkeleton count={6} />}
            {isError && <ErrorState onRetry={() => void refetch()} />}
            {data && data.items.length === 0 && (
              <EmptyState title="Все още няма статии" text="Скоро ще публикуваме полезно съдържание." />
            )}
            {data && data.items.length > 0 && (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {data.items.map((p, i) => (
                  <Reveal key={p._id} delay={0.04 * (i % 3)}>
                    <BlogCard post={p} />
                  </Reveal>
                ))}
              </div>
            )}
          </div>

          <AdSlot placement="blog_list" />

          {data && data.pages > 1 && (
            <div className="mt-10">
              <Pagination page={data.page} pages={data.pages} onChange={(p) => go({ page: p })} />
            </div>
          )}
        </div>
      </section>
    </>
  );
}
