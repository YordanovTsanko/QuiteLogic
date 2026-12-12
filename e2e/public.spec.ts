import { expect, test } from './fixtures/test';
import { mockApi } from './fixtures/mock-api';

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test('началната страница се зарежда с всички основни секции', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('дигитални решения');
  await expect(page.locator('html')).toHaveAttribute('lang', 'bg');
  for (const id of [
    'services-title',
    'projects-title',
    'why-title',
    'process-title',
    'tech-title',
    'faq-title',
    'cta-title',
  ]) {
    await expect(page.locator(`#${id}`)).toBeVisible();
  }
  await expect(page.getByRole('link', { name: 'Изработка на уебсайт' }).first()).toBeVisible();
  // Placeholder проектите са честно обозначени.
  await expect(page.getByText('Примерен проект').first()).toBeVisible();
});

test('навигация между страниците и правилни заглавия', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Основна навигация' });
  await nav.getByRole('link', { name: 'Проекти' }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Проекти');
  await nav.getByRole('link', { name: 'Блог' }).click();
  await expect(page).toHaveURL(/\/blog$/);
  await page.getByRole('link', { name: /Колко струва изработката/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Колко струва');
  await nav.getByRole('link', { name: 'Контакти' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Да обсъдим');
});

test('dropdown менюто в навигацията: клик, клавиатура, Escape и клик извън', async ({ page }) => {
  await page.goto('/');
  const trigger = page
    .getByRole('navigation', { name: 'Основна навигация' })
    .getByRole('button', { name: 'Услуги' });
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('link', { name: /Онлайн магазини/ }).first()).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();

  await trigger.press('ArrowDown');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('a[data-nav-item]').first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('a[data-nav-item]').nth(1)).toBeFocused();

  await page.mouse.click(10, 600);
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');

  await trigger.click();
  await page
    .getByRole('link', { name: /Системи за резервации/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/services\/sistemi-za-rezervatsii$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Системи за резервации');
});

test('custom dropdown във формата (без native select) работи с клавиатура', async ({ page }) => {
  await page.goto('/contact');
  expect(await page.locator('select').count()).toBe(0);
  const combo = page.getByRole('combobox', { name: /Вид проект/ });
  await combo.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(combo).toContainText('Онлайн магазин');
  await expect(page.getByRole('listbox')).toHaveCount(0);
});

test('формата за запитване: валидация и успешно изпращане', async ({ page }) => {
  const state = await mockApi(page);
  await page.goto('/contact');
  await page.getByTestId('cookie-banner').getByRole('button', { name: 'Откажи незадължителните' }).click();

  await page.getByRole('button', { name: 'Изпрати запитване' }).click();
  await expect(page.getByText('Моля, въведете име (поне 2 символа).')).toBeVisible();
  await expect(page.getByText('Изберете вид проект.')).toBeVisible();
  await expect(page.getByText('Необходимо е съгласие')).toBeVisible();

  await page.getByRole('textbox', { name: 'Име', exact: true }).fill('Мария Иванова');
  await page.getByRole('textbox', { name: 'Имейл', exact: true }).fill('maria@example.bg');
  await page.getByRole('combobox', { name: /Вид проект/ }).click();
  await page.getByRole('option', { name: 'Система за резервации' }).click();
  await page.getByRole('combobox', { name: /бюджет/ }).click();
  await page.getByRole('option', { name: '5 000 – 10 000 €' }).click();
  await page
    .getByRole('textbox', { name: 'Описание на проекта' })
    .fill('Искаме система за онлайн резервации с напомняния и административен панел.');
  await page.getByLabel(/Съгласен\/на съм/).check();
  // Защитата срещу ботове изисква поне 3 секунди за попълване.
  await page.waitForTimeout(3100);
  await page.getByRole('button', { name: 'Изпрати запитване' }).click();

  await expect(page).toHaveURL(/\/request-success$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Благодарим');
  expect(state.lastQuote).toMatchObject({
    name: 'Мария Иванова',
    email: 'maria@example.bg',
    projectType: 'booking',
    budget: '5000_10000',
    website: '',
  });
});

test('cookie consent: реален избор, запазване и промяна от footer', async ({ page }) => {
  await page.goto('/');
  const banner = page.getByTestId('cookie-banner');
  await expect(banner).toBeVisible();
  await expect(banner.getByRole('button', { name: 'Приеми всички' })).toBeVisible();
  await expect(banner.getByRole('button', { name: 'Откажи незадължителните' })).toBeVisible();
  await banner.getByRole('button', { name: 'Настройки' }).click();

  const dialog = page.getByRole('dialog', { name: 'Настройки на бисквитките' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('switch', { name: 'Необходими' })).toBeDisabled();
  await dialog.getByRole('switch', { name: 'Аналитични' }).click();
  await dialog.getByRole('button', { name: 'Запази избора' }).click();
  await expect(dialog).toBeHidden();

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('bs_cookie_consent') ?? 'null'));
  expect(stored).toMatchObject({ necessary: true, analytics: true, marketing: false });

  await page.reload();
  await expect(page.getByTestId('cookie-banner')).toHaveCount(0);
  await page.getByRole('button', { name: 'Настройки на бисквитките' }).click();
  await expect(page.getByRole('dialog', { name: 'Настройки на бисквитките' })).toBeVisible();
  await expect(page.getByRole('switch', { name: 'Аналитични' })).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Escape');
});

test('без съгласие не се зареждат външни tracking скриптове', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (!['localhost', '127.0.0.1'].includes(u.hostname) && !u.protocol.startsWith('data'))
      external.push(u.hostname);
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(external).toEqual([]);
});

test('custom 404 страница', async ({ page }) => {
  await page.goto('/nesashtestvuvashta-stranica');
  await expect(page.getByTestId('not-found')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Страницата не е намерена');
  await page.goto('/services/nyama-takava');
  await expect(page.getByTestId('not-found')).toBeVisible();
});

test('FAQ акордеон се отваря и затваря', async ({ page }) => {
  await page.goto('/');
  const q = page.getByRole('button', { name: 'Кой притежава кода?' });
  await q.scrollIntoViewIfNeeded();
  await expect(q).toHaveAttribute('aria-expanded', 'false');
  await q.click();
  await expect(q).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByText('правата върху изработения')).toBeVisible();
});

test('филтриране на проекти по категория', async ({ page }) => {
  await page.goto('/projects');
  await expect(page.getByRole('article')).toHaveCount(6);
  await page.getByRole('button', { name: 'Мобилни приложения' }).click();
  await expect(page).toHaveURL(/category=mobilni-prilozheniya/);
  await expect(page.getByRole('article')).toHaveCount(1);
});

test('SSR: страниците идват рендерирани от сървъра и hydration минава без грешки', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (m) => {
    if (/hydrat|did not match|server rendered/i.test(m.text())) problems.push(m.text());
  });
  page.on('pageerror', (e) => problems.push(e.message));
  for (const path of [
    '/',
    '/services',
    '/projects',
    '/about',
    '/process',
    '/blog',
    '/contact',
    '/privacy-policy',
    '/nyama',
  ]) {
    const res = await page.request.get(path, { headers: { Accept: 'text/html' } });
    const html = await res.text();
    expect(html, path).toContain('data-ssr="1"');
    expect(html, path).toMatch(/<h1[\s>]/);
    await page.goto(path);
    await page.waitForLoadState('networkidle');
  }
  expect(problems).toEqual([]);
});

test('сървърът връща правилни статуси и security headers за HTML', async ({ request }) => {
  const ok = await request.get('/contact', { headers: { Accept: 'text/html' } });
  expect(ok.status()).toBe(200);
  expect(ok.headers()['content-security-policy']).toContain("script-src 'self'");
  expect(await ok.text()).toContain('<title data-seo>Контакти');
  const nf = await request.get('/nyama-takava', { headers: { Accept: 'text/html' } });
  expect(nf.status()).toBe(404);
  expect(await nf.text()).toContain('noindex');
});
