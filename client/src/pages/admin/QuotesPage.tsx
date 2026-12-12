import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Download, Search } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Dropdown } from '@/components/ui/Dropdown';
import { EmptyState, ErrorState, Pagination, Skeleton } from '@/components/ui/misc';
import { useToast } from '@/components/ui/Toast';
import { labelOf, PROJECT_TYPES, QUOTE_STATUSES } from '@/config/site';
import { useDebounced } from '@/hooks/useMisc';
import { AdminPageHeader } from '@/layouts/AdminLayout';
import { adminApi } from '@/services/admin';
import { cn } from '@/utils/cn';
import { formatDateShort } from '@/utils/format';

const STATUS_FILTER = [
  { value: 'active', label: 'Всички активни' },
  { value: 'all', label: 'Всички (вкл. архив)' },
  ...QUOTE_STATUSES.map((s) => ({ value: s.value, label: s.label })),
];
const SORTS = [
  { value: 'newest', label: 'Най-нови първо' },
  { value: 'oldest', label: 'Най-стари първо' },
  { value: 'name', label: 'По име' },
  { value: 'status', label: 'По статус' },
];
const TYPES = [{ value: '', label: 'Всички видове' }, ...PROJECT_TYPES];

export default function QuotesPage() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const status = params.get('status') ?? 'active';
  const sort = params.get('sort') ?? 'newest';
  const unread = params.get('unread') === 'true';
  const projectType = params.get('type') ?? '';
  const [search, setSearch] = useState(params.get('q') ?? '');
  const q = useDebounced(search.trim(), 350);
  const [exporting, setExporting] = useState(false);

  const set = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!('page' in patch)) next.delete('page');
    setParams(next, { replace: true });
  };

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['admin', 'quotes', { page, status, sort, unread, q, projectType }],
    queryFn: () =>
      adminApi.quotes({
        page,
        limit: 20,
        status,
        sort,
        unread: unread ? 'true' : undefined,
        q: q || undefined,
        projectType: projectType || undefined,
      }),
    placeholderData: keepPreviousData,
  });

  const exportCsv = async () => {
    setExporting(true);
    try {
      await adminApi.exportQuotes(status);
    } catch {
      toast.error('Износът не беше успешен');
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Запитвания"
        description={data ? `${data.total} резултата` : 'Всички изпратени запитвания за проекти'}
        actions={
          <Button
            variant="secondary"
            size="sm"
            iconLeft={<Download className="size-4" />}
            onClick={() => void exportCsv()}
            loading={exporting}
          >
            Експорт CSV
          </Button>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1fr_auto]">
        <label className="relative block sm:col-span-2 xl:col-span-1">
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
              set({ q: e.target.value.trim() || undefined });
            }}
            placeholder="Име, имейл, фирма, текст…"
            className="h-10 w-full rounded-xl border border-white/10 bg-ink-850/80 pr-3 pl-10 text-sm text-fg placeholder:text-fg-dim focus:border-brand focus:outline-none"
          />
        </label>
        <Dropdown
          ariaLabel="Статус"
          size="sm"
          value={status}
          onChange={(v) => set({ status: v })}
          options={STATUS_FILTER}
        />
        <Dropdown
          ariaLabel="Вид проект"
          size="sm"
          value={projectType}
          onChange={(v) => set({ type: v || undefined })}
          options={TYPES}
          placeholder="Всички видове"
        />
        <Dropdown
          ariaLabel="Сортиране"
          size="sm"
          value={sort}
          onChange={(v) => set({ sort: v })}
          options={SORTS}
        />
        <button
          type="button"
          aria-pressed={unread}
          onClick={() => set({ unread: unread ? undefined : 'true' })}
          className={cn(
            'h-10 rounded-xl border px-4 text-sm font-bold whitespace-nowrap transition-colors',
            unread ? 'border-magenta bg-magenta/15 text-fg' : 'border-white/10 text-fg-muted hover:text-fg',
          )}
        >
          Само непрочетени
        </button>
      </div>

      {isLoading && (
        <div className="space-y-2">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      )}
      {isError && <ErrorState onRetry={() => void refetch()} />}
      {data && data.items.length === 0 && (
        <EmptyState
          title="Няма намерени запитвания"
          text="Променете филтрите или изчакайте нови запитвания от сайта."
        />
      )}

      {data && data.items.length > 0 && (
        <div className={cn('transition-opacity', isFetching && 'opacity-70')}>
          {/* Таблица за десктоп */}
          <div className="hidden overflow-hidden rounded-2xl border border-white/[0.07] md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-ink-800 text-xs tracking-wider text-fg-dim uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold">
                    Клиент
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    Вид проект
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    Статус
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    Получено
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((qt) => (
                  <tr
                    key={qt._id}
                    className={cn(
                      'border-t border-white/[0.05] transition-colors hover:bg-white/[0.03]',
                      !qt.isRead && 'bg-brand/[0.06]',
                    )}
                  >
                    <td className="px-4 py-3.5">
                      <Link to={`/admin/quotes/${qt._id}`} className="group flex items-center gap-3">
                        {!qt.isRead && (
                          <span
                            className="size-2 shrink-0 rounded-full bg-magenta"
                            aria-label="Непрочетено"
                          />
                        )}
                        <span className="min-w-0">
                          <span
                            className={cn(
                              'block truncate group-hover:text-magenta',
                              !qt.isRead ? 'font-extrabold' : 'font-semibold',
                            )}
                          >
                            {qt.name}
                          </span>
                          <span className="block truncate text-xs text-fg-dim">
                            {qt.email}
                            {qt.company ? ` · ${qt.company}` : ''}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-fg-muted">{labelOf(PROJECT_TYPES, qt.projectType)}</td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={qt.status} />
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-fg-muted tabular-nums">
                      {formatDateShort(qt.createdAt, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Карти за мобилни устройства */}
          <ul className="space-y-3 md:hidden">
            {data.items.map((qt) => (
              <li key={qt._id}>
                <Link
                  to={`/admin/quotes/${qt._id}`}
                  className={cn(
                    'block rounded-2xl border p-4',
                    qt.isRead ? 'border-white/[0.07] bg-ink-800/60' : 'border-brand/40 bg-brand/[0.08]',
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className={cn('truncate', !qt.isRead ? 'font-extrabold' : 'font-semibold')}>
                        {qt.name}
                      </p>
                      <p className="truncate text-xs text-fg-dim">{qt.email}</p>
                    </div>
                    <StatusBadge status={qt.status} />
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm text-fg-muted">{qt.message}</p>
                  <p className="mt-3 flex justify-between text-xs text-fg-dim">
                    <span>{labelOf(PROJECT_TYPES, qt.projectType)}</span>
                    <span>{formatDateShort(qt.createdAt, true)}</span>
                  </p>
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-6">
            <Pagination page={data.page} pages={data.pages} onChange={(p) => set({ page: String(p) })} />
          </div>
        </div>
      )}
    </>
  );
}
