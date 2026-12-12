import { Router } from 'express';
import * as auth from '../controllers/auth.controller.js';
import * as content from '../controllers/content.controller.js';
import * as misc from '../controllers/misc.controller.js';
import * as quotes from '../controllers/quote.controller.js';
import { requireAdmin, requireCsrf, requireSameOrigin } from '../middleware/auth.js';
import type { Limiters } from '../middleware/rate-limit.js';
import { validate } from '../middleware/validate.js';
import { eventSchema, pageViewSchema, reportQuery } from '../validators/analytics.validator.js';
import { changePasswordSchema, loginSchema } from '../validators/auth.validator.js';
import { idParams, slugParams } from '../validators/common.js';
import {
  blogPostInput,
  categoryInput,
  faqInput,
  projectInput,
  serviceInput,
  settingsInput,
} from '../validators/content.validator.js';
import {
  addNoteSchema,
  createQuoteSchema,
  exportQuotesQuery,
  listQuotesQuery,
  updateQuoteSchema,
} from '../validators/quote.validator.js';
import { z } from 'zod';
import { objectId } from '../validators/common.js';

export function buildApiRouter(limiters: Limiters): Router {
  const api = Router();

  /* ------------------------------ Публични ------------------------------ */
  api.get('/health', misc.health);
  api.get('/settings/public', misc.getPublicSettings);
  api.get('/seo/meta', misc.seoMeta);

  api.get('/services', content.publicServices);
  api.get('/services/:slug', validate(slugParams, 'params'), content.publicService);
  api.get('/projects', content.publicProjects);
  api.get('/projects/:slug', validate(slugParams, 'params'), content.publicProject);
  api.get('/blog', content.publicPosts);
  api.get('/blog/:slug', validate(slugParams, 'params'), content.publicPost);
  api.get('/faq', content.publicFaq);
  api.get('/categories', content.publicCategories);

  api.post('/quotes', limiters.quote, requireSameOrigin, validate(createQuoteSchema), quotes.createQuote);
  api.post(
    '/analytics/pageview',
    limiters.analytics,
    requireSameOrigin,
    validate(pageViewSchema),
    misc.trackPageView,
  );
  api.post('/analytics/event', limiters.analytics, requireSameOrigin, validate(eventSchema), misc.trackEvent);

  /* ---------------------------- Автентикация ---------------------------- */
  api.post('/auth/login', limiters.login, requireSameOrigin, validate(loginSchema), auth.login);
  api.post('/auth/logout', requireAdmin, requireCsrf, auth.logout);
  api.get('/auth/session', requireAdmin, auth.session);
  api.post(
    '/auth/change-password',
    requireAdmin,
    requireCsrf,
    validate(changePasswordSchema),
    auth.changePassword,
  );

  /* --------------------------- Администрация --------------------------- */
  const admin = Router();
  admin.use(limiters.admin, requireAdmin, requireCsrf);
  admin.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  admin.get('/dashboard', validate(reportQuery, 'query'), misc.dashboard);

  admin.get('/quotes', validate(listQuotesQuery, 'query'), quotes.listQuotes);
  admin.get('/quotes/export.csv', validate(exportQuotesQuery, 'query'), quotes.exportQuotesCsv);
  admin.get('/quotes/:id', validate(idParams, 'params'), quotes.getQuote);
  admin.patch('/quotes/:id', validate(idParams, 'params'), validate(updateQuoteSchema), quotes.updateQuote);
  admin.post('/quotes/:id/notes', validate(idParams, 'params'), validate(addNoteSchema), quotes.addNote);
  admin.delete(
    '/quotes/:id/notes/:noteId',
    validate(z.object({ id: objectId, noteId: objectId }), 'params'),
    quotes.deleteNote,
  );
  admin.post('/quotes/:id/notify', validate(idParams, 'params'), quotes.retryNotification);
  admin.delete('/quotes/:id', validate(idParams, 'params'), quotes.deleteQuote);

  const mountCrud = (
    path: string,
    c: typeof content.servicesCrud,
    schema: z.ZodType,
    remove: typeof content.servicesCrud.remove = c.remove,
  ) => {
    admin.get(`/${path}`, c.list);
    admin.post(`/${path}`, validate(schema), c.create);
    admin.get(`/${path}/:id`, validate(idParams, 'params'), c.get);
    admin.put(`/${path}/:id`, validate(idParams, 'params'), validate(schema), c.update);
    admin.delete(`/${path}/:id`, validate(idParams, 'params'), remove);
  };
  mountCrud('services', content.servicesCrud, serviceInput);
  mountCrud('projects', content.projectsCrud, projectInput);
  mountCrud('blog', content.blogCrud, blogPostInput);
  mountCrud('categories', content.categoriesCrud, categoryInput, content.removeCategory);
  mountCrud('faq', content.faqCrud, faqInput);

  admin.get('/settings', misc.getAdminSettings);
  admin.put('/settings', validate(settingsInput), misc.updateSettings);
  admin.post('/settings/test-smtp', misc.testSmtp);
  admin.get('/audit-log', misc.listAudit);

  api.use('/admin', admin);
  return api;
}
