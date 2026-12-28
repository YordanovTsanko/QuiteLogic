import { AnimatePresence, m } from 'motion/react';
import { ArrowUp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router';

/** Плавен скрол до началото; при „намалено движение“ в системата — веднага. */
function smoothToTop() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, left: 0, behavior: reduced ? 'auto' : 'smooth' });
}

/**
 * Скрол при навигация:
 * - към друга страница → директно в началото й;
 * - линк към страницата, на която вече сме (напр. „Как работим“ на /process) → плавно догоре;
 * - филтър с replace (напр. категориите в /projects) или „Назад“ в същата страница → не мърдаме;
 * - #anchor → плавно до елемента.
 */
export function ScrollToTop() {
  const { pathname, search, hash, key } = useLocation();
  const navigationType = useNavigationType();
  const previous = useRef<{ pathname: string; search: string } | null>(null);

  useEffect(() => {
    const prev = previous.current;
    previous.current = { pathname, search };
    if (hash) {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    if (prev?.pathname === pathname) {
      const sameUrl = prev.search === search;
      if (navigationType === 'PUSH' || (navigationType === 'REPLACE' && sameUrl)) smoothToTop();
      return;
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    // Фокус към основното съдържание за screen reader потребители.
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [pathname, search, hash, key, navigationType]);
  return null;
}

/** Бутон „Обратно горе“. */
export function BackToTop() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 900);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <m.button
          type="button"
          initial={{ opacity: 0, scale: 0.8, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: 12 }}
          onClick={smoothToTop}
          className="glass fixed right-4 bottom-4 z-40 grid size-12 place-items-center rounded-full bg-ink-800/80 text-fg shadow-glow transition-colors hover:bg-brand/30 sm:right-6 sm:bottom-6"
          aria-label="Обратно в началото на страницата"
        >
          <ArrowUp className="size-5" aria-hidden />
        </m.button>
      )}
    </AnimatePresence>
  );
}
