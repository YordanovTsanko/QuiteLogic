import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Clock } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { useParams } from 'react-router';
import { AdSlot } from '@/components/ads/AdSlot';
import { BlogCard } from '@/components/content/cards';
import { Breadcrumbs } from '@/components/content/PageHero';
import { Backdrop } from '@/components/effects/Backdrop';
import { GlowField } from '@/components/effects/GlowField';
import { ButtonLink } from '@/components/ui/Button';
import { Badge, ErrorState, Reveal, Skeleton, SmartImage } from '@/components/ui/misc';
import { PageSpinner } from '@/components/ui/Spinner';
import { blogImage } from '@/config/media';
import { ApiError } from '@/services/api';
import { publicQueries } from '@/services/public';
import { formatDate } from '@/utils/format';
import NotFoundPage from './NotFoundPage';

const Markdown = lazy(() => import('@/components/content/Markdown'));

/** Разделя съдържанието на две части, за да постави рекламно място в средата на статията. */
function splitContent(md: string): [string, string] {
  const parts = md.split(/\n(?=## )/);
  if (parts.length < 4) return [md, ''];
  const mid = Math.ceil(parts.length / 2);
  return [parts.slice(0, mid).join('\n'), parts.slice(mid).join('\n')];
}

export default function BlogPostPage() {
  const { slug = '' } = useParams();
  const { data, isLoading, error, refetch } = useQuery(publicQueries.post(slug));

  if (error instanceof ApiError && error.status === 404) return <NotFoundPage />;
  if (isLoading) return <PageSpinner />;
  if (error || !data)
    return (
      <div className="container-page pt-40">
        <ErrorState onRetry={() => void refetch()} />
      </div>
    );

  const [first, second] = splitContent(data.content);

  return (
    <article>
      <header className="relative overflow-hidden pt-(--page-top) pb-(--section-half)">
        <Backdrop
          variant="hero"
          className="opacity-70 [mask-image:linear-gradient(to_bottom,#000_55%,transparent)]"
        />
        <div className="container-page relative max-w-4xl">
          <Breadcrumbs items={[{ label: 'Блог', to: '/blog' }, { label: data.title }]} />
          <Reveal>
            <div className="mt-8 flex flex-wrap items-center gap-3 text-sm text-fg-dim">
              {data.category && <Badge tone="violet">{data.category.name}</Badge>}
              <time dateTime={data.publishedAt}>{formatDate(data.publishedAt)}</time>
              <span className="inline-flex items-center gap-1">
                <Clock className="size-4" aria-hidden /> {data.readingMinutes} мин четене
              </span>
            </div>
            <h1 className="mt-5 text-[clamp(2rem,1.3rem+3vw,3.4rem)] leading-[1.1] font-extrabold tracking-tight">
              {data.title}
            </h1>
            <p className="lead mt-5">{data.excerpt}</p>
            {data.authorName && (
              <p className="mt-6 text-sm font-semibold text-fg-muted">Автор: {data.authorName}</p>
            )}
          </Reveal>
        </div>
      </header>

      <div className="section">
        <div className="container-page max-w-4xl">
          <Reveal className="overflow-hidden rounded-[2rem] border border-white/[0.07]">
            <SmartImage
              src={blogImage(data.coverImage)}
              alt=""
              priority
              width={1200}
              height={675}
              className="aspect-[16/9] w-full object-cover"
            />
          </Reveal>

          <AdSlot placement="blog_post_top" />

          <div className="mx-auto mt-10 max-w-3xl">
            <Suspense fallback={<Skeleton className="h-96" />}>
              <Markdown>{first}</Markdown>
              {second && (
                <>
                  <AdSlot placement="blog_post_middle" />
                  <Markdown>{second}</Markdown>
                </>
              )}
            </Suspense>

            {data.tags && data.tags.length > 0 && (
              <ul className="mt-10 flex flex-wrap gap-2" aria-label="Етикети">
                {data.tags.map((t) => (
                  <li
                    key={t}
                    className="rounded-full border border-white/10 px-3 py-1.5 text-xs font-bold text-fg-muted"
                  >
                    #{t}
                  </li>
                ))}
              </ul>
            )}

            <AdSlot placement="blog_post_bottom" />

            <GlowField className="mt-(--section-gap) overflow-hidden rounded-3xl border border-white/[0.08] bg-ink-800/70 p-7 sm:p-9">
              <h2 className="text-xl font-extrabold sm:text-2xl">Имате проект наум?</h2>
              <p className="mt-2 text-fg-muted">
                Разкажете ни за него — ще ви помогнем да изберете правилния подход.
              </p>
              <ButtonLink to="/contact" className="mt-6" iconRight={<ArrowRight className="size-4" />}>
                Изпрати запитване
              </ButtonLink>
            </GlowField>
          </div>
        </div>
      </div>

      {data.related && data.related.length > 0 && (
        <section className="section" aria-labelledby="related-posts">
          <div className="container-page">
            <h2 id="related-posts" className="text-2xl font-extrabold sm:text-3xl">
              Още статии
            </h2>
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {data.related.map((p) => (
                <BlogCard key={p._id} post={p} />
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}
