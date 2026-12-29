import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/utils';
import { QuoteForm } from './QuoteForm';

function fillValid() {
  return (async () => {
    await userEvent.type(screen.getByRole('textbox', { name: 'Име' }), 'Мария Иванова');
    await userEvent.type(screen.getByRole('textbox', { name: 'Имейл' }), 'maria@example.bg');
    await userEvent.click(screen.getByRole('combobox', { name: /Вид проект/ }));
    await userEvent.click(screen.getByRole('option', { name: 'Онлайн магазин' }));
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Описание на проекта' }),
      'Искаме онлайн магазин с интеграция към склада.',
    );
    await userEvent.click(screen.getByRole('checkbox'));
  })();
}

describe('QuoteForm', () => {
  it('показва грешки при празна форма и не изпраща', async () => {
    const fetchSpy = vi.mocked(fetch);
    renderWithProviders(<QuoteForm />, { path: '/contact' });
    await userEvent.click(screen.getByRole('button', { name: 'Изпрати запитване' }));
    expect(await screen.findByText('Моля, въведете име (поне 2 символа).')).toBeInTheDocument();
    expect(screen.getByText('Изберете вид проект.')).toBeInTheDocument();
    expect(screen.getByText('Необходимо е съгласие с политиката за поверителност.')).toBeInTheDocument();
    expect(fetchSpy.mock.calls.some(([u]) => String(u).endsWith('/quotes'))).toBe(false);
  });

  it('показва броя символи на описанието и спира на 5000', async () => {
    renderWithProviders(<QuoteForm />, { path: '/contact' });
    const field = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Описание на проекта' });
    expect(field).toHaveAttribute('maxlength', '5000');
    expect(screen.getByText(/^0 \/ 5000/)).toBeInTheDocument();
    await userEvent.type(field, 'Здравейте');
    expect(screen.getByText(/^9 \/ 5000/)).toBeInTheDocument();
    expect(screen.queryByText('Достигнахте лимита')).not.toBeInTheDocument();
    await userEvent.click(field);
    await userEvent.paste('а'.repeat(6000));
    expect(field.value).toHaveLength(5000);
    expect(screen.getByText(/^5000 \/ 5000/)).toBeInTheDocument();
    expect(screen.getByText('Достигнахте лимита')).toBeInTheDocument();
  });

  it('валидира имейл и телефон', async () => {
    renderWithProviders(<QuoteForm />, { path: '/contact' });
    await userEvent.type(screen.getByRole('textbox', { name: 'Имейл' }), 'грешен');
    await userEvent.type(screen.getByRole('textbox', { name: /Телефон/ }), 'abc');
    await userEvent.click(screen.getByRole('button', { name: 'Изпрати запитване' }));
    expect(await screen.findByText('Невалиден имейл адрес.')).toBeInTheDocument();
    expect(screen.getByText('Невалиден телефонен номер.')).toBeInTheDocument();
  });

  it('изпраща валидни данни с honeypot и време за попълване; показва loading', async () => {
    let resolve: (r: Response) => void = () => undefined;
    const base = vi.mocked(fetch).getMockImplementation();
    vi.mocked(fetch).mockImplementation((async (url: string, init?: RequestInit) => {
      if (String(url).endsWith('/api/v1/quotes')) return new Promise<Response>((r) => (resolve = r));
      return base?.(url, init) as Promise<Response>;
    }) as typeof fetch);

    const { router } = renderWithProviders(<QuoteForm />, {
      path: '/contact',
      routes: [{ path: '/request-success', element: <p>Успех</p> }],
    });
    await fillValid();
    await userEvent.click(screen.getByRole('button', { name: 'Изпрати запитване' }));
    expect(await screen.findByRole('button', { name: 'Изпращане…' })).toBeDisabled();

    const call = vi.mocked(fetch).mock.calls.find(([u]) => String(u).endsWith('/api/v1/quotes'));
    const body = JSON.parse(String(call?.[1]?.body));
    expect(body).toMatchObject({
      name: 'Мария Иванова',
      email: 'maria@example.bg',
      projectType: 'ecommerce',
      consent: true,
      website: '',
    });
    expect(typeof body.elapsedMs).toBe('number');
    expect(body.phone).toBeUndefined();

    resolve(
      new Response(JSON.stringify({ ok: true, id: '1' }), {
        status: 201,
        headers: { 'content-type': 'application/json' },
      }),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe('/request-success'));
  });

  it('показва сървърна грешка (error състояние)', async () => {
    const base = vi.mocked(fetch).getMockImplementation();
    vi.mocked(fetch).mockImplementation((async (url: string, init?: RequestInit) => {
      if (String(url).endsWith('/api/v1/quotes'))
        return new Response(
          JSON.stringify({ error: { code: 'RATE_LIMITED', message: 'Изпратихте твърде много запитвания.' } }),
          { status: 429, headers: { 'content-type': 'application/json' } },
        );
      return base?.(url, init) as Promise<Response>;
    }) as typeof fetch);
    renderWithProviders(<QuoteForm />, { path: '/contact' });
    await fillValid();
    await userEvent.click(screen.getByRole('button', { name: 'Изпрати запитване' }));
    expect(await screen.findByText('Изпратихте твърде много запитвания.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Изпрати запитване' })).toBeEnabled();
  });
});
