import { useEffect, useRef } from 'react';
import type { PublicSettings } from '@/types/api';

type Provider = PublicSettings['captcha']['provider'];

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
      remove: (id: string) => void;
    };
    hcaptcha?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
    };
    grecaptcha?: {
      ready: (cb: () => void) => void;
      render: (el: HTMLElement, opts: Record<string, unknown>) => number;
      reset: (id?: number) => void;
    };
  }
}

const SRC: Record<Provider, string> = {
  turnstile: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit',
  hcaptcha: 'https://js.hcaptcha.com/1/api.js?render=explicit&hl=bg',
  recaptcha: 'https://www.google.com/recaptcha/api.js?render=explicit&hl=bg',
};

function loadOnce(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[data-captcha="${src}"]`)) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.defer = true;
    s.dataset.captcha = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('CAPTCHA скриптът не се зареди'));
    document.head.appendChild(s);
  });
}

/** CAPTCHA интеграция (по избор). Зарежда се само когато е включена в конфигурацията. */
export function Captcha({
  provider,
  siteKey,
  onToken,
  resetKey,
}: {
  provider: Provider;
  siteKey: string;
  onToken: (t: string | undefined) => void;
  resetKey: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const widget = useRef<string | number | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    loadOnce(SRC[provider])
      .then(async () => {
        // Изчакваме глобалния обект на доставчика.
        for (let i = 0; i < 50 && !cancelled; i++) {
          if (
            (provider === 'turnstile' && window.turnstile) ||
            (provider === 'hcaptcha' && window.hcaptcha) ||
            (provider === 'recaptcha' && window.grecaptcha?.render)
          )
            break;
          await new Promise((r) => setTimeout(r, 100));
        }
        if (cancelled || !ref.current || widget.current !== undefined) return;
        const opts = {
          sitekey: siteKey,
          theme: 'dark',
          callback: (t: string) => onToken(t),
          'expired-callback': () => onToken(undefined),
          'error-callback': () => onToken(undefined),
          language: 'bg',
        };
        if (provider === 'turnstile') widget.current = window.turnstile?.render(ref.current, opts);
        if (provider === 'hcaptcha') widget.current = window.hcaptcha?.render(ref.current, opts);
        if (provider === 'recaptcha') widget.current = window.grecaptcha?.render(ref.current, opts);
      })
      .catch(() => onToken(undefined));
    return () => {
      cancelled = true;
    };
  }, [provider, siteKey, onToken]);

  useEffect(() => {
    if (resetKey === 0 || widget.current === undefined) return;
    if (provider === 'turnstile') window.turnstile?.reset(widget.current as string);
    if (provider === 'hcaptcha') window.hcaptcha?.reset(widget.current as string);
    if (provider === 'recaptcha') window.grecaptcha?.reset(widget.current as number);
    onToken(undefined);
  }, [resetKey, provider, onToken]);

  return <div ref={ref} className="min-h-[65px]" />;
}
