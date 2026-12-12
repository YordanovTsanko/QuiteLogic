import { describe, expect, it } from 'vitest';
import { stripDangerousKeys } from '../../src/middleware/sanitize.js';
import { csvEscape, escapeHtml, plainText, safeJsonForScript } from '../../src/utils/html.js';
import { anonymizeIp } from '../../src/utils/privacy.js';
import { classifySource, detectDevice, referrerHost } from '../../src/utils/request-info.js';
import { slugify, transliterate } from '../../src/utils/slugify.js';

describe('slugify (обтекаема система)', () => {
  it('транслитерира български текст', () => {
    expect(transliterate('Щастие и жълъд')).toBe('shtastie i zhalad');
    expect(slugify('Изработка на уебсайт')).toBe('izrabotka-na-uebsayt');
    expect(slugify('Система за резервации')).toBe('sistema-za-rezervatsii');
  });
  it('„-ия“ в края на дума → „-ia“', () => {
    expect(slugify('Мария')).toBe('maria');
    expect(slugify('Ямбол и История')).toBe('yambol-i-istoria');
  });
  it('премахва специални символи и ограничава дължината', () => {
    expect(slugify('  Здравей, свят!!!  ')).toBe('zdravey-svyat');
    expect(slugify('а'.repeat(200)).length).toBeLessThanOrEqual(90);
  });
});

describe('поверителност', () => {
  it('анонимизира IPv4 и IPv6', () => {
    expect(anonymizeIp('203.0.113.77')).toBe('203.0.113.0');
    expect(anonymizeIp('::ffff:198.51.100.9')).toBe('198.51.100.0');
    expect(anonymizeIp('2001:db8:85a3:8d3:1319:8a2e:370:7348')).toBe('2001:db8:85a3::');
    expect(anonymizeIp(undefined)).toBeUndefined();
  });
});

describe('request info', () => {
  it('разпознава устройства и ботове', () => {
    expect(detectDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148')).toBe(
      'mobile',
    );
    expect(detectDevice('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)')).toBe('tablet');
    expect(detectDevice('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0')).toBe('desktop');
    expect(detectDevice('Googlebot/2.1 (+http://www.google.com/bot.html)')).toBe('bot');
    expect(detectDevice(undefined)).toBe('unknown');
  });
  it('класифицира източника на трафика', () => {
    const own = ['studio.bg'];
    expect(classifySource({ ownHosts: own })).toBe('direct');
    expect(classifySource({ referrerHost: 'google.bg', ownHosts: own })).toBe('search');
    expect(classifySource({ referrerHost: 'm.facebook.com', ownHosts: own })).toBe('social');
    expect(classifySource({ referrerHost: 'blog.example.com', ownHosts: own })).toBe('referral');
    expect(classifySource({ referrerHost: 'studio.bg', ownHosts: own })).toBe('internal');
    expect(classifySource({ referrerHost: 'google.bg', ownHosts: own, utmSource: 'newsletter' })).toBe(
      'campaign',
    );
    expect(referrerHost('https://www.Google.bg/search?q=x')).toBe('google.bg');
    expect(referrerHost('не е url')).toBeUndefined();
  });
});

describe('HTML/CSV escape', () => {
  it('escape-ва HTML', () => {
    expect(escapeHtml('<script>"x" & \'y\'</script>')).toBe(
      '&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;',
    );
  });
  it('JSON за <script> не може да затвори тага', () => {
    const out = safeJsonForScript({ a: '</script><script>alert(1)</script>' });
    expect(out).not.toContain('</script>');
    expect(JSON.parse(out)).toEqual({ a: '</script><script>alert(1)</script>' });
  });
  it('CSV защита от формули и кавички', () => {
    expect(csvEscape('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(csvEscape('a,"b"')).toBe('"a,""b"""');
    expect(csvEscape(null)).toBe('');
  });
  it('plainText премахва markdown', () => {
    expect(plainText('## Заглавие\n\n**Текст** с [връзка](/x).')).toBe('Заглавие Текст с връзка.');
  });
});

describe('sanitize', () => {
  it('премахва $ оператори, ключове с точка и prototype pollution', () => {
    const input = JSON.parse(
      '{"email":{"$gt":""},"a.b":1,"__proto__":{"x":1},"ok":[{"$where":"1"},"v"],"nested":{"fine":true}}',
    );
    const out = stripDangerousKeys(input) as Record<string, unknown>;
    expect(out).toEqual({ email: {}, ok: [{}, 'v'], nested: { fine: true } });
    expect(({} as Record<string, unknown>).x).toBeUndefined();
  });
});
