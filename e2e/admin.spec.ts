import { expect, test } from '@playwright/test';
import { ADMIN, mockApi } from './fixtures/mock-api';

test('защитените страници пренасочват към вход', async ({ page }) => {
  await mockApi(page);
  await page.goto('/admin/quotes');
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole('heading', { name: 'Вход в администрацията' })).toBeVisible();
});

test('невалиден вход показва грешка', async ({ page }) => {
  await mockApi(page);
  await page.goto('/admin/login');
  await page.getByLabel('Имейл').fill(ADMIN.email);
  await page.getByLabel('Парола').fill('грешна-парола');
  await page.getByRole('button', { name: 'Вход' }).click();
  await expect(page.getByRole('alert')).toContainText('Невалиден имейл или парола');
});

test('вход → табло → запитване → смяна на статус → бележка → изход', async ({ page }) => {
  const state = await mockApi(page);
  await page.goto('/admin/login');
  await page.getByLabel('Имейл').fill(ADMIN.email);
  await page.getByLabel('Парола').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Вход' }).click();

  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole('heading', { name: 'Табло' })).toBeVisible();
  // Без трафик → празно състояние, а не фалшиви данни.
  await expect(
    page.getByText('Все още няма данни за този период').or(page.getByText('Посещения и визити')),
  ).toBeVisible();

  await page
    .getByRole('navigation', { name: 'Администрация' })
    .getByRole('link', { name: /Запитвания/ })
    .click();
  await expect(page.getByRole('heading', { name: 'Запитвания' })).toBeVisible();
  await page
    .getByRole('link', { name: /Иван Петров/ })
    .first()
    .click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Иван Петров');
  await expect(page.getByText('Нуждаем се от онлайн магазин')).toBeVisible();

  // Статусът се сменя само от менюто; горе остава единствено „Изтрий“.
  await expect(page.getByRole('button', { name: /Маркирай|Архивирай/ })).toHaveCount(0);
  await expect(page.getByRole('main').getByRole('button', { name: 'Изтрий', exact: true })).toBeVisible();
  const status = page.getByRole('combobox', { name: 'Статус на запитването' });
  await status.click();
  await page.getByRole('option', { name: 'Изпратена оферта' }).click();
  await expect(status).toContainText('Изпратена оферта');
  expect(state.quotes[0]?.status).toBe('offer_sent');

  await page.getByLabel('Нова бележка').fill('Обадих се — очаква оферта до петък.');
  await page.getByRole('button', { name: 'Добави бележка' }).click();
  await expect(page.getByText('Обадих се — очаква оферта до петък.')).toBeVisible();

  await page.getByRole('complementary').getByRole('button', { name: 'Изход' }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  expect(state.loggedIn).toBe(false);
});

test('админ панелът е маркиран noindex', async ({ page }) => {
  await mockApi(page);
  await page.goto('/admin/login');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

for (const resource of ['faq', 'services'])
  test(`${resource}: „Подредба“ и „Публикуван“ са на един ред и с еднаква височина`, async ({ page }) => {
    await mockApi(page, { loggedIn: true });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/admin/${resource}/new`);
    const order = (await page.getByLabel('Подредба').boundingBox())!;
    const box = (await page
      .getByRole('switch', { name: /^Публикуван/ })
      .locator('xpath=../..')
      .boundingBox())!;
    expect(box.y).toBeCloseTo(order.y, 0);
    expect(box.height).toBeCloseTo(order.height, 0);
  });
