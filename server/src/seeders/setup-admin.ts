import { getEnv } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { ensureInitialAdmin } from './admin.js';

/** CLI: npm run setup:admin — защитен процес за създаване на първия администратор. */
const env = getEnv();
if (!env.MONGODB_URI) {
  console.error('Грешка: MONGODB_URI не е зададена.');
  process.exit(1);
}

await connectDatabase(env.MONGODB_URI);
try {
  const result = await ensureInitialAdmin();
  const messages = {
    created: `Администраторът ${env.ADMIN_INITIAL_EMAIL} е създаден. Премахнете ADMIN_INITIAL_PASSWORD от .env.`,
    exists: 'В базата вече има администратор — повторно инициализиране не е позволено.',
    not_configured: 'Задайте ADMIN_INITIAL_EMAIL и ADMIN_INITIAL_PASSWORD в .env и стартирайте отново.',
  } as const;
  console.warn(messages[result]);
  process.exitCode = result === 'not_configured' ? 1 : 0;
} catch (err) {
  console.error((err as Error).message);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
