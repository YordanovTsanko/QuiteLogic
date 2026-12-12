import { cn } from '@/utils/cn';

export function Spinner({
  className,
  label = 'Зареждане',
  decorative = false,
}: {
  className?: string;
  label?: string;
  decorative?: boolean;
}) {
  return (
    <svg
      className={cn('size-5 animate-spin', className)}
      viewBox="0 0 24 24"
      fill="none"
      {...(decorative ? { 'aria-hidden': true } : { role: 'status', 'aria-label': label })}
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".2" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function PageSpinner() {
  return (
    <div className="grid min-h-[50vh] place-items-center text-brand">
      <Spinner className="size-8" />
    </div>
  );
}
