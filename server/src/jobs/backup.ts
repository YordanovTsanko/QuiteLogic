import { createWriteStream } from 'node:fs';
import { mkdir, readdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { createGzip } from 'node:zlib';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import mongoose from 'mongoose';
import { getEnv } from '../config/env.js';
import { logger } from '../config/logger.js';

/**
 * Логически backup на бизнес колекциите в gzip-нат JSON Lines формат (EJSON).
 * Допълва вградените backup-и на MongoDB Atlas — вж. docs/DATABASE.md.
 * Аналитичните колекции и сесиите не се архивират (временни данни).
 */
const COLLECTIONS = [
  'admins',
  'quotes',
  'services',
  'projects',
  'blogposts',
  'categories',
  'faqs',
  'sitesettings',
  'auditlogs',
];

export async function runBackup(): Promise<string> {
  const env = getEnv();
  const db = mongoose.connection.db;
  if (!db) throw new Error('Няма връзка с базата данни.');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const dir = path.resolve(env.BACKUP_DIR, stamp);
  await mkdir(dir, { recursive: true, mode: 0o700 });

  const { EJSON } = mongoose.mongo.BSON;
  for (const name of COLLECTIONS) {
    const cursor = db.collection(name).find({});
    async function* lines() {
      for await (const doc of cursor) yield `${EJSON.stringify(doc, { relaxed: false })}\n`;
    }
    await pipeline(
      Readable.from(lines()),
      createGzip(),
      createWriteStream(path.join(dir, `${name}.jsonl.gz`), { mode: 0o600 }),
    );
  }
  logger.info({ dir }, 'Backup: завършен');
  await pruneBackups(path.resolve(env.BACKUP_DIR), env.BACKUP_RETENTION_DAYS);
  return dir;
}

export async function pruneBackups(root: string, retentionDays: number): Promise<number> {
  const limit = Date.now() - retentionDays * 86_400_000;
  let removed = 0;
  let entries: string[];
  try {
    entries = await readdir(root);
  } catch {
    return 0;
  }
  for (const e of entries) {
    const full = path.join(root, e);
    const st = await stat(full);
    if (st.isDirectory() && st.mtimeMs < limit) {
      await rm(full, { recursive: true, force: true });
      removed++;
    }
  }
  if (removed) logger.info({ removed }, 'Backup: изтрити стари архиви');
  return removed;
}
