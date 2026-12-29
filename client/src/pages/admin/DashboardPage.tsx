import { useQuery } from '@tanstack/react-query';
import { Eye, Inbox, MailOpen, MousePointerClick, Percent, Users } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CustomScrollbar } from '@/components/ui/CustomScrollbar';
import { Dropdown } from '@/components/ui/Dropdown';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/misc';
import { AdminPageHeader } from '@/layouts/AdminLayout';
import { adminApi, type Bucket } from '@/services/admin';
import { formatNumber } from '@/utils/format';

/* Палитра (валидирана с dataviz validator спрямо тъмната повърхност #141033):
   серия 1 — виолетово #9887ef, серия 2 — аквамарин #00a888. Едноцветните барове ползват серия 1. */
const C = {
  s1: '#9887ef',
  s2: '#00a888',
  grid: 'rgba(255,255,255,.06)',
  axis: '#8b86ad',
  text: '#edebfa',
  surface: '#141033',
};

const PERIODS = [
  { value: '7', label: 'Последните 7 дни' },
  { value: '30', label: 'Последните 30 дни' },
  { value: '90', label: 'Последните 90 дни' },
  { value: '365', label: 'Последните 12 месеца' },
] as const;

const SOURCE_LABELS: Record<string, string> = {
  direct: 'Директно',
  search: 'Търсачки',
  social: 'Социални мрежи',
  referral: 'Препращащи сайтове',
  campaign: 'Кампании (UTM)',
  internal: 'Вътрешни',
};
const DEVICE_LABELS: Record<string, string> = {
  desktop: 'Компютър',
  mobile: 'Телефон',
  tablet: 'Таблет',
  unknown: 'Неизвестно',
};

const dayLabel = (d: string) => {
  const [, m, day] = d.split('-');
  return `${day}.${m}`;
};

function Kpi({ icon, label, value, hint }: { icon: ReactNode; label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-ink-800/70 p-5">
      <div className="flex items-center gap-2 text-sm font-semibold text-fg-muted">
        <span className="grid size-8 place-items-center rounded-lg bg-brand/15 text-brand">{icon}</span>
        {label}
      </div>
      <p className="mt-3 text-3xl font-extrabold tracking-tight tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-fg-dim">{hint}</p>}
    </div>
  );
}

