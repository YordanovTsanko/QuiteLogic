import { AnimatePresence, m } from 'motion/react';
import { ArrowRight, ChevronDown, Menu, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import { ButtonLink } from '@/components/ui/Button';
import { CustomScrollbar } from '@/components/ui/CustomScrollbar';
import { mainNav, type NavItem } from '@/config/site';
import { useLockBodyScroll, useScrolled } from '@/hooks/useMisc';
import { sendEvent } from '@/services/analytics';
import { cn } from '@/utils/cn';
import { Logo } from './Logo';
import { NavDropdown } from './NavDropdown';

export function Header() {
  const scrolled = useScrolled(16);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setMobileOpen(false);
  }

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter,padding] duration-500',
        scrolled || mobileOpen
          ? 'border-b border-white/[0.07] bg-ink-900/75 py-2.5 backdrop-blur-xl'
          : 'border-b border-transparent py-4',
      )}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-[60] focus:rounded-full focus:bg-brand focus:px-4 focus:py-2 focus:font-bold focus:text-white"
      >
        Към основното съдържание
      </a>
      <div className="container-page flex items-center justify-between gap-4">
        <Logo />

        <nav aria-label="Основна навигация" className="hidden xl:block">
          <ul className="flex items-center gap-0.5">
            {mainNav.map((item) => (
              <li key={item.label}>
                {item.children ? (
                  <NavDropdown item={item} />
                ) : (
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      cn(
                        'relative rounded-full px-3.5 py-2 text-[0.94rem] font-semibold transition-colors',
                        isActive ? 'text-fg' : 'text-fg-muted hover:text-fg',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {item.label}
                        {isActive && (
                          <m.span
                            layoutId="nav-active"
                            className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-gradient-to-r from-brand via-magenta to-electric"
                            aria-hidden
                          />
                        )}
                      </>
                    )}
                  </NavLink>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <span className="hidden sm:block">
            <ButtonLink
              to="/contact"
              size="sm"
              iconRight={<ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />}
              onClick={() => sendEvent('cta_click', 'header')}
            >
              Обсъди проект
            </ButtonLink>
          </span>
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={mobileOpen ? 'Затвори менюто' : 'Отвори менюто'}
            className="grid size-11 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-fg transition-colors hover:bg-white/10 xl:hidden"
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} />
    </header>
  );
}

function MobileNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  useLockBodyScroll(open);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <m.div
          id="mobile-nav"
          ref={panelRef}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-x-0 top-full h-[calc(100dvh-100%)] border-t border-white/[0.06] bg-ink-900/97 backdrop-blur-xl xl:hidden"
        >
          <div ref={scrollRef} className="h-full overflow-y-auto">
            <nav aria-label="Мобилна навигация" className="container-page py-6">
              <ul className="space-y-1">
                {mainNav.map((item, i) => (
                  <m.li
                    key={item.label}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.03 * i }}
                  >
                    {item.children ? <MobileGroup item={item} /> : <MobileLink item={item} />}
                  </m.li>
                ))}
              </ul>
              <ButtonLink
                to="/contact"
                size="lg"
                className="mt-8 w-full"
                iconRight={<ArrowRight className="size-5" />}
                onClick={() => sendEvent('cta_click', 'mobile-menu')}
              >
                Обсъди проект
              </ButtonLink>
            </nav>
          </div>
          <CustomScrollbar target={scrollRef} />
        </m.div>
      )}
    </AnimatePresence>
  );
}

function MobileLink({ item }: { item: NavItem }) {
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      className={({ isActive }) =>
        cn(
          'flex min-h-12 items-center rounded-2xl px-4 text-lg font-bold transition-colors',
          isActive ? 'bg-brand/15 text-fg' : 'text-fg-muted hover:bg-white/[0.05] hover:text-fg',
        )
      }
    >
      {item.label}
    </NavLink>
  );
}

function MobileGroup({ item }: { item: NavItem }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={id}
        className="flex min-h-12 w-full items-center justify-between rounded-2xl px-4 text-lg font-bold text-fg-muted hover:bg-white/[0.05] hover:text-fg"
      >
        {item.label}
        <ChevronDown
          className={cn('size-5 transition-transform duration-300', open && 'rotate-180 text-magenta')}
          aria-hidden
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <m.ul
            id={id}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden pl-3"
          >
            {[{ label: 'Всички услуги', to: item.to }, ...(item.children ?? [])].map((c) => (
              <li key={c.to}>
                <NavLink
                  to={c.to}
                  end
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-11 items-center rounded-xl px-4 text-base font-semibold',
                      isActive ? 'text-magenta' : 'text-fg-muted hover:text-fg',
                    )
                  }
                >
                  {c.label}
                </NavLink>
              </li>
            ))}
          </m.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
