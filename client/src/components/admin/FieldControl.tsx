import { useQuery } from '@tanstack/react-query';
import { Plus, Trash2, Wand2, X } from 'lucide-react';
import { lazy, Suspense, useId, useState } from 'react';
import { Dropdown } from '@/components/ui/Dropdown';
import { FieldShell, Input, Switch, Textarea } from '@/components/ui/Field';
import { Skeleton, SmartImage } from '@/components/ui/misc';
import { publicQueries } from '@/services/public';
import { cn } from '@/utils/cn';
import { slugify } from '@/utils/format';
import type { FieldDef } from './resources';

const Markdown = lazy(() => import('@/components/content/Markdown'));

interface Props {
  field: FieldDef;
  value: unknown;
  onChange: (v: unknown) => void;
  error?: string;
  sourceValue?: string;
}

function TagList({
  id,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const t = draft.trim();
    if (t && !value.includes(t)) onChange([...value, t]);
    setDraft('');
  };
  return (
    <div className="rounded-xl border border-white/10 bg-ink-850/80 p-2">
      {value.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-1.5">
          {value.map((v, i) => (
            <li
              key={`${v}-${i}`}
              className="inline-flex max-w-full items-center gap-1 rounded-lg bg-brand/15 py-1 pr-1 pl-2.5 text-sm text-fg"
            >
              <span className="truncate">{v}</span>
              <button
                type="button"
                onClick={() => onChange(value.filter((_, j) => j !== i))}
                className="rounded p-0.5 text-fg-dim hover:bg-white/10 hover:text-fg"
                aria-label={`Премахни „${v}“`}
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input
          id={id}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder ?? 'Въведете и натиснете Enter'}
          className="h-9 min-w-0 flex-1 rounded-lg bg-transparent px-2 text-sm text-fg placeholder:text-fg-dim focus:outline-none"
        />
        <button
          type="button"
          onClick={add}
          className="grid size-9 shrink-0 place-items-center rounded-lg border border-white/10 text-fg-muted hover:text-fg"
          aria-label="Добави"
        >
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  );
}

function CategoryPicker({
  type,
  value,
  onChange,
  id,
}: {
  type: 'project' | 'blog';
  value: string;
  onChange: (v: string) => void;
  id: string;
}) {
  const { data } = useQuery(publicQueries.categories(type));
  return (
    <Dropdown
      id={id}
      value={value}
      onChange={onChange}
      options={[
        { value: '', label: 'Без категория' },
        ...(data ?? []).map((c) => ({ value: c._id, label: c.name })),
      ]}
      placeholder="Без категория"
    />
  );
}

export function FieldControl({ field, value, onChange, error, sourceValue }: Props) {
  const id = useId();
  const [preview, setPreview] = useState(false);
  const str = typeof value === 'string' ? value : value === undefined || value === null ? '' : String(value);

  switch (field.type) {
    case 'text':
    case 'url':
      return (
        <Input
          label={field.label}
          required={field.required}
          hint={field.hint}
          error={error}
          maxLength={field.max}
          type={field.type === 'url' ? 'url' : 'text'}
          value={str}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case 'number':
      return (
        <Input
          label={field.label}
          hint={field.hint}
          error={error}
          type="number"
          inputMode="numeric"
          min={0}
          max={9999}
          value={str}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case 'textarea':
      return (
        <Textarea
          label={field.label}
          required={field.required}
          hint={field.hint ?? (field.max ? `До ${field.max} символа (${str.length}).` : undefined)}
          error={error}
          maxLength={field.max}
          rows={field.max && field.max <= 200 ? 2 : 4}
          value={str}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case 'markdown':
      return (
        <FieldShell id={id} label={field.label} required={field.required} hint={field.hint} error={error}>
          <div className="mb-2 flex gap-1 text-xs" role="group" aria-label="Режим">
            {['Редакция', 'Преглед'].map((l, i) => (
              <button
                key={l}
                type="button"
                aria-pressed={preview === (i === 1)}
                onClick={() => setPreview(i === 1)}
                className={cn(
                  'rounded-lg px-3 py-1.5 font-bold',
                  preview === (i === 1) ? 'bg-brand/25 text-fg' : 'text-fg-dim hover:text-fg',
                )}
              >
                {l}
              </button>
            ))}
          </div>
          {preview ? (
            <div className="min-h-48 rounded-xl border border-white/10 bg-ink-850/60 p-5">
              <Suspense fallback={<Skeleton className="h-40" />}>
                <Markdown>{str || '*Няма съдържание*'}</Markdown>
              </Suspense>
            </div>
          ) : (
            <textarea
              id={id}
              rows={14}
              value={str}
              onChange={(e) => onChange(e.target.value)}
              aria-invalid={error ? true : undefined}
              className={cn(
                'w-full resize-y rounded-xl border bg-ink-850/80 px-4 py-3 font-mono text-sm leading-relaxed text-fg focus:border-brand focus:outline-none',
                error ? 'border-danger/70' : 'border-white/10',
              )}
            />
          )}
        </FieldShell>
      );
    case 'slug':
      return (
        <FieldShell id={id} label={field.label} required={field.required} hint={field.hint} error={error}>
          <div className="flex gap-2">
            <input
              id={id}
              value={str}
              onChange={(e) => onChange(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
              aria-invalid={error ? true : undefined}
              className={cn(
                'h-12 min-w-0 flex-1 rounded-xl border bg-ink-850/80 px-4 font-mono text-sm text-fg focus:border-brand focus:outline-none',
                error ? 'border-danger/70' : 'border-white/10',
              )}
            />
            <button
              type="button"
              onClick={() => onChange(slugify(sourceValue ?? ''))}
              className="inline-flex h-12 shrink-0 items-center gap-1.5 rounded-xl border border-white/10 px-3 text-sm font-bold text-fg-muted hover:text-fg"
              title="Генерирай от заглавието (транслитерация)"
            >
              <Wand2 className="size-4" aria-hidden /> <span className="hidden sm:inline">Генерирай</span>
            </button>
          </div>
        </FieldShell>
      );
    case 'list':
      return (
        <FieldShell id={id} label={field.label} hint={field.hint} error={error}>
          <TagList id={id} value={(value as string[]) ?? []} onChange={onChange} />
        </FieldShell>
      );
    case 'images':
      return (
        <FieldShell
          id={id}
          label={field.label}
          hint={field.hint ?? 'Локални пътища, напр. /images/projects/snimka.webp'}
          error={error}
        >
          <TagList
            id={id}
            value={(value as string[]) ?? []}
            onChange={onChange}
            placeholder="/images/projects/..."
          />
          {((value as string[]) ?? []).length > 0 && (
            <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {((value as string[]) ?? []).map((src) => (
                <SmartImage
                  key={src}
                  src={src}
                  alt=""
                  className="aspect-[16/10] w-full rounded-lg border border-white/10 object-cover"
                />
              ))}
            </div>
          )}
        </FieldShell>
      );
    case 'image':
      return (
        <FieldShell id={id} label={field.label} hint={field.hint} error={error}>
          <div className="flex gap-3">
            <input
              id={id}
              value={str}
              onChange={(e) => onChange(e.target.value)}
              placeholder="/images/..."
              aria-invalid={error ? true : undefined}
              className={cn(
                'h-12 min-w-0 flex-1 rounded-xl border bg-ink-850/80 px-4 font-mono text-sm text-fg focus:border-brand focus:outline-none',
                error ? 'border-danger/70' : 'border-white/10',
              )}
            />
            <SmartImage
              src={str || undefined}
              alt=""
              className="size-12 shrink-0 rounded-xl border border-white/10 object-cover"
            />
          </div>
        </FieldShell>
      );
    case 'select':
      return (
        <div>
          <Dropdown
            label={field.label}
            value={str}
            onChange={onChange}
            options={field.options ?? []}
            invalid={Boolean(error)}
          />
          {error && <p className="mt-1.5 text-sm text-danger">{error}</p>}
        </div>
      );
    case 'category':
      return (
        <FieldShell id={id} label={field.label} hint={field.hint} error={error}>
          <CategoryPicker id={id} type={field.categoryType ?? 'project'} value={str} onChange={onChange} />
        </FieldShell>
      );
    case 'boolean':
      return (
        <div
          className={cn(
            'flex min-h-12 flex-col justify-center rounded-xl border border-white/[0.07] bg-ink-850/50 px-4 py-2',
            !field.besideField && 'h-full',
          )}
        >
          <Switch checked={Boolean(value)} onChange={onChange} label={field.label} description={field.hint} />
        </div>
      );
    case 'faq': {
      const items = (value as { question: string; answer: string }[]) ?? [];
      return (
        <FieldShell id={id} label={field.label} hint={field.hint} error={error}>
          <div className="space-y-3">
            {items.map((it, i) => (
              <div key={i} className="rounded-xl border border-white/10 bg-ink-850/60 p-3">
                <div className="flex gap-2">
                  <input
                    aria-label={`Въпрос ${i + 1}`}
                    value={it.question}
                    onChange={(e) =>
                      onChange(items.map((x, j) => (j === i ? { ...x, question: e.target.value } : x)))
                    }
                    placeholder="Въпрос"
                    className="h-10 min-w-0 flex-1 rounded-lg border border-white/10 bg-ink-900 px-3 text-sm text-fg focus:border-brand focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => onChange(items.filter((_, j) => j !== i))}
                    className="grid size-10 place-items-center rounded-lg text-fg-dim hover:bg-danger/10 hover:text-danger"
                    aria-label="Премахни въпроса"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
                <textarea
                  aria-label={`Отговор ${i + 1}`}
                  value={it.answer}
                  rows={2}
                  onChange={(e) =>
                    onChange(items.map((x, j) => (j === i ? { ...x, answer: e.target.value } : x)))
                  }
                  placeholder="Отговор"
                  className="mt-2 w-full rounded-lg border border-white/10 bg-ink-900 px-3 py-2 text-sm text-fg focus:border-brand focus:outline-none"
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() => onChange([...items, { question: '', answer: '' }])}
              className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-white/15 px-4 py-2.5 text-sm font-bold text-fg-muted hover:text-fg"
            >
              <Plus className="size-4" aria-hidden /> Добави въпрос
            </button>
          </div>
        </FieldShell>
      );
    }
    default:
      return null;
  }
}
