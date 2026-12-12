import type { Express } from 'express';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';

export const ORIGIN = 'http://localhost:5173';
export const ADMIN = { name: 'Тест Админ', email: 'admin@example.bg', password: 'Silna-Parola-2026' };

let mongo: MongoMemoryServer | undefined;

/** Стартира MongoDB в паметта, свързва Mongoose и създава приложението. */
export async function setupDb(): Promise<Express> {
  mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri('business-studio-test');
  process.env.ADMIN_INITIAL_NAME = ADMIN.name;
  process.env.ADMIN_INITIAL_EMAIL = ADMIN.email;
  process.env.ADMIN_INITIAL_PASSWORD = ADMIN.password;
  const { resetEnvCache } = await import('../../src/config/env.js');
  resetEnvCache();
  const { connectDatabase } = await import('../../src/config/db.js');
  await connectDatabase(process.env.MONGODB_URI);
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  const { createApp } = await import('../../src/app.js');
  return createApp();
}

export async function teardownDb(): Promise<void> {
  await mongoose.disconnect();
  await mongo?.stop();
}

export async function clearDb(): Promise<void> {
  const { invalidateSettingsCache } = await import('../../src/services/settings.service.js');
  invalidateSettingsCache();
  for (const c of Object.values(mongoose.connection.collections)) await c.deleteMany({});
}

/** Създава администратора и връща агент с активна сесия + CSRF токен. */
export async function loginAgent(app: Express) {
  const { ensureInitialAdmin } = await import('../../src/seeders/admin.js');
  await ensureInitialAdmin();
  const agent = request.agent(app);
  const res = await agent
    .post('/api/v1/auth/login')
    .set('Origin', ORIGIN)
    .send({ email: ADMIN.email, password: ADMIN.password });
  if (res.status !== 200) throw new Error(`Login failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { agent, csrf: res.body.csrfToken as string };
}

export const validQuote = {
  name: 'Мария Иванова',
  email: 'maria@example.bg',
  phone: '+359 888 123 456',
  company: 'Примерна фирма ООД',
  projectType: 'booking',
  budget: '5000_10000',
  timeline: '1_3_months',
  message: 'Искаме система за онлайн резервации с напомняния и административен панел.',
  consent: true,
  website: '',
  elapsedMs: 15_000,
};
