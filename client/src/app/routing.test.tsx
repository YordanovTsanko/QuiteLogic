import { render, screen } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AppProviders } from './providers';
import { routes } from './router';

function renderAt(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <AppProviders client={client}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return router;
}

describe('маршрутизация', () => {
  it('всички изисквани публични маршрути съществуват', () => {
    const paths = (routes[0]?.children ?? []).map((r) => (r.index ? '/' : `/${r.path}`));
    for (const p of [
      '/',
      '/services',
      '/services/:slug',
      '/projects',
      '/projects/:slug',
      '/about',
      '/process',
      '/blog',
      '/blog/:slug',
      '/contact',
      '/privacy-policy',
      '/cookie-policy',
      '/terms',
      '/request-success',
      '/404',
    ]) {
      expect(paths).toContain(p);
    }
  });

  it('непознат адрес показва 404 страницата', async () => {
    renderAt('/nyama-takava-stranica');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Страницата не е намерена' }),
    ).toBeInTheDocument();
  });

  it('основната навигация съдържа всички изисквани елементи', async () => {
    renderAt('/404');
    const nav = await screen.findByRole('navigation', { name: 'Основна навигация' });
    for (const label of ['Начало', 'Проекти', 'За нас', 'Процес', 'Блог', 'Контакти']) {
      expect(nav).toHaveTextContent(label);
    }
    expect(screen.getAllByRole('link', { name: /Обсъди проект/ }).length).toBeGreaterThan(0);
  });

  it('/admin без сесия пренасочва към входа', async () => {
    vi.mocked(fetch).mockImplementation((async (url: string) =>
      String(url).includes('/auth/session')
        ? new Response(JSON.stringify({ error: { message: 'Необходим е вход.' } }), {
            status: 401,
            headers: { 'content-type': 'application/json' },
          })
        : new Response(JSON.stringify({}), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          })) as typeof fetch);
    const router = renderAt('/admin/quotes');
    expect(await screen.findByRole('heading', { name: 'Вход в администрацията' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/admin/login');
  });
});
