import { createHash, createHmac } from 'node:crypto';

/**
 * Анонимизира IP адрес: за IPv4 нулира последния октет, за IPv6 запазва първите 48 бита.
 * Пълни IP адреси не се съхраняват никъде.
 */
export function anonymizeIp(ip: string | undefined | null): string | undefined {
  if (!ip) return undefined;
  const clean = ip.replace(/^::ffff:/, '');
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(clean)) {
    const parts = clean.split('.');
    parts[3] = '0';
    return parts.join('.');
  }
  if (clean.includes(':')) {
    const groups = clean.split(':').filter((g, i, arr) => g !== '' || i === 0 || i === arr.length - 1);
    return `${groups.slice(0, 3).join(':')}::`;
  }
  return undefined;
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function hmacSha256(secret: string, value: string): string {
  return createHmac('sha256', secret).update(value).digest('hex');
}
