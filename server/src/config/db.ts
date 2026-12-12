import mongoose from 'mongoose';
import { logger } from './logger.js';

// Без буфериране: ако базата не е налична, заявките се провалят веднага с ясна грешка,
// вместо да висят и да блокират заявката на потребителя.
mongoose.set('bufferCommands', false);
// Полета извън схемата се игнорират във филтрите. Защитата от NoSQL injection е на две нива:
// middleware/sanitize.ts премахва ключове с „$“ и „.“, а всички входни данни се валидират със Zod.
mongoose.set('strictQuery', true);

export async function connectDatabase(uri: string): Promise<typeof mongoose> {
  mongoose.connection.on('disconnected', () => logger.warn('MongoDB: връзката е прекъсната'));
  mongoose.connection.on('reconnected', () => logger.info('MongoDB: връзката е възстановена'));
  mongoose.connection.on('error', (err: Error) => logger.error({ err: err.message }, 'MongoDB грешка'));

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 15_000,
    maxPoolSize: 20,
    autoIndex: true,
  });
  logger.info({ db: conn.connection.name }, 'MongoDB: свързан');
  return conn;
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}

export function isDatabaseReady(): boolean {
  return mongoose.connection.readyState === 1;
}
