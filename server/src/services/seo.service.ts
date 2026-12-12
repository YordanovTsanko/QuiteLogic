import { isDatabaseReady } from '../config/db.js';
import { BlogPost, FAQ, Project, Service } from '../models/content.js';
import { plainText } from '../utils/html.js';
import { getSettings, type EffectiveSettings } from './settings.service.js';

export interface PageMeta {
  status: number;
  title: string;
  description: string;
  canonical: string;
  ogImage: string;
  ogType: 'website' | 'article';
  noindex: boolean;
  jsonLd: Record<string, unknown>[];
  publishedTime?: string;
  modifiedTime?: string;
}

interface StaticPage {
  title: string;
  description: string;
  breadcrumb?: string;
  noindex?: boolean;
  status?: number;
  inSitemap?: boolean;
  priority?: number;
  changefreq?: string;
}

/** Метаданни на статичните страници. Администраторът може да ги презапише от „Настройки → SEO“. */
export const STATIC_PAGES: Record<string, StaticPage> = {
  '/': {
    title: '',
    description: '',
    priority: 1.0,
    changefreq: 'weekly',
  },
  '/services': {
    title: 'Услуги — уебсайтове, онлайн магазини, софтуер и мобилни приложения',
    description:
      'Изработка на уебсайтове, онлайн магазини, уеб приложения, CRM системи, системи за резервации, автоматизации и техническа поддръжка.',
    breadcrumb: 'Услуги',
    priority: 0.9,
    changefreq: 'monthly',
  },
  '/projects': {
    title: 'Проекти и портфолио',
    description:
      'Разгледайте проекти и концепции за уебсайтове, онлайн магазини, бизнес системи и мобилни приложения.',
    breadcrumb: 'Проекти',
    priority: 0.8,
    changefreq: 'monthly',
  },
  '/about': {
    title: 'За нас — екип, подход и ценности',
    description:
      'Кои сме, как подхождаме към всеки проект и защо залагаме на чист код, сигурност и дългосрочна поддръжка.',
    breadcrumb: 'За нас',
    priority: 0.7,
    changefreq: 'yearly',
  },
  '/process': {
    title: 'Как работим — процесът от идея до работещ продукт',
    description:
      'Седем ясни етапа: запознаване, анализ, дизайн, разработка, тестване, публикуване и поддръжка.',
    breadcrumb: 'Процес',
    priority: 0.7,
    changefreq: 'yearly',
  },
  '/blog': {
    title: 'Блог — практични статии за уебсайтове и бизнес софтуер',
    description:
      'Полезни статии за изработка на уебсайтове, онлайн магазини, персонализиран софтуер, SEO и дигитализация на бизнеса.',
    breadcrumb: 'Блог',
    priority: 0.7,
    changefreq: 'weekly',
  },
  '/contact': {
    title: 'Контакти — обсъдете своя проект',
    description:
      'Изпратете запитване за уебсайт, онлайн магазин, бизнес софтуер или мобилно приложение. Отговаряме в рамките на работния ден.',
    breadcrumb: 'Контакти',
    priority: 0.8,
    changefreq: 'yearly',
  },
  '/privacy-policy': {
    title: 'Политика за поверителност',
    description: 'Как събираме, използваме и защитаваме личните данни на посетителите и клиентите.',
    breadcrumb: 'Политика за поверителност',
    priority: 0.2,
    changefreq: 'yearly',
  },
  '/cookie-policy': {
    title: 'Политика за бисквитки',
    description: 'Какви бисквитки използва сайтът, за какво служат и как да управлявате своя избор.',
    breadcrumb: 'Политика за бисквитки',
    priority: 0.2,
    changefreq: 'yearly',
  },
  '/terms': {
    title: 'Общи условия',
    description: 'Общи условия за използване на уебсайта.',
    breadcrumb: 'Общи условия',
    priority: 0.2,
    changefreq: 'yearly',
  },
  '/request-success': {
    title: 'Запитването е изпратено',
    description: 'Благодарим ви! Получихме запитването и ще се свържем с вас скоро.',
    noindex: true,
    inSitemap: false,
  },
  '/404': {
    title: 'Страницата не е намерена',
    description: 'Търсената страница не съществува или е преместена.',
    noindex: true,
    status: 404,
    inSitemap: false,
  },
};

const abs = (base: string, path: string) =>
  path.startsWith('http') ? path : `${base}${path.startsWith('/') ? '' : '/'}${path}`;

