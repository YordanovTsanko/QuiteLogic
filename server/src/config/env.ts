import { z } from 'zod';
import './zod.js';

/**
 * Централизирана и валидирана конфигурация.
 * Всички стойности идват от environment променливи. В production липсата на
 * задължителна настройка спира стартирането с разбираемо съобщение.
 */

const emptyToUndefined = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? undefined : v);
const optionalString = z.preprocess(emptyToUndefined, z.string().trim().optional());
const optionalUrl = z.preprocess(emptyToUndefined, z.url().optional());
const bool = (def: boolean) =>
  z.preprocess((v) => {
    if (v === undefined || v === '') return def;
    if (typeof v === 'boolean') return v;
    return ['1', 'true', 'yes', 'on'].includes(String(v).toLowerCase());
  }, z.boolean());
const int = (def: number, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  z.preprocess((v) => (v === undefined || v === '' ? def : Number(v)), z.number().int().min(min).max(max));

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: int(5000, 1, 65535),
  HOST: z.preprocess(emptyToUndefined, z.string().default('0.0.0.0')),
  TRUST_PROXY: int(1, 0, 10),

  APP_NAME: z.preprocess(emptyToUndefined, z.string().default('Quiet Logic')),
  APP_URL: z.preprocess(emptyToUndefined, z.url().default('http://localhost:5173')),
  API_URL: optionalUrl,
  CLIENT_URL: optionalUrl,
  DOMAIN: optionalString,
  DOMAIN_WWW: optionalString,

  COMPANY_NAME: optionalString,
  COMPANY_LEGAL_NAME: optionalString,
  COMPANY_EIK: optionalString,
  COMPANY_VAT_NUMBER: optionalString,
  COMPANY_ADDRESS: optionalString,
  COMPANY_CITY: optionalString,
  COMPANY_COUNTRY: z.preprocess(emptyToUndefined, z.string().default('България')),
  COMPANY_EMAIL: z.preprocess(emptyToUndefined, z.email().optional()),
  COMPANY_PHONE: optionalString,
  COMPANY_WEBSITE: optionalUrl,
  COMPANY_WORKING_HOURS: optionalString,
  COMPANY_FACEBOOK_URL: optionalUrl,
  COMPANY_INSTAGRAM_URL: optionalUrl,
  COMPANY_LINKEDIN_URL: optionalUrl,
  COMPANY_YOUTUBE_URL: optionalUrl,

  MONGODB_URI: optionalString,

  SESSION_SECRET: optionalString,
  COOKIE_SECRET: optionalString,
  SESSION_TTL_HOURS: int(12, 1, 24 * 30),

  ADMIN_INITIAL_NAME: optionalString,
  ADMIN_INITIAL_EMAIL: z.preprocess(emptyToUndefined, z.email().optional()),
  ADMIN_INITIAL_PASSWORD: optionalString,

  SMTP_HOST: optionalString,
  SMTP_PORT: int(587, 1, 65535),
  SMTP_SECURE: bool(false),
  SMTP_USER: optionalString,
  SMTP_PASSWORD: optionalString,
  SMTP_FROM_EMAIL: z.preprocess(emptyToUndefined, z.email().optional()),
  SMTP_FROM_NAME: optionalString,
  NOTIFICATION_EMAIL: z.preprocess(emptyToUndefined, z.email().optional()),
  SEND_CLIENT_CONFIRMATION: bool(false),

  CORS_ORIGINS: optionalString,

  GOOGLE_SITE_VERIFICATION: optionalString,
  BING_SITE_VERIFICATION: optionalString,
  GOOGLE_ANALYTICS_ID: optionalString,
  GOOGLE_TAG_MANAGER_ID: optionalString,
  GOOGLE_ADS_ID: optionalString,
  GOOGLE_ADS_CONVERSION_LABEL: optionalString,
  META_PIXEL_ID: optionalString,

  ADS_ENABLED: bool(false),
  ADSENSE_CLIENT_ID: optionalString,

  CAPTCHA_ENABLED: bool(false),
  CAPTCHA_PROVIDER: z.enum(['turnstile', 'hcaptcha', 'recaptcha']).default('turnstile'),
  CAPTCHA_SITE_KEY: optionalString,
  CAPTCHA_SECRET_KEY: optionalString,

  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  RATE_LIMIT_WINDOW_MS: int(15 * 60 * 1000, 1000),
  RATE_LIMIT_MAX_REQUESTS: int(300, 1),
  QUOTE_RATE_LIMIT_MAX: int(5, 1),
  LOGIN_RATE_LIMIT_MAX: int(10, 1),

  COOKIE_CONSENT_VERSION: int(1, 1),
  ANALYTICS_RETENTION_DAYS: int(395, 7, 3650),
  AUDIT_LOG_RETENTION_DAYS: int(365, 30, 3650),

  BACKUP_ENABLED: bool(false),
  BACKUP_RETENTION_DAYS: int(14, 1, 3650),
  BACKUP_DIR: z.preprocess(emptyToUndefined, z.string().default('./backups')),

  SERVE_CLIENT: bool(false),
  CLIENT_DIST_PATH: z.preprocess(emptyToUndefined, z.string().default('../client/dist')),

  ERROR_MONITORING_DSN: optionalString,
});

export type Env = z.infer<typeof schema>;

export class ConfigError extends Error {
  constructor(public readonly problems: string[]) {
    super(`Невалидна конфигурация:\n  - ${problems.join('\n  - ')}`);
    this.name = 'ConfigError';
  }
}

export function parseEnv(source: NodeJS.ProcessEnv): Env {
  const result = schema.safeParse(source);
  if (!result.success) {
    throw new ConfigError(result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
  }
  const env = result.data;

  if (env.NODE_ENV === 'production') {
    const problems: string[] = [];
    if (!env.MONGODB_URI) problems.push('MONGODB_URI е задължителна в production (MongoDB Atlas).');
    if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32)
      problems.push('SESSION_SECRET трябва да е поне 32 символа.');
    if (!env.COOKIE_SECRET || env.COOKIE_SECRET.length < 32)
      problems.push('COOKIE_SECRET трябва да е поне 32 символа.');
    if (!env.APP_URL.startsWith('https://'))
      problems.push('APP_URL трябва да започва с https:// в production.');
    if (env.CAPTCHA_ENABLED && (!env.CAPTCHA_SITE_KEY || !env.CAPTCHA_SECRET_KEY))
      problems.push('CAPTCHA_ENABLED=true изисква CAPTCHA_SITE_KEY и CAPTCHA_SECRET_KEY.');
    if (problems.length) throw new ConfigError(problems);
  }
  return env;
}

let cached: Env | undefined;

export function getEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}

/** Само за тестове — позволява подмяна на конфигурацията. */
export function resetEnvCache(): void {
  cached = undefined;
}

export function corsOrigins(env: Env): string[] {
  const list = (env.CORS_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);
  const app = env.APP_URL.replace(/\/$/, '');
  if (!list.includes(app)) list.push(app);
  return list;
}

export function isSmtpConfigured(env: Env): boolean {
  return Boolean(env.SMTP_HOST && env.SMTP_FROM_EMAIL);
}

export function sessionSecret(env: Env): string {
  if (env.SESSION_SECRET) return env.SESSION_SECRET;
  // Само за development/test — production изисква реален секрет (вж. parseEnv).
  return 'dev-only-session-secret-not-for-production-use';
}

export function cookieSecret(env: Env): string {
  if (env.COOKIE_SECRET) return env.COOKIE_SECRET;
  return 'dev-only-cookie-secret-not-for-production-use';
}
