import argon2 from 'argon2';
import type { Request, Response } from 'express';
import { Admin } from '../models/Admin.js';
import { audit } from '../services/audit.service.js';
import {
  clearSessionCookie,
  createSession,
  destroyOtherSessions,
  destroySessionByToken,
  readSessionToken,
} from '../services/session.service.js';
import { AppError } from '../utils/errors.js';

export const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
} as const;

const MAX_FAILED = 5;
const LOCK_MS = 15 * 60 * 1000;
// Хеш за сравнение, когато потребителят не съществува — изравнява времето за отговор.
let dummyHash: Promise<string> | undefined;

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, ARGON2_OPTIONS);
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body as { email: string; password: string };
  const admin = await Admin.findOne({ email }).select('+passwordHash +failedLoginAttempts +lockUntil');

  if (!admin || !admin.isActive) {
    dummyHash ??= hashPassword('timing-equalizer-password');
    await argon2.verify(await dummyHash, password).catch(() => false);
    await audit(req, { action: 'auth.login', success: false, adminEmail: email, summary: 'Непознат имейл' });
    throw AppError.unauthorized('Невалиден имейл или парола.');
  }

  if (admin.lockUntil && admin.lockUntil.getTime() > Date.now()) {
    await audit(req, { action: 'auth.login', success: false, adminEmail: email, summary: 'Заключен акаунт' });
    throw new AppError(
      423,
      'Акаунтът е временно заключен след много неуспешни опити. Опитайте отново по-късно.',
      'LOCKED',
    );
  }

  const ok = await argon2.verify(admin.passwordHash, password).catch(() => false);
  if (!ok) {
    admin.failedLoginAttempts = (admin.failedLoginAttempts ?? 0) + 1;
    if (admin.failedLoginAttempts >= MAX_FAILED) {
      admin.lockUntil = new Date(Date.now() + LOCK_MS);
      admin.failedLoginAttempts = 0;
    }
    await admin.save();
    await audit(req, { action: 'auth.login', success: false, adminEmail: email, summary: 'Грешна парола' });
    throw AppError.unauthorized('Невалиден имейл или парола.');
  }

  // Ако параметрите на хеширане са променени, хешът се обновява прозрачно.
  if (argon2.needsRehash(admin.passwordHash, ARGON2_OPTIONS)) {
    admin.passwordHash = await hashPassword(password);
  }
  admin.failedLoginAttempts = 0;
  admin.lockUntil = undefined;
  admin.lastLoginAt = new Date();
  await admin.save();

  // Защита от session fixation — старата сесия (ако има) се унищожава.
  const oldToken = readSessionToken(req);
  if (oldToken) await destroySessionByToken(oldToken);

  const { csrfToken } = await createSession(req, res, admin._id);
  req.admin = {
    id: admin.id as string,
    _id: admin._id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
  };
  await audit(req, { action: 'auth.login', summary: 'Успешен вход' });

  res.json({ admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role }, csrfToken });
}

export async function logout(req: Request, res: Response) {
  const token = readSessionToken(req);
  if (token) await destroySessionByToken(token);
  await audit(req, { action: 'auth.logout' });
  clearSessionCookie(res);
  res.status(204).end();
}

export async function session(req: Request, res: Response) {
  const a = req.admin as NonNullable<Request['admin']>;
  res.json({
    admin: { id: a.id, name: a.name, email: a.email, role: a.role },
    csrfToken: req.adminSession?.csrfToken,
  });
}

export async function changePassword(req: Request, res: Response) {
  const { currentPassword, newPassword } = req.body as { currentPassword: string; newPassword: string };
  const admin = await Admin.findById(req.admin?._id).select('+passwordHash');
  if (!admin) throw AppError.unauthorized();
  const ok = await argon2.verify(admin.passwordHash, currentPassword).catch(() => false);
  if (!ok) {
    await audit(req, { action: 'auth.password_change', success: false, summary: 'Грешна текуща парола' });
    throw AppError.badRequest('Текущата парола е грешна.', {
      fields: { currentPassword: 'Текущата парола е грешна.' },
    });
  }
  admin.passwordHash = await hashPassword(newPassword);
  admin.passwordChangedAt = new Date();
  await admin.save();
  const revoked = await destroyOtherSessions(admin._id, req.adminSession?.id as string);
  await audit(req, { action: 'auth.password_change', summary: `Прекратени други сесии: ${revoked}` });
  res.json({ ok: true, revokedSessions: revoked });
}
