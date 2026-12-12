import { randomBytes } from 'node:crypto';

/**
 * Случаен токен за вътрешните API заявки от сървърното рендериране (SSR → собственото API).
 * Генерира се при всяко стартиране и никога не напуска процеса.
 */
export const SSR_INTERNAL_TOKEN = randomBytes(24).toString('base64url');
export const SSR_TOKEN_HEADER = 'x-ssr-internal';
