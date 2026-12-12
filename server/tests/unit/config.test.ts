import { describe, expect, it } from 'vitest';
import { ConfigError, corsOrigins, parseEnv } from '../../src/config/env.js';
import { buildCspDirectives } from '../../src/config/security.js';
import { buildEffectiveSettings } from '../../src/services/settings.service.js';

const secret = 'x'.repeat(40);

describe('environment конфигурация', () => {
  it('development работи без база и секрети', () => {
    const env = parseEnv({ NODE_ENV: 'development' });
    expect(env.PORT).toBe(5000);
    expect(env.ADS_ENABLED).toBe(false);
    expect(env.CAPTCHA_ENABLED).toBe(false);
  });

  it('production спира с разбираема грешка при липсваща конфигурация', () => {
    expect(() => parseEnv({ NODE_ENV: 'production', APP_URL: 'http://example.bg' })).toThrow(ConfigError);
    try {
      parseEnv({ NODE_ENV: 'production', APP_URL: 'http://example.bg', SESSION_SECRET: 'short' });
    } catch (err) {
      const msg = (err as Error).message;
      expect(msg).toContain('MONGODB_URI');
      expect(msg).toContain('SESSION_SECRET');
      expect(msg).toContain('COOKIE_SECRET');
      expect(msg).toContain('https://');
    }
  });

  it('production с пълна конфигурация се приема', () => {
    const env = parseEnv({
      NODE_ENV: 'production',
      APP_URL: 'https://studio.bg',
      MONGODB_URI: 'mongodb+srv://u:p@c/db',
      SESSION_SECRET: secret,
      COOKIE_SECRET: secret,
    });
    expect(env.NODE_ENV).toBe('production');
  });

  it('празните стойности се третират като липсващи', () => {
    const env = parseEnv({ COMPANY_EMAIL: '', ADS_ENABLED: '', SMTP_PORT: '' });
    expect(env.COMPANY_EMAIL).toBeUndefined();
    expect(env.SMTP_PORT).toBe(587);
  });

  it('CORS allowlist включва APP_URL', () => {
    const env = parseEnv({
      APP_URL: 'https://studio.bg/',
      CORS_ORIGINS: 'https://www.studio.bg, https://admin.studio.bg/',
    });
    expect(corsOrigins(env)).toEqual([
      'https://www.studio.bg',
      'https://admin.studio.bg',
      'https://studio.bg',
    ]);
  });
});

describe('ефективни настройки', () => {
  it('стойностите от администрацията имат приоритет пред env', () => {
    const env = parseEnv({ COMPANY_NAME: 'От env', COMPANY_EMAIL: 'env@example.bg' });
    const s = buildEffectiveSettings(env, { company: { name: 'От панела' } } as never);
    expect(s.company.name).toBe('От панела');
    expect(s.company.email).toBe('env@example.bg');
    expect(s.ads.enabled).toBe(false);
  });
  it('CAPTCHA е активна само с двата ключа', () => {
    expect(
      buildEffectiveSettings(parseEnv({ CAPTCHA_ENABLED: 'true', CAPTCHA_SITE_KEY: 'a' }), null).captcha
        .enabled,
    ).toBe(false);
    expect(
      buildEffectiveSettings(
        parseEnv({ CAPTCHA_ENABLED: 'true', CAPTCHA_SITE_KEY: 'a', CAPTCHA_SECRET_KEY: 'b' }),
        null,
      ).captcha.enabled,
    ).toBe(true);
  });
});

describe('Content Security Policy', () => {
  it('без интеграции позволява само self', () => {
    const csp = buildCspDirectives(buildEffectiveSettings(parseEnv({}), null), true);
    expect(csp.scriptSrc).toEqual(["'self'"]);
    expect(csp.frameAncestors).toEqual(["'none'"]);
    expect(csp.objectSrc).toEqual(["'none'"]);
  });
  it('добавя домейни само за конфигурираните интеграции', () => {
    const s = buildEffectiveSettings(
      parseEnv({ GOOGLE_ANALYTICS_ID: 'G-ABC123', META_PIXEL_ID: '123456789' }),
      null,
    );
    const csp = buildCspDirectives(s, true);
    expect(csp.scriptSrc).toContain('https://www.googletagmanager.com');
    expect(csp.scriptSrc).toContain('https://connect.facebook.net');
    expect(csp.scriptSrc).not.toContain('https://pagead2.googlesyndication.com');
  });
});
