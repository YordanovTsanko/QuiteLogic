import type { Server } from 'node:http';
import { ConfigError, getEnv, type Env } from './config/env.js';

let env: Env;
try {
  env = getEnv();
} catch (err) {
  if (err instanceof ConfigError) {
    console.error(`\n✖ ${err.message}\n\nВижте server/.env.example и docs/ENVIRONMENT.md.\n`);
    process.exit(1);
  }
  throw err;
}

const { logger } = await import('./config/logger.js');
const { connectDatabase, disconnectDatabase } = await import('./config/db.js');
const { createApp } = await import('./app.js');
const { ensureInitialAdmin } = await import('./seeders/admin.js');
const { applyTextUpdates, seedContentIfEmpty } = await import('./seeders/content.js');
const { startJobs, stopJobs } = await import('./jobs/scheduler.js');

async function main() {
  if (env.MONGODB_URI) {
    await connectDatabase(env.MONGODB_URI);
    const adminResult = await ensureInitialAdmin();
    if (adminResult === 'not_configured') {
      logger.warn(
        'Няма администратор. Задайте ADMIN_INITIAL_EMAIL/ADMIN_INITIAL_PASSWORD или изпълнете npm run setup:admin.',
      );
    }
    await seedContentIfEmpty();
    await applyTextUpdates();
  } else {
    logger.warn('MONGODB_URI не е зададена — API ще работи без база данни (само за development).');
  }

  const app = createApp();
  const server: Server = app.listen(env.PORT, env.HOST, () => {
    logger.info(
      { port: env.PORT, env: env.NODE_ENV },
      `API сървърът слуша на http://${env.HOST}:${env.PORT}`,
    );
  });
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;
  startJobs();

  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'Плавно спиране…');
    stopJobs();
    const force = setTimeout(() => {
      logger.error('Принудително спиране след 15 секунди');
      process.exit(1);
    }, 15_000);
    force.unref();
    server.close(async () => {
      try {
        await disconnectDatabase();
      } finally {
        logger.info('Сървърът е спрян');
        process.exit(0);
      }
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('unhandledRejection', (reason) => logger.error({ reason }, 'Unhandled rejection'));
  process.on('uncaughtException', (err) => {
    logger.fatal({ err }, 'Uncaught exception');
    shutdown('uncaughtException');
  });
}

main().catch((err: Error) => {
  logger.fatal({ err: err.message }, 'Сървърът не успя да стартира');
  process.exit(1);
});
