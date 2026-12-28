import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Check } from 'lucide-react';
import { Link } from 'react-router';
import { PageHero } from '@/components/content/PageHero';
import { FinalCta, ProcessSection } from '@/components/home/sections';
import { ButtonLink } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { CardSkeleton, EmptyState, ErrorState, Reveal, SmartImage } from '@/components/ui/misc';
import { serviceImage } from '@/config/media';
import { publicQueries } from '@/services/public';
import { cn } from '@/utils/cn';

export default function ServicesPage() {
  const { data, isLoading, isError, refetch } = useQuery(publicQueries.services());

  return (
    <>
      <PageHero
        eyebrow="Услуги"
        crumbs={[{ label: 'Услуги' }]}
        title={
          <>
            Всичко, от което бизнесът ви има нужда <span className="text-gradient">онлайн</span>
          </>
        }
        lead="Изработка на уебсайтове, онлайн магазини, уеб приложения и бизнес системи — от анализа до поддръжката след публикуване."
      />

      <section className="section" aria-label="Списък с услуги">
        <div className="container-page">
          {isLoading && <CardSkeleton count={4} className="lg:grid-cols-2" />}
          {isError && <ErrorState onRetry={() => void refetch()} />}
          {data && data.length === 0 && <EmptyState title="Няма публикувани услуги" />}
          <div className="space-y-6">
            {data?.map((s, i) => (
              <Reveal key={s._id}>
                <article className="grid items-center gap-8 overflow-hidden rounded-[2rem] border border-white/[0.07] bg-ink-800/50 p-5 sm:p-8 lg:grid-cols-2 lg:gap-14">
                  <div
                    className={cn(
                      'overflow-hidden rounded-2xl border border-white/[0.06]',
                      i % 2 === 1 && 'lg:order-2',
                    )}
                  >
                    <SmartImage
                      src={serviceImage(s.slug, s.image)}
                      alt={`${s.title} — илюстрация`}
                      width={800}
                      height={600}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-4">
                      <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-brand/40 to-electric/30 text-fg">
                        <Icon name={s.icon} className="size-5" />
                      </span>
                      <span className="font-mono text-sm font-bold text-fg-dim">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <h2 className="mt-5 text-2xl font-extrabold sm:text-3xl">
                      <Link to={`/services/${s.slug}`} className="hover:text-gradient">
                        {s.title}
                      </Link>
                    </h2>
                    <p className="mt-4 text-fg-muted">{s.shortDescription}</p>
                    {s.features && s.features.length > 0 && (
                      <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                        {s.features.slice(0, 4).map((f) => (
                          <li key={f} className="flex items-start gap-2 text-sm text-fg-muted">
                            <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                            {f}
                          </li>
                        ))}
                      </ul>
                    )}
                    <ButtonLink
                      to={`/services/${s.slug}`}
                      variant="outline"
                      className="mt-8"
                      iconRight={<ArrowRight className="size-4" />}
                      aria-label={`Научете повече за ${s.title}`}
                    >
                      Научете повече
                    </ButtonLink>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <ProcessSection />
      <FinalCta />
    </>
  );
}
