import { AnimatePresence, m } from 'motion/react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { useCallback, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import type { NavItem } from '@/config/site';
import { useOnClickOutside } from '@/hooks/useOnClickOutside';
import { cn } from '@/utils/cn';

/**
 * Custom dropdown за основната навигация (disclosure pattern).
 * Отваряне: hover (мишка), клик, Enter/Space/↓. Навигация: ↑/↓/Home/End. Затваряне: Escape, клик извън, Tab извън.
 */
export function NavDropdown({ item }: { item: NavItem }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const { pathname } = useLocation();
  const active = pathname === item.to || pathname.startsWith(`${item.to}/`);

  const close = useCallback((focus = false) => {
    setOpen(false);
    if (focus) btnRef.current?.focus();
  }, []);

  const refs = useMemo(() => [wrapRef], []);
  useOnClickOutside(refs as never, () => close(), open);
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setOpen(false);
  }

  const links = () =>
    Array.from(panelRef.current?.querySelectorAll<HTMLAnchorElement>('a[data-nav-item]') ?? []);

  const focusLink = (idx: number) => {
    const l = links();
    if (!l.length) return;
    l[(idx + l.length) % l.length]?.focus();
  };

  const onButtonKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setOpen(true);
      requestAnimationFrame(() => requestAnimationFrame(() => focusLink(0)));
    } else if (e.key === 'Escape') {
      close(true);
    }
  };

  const onPanelKey = (e: KeyboardEvent) => {
    const l = links();
    const idx = l.indexOf(document.activeElement as HTMLAnchorElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      focusLink(idx + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (idx <= 0) btnRef.current?.focus();
      else focusLink(idx - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      focusLink(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      focusLink(l.length - 1);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close(true);
    }
  };

  const onHover = (v: boolean) => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setOpen(v), v ? 60 : 160);
  };

  return (
    <div
      ref={wrapRef}
      className="relative"
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      onBlur={(e) => {
        if (!wrapRef.current?.contains(e.relatedTarget as Node)) close();
      }}
    >
      <button
        ref={btnRef}
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onButtonKey}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[0.94rem] font-semibold transition-colors',
          active || open ? 'text-fg' : 'text-fg-muted hover:text-fg',
        )}
      >
        {item.label}
        <ChevronDown
          className={cn('size-4 transition-transform duration-300', open && 'rotate-180 text-magenta')}
          aria-hidden
        />
      </button>

      <AnimatePresence>
        {open && (
          <m.div
            ref={panelRef}
            id={`${id}-panel`}
            onKeyDown={onPanelKey}
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="absolute top-full left-1/2 z-50 w-[min(42rem,calc(100vw-2rem))] -translate-x-1/2 pt-3"
          >
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-ink-800 p-2 shadow-[0_30px_80px_-24px_rgba(0,0,0,.95)]">
              <ul className="grid gap-1 sm:grid-cols-2">
                {item.children?.map((child) => (
                  <li key={child.to}>
                    <NavLink
                      to={child.to}
                      data-nav-item
                      className={({ isActive }) =>
                        cn(
                          'group flex items-start gap-3 rounded-xl px-3.5 py-3 transition-colors hover:bg-white/[0.06] focus-visible:bg-white/[0.06]',
                          isActive && 'bg-brand/15',
                        )
                      }
                    >
                      <span
                        className="mt-1 size-2 shrink-0 rounded-full bg-gradient-to-br from-brand to-electric shadow-[0_0_10px_rgba(139,92,246,.8)]"
                        aria-hidden
                      />
                      <span>
                        <span className="block text-sm font-bold text-fg">{child.label}</span>
                        {child.description && (
                          <span className="mt-0.5 block text-xs text-fg-dim">{child.description}</span>
                        )}
                      </span>
                    </NavLink>
                  </li>
                ))}
              </ul>
              <Link
                to={item.to}
                data-nav-item
                className="mt-1 flex items-center justify-between rounded-xl bg-gradient-to-r from-brand/20 to-electric/10 px-4 py-3 text-sm font-bold text-fg hover:from-brand/30"
              >
                Всички услуги
                <ArrowUpRight className="size-4" aria-hidden />
              </Link>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
