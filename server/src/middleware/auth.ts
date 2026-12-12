import { timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { corsOrigins, getEnv } from '../config/env.js';
import { Admin } from '../models/Admin.js';
import { AdminSession } from '../models/AdminSession.js';
import { clearSessionCookie, hashToken, readSessionToken } from '../services/session.service.js';
import { AppError } from '../utils/errors.js';

const SLIDING_UPDATE_MS = 5 * 60 * 1000;

/** Изисква валидна server-side сесия на активен администратор. */
export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = readSessionToken(req);
  if (!token) return next(AppError.unauthorized());

  const session = await AdminSession.findOne({ tokenHash: hashToken(token) });
  if (!session || session.expiresAt.getTime() <= Date.now()) {
    clearSessionCookie(res);
    return next(AppError.unauthorized('Сесията е изтекла. Моля, влезте отново.'));
  }

  const admin = await Admin.findById(session.admin);
  if (!admin || !admin.isActive) {
    await session.deleteOne();
    clearSessionCookie(res);
    return next(AppError.unauthorized());
  }

  if (Date.now() - (session.lastSeenAt?.getTime() ?? 0) > SLIDING_UPDATE_MS) {
    session.lastSeenAt = new Date();
    await session.save();
  }

  req.admin = {
    id: admin.id as string,
    _id: admin._id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
  };
  req.adminSession = { id: session.id as string, csrfToken: session.csrfToken };
  next();
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/**
 * CSRF защита (synchronizer token): за всяка променяща заявка към административния API
 * се изисква header X-CSRF-Token, съвпадащ с токена на сесията. Допълнително се проверява Origin.
 */
export function requireCsrf(req: Request, _res: Response, next: NextFunction) {
  if (SAFE_METHODS.has(req.method)) return next();
  if (!originAllowed(req)) return next(AppError.forbidden('Невалиден произход на заявката.'));
  const header = req.get('x-csrf-token');
  const expected = req.adminSession?.csrfToken;
  if (!header || !expected || !safeEqual(header, expected)) {
    return next(AppError.forbidden('Невалиден или липсващ CSRF токен. Презаредете страницата.'));
  }
  next();
}

/** Проверка на Origin/Referer спрямо allowlist за променящи заявки (вкл. login). */
export function originAllowed(req: Request): boolean {
  const origin =
    req.get('origin') ?? (req.get('referer') ? safeOrigin(req.get('referer') as string) : undefined);
  if (!origin) {
    // Заявки без Origin (напр. curl, server-to-server) не носят cookies от браузър — SameSite=Strict ги покрива.
    return getEnv().NODE_ENV !== 'production' || !req.get('cookie');
  }
  const allowed = corsOrigins(getEnv());
  const self = `${req.protocol}://${req.get('host')}`;
  return allowed.includes(origin) || origin === self;
}

function safeOrigin(url: string): string | undefined {
  try {
    return new URL(url).origin;
  } catch {
    return undefined;
  }
}

export function requireSameOrigin(req: Request, _res: Response, next: NextFunction) {
  if (SAFE_METHODS.has(req.method) || originAllowed(req)) return next();
  next(AppError.forbidden('Невалиден произход на заявката.'));
}
