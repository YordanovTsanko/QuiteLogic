import { beforeEach, describe, expect, it } from 'vitest';
import { saveConsent } from './consent';

describe('изтриване на бисквитки при отказ от категория', () => {
  beforeEach(() => {
    for (const n of ['_ga', '_ga_ABC', '_gcl_au', '_fbp', '__gads', 'other'])
      document.cookie = `${n}=1; path=/`;
  });

  it('само маркетинг: трие рекламните, пази аналитичните', () => {
    saveConsent({ analytics: true, marketing: false }, 1);
    expect(document.cookie).toContain('_ga=1');
    expect(document.cookie).not.toMatch(/_gcl_au|_fbp|__gads/);
    expect(document.cookie).toContain('other=1');
  });

  it('само аналитика: трие аналитичните, пази рекламните', () => {
    saveConsent({ analytics: false, marketing: true }, 1);
    expect(document.cookie).not.toMatch(/_ga=|_ga_ABC/);
    expect(document.cookie).toMatch(/_gcl_au=1/);
    expect(document.cookie).toContain('_fbp=1');
  });
});
