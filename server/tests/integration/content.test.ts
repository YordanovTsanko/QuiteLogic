import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PageView } from '../../src/models/PageView.js';
import { Category, Service } from '../../src/models/content.js';
import { seedContentIfEmpty } from '../../src/seeders/content.js';
import { clearDb, loginAgent, ORIGIN, setupDb, teardownDb } from './helpers.js';

let app: Express;
beforeAll(async () => {
  app = await setupDb();
});
afterAll(teardownDb);
beforeEach(clearDb);

describe('начално съдържание', () => {
  it('зарежда се само в празни колекции и не презаписва редакции', async () => {
    const r = await seedContentIfEmpty();
    expect(r.services).toBe(9);
    await Service.updateOne({ slug: 'izrabotka-na-uebsayt' }, { title: 'Редактирано' });
    expect(await seedContentIfEmpty()).toEqual({});
    expect((await Service.findOne({ slug: 'izrabotka-na-uebsayt' }).lean())?.title).toBe('Редактирано');
  });
});

describe('публичен API за съдържание', () => {
  it('връща само публикуваното съдържание', async () => {
    await seedContentIfEmpty();
    await Service.updateOne({ slug: 'tehnicheska-poddrazhka' }, { isPublished: false });
    const list = await request(app).get('/api/v1/services');
    expect(list.body).toHaveLength(8);
    expect((await request(app).get('/api/v1/services/tehnicheska-poddrazhka')).status).toBe(404);
    const one = await request(app).get('/api/v1/services/izrabotka-na-uebsayt');
    expect(one.body.related.length).toBeGreaterThan(0);

    const projects = await request(app).get('/api/v1/projects').query({ category: 'mobilni-prilozheniya' });
    expect(projects.body).toHaveLength(1);
    expect(projects.body[0].isPlaceholder).toBe(true);

    const blog = await request(app).get('/api/v1/blog');
    expect(blog.body.total).toBe(3);
    expect((await request(app).get('/api/v1/faq')).body).toHaveLength(7);
  });

  it('SEO: правилни метаданни и 404 за динамичните страници; sitemap включва съдържанието', async () => {
    await seedContentIfEmpty();
    const svc = await request(app).get('/api/v1/seo/meta').query({ path: '/services/izrabotka-na-uebsayt' });
    expect(svc.body.status).toBe(200);
    expect(svc.body.jsonLd.map((j: { '@type': string }) => j['@type'])).toEqual([
      'Service',
      'BreadcrumbList',
    ]);
    const post = await request(app)
      .get('/api/v1/seo/meta')
      .query({ path: '/blog/uebsayt-ili-ueb-prilozhenie' });
    expect(post.body.ogType).toBe('article');
    const home = await request(app).get('/api/v1/seo/meta').query({ path: '/' });
    expect(home.body.jsonLd.map((j: { '@type': string }) => j['@type'])).toContain('FAQPage');
    expect(JSON.stringify(home.body.jsonLd)).not.toMatch(/aggregateRating|review/i);
    expect((await request(app).get('/api/v1/seo/meta').query({ path: '/projects/nyama' })).body.status).toBe(
      404,
    );
    const sitemap = await request(app).get('/sitemap.xml');
    expect(sitemap.text).toContain('/services/izrabotka-na-uebsayt');
    expect(sitemap.text).toContain('/blog/kolko-struva-izrabotkata-na-uebsayt');
  });
});

