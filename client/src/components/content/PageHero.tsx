import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Backdrop } from '../effects/Backdrop';

export interface Crumb {
  label: string;
  to?: string;
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Навигационна пътека" className="text-sm">
      <ol className="flex flex-wrap items-center gap-1.5 text-fg-dim">
        <li>
          <Link to="/" className="hover:text-fg">
            Начало
          </Link>
        </li>
        {items.map((c, i) => (
          <li key={`${c.label}-${i}`} className="flex items-center gap-1.5">
            <ChevronRight className="size-3.5" aria-hidden />
            {c.to && i < items.length - 1 ? (
              <Link to={c.to} className="hover:text-fg">
                {c.label}
              </Link>
            ) : (
              <span aria-current="page" className="line-clamp-1 text-fg-muted">
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Hero за вътрешните страници — със собствена композиция, различна от началната. */
export function PageHero({
  eyebrow,
  title,
  lead,
  crumbs,
  children,
  aside,
}: {
  eyebrow?: string;
  title: ReactNode;
  lead?: ReactNode;
  crumbs: Crumb[];
  children?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="relative mb-10 overflow-hidden pt-32 pb-16 sm:mb-14 sm:pt-40 sm:pb-20">
      <Backdrop
        variant="hero"
        className="opacity-80 [mask-image:linear-gradient(to_bottom,#000_55%,transparent)]"
      />
      <div className="container-page relative">
        <Breadcrumbs items={crumbs} />
        <div className={aside ? 'mt-8 grid items-end gap-10 lg:grid-cols-[1.3fr_1fr]' : 'mt-8'}>
          <div className="animate-fade-up max-w-4xl">
            {eyebrow && <span className="eyebrow">{eyebrow}</span>}
            <h1 className="h-display mt-5">{title}</h1>
            {lead && <p className="lead mt-6 max-w-2xl">{lead}</p>}
            {children}
          </div>
          {aside && <div className="animate-fade-up [animation-delay:150ms]">{aside}</div>}
        </div>
      </div>
    </section>
  );
}
