import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { getEnv, isSmtpConfigured } from '../config/env.js';
import { isDatabaseReady } from '../config/db.js';
import { AuditLog } from '../models/AuditLog.js';
import { SiteSettings } from '../models/SiteSettings.js';
import { buildDashboard, recordEvent, recordPageView } from '../services/analytics.service.js';
import { audit } from '../services/audit.service.js';
import { verifySmtp } from '../services/email.service.js';
import { buildRobots, buildSitemap, resolveMeta } from '../services/seo.service.js';
import { clearSsrCache } from '../services/render.service.js';
import { getSettings, invalidateSettingsCache, publicSettings } from '../services/settings.service.js';
import { detectDevice } from '../utils/request-info.js';
import type { SettingsInput } from '../validators/content.validator.js';

/* ----------------------------- Аналитика ----------------------------- */

export async function trackPageView(req: Request, res: Response) {
  const device = detectDevice(req.get('user-agent'));
  // Уважаваме Global Privacy Control / Do Not Track — не записваме visitorId.
  const optOut = req.get('sec-gpc') === '1' || req.get('dnt') === '1';
  const body = req.body as Parameters<typeof recordPageView>[0];
  await recordPageView({ ...body, visitorId: optOut ? undefined : body.visitorId }, device);
  res.status(204).end();
}

export async function trackEvent(req: Request, res: Response) {
  const device = detectDevice(req.get('user-agent'));
  const optOut = req.get('sec-gpc') === '1' || req.get('dnt') === '1';
  const body = req.body as Parameters<typeof recordEvent>[0];
  await recordEvent({ ...body, visitorId: optOut ? undefined : body.visitorId }, device);
  res.status(204).end();
}

export async function dashboard(req: Request, res: Response) {
  const { days } = req.query as unknown as { days: number };
  res.set('Cache-Control', 'no-store').json(await buildDashboard(days));
}

/* ----------------------------- Настройки ----------------------------- */

export async function getPublicSettings(_req: Request, res: Response) {
  const s = await getSettings();
  res.set('Cache-Control', 'public, max-age=60').json(publicSettings(s));
}

export async function getAdminSettings(_req: Request, res: Response) {
  const [doc, effective] = await Promise.all([SiteSettings.findOne({ key: 'main' }).lean(), getSettings()]);
  const env = getEnv();
  res.set('Cache-Control', 'no-store').json({
    stored: doc ?? {},
    effective,
    environment: {
      smtpConfigured: isSmtpConfigured(env),
      captchaEnabled: effective.captcha.enabled,
      captchaProvider: env.CAPTCHA_PROVIDER,
      notificationEmail: env.NOTIFICATION_EMAIL ?? null,
      clientConfirmation: env.SEND_CLIENT_CONFIRMATION,
      backupEnabled: env.BACKUP_ENABLED,
      analyticsRetentionDays: env.ANALYTICS_RETENTION_DAYS,
      nodeEnv: env.NODE_ENV,
    },
  });
}

function flatten(obj: Record<string, unknown>, prefix = ''): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v) && !(k === 'pages' && prefix === 'seo'))
      Object.assign(out, flatten(v as Record<string, unknown>, key));
    else out[key] = v === '' ? undefined : v;
  }
  return out;
}

export async function updateSettings(req: Request, res: Response) {
  const input = req.body as SettingsInput;
  const set: Record<string, unknown> = {};
  const unset: Record<string, ''> = {};
  for (const [k, v] of Object.entries(flatten(input as Record<string, unknown>))) {
    if (v === undefined) unset[k] = '';
    else set[k] = v;
  }
  await SiteSettings.updateOne(
    { key: 'main' },
    {
      ...(Object.keys(set).length ? { $set: set } : {}),
      ...(Object.keys(unset).length ? { $unset: unset } : {}),
      $setOnInsert: { key: 'main' },
    },
    { upsert: true, runValidators: true },
  );
  invalidateSettingsCache();
  clearSsrCache();
  await audit(req, { action: 'settings.update', entity: 'settings', summary: Object.keys(input).join(', ') });
  return getAdminSettings(req, res);
}

export async function testSmtp(req: Request, res: Response) {
  const ok = await verifySmtp();
  await audit(req, { action: 'settings.smtp_test', success: ok });
  res.json({ ok, configured: isSmtpConfigured(getEnv()) });
}

/* ------------------------------ Audit log ------------------------------ */

export async function listAudit(req: Request, res: Response) {
  const page = Math.min(Math.max(Number(req.query.page) || 1, 1), 10_000);
  const limit = Math.min(Math.max(Number(req.query.limit) || 30, 1), 100);
  const [items, total] = await Promise.all([
    AuditLog.find()
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    AuditLog.estimatedDocumentCount(),
  ]);
  res
    .set('Cache-Control', 'no-store')
    .json({ items, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) });
}

/* -------------------------------- SEO -------------------------------- */

export async function seoMeta(req: Request, res: Response) {
  const path = typeof req.query.path === 'string' ? req.query.path.slice(0, 300) : '/';
  const meta = await resolveMeta(path);
  res.set('Cache-Control', 'public, max-age=60').json(meta);
}

export async function sitemap(_req: Request, res: Response) {
  res
    .type('application/xml')
    .set('Cache-Control', 'public, max-age=3600')
    .send(await buildSitemap());
}

export async function robots(_req: Request, res: Response) {
  res
    .type('text/plain')
    .set('Cache-Control', 'public, max-age=3600')
    .send(await buildRobots());
}

/* ------------------------------- Health ------------------------------- */

export function health(_req: Request, res: Response) {
  const db = isDatabaseReady();
  res
    .status(db ? 200 : 503)
    .set('Cache-Control', 'no-store')
    .json({
      status: db ? 'ok' : 'degraded',
      database: db ? 'connected' : mongoose.STATES[mongoose.connection.readyState],
      uptime: Math.round(process.uptime()),
    });
}

export function liveness(_req: Request, res: Response) {
  res.set('Cache-Control', 'no-store').json({ status: 'alive' });
}
