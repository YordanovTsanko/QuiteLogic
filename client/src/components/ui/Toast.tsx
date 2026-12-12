import { AnimatePresence, m } from 'motion/react';
import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

type Tone = 'success' | 'error' | 'info';
interface ToastItem {
  id: number;
  tone: Tone;
  title: string;
  message?: string;
}

interface ToastApi {
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);

  const remove = useCallback((id: number) => setItems((l) => l.filter((t) => t.id !== id)), []);
  const push = useCallback(
    (tone: Tone, title: string, message?: string) => {
      const id = ++seq.current;
      setItems((l) => [...l.slice(-3), { id, tone, title, message }]);
      setTimeout(() => remove(id), tone === 'error' ? 7000 : 4500);
    },
    [remove],
  );

  const api = useMemo<ToastApi>(
    () => ({
      success: (t, m) => push('success', t, m),
      error: (t, m) => push('error', t, m),
      info: (t, m) => push('info', t, m),
    }),
    [push],
  );

  const icons = { success: CheckCircle2, error: TriangleAlert, info: Info };

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-3 px-4 sm:bottom-6 sm:right-6 sm:left-auto sm:items-end"
        aria-live="polite"
        aria-atomic="false"
      >
        <AnimatePresence>
          {items.map((t) => {
            const Icon = icons[t.tone];
            return (
              <m.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 20, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40 }}
                role={t.tone === 'error' ? 'alert' : 'status'}
                className={cn(
                  'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-white/10 bg-ink-800 p-4 shadow-[0_20px_50px_-20px_rgba(0,0,0,.9)]',
                  t.tone === 'success' && 'border-success/40',
                  t.tone === 'error' && 'border-danger/50',
                  t.tone === 'info' && 'border-electric/40',
                )}
              >
                <Icon
                  className={cn(
                    'mt-0.5 size-5 shrink-0',
                    t.tone === 'success' && 'text-success',
                    t.tone === 'error' && 'text-danger',
                    t.tone === 'info' && 'text-electric',
                  )}
                  aria-hidden
                />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-fg">{t.title}</p>
                  {t.message && <p className="mt-0.5 text-sm text-fg-muted">{t.message}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => remove(t.id)}
                  className="rounded-full p-1 text-fg-dim hover:bg-white/10 hover:text-fg"
                  aria-label="Затвори известието"
                >
                  <X className="size-4" />
                </button>
              </m.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast трябва да се използва в ToastProvider');
  return ctx;
}
