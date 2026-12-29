import { Check } from 'lucide-react';
import {
  forwardRef,
  useCallback,
  useId,
  useRef,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { cn } from '@/utils/cn';
import { CustomScrollbar } from './CustomScrollbar';

const control =
  'w-full rounded-xl border bg-ink-850/80 px-4 text-[0.95rem] text-fg placeholder:text-fg-dim transition-colors focus:border-brand focus:outline-none focus-visible:outline-none focus:ring-4 focus:ring-brand/15';

interface FieldShellProps {
  id: string;
  label?: string;
  required?: boolean;
  optional?: boolean;
  hint?: string;
  error?: string;
  /** Показва се вдясно под полето (напр. брояч на символите). */
  counter?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function FieldShell({
  id,
  label,
  required,
  optional,
  hint,
  error,
  counter,
  children,
  className,
}: FieldShellProps) {
  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={id}
          className="mb-2 flex items-baseline justify-between gap-2 text-sm font-semibold text-fg"
        >
          <span>
            {label}
            {required && (
              <span className="ml-0.5 text-magenta" aria-hidden>
                *
              </span>
            )}
          </span>
          {optional && <span className="text-xs font-medium text-fg-dim">незадължително</span>}
        </label>
      )}
      {children}
      <div className={cn(counter != null && 'flex items-start justify-between gap-4')}>
        {hint && !error && (
          <p id={`${id}-hint`} className="mt-1.5 text-xs text-fg-dim">
            {hint}
          </p>
        )}
        {error && (
          <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-danger">
            {error}
          </p>
        )}
        {counter}
      </div>
    </div>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  wrapperClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, optional, required, id, className, wrapperClassName, ...rest },
  ref,
) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldShell
      id={fid}
      label={label}
      hint={hint}
      error={error}
      required={required}
      optional={optional}
      className={wrapperClassName}
    >
      <input
        ref={ref}
        id={fid}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fid}-error` : hint ? `${fid}-hint` : undefined}
        className={cn(
          control,
          'h-12',
          error ? 'border-danger/70' : 'border-white/10 hover:border-white/20',
          className,
        )}
        {...rest}
      />
    </FieldShell>
  );
});

/** „123 / 5000“ — жълто при 90% от лимита, розово-червено при достигнат лимит. */
function CharCounter({ id, count, max }: { id: string; count: number; max: number }) {
  const full = count >= max;
  return (
    <p
      id={`${id}-count`}
      className={cn(
        'mt-1.5 ml-auto shrink-0 text-right text-xs font-semibold tabular-nums transition-colors',
        full ? 'text-danger' : count >= max * 0.9 ? 'text-warning' : 'text-fg-dim',
      )}
    >
      {count} / {max}
      <span className="sr-only"> символа</span>
      <span role="status" className={cn(full ? 'block' : 'sr-only')}>
        {full && 'Достигнахте лимита'}
      </span>
    </p>
  );
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Текущ брой символи — заедно с maxLength показва брояч под полето. */
  count?: number;
  /** Може ли да се разтяга от долния десен ъгъл. */
  resizable?: boolean;
  label?: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  wrapperClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  {
    label,
    hint,
    error,
    optional,
    required,
    id,
    className,
    wrapperClassName,
    rows = 5,
    count,
    resizable = true,
    maxLength,
    ...rest
  },
  ref,
) {
  const innerRef = useRef<HTMLTextAreaElement>(null);
  const setRefs = useCallback(
    (el: HTMLTextAreaElement | null) => {
      innerRef.current = el;
      if (typeof ref === 'function') ref(el);
      else if (ref) ref.current = el;
    },
    [ref],
  );
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldShell
      id={fid}
      label={label}
      hint={hint}
      error={error}
      required={required}
      optional={optional}
      counter={
        count != null && maxLength ? <CharCounter id={fid} count={count} max={maxLength} /> : undefined
      }
      className={wrapperClassName}
    >
      <div className="relative">
        <textarea
          ref={setRefs}
          id={fid}
          rows={rows}
          maxLength={maxLength}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${fid}-error` : hint ? `${fid}-hint` : undefined}
          className={cn(
            control,
            'block py-3 leading-relaxed',
            resizable ? 'resize-y' : 'resize-none',
            error ? 'border-danger/70' : 'border-white/10 hover:border-white/20',
            className,
          )}
          {...rest}
        />
        <CustomScrollbar target={innerRef} />
      </div>
    </FieldShell>
  );
});

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode;
  error?: string;
}

/** Custom checkbox — визуално стилизиран, но базиран на native input за пълна достъпност. */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, error, id, className, ...rest },
  ref,
) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={className}>
      <label
        htmlFor={fid}
        className="group flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-fg-muted"
      >
        <span className="relative mt-0.5 grid size-5 shrink-0 place-items-center">
          <input
            ref={ref}
            id={fid}
            type="checkbox"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${fid}-error` : undefined}
            className={cn(
              'peer absolute inset-0 size-5 cursor-pointer appearance-none rounded-md border bg-ink-850 transition-colors checked:border-brand checked:bg-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magenta',
              error ? 'border-danger/70' : 'border-white/20 group-hover:border-white/35',
            )}
            {...rest}
          />
          <Check
            className="pointer-events-none relative size-3.5 text-white opacity-0 transition-opacity peer-checked:opacity-100"
            strokeWidth={3.5}
            aria-hidden
          />
        </span>
        <span>{label}</span>
      </label>
      {error && (
        <p id={`${fid}-error`} role="alert" className="mt-1.5 pl-8 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
});

/** Превключвател (switch) — за настройки и cookie категории. */
export function Switch({
  checked,
  onChange,
  disabled,
  label,
  description,
  id,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  label: string;
  description?: string;
  id?: string;
}) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={cn('flex justify-between gap-4', description ? 'items-start' : 'items-center')}>
      <div>
        <label
          htmlFor={fid}
          className={cn('font-bold text-fg', disabled ? 'cursor-default' : 'cursor-pointer')}
        >
          {label}
        </label>
        {description && (
          <p id={`${fid}-desc`} className="mt-1 text-sm text-fg-muted">
            {description}
          </p>
        )}
      </div>
      <button
        id={fid}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={description ? `${fid}-desc` : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-7 w-12 shrink-0 rounded-full border transition-colors duration-300',
          checked ? 'border-brand bg-brand' : 'border-white/15 bg-ink-700',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 left-0.5 size-5.5 rounded-full bg-white shadow transition-transform duration-300',
            checked && 'translate-x-5',
          )}
        />
      </button>
    </div>
  );
}
