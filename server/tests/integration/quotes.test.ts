import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AnalyticsEvent } from '../../src/models/AnalyticsEvent.js';
import { Quote } from '../../src/models/Quote.js';
import { clearDb, loginAgent, ORIGIN, setupDb, teardownDb, validQuote } from './helpers.js';

let app: Express;
beforeAll(async () => {
  app = await setupDb();
});
afterAll(teardownDb);
beforeEach(clearDb);

const waitFor = async (fn: () => Promise<boolean>, ms = 3000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await fn()) return;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error('waitFor timeout');
};

describe('публично изпращане на запитване', () => {
  it('записва запитването в MongoDB без излишни данни', async () => {
    const res = await request(app)
      .post('/api/v1/quotes')
      .set('Origin', ORIGIN)
      .set('User-Agent', 'Mozilla/5.0 (iPhone) Mobile')
      .send({
        ...validQuote,
        source: {
          landingPath: '/services/sistemi-za-rezervatsii',
          referrer: 'https://www.google.bg/search?q=x',
          utmSource: 'google',
        },
      });
    expect(res.status).toBe(201);
    const q = await Quote.findById(res.body.id).lean();
    expect(q).toMatchObject({
      name: 'Мария Иванова',
      email: 'maria@example.bg',
      projectType: 'booking',
      status: 'new',
      isRead: false,
    });
    expect(q?.consent?.accepted).toBe(true);
    expect(q?.source?.referrerHost).toBe('google.bg');
    expect(JSON.stringify(q)).not.toMatch(/\d+\.\d+\.\d+\.\d+/); // без IP адреси
    expect(q).not.toHaveProperty('website');
  });

  it('грешка/липса на SMTP не губи запитването', async () => {
    const res = await request(app).post('/api/v1/quotes').set('Origin', ORIGIN).send(validQuote);
    await waitFor(async () => (await Quote.findById(res.body.id).lean())?.notification?.status === 'skipped');
    expect(await Quote.countDocuments()).toBe(1);
  });

  it('записва conversion събитие', async () => {
    await request(app).post('/api/v1/quotes').set('Origin', ORIGIN).send(validQuote);
    await waitFor(async () => (await AnalyticsEvent.countDocuments({ name: 'quote_submit' })) === 1);
  });

  it('honeypot не записва нищо', async () => {
    await request(app)
      .post('/api/v1/quotes')
      .set('Origin', ORIGIN)
      .send({ ...validQuote, website: 'spam' });
    expect(await Quote.countDocuments()).toBe(0);
  });

  it('NoSQL injection опитите се отхвърлят', async () => {
    const res = await request(app)
      .post('/api/v1/quotes')
      .set('Origin', ORIGIN)
      .send({ ...validQuote, email: { $ne: null } });
    expect(res.status).toBe(400);
    expect(await Quote.countDocuments()).toBe(0);
  });
});

describe('управление на запитванията', () => {
  it('списък, филтри, детайли, статус, бележки, архив, CSV и изтриване', async () => {
    const { agent, csrf } = await loginAgent(app);
    const a = await request(app).post('/api/v1/quotes').set('Origin', ORIGIN).send(validQuote);
    await request(app)
      .post('/api/v1/quotes')
      .set('Origin', ORIGIN)
      .send({ ...validQuote, name: 'Петър Георгиев', email: 'petar@example.bg', projectType: 'ecommerce' });
    const id = a.body.id as string;
    const h = (r: request.Test) => r.set('Origin', ORIGIN).set('X-CSRF-Token', csrf);

    const list = await agent.get('/api/v1/admin/quotes');
    expect(list.body.total).toBe(2);
    expect(list.body.items[0]).not.toHaveProperty('notes');

    expect((await agent.get('/api/v1/admin/quotes').query({ q: 'Петър' })).body.total).toBe(1);
    expect((await agent.get('/api/v1/admin/quotes').query({ projectType: 'booking' })).body.total).toBe(1);
    expect((await agent.get('/api/v1/admin/quotes').query({ unread: 'true' })).body.total).toBe(2);
    expect((await agent.get('/api/v1/admin/quotes').query({ sort: 'name' })).body.items[0].name).toBe(
      'Мария Иванова',
    );
    expect((await agent.get('/api/v1/admin/quotes').query({ q: '.*' })).body.total).toBe(0); // regex е escape-нат

    const read = await h(agent.patch(`/api/v1/admin/quotes/${id}`)).send({ isRead: true });
    expect(read.body.status).toBe('reviewed');

    const st = await h(agent.patch(`/api/v1/admin/quotes/${id}`)).send({ status: 'offer_sent' });
    expect(st.body.status).toBe('offer_sent');
    expect((await h(agent.patch(`/api/v1/admin/quotes/${id}`)).send({ status: 'hacked' })).status).toBe(400);

    const note = await h(agent.post(`/api/v1/admin/quotes/${id}/notes`)).send({
      text: 'Обадих се на клиента.',
    });
    expect(note.status).toBe(201);
    expect(note.body.notes).toHaveLength(1);
    const noteId = note.body.notes[0]._id as string;
    expect((await h(agent.delete(`/api/v1/admin/quotes/${id}/notes/${noteId}`))).body.notes).toHaveLength(0);

    await h(agent.patch(`/api/v1/admin/quotes/${id}`)).send({ status: 'archived' });
    expect((await agent.get('/api/v1/admin/quotes')).body.total).toBe(1);
    expect((await agent.get('/api/v1/admin/quotes').query({ status: 'all' })).body.total).toBe(2);

    const csv = await agent.get('/api/v1/admin/quotes/export.csv').query({ status: 'all' });
    expect(csv.headers['content-type']).toContain('text/csv');
    expect(csv.text).toContain('Мария Иванова');

    expect((await h(agent.delete(`/api/v1/admin/quotes/${id}`))).status).toBe(204);
    expect((await agent.get(`/api/v1/admin/quotes/${id}`)).status).toBe(404);
    expect((await agent.get('/api/v1/admin/quotes/ne-e-id')).status).toBe(400);
  });
});
