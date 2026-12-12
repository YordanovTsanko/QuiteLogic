import { getEnv } from '../config/env.js';
import { AnalyticsEvent, type ANALYTICS_EVENTS } from '../models/AnalyticsEvent.js';
import { PageView } from '../models/PageView.js';
import { Quote } from '../models/Quote.js';
import { Project, Service } from '../models/content.js';
import { classifySource, referrerHost, type DeviceType } from '../utils/request-info.js';

const TZ = 'Europe/Sofia';

export function ownHosts(): string[] {
  const env = getEnv();
  const hosts = new Set<string>();
  for (const u of [env.APP_URL, env.CLIENT_URL, env.COMPANY_WEBSITE]) {
    if (!u) continue;
    try {
      hosts.add(new URL(u).hostname.replace(/^www\./, ''));
    } catch {
      /* ignore */
    }
  }
  for (const d of [env.DOMAIN, env.DOMAIN_WWW]) if (d) hosts.add(d.replace(/^www\./, ''));
  return [...hosts];
}

export type PageType = 'home' | 'service' | 'project' | 'blog' | 'page' | 'contact' | 'legal' | 'other';

export interface PageViewInput {
  path: string;
  pageType: PageType;
  refSlug?: string;
  isEntry: boolean;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  visitorId?: string;
}

export async function recordPageView(input: PageViewInput, device: DeviceType): Promise<boolean> {
  if (device === 'bot') return false;
  const host = referrerHost(input.referrer);
  const source = classifySource({
    referrerHost: host,
    ownHosts: ownHosts(),
    utmSource: input.utmSource,
    utmMedium: input.utmMedium,
  });
  await PageView.create({
    path: input.path.split('?')[0]?.slice(0, 300),
    pageType: input.pageType,
    refSlug: input.refSlug || undefined,
    isEntry: input.isEntry,
    referrerHost: source === 'internal' ? undefined : host,
    source,
    utmSource: input.utmSource || undefined,
    utmMedium: input.utmMedium || undefined,
    utmCampaign: input.utmCampaign || undefined,
    device,
    visitorId: input.visitorId,
  });
  return true;
}

export async function recordEvent(
  input: { name: (typeof ANALYTICS_EVENTS)[number]; label?: string; path?: string; visitorId?: string },
  device: DeviceType,
): Promise<boolean> {
  if (device === 'bot') return false;
  await AnalyticsEvent.create({ ...input, device });
  return true;
}

const startOfTodaySofia = (): Date => {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  // Отместване на часовата зона за днешната дата в София.
  const offsetMin = sofiaOffsetMinutes(now);
  return new Date(new Date(`${parts}T00:00:00Z`).getTime() - offsetMin * 60_000);
};

function sofiaOffsetMinutes(date: Date): number {
  const s = new Intl.DateTimeFormat('en-US', { timeZone: TZ, timeZoneName: 'longOffset' }).format(date);
  const m = /GMT([+-])(\d{2}):?(\d{2})?/.exec(s);
  if (!m) return 0;
  const sign = m[1] === '-' ? -1 : 1;
  return sign * (Number(m[2]) * 60 + Number(m[3] ?? 0));
}

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);

type Bucket = { _id: string | null; count: number };
const toList = (rows: Bucket[]) =>
  rows.filter((r) => r._id).map((r) => ({ key: r._id as string, count: r.count }));

