import { BUDGETS, PROJECT_TYPES, QUOTE_STATUSES, TIMELINES } from '../models/Quote.js';

/** OpenAPI 3.1 спецификация на REST API (достъпна на /api/docs в development). */
export function buildOpenApiSpec() {
  const json = (schema: object) => ({ 'application/json': { schema } });
  const ok = (description: string, schema: object = { type: 'object' }) => ({
    description,
    content: json(schema),
  });
  const err = { $ref: '#/components/responses/Error' };
  const idParam = {
    name: 'id',
    in: 'path',
    required: true,
    schema: { type: 'string', pattern: '^[a-f0-9]{24}$' },
  };
  const slugParam = { name: 'slug', in: 'path', required: true, schema: { type: 'string' } };
  const paging = [
    { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
    { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } },
    { name: 'q', in: 'query', schema: { type: 'string' } },
  ];
  const adminSecurity = [{ sessionCookie: [], csrfHeader: [] }];

  const crud = (name: string, tag: string) => ({
    [`/admin/${name}`]: {
      get: {
        tags: [tag],
        summary: `Списък (${tag})`,
        security: adminSecurity,
        parameters: paging,
        responses: { 200: ok('Списък с пагинация'), 401: err },
      },
      post: {
        tags: [tag],
        summary: `Създаване (${tag})`,
        security: adminSecurity,
        requestBody: { content: json({ type: 'object' }) },
        responses: { 201: ok('Създаден'), 400: err, 401: err, 403: err, 409: err },
      },
    },
    [`/admin/${name}/{id}`]: {
      parameters: [idParam],
      get: {
        tags: [tag],
        summary: 'Детайли',
        security: adminSecurity,
        responses: { 200: ok('Запис'), 404: err },
      },
      put: {
        tags: [tag],
        summary: 'Редакция',
        security: adminSecurity,
        requestBody: { content: json({ type: 'object' }) },
        responses: { 200: ok('Обновен'), 400: err, 404: err },
      },
      delete: {
        tags: [tag],
        summary: 'Изтриване',
        security: adminSecurity,
        responses: { 204: { description: 'Изтрит' }, 404: err },
      },
    },
  });

  return {
    openapi: '3.1.0',
    info: {
      title: 'Quiet Logic API',
      version: '1.0.0',
      description:
        'REST API на сайта. Административните endpoints изискват HttpOnly сесийна бисквитка и header X-CSRF-Token (получава се от /auth/login или /auth/session).',
    },
    servers: [{ url: '/api/v1' }],
    tags: [
      { name: 'Публични' },
      { name: 'Запитвания' },
      { name: 'Аналитика' },
      { name: 'Автентикация' },
      { name: 'Услуги' },
      { name: 'Проекти' },
      { name: 'Блог' },
      { name: 'Категории' },
      { name: 'FAQ' },
      { name: 'Настройки' },
    ],
    components: {
      securitySchemes: {
        sessionCookie: { type: 'apiKey', in: 'cookie', name: '__Host-bs_sid' },
        csrfHeader: { type: 'apiKey', in: 'header', name: 'X-CSRF-Token' },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            error: {
              type: 'object',
              properties: {
                code: { type: 'string' },
                message: { type: 'string' },
                details: { type: 'object' },
              },
            },
          },
        },
        QuoteInput: {
          type: 'object',
          required: ['name', 'email', 'projectType', 'message', 'consent'],
          properties: {
            name: { type: 'string', maxLength: 120 },
            email: { type: 'string', format: 'email' },
            phone: { type: 'string' },
            company: { type: 'string' },
            projectType: { type: 'string', enum: [...PROJECT_TYPES] },
            budget: { type: 'string', enum: [...BUDGETS] },
            timeline: { type: 'string', enum: [...TIMELINES] },
            message: { type: 'string', minLength: 20, maxLength: 5000 },
            consent: { type: 'boolean', const: true },
            website: { type: 'string', description: 'Honeypot — трябва да е празно' },
            captchaToken: { type: 'string' },
            elapsedMs: { type: 'integer' },
          },
        },
      },
      responses: { Error: { description: 'Грешка', content: json({ $ref: '#/components/schemas/Error' }) } },
    },
    paths: {
      '/health': {
        get: {
          tags: ['Публични'],
          summary: 'Health check (вкл. база данни)',
          responses: { 200: ok('OK'), 503: ok('Базата не е достъпна') },
        },
      },
      '/settings/public': {
        get: {
          tags: ['Публични'],
          summary: 'Публични настройки (контакти, интеграции, реклами)',
          responses: { 200: ok('Настройки') },
        },
      },
      '/seo/meta': {
        get: {
          tags: ['Публични'],
          summary: 'SEO метаданни за път',
          parameters: [{ name: 'path', in: 'query', schema: { type: 'string' } }],
          responses: { 200: ok('Метаданни') },
        },
      },
      '/services': {
        get: {
          tags: ['Публични'],
          summary: 'Публикувани услуги',
          responses: { 200: ok('Списък', { type: 'array' }) },
        },
      },
      '/services/{slug}': {
        get: {
          tags: ['Публични'],
          parameters: [slugParam],
          summary: 'Услуга',
          responses: { 200: ok('Услуга'), 404: err },
        },
      },
      '/projects': {
        get: {
          tags: ['Публични'],
          summary: 'Публикувани проекти',
          parameters: [
            { name: 'category', in: 'query', schema: { type: 'string' } },
            { name: 'featured', in: 'query', schema: { type: 'boolean' } },
          ],
          responses: { 200: ok('Списък', { type: 'array' }) },
        },
      },
      '/projects/{slug}': {
        get: {
          tags: ['Публични'],
          parameters: [slugParam],
          summary: 'Проект',
          responses: { 200: ok('Проект'), 404: err },
        },
      },
      '/blog': {
        get: {
          tags: ['Публични'],
          summary: 'Блог статии',
          parameters: paging.slice(0, 2),
          responses: { 200: ok('Списък с пагинация') },
        },
      },
      '/blog/{slug}': {
        get: {
          tags: ['Публични'],
          parameters: [slugParam],
          summary: 'Статия',
          responses: { 200: ok('Статия'), 404: err },
        },
      },
      '/faq': {
        get: {
          tags: ['Публични'],
          summary: 'Често задавани въпроси',
          responses: { 200: ok('Списък', { type: 'array' }) },
        },
      },
      '/categories': {
        get: {
          tags: ['Публични'],
          summary: 'Категории',
          parameters: [{ name: 'type', in: 'query', schema: { type: 'string', enum: ['project', 'blog'] } }],
          responses: { 200: ok('Списък') },
        },
      },
      '/quotes': {
        post: {
          tags: ['Запитвания'],
          summary: 'Изпращане на запитване (rate limited, honeypot, CAPTCHA по избор)',
          requestBody: { required: true, content: json({ $ref: '#/components/schemas/QuoteInput' }) },
          responses: { 201: ok('Прието'), 400: err, 429: err },
        },
      },
      '/analytics/pageview': {
        post: {
          tags: ['Аналитика'],
          summary: 'Анонимно посещение',
          responses: { 204: { description: 'Записано' }, 400: err, 429: err },
        },
      },
      '/analytics/event': {
        post: {
          tags: ['Аналитика'],
          summary: 'Събитие (напр. CTA клик)',
          responses: { 204: { description: 'Записано' }, 400: err },
        },
      },
      '/auth/login': {
        post: {
          tags: ['Автентикация'],
          summary: 'Вход',
          requestBody: {
            content: json({
              type: 'object',
              properties: { email: { type: 'string' }, password: { type: 'string' } },
            }),
          },
          responses: { 200: ok('Сесия + CSRF токен'), 401: err, 423: err, 429: err },
        },
      },
      '/auth/logout': {
        post: {
          tags: ['Автентикация'],
          summary: 'Изход',
          security: adminSecurity,
          responses: { 204: { description: 'OK' } },
        },
      },
      '/auth/session': {
        get: {
          tags: ['Автентикация'],
          summary: 'Текуща сесия',
          security: [{ sessionCookie: [] }],
          responses: { 200: ok('Сесия'), 401: err },
        },
      },
      '/auth/change-password': {
        post: {
          tags: ['Автентикация'],
          summary: 'Смяна на парола',
          security: adminSecurity,
          responses: { 200: ok('OK'), 400: err },
        },
      },
      '/admin/dashboard': {
        get: {
          tags: ['Аналитика'],
          summary: 'Dashboard отчет',
          security: adminSecurity,
          parameters: [{ name: 'days', in: 'query', schema: { type: 'integer', enum: [7, 30, 90, 365] } }],
          responses: { 200: ok('Отчет') },
        },
      },
      '/admin/quotes': {
        get: {
          tags: ['Запитвания'],
          summary: 'Списък със запитвания',
          security: adminSecurity,
          parameters: [
            ...paging,
            {
              name: 'status',
              in: 'query',
              schema: { type: 'string', enum: [...QUOTE_STATUSES, 'all', 'active'] },
            },
            { name: 'unread', in: 'query', schema: { type: 'boolean' } },
            {
              name: 'sort',
              in: 'query',
              schema: { type: 'string', enum: ['newest', 'oldest', 'name', 'status'] },
            },
          ],
          responses: { 200: ok('Списък') },
        },
      },
      '/admin/quotes/export.csv': {
        get: {
          tags: ['Запитвания'],
          summary: 'CSV износ',
          security: adminSecurity,
          responses: { 200: { description: 'CSV', content: { 'text/csv': {} } } },
        },
      },
      '/admin/quotes/{id}': {
        parameters: [idParam],
        get: {
          tags: ['Запитвания'],
          summary: 'Детайли',
          security: adminSecurity,
          responses: { 200: ok('Запитване'), 404: err },
        },
        patch: {
          tags: ['Запитвания'],
          summary: 'Статус / прочетено',
          security: adminSecurity,
          responses: { 200: ok('Обновено') },
        },
        delete: {
          tags: ['Запитвания'],
          summary: 'Изтриване',
          security: adminSecurity,
          responses: { 204: { description: 'Изтрито' } },
        },
      },
      '/admin/quotes/{id}/notes': {
        parameters: [idParam],
        post: {
          tags: ['Запитвания'],
          summary: 'Вътрешна бележка',
          security: adminSecurity,
          responses: { 201: ok('Добавена') },
        },
      },
      '/admin/quotes/{id}/notify': {
        parameters: [idParam],
        post: {
          tags: ['Запитвания'],
          summary: 'Повторно изпращане на известие',
          security: adminSecurity,
          responses: { 200: ok('Резултат') },
        },
      },
      ...crud('services', 'Услуги'),
      ...crud('projects', 'Проекти'),
      ...crud('blog', 'Блог'),
      ...crud('categories', 'Категории'),
      ...crud('faq', 'FAQ'),
      '/admin/settings': {
        get: {
          tags: ['Настройки'],
          summary: 'Настройки',
          security: adminSecurity,
          responses: { 200: ok('Настройки') },
        },
        put: {
          tags: ['Настройки'],
          summary: 'Запис на настройки',
          security: adminSecurity,
          responses: { 200: ok('Настройки'), 400: err },
        },
      },
      '/admin/settings/test-smtp': {
        post: {
          tags: ['Настройки'],
          summary: 'Проверка на SMTP',
          security: adminSecurity,
          responses: { 200: ok('Резултат') },
        },
      },
      '/admin/audit-log': {
        get: {
          tags: ['Настройки'],
          summary: 'Журнал на действията',
          security: adminSecurity,
          parameters: paging.slice(0, 2),
          responses: { 200: ok('Списък') },
        },
      },
    },
  };
}
