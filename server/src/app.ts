import { existsSync } from 'node:fs';
import path from 'node:path';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { randomUUID } from 'node:crypto';
import { cookieSecret, corsOrigins, getEnv } from './config/env.js';
import { logger } from './config/logger.js';
import { buildCspDirectives } from './config/security.js';
import { robots, sitemap, liveness } from './controllers/misc.controller.js';
import { buildOpenApiSpec } from './docs/openapi.js';
import { apiNotFound, errorHandler } from './middleware/error-handler.js';
import { createLimiters } from './middleware/rate-limit.js';
import { sanitizeRequest } from './middleware/sanitize.js';
import { buildApiRouter } from './routes/index.js';
import { clientDistDir, renderDocument, templateAvailable } from './services/render.service.js';
import { resolveMeta } from './services/seo.service.js';
import { getCachedSettings, getSettings } from './services/settings.service.js';

export function createApp() {
  const env = getEnv();
  const isProd = env.NODE_ENV === 'production';
  const app = express();
  const limiters = createLimiters();

  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY);
  app.set('etag', 'strong');

  app.use(
    pinoHttp({
      logger,
      genReqId: (req, res) => {
        const id = randomUUID();
        res.setHeader('X-Request-Id', id);
        return id;
      },
      autoLogging: { ignore: (req) => req.url === '/api/v1/health' || req.url === '/healthz' },
      serializers: {
        req: (req: { id: string; method: string; url: string }) => ({
          id: req.id,
          method: req.method,
          url: req.url?.split('?')[0],
        }),
        res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
      },
    }),
  );

  // Зареждаме настройките преди CSP, за да са актуални домейните на интеграциите.
  app.use((_req: Request, _res: Response, next: NextFunction) => {
    getSettings().then(() => next(), next);
  });

  app.use((req, res, next) => {
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: buildCspDirectives(getCachedSettings(), isProd),
      },
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'same-origin' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      strictTransportSecurity: isProd
        ? { maxAge: 63_072_000, includeSubDomains: true, preload: false }
        : false,
      frameguard: { action: 'deny' },
    })(req, res, next);
  });
  app.use((_req, res, next) => {
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
    );
    next();
  });

  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin || corsOrigins(env).includes(origin)) return cb(null, true);
        return cb(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
      maxAge: 600,
    }),
  );

  app.use(compression());
  app.use(express.json({ limit: '200kb', strict: true }));
  app.use(express.urlencoded({ extended: false, limit: '20kb' }));
  app.use(cookieParser(cookieSecret(env)));
  app.use(sanitizeRequest);

  /* --------------------------- Служебни пътища --------------------------- */
  app.get('/healthz', liveness);
  app.get('/robots.txt', robots);
  app.get('/sitemap.xml', sitemap);

  /* -------------------------------- API -------------------------------- */
  app.use('/api', limiters.global);
  app.use('/api/v1', buildApiRouter(limiters));
  if (!isProd || process.env.EXPOSE_API_DOCS === 'true') {
    const spec = buildOpenApiSpec();
    app.get('/api/docs.json', (_req, res) => {
      res.json(spec);
    });
    app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(spec, { customSiteTitle: 'Quiet Logic API' }));
  }
  app.use('/api', apiNotFound);

  /* --------------------- Клиент (SPA + SEO метаданни) --------------------- */
  // 301 пренасочвания за канонични адреси (trailing slash, /index.html).
  app.get(/.*/, (req, res, next) => {
    const p = req.path;
    if (p === '/index.html') return res.redirect(301, '/');
    if (p.length > 1 && p.endsWith('/')) {
      const qs = req.originalUrl.slice(req.path.length);
      return res.redirect(301, p.replace(/\/+$/, '') + qs);
    }
    next();
  });

  if (env.SERVE_CLIENT || isProd) {
    const dist = clientDistDir();
    if (existsSync(dist)) {
      app.use(
        '/assets',
        express.static(path.join(dist, 'assets'), {
          immutable: true,
          maxAge: '1y',
          index: false,
          fallthrough: true,
        }),
      );
      app.use(
        express.static(dist, {
          index: false,
          maxAge: '1h',
          setHeaders: (res, file) => {
            if (file.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
          },
        }),
      );
    }
  }

  // HTML навигация: правилен HTTP статус + вградени title/description/OG/JSON-LD.
  app.get(/.*/, async (req, res, next) => {
    if (!templateAvailable() || !req.accepts('html')) return next();
    try {
      const meta = await resolveMeta(req.path);
      const html = await renderDocument(meta, req.originalUrl.slice(0, 500));
      if (!html) return next();
      res.status(meta.status).set('Cache-Control', 'no-cache').type('html').send(html);
    } catch (err) {
      next(err);
    }
  });

  app.use((_req, res) => {
    res.status(404).type('text/plain').send('Not found');
  });

  app.use(errorHandler);
  return app;
}
