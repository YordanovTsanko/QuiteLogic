import { describe, expect, it } from 'vitest';
import { classifyPath } from '@/services/analytics';
import { cn } from './cn';
import { formatNumber, slugify } from './format';
import { quoteFormSchema } from './validation';

describe('помощни функции', () => {
  it('slugify съвпада със сървърната транслитерация', () => {
    expect(slugify('Изработка на онлайн магазин')).toBe('izrabotka-na-onlayn-magazin');
    expect(slugify('Мобилни приложения')).toBe('mobilni-prilozhenia');
    expect(slugify('История')).toBe('istoria');
  });
  it('cn съчетава класове', () => {
    expect(cn('a', false, ['b', { c: true, d: false }], undefined)).toBe('a b c');
  });
  it('форматира числа по български', () => {
    expect(formatNumber(12500).replace(/\s/g, ' ')).toBe('12 500');
    expect(formatNumber(null)).toBe('—');
  });
  it('класифицира пътищата за аналитиката', () => {
    expect(classifyPath('/')).toEqual({ pageType: 'home' });
    expect(classifyPath('/services/izrabotka-na-uebsayt')).toEqual({
      pageType: 'service',
      refSlug: 'izrabotka-na-uebsayt',
    });
    expect(classifyPath('/projects/x')).toEqual({ pageType: 'project', refSlug: 'x' });
    expect(classifyPath('/privacy-policy')).toEqual({ pageType: 'legal' });
  });
});

describe('схема на формата', () => {
  const ok = {
    name: 'Иван',
    email: 'ivan@example.bg',
    phone: '',
    company: '',
    projectType: 'website',
    budget: '',
    timeline: '',
    message: 'Описание с достатъчна дължина за проекта.',
    consent: true,
    website: '',
  };
  it('приема валидни данни', () => {
    expect(quoteFormSchema.safeParse(ok).success).toBe(true);
  });
  it('отхвърля непознати стойности за dropdown-ите', () => {
    expect(quoteFormSchema.safeParse({ ...ok, projectType: 'x' }).success).toBe(false);
    expect(quoteFormSchema.safeParse({ ...ok, budget: 'x' }).success).toBe(false);
    expect(quoteFormSchema.safeParse({ ...ok, projectType: '' }).success).toBe(false);
  });
});
