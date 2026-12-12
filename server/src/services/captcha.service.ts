import { getEnv } from '../config/env.js';
import { logger } from '../config/logger.js';

const VERIFY_URLS = {
  turnstile: 'https://challenges.cloudflare.com/turnstile/v0/siteverify',
  hcaptcha: 'https://api.hcaptcha.com/siteverify',
  recaptcha: 'https://www.google.com/recaptcha/api/siteverify',
} as const;

export function isCaptchaEnabled(): boolean {
  const env = getEnv();
  return env.CAPTCHA_ENABLED && Boolean(env.CAPTCHA_SECRET_KEY && env.CAPTCHA_SITE_KEY);
}

/** Сървърна проверка на CAPTCHA токен. Тайният ключ никога не напуска backend-а. */
export async function verifyCaptcha(token: string | undefined, remoteIp?: string): Promise<boolean> {
  if (!isCaptchaEnabled()) return true;
  if (!token) return false;
  const env = getEnv();
  const body = new URLSearchParams({ secret: env.CAPTCHA_SECRET_KEY as string, response: token });
  if (remoteIp) body.set('remoteip', remoteIp);
  try {
    const res = await fetch(VERIFY_URLS[env.CAPTCHA_PROVIDER], {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(8000),
    });
    const data = (await res.json()) as { success?: boolean; score?: number };
    if (env.CAPTCHA_PROVIDER === 'recaptcha' && typeof data.score === 'number')
      return Boolean(data.success) && data.score >= 0.5;
    return Boolean(data.success);
  } catch (err) {
    logger.error({ err: (err as Error).message }, 'CAPTCHA проверката е неуспешна');
    return false;
  }
}
