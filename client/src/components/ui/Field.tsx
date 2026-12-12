import { Check } from 'lucide-react';
import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { cn } from '@/utils/cn';

const control =
  'w-full rounded-xl border bg-ink-850/80 px-4 text-[0.95rem] text-fg placeholder:text-fg-dim transition-colors focus:border-brand focus:outline-none focus-visible:outline-none focus:ring-4 focus:ring-brand/15';

interface FieldShellProps {
  id: string;
  label?: string;
  required?: boolean;
  optional?: boolean;
  hint?: string;
  error?: string;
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

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  wrapperClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, error, optional, required, id, className, wrapperClassName, rows = 5, ...rest },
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
      <textarea
        ref={ref}
        id={fid}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fid}-error` : hint ? `${fid}-hint` : undefined}
        className={cn(
          control,
          'resize-y py-3 leading-relaxed',
          error ? 'border-danger/70' : 'border-white/10 hover:border-white/20',
          className,
        )}
        {...rest}
      />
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
    <div className="flex items-start justify-between gap-4">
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
