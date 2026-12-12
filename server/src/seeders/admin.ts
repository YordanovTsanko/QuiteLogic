import { getEnv } from '../config/env.js';
import { logger } from '../config/logger.js';
import { hashPassword } from '../controllers/auth.controller.js';
import { Admin } from '../models/Admin.js';
import { strongPassword } from '../validators/auth.validator.js';

export type InitialAdminResult = 'created' | 'exists' | 'not_configured';

/**
 * Създава първия администратор от ADMIN_INITIAL_* променливите.
 * Изпълнява се САМО ако в базата няма нито един администратор — след това повторно
 * инициализиране е невъзможно. Няма публичен HTTP endpoint за регистрация или setup.
 */
export async function ensureInitialAdmin(): Promise<InitialAdminResult> {
  const env = getEnv();
  if ((await Admin.estimatedDocumentCount()) > 0 || (await Admin.exists({}))) return 'exists';

  if (!env.ADMIN_INITIAL_EMAIL || !env.ADMIN_INITIAL_PASSWORD) return 'not_configured';
  const check = strongPassword.safeParse(env.ADMIN_INITIAL_PASSWORD);
  if (!check.success) {
    throw new Error(`ADMIN_INITIAL_PASSWORD е твърде слаба: ${check.error.issues[0]?.message ?? ''}`);
  }

  await Admin.create({
    name: env.ADMIN_INITIAL_NAME ?? 'Администратор',
    email: env.ADMIN_INITIAL_EMAIL.toLowerCase(),
    passwordHash: await hashPassword(env.ADMIN_INITIAL_PASSWORD),
    role: 'owner',
  });
  logger.warn(
    'Първоначалният администратор е създаден. Премахнете ADMIN_INITIAL_PASSWORD от конфигурацията.',
  );
  return 'created';
}
