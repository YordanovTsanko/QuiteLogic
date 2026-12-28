import { mkdirSync } from 'node:fs';
import type { Page } from '@playwright/test';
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
    test.slow(); // всички страници в един тест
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

for (const width of [390, 820, 1440]) {
  test(`еднакво разстояние между секциите на всички страници при ${width}px`, async ({ page }) => {
    test.slow(); // 13 страници в един тест
    let firstTopGap: number | undefined;
    await mockApi(page);
    await page.setViewportSize({ width, height: 900 });
    for (const path of [...PAGES, '/cookie-policy', '/terms']) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      // Първият видим елемент (етикет или breadcrumbs) е на еднакво разстояние под менюто навсякъде.
      const topGap = await page.evaluate(() => {
        const first = document.querySelector('main .eyebrow, main nav[aria-label]')!;
        return (
          first.getBoundingClientRect().top - document.querySelector('header')!.getBoundingClientRect().bottom
        );
      });
      firstTopGap ??= topGap;
      expect(Math.abs(topGap - firstTopGap), `${path}: отстъп под менюто ${topGap}px`).toBeLessThan(3);
      const { expected, gaps } = await page.evaluate(() => {
        // Съдържанието на всяка секция е в .container-page; последният „съсед“ е горният ръб на футъра.
        const boxes = [...document.querySelectorAll('main .container-page')].map((el) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          return {
            top: r.top + parseFloat(cs.paddingTop),
            bottom: r.bottom - parseFloat(cs.paddingBottom),
          };
        });
        const footerTop = document.querySelector('footer')!.getBoundingClientRect().top;
        const probe = document.createElement('div');
        probe.style.height = 'var(--section-gap)';
        document.body.append(probe);
        const expected = probe.getBoundingClientRect().height;
        probe.remove();
        return {
          expected,
          gaps: boxes.map((b, i) => (boxes[i + 1]?.top ?? footerTop) - b.bottom),
        };
      });
      expect(gaps.length, path).toBeGreaterThan(1);
      for (const [i, gap] of gaps.entries())
        expect(Math.abs(gap - expected), `${path}, след секция ${i + 1}: ${gap}px`).toBeLessThan(1.5);
    }
  });
}

/** Бутони, чийто текст не се побира: излиза извън рамката на бутона или извън екрана. */
const clippedButtons = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('button, a.rounded-full')].flatMap((el) => {
      const box = el.getBoundingClientRect();
      const text = el.textContent?.trim();
      if (!text || !box.width || el.closest('.sr-only') || getComputedStyle(el).visibility === 'hidden')
        return [];
      const range = document.createRange();
      range.selectNodeContents(el);
      const inner = range.getBoundingClientRect();
      const out = inner.left < box.left - 0.5 || inner.right > box.right + 0.5;
      // Лентите, които нарочно се плъзгат настрани (категориите в „Проекти“), не се броят за излизане от екрана.
      let scroller = el.parentElement;
      while (scroller && !/auto|scroll/.test(getComputedStyle(scroller).overflowX))
        scroller = scroller.parentElement;
      const offscreen =
        !scroller && (box.left < -0.5 || box.right > document.documentElement.clientWidth + 0.5);
      return out || offscreen
        ? [`${text.slice(0, 40)} (${Math.round(inner.width)} в ${Math.round(box.width)}px)`]
        : [];
    }),
  );

for (const width of [320, 360, 390, 430, 640, 768, 1024, 1440]) {
  test(`текстът се побира във всеки бутон при ${width}px`, async ({ page }) => {
    test.setTimeout(120_000);
    await mockApi(page);
    await page.setViewportSize({ width, height: 900 });
    // Банерът и прозорецът за бисквитки
    await page.goto('/');
    const banner = page.getByTestId('cookie-banner');
    await expect(banner).toBeVisible();
    await page.waitForTimeout(1200);
    expect(await clippedButtons(page), 'банер за бисквитки').toEqual([]);
    await banner.getByRole('button', { name: 'Настройки' }).click();
    const dialog = page.getByRole('dialog', { name: 'Настройки на бисквитките' });
    await expect(dialog).toBeVisible();
    await page.waitForTimeout(500);
    expect(await clippedButtons(page), 'настройки на бисквитките').toEqual([]);
    await dialog.getByRole('button', { name: 'Откажи незадължителните' }).click();
    for (const path of [...PAGES, '/cookie-policy', '/terms']) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      expect(await clippedButtons(page), path).toEqual([]);
    }
  });
}
