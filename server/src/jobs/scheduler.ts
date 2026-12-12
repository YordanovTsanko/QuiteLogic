import { getEnv } from '../config/env.js';
import { logger } from '../config/logger.js';
import { retryFailedNotifications } from '../services/quote.service.js';
import { runBackup } from './backup.js';

const timers: NodeJS.Timeout[] = [];

/** Леки фонови задачи без външни зависимости (без Redis/cron). */
export function startJobs(): void {
  const env = getEnv();

  timers.push(
    setInterval(
      () => {
        retryFailedNotifications()
          .then((n) => n && logger.info({ n }, 'Повторно изпратени известия'))
          .catch((err: Error) => logger.warn({ err: err.message }, 'Грешка при повторно изпращане'));
      },
      10 * 60 * 1000,
    ),
  );

  if (env.BACKUP_ENABLED) {
    const day = 24 * 60 * 60 * 1000;
    timers.push(
      setInterval(() => {
        runBackup().catch((err: Error) => logger.error({ err: err.message }, 'Backup: неуспешен'));
      }, day),
    );
    logger.info('Backup: включен (веднъж на 24 часа)');
  }
  for (const t of timers) t.unref();
}

export function stopJobs(): void {
  for (const t of timers.splice(0)) clearInterval(t);
}
