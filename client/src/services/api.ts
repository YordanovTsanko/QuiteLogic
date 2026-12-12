import { env } from '@/config/site';
import type { ApiErrorBody } from '@/types/api';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

let csrfToken: string | undefined;

/** Само за сървърното рендериране: абсолютен адрес на API и служебни заглавия. */
const serverConfig: { base?: string; headers?: Record<string, string> } = {};
export function configureServerApi(base: string, headers: Record<string, string> = {}) {
  serverConfig.base = base.replace(/\/$/, '');
  serverConfig.headers = headers;
}

/** CSRF токенът се пази само в паметта (не в localStorage) и се изпраща като header. */
export function setCsrfToken(token: string | undefined) {
  csrfToken = token;
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface RequestOptions {
  method?: Method;
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  signal?: AbortSignal;
  keepalive?: boolean;
}

export function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = `${serverConfig.base ?? env.apiBase}/api/v1${path}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

let onUnauthorized: (() => void) | undefined;
export function setUnauthorizedHandler(fn: (() => void) | undefined) {
  onUnauthorized = fn;
}

export async function api<T = unknown>(path: string, opts: RequestOptions = {}): Promise<T> {
  const method = opts.method ?? 'GET';
  const headers: Record<string, string> = { Accept: 'application/json', ...serverConfig.headers };
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET' && csrfToken) headers['X-CSRF-Token'] = csrfToken;

  let res: Response;
  try {
    res = await fetch(buildUrl(path, opts.query), {
      method,
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      credentials: 'include',
      signal: opts.signal,
      keepalive: opts.keepalive,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    throw new ApiError(
      0,
      'Няма връзка със сървъра. Проверете интернет връзката и опитайте отново.',
      'NETWORK',
    );
  }

  if (res.status === 204) return undefined as T;
  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data: unknown = isJson ? await res.json().catch(() => undefined) : undefined;

  if (!res.ok) {
    const body = (data ?? {}) as ApiErrorBody;
    if (res.status === 401 && path.startsWith('/admin')) onUnauthorized?.();
    throw new ApiError(
      res.status,
      body.error?.message ??
        (res.status >= 500 ? 'Сървърна грешка. Опитайте отново след малко.' : 'Заявката не беше успешна.'),
      body.error?.code,
      body.error?.details?.fields,
    );
  }
  return data as T;
}

/** Изтегляне на файл (напр. CSV) с автентикация чрез cookie. */
export async function downloadFile(path: string, query: RequestOptions['query'], filename: string) {
  const res = await fetch(buildUrl(path, query), { credentials: 'include' });
  if (!res.ok) throw new ApiError(res.status, 'Файлът не можа да бъде изтеглен.');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