function Panel({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-white/[0.07] bg-ink-800/70 p-5 sm:p-6 ${className ?? ''}`}>
      <h2 className="text-base font-extrabold">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function TooltipBox({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-ink-900/95 px-3.5 py-2.5 text-sm shadow-xl">
      <p className="font-bold text-fg">{label && /^\d{4}-/.test(label) ? dayLabel(label) : label}</p>
      {payload.map((p) => (
        <p key={p.name} className="mt-1 flex items-center gap-2 text-fg-muted">
          <span className="size-2.5 rounded-full" style={{ background: p.color }} aria-hidden />
          {p.name}: <span className="font-bold text-fg tabular-nums">{formatNumber(p.value)}</span>
        </p>
      ))}
    </div>
  );
}

/** Хоризонтални ленти — едноцветни (величина, не идентичност). */
function BarList({
  items,
  labels,
  empty = 'Няма данни за периода.',
}: {
  items: Bucket[];
  labels?: Record<string, string>;
  empty?: string;
}) {
  if (!items.length) return <p className="py-6 text-center text-sm text-fg-dim">{empty}</p>;
  const max = Math.max(...items.map((i) => i.count));
  return (
    <ul className="space-y-2.5">
      {items.map((i) => (
        <li
          key={i.key}
          className="group relative"
          title={`${i.label ?? labels?.[i.key] ?? i.key}: ${formatNumber(i.count)}`}
        >
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-fg-muted group-hover:text-fg">
              {i.label ?? labels?.[i.key] ?? i.key}
            </span>
            <span className="font-bold tabular-nums">{formatNumber(i.count)}</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.05]">
            <div
              className="h-full rounded-full"
              style={{ width: `${Math.max(3, (i.count / max) * 100)}%`, background: C.s1 }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function DashboardPage() {
  const tableRef = useRef<HTMLDivElement>(null);
  const [days, setDays] = useState('30');
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'dashboard', days],
    queryFn: () => adminApi.dashboard(Number(days)),
  });
  const periodLabel = PERIODS.find((p) => p.value === days)?.label.toLowerCase();
  const hasTraffic = (data?.views.period ?? 0) > 0;

  return (
    <>
      <AdminPageHeader
        title="Табло"
        description="Реални данни от собствената анонимна аналитика и запитванията."
        actions={
          <Dropdown
            ariaLabel="Период"
            value={days}
            onChange={setDays}
            options={PERIODS}
            size="sm"
            className="w-56"
          />
        }
      />

      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      )}
      {isError && <ErrorState onRetry={() => void refetch()} />}

      {data && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi
              icon={<Eye className="size-4" />}
              label="Посещения днес"
              value={formatNumber(data.views.today)}
              hint={`Общо: ${formatNumber(data.views.total)}`}
            />
            <Kpi
              icon={<Eye className="size-4" />}
              label="Последните 7 дни"
              value={formatNumber(data.views.last7)}
              hint={`30 дни: ${formatNumber(data.views.last30)}`}
            />
            <Kpi
              icon={<Users className="size-4" />}
              label="Уникални посетители"
              value={formatNumber(data.uniqueVisitors.period)}
              hint="Само при съгласие за аналитика"
            />
            <Kpi
              icon={<MousePointerClick className="size-4" />}
              label="Визити (сесии)"
              value={formatNumber(data.visits.period)}
              hint={periodLabel}
            />
            <Kpi
              icon={<Inbox className="size-4" />}
              label="Запитвания"
              value={formatNumber(data.quotes.period)}
              hint={`Общо: ${formatNumber(data.quotes.total)}`}
            />
            <Kpi
              icon={<Percent className="size-4" />}
              label="Конверсия"
              value={
                data.quotes.conversionRate === null ? '—' : `${formatNumber(data.quotes.conversionRate, 2)}%`
              }
              hint="Запитвания ÷ визити"
            />
            <Kpi
              icon={<Inbox className="size-4" />}
              label="Нови запитвания"
              value={formatNumber(data.quotes.new)}
            />
            <Kpi
              icon={<MailOpen className="size-4" />}
              label="Непрочетени"
              value={formatNumber(data.quotes.unread)}
            />
          </div>

          {!hasTraffic && data.quotes.period === 0 ? (
            <EmptyState
              title="Все още няма данни за този период"
              text="Статистиките ще се появят автоматично, когато сайтът започне да получава посещения. Не генерираме фалшиви данни."
            />
          ) : (
            <>
              <Panel title={`Посещения и визити — ${periodLabel}`}>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.series} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                      <defs>
                        <linearGradient id="gv" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0" stopColor={C.s1} stopOpacity={0.3} />
                          <stop offset="1" stopColor={C.s1} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke={C.grid} vertical={false} />
                      <XAxis
                        dataKey="date"
                        tickFormatter={dayLabel}
                        stroke={C.axis}
                        tickLine={false}
                        axisLine={false}
                        fontSize={12}
                        minTickGap={24}
                      />
                      <YAxis
                        stroke={C.axis}
                        tickLine={false}
                        axisLine={false}
                        fontSize={12}
                        allowDecimals={false}
                        width={44}
                      />
                      <Tooltip content={<TooltipBox />} cursor={{ stroke: 'rgba(255,255,255,.25)' }} />
                      <Legend wrapperStyle={{ fontSize: 13, color: C.text }} iconType="circle" />
                      <Area
                        type="monotone"
                        dataKey="views"
                        name="Прегледи на страници"
                        stroke={C.s1}
                        strokeWidth={2}
                        fill="url(#gv)"
                        activeDot={{ r: 5, stroke: C.surface, strokeWidth: 2 }}
                      />
                      <Area
                        type="monotone"
                        dataKey="visits"
                        name="Визити"
                        stroke={C.s2}
                        strokeWidth={2}
                        fill="transparent"
                        activeDot={{ r: 5, stroke: C.surface, strokeWidth: 2 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <details className="mt-3 text-sm">
                  <summary className="cursor-pointer text-fg-dim hover:text-fg">Покажи като таблица</summary>
                  <div className="relative mt-3">
                    <div
                      ref={tableRef}
                      className="max-h-64 overflow-auto rounded-xl border border-white/[0.06]"
                    >
                      <table className="w-full text-left">
                        <thead className="sticky top-0 bg-ink-800 text-fg-dim">
                          <tr>
                            <th className="px-3 py-2 font-semibold">Дата</th>
                            <th className="px-3 py-2 text-right font-semibold">Прегледи</th>
                            <th className="px-3 py-2 text-right font-semibold">Визити</th>
                            <th className="px-3 py-2 text-right font-semibold">Запитвания</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.series.map((r) => (
                            <tr key={r.date} className="border-t border-white/[0.04]">
                              <td className="px-3 py-1.5">{dayLabel(r.date)}</td>
                              <td className="px-3 py-1.5 text-right tabular-nums">{r.views}</td>
                              <td className="px-3 py-1.5 text-right tabular-nums">{r.visits}</td>
                              <td className="px-3 py-1.5 text-right tabular-nums">{r.quotes}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <CustomScrollbar target={tableRef} />
                  </div>
                </details>
              </Panel>

              <Panel title={`Запитвания по дни — ${periodLabel}`}>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.series} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                      <CartesianGrid stroke={C.grid} vertical={false} />
                      <XAxis
                        dataKey="date"
                        tickFormatter={dayLabel}
                        stroke={C.axis}
                        tickLine={false}
                        axisLine={false}
                        fontSize={12}
                        minTickGap={24}
                      />
                      <YAxis
                        stroke={C.axis}
                        tickLine={false}
                        axisLine={false}
                        fontSize={12}
                        allowDecimals={false}
                        width={44}
                      />
                      <Tooltip content={<TooltipBox />} cursor={{ fill: 'rgba(255,255,255,.05)' }} />
                      <Bar
                        dataKey="quotes"
                        name="Запитвания"
                        fill={C.s1}
                        radius={[4, 4, 0, 0]}
                        maxBarSize={22}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Panel>

              <div className="grid gap-6 lg:grid-cols-2">
                <Panel title="Най-посещавани страници">
                  <BarList items={data.topPages} />
                </Panel>
                <Panel title="Източници на трафик">
                  <BarList items={data.sources} labels={SOURCE_LABELS} />
                </Panel>
                <Panel title="Най-посещавани услуги">
                  <BarList items={data.topServices} />
                </Panel>
                <Panel title="Най-разглеждани проекти">
                  <BarList items={data.topProjects} />
                </Panel>
                <Panel title="Препращащи сайтове (referral)">
                  <BarList items={data.referrers} />
                </Panel>
                <Panel title="Устройства">
                  <BarList items={data.devices} labels={DEVICE_LABELS} />
                </Panel>
                <Panel title="UTM кампании">
                  <BarList items={data.campaigns} empty="Няма посещения с UTM параметри." />
                </Panel>
                <Panel title="Кликвания и събития">
                  <BarList
                    items={Object.entries(data.events).map(([key, count]) => ({ key, count }))}
                    labels={{
                      cta_click: 'CTA бутони',
                      quote_submit: 'Изпратени запитвания',
                      phone_click: 'Клик на телефон',
                      email_click: 'Клик на имейл',
                      project_open: 'Отваряне на проект',
                      service_open: 'Отваряне на услуга',
                    }}
                  />
                </Panel>
              </div>
            </>
          )}

          <p className="text-xs text-fg-dim">
            Аналитиката е анонимна: без бисквитки, IP адреси и fingerprinting. Уникални посетители се броят
            само при съгласие.{' '}
            <Link to="/admin/quotes" className="underline">
              Към запитванията →
            </Link>
          </p>
        </div>
      )}
    </>
  );
}
