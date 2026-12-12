import { mkdirSync } from 'node:fs';
import { expect, test } from './fixtures/test';
import { mockApi } from './fixtures/mock-api';

/** Всички изисквани ширини (вкл. ултраширок дисплей). */
const WIDTHS = [320, 360, 375, 390, 414, 430, 480, 768, 820, 1024, 1280, 1366, 1440, 1600, 1920, 2560];
const PAGES = [
  '/',
  '/services',
  '/services/izrabotka-na-uebsayt',
  '/projects',
  '/projects/primerna-crm-sistema',
  '/blog',
  '/blog/uebsayt-ili-ueb-prilozhenie',
  '/contact',
  '/about',
  '/process',
  '/privacy-policy',
];
const SHOTS = process.env.E2E_SCREENSHOTS === '1';

for (const width of WIDTHS) {
  test(`без хоризонтален overflow при ${width}px`, async ({ page }) => {
    await mockApi(page);
    await page.setViewportSize({ width, height: width < 768 ? 800 : 1000 });
    await page.addInitScript(() =>
      localStorage.setItem(
        'bs_cookie_consent',
        JSON.stringify({
          necessary: true,
          analytics: false,
          marketing: false,
          version: 1,
          updatedAt: new Date().toISOString(),
        }),
      ),
    );
    for (const path of PAGES) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      // body има overflow-x: clip като предпазна мярка — за теста я изключваме, за да хванем реален overflow.
      const overflow = await page.evaluate(() => {
        document.body.style.overflowX = 'visible';
        const diff = document.documentElement.scrollWidth - document.documentElement.clientWidth;
        const offenders = [...document.querySelectorAll<HTMLElement>('body *')]
          .filter(
            (el) =>
              el.getBoundingClientRect().right > document.documentElement.clientWidth + 1 &&
              el.offsetParent !== null,
          )
          .slice(0, 3)
          .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)}`);
        document.body.style.overflowX = '';
        return diff > 0 ? `${diff}px: ${offenders.join(' | ')}` : 0;
      });
      expect(overflow, `${path} при ${width}px`).toBe(0);
    }
  });
}

test('мобилно меню: отваряне, подменю, навигация', async ({ page }) => {
  await mockApi(page);
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Отвори менюто' });
  await toggle.click();
  const mobile = page.getByRole('navigation', { name: 'Мобилна навигация' });
  await expect(mobile).toBeVisible();
  await mobile.getByRole('button', { name: 'Услуги' }).click();
  await mobile.getByRole('link', { name: 'Онлайн магазини' }).click();
  await expect(page).toHaveURL(/izrabotka-na-onlayn-magazin/);
  await expect(mobile).toBeHidden();
});

test('бутоните на мобилен са достатъчно големи за натискане', async ({ page }) => {
  await mockApi(page);
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/contact');
  const small = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('main button, main a.inline-flex, header button')]
      .filter((el) => el.offsetParent !== null)
      .map((el) => ({ t: el.innerText.trim().slice(0, 30), h: el.getBoundingClientRect().height }))
      .filter((x) => x.h > 0 && x.h < 36),
  );
  expect(small).toEqual([]);
});

test('визуални screenshot-и на ключови ширини', async ({ page }) => {
  test.skip(!SHOTS, 'Включва се с E2E_SCREENSHOTS=1');
  test.setTimeout(240_000);
  mkdirSync('e2e/screenshots', { recursive: true });
  await mockApi(page);
  await page.addInitScript(() =>
    localStorage.setItem(
      'bs_cookie_consent',
      JSON.stringify({
        necessary: true,
        analytics: false,
        marketing: false,
        version: 1,
        updatedAt: new Date().toISOString(),
      }),
    ),
  );
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/', '/contact', '/projects']) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      // Скролираме, за да се задействат scroll reveal анимациите преди screenshot-а.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 500) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 60));
        }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(800);
      await page.screenshot({
        path: `e2e/screenshots/${path === '/' ? 'home' : path.slice(1)}-${width}.png`,
        fullPage: true,
      });
    }
  }
});
