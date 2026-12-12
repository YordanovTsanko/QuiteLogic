import { getEnv } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { runBackup } from './backup.js';

const env = getEnv();
if (!env.MONGODB_URI) {
  console.error('MONGODB_URI не е зададена.');
  process.exit(1);
}
await connectDatabase(env.MONGODB_URI);
try {
  const dir = await runBackup();
  console.warn(`Backup създаден: ${dir}`);
} finally {
  await disconnectDatabase();
}
