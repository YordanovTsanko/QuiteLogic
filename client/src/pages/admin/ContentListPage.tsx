import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { RESOURCES } from '@/components/admin/resources';
import { ButtonLink } from '@/components/ui/Button';
import { Dropdown } from '@/components/ui/Dropdown';
import { EmptyState, ErrorState, Pagination, Skeleton } from '@/components/ui/misc';
import { useToast } from '@/components/ui/Toast';
import { useDebounced } from '@/hooks/useMisc';
import { AdminPageHeader } from '@/layouts/AdminLayout';
import { adminApi } from '@/services/admin';
import { ApiError } from '@/services/api';

type Doc = Record<string, unknown> & { _id: string };

const PUBLISH_FILTER = [
  { value: '', label: 'Всички' },
  { value: 'true', label: 'Публикувани' },
  { value: 'false', label: 'Чернови' },
];
const TYPE_FILTER = [
  { value: '', label: 'Всички типове' },
  { value: 'project', label: 'Проекти' },
  { value: 'blog', label: 'Блог' },
];

export default function ContentListPage() {
  const { resource = '' } = useParams();
  const cfg = RESOURCES[resource];
  const qc = useQueryClient();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [toDelete, setToDelete] = useState<Doc | null>(null);
  const q = useDebounced(search.trim(), 300);

  const hasPublish = cfg?.fields.some((f) => f.name === 'isPublished');
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'content', resource, { page, q, filter }],
    queryFn: () =>
      adminApi.list<Doc>(resource, {
        page,
        limit: 20,
        q: q || undefined,
        ...(resource === 'categories' ? { type: filter || undefined } : { published: filter || undefined }),
      }),
    enabled: Boolean(cfg),
    placeholderData: keepPreviousData,
  });

  const remove = useMutation({
    mutationFn: (id: string) => adminApi.remove(resource, id),
    onSuccess: () => {
      toast.success('Записът е изтрит');
      setToDelete(null);
      void qc.invalidateQueries({ queryKey: ['admin', 'content', resource] });
      void qc.invalidateQueries({ queryKey: [resource === 'faq' ? 'faq' : resource] });
    },
    onError: (e) => {
      toast.error('Изтриването не е успешно', e instanceof ApiError ? e.message : undefined);
      setToDelete(null);
    },
  });

  if (!cfg) return <Navigate to="/admin" replace />;

  return (
    <>
      <AdminPageHeader
        title={cfg.title}
        description={cfg.description}
        actions={
          <ButtonLink to={`/admin/${resource}/new`} size="sm" iconLeft={<Plus className="size-4" />}>
            Нов запис
          </ButtonLink>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_14rem]">
        <label className="relative block">
          <span className="sr-only">Търсене</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fg-dim"
            aria-hidden
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Търсене…"
            className="h-10 w-full rounded-xl border border-white/10 bg-ink-850/80 pr-3 pl-10 text-sm text-fg placeholder:text-fg-dim focus:border-brand focus:outline-none"
          />
        </label>
        {(hasPublish || resource === 'categories') && (
          <Dropdown
            ariaLabel="Филтър"
            size="sm"
            value={filter}
            onChange={(v) => {
              setFilter(v);
              setPage(1);
            }}
            options={resource === 'categories' ? TYPE_FILTER : PUBLISH_FILTER}
          />
        )}
      </div>

      {isLoading && (
        <div className="space-y-2">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      )}
      {isError && <ErrorState onRetry={() => void refetch()} />}
      {data && data.items.length === 0 && (
        <EmptyState
          title="Няма записи"
          text={q ? 'Няма резултати за това търсене.' : `Създайте първия запис в „${cfg.title}“.`}
          action={
            <ButtonLink to={`/admin/${resource}/new`} size="sm" iconLeft={<Plus className="size-4" />}>
              Нов запис
            </ButtonLink>
          }
        />
      )}

      {data && data.items.length > 0 && (
        <>
          <ul className="divide-y divide-white/[0.05] overflow-hidden rounded-2xl border border-white/[0.07] bg-ink-800/50">
            {data.items.map((d) => {
              const url = cfg.publicUrl?.(d);
              return (
                <li
                  key={d._id}
                  className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5"
                >
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/admin/${resource}/${d._id}`}
                      className="block truncate font-bold hover:text-magenta"
                    >
                      {cfg.primary(d) || '(без заглавие)'}
                    </Link>
                    {typeof d.slug === 'string' && (
                      <p className="truncate font-mono text-xs text-fg-dim">/{d.slug}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-fg-muted">
                    {cfg.columns.map((c) => (
                      <span key={c.label} className={c.className}>
                        <span className="sr-only">{c.label}: </span>
                        {c.render(d)}
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-1">
                    {url && (
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener"
                        className="grid size-9 place-items-center rounded-lg text-fg-dim hover:bg-white/10 hover:text-fg"
                        aria-label="Отвори на сайта"
                      >
                        <ExternalLink className="size-4" />
                      </a>
                    )}
                    <Link
                      to={`/admin/${resource}/${d._id}`}
                      className="grid size-9 place-items-center rounded-lg text-fg-dim hover:bg-white/10 hover:text-fg"
                      aria-label="Редактирай"
                    >
                      <Pencil className="size-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setToDelete(d)}
                      className="grid size-9 place-items-center rounded-lg text-fg-dim hover:bg-danger/10 hover:text-danger"
                      aria-label="Изтрий"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mt-6">
            <Pagination page={data.page} pages={data.pages} onChange={setPage} />
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        title={`Изтриване на ${cfg.singular}`}
        text={`„${toDelete ? cfg.primary(toDelete) : ''}“ ще бъде изтрит(а) окончателно. Действието не може да бъде отменено.`}
        onConfirm={() => toDelete && remove.mutate(toDelete._id)}
        loading={remove.isPending}
      />
    </>
  );
}