/** Агрегирани данни за dashboard-а. Връща само реални данни; при липса — празни масиви и нули. */
export async function buildDashboard(days: number) {
  const since = daysAgo(days);
  const today = startOfTodaySofia();

  const [
    total,
    todayCount,
    last7,
    last30,
    periodViews,
    periodVisits,
    uniqueRows,
    quotesTotal,
    quotesNew,
    quotesUnread,
    quotesPeriod,
    facet,
    eventsRows,
  ] = await Promise.all([
    PageView.estimatedDocumentCount(),
    PageView.countDocuments({ createdAt: { $gte: today } }),
    PageView.countDocuments({ createdAt: { $gte: daysAgo(7) } }),
    PageView.countDocuments({ createdAt: { $gte: daysAgo(30) } }),
    PageView.countDocuments({ createdAt: { $gte: since } }),
    PageView.countDocuments({ createdAt: { $gte: since }, isEntry: true }),
    PageView.aggregate<{ n: number }>([
      { $match: { createdAt: { $gte: since }, visitorId: { $exists: true, $ne: null } } },
      { $group: { _id: '$visitorId' } },
      { $count: 'n' },
    ]),
    Quote.estimatedDocumentCount(),
    Quote.countDocuments({ status: 'new' }),
    Quote.countDocuments({ isRead: false, status: { $ne: 'archived' } }),
    Quote.countDocuments({ createdAt: { $gte: since } }),
    PageView.aggregate<{
      pages: Bucket[];
      services: Bucket[];
      projects: Bucket[];
      sources: Bucket[];
      referrers: Bucket[];
      devices: Bucket[];
      campaigns: Bucket[];
      daily: { _id: string; views: number; visits: number }[];
    }>([
      { $match: { createdAt: { $gte: since } } },
      {
        $facet: {
          pages: [{ $group: { _id: '$path', count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 10 }],
          services: [
            { $match: { pageType: 'service', refSlug: { $exists: true } } },
            { $group: { _id: '$refSlug', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 },
          ],
          projects: [
            { $match: { pageType: 'project', refSlug: { $exists: true } } },
            { $group: { _id: '$refSlug', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 },
          ],
          sources: [
            { $match: { isEntry: true } },
            { $group: { _id: '$source', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
          ],
          referrers: [
            { $match: { isEntry: true, referrerHost: { $exists: true, $ne: null } } },
            { $group: { _id: '$referrerHost', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 },
          ],
          devices: [
            { $match: { isEntry: true } },
            { $group: { _id: '$device', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
          ],
          campaigns: [
            { $match: { utmCampaign: { $exists: true, $ne: null } } },
            {
              $group: {
                _id: { $concat: [{ $ifNull: ['$utmSource', '—'] }, ' / ', '$utmCampaign'] },
                count: { $sum: 1 },
              },
            },
            { $sort: { count: -1 } },
            { $limit: 10 },
          ],
          daily: [
            {
              $group: {
                _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TZ } },
                views: { $sum: 1 },
                visits: { $sum: { $cond: ['$isEntry', 1, 0] } },
              },
            },
            { $sort: { _id: 1 } },
          ],
        },
      },
    ]),
    AnalyticsEvent.aggregate<Bucket & { _id: string }>([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: '$name', count: { $sum: 1 } } },
    ]),
  ]);

  const f = facet[0];
  const quotesDaily = await Quote.aggregate<{ _id: string; quotes: number }>([
    { $match: { createdAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TZ } },
        quotes: { $sum: 1 },
      },
    },
  ]);

  // Попълваме всеки ден от периода, за да има непрекъсната графика.
  const byDay = new Map((f?.daily ?? []).map((d) => [d._id, d]));
  const qByDay = new Map(quotesDaily.map((d) => [d._id, d.quotes]));
  const series: { date: string; views: number; visits: number; quotes: number }[] = [];
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  for (let i = days - 1; i >= 0; i--) {
    const key = fmt.format(daysAgo(i));
    const d = byDay.get(key);
    series.push({ date: key, views: d?.views ?? 0, visits: d?.visits ?? 0, quotes: qByDay.get(key) ?? 0 });
  }

  // Имена на услуги и проекти за по-четими отчети.
  const serviceSlugs = (f?.services ?? []).map((s) => s._id).filter(Boolean) as string[];
  const projectSlugs = (f?.projects ?? []).map((s) => s._id).filter(Boolean) as string[];
  const [svcDocs, prjDocs] = await Promise.all([
    serviceSlugs.length
      ? Service.find({ slug: { $in: serviceSlugs } })
          .select('slug title')
          .lean()
      : [],
    projectSlugs.length
      ? Project.find({ slug: { $in: projectSlugs } })
          .select('slug title')
          .lean()
      : [],
  ]);
  const svcNames = new Map(svcDocs.map((d) => [d.slug, d.title]));
  const prjNames = new Map(prjDocs.map((d) => [d.slug, d.title]));

  const events = Object.fromEntries(eventsRows.map((e) => [e._id, e.count]));
  const unique = uniqueRows[0]?.n ?? 0;

  return {
    periodDays: days,
    generatedAt: new Date().toISOString(),
    views: { total, today: todayCount, last7, last30, period: periodViews },
    visits: { period: periodVisits },
    uniqueVisitors: { period: unique, note: 'Само посетители със съгласие за аналитични бисквитки.' },
    quotes: {
      total: quotesTotal,
      new: quotesNew,
      unread: quotesUnread,
      period: quotesPeriod,
      conversionRate: periodVisits > 0 ? Number(((quotesPeriod / periodVisits) * 100).toFixed(2)) : null,
    },
    topPages: toList(f?.pages ?? []),
    topServices: toList(f?.services ?? []).map((r) => ({ ...r, label: svcNames.get(r.key) ?? r.key })),
    topProjects: toList(f?.projects ?? []).map((r) => ({ ...r, label: prjNames.get(r.key) ?? r.key })),
    sources: toList(f?.sources ?? []),
    referrers: toList(f?.referrers ?? []),
    devices: toList(f?.devices ?? []),
    campaigns: toList(f?.campaigns ?? []),
    events,
    series,
  };
}
