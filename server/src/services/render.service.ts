import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { getEnv } from '../config/env.js';
import { logger } from '../config/logger.js';
import { SSR_INTERNAL_TOKEN, SSR_TOKEN_HEADER } from './ssr-token.js';
import { escapeHtml, safeJsonForScript } from '../utils/html.js';
import type { PageMeta } from './seo.service.js';
import { getSettings } from './settings.service.js';

let template: { html: string; mtime: number; file: string } | undefined;

/** Папката на server пакета (src/ или dist/ → нагоре с две нива) — относителните пътища се разрешават спрямо нея. */
const SERVER_ROOT = fileURLToPath(new URL('../..', import.meta.url));

export function clientDistDir(): string {
  return path.resolve(SERVER_ROOT, getEnv().CLIENT_DIST_PATH);
}

function loadTemplate(): string | undefined {
  const file = path.join(clientDistDir(), 'index.html');
  if (!existsSync(file)) return undefined;
  const mtime = statSync(file).mtimeMs;
  if (!template || template.mtime !== mtime || template.file !== file) {
    template = { html: readFileSync(file, 'utf8'), mtime, file };
  }
  return template.html;
}

export function templateAvailable(): boolean {
  return Boolean(loadTemplate());
}

/* ------------------------- Server-side рендериране ------------------------- */
type SsrRender = (
  url: string,
  opts: { apiBase: string; headers?: Record<string, string> },
) => Promise<{ html: string; state: string } | null>;
let ssrModule: Promise<SsrRender | undefined> | undefined;
const ssrCache = new Map<string, { value: { html: string; state: string }; at: number }>();
const SSR_CACHE_MAX = 300;
const SSR_CACHE_MS = 60_000;

function ssrEntry(): string {
  return path.resolve(clientDistDir(), '..', 'dist-server', 'entry-server.js');
}

async function loadSsr(): Promise<SsrRender | undefined> {
  ssrModule ??= (async () => {
    const file = ssrEntry();
    if (!existsSync(file)) {
      logger.warn({ file }, 'SSR bundle липсва — страниците се рендерират само в браузъра');
      return undefined;
    }
    const mod = (await import(pathToFileURL(file).href)) as { render?: SsrRender };
    return mod.render;
  })();
  return ssrModule;
}

/** Изчиства кеша (извиква се при промяна на съдържание или настройки). */
export function clearSsrCache(): void {
  ssrCache.clear();
}

/**
 * HTML на публичната страница от React + предварително заредените данни (JSON).
 * Резултатът се кешира за кратко по URL и се изчиства при редакция в администрацията.
 */
async function renderApp(url: string): Promise<{ html: string; state: string } | undefined> {
  if (url.startsWith('/admin')) return undefined;
  const cached = ssrCache.get(url);
  if (cached && Date.now() - cached.at < SSR_CACHE_MS) return cached.value;
  const render = await loadSsr();
  if (!render) return undefined;
  try {
    const result = await Promise.race([
      render(url, {
        apiBase: `http://127.0.0.1:${getEnv().PORT}`,
        headers: { [SSR_TOKEN_HEADER]: SSR_INTERNAL_TOKEN },
      }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000)),
    ]);
    if (!result) return undefined;
    if (ssrCache.size >= SSR_CACHE_MAX) ssrCache.delete(ssrCache.keys().next().value as string);
    ssrCache.set(url, { value: result, at: Date.now() });
    return result;
  } catch (err) {
    logger.error({ err: (err as Error).message, url }, 'SSR грешка — fallback към клиентски рендер');
    return undefined;
  }
}

/**
 * Вгражда SEO метаданните директно в HTML документа, така че търсачките и социалните мрежи
 * да получат правилните title/description/OG без изпълнение на JavaScript.
 * Таговете са маркирани с data-seo, за да ги обновява клиентът при навигация.
 */
export async function renderDocument(meta: PageMeta, url = '/'): Promise<string | undefined> {
  const html = loadTemplate();
  if (!html) return undefined;
  const s = await getSettings();
  const e = escapeHtml;

  const tags = [
    `<title data-seo>${e(meta.title)}</title>`,
    `<meta data-seo name="description" content="${e(meta.description)}">`,
    `<link data-seo rel="canonical" href="${e(meta.canonical)}">`,
    `<meta data-seo name="robots" content="${meta.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'}">`,
    `<meta data-seo property="og:type" content="${meta.ogType}">`,
    `<meta data-seo property="og:site_name" content="${e(s.company.name)}">`,
    `<meta data-seo property="og:locale" content="bg_BG">`,
    `<meta data-seo property="og:title" content="${e(meta.title)}">`,
    `<meta data-seo property="og:description" content="${e(meta.description)}">`,
    `<meta data-seo property="og:url" content="${e(meta.canonical)}">`,
    `<meta data-seo property="og:image" content="${e(meta.ogImage)}">`,
    `<meta data-seo property="og:image:alt" content="${e(meta.title)}">`,
    `<meta data-seo name="twitter:card" content="summary_large_image">`,
    `<meta data-seo name="twitter:title" content="${e(meta.title)}">`,
    `<meta data-seo name="twitter:description" content="${e(meta.description)}">`,
    `<meta data-seo name="twitter:image" content="${e(meta.ogImage)}">`,
  ];
  if (meta.publishedTime)
    tags.push(`<meta data-seo property="article:published_time" content="${e(meta.publishedTime)}">`);
  if (meta.modifiedTime)
    tags.push(`<meta data-seo property="article:modified_time" content="${e(meta.modifiedTime)}">`);
  if (s.integrations.googleSiteVerification)
    tags.push(`<meta name="google-site-verification" content="${e(s.integrations.googleSiteVerification)}">`);
  if (s.integrations.bingSiteVerification)
    tags.push(`<meta name="msvalidate.01" content="${e(s.integrations.bingSiteVerification)}">`);
  tags.push(`<script type="application/ld+json" id="seo-jsonld">${safeJsonForScript(meta.jsonLd)}</script>`);

  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta\s+name="description"[^>]*>/i, '')
    .replace('<!--seo-->', tags.join('\n    '));

  const app = meta.status === 200 || meta.status === 404 ? await renderApp(url) : undefined;
  if (app) {
    const state = `<script type="application/json" id="__RQ_STATE">${safeJsonForScript(JSON.parse(app.state))}</script>`;
    // Маркерите <!--app-start-->/<!--app-end--> са в client/index.html; функцията за замяна
    // предпазва от интерпретиране на „$“ в HTML-а като специални последователности.
    out = out.replace(
      /<div id="root"><!--app-start-->[\s\S]*?<!--app-end--><\/div>/,
      () => `<div id="root" data-ssr="1">${app.html}</div>\n    ${state}`,
    );
  }
  return out;
}