describe('административен CRUD', () => {
  it('създаване, редакция, дублиран slug, изтриване и защита на категориите', async () => {
    const { agent, csrf } = await loginAgent(app);
    const h = (r: request.Test) => r.set('Origin', ORIGIN).set('X-CSRF-Token', csrf);

    const cat = await h(agent.post('/api/v1/admin/categories')).send({
      name: 'Тестова',
      slug: 'testova',
      type: 'project',
    });
    expect(cat.status).toBe(201);

    const body = {
      slug: 'test-proekt',
      title: 'Тестов проект',
      summary: 'Кратко описание на проекта',
      category: cat.body._id,
      image: '/images/projects/test.webp',
    };
    const created = await h(agent.post('/api/v1/admin/projects')).send(body);
    expect(created.status).toBe(201);
    expect((await h(agent.post('/api/v1/admin/projects')).send(body)).status).toBe(409);
    expect(
      (
        await h(agent.post('/api/v1/admin/projects')).send({
          ...body,
          slug: 'drug',
          image: 'https://evil.example/x.png',
        })
      ).status,
    ).toBe(400);

    const upd = await h(agent.put(`/api/v1/admin/projects/${created.body._id}`)).send({
      ...body,
      title: 'Обновен',
      image: '',
    });
    expect(upd.body.title).toBe('Обновен');
    expect(upd.body.image).toBeUndefined();

    expect((await h(agent.delete(`/api/v1/admin/categories/${cat.body._id}`))).status).toBe(409);
    expect((await h(agent.delete(`/api/v1/admin/projects/${created.body._id}`))).status).toBe(204);
    expect((await h(agent.delete(`/api/v1/admin/categories/${cat.body._id}`))).status).toBe(204);
    expect(await Category.countDocuments()).toBe(0);

    const list = await agent.get('/api/v1/admin/audit-log');
    expect(list.body.items.map((i: { action: string }) => i.action)).toEqual(
      expect.arrayContaining(['project.create', 'project.update', 'project.delete', 'category.delete']),
    );
  });

  it('настройки: запис, ефект върху публичните настройки и изчистване', async () => {
    const { agent, csrf } = await loginAgent(app);
    const h = (r: request.Test) => r.set('Origin', ORIGIN).set('X-CSRF-Token', csrf);
    const res = await h(agent.put('/api/v1/admin/settings')).send({
      company: { name: 'Моето студио', phone: '+359 2 123 4567' },
      integrations: { googleAnalyticsId: 'G-TEST1234' },
    });
    expect(res.status).toBe(200);
    const pub = await request(app).get('/api/v1/settings/public');
    expect(pub.body.company.name).toBe('Моето студио');
    expect(pub.body.integrations.googleAnalyticsId).toBe('G-TEST1234');
    await h(agent.put('/api/v1/admin/settings')).send({ company: { phone: '' } });
    expect((await request(app).get('/api/v1/settings/public')).body.company.phone).toBeUndefined();
    expect(
      (await h(agent.put('/api/v1/admin/settings')).send({ integrations: { metaPixelId: 'abc' } })).status,
    ).toBe(400);
  });
});

describe('аналитика', () => {
  it('записва анонимни посещения, игнорира ботове и изгражда dashboard без фалшиви данни', async () => {
    const { agent } = await loginAgent(app);
    const empty = await agent.get('/api/v1/admin/dashboard').query({ days: 7 });
    expect(empty.body.views.period).toBe(0);
    expect(empty.body.series).toHaveLength(7);
    expect(empty.body.quotes.conversionRate).toBeNull();

    await request(app)
      .post('/api/v1/analytics/pageview')
      .set('Origin', ORIGIN)
      .set('User-Agent', 'Mozilla/5.0 (iPhone) Mobile')
      .send({ path: '/', pageType: 'home', isEntry: true, referrer: 'https://www.google.com/' });
    await request(app).post('/api/v1/analytics/pageview').set('Origin', ORIGIN).send({
      path: '/services/izrabotka-na-uebsayt',
      pageType: 'service',
      refSlug: 'izrabotka-na-uebsayt',
      visitorId: 'abcdef0123456789abcdef',
    });
    await request(app)
      .post('/api/v1/analytics/pageview')
      .set('Origin', ORIGIN)
      .set('User-Agent', 'Googlebot/2.1')
      .send({ path: '/' });
    await request(app)
      .post('/api/v1/analytics/pageview')
      .set('Origin', ORIGIN)
      .set('Sec-GPC', '1')
      .send({ path: '/about', visitorId: 'abcdef0123456789zzzzzz' });
    await request(app)
      .post('/api/v1/analytics/event')
      .set('Origin', ORIGIN)
      .send({ name: 'cta_click', label: 'hero' });

    expect(await PageView.countDocuments()).toBe(3);
    expect(await PageView.countDocuments({ visitorId: { $exists: true } })).toBe(1);
    const pv = await PageView.findOne({ path: '/' }).lean();
    expect(pv).toMatchObject({ source: 'search', device: 'mobile', referrerHost: 'google.com' });
    expect(JSON.stringify(pv)).not.toMatch(/Mozilla|"ip"|userAgent/i);

    const dash = await agent.get('/api/v1/admin/dashboard').query({ days: 30 });
    expect(dash.body.views.period).toBe(3);
    expect(dash.body.visits.period).toBe(1);
    expect(dash.body.uniqueVisitors.period).toBe(1);
    expect(dash.body.sources).toEqual([{ key: 'search', count: 1 }]);
    expect(dash.body.events.cta_click).toBe(1);
  });
});

describe('рендер на HTML за търсачките', () => {
  it('връща HTTP 404 за непозната страница и вгражда метаданни (ако има client build)', async () => {
    const { templateAvailable } = await import('../../src/services/render.service.js');
    if (!templateAvailable()) return; // изисква `npm run build -w client`
    await seedContentIfEmpty();
    const page = await request(app).get('/services/izrabotka-na-uebsayt').set('Accept', 'text/html');
    expect(page.status).toBe(200);
    expect(page.text).toContain('<title data-seo>Изработка на уебсайт');
    expect(page.text).toContain('application/ld+json');
    const nf = await request(app).get('/nyama-takava-stranica').set('Accept', 'text/html');
    expect(nf.status).toBe(404);
    expect(nf.text).toContain('noindex');
  });
});
