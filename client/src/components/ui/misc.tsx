import { m, useReducedMotion, type HTMLMotionProps } from 'motion/react';
import { ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import { useState, type ElementType, type ReactNode } from 'react';
import { media } from '@/config/media';
import { cn } from '@/utils/cn';

/* ------------------------------ SmartImage ------------------------------ */
interface SmartImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  fallback?: string;
  /** Ако е true — eager зареждане и висок приоритет (за LCP изображения). */
  priority?: boolean;
}

/** Изображение с lazy loading, async decoding и автоматичен fallback при липсващ файл. */
export function SmartImage({
  src,
  fallback = media.placeholders.fallback,
  priority,
  alt = '',
  className,
  ...rest
}: SmartImageProps) {
  const [failed, setFailed] = useState(false);
  const finalSrc = !src || failed ? fallback : src;
  return (
    <img
      src={finalSrc}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      fetchPriority={priority ? 'high' : 'auto'}
      onError={() => !failed && setFailed(true)}
      className={className}
      {...rest}
    />
  );
}

/* -------------------------------- Reveal -------------------------------- */
interface RevealProps extends HTMLMotionProps<'div'> {
  delay?: number;
  y?: number;
  as?: 'div' | 'li' | 'section' | 'article';
}

/** Плавно появяване при скрол (Intersection Observer чрез motion whileInView). Уважава reduced motion. */
export function Reveal({ children, delay = 0, y = 26, className, as = 'div', ...rest }: RevealProps) {
  const reduced = useReducedMotion();
  const Comp = m[as] as typeof m.div;
  return (
    <Comp
      initial={reduced ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -10% 0px' }}
      transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
      {...rest}
    >
      {children}
    </Comp>
  );
}

/* ---------------------------- SectionHeading ---------------------------- */
export function SectionHeading({
  eyebrow,
  title,
  lead,
  align = 'left',
  as: Tag = 'h2',
  className,
  id,
}: {
  eyebrow?: string;
  title: ReactNode;
  lead?: ReactNode;
  align?: 'left' | 'center';
  as?: ElementType;
  className?: string;
  id?: string;
}) {
  return (
    <Reveal className={cn('max-w-3xl', align === 'center' && 'mx-auto text-center', className)}>
      {eyebrow && (
        <span className="eyebrow">
          <span className="size-1.5 rounded-full bg-magenta shadow-[0_0_12px_#e879f9]" aria-hidden />
          {eyebrow}
        </span>
      )}
      <Tag id={id} className={cn('h-section', eyebrow && 'mt-5')}>
        {title}
      </Tag>
      {lead && <p className="lead mt-5">{lead}</p>}
    </Reveal>
  );
}

/* -------------------------------- Badge -------------------------------- */
const tones = {
  magenta: 'bg-magenta/15 text-magenta border-magenta/30',
  blue: 'bg-electric/15 text-[#93c5fd] border-electric/30',
  amber: 'bg-warning/15 text-warning border-warning/30',
  violet: 'bg-brand/15 text-[#c4b5fd] border-brand/30',
  green: 'bg-success/15 text-success border-success/30',
  red: 'bg-danger/15 text-danger border-danger/30',
  gray: 'bg-white/5 text-fg-muted border-white/10',
} as const;
export type BadgeTone = keyof typeof tones;

export function Badge({
  children,
  tone = 'violet',
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ------------------------------- Skeleton ------------------------------- */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-white/[0.06]', className)} aria-hidden />;
}

export function CardSkeleton({ count = 3, className }: { count?: number; className?: string }) {
  return (
    <div
      className={cn('grid gap-6 sm:grid-cols-2 lg:grid-cols-3', className)}
      role="status"
      aria-label="Зареждане"
    >
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card overflow-hidden p-0">
          <Skeleton className="aspect-[16/10] rounded-none" />
          <div className="space-y-3 p-6">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------ EmptyState ------------------------------ */
export function EmptyState({
  title,
  text,
  icon: Icon = Inbox,
  action,
  className,
}: {
  title: string;
  text?: string;
  icon?: ElementType;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 px-6 py-14 text-center',
        className,
      )}
    >
      <span className="grid size-14 place-items-center rounded-2xl bg-brand/10 text-brand">
        <Icon className="size-6" aria-hidden />
      </span>
      <h3 className="mt-5 text-lg font-bold">{title}</h3>
      {text && <p className="mt-2 max-w-md text-sm text-fg-muted">{text}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/* ------------------------------ Pagination ------------------------------ */
export function Pagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (p: number) => void;
}) {
  if (pages <= 1) return null;
  const nums: (number | '…')[] = [];
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i);
    else if (nums[nums.length - 1] !== '…') nums.push('…');
  }
  const btn =
    'grid h-10 min-w-10 place-items-center rounded-xl border px-3 text-sm font-bold transition-colors';
  return (
    <nav className="flex flex-wrap items-center justify-center gap-2" aria-label="Страници">
      <button
        type="button"
        className={cn(btn, 'border-white/10 text-fg-muted hover:text-fg disabled:opacity-40')}
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label="Предишна страница"
      >
        <ChevronLeft className="size-4" />
      </button>
      {nums.map((n, i) =>
        n === '…' ? (
          <span key={`e${i}`} className="px-1 text-fg-dim">
            …
          </span>
        ) : (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-current={n === page ? 'page' : undefined}
            className={cn(
              btn,
              n === page ? 'border-brand bg-brand/20 text-fg' : 'border-white/10 text-fg-muted hover:text-fg',
            )}
          >
            {n}
          </button>
        ),
      )}
      <button
        type="button"
        className={cn(btn, 'border-white/10 text-fg-muted hover:text-fg disabled:opacity-40')}
        onClick={() => onChange(page + 1)}
        disabled={page >= pages}
        aria-label="Следваща страница"
      >
        <ChevronRight className="size-4" />
      </button>
    </nav>
  );
}

/* --------------------------- ErrorMessage --------------------------- */
export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-danger/30 bg-danger/10 px-6 py-8 text-center">
      <p className="font-bold text-fg">Съдържанието не можа да се зареди</p>
      <p className="mt-1 text-sm text-fg-muted">{message ?? 'Моля, опитайте отново след малко.'}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-full border border-white/15 px-4 py-2 text-sm font-bold hover:bg-white/10"
        >
          Опитай отново
        </button>
      )}
    </div>
  );
}
