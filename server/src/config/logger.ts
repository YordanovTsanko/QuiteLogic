import { createRequire } from 'node:module';
import { pino, type LoggerOptions } from 'pino';
import { getEnv } from './env.js';

const env = getEnv();

const options: LoggerOptions = {
  level: env.NODE_ENV === 'test' ? 'silent' : env.LOG_LEVEL,
  base: { service: 'business-studio-api' },
  // Никога не логваме пароли, cookies, токени и лични данни от формите.
  redact: {
    paths: [
      'req.headers.cookie',
      'req.headers.authorization',
      'req.headers["x-csrf-token"]',
      'res.headers["set-cookie"]',
      'password',
      '*.password',
      'currentPassword',
      'newPassword',
      'token',
      '*.token',
      'email',
      '*.email',
      'phone',
      '*.phone',
    ],
    censor: '[скрито]',
  },
  timestamp: pino.stdTimeFunctions.isoTime,
};

const hasPretty = (() => {
  try {
    createRequire(import.meta.url).resolve('pino-pretty');
    return true;
  } catch {
    return false;
  }
})();

// Четим формат само в development (ако pino-pretty е инсталиран); в production — JSON (structured logging).
if (env.NODE_ENV === 'development' && hasPretty) {
  options.transport = { target: 'pino-pretty', options: { colorize: true, translateTime: 'SYS:HH:MM:ss' } };
}

export const logger = pino(options);
