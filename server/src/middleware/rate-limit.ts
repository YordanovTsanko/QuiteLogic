import { rateLimit, type Options } from 'express-rate-limit';
import { getEnv } from '../config/env.js';
import { SSR_INTERNAL_TOKEN, SSR_TOKEN_HEADER } from '../services/ssr-token.js';

/**
 * Rate limiting с in-memory store (без Redis, според изискването за единствена база MongoDB).
 * При няколко инстанции зад load balancer лимитът е за инстанция — вж. docs/SECURITY.md.
 */
const message = (text: string) => ({ error: { code: 'RATE_LIMITED', message: text } });

function limiter(opts: Partial<Options>) {
  return rateLimit({
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: (req) =>
      // Вътрешните заявки от сървърното рендериране (само от същия процес, с таен токен).
      req.get(SSR_TOKEN_HEADER) === SSR_INTERNAL_TOKEN ||
      (getEnv().NODE_ENV === 'test' && process.env.ENABLE_RATE_LIMIT_IN_TESTS !== '1'),
    ...opts,
  });
}

export function createLimiters() {
  const env = getEnv();
  return {
    global: limiter({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      limit: env.RATE_LIMIT_MAX_REQUESTS,
      message: message('Твърде много заявки. Моля, опитайте по-късно.'),
    }),
    quote: limiter({
      windowMs: 60 * 60 * 1000,
      limit: env.QUOTE_RATE_LIMIT_MAX,
      message: message(
        'Изпратихте твърде много запитвания. Моля, опитайте отново след час или ни пишете по имейл.',
      ),
    }),
    login: limiter({
      windowMs: 15 * 60 * 1000,
      limit: env.LOGIN_RATE_LIMIT_MAX,
      skipSuccessfulRequests: true,
      message: message('Твърде много неуспешни опити за вход. Опитайте отново след 15 минути.'),
    }),
    analytics: limiter({
      windowMs: 60 * 1000,
      limit: 60,
      message: message('Твърде много аналитични събития.'),
    }),
    admin: limiter({
      windowMs: 60 * 1000,
      limit: 300,
      message: message('Твърде много заявки към административния панел.'),
    }),
  };
}

export type Limiters = ReturnType<typeof createLimiters>;
