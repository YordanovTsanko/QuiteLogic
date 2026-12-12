import { Link } from 'react-router';
import { useSiteSettings } from '@/app/providers';
import { env } from '@/config/site';
import { cn } from '@/utils/cn';

/** Лого: SVG марка + име на фирмата от настройките. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id="lm-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8B5CF6" />
          <stop offset=".55" stopColor="#6D5CF6" />
          <stop offset="1" stopColor="#3B82F6" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#lm-g)" />
      <path
        d="M20 22 L32 15 L44 22 L44 36 L32 43 L20 36 Z"
        fill="none"
        stroke="#fff"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M32 29 L44 22 M32 29 L20 22 M32 29 V43"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        opacity=".85"
      />
      <circle cx="46" cy="46" r="4" fill="#fff" />
    </svg>
  );
}

export function Logo({
  className,
  to = '/',
  compact = false,
}: {
  className?: string;
  to?: string;
  compact?: boolean;
}) {
  const settings = useSiteSettings();
  const name = settings?.company.name ?? env.siteName;
  return (
    <Link
      to={to}
      className={cn(
        'group inline-flex items-center gap-2.5 font-extrabold tracking-tight text-fg',
        className,
      )}
      aria-label={`${name} — начало`}
    >
      <LogoMark className="size-9 shrink-0 transition-transform duration-500 group-hover:rotate-[-8deg] group-hover:scale-105" />
      {!compact && <span className="max-w-[11rem] truncate text-lg sm:max-w-none">{name}</span>}
    </Link>
  );
}
