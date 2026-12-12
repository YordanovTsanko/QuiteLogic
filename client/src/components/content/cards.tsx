import { ArrowUpRight, Clock } from 'lucide-react';
import { Link } from 'react-router';
import { blogImage, projectImage } from '@/config/media';
import { sendEvent } from '@/services/analytics';
import type { BlogSummary, ProjectSummary, ServiceSummary } from '@/types/api';
import { cn } from '@/utils/cn';
import { formatDate } from '@/utils/format';
import { Icon } from '../ui/Icon';
import { Badge, SmartImage } from '../ui/misc';

export function ServiceCard({
  service,
  index = 0,
  className,
}: {
  service: ServiceSummary;
  index?: number;
  className?: string;
}) {
  return (
    <Link
      to={`/services/${service.slug}`}
      onClick={() => sendEvent('service_open', service.slug)}
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-3xl border border-white/[0.07] bg-gradient-to-b from-ink-800/90 to-ink-850/90 p-6 transition-all duration-500 ease-[var(--ease-out-expo)] hover:-translate-y-1.5 hover:border-brand/40 hover:shadow-glow sm:p-7',
        className,
      )}
    >
      <span
        className="pointer-events-none absolute -top-24 -right-24 size-56 rounded-full bg-brand/0 blur-3xl transition-colors duration-700 group-hover:bg-brand/25"
        aria-hidden
      />
      <div className="flex items-start justify-between gap-4">
        <span className="relative grid size-14 place-items-center rounded-2xl border border-white/10 bg-gradient-to-br from-brand/30 via-brand/10 to-electric/20 text-fg shadow-[inset_0_1px_0_rgba(255,255,255,.15)] transition-transform duration-500 group-hover:scale-110 group-hover:rotate-[-6deg]">
          <Icon name={service.icon} className="size-6" />
        </span>
        <span className="font-mono text-sm font-bold text-fg-dim">{String(index + 1).padStart(2, '0')}</span>
      </div>
      <h3 className="mt-6 text-xl font-extrabold">{service.title}</h3>
      <p className="mt-3 flex-1 text-[0.95rem] leading-relaxed text-fg-muted">{service.shortDescription}</p>
      <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-fg">
        Научете повече
        <ArrowUpRight
          className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-magenta"
          aria-hidden
        />
      </span>
    </Link>
  );
}

export function ProjectCard({
  project,
  priority,
  className,
  large,
}: {
  project: ProjectSummary;
  priority?: boolean;
  className?: string;
  large?: boolean;
}) {
  return (
    <article
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-3xl border border-white/[0.07] bg-ink-800/70 transition-all duration-500 hover:-translate-y-1 hover:border-brand/40 hover:shadow-glow',
        className,
      )}
    >
      <div
        className={cn(
          'relative overflow-hidden',
          large ? 'aspect-[16/10] lg:aspect-[16/9]' : 'aspect-[16/10]',
        )}
      >
        <SmartImage
          src={projectImage(project.image)}
          alt={`${project.title} — визуализация`}
          priority={priority}
          width={1600}
          height={1000}
          className="size-full object-cover transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.04]"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-ink-900/80 via-transparent to-transparent"
          aria-hidden
        />
        <div className="absolute top-4 left-4 flex flex-wrap gap-2">
          {project.category && (
            <Badge tone="violet" className="bg-ink-900/85! backdrop-blur">
              {project.category.name}
            </Badge>
          )}
          {project.isPlaceholder && (
            <Badge tone="gray" className="bg-ink-900/85! backdrop-blur">
              Примерен проект
            </Badge>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <h3 className="text-xl font-extrabold">
          <Link
            to={`/projects/${project.slug}`}
            className="after:absolute after:inset-0"
            onClick={() => sendEvent('project_open', project.slug)}
          >
            {project.title}
          </Link>
        </h3>
        <p className="mt-3 flex-1 text-[0.95rem] leading-relaxed text-fg-muted">{project.summary}</p>
        {project.technologies?.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Използвани технологии">
            {project.technologies.slice(0, 5).map((t) => (
              <li
                key={t}
                className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs font-semibold text-fg-muted"
              >
                {t}
              </li>
            ))}
          </ul>
        )}
        <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-fg" aria-hidden>
          Разгледай проекта
          <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-magenta" />
        </span>
      </div>
    </article>
  );
}

export function BlogCard({ post, className }: { post: BlogSummary; className?: string }) {
  return (
    <article
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-3xl border border-white/[0.07] bg-ink-800/70 transition-all duration-500 hover:-translate-y-1 hover:border-brand/40',
        className,
      )}
    >
      <div className="aspect-[16/9] overflow-hidden">
        <SmartImage
          src={blogImage(post.coverImage)}
          alt=""
          width={1200}
          height={675}
          className="size-full object-cover transition-transform duration-[1.2s] group-hover:scale-[1.04]"
        />
      </div>
      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center gap-3 text-xs text-fg-dim">
          {post.category && <Badge tone="violet">{post.category.name}</Badge>}
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3.5" aria-hidden /> {post.readingMinutes} мин
          </span>
        </div>
        <h3 className="mt-4 text-lg leading-snug font-extrabold">
          <Link to={`/blog/${post.slug}`} className="after:absolute after:inset-0">
            {post.title}
          </Link>
        </h3>
        <p className="mt-3 flex-1 text-sm leading-relaxed text-fg-muted">{post.excerpt}</p>
      </div>
    </article>
  );
}
