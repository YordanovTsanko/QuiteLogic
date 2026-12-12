import { dehydrate, type QueryClient } from '@tanstack/react-query';
import { prerender } from 'react-dom/static';
import { createStaticHandler, createStaticRouter, matchPath, StaticRouterProvider } from 'react-router';
import { AppProviders, createQueryClient } from '@/app/providers';
import { buildRoutes } from '@/app/router';
import AboutPage from '@/pages/AboutPage';
import BlogPage from '@/pages/BlogPage';
import BlogPostPage from '@/pages/BlogPostPage';
import ContactPage from '@/pages/ContactPage';
import { CookiePolicyPage, PrivacyPolicyPage, TermsPage } from '@/pages/LegalPages';
import ProcessPage from '@/pages/ProcessPage';
import ProjectDetailPage from '@/pages/ProjectDetailPage';
import ProjectsPage from '@/pages/ProjectsPage';
import RequestSuccessPage from '@/pages/RequestSuccessPage';
import ServiceDetailPage from '@/pages/ServiceDetailPage';
import ServicesPage from '@/pages/ServicesPage';
import { configureServerApi } from '@/services/api';
import { publicQueries } from '@/services/public';

/**
 * Server-side рендериране на публичните страници (използва се от Node сървъра).
 *  - Страниците са импортирани директно (без React.lazy) → нищо не „спира“ по време на рендера.
 *  - Данните за страницата се зареждат предварително и се подават на браузъра като JSON
 *    (<script type="application/json"> — не се изпълнява, съвместимо със строгия CSP),
 *    така че hydration използва същите данни: без skeleton-и, без разместване (CLS).
 */
const routes = buildRoutes({
  ServicesPage,
  ServiceDetailPage,
  ProjectsPage,
  ProjectDetailPage,
  AboutPage,
  ProcessPage,
  BlogPage,
  BlogPostPage,
  ContactPage,
  RequestSuccessPage,
  PrivacyPolicyPage,
  CookiePolicyPage,
  TermsPage,
});

async function prefetchFor(qc: QueryClient, url: URL) {
  const path = url.pathname;
  const q = url.searchParams;
  const jobs: Promise<unknown>[] = [
    qc.prefetchQuery(publicQueries.settings()),
    qc.prefetchQuery(publicQueries.meta(path)),
  ];
  const add = (p: Promise<unknown>) => jobs.push(p);

  if (path === '/') {
    add(qc.prefetchQuery(publicQueries.services()));
    add(qc.prefetchQuery(publicQueries.projects({ featured: true, limit: 5 })));
    add(qc.prefetchQuery(publicQueries.faq()));
  } else if (path === '/services') add(qc.prefetchQuery(publicQueries.services()));
  else if (path === '/projects') {
    add(qc.prefetchQuery(publicQueries.categories('project')));
    add(qc.prefetchQuery(publicQueries.projects({ category: q.get('category') || undefined })));
  } else if (path === '/blog') {
    add(qc.prefetchQuery(publicQueries.categories('blog')));
    add(
      qc.prefetchQuery(
        publicQueries.posts({
          page: Math.max(1, Number(q.get('page')) || 1),
          category: q.get('category') || undefined,
        }),
      ),
    );
  } else if (path === '/process') add(qc.prefetchQuery(publicQueries.faq()));
  else {
    const svc = matchPath('/services/:slug', path);
    const prj = matchPath('/projects/:slug', path);
    const post = matchPath('/blog/:slug', path);
    if (svc?.params.slug) add(qc.prefetchQuery(publicQueries.service(svc.params.slug)));
    if (prj?.params.slug) add(qc.prefetchQuery(publicQueries.project(prj.params.slug)));
    if (post?.params.slug) add(qc.prefetchQuery(publicQueries.post(post.params.slug)));
  }
  await Promise.all(jobs);
  // Само успешните заявки участват в рендера — иначе сървърът и браузърът биха показали различно.
  qc.removeQueries({ predicate: (query) => query.state.status !== 'success' });
}

export interface RenderOptions {
  apiBase: string;
  headers?: Record<string, string>;
}

export async function render(
  url: string,
  opts: RenderOptions,
): Promise<{ html: string; state: string } | null> {
  configureServerApi(opts.apiBase, opts.headers);
  const full = new URL(url, 'http://localhost');
  const handler = createStaticHandler(routes);
  const context = await handler.query(new Request(full));
  if (context instanceof Response) return null;

  const qc = createQueryClient();
  await prefetchFor(qc, full);

  const router = createStaticRouter(handler.dataRoutes, context);
  const { prelude } = await prerender(
    <AppProviders client={qc}>
      <StaticRouterProvider router={router} context={context} hydrate={false} />
    </AppProviders>,
    {
      // Без „outline“ на големите Suspense граници → целият HTML е inline, без скриптове.
      progressiveChunkSize: Number.MAX_SAFE_INTEGER,
      onError(error) {
        console.error('[SSR]', url, error);
      },
    },
  );
  const html = await new Response(prelude).text();
  // Защита: ако все пак има отложена граница/скрипт, сървърът минава към клиентски рендер.
  if (html.includes('<!--$?-->') || html.includes('<script')) return null;
  return { html, state: JSON.stringify(dehydrate(qc)) };
}
