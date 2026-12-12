import type { NextFunction, Request, Response } from 'express';

const MAX_DEPTH = 10;

/**
 * Премахва ключове, започващи с „$“ или съдържащи „.“, както и __proto__/constructor/prototype.
 * Предпазва от NoSQL operator injection и prototype pollution.
 */
export function stripDangerousKeys<T>(value: T, depth = 0): T {
  if (depth > MAX_DEPTH || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((v) => stripDangerousKeys(v, depth + 1)) as T;
  }
  const out: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(value as Record<string, unknown>)) {
    if (
      key.startsWith('$') ||
      key.includes('.') ||
      key === '__proto__' ||
      key === 'constructor' ||
      key === 'prototype'
    ) {
      continue;
    }
    out[key] = stripDangerousKeys(v, depth + 1);
  }
  return out as T;
}

export function sanitizeRequest(req: Request, _res: Response, next: NextFunction): void {
  if (req.body && typeof req.body === 'object') req.body = stripDangerousKeys(req.body);
  // В Express 5 req.query е getter — подменяме го с почистено копие.
  const cleanQuery = stripDangerousKeys({ ...(req.query as Record<string, unknown>) });
  Object.defineProperty(req, 'query', {
    value: cleanQuery,
    writable: true,
    configurable: true,
    enumerable: true,
  });
  next();
}
