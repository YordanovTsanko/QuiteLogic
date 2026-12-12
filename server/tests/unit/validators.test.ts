import { describe, expect, it } from 'vitest';
import { pageViewSchema } from '../../src/validators/analytics.validator.js';
import { changePasswordSchema, strongPassword } from '../../src/validators/auth.validator.js';
import { localImagePath } from '../../src/validators/common.js';
import { serviceInput, settingsInput } from '../../src/validators/content.validator.js';
import { createQuoteSchema } from '../../src/validators/quote.validator.js';

const validQuote = {
  name: 'Мария Иванова',
  email: 'maria@example.bg',
  projectType: 'booking',
  message: 'Искаме система за онлайн резервации с напомняния.',
  consent: true,
};

describe('запитване', () => {
  it('приема валидни данни и премахва непознати полета', () => {
    const r = createQuoteSchema.parse({
      ...validQuote,
      phone: '+359 888 123 456',
      budget: '',
      role: 'admin',
    });
    expect(r).not.toHaveProperty('role');
    expect(r.phone).toBe('+359 888 123 456');
  });
  it('изисква съгласие', () => {
    const r = createQuoteSchema.safeParse({ ...validQuote, consent: false });
    expect(r.success).toBe(false);
  });
  it('отхвърля HTML инжекции, невалиден имейл и кратко описание', () => {
    expect(createQuoteSchema.safeParse({ ...validQuote, name: '<script>alert(1)</script>' }).success).toBe(
      false,
    );
    expect(createQuoteSchema.safeParse({ ...validQuote, email: 'не-е-имейл' }).success).toBe(false);
    const short = createQuoteSchema.safeParse({ ...validQuote, message: 'кратко' });
    expect(short.success).toBe(false);
    expect(short.error?.issues[0]?.message).toBe('Описанието трябва да е поне 20 символа.');
  });
  it('отхвърля непознат вид проект и NoSQL обекти', () => {
    expect(createQuoteSchema.safeParse({ ...validQuote, projectType: 'hack' }).success).toBe(false);
    expect(createQuoteSchema.safeParse({ ...validQuote, email: { $gt: '' } }).success).toBe(false);
  });
  it('съобщенията са на български', () => {
    const r = createQuoteSchema.safeParse({});
    expect(r.success).toBe(false);
    for (const issue of r.error?.issues ?? []) expect(issue.message).toMatch(/[А-Яа-я]/);
  });
});

describe('пароли', () => {
  it('изисква силна парола', () => {
    expect(strongPassword.safeParse('kratka').success).toBe(false);
    expect(strongPassword.safeParse('samomalkibukvi123').success).toBe(false);
    expect(strongPassword.safeParse('Silna-Parola-2026').success).toBe(true);
    expect(strongPassword.safeParse('СилнаПарола2026').success).toBe(true);
  });
  it('новата парола трябва да е различна', () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: 'Silna-Parola-2026',
        newPassword: 'Silna-Parola-2026',
      }).success,
    ).toBe(false);
  });
});

describe('съдържание', () => {
  it('допуска само локални пътища към изображения', () => {
    expect(localImagePath.safeParse('/images/projects/moy-proekt.webp').success).toBe(true);
    expect(localImagePath.safeParse('https://cdn.example.com/x.jpg').success).toBe(false);
    expect(localImagePath.safeParse('/images/../../etc/passwd.png').success).toBe(false);
    expect(localImagePath.safeParse('javascript:alert(1)').success).toBe(false);
  });
  it('валидира slug', () => {
    const base = { title: 'Услуга', shortDescription: 'Кратко описание на услугата' };
    expect(serviceInput.safeParse({ ...base, slug: 'dobra-usluga' }).success).toBe(true);
    expect(serviceInput.safeParse({ ...base, slug: 'Лош Slug' }).success).toBe(false);
  });
  it('валидира форматите на идентификаторите за интеграции', () => {
    expect(settingsInput.safeParse({ integrations: { googleAnalyticsId: 'G-ABCDE12' } }).success).toBe(true);
    expect(settingsInput.safeParse({ integrations: { googleAnalyticsId: 'UA-123' } }).success).toBe(false);
    expect(settingsInput.safeParse({ company: { eik: '123456789', vatNumber: 'BG123456789' } }).success).toBe(
      true,
    );
    expect(settingsInput.safeParse({ company: { eik: '12' } }).success).toBe(false);
  });
});

describe('аналитика', () => {
  it('не проследява административни и API пътища', () => {
    expect(pageViewSchema.safeParse({ path: '/admin/quotes' }).success).toBe(false);
    expect(pageViewSchema.safeParse({ path: '/api/v1/x' }).success).toBe(false);
    expect(
      pageViewSchema.safeParse({
        path: '/services/izrabotka-na-uebsayt',
        pageType: 'service',
        refSlug: 'izrabotka-na-uebsayt',
      }).success,
    ).toBe(true);
  });
  it('отхвърля невалиден visitorId', () => {
    expect(pageViewSchema.safeParse({ path: '/', visitorId: '<x>' }).success).toBe(false);
  });
});
