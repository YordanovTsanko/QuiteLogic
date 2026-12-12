import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { getEnv } from '../config/env.js';
import { logger } from '../config/logger.js';
import { AppError } from '../utils/errors.js';

export function apiNotFound(req: Request, _res: Response, next: NextFunction) {
  next(AppError.notFound(`Endpoint ${req.method} ${req.baseUrl}${req.path} не съществува.`));
}

interface HttpLikeError {
  status?: number;
  statusCode?: number;
  type?: string;
  expose?: boolean;
}

/** Централизирана обработка на грешки. В production не се връщат stack traces и вътрешни детайли. */
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  const isProd = getEnv().NODE_ENV === 'production';
  let status = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Възникна неочаквана грешка. Моля, опитайте отново.';
  let details: unknown;

  if (err instanceof AppError) {
    ({ status, code, message } = err);
    details = err.details;
  } else if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    code = 'VALIDATION_ERROR';
    message = 'Невалидни данни.';
    details = { fields: Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message])) };
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    code = 'INVALID_ID';
    message = 'Невалиден идентификатор.';
  } else if (typeof err === 'object' && err !== null && (err as { code?: number }).code === 11000) {
    status = 409;
    code = 'DUPLICATE';
    message = 'Запис с такава стойност (напр. slug или имейл) вече съществува.';
  } else if (typeof err === 'object' && err !== null) {
    const e = err as HttpLikeError;
    const s = e.status ?? e.statusCode;
    if (e.type === 'entity.too.large') {
      status = 413;
      code = 'PAYLOAD_TOO_LARGE';
      message = 'Заявката е твърде голяма.';
    } else if (e.type === 'entity.parse.failed') {
      status = 400;
      code = 'INVALID_JSON';
      message = 'Невалиден JSON.';
    } else if (typeof s === 'number' && s >= 400 && s < 500) {
      status = s;
      code = 'BAD_REQUEST';
      message = 'Невалидна заявка.';
    } else if (
      err instanceof mongoose.Error &&
      /buffering|not connected|ECONNREFUSED|server selection/i.test(err.message)
    ) {
      status = 503;
      code = 'DATABASE_UNAVAILABLE';
      message = 'Базата данни временно не е достъпна.';
    }
  }

  if (status >= 500) {
    logger.error({ err, path: req.path, method: req.method, reqId: req.id }, 'Необработена грешка');
  }

  res.status(status).json({
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
      ...(!isProd && status >= 500 && err instanceof Error ? { debug: err.message } : {}),
    },
  });
}