function organizationLd(s: EffectiveSettings) {
  const sameAs = Object.values(s.social).filter(Boolean);
  const address =
    s.company.address || s.company.city
      ? {
          '@type': 'PostalAddress',
          streetAddress: s.company.address,
          addressLocality: s.company.city,
          addressCountry: 'BG',
        }
      : undefined;
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    '@id': `${s.appUrl}/#organization`,
    name: s.company.name,
    ...(s.company.legalName ? { legalName: s.company.legalName } : {}),
    url: s.appUrl,
    logo: abs(s.appUrl, '/images/logo/logo-mark.png'),
    image: abs(s.appUrl, s.seo.defaultOgImage),
    description: s.company.description,
    ...(s.company.email ? { email: s.company.email } : {}),
    ...(s.company.phone ? { telephone: s.company.phone } : {}),
    ...(address ? { address } : {}),
    ...(s.company.vatNumber ? { vatID: s.company.vatNumber } : {}),
    areaServed: { '@type': 'Country', name: 'България' },
    knowsLanguage: 'bg',
    ...(sameAs.length ? { sameAs } : {}),
  };
}

function breadcrumbLd(s: EffectiveSettings, items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Начало', path: '/' }, ...items].map((it, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: it.name,
      item: abs(s.appUrl, it.path),
    })),
  };
}

function webPageLd(s: EffectiveSettings, url: string, title: string, description: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: title,
    description,
    inLanguage: 'bg-BG',
    isPartOf: { '@id': `${s.appUrl}/#website` },
  };
}

function normalizePath(raw: string): string {
  let p = raw.split('?')[0]?.split('#')[0] ?? '/';
  if (!p.startsWith('/')) p = `/${p}`;
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return p.toLowerCase() === p ? p : p;
}

/** Определя статус код, заглавие, описание и structured data за даден път. */
export async function resolveMeta(rawPath: string): Promise<PageMeta> {
  const s = await getSettings();
  const path = normalizePath(rawPath);
  const url = `${s.appUrl}${path === '/' ? '/' : path}`;
  const suffix = ` | ${s.seo.titleSuffix}`;
  const override = s.seo.pages[path];

  const base = (title: string, description: string, extra: Partial<PageMeta> = {}): PageMeta => ({
    status: 200,
    title,
    description,
    canonical: url,
    ogImage: abs(s.appUrl, override?.ogImage || s.seo.defaultOgImage),
    ogType: 'website',
    noindex: false,
    jsonLd: [],
    ...extra,
  });

  if (path.startsWith('/admin')) {
    return base(`Администрация${suffix}`, 'Административен панел', {
      noindex: true,
      canonical: `${s.appUrl}/admin`,
    });
  }

  if (path === '/') {
    const title = override?.title || s.seo.defaultTitle;
    const description = override?.description || s.seo.defaultDescription;
    const jsonLd: Record<string, unknown>[] = [
      organizationLd(s),
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        '@id': `${s.appUrl}/#website`,
        url: `${s.appUrl}/`,
        name: s.company.name,
        inLanguage: 'bg-BG',
        publisher: { '@id': `${s.appUrl}/#organization` },
      },
      webPageLd(s, url, title, description),
    ];
    if (isDatabaseReady()) {
      const faqs = await FAQ.find({ isPublished: true }).sort({ order: 1 }).limit(20).lean();
      if (faqs.length) {
        jsonLd.push({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        });
      }
    }
    return base(title, description, { jsonLd });
  }

  const staticPage = STATIC_PAGES[path];
  if (staticPage) {
    const title = `${override?.title || staticPage.title}${suffix}`;
    const description = override?.description || staticPage.description;
    return base(title, description, {
      status: staticPage.status ?? 200,
      noindex: Boolean(staticPage.noindex),
      jsonLd: staticPage.noindex
        ? []
        : [
            webPageLd(s, url, title, description),
            breadcrumbLd(s, [{ name: staticPage.breadcrumb ?? title, path }]),
          ],
    });
  }

  const dyn = /^\/(services|projects|blog)\/([a-z0-9-]{1,90})$/.exec(path);
  if (dyn && isDatabaseReady()) {
    const [, section, slug] = dyn as unknown as [string, 'services' | 'projects' | 'blog', string];

    if (section === 'services') {
      const svc = await Service.findOne({ slug, isPublished: true }).lean();
      if (svc) {
        const title = `${svc.seo?.title || svc.title}${suffix}`;
        const description = svc.seo?.description || svc.shortDescription;
        return base(title, description, {
          ogImage: abs(s.appUrl, svc.seo?.ogImage || svc.image || s.seo.defaultOgImage),
          noindex: Boolean(svc.seo?.noindex),
          jsonLd: [
            {
              '@context': 'https://schema.org',
              '@type': 'Service',
              name: svc.title,
              description,
              serviceType: svc.title,
              url,
              provider: { '@id': `${s.appUrl}/#organization` },
              areaServed: { '@type': 'Country', name: 'България' },
            },
            breadcrumbLd(s, [
              { name: 'Услуги', path: '/services' },
              { name: svc.title, path },
            ]),
          ],
        });
      }
    }

    if (section === 'projects') {
      const prj = await Project.findOne({ slug, isPublished: true }).lean();
      if (prj) {
        const title = `${prj.seo?.title || prj.title}${suffix}`;
        const description = prj.seo?.description || prj.summary;
        return base(title, description, {
          ogImage: abs(s.appUrl, prj.seo?.ogImage || prj.image || s.seo.defaultOgImage),
          noindex: Boolean(prj.seo?.noindex),
          jsonLd: [
            {
              '@context': 'https://schema.org',
              '@type': 'CreativeWork',
              name: prj.title,
              description,
              url,
              creator: { '@id': `${s.appUrl}/#organization` },
              ...(prj.image ? { image: abs(s.appUrl, prj.image) } : {}),
            },
            breadcrumbLd(s, [
              { name: 'Проекти', path: '/projects' },
              { name: prj.title, path },
            ]),
          ],
        });
      }
    }

    if (section === 'blog') {
      const post = await BlogPost.findOne({ slug, isPublished: true }).lean();
      if (post) {
        const title = `${post.seo?.title || post.title}${suffix}`;
        const description = post.seo?.description || post.excerpt || plainText(post.content);
        const image = abs(s.appUrl, post.seo?.ogImage || post.coverImage || s.seo.defaultOgImage);
        return base(title, description, {
          ogType: 'article',
          ogImage: image,
          noindex: Boolean(post.seo?.noindex),
          publishedTime: post.publishedAt?.toISOString(),
          modifiedTime: post.updatedAt?.toISOString(),
          jsonLd: [
            {
              '@context': 'https://schema.org',
              '@type': 'BlogPosting',
              headline: post.title,
              description,
              image,
              url,
              mainEntityOfPage: url,
              inLanguage: 'bg-BG',
              datePublished: post.publishedAt?.toISOString(),
              dateModified: post.updatedAt?.toISOString(),
              author: post.authorName
                ? { '@type': 'Person', name: post.authorName }
                : { '@id': `${s.appUrl}/#organization` },
              publisher: { '@id': `${s.appUrl}/#organization` },
            },
            breadcrumbLd(s, [
              { name: 'Блог', path: '/blog' },
              { name: post.title, path },
            ]),
          ],
        });
      }
    }
  }

  const nf = STATIC_PAGES['/404'] as StaticPage;
  return base(`${nf.title}${suffix}`, nf.description, { status: 404, noindex: true, canonical: url });
}

