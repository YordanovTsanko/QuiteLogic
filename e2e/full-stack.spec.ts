import { expect, test } from '@playwright/test';

/**
 * Пълен E2E сценарий срещу реален сървър и MongoDB (E2E_FULL=1).
 * Изисква server/.env с MONGODB_URI (тестова база!) и ADMIN_INITIAL_EMAIL/ADMIN_INITIAL_PASSWORD
 * или вече създаден администратор с E2E_ADMIN_EMAIL/E2E_ADMIN_PASSWORD.
 */
const email = process.env.E2E_ADMIN_EMAIL ?? process.env.ADMIN_INITIAL_EMAIL ?? '';
const password = process.env.E2E_ADMIN_PASSWORD ?? process.env.ADMIN_INITIAL_PASSWORD ?? '';

test.describe.configure({ mode: 'serial' });

test('посетител изпраща запитване → администраторът го вижда, сменя статус и излиза', async ({ page }) => {
  test.skip(!email || !password, 'Задайте E2E_ADMIN_EMAIL и E2E_ADMIN_PASSWORD');
  const marker = `E2E ${Date.now()}`;

  const hydrated = () => page.locator('html[data-hydrated]').waitFor({ state: 'attached' });

  await page.goto('/');
  await hydrated();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.getByTestId('cookie-banner').getByRole('button', { name: 'Настройки' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Откажи незадължителните' }).click();

  await page.goto('/contact');
  await hydrated();
  await page.getByRole('textbox', { name: 'Име', exact: true }).fill(marker);
  await page.getByRole('textbox', { name: 'Имейл', exact: true }).fill('e2e@example.bg');
  await page.getByRole('combobox', { name: /Вид проект/ }).click();
  await page.getByRole('option', { name: 'Уеб приложение' }).click();
  await page
    .getByRole('textbox', { name: 'Описание на проекта' })
    .fill('Автоматизиран E2E тест на формата за запитване.');
  await page.getByLabel(/Съгласен\/на съм/).check();
  await page.waitForTimeout(3100);
  await page.getByRole('button', { name: 'Изпрати запитване' }).click();
  await expect(page).toHaveURL(/\/request-success$/);

  await page.goto('/admin/login');
  await page.getByRole('textbox', { name: 'Имейл' }).fill(email);
  await page.getByLabel('Парола').fill(password);
  await page.getByRole('button', { name: 'Вход' }).click();
  await expect(page.getByRole('heading', { name: 'Табло' })).toBeVisible();

  await page.goto('/admin/quotes');
  await page
    .getByRole('link', { name: new RegExp(marker) })
    .first()
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(marker);
  await page.getByRole('combobox', { name: 'Статус на запитването' }).click();
  await page.getByRole('option', { name: 'В процес на комуникация' }).click();
  await expect(page.getByRole('combobox', { name: 'Статус на запитването' })).toContainText(
    'В процес на комуникация',
  );

  await page.getByRole('complementary').getByRole('button', { name: 'Изход' }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test('сървърът връща правилни HTTP статуси и SEO метаданни', async ({ request }) => {
  const home = await request.get('/');
  expect(home.status()).toBe(200);
  expect(await home.text()).toContain('og:title');
  expect((await request.get('/nyama-takava')).status()).toBe(404);
  expect((await request.get('/sitemap.xml')).status()).toBe(200);
  expect((await request.get('/api/v1/admin/quotes')).status()).toBe(401);
});
