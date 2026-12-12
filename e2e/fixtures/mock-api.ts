import type { Page, Route } from '@playwright/test';
import { blogSeed } from '../../server/src/seeders/data/blog';
import { faqSeed } from '../../server/src/seeders/data/faq';
import {
  blogCategoriesSeed,
  projectCategoriesSeed,
  projectsSeed,
} from '../../server/src/seeders/data/projects';
import { servicesSeed } from '../../server/src/seeders/data/services';

/**
 * Mock на REST API за E2E тестове без база данни. Данните са същите като началното съдържание
 * (server/src/seeders/data), така че интерфейсът се тества с реалистично съдържание.
 * Пълният E2E сценарий с реална MongoDB е в full-stack.spec.ts (E2E_FULL=1).
 */

let seq = 0;
const oid = () => (++seq).toString(16).padStart(24, '0');

export interface MockState {
  quotes: Record<string, unknown>[];
  loggedIn: boolean;
  csrf: string;
  pageviews: number;
  lastQuote?: Record<string, unknown>;
}

export const ADMIN = { email: 'admin@example.bg', password: 'Silna-Parola-2026' };

export async function mockApi(page: Page, opts: { loggedIn?: boolean } = {}): Promise<MockState> {
  const cats = [...projectCategoriesSeed, ...blogCategoriesSeed].map((c) => ({ _id: oid(), ...c }));
  const catOf = (type: string, slug: string) => {
    const c = cats.find((x) => x.type === type && x.slug === slug);
    return c ? { _id: c._id, name: c.name, slug: c.slug } : null;
  };
  const services = servicesSeed.map((s) => ({ _id: oid(), isPublished: true, ...s }));
  const projects = projectsSeed.map(({ categorySlug, ...p }) => ({
    _id: oid(),
    isPlaceholder: true,
    isPublished: true,
    category: catOf('project', categorySlug),
    ...p,
  }));
  const posts = blogSeed.map(({ categorySlug, ...b }, i) => ({
    _id: oid(),
    ...b,
    category: catOf('blog', categorySlug),
    readingMinutes: 3,
    isPublished: true,
    publishedAt: new Date(Date.now() - (i + 1) * 7 * 86_400_000).toISOString(),
  }));
  const faq = faqSeed.map((f) => ({ _id: oid(), ...f }));

  const state: MockState = {
    quotes: [
      {
        _id: oid(),
        name: 'Иван Петров',
        email: 'ivan@example.bg',
        phone: '+359 888 000 000',
        company: 'Примерна фирма ООД',
        projectType: 'ecommerce',
        budget: '5000_10000',
        timeline: '1_3_months',
        message: 'Нуждаем се от онлайн магазин с интеграция към склада и куриерите.',
        status: 'new',
        isRead: false,
        notes: [],
        consent: { accepted: true, acceptedAt: new Date().toISOString() },
        source: { landingPath: '/' },
        notification: { status: 'skipped', attempts: 1 },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
    loggedIn: Boolean(opts.loggedIn),
    csrf: 'test-csrf-token',
    pageviews: 0,
  };

  const settings = {
    appUrl: 'http://localhost:4173',
    company: {
      name: 'Quiet Logic',
      country: 'България',
      email: 'hello@example.bg',
      phone: '+359 2 000 0000',
      workingHours: 'Пон – Пет, 9:00 – 18:00',
      description: 'Дигитално и софтуерно студио: уебсайтове, онлайн магазини и бизнес софтуер.',
    },
    social: { linkedin: 'https://www.linkedin.com/' },
    seo: {
      titleSuffix: 'Quiet Logic',
      defaultDescription: 'Описание',
      defaultOgImage: '/images/og/og-default.png',
    },
    integrations: {},
    ads: { enabled: false, slots: [] },
    captcha: { enabled: false, provider: 'turnstile' },
    cookieConsentVersion: 1,
  };

  const json = (route: Route, body: unknown, status = 200) =>
    route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  const err = (route: Route, status: number, message: string, fields?: Record<string, string>) =>
    json(route, { error: { code: 'ERR', message, details: fields ? { fields } : undefined } }, status);

  await page.route('**/api/v1/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace('/api/v1', '');
    const method = req.method();
    const body = req.postDataJSON?.() as Record<string, unknown> | undefined;

    // ---------- Публични ----------
    if (path === '/settings/public') return json(route, settings);
    if (path === '/seo/meta') {
      const p = url.searchParams.get('path') ?? '/';
      return json(route, {
        status: 200,
        title: `${p === '/' ? 'Начало' : p} | Quiet Logic`,
        description: 'Описание',
        canonical: `http://localhost:4173${p}`,
        ogImage: '/images/og/og-default.png',
        ogType: 'website',
        noindex: false,
        jsonLd: [],
      });
    }
    if (path === '/services') return json(route, services);
    if (path.startsWith('/services/')) {
      const s = services.find((x) => x.slug === path.split('/')[2]);
      return s
        ? json(route, { ...s, related: services.filter((x) => x !== s).slice(0, 3) })
        : err(route, 404, 'Услугата не е намерена.');
    }
    if (path === '/projects') {
      const cat = url.searchParams.get('category');
      return json(route, cat ? projects.filter((p) => p.category?.slug === cat) : projects);
    }
    if (path.startsWith('/projects/')) {
      const p = projects.find((x) => x.slug === path.split('/')[2]);
      return p
        ? json(route, { ...p, related: projects.filter((x) => x !== p).slice(0, 3) })
        : err(route, 404, 'Проектът не е намерен.');
    }
    if (path === '/blog')
      return json(route, { items: posts, total: posts.length, page: 1, limit: 9, pages: 1 });
    if (path.startsWith('/blog/')) {
      const p = posts.find((x) => x.slug === path.split('/')[2]);
      return p
        ? json(route, { ...p, related: posts.filter((x) => x !== p) })
        : err(route, 404, 'Статията не е намерена.');
    }
    if (path === '/faq') return json(route, faq);
    if (path === '/categories')
      return json(
        route,
        cats.filter((c) => c.type === (url.searchParams.get('type') ?? 'project')),
      );
    if (path.startsWith('/analytics/')) {
      state.pageviews++;
      return route.fulfill({ status: 204 });
    }
    if (path === '/quotes' && method === 'POST') {
      const b = body ?? {};
      if (!b.consent || typeof b.message !== 'string' || b.message.length < 20)
        return err(route, 400, 'Моля, проверете въведените данни.');
      const q = {
        _id: oid(),
        ...b,
        status: 'new',
        isRead: false,
        notes: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        consent: { accepted: true, acceptedAt: new Date().toISOString() },
        notification: { status: 'skipped', attempts: 1 },
      };
      state.quotes.unshift(q);
      state.lastQuote = q;
      return json(route, { ok: true, id: q._id }, 201);
    }

    // ---------- Автентикация ----------
    if (path === '/auth/login' && method === 'POST') {
      if (body?.email === ADMIN.email && body?.password === ADMIN.password) {
        state.loggedIn = true;
        return json(route, {
          admin: { id: '1', name: 'Администратор', email: ADMIN.email, role: 'owner' },
          csrfToken: state.csrf,
        });
      }
      return err(route, 401, 'Невалиден имейл или парола.');
    }
    if (path === '/auth/session') {
      return state.loggedIn
        ? json(route, {
            admin: { id: '1', name: 'Администратор', email: ADMIN.email, role: 'owner' },
            csrfToken: state.csrf,
          })
        : err(route, 401, 'Необходим е вход.');
    }
    if (path === '/auth/logout') {
      state.loggedIn = false;
      return route.fulfill({ status: 204 });
    }

    // ---------- Администрация ----------
    if (path.startsWith('/admin')) {
      if (!state.loggedIn) return err(route, 401, 'Необходим е вход.');
      if (method !== 'GET' && req.headers()['x-csrf-token'] !== state.csrf)
        return err(route, 403, 'Невалиден CSRF токен.');
      if (path === '/admin/dashboard') {
        const days = Number(url.searchParams.get('days') ?? 30);
        return json(route, {
          periodDays: days,
          generatedAt: new Date().toISOString(),
          views: { total: 0, today: 0, last7: 0, last30: 0, period: 0 },
          visits: { period: 0 },
          uniqueVisitors: { period: 0, note: '' },
          quotes: {
            total: state.quotes.length,
            new: state.quotes.filter((q) => q.status === 'new').length,
            unread: state.quotes.filter((q) => !q.isRead).length,
            period: state.quotes.length,
            conversionRate: null,
          },
          topPages: [],
          topServices: [],
          topProjects: [],
          sources: [],
          referrers: [],
          devices: [],
          campaigns: [],
          events: {},
          series: Array.from({ length: days }, (_, i) => ({
            date: new Date(Date.now() - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10),
            views: 0,
            visits: 0,
            quotes: 0,
          })),
        });
      }
      if (path === '/admin/quotes') {
        let items = state.quotes;
        if (url.searchParams.get('unread') === 'true') items = items.filter((q) => !q.isRead);
        return json(route, { items, total: items.length, page: 1, limit: 20, pages: 1 });
      }
      const qm = /^\/admin\/quotes\/([a-f0-9]{24})(\/notes)?$/.exec(path);
      if (qm) {
        const q = state.quotes.find((x) => x._id === qm[1]);
        if (!q) return err(route, 404, 'Запитването не е намерено.');
        if (method === 'PATCH') {
          Object.assign(q, body);
          if (body?.isRead === true && q.status === 'new') q.status = 'reviewed';
        }
        if (method === 'POST' && qm[2])
          (q.notes as unknown[]).push({
            _id: oid(),
            text: body?.text,
            authorName: 'Администратор',
            createdAt: new Date().toISOString(),
          });
        if (method === 'DELETE') {
          state.quotes = state.quotes.filter((x) => x !== q);
          return route.fulfill({ status: 204 });
        }
        return json(route, q);
      }
      return json(route, { items: [], total: 0, page: 1, limit: 20, pages: 1 });
    }

    if (path === '/health') return json(route, { status: 'ok' });
    return err(route, 404, 'Not found');
  });

  return state;
}
