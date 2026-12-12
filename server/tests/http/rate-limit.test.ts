import type { Express } from 'express';
import request from 'supertest';
import { beforeAll, describe, expect, it, vi } from 'vitest';

describe('rate limiting', () => {
  let app: Express;

  beforeAll(async () => {
    process.env.ENABLE_RATE_LIMIT_IN_TESTS = '1';
    process.env.QUOTE_RATE_LIMIT_MAX = '2';
    process.env.LOGIN_RATE_LIMIT_MAX = '3';
    vi.resetModules();
    const { resetEnvCache } = await import('../../src/config/env.js');
    resetEnvCache();
    const { createApp } = await import('../../src/app.js');
    app = createApp();
  });

  it('ограничава изпращането на запитвания', async () => {
    const send = () => request(app).post('/api/v1/quotes').set('Origin', 'http://localhost:5173').send({});
    expect((await send()).status).toBe(400);
    expect((await send()).status).toBe(400);
    const blocked = await send();
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
    expect(blocked.headers['ratelimit-policy'] ?? blocked.headers.ratelimit).toBeTruthy();
  });

  it('ограничава опитите за вход (brute-force)', async () => {
    const send = () =>
      request(app)
        .post('/api/v1/auth/login')
        .set('Origin', 'http://localhost:5173')
        .send({ email: 'x', password: '' });
    for (let i = 0; i < 3; i++) expect((await send()).status).toBe(400);
    expect((await send()).status).toBe(429);
  });
});
