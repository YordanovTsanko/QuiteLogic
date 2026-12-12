import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

/**
 * Публичните страници идват рендерирани от сървъра (SSR). Преди взаимодействие
 * изчакваме React да завърши hydration (`html[data-hydrated]`), иначе кликове
 * и клавиши върху още „статичния“ HTML нямат обработчици.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    const goto = page.goto.bind(page);
    page.goto = async (url, options) => {
      const response = await goto(url, options);
      await page.locator('html[data-hydrated]').waitFor({ state: 'attached', timeout: 15_000 });
      return response;
    };
    await use(page);
  },
});
