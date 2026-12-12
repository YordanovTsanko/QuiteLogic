import type { EffectiveSettings } from '../services/settings.service.js';

/**
 * Динамичен Content Security Policy: външни домейни се разрешават само ако съответната
 * интеграция е конфигурирана. Скриптовете се зареждат в браузъра едва след съгласие.
 */
export function buildCspDirectives(settings: EffectiveSettings, isProduction: boolean) {
  const script = new Set<string>(["'self'"]);
  const connect = new Set<string>(["'self'"]);
  const img = new Set<string>(["'self'", 'data:', 'blob:']);
  const frame = new Set<string>(["'self'"]);

  const i = settings.integrations;
  if (i.googleTagManagerId || i.googleAnalyticsId || i.googleAdsId) {
    ['https://www.googletagmanager.com', 'https://www.google-analytics.com'].forEach((d) => script.add(d));
    [
      'https://www.google-analytics.com',
      'https://*.google-analytics.com',
      'https://*.analytics.google.com',
      'https://www.googletagmanager.com',
      'https://www.google.com',
      'https://googleads.g.doubleclick.net',
    ].forEach((d) => connect.add(d));
    [
      'https://www.google-analytics.com',
      'https://www.googletagmanager.com',
      'https://www.google.com',
      'https://www.google.bg',
      'https://googleads.g.doubleclick.net',
    ].forEach((d) => img.add(d));
    frame.add('https://www.googletagmanager.com');
  }
  if (i.googleAdsId) {
    script.add('https://www.googleadservices.com');
    script.add('https://googleads.g.doubleclick.net');
    frame.add('https://td.doubleclick.net');
    frame.add('https://bid.g.doubleclick.net');
  }
  if (i.metaPixelId) {
    script.add('https://connect.facebook.net');
    connect.add('https://www.facebook.com');
    img.add('https://www.facebook.com');
  }
  if (settings.ads.enabled && settings.ads.adsenseClientId) {
    [
      'https://pagead2.googlesyndication.com',
      'https://adservice.google.com',
      'https://www.googletagservices.com',
      'https://tpc.googlesyndication.com',
      'https://partner.googleadservices.com',
      'https://fundingchoicesmessages.google.com',
    ].forEach((d) => script.add(d));
    [
      'https://pagead2.googlesyndication.com',
      'https://*.adtrafficquality.google',
      'https://csi.gstatic.com',
    ].forEach((d) => connect.add(d));
    img.add('https://*.googlesyndication.com');
    img.add('https://*.g.doubleclick.net');
    [
      'https://googleads.g.doubleclick.net',
      'https://tpc.googlesyndication.com',
      'https://*.googlesyndication.com',
      'https://www.google.com',
      'https://*.adtrafficquality.google',
    ].forEach((d) => frame.add(d));
  }
  if (settings.captcha.enabled) {
    const map = {
      turnstile: ['https://challenges.cloudflare.com'],
      hcaptcha: ['https://hcaptcha.com', 'https://*.hcaptcha.com'],
      recaptcha: ['https://www.google.com/recaptcha/', 'https://www.gstatic.com/recaptcha/'],
    } as const;
    for (const d of map[settings.captcha.provider]) {
      script.add(d);
      frame.add(d);
      connect.add(d);
    }
  }

  return {
    defaultSrc: ["'self'"],
    baseUri: ["'self'"],
    objectSrc: ["'none'"],
    frameAncestors: ["'none'"],
    formAction: ["'self'"],
    scriptSrc: [...script],
    // Framer Motion и Recharts задават inline стилове.
    styleSrc: ["'self'", "'unsafe-inline'"],
    imgSrc: [...img],
    fontSrc: ["'self'", 'data:'],
    connectSrc: [...connect],
    frameSrc: [...frame],
    manifestSrc: ["'self'"],
    workerSrc: ["'self'", 'blob:'],
    upgradeInsecureRequests: isProduction ? [] : null,
  };
}
