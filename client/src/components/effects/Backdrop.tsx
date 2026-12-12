import { cn } from '@/utils/cn';

/** Многослоен декоративен фон: радиални градиенти, решетка и много лек шум. Чист CSS, без JS. */
export function Backdrop({
  className,
  variant = 'hero',
}: {
  className?: string;
  variant?: 'hero' | 'section' | 'cta';
}) {
  return (
    <div className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)} aria-hidden>
      {variant === 'hero' && (
        <>
          <div className="absolute -top-64 left-[-10%] h-[60vmax] w-[60vmax] animate-float rounded-full bg-[radial-gradient(circle,rgba(124,58,237,.45),transparent_62%)] blur-2xl" />
          <div className="absolute top-24 right-[-15%] h-[55vmax] w-[55vmax] animate-float rounded-full bg-[radial-gradient(circle,rgba(59,130,246,.32),transparent_60%)] blur-2xl [animation-delay:-4s]" />
          <div className="absolute top-[28rem] left-[30%] h-[45vmax] w-[45vmax] rounded-full bg-[radial-gradient(circle,rgba(232,121,249,.22),transparent_60%)] blur-2xl" />
          <div className="grid-bg" />
        </>
      )}
      {variant === 'section' && (
        <div className="absolute top-1/2 left-1/2 h-[40rem] w-[60rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(42,15,107,.55),transparent_65%)]" />
      )}
      {variant === 'cta' && (
        <>
          <div className="absolute inset-0 bg-[radial-gradient(120%_120%_at_0%_0%,rgba(124,58,237,.55),transparent_55%),radial-gradient(120%_120%_at_100%_100%,rgba(59,130,246,.45),transparent_55%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(135deg,#2a0f6b_0%,#1b1645_50%,#0f1b4d_100%)] opacity-70 mix-blend-multiply" />
        </>
      )}
      <div className="noise" />
    </div>
  );
}
