import { AnimatePresence, m } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { useOnClickOutside } from '@/hooks/useOnClickOutside';
import { cn } from '@/utils/cn';
import { CustomScrollbar } from './CustomScrollbar';

export interface DropdownOption<V extends string = string> {
  value: V;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface DropdownProps<V extends string = string> {
  value: V | '' | undefined;
  onChange: (value: V) => void;
  options: readonly DropdownOption<V>[];
  placeholder?: string;
  label?: string;
  /** Скрит етикет за достъпност, когато визуален етикет няма. */
  ariaLabel?: string;
  id?: string;
  name?: string;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  className?: string;
  buttonClassName?: string;
  size?: 'sm' | 'md';
  onBlur?: () => void;
}

/**
 * Изцяло custom dropdown (WAI-ARIA combobox + listbox) — замества native <select>.
 * Клавиатура: ↑/↓, Home/End, Enter/Space, Escape, Tab, търсене по първи букви.
 * Затваряне при клик извън; списъкът се позиционира в portal и се обръща нагоре при липса на място.
 */
export function Dropdown<V extends string = string>({
  value,
  onChange,
  options,
  placeholder = 'Изберете…',
  label,
  ariaLabel,
  id,
  name,
  disabled,
  invalid,
  describedBy,
  className,
  buttonClassName,
  size = 'md',
  onBlur,
}: DropdownProps<V>) {
  const autoId = useId();
  const baseId = id ?? `dd-${autoId}`;
  const listId = `${baseId}-list`;
  const labelId = `${baseId}-label`;
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [pos, setPos] = useState<{ top: number; left: number; width: number; up: boolean; maxH: number }>();
  const typeahead = useRef({ text: '', t: 0 });

  const selectedIndex = useMemo(() => options.findIndex((o) => o.value === value), [options, value]);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  const close = useCallback((focusButton = true) => {
    setOpen(false);
    setActive(-1);
    if (focusButton) buttonRef.current?.focus();
  }, []);

  const refs = useMemo(() => [buttonRef, panelRef], []);
  useOnClickOutside(refs as never, () => close(false), open);

  const place = useCallback(() => {
    const el = buttonRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - r.bottom - 12;
    const spaceAbove = r.top - 12;
    const desired = Math.min(320, options.length * 48 + 12);
    const up = spaceBelow < Math.min(desired, 220) && spaceAbove > spaceBelow;
    const maxH = Math.max(140, Math.min(320, up ? spaceAbove : spaceBelow));
    setPos({ top: up ? r.top - 6 : r.bottom + 6, left: r.left, width: r.width, up, maxH });
  }, [options.length]);

  useLayoutEffect(() => {
    if (!open) return;
    place();
    const onWin = () => place();
    window.addEventListener('resize', onWin);
    window.addEventListener('scroll', onWin, true);
    return () => {
      window.removeEventListener('resize', onWin);
      window.removeEventListener('scroll', onWin, true);
    };
  }, [open, place]);

  useEffect(() => {
    if (!open || active < 0) return;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const firstEnabled = (from: number, dir: 1 | -1) => {
    for (let i = from, n = 0; n < options.length; i += dir, n++) {
      const idx = (i + options.length) % options.length;
      if (!options[idx]?.disabled) return idx;
    }
    return -1;
  };

  const openList = (startAt?: number) => {
    if (disabled) return;
    setOpen(true);
    setActive(startAt ?? (selectedIndex >= 0 ? selectedIndex : firstEnabled(0, 1)));
  };

  const commit = (idx: number) => {
    const opt = options[idx];
    if (!opt || opt.disabled) return;
    onChange(opt.value);
    close();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    const k = e.key;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(k)) {
        e.preventDefault();
        openList(k === 'ArrowUp' ? firstEnabled(options.length - 1, -1) : undefined);
      }
      return;
    }
    switch (k) {
      case 'ArrowDown':
        e.preventDefault();
        setActive((a) => firstEnabled(a + 1, 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActive((a) => firstEnabled(a - 1, -1));
        break;
      case 'Home':
        e.preventDefault();
        setActive(firstEnabled(0, 1));
        break;
      case 'End':
        e.preventDefault();
        setActive(firstEnabled(options.length - 1, -1));
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (active >= 0) commit(active);
        break;
      case 'Escape':
        e.preventDefault();
        close();
        break;
      case 'Tab':
        close(false);
        break;
      default:
        if (k.length === 1 && /\S/.test(k)) {
          const now = Date.now();
          const ta = typeahead.current;
          ta.text = now - ta.t > 700 ? k.toLowerCase() : ta.text + k.toLowerCase();
          ta.t = now;
          const idx = options.findIndex((o) => !o.disabled && o.label.toLowerCase().startsWith(ta.text));
          if (idx >= 0) setActive(idx);
        }
    }
  };

  return (
    <div className={cn('relative', className)}>
      {label && (
        <span id={labelId} className="mb-2 block text-sm font-semibold text-fg">
          {label}
        </span>
      )}
      {name && <input type="hidden" name={name} value={value ?? ''} />}
      <button
        ref={buttonRef}
        id={baseId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={label ? `${labelId} ${baseId}` : undefined}
        aria-label={!label ? ariaLabel : undefined}
        aria-activedescendant={open && active >= 0 ? `${baseId}-opt-${active}` : undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        disabled={disabled}
        onClick={() => (open ? close(false) : openList())}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
        className={cn(
          'flex w-full items-center justify-between gap-3 rounded-xl border bg-ink-850/80 text-left transition-colors',
          size === 'sm' ? 'h-10 px-3.5 text-sm' : 'h-12 px-4 text-[0.95rem]',
          invalid ? 'border-danger/70' : open ? 'border-brand' : 'border-white/10 hover:border-white/20',
          disabled && 'cursor-not-allowed opacity-60',
          buttonClassName,
        )}
      >
        <span className={cn('truncate', selected ? 'text-fg' : 'text-fg-dim')}>
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown
          aria-hidden
          className={cn(
            'size-4 shrink-0 text-fg-dim transition-transform duration-300',
            open && 'rotate-180 text-brand',
          )}
        />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && pos && (
              <m.div
                ref={panelRef}
                initial={{ opacity: 0, y: pos.up ? 6 : -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: pos.up ? 6 : -6, scale: 0.98 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  position: 'fixed',
                  left: pos.left,
                  width: pos.width,
                  maxHeight: pos.maxH,
                  ...(pos.up ? { bottom: window.innerHeight - pos.top } : { top: pos.top }),
                  transformOrigin: pos.up ? 'bottom' : 'top',
                }}
                className="z-[80] flex flex-col overflow-hidden rounded-xl border border-white/10 bg-ink-800 shadow-[0_24px_60px_-20px_rgba(0,0,0,.9)]"
                onMouseDown={(e) => e.preventDefault()}
              >
                <ul
                  ref={listRef}
                  id={listId}
                  role="listbox"
                  aria-labelledby={label ? labelId : undefined}
                  aria-label={!label ? ariaLabel : undefined}
                  tabIndex={-1}
                  className="min-h-0 overflow-y-auto p-1.5 data-has-bar:pr-4"
                >
                  {options.map((o, i) => {
                    const isSel = i === selectedIndex;
                    return (
                      <li
                        key={o.value}
                        id={`${baseId}-opt-${i}`}
                        data-index={i}
                        role="option"
                        aria-selected={isSel}
                        aria-disabled={o.disabled || undefined}
                        onMouseEnter={() => !o.disabled && setActive(i)}
                        onClick={() => commit(i)}
                        className={cn(
                          'flex cursor-pointer items-start justify-between gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
                          i === active && 'bg-brand/20 text-fg',
                          i !== active && 'text-fg-muted',
                          o.disabled && 'cursor-not-allowed opacity-40',
                        )}
                      >
                        <span className="min-w-0">
                          <span className={cn('block truncate', isSel && 'font-bold text-fg')}>
                            {o.label}
                          </span>
                          {o.description && (
                            <span className="mt-0.5 block text-xs text-fg-dim">{o.description}</span>
                          )}
                        </span>
                        {isSel && <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-magenta" />}
                      </li>
                    );
                  })}
                </ul>
                <CustomScrollbar target={listRef} />
              </m.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}
