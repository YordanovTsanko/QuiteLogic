import type { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { requireCsrf } from '../../src/middleware/auth.js';
import { errorHandler } from '../../src/middleware/error-handler.js';
import { AppError } from '../../src/utils/errors.js';

/**
 * HTTP тестове без база данни: сигурност, валидация, маршрутизиране и защити,
 * които се задействат преди достъп до MongoDB.
 */
const app = createApp();
const ORIGIN = 'http://localhost:5173';

const validQuote = {
  name: 'Мария Иванова',
  email: 'maria@example.bg',
  projectType: 'website',
  message: 'Нуждаем се от нов корпоративен уебсайт с блог.',
  consent: true,
};

describe('security headers', () => {
  it('задава CSP, frame, nosniff, referrer и permissions политики', async () => {
    const res = await request(app).get('/healthz');
    expect(res.status).toBe(200);
    expect(res.headers['content-security-policy']).toContain("default-src 'self'");
    expect(res.headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(res.headers['permissions-policy']).toContain('camera=()');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('CORS не разрешава чужд произход', async () => {
    const res = await request(app).get('/api/v1/settings/public').set('Origin', 'https://evil.example');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    const ok = await request(app).get('/api/v1/settings/public').set('Origin', ORIGIN);
    expect(ok.headers['access-control-allow-origin']).toBe(ORIGIN);
    expect(ok.headers['access-control-allow-credentials']).toBe('true');
  });
});

describe('публичен API', () => {
  it('health показва липсата на база (503), liveness е 200', async () => {
    expect((await request(app).get('/api/v1/health')).status).toBe(503);
    expect((await request(app).get('/healthz')).status).toBe(200);
  });

  it('публичните настройки не съдържат тайни', async () => {
    const res = await request(app).get('/api/v1/settings/public');
    expect(res.status).toBe(200);
    const body = JSON.stringify(res.body);
    expect(body).not.toMatch(/secret|password|MONGODB|SMTP_/i);
    expect(res.body.company.name).toBeTruthy();
  });

  it('непознат endpoint → JSON 404', async () => {
    const res = await request(app).get('/api/v1/nyama');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('SEO метаданни: правилен статус за статични и непознати страници', async () => {
    const ok = await request(app).get('/api/v1/seo/meta').query({ path: '/contact' });
    expect(ok.body.status).toBe(200);
    expect(ok.body.title).toContain('Контакти');
    const nf = await request(app).get('/api/v1/seo/meta').query({ path: '/nyama-takava' });
    expect(nf.body.status).toBe(404);
    expect(nf.body.noindex).toBe(true);
    const admin = await request(app).get('/api/v1/seo/meta').query({ path: '/admin' });
    expect(admin.body.noindex).toBe(true);
  });

  it('robots.txt и sitemap.xml', async () => {
    const robots = await request(app).get('/robots.txt');
    expect(robots.text).toContain('Disallow: /admin');
    expect(robots.text).toContain('Sitemap: http://localhost:5173/sitemap.xml');
    const sitemap = await request(app).get('/sitemap.xml');
    expect(sitemap.headers['content-type']).toContain('xml');
    expect(sitemap.text).toContain('<loc>http://localhost:5173/services</loc>');
    expect(sitemap.text).not.toContain('/admin');
    expect(sitemap.text).not.toContain('/request-success');
  });
});

describe('запитвания — защити преди базата', () => {
  it('валидира данните и връща съобщения на български', async () => {
    const res = await request(app).post('/api/v1/quotes').set('Origin', ORIGIN).send({ name: 'А' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.fields.consent).toContain('съгласие');
    expect(res.body.error.details.fields.name).toContain('име');
  });

  it('honeypot: ботът получава „успех“, без запис', async () => {
    const res = await request(app)
      .post('/api/v1/quotes')
      .set('Origin', ORIGIN)
      .send({ ...validQuote, website: 'http://spam.example' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ ok: true });
  });

  it('твърде бързо попълване се третира като бот', async () => {
    const res = await request(app)
      .post('/api/v1/quotes')
      .set('Origin', ORIGIN)
      .send({ ...validQuote, elapsedMs: 400 });
    expect(res.status).toBe(201);
    expect(res.body.id).toBeUndefined();
  });

  it('отхвърля заявки от чужд произход', async () => {
    const res = await request(app)
      .post('/api/v1/quotes')
      .set('Origin', 'https://evil.example')
      .send(validQuote);
    expect(res.status).toBe(403);
  });

  it('ограничава размера на заявката', async () => {
    const res = await request(app)
      .post('/api/v1/quotes')
      .set('Origin', ORIGIN)
      .send({ ...validQuote, message: 'а'.repeat(300_000) });
    expect(res.status).toBe(413);
  });

  it('невалиден JSON → 400 без stack trace', async () => {
    const res = await request(app)
      .post('/api/v1/quotes')
      .set('Origin', ORIGIN)
      .set('Content-Type', 'application/json')
      .send('{"name":');
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).not.toContain('at ');
  });
});

describe('административен API без сесия', () => {
  it.each([
    '/api/v1/admin/dashboard',
    '/api/v1/admin/quotes',
    '/api/v1/admin/settings',
    '/api/v1/admin/services',
    '/api/v1/auth/session',
  ])('%s → 401', async (path) => {
    const res = await request(app).get(path);
    expect(res.status).toBe(401);
  });

  it('фалшива (неподписана) бисквитка не дава достъп', async () => {
    const res = await request(app)
      .get('/api/v1/admin/quotes')
      .set('Cookie', 'bs_sid=fake-token-value-that-is-long-enough');
    expect(res.status).toBe(401);
  });

  it('промяна без сесия → 401', async () => {
    const res = await request(app)
      .delete('/api/v1/admin/quotes/507f1f77bcf86cd799439011')
      .set('Origin', ORIGIN);
    expect(res.status).toBe(401);
  });

  it('login валидира входа', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Origin', ORIGIN)
      .send({ email: 'не-е-имейл', password: '' });
    expect(res.status).toBe(400);
  });

  it('няма публичен endpoint за регистрация или setup', async () => {
    for (const p of ['/api/v1/auth/register', '/api/v1/auth/setup', '/api/v1/admin/setup']) {
      const res = await request(app)
        .post(p)
        .set('Origin', ORIGIN)
        .send({ email: 'x@x.bg', password: 'Silna-Parola-2026' });
      expect([401, 404]).toContain(res.status);
    }
  });
});

describe('CSRF middleware', () => {
  const run = (method: string, headers: Record<string, string>, csrf = 'tok') =>
    new Promise<unknown>((resolve) => {
      const req = {
        method,
        protocol: 'http',
        get: (h: string) =>
          headers[h.toLowerCase()] ?? (h.toLowerCase() === 'host' ? 'localhost:5000' : undefined),
        adminSession: { id: '1', csrfToken: csrf },
      } as unknown as Request;
      requireCsrf(req, {} as Response, ((err?: unknown) => resolve(err)) as NextFunction);
    });

  it('пропуска безопасните методи', async () => {
    expect(await run('GET', {})).toBeUndefined();
  });
  it('отхвърля липсващ или грешен токен', async () => {
    expect(await run('POST', { origin: ORIGIN })).toBeInstanceOf(AppError);
    expect(await run('POST', { origin: ORIGIN, 'x-csrf-token': 'wrong' })).toBeInstanceOf(AppError);
  });
  it('отхвърля чужд произход дори с валиден токен', async () => {
    expect(await run('POST', { origin: 'https://evil.example', 'x-csrf-token': 'tok' })).toBeInstanceOf(
      AppError,
    );
  });
  it('приема валиден токен от позволен произход', async () => {
    expect(await run('PATCH', { origin: ORIGIN, 'x-csrf-token': 'tok' })).toBeUndefined();
  });
});

describe('error handler', () => {
  it('скрива вътрешните детайли за 500', () => {
    let status = 0;
    let body: { error: { message: string; debug?: string } } | undefined;
    const res = {
      status(s: number) {
        status = s;
        return this;
      },
      json(b: typeof body) {
        body = b;
      },
    } as unknown as Response;
    errorHandler(
      new Error('секретна вътрешна грешка'),
      { path: '/x', method: 'GET' } as Request,
      res,
      (() => undefined) as NextFunction,
    );
    expect(status).toBe(500);
    expect(body?.error.message).not.toContain('секретна');
  });
});
