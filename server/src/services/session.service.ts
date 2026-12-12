import { randomBytes } from 'node:crypto';
import type { CookieOptions, Request, Response } from 'express';
import type { Types } from 'mongoose';
import { getEnv, sessionSecret } from '../config/env.js';
import { AdminSession } from '../models/AdminSession.js';
import { anonymizeIp, hmacSha256 } from '../utils/privacy.js';

export function sessionCookieName(): string {
  // __Host- префиксът гарантира Secure, Path=/ и липса на Domain в production.
  return getEnv().NODE_ENV === 'production' ? '__Host-bs_sid' : 'bs_sid';
}

export function sessionCookieOptions(maxAgeMs?: number): CookieOptions {
  const env = getEnv();
  return {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    signed: true,
    ...(maxAgeMs !== undefined ? { maxAge: maxAgeMs } : {}),
  };
}

export function hashToken(token: string): string {
  return hmacSha256(sessionSecret(getEnv()), token);
}

export async function createSession(req: Request, res: Response, adminId: Types.ObjectId) {
  const env = getEnv();
  const token = randomBytes(32).toString('base64url');
  const csrfToken = randomBytes(32).toString('base64url');
  const ttlMs = env.SESSION_TTL_HOURS * 3_600_000;

  const session = await AdminSession.create({
    tokenHash: hashToken(token),
    admin: adminId,
    csrfToken,
    expiresAt: new Date(Date.now() + ttlMs),
    ipAnon: anonymizeIp(req.ip),
    userAgent: req.get('user-agent')?.slice(0, 300),
  });

  res.cookie(sessionCookieName(), token, sessionCookieOptions(ttlMs));
  return { session, csrfToken };
}

export function readSessionToken(req: Request): string | undefined {
  const value = (req.signedCookies as Record<string, unknown> | undefined)?.[sessionCookieName()];
  return typeof value === 'string' && value.length > 20 ? value : undefined;
}

export function clearSessionCookie(res: Response): void {
  const { maxAge: _ignored, ...opts } = sessionCookieOptions();
  res.clearCookie(sessionCookieName(), opts);
}

export async function destroySessionByToken(token: string): Promise<void> {
  await AdminSession.deleteOne({ tokenHash: hashToken(token) });
}

export async function destroyOtherSessions(adminId: Types.ObjectId, keepSessionId: string): Promise<number> {
  const r = await AdminSession.deleteMany({ admin: adminId, _id: { $ne: keepSessionId } });
  return r.deletedCount ?? 0;
}
