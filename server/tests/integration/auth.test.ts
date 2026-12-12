import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Admin } from '../../src/models/Admin.js';
import { AdminSession } from '../../src/models/AdminSession.js';
import { AuditLog } from '../../src/models/AuditLog.js';
import { ensureInitialAdmin } from '../../src/seeders/admin.js';
import { ADMIN, clearDb, loginAgent, ORIGIN, setupDb, teardownDb } from './helpers.js';

let app: Express;
beforeAll(async () => {
  app = await setupDb();
});
afterAll(teardownDb);
beforeEach(clearDb);

describe('първоначален администратор', () => {
  it('се създава само веднъж и паролата не е в plaintext', async () => {
    expect(await ensureInitialAdmin()).toBe('created');
    expect(await ensureInitialAdmin()).toBe('exists');
    expect(await Admin.countDocuments()).toBe(1);
    const admin = await Admin.findOne().select('+passwordHash').lean();
    expect(admin?.passwordHash).toMatch(/^\$argon2id\$/);
    expect(admin?.passwordHash).not.toContain(ADMIN.password);
  });
});

describe('вход и сесии', () => {
  it('успешен вход задава HttpOnly + SameSite=Strict бисквитка и връща CSRF токен', async () => {
    await ensureInitialAdmin();
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Origin', ORIGIN)
      .send({ email: ADMIN.email, password: ADMIN.password });
    expect(res.status).toBe(200);
    expect(res.body.csrfToken).toBeTruthy();
    expect(res.body.admin).not.toHaveProperty('passwordHash');
    const cookie = String(res.headers['set-cookie']);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
    // В базата е само хешът на токена.
    const session = await AdminSession.findOne().lean();
    expect(cookie).not.toContain(session?.tokenHash ?? '___');
  });

  it('грешна парола → 401, без да разкрива дали имейлът съществува', async () => {
    await ensureInitialAdmin();
    const a = await request(app)
      .post('/api/v1/auth/login')
      .set('Origin', ORIGIN)
      .send({ email: ADMIN.email, password: 'Greshna-Parola-1' });
    const b = await request(app)
      .post('/api/v1/auth/login')
      .set('Origin', ORIGIN)
      .send({ email: 'nyama@example.bg', password: 'Greshna-Parola-1' });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body.error.message).toBe(b.body.error.message);
    expect(await AuditLog.countDocuments({ action: 'auth.login', success: false })).toBe(2);
  });

  it('заключва акаунта след 5 неуспешни опита', async () => {
    await ensureInitialAdmin();
    for (let i = 0; i < 5; i++)
      await request(app)
        .post('/api/v1/auth/login')
        .set('Origin', ORIGIN)
        .send({ email: ADMIN.email, password: 'Greshna-Parola-1' });
    const locked = await request(app)
      .post('/api/v1/auth/login')
      .set('Origin', ORIGIN)
      .send({ email: ADMIN.email, password: ADMIN.password });
    expect(locked.status).toBe(423);
  });

  it('сесия, CSRF защита и изход', async () => {
    const { agent, csrf } = await loginAgent(app);
    expect((await agent.get('/api/v1/auth/session')).status).toBe(200);

    const noCsrf = await agent.put('/api/v1/admin/settings').set('Origin', ORIGIN).send({});
    expect(noCsrf.status).toBe(403);
    const ok = await agent
      .put('/api/v1/admin/settings')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', csrf)
      .send({});
    expect(ok.status).toBe(200);

    const out = await agent.post('/api/v1/auth/logout').set('Origin', ORIGIN).set('X-CSRF-Token', csrf);
    expect(out.status).toBe(204);
    expect((await agent.get('/api/v1/auth/session')).status).toBe(401);
    expect(await AdminSession.countDocuments()).toBe(0);
  });

  it('смяна на парола прекратява другите сесии', async () => {
    const first = await loginAgent(app);
    const second = request.agent(app);
    await second
      .post('/api/v1/auth/login')
      .set('Origin', ORIGIN)
      .send({ email: ADMIN.email, password: ADMIN.password });
    expect(await AdminSession.countDocuments()).toBe(2);

    const wrong = await first.agent
      .post('/api/v1/auth/change-password')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', first.csrf)
      .send({ currentPassword: 'Greshna-1aaaaa', newPassword: 'Nova-Silna-Parola-2027' });
    expect(wrong.status).toBe(400);

    const res = await first.agent
      .post('/api/v1/auth/change-password')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', first.csrf)
      .send({ currentPassword: ADMIN.password, newPassword: 'Nova-Silna-Parola-2027' });
    expect(res.status).toBe(200);
    expect(res.body.revokedSessions).toBe(1);
    expect((await second.get('/api/v1/auth/session')).status).toBe(401);
    expect((await first.agent.get('/api/v1/auth/session')).status).toBe(200);
  });

  it('изтекла сесия не дава достъп', async () => {
    const { agent } = await loginAgent(app);
    await AdminSession.updateMany({}, { expiresAt: new Date(Date.now() - 1000) });
    expect((await agent.get('/api/v1/admin/quotes')).status).toBe(401);
  });

  it('деактивиран администратор губи достъп', async () => {
    const { agent } = await loginAgent(app);
    await Admin.updateMany({}, { isActive: false });
    expect((await agent.get('/api/v1/admin/dashboard')).status).toBe(401);
  });
});
