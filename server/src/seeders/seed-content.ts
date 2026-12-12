import { getEnv } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { seedContentIfEmpty } from './content.js';

/**
 * CLI: npm run seed — зарежда началното съдържание в празните колекции.
 * С флаг --missing добавя само липсващите записи (по slug), без да променя съществуващите.
 */
const env = getEnv();
if (!env.MONGODB_URI) {
  console.error('Грешка: MONGODB_URI не е зададена.');
  process.exit(1);
}
await connectDatabase(env.MONGODB_URI);
try {
  const result = await seedContentIfEmpty(process.argv.includes('--missing'));
  console.warn(
    Object.keys(result).length
      ? `Заредено: ${JSON.stringify(result)}`
      : 'Колекциите вече съдържат данни — нищо не е променено.',
  );
} finally {
  await disconnectDatabase();
}
