import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { GlowField } from '@/components/effects/GlowField';
import { ButtonLink } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

/** Карта с етикет, изречение и бутон — „Принципът ни“, „Следваща стъпка“, „Още направления“. */
export function PromoCard({
  label,
  text,
  to,
  cta,
  className,
  compact = false,
}: {
  label: string;
  text: ReactNode;
  to: string;
  cta: string;
  className?: string;
  /** Заглавие с размера на съседните малки карти (напр. стъпките в „Как работим“). */
  compact?: boolean;
}) {
  return (
    <GlowField
      className={cn(
        'flex flex-col justify-center overflow-hidden rounded-3xl border border-white/[0.08] bg-ink-800/70',
        compact ? 'p-6' : 'p-7',
        className,
      )}
    >
      <p className="text-sm font-bold tracking-wider text-fg-dim uppercase">{label}</p>
      <p className={cn('mt-3 font-extrabold', compact ? 'text-lg' : 'text-xl leading-snug sm:text-2xl')}>
        {text}
      </p>
      <ButtonLink
        to={to}
        variant="ghost"
        size={compact ? 'sm' : 'md'}
        className={cn('mt-6 -ml-3 self-start', compact && 'px-3!')}
        iconRight={<ArrowRight className="size-4" />}
      >
        {cta}
      </ButtonLink>
    </GlowField>
  );
}
