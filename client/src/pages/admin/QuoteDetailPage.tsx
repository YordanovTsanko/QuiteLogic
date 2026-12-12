import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  ArrowLeft,
  Mail,
  MailCheck,
  MailWarning,
  MailX,
  Phone,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Dropdown } from '@/components/ui/Dropdown';
import { Textarea } from '@/components/ui/Field';
import { ErrorState } from '@/components/ui/misc';
import { PageSpinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { BUDGETS, labelOf, PROJECT_TYPES, QUOTE_STATUSES, TIMELINES, type QuoteStatus } from '@/config/site';
import { adminApi, type QuoteDetail } from '@/services/admin';
import { ApiError } from '@/services/api';
import { formatDate } from '@/utils/format';

function Row({ label, value }: { label: string; value?: React.ReactNode }) {
  if (!value) return null;
  return (
    <div className="grid grid-cols-[8.5rem_1fr] gap-3 py-2.5 text-sm sm:grid-cols-[10rem_1fr]">
      <dt className="text-fg-dim">{label}</dt>
      <dd className="min-w-0 font-semibold break-words text-fg">{value}</dd>
    </div>
  );
}

const NOTIFY = {
  sent: { icon: MailCheck, text: 'Известието е изпратено', cls: 'text-success' },
  failed: { icon: MailX, text: 'Неуспешно изпращане на известие', cls: 'text-danger' },
  pending: { icon: MailWarning, text: 'Известието чака изпращане', cls: 'text-warning' },
  skipped: { icon: Mail, text: 'SMTP не е конфигуриран — известие не е изпратено', cls: 'text-fg-dim' },
} as const;

export default function QuoteDetailPage() {
  const { id = '' } = useParams();
  const qc = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();
  const [note, setNote] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin', 'quote', id],
    queryFn: async () => {
      const q = await adminApi.quote(id);
      // При отваряне маркираме като прочетено (статус „Ново“ → „Прегледано“).
      if (!q.isRead) {
        const updated = await adminApi.updateQuote(id, { isRead: true });
        void qc.invalidateQueries({ queryKey: ['admin', 'quotes'] });
        return updated;
      }
      return q;
    },
  });

  const onSuccess = (q: QuoteDetail, msg?: string) => {
    qc.setQueryData(['admin', 'quote', id], q);
    void qc.invalidateQueries({ queryKey: ['admin', 'quotes'] });
    void qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    if (msg) toast.success(msg);
  };
  const onError = (e: Error) => toast.error('Грешка', e instanceof ApiError ? e.message : undefined);

  const update = useMutation({
    mutationFn: (body: { status?: QuoteStatus; isRead?: boolean }) => adminApi.updateQuote(id, body),
    onSuccess: (q) => onSuccess(q, 'Промените са запазени'),
    onError,
  });
  const addNote = useMutation({
    mutationFn: () => adminApi.addNote(id, note.trim()),
    onSuccess: (q) => {
      setNote('');
      onSuccess(q, 'Бележката е добавена');
    },
    onError,
  });
  const delNote = useMutation({
    mutationFn: (noteId: string) => adminApi.deleteNote(id, noteId),
    onSuccess: (q) => onSuccess(q, 'Бележката е изтрита'),
    onError,
  });
  const retry = useMutation({
    mutationFn: () => adminApi.retryNotify(id),
    onSuccess: (q) => onSuccess(q),
    onError,
  });
  const remove = useMutation({
    mutationFn: () => adminApi.deleteQuote(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'quotes'] });
      toast.success('Запитването е изтрито');
      navigate('/admin/quotes', { replace: true });
    },
    onError,
  });

  if (isLoading) return <PageSpinner />;
  if (error || !data)
    return (
      <ErrorState
        message={error instanceof ApiError ? error.message : undefined}
        onRetry={() => void refetch()}
      />
    );

  const n = data.notification ? NOTIFY[data.notification.status] : undefined;

  return (
    <>
      <Link
        to="/admin/quotes"
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-fg-muted hover:text-fg"
      >
        <ArrowLeft className="size-4" aria-hidden /> Всички запитвания
      </Link>

      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold sm:text-3xl">{data.name}</h1>
            <StatusBadge status={data.status} />
          </div>
          <p className="mt-1.5 text-sm text-fg-muted">Получено на {formatDate(data.createdAt, true)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => update.mutate({ isRead: !data.isRead })}
            loading={update.isPending && update.variables?.isRead !== undefined}
          >
            {data.isRead ? 'Маркирай като ново' : 'Маркирай като прегледано'}
          </Button>
          {data.status !== 'archived' && (
            <Button
              variant="secondary"
              size="sm"
              iconLeft={<Archive className="size-4" />}
              onClick={() => update.mutate({ status: 'archived' })}
            >
              Архивирай
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="text-danger hover:bg-danger/10 hover:text-danger"
            iconLeft={<Trash2 className="size-4" />}
            onClick={() => setConfirmDelete(true)}
          >
            Изтрий
          </Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-white/[0.07] bg-ink-800/70 p-5 sm:p-6">
            <h2 className="text-base font-extrabold">Описание на проекта</h2>
            <p className="mt-4 leading-relaxed whitespace-pre-wrap text-fg-muted">{data.message}</p>
          </section>

          <section className="rounded-2xl border border-white/[0.07] bg-ink-800/70 p-5 sm:p-6">
            <h2 className="text-base font-extrabold">Вътрешни бележки</h2>
            {data.notes.length === 0 && <p className="mt-3 text-sm text-fg-dim">Все още няма бележки.</p>}
            <ul className="mt-4 space-y-3">
              {data.notes.map((nt) => (
                <li key={nt._id} className="rounded-xl border border-white/[0.06] bg-ink-900/60 p-4">
                  <p className="text-sm whitespace-pre-wrap text-fg">{nt.text}</p>
                  <div className="mt-2 flex items-center justify-between text-xs text-fg-dim">
                    <span>
                      {nt.authorName ?? 'Администратор'} · {formatDate(nt.createdAt, true)}
                    </span>
                    <button
                      type="button"
                      className="rounded px-1.5 py-0.5 hover:bg-danger/10 hover:text-danger"
                      onClick={() => delNote.mutate(nt._id)}
                      aria-label="Изтрий бележката"
                    >
                      Изтрий
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <form
              className="mt-5 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (note.trim()) addNote.mutate();
              }}
            >
              <Textarea
                label="Нова бележка"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={4000}
                placeholder="Видима само за администраторите"
              />
              <Button type="submit" size="sm" disabled={!note.trim()} loading={addNote.isPending}>
                Добави бележка
              </Button>
            </form>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-white/[0.07] bg-ink-800/70 p-5 sm:p-6">
            <h2 className="text-base font-extrabold">Статус</h2>
            <Dropdown
              className="mt-4"
              ariaLabel="Статус на запитването"
              value={data.status}
              onChange={(v) => update.mutate({ status: v as QuoteStatus })}
              options={QUOTE_STATUSES.map((s) => ({ value: s.value, label: s.label }))}
            />
          </section>

          <section className="rounded-2xl border border-white/[0.07] bg-ink-800/70 p-5 sm:p-6">
            <h2 className="text-base font-extrabold">Данни за контакт</h2>
            <dl className="mt-2 divide-y divide-white/[0.05]">
              <Row
                label="Имейл"
                value={
                  <a href={`mailto:${data.email}`} className="text-magenta hover:underline">
                    {data.email}
                  </a>
                }
              />
              <Row
                label="Телефон"
                value={
                  data.phone && (
                    <a
                      href={`tel:${data.phone.replace(/[^\d+]/g, '')}`}
                      className="inline-flex items-center gap-1 hover:text-magenta"
                    >
                      <Phone className="size-3.5" aria-hidden />
                      {data.phone}
                    </a>
                  )
                }
              />
              <Row label="Фирма" value={data.company} />
              <Row label="Вид проект" value={labelOf(PROJECT_TYPES, data.projectType)} />
              <Row label="Бюджет" value={data.budget && labelOf(BUDGETS, data.budget)} />
              <Row label="Срок" value={data.timeline && labelOf(TIMELINES, data.timeline)} />
              <Row
                label="Съгласие"
                value={data.consent?.accepted ? `Да · ${formatDate(data.consent.acceptedAt, true)}` : 'Не'}
              />
            </dl>
          </section>

          <section className="rounded-2xl border border-white/[0.07] bg-ink-800/70 p-5 sm:p-6">
            <h2 className="text-base font-extrabold">Източник</h2>
            <dl className="mt-2 divide-y divide-white/[0.05]">
              <Row label="Начална страница" value={data.source?.landingPath} />
              <Row label="Препращащ сайт" value={data.source?.referrerHost} />
              <Row label="UTM source" value={data.source?.utmSource} />
              <Row label="UTM medium" value={data.source?.utmMedium} />
              <Row label="UTM campaign" value={data.source?.utmCampaign} />
            </dl>
            {!data.source?.landingPath && !data.source?.referrerHost && (
              <p className="mt-2 text-sm text-fg-dim">Директно посещение.</p>
            )}
          </section>

          {n && (
            <section className="rounded-2xl border border-white/[0.07] bg-ink-800/70 p-5 sm:p-6">
              <h2 className="text-base font-extrabold">Имейл известие</h2>
              <p className={`mt-3 flex items-center gap-2 text-sm font-semibold ${n.cls}`}>
                <n.icon className="size-4" aria-hidden /> {n.text}
              </p>
              {data.notification?.lastError && (
                <p className="mt-2 text-xs break-words text-fg-dim">{data.notification.lastError}</p>
              )}
              {(data.notification?.status === 'failed' || data.notification?.status === 'pending') && (
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-4"
                  iconLeft={<RefreshCw className="size-4" />}
                  loading={retry.isPending}
                  onClick={() => retry.mutate()}
                >
                  Опитай отново
                </Button>
              )}
            </section>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Изтриване на запитване"
        text="Запитването и бележките към него ще бъдат изтрити окончателно. Ако искате само да го скриете, използвайте „Архивирай“."
        onConfirm={() => remove.mutate()}
        loading={remove.isPending}
      />
    </>
  );
}
