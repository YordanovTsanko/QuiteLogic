import { AnimatePresence, m } from 'motion/react';
import { Plus } from 'lucide-react';
import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface AccordionItem {
  id: string;
  title: string;
  content: ReactNode;
}

/** Custom accordion с плавна анимация на височината и навигация със стрелки. */
export function Accordion({
  items,
  defaultOpen,
  allowMultiple = false,
}: {
  items: AccordionItem[];
  defaultOpen?: string;
  allowMultiple?: boolean;
}) {
  const [open, setOpen] = useState<string[]>(defaultOpen ? [defaultOpen] : []);
  const uid = useId();

  const toggle = (id: string) =>
    setOpen((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : allowMultiple ? [...prev, id] : [id],
    );

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>(`[data-acc="${uid}"]`));
    let next = -1;
    if (e.key === 'ArrowDown') next = (index + 1) % buttons.length;
    if (e.key === 'ArrowUp') next = (index - 1 + buttons.length) % buttons.length;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = buttons.length - 1;
    if (next >= 0) {
      e.preventDefault();
      buttons[next]?.focus();
    }
  };

  return (
    <div className="space-y-3">
      {items.map((item, i) => {
        const isOpen = open.includes(item.id);
        const btnId = `${uid}-btn-${i}`;
        const panelId = `${uid}-panel-${i}`;
        return (
          <div
            key={item.id}
            className={cn(
              'rounded-2xl border transition-colors duration-300',
              isOpen
                ? 'border-brand/40 bg-ink-800/80 shadow-glow'
                : 'border-line-soft bg-ink-800/40 hover:border-white/15',
            )}
          >
            <h3 className="m-0">
              <button
                id={btnId}
                data-acc={uid}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(item.id)}
                onKeyDown={(e) => onKey(e, i)}
                className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left text-base font-bold text-fg sm:px-6 sm:text-lg"
              >
                <span>{item.title}</span>
                <span
                  className={cn(
                    'grid size-9 shrink-0 place-items-center rounded-full border transition-all duration-300',
                    isOpen
                      ? 'rotate-45 border-magenta/60 bg-magenta/15 text-magenta'
                      : 'border-white/10 text-fg-muted',
                  )}
                  aria-hidden
                >
                  <Plus className="size-4" />
                </span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <m.div
                  id={panelId}
                  role="region"
                  aria-labelledby={btnId}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <div className="px-5 pb-6 leading-relaxed text-fg-muted sm:px-6">{item.content}</div>
                </m.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
