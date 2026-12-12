export class AppError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code: string = 'ERROR',
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }

  static badRequest(message = 'Невалидна заявка.', details?: unknown) {
    return new AppError(400, message, 'BAD_REQUEST', details);
  }
  static unauthorized(message = 'Необходим е вход.') {
    return new AppError(401, message, 'UNAUTHORIZED');
  }
  static forbidden(message = 'Нямате достъп до този ресурс.') {
    return new AppError(403, message, 'FORBIDDEN');
  }
  static notFound(message = 'Ресурсът не е намерен.') {
    return new AppError(404, message, 'NOT_FOUND');
  }
  static conflict(message = 'Конфликт с вече съществуващи данни.') {
    return new AppError(409, message, 'CONFLICT');
  }
  static unavailable(message = 'Услугата временно не е достъпна.') {
    return new AppError(503, message, 'SERVICE_UNAVAILABLE');
  }
}
