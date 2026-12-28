import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import { cn } from '@/utils/cn';
import { Spinner } from './Spinner';

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'outline' | 'danger';
type Size = 'sm' | 'md' | 'lg';

const base =
  'group relative inline-flex max-w-full shrink-0 select-none items-center justify-center gap-2 overflow-hidden rounded-full font-bold whitespace-nowrap transition-[transform,box-shadow,background-color,border-color,color] duration-300 ease-[var(--ease-out-expo)] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-55 active:scale-[0.97]';

const variants: Record<Variant, string> = {
  primary:
    'text-white bg-[linear-gradient(110deg,#7c3aed,#8b5cf6_35%,#3b82f6_70%,#7c3aed)] bg-[length:220%_100%] bg-left hover:bg-right shadow-[0_10px_30px_-10px_rgba(139,92,246,.8)] hover:shadow-[0_16px_44px_-12px_rgba(139,92,246,.95)]',
  accent:
    'text-white bg-[linear-gradient(110deg,#7c3aed,#c026d3_50%,#7c3aed)] bg-[length:220%_100%] bg-left hover:bg-right shadow-[0_10px_30px_-10px_rgba(192,38,211,.75)] hover:shadow-[0_16px_44px_-12px_rgba(192,38,211,.9)]',
  secondary: 'text-fg bg-white/[0.06] border border-white/10 hover:bg-white/[0.1] hover:border-white/20',
  outline: 'text-fg border border-brand/50 hover:border-magenta hover:bg-brand/10',
  ghost: 'text-fg-muted hover:text-fg hover:bg-white/[0.06]',
  danger: 'text-white bg-danger/90 hover:bg-danger shadow-[0_10px_30px_-12px_rgba(248,113,113,.7)]',
};

const sizes: Record<Size, string> = {
  sm: 'h-9 px-4 text-sm',
  md: 'h-11 px-5.5 text-[0.95rem]',
  lg: 'h-13 px-7 text-base',
};

interface CommonProps {
  variant?: Variant;
  size?: Size;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
  className?: string;
  children?: ReactNode;
}

export interface ButtonProps extends CommonProps, Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    iconLeft,
    iconRight,
    loading,
    className,
    children,
    type = 'button',
    disabled,
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(base, variants[variant], sizes[size], className)}
      {...rest}
    >
      {loading ? <Spinner className="size-4" decorative /> : iconLeft}
      <span>{children}</span>
      {!loading && iconRight}
    </button>
  );
});

export interface ButtonLinkProps extends CommonProps, Omit<LinkProps, 'className' | 'children'> {}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  iconLeft,
  iconRight,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link className={cn(base, variants[variant], sizes[size], className)} {...rest}>
      {iconLeft}
      <span>{children}</span>
      {iconRight}
    </Link>
  );
}
