import { useId } from 'react';
import { Link } from 'react-router';
import { useSiteSettings } from '@/app/providers';
import { env } from '@/config/site';
import { cn } from '@/utils/cn';
import { ACCENT_STOPS, LOGIC_STOPS, MARK, WORDMARK } from './logo-shapes';

function Gradient({
  id,
  box,
  stops,
}: {
  id: string;
  box: readonly [number, number, number, number];
  stops: readonly (readonly [number, string])[];
}) {
  return (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={box[0]} y1={box[1]} x2={box[2]} y2={box[3]}>
      {stops.map(([offset, color]) => (
        <stop key={offset} offset={offset} stopColor={color} />
      ))}
    </linearGradient>
  );
}

/** Само Q — за тесни места (администрация, вход). */
export function LogoMark({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <Gradient id={id} box={MARK.tailBox} stops={ACCENT_STOPS} />
      </defs>
      <path fill="#fff" d={MARK.ring} />
      <path fill={`url(#${id})`} d={MARK.tail} />
    </svg>
  );
}

/** Целият надпис „Quiet Logic“. Полетата горе и долу центрират буквите спрямо менюто. */
function Wordmark({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox={`0 -8 ${WORDMARK.width} 70`} className={className} aria-hidden>
      <defs>
        <Gradient id={`${id}t`} box={WORDMARK.tailBox} stops={ACCENT_STOPS} />
        <Gradient id={`${id}l`} box={WORDMARK.logicBox} stops={LOGIC_STOPS} />
        <Gradient id={`${id}d`} box={WORDMARK.dotBox} stops={ACCENT_STOPS} />
      </defs>
      <path fill="#fff" d={WORDMARK.quiet} />
      <path fill={`url(#${id}t)`} d={WORDMARK.tail} />
      <path fill={`url(#${id}l)`} d={WORDMARK.logic} />
      <path fill={`url(#${id}d)`} d={WORDMARK.dot} />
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
      className={cn('group inline-flex shrink-0 items-center', className)}
      aria-label={`${name} — начало`}
    >
      {compact ? (
        <LogoMark className="size-9 transition-transform duration-500 group-hover:scale-105" />
      ) : (
        <Wordmark className="h-9 w-auto transition-transform duration-500 group-hover:scale-105 sm:h-10" />
      )}
    </Link>
  );
}
