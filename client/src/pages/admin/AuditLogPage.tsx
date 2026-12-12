import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Badge, EmptyState, ErrorState, Pagination, Skeleton } from '@/components/ui/misc';
import { AdminPageHeader } from '@/layouts/AdminLayout';
import { adminApi } from '@/services/admin';
import { formatDateShort } from '@/utils/format';

const ACTIONS: Record<string, string> = {
  'auth.login': 'Вход',
  'auth.logout': 'Изход',
  'auth.password_change': 'Смяна на парола',
  'quote.update': 'Промяна на запитване',
  'quote.note': 'Бележка към запитване',
  'quote.note_delete': 'Изтрита бележка',
  'quote.delete': 'Изтрито запитване',
  'quote.export': 'CSV износ',
  'settings.update': 'Промяна на настройки',
  'settings.smtp_test': 'Тест на SMTP',
};

const label = (a: string) => {
  if (ACTIONS[a]) return ACTIONS[a];
  const [entity, op] = a.split('.');
  const ops: Record<string, string> = { create: 'Създаване', update: 'Редакция', delete: 'Изтриване' };
  const ents: Record<string, string> = {
    service: 'услуга',
    project: 'проект',
    blog: 'статия',
    category: 'категория',
    faq: 'въпрос',
  };
  return `${ops[op ?? ''] ?? op} — ${ents[entity ?? ''] ?? entity}`;
};

export default function AuditLogPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'audit', page],
    queryFn: () => adminApi.audit(page),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <AdminPageHeader
        title="Журнал на действията"
        description="Важни административни действия и опити за вход. Записите се изтриват автоматично след конфигурирания срок."
      />
      {isLoading && <Skeleton className="h-96" />}
      {isError && <ErrorState onRetry={() => void refetch()} />}
      {data && data.items.length === 0 && <EmptyState title="Журналът е празен" />}
      {data && data.items.length > 0 && (
        <>
          <ul className="divide-y divide-white/[0.05] overflow-hidden rounded-2xl border border-white/[0.07] bg-ink-800/50">
            {data.items.map((e) => (
              <li
                key={e._id}
                className="flex flex-col gap-1.5 px-4 py-3.5 text-sm sm:flex-row sm:items-center sm:gap-4 sm:px-5"
              >
                <span className="w-36 shrink-0 text-fg-dim tabular-nums">
                  {formatDateShort(e.createdAt, true)}
                </span>
                <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                  <span className="font-bold">{label(e.action)}</span>
                  {!e.success && <Badge tone="red">Неуспешно</Badge>}
                  {e.summary && <span className="truncate text-fg-muted">— {e.summary}</span>}
                </span>
                <span className="truncate text-xs text-fg-dim">
                  {e.adminEmail ?? '—'}
                  {e.ipAnon ? ` · ${e.ipAnon}` : ''}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-6">
            <Pagination page={data.page} pages={data.pages} onChange={setPage} />
          </div>
        </>
      )}
    </>
  );
}