export async function buildSitemap(): Promise<string> {
  const s = await getSettings();
  const entries: { loc: string; lastmod?: string; changefreq?: string; priority?: number }[] = [];
  for (const [path, p] of Object.entries(STATIC_PAGES)) {
    if (p.inSitemap === false || p.noindex) continue;
    entries.push({
      loc: `${s.appUrl}${path === '/' ? '/' : path}`,
      changefreq: p.changefreq,
      priority: p.priority,
    });
  }
  if (isDatabaseReady()) {
    const [services, projects, posts] = await Promise.all([
      Service.find({ isPublished: true, 'seo.noindex': { $ne: true } })
        .select('slug updatedAt')
        .lean(),
      Project.find({ isPublished: true, 'seo.noindex': { $ne: true } })
        .select('slug updatedAt')
        .lean(),
      BlogPost.find({ isPublished: true, 'seo.noindex': { $ne: true } })
        .select('slug updatedAt')
        .lean(),
    ]);
    for (const d of services)
      entries.push({
        loc: `${s.appUrl}/services/${d.slug}`,
        lastmod: d.updatedAt?.toISOString(),
        changefreq: 'monthly',
        priority: 0.8,
      });
    for (const d of projects)
      entries.push({
        loc: `${s.appUrl}/projects/${d.slug}`,
        lastmod: d.updatedAt?.toISOString(),
        changefreq: 'monthly',
        priority: 0.6,
      });
    for (const d of posts)
      entries.push({
        loc: `${s.appUrl}/blog/${d.slug}`,
        lastmod: d.updatedAt?.toISOString(),
        changefreq: 'monthly',
        priority: 0.6,
      });
  }
  const xmlEscape = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const body = entries
    .map(
      (e) =>
        `  <url>\n    <loc>${xmlEscape(e.loc)}</loc>${e.lastmod ? `\n    <lastmod>${e.lastmod}</lastmod>` : ''}${e.changefreq ? `\n    <changefreq>${e.changefreq}</changefreq>` : ''}${e.priority !== undefined ? `\n    <priority>${e.priority.toFixed(1)}</priority>` : ''}\n  </url>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export async function buildRobots(): Promise<string> {
  const s = await getSettings();
  return `# robots.txt\nUser-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nDisallow: /request-success\n\nSitemap: ${s.appUrl}/sitemap.xml\n`;
}
