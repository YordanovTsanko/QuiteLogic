import { readFile } from 'node:fs/promises';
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
  await page.getByTestId('cookie-banner').getByRole('button', { name: 'Настройки' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Откажи незадължителните' }).click();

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
  await expect(banner.getByRole('button', { name: 'Откажи незадължителните' })).toHaveCount(0);
  await banner.getByRole('button', { name: 'Настройки' }).click();

  const dialog = page.getByRole('dialog', { name: 'Настройки на бисквитките' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Откажи незадължителните' })).toBeVisible();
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
  for (const path of ['/', '/services', '/projects', '/about', '/process', '/blog', '/contact', '/nyama']) {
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

test('„Как работим“: от друга страница прехвърля, на /process скролва плавно догоре', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const cta = page.locator('section[aria-labelledby="cta-title"]').getByRole('link', { name: 'Как работим' });

  await page.goto('/');
  await cta.scrollIntoViewIfNeeded();
  await cta.click();
  await expect(page).toHaveURL(/\/process$/);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);

  await cta.scrollIntoViewIfNeeded();
  const start = await page.evaluate(() => window.scrollY);
  expect(start).toBeGreaterThan(500);
  // Записваме позициите по време на скрола: плавният минава през междинни стойности, „телепортът“ — не.
  await page.evaluate(() => {
    const w = window as unknown as { __ys: number[] };
    w.__ys = [];
    window.addEventListener('scroll', () => w.__ys.push(window.scrollY));
  });
  await cta.click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  const ys = await page.evaluate(() => (window as unknown as { __ys: number[] }).__ys);
  expect(ys.filter((y) => y > 0 && y < start).length).toBeGreaterThan(2);
});

test('филтърът по категория в „Проекти“ не мести страницата', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await page.goto('/projects');
  const chip = page.getByRole('group', { name: 'Филтър по категория' }).getByRole('button').nth(1);
  await page.evaluate(() => window.scrollTo(0, 150));
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(0);
  await chip.click();
  await expect(page).toHaveURL(/category=/);
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

test('„Какво разработваме“: номера 01–08, анимирани сценки и jQuery светлина върху картите', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const section = page.locator('section[aria-labelledby="services-title"]');
  const cards = section.locator('a[href^="/services/"]');
  await expect(cards).toHaveCount(8);
  for (let i = 0; i < 8; i++) {
    await expect(cards.nth(i)).toContainText(`0${i + 1}`);
    await expect(cards.nth(i).locator('svg.sv')).toHaveCount(1);
  }
  await cards.nth(2).scrollIntoViewIfNeeded();
  await cards.nth(2).hover();
  await expect(section.locator('[data-fx-layer] .fx-edge')).toHaveCount(8);
  await cards.nth(2).click();
  await expect(page).toHaveURL(/\/services\/personaliziran-softuer$/);
});

test('„Какво разработваме“: при намалено движение jQuery ефектът не се зарежда', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const section = page.locator('section[aria-labelledby="services-title"]');
  await section.locator('a[href^="/services/"]').first().hover();
  await page.waitForTimeout(600);
  await expect(section.locator('.fx-edge')).toHaveCount(0);
});

test('таблото в началния екран е живо: приходите растат с всяка нова поръчка', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const board = page.getByRole('img', { name: /административно табло/ });
  await expect(board).toContainText('48\u00a0260');
  await expect(board).toContainText('50\u00a0740', { timeout: 12_000 });
});

test('при посочване иконите и логото не се завъртат, а картите не се накланят', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  // matrix(a, b, …): b ≠ 0 означава завъртане; matrix3d — наклон.
  const matrices = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((el) =>
        [el, el.parentElement!, ...el.querySelectorAll('span, svg')].map(
          (n) => getComputedStyle(n).transform,
        ),
      );
  for (const selector of [
    'header a[href="/"]',
    'section[aria-labelledby="services-title"] a[href^="/services/"]',
  ]) {
    await page.locator(selector).first().hover();
    await page.waitForTimeout(700);
    for (const t of await matrices(selector)) {
      expect(t).not.toContain('matrix3d');
      if (t !== 'none') expect(Number(t.slice(7).split(',')[1])).toBe(0);
    }
  }
});

test('бутоните и картите не подскачат при посочване', async ({ page }) => {
  test.setTimeout(240_000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of ['/', '/projects', '/blog', '/services/izrabotka-na-uebsayt', '/contact']) {
    await page.goto(path);
    const targets = page.locator(
      'main a.rounded-full, main a.group, main article.group, main button.rounded-full, footer a.rounded-full',
    );
    const count = await targets.count();
    let checked = 0;
    for (let i = 0; i < count; i++) {
      const el = targets.nth(i);
      if (!(await el.isVisible())) continue;
      await el.scrollIntoViewIfNeeded();
      await page.mouse.move(0, 0);
      await page.waitForTimeout(30);
      await el.hover({ force: true });
      await page.waitForTimeout(250);
      // Измерваме собственото преместване на елемента, без анимацията при появяване на родителите му.
      const moved = await el.evaluate((n) => {
        const { transform, translate } = getComputedStyle(n);
        return { transform, translate, text: n.textContent };
      });
      expect(
        moved.transform === 'none' || moved.transform === 'matrix(1, 0, 0, 1, 0, 0)',
        `${path}: ${moved.text}`,
      ).toBe(true);
      expect(['none', '0px'], `${path}: ${moved.text}`).toContain(moved.translate);
      checked++;
    }
    expect(checked, path).toBeGreaterThan(0);
  }
});

test('фонът на 404 и „Успешно изпратено“ стига до футъра', async ({ page }) => {
  for (const [width, height] of [
    [390, 844],
    [820, 1180],
    [1440, 900],
    [2560, 1440],
  ] as const) {
    await page.setViewportSize({ width, height });
    for (const path of ['/404', '/request-success']) {
      await page.goto(path);
      const gap = await page.evaluate(
        () =>
          document.querySelector('footer')!.getBoundingClientRect().top -
          document.querySelector('main section')!.getBoundingClientRect().bottom,
      );
      expect(Math.abs(gap), `${path} при ${width}px`).toBeLessThan(1);
    }
  }
  await page.goto('/404');
  await expect(page.getByTestId('not-found').getByRole('link')).toHaveText(['Към началото', 'Контакти']);
});

test('описание на проекта: брояч, лимит 5000, без разтягане и скрол вътре в полето', async ({ page }) => {
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/contact');
    const field = page.getByRole('textbox', { name: 'Описание на проекта' });
    await expect(page.getByText(/^0 \/ 5000/)).toBeVisible();
    await field.fill('Тестов ред с описание.\n'.repeat(20));
    const height = (await field.boundingBox())!.height;
    const box = await field.evaluate((el) => ({
      resize: getComputedStyle(el).resize,
      overflows: el.scrollHeight > el.clientHeight,
      overflowX: el.scrollWidth > el.clientWidth,
    }));
    expect(box).toEqual({ resize: 'none', overflows: true, overflowX: false });
    // Реално въвеждане в края на пълно поле — браузърът не допуска повече от 5000.
    await field.fill('а'.repeat(4998));
    await field.press('End');
    await field.pressSequentially('бвгд');
    await expect(field).toHaveValue('а'.repeat(4998) + 'бв');
    await expect(page.getByText(/^5000 \/ 5000/)).toBeVisible();
    await expect(page.getByText('Достигнахте лимита')).toBeVisible();
    expect((await field.boundingBox())!.height).toBeCloseTo(height, 1);
  }
});

/**
 * Браузърът на тестовете е без вграден стилизиран скрол — както Firefox и iOS Safari,
 * затова тук се проверява лентата, която рисува самият сайт (components/ui/CustomScrollbar.tsx).
 */
test('собствен скрол: страница, поле, падащо меню и прозорец — следва скрола и се влачи', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 620 });
  await page.goto('/contact');
  await expect(page.locator('html')).toHaveClass(/custom-scroll/);

  // Страница: влаченето на плъзгача скролва.
  const pageBar = page.locator('[data-scrollbar="page"]');
  await expect(pageBar).toBeVisible();
  const thumb = (await pageBar.locator('div').boundingBox())!;
  await page.mouse.move(thumb.x + 3, thumb.y + 20);
  await page.mouse.down();
  await page.mouse.move(thumb.x + 3, thumb.y + 140, { steps: 6 });
  await page.mouse.up();
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(150);

  // Поле: лентата се появява само когато текстът не се побира, и е вътре в полето.
  const field = page.getByRole('textbox', { name: 'Описание на проекта' });
  const fieldBar = page.locator('[data-scrollbar="area"]').last();
  await expect(fieldBar).toBeHidden();
  await field.fill('Ред с описание.\n'.repeat(40));
  await expect(fieldBar).toBeVisible();
  await field.scrollIntoViewIfNeeded();
  const [box, bar] = [(await field.boundingBox())!, (await fieldBar.boundingBox())!];
  expect(bar.x + bar.width).toBeLessThanOrEqual(box.x + box.width);
  expect(bar.y).toBeGreaterThanOrEqual(box.y);
  expect(bar.y + bar.height).toBeLessThanOrEqual(box.y + box.height + 1);
  await field.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await page.waitForTimeout(100);
  const end = (await fieldBar.locator('div').boundingBox())!;
  expect(end.y + end.height).toBeGreaterThan(box.y + box.height - 16);
  await field.fill('Кратко.');
  await expect(fieldBar).toBeHidden();

  // Падащо меню: клик по лентата не го затваря.
  await page.getByRole('combobox', { name: /Вид проект/ }).click();
  const list = page.getByRole('listbox');
  await expect(list).toBeVisible();
  const listBar = list.locator('xpath=following-sibling::*[@data-scrollbar]');
  await expect(listBar).toBeVisible();
  const lb = (await listBar.boundingBox())!;
  // Лентата не застъпва редовете.
  const option = (await list.getByRole('option').first().boundingBox())!;
  const listThumb = (await listBar.locator('div').boundingBox())!;
  expect(option.x + option.width).toBeLessThanOrEqual(listThumb.x);
  await page.mouse.click(lb.x + lb.width / 2, lb.y + lb.height - 14);
  await expect(list).toBeVisible();
  expect(await list.evaluate((el) => el.scrollTop)).toBeGreaterThan(20);
  await page.keyboard.press('Escape');

  // Прозорец: лентата на страницата се скрива, докато е отворен.
  await page.getByTestId('cookie-banner').getByRole('button', { name: 'Настройки' }).click();
  await page.setViewportSize({ width: 1280, height: 420 });
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('[data-scrollbar="area"]')).toBeVisible();
  await expect(pageBar).toBeHidden();
});

test('правните документи се изтеглят като PDF отвсякъде, без бележка за чернова', async ({ page }) => {
  const expectPdf = async (click: () => Promise<void>, name: string) => {
    const [download] = await Promise.all([page.waitForEvent('download'), click()]);
    expect(download.suggestedFilename()).toBe(name);
    const file = await readFile(await download.path());
    expect(file.subarray(0, 5).toString()).toBe('%PDF-');
    expect(file.length).toBeGreaterThan(10_000);
  };
  await page.goto('/contact');
  const banner = page.getByTestId('cookie-banner');
  await expectPdf(
    () => banner.getByRole('link', { name: /Научете повече/ }).click(),
    'Политика за бисквитки.pdf',
  );
  await banner.getByRole('button', { name: 'Приеми всички' }).click();
  const consent = page.getByRole('checkbox', { name: /Съгласен/ });
  await expectPdf(
    () =>
      page
        .locator('form')
        .getByRole('link', { name: /Политиката за поверителност/ })
        .click(),
    'Политика за поверителност.pdf',
  );
  await expect(consent).not.toBeChecked();
  const footer = page.locator('footer');
  for (const label of ['Политика за поверителност', 'Политика за бисквитки', 'Общи условия'])
    await expectPdf(() => footer.getByRole('link', { name: label }).click(), `${label}.pdf`);
  await expect(page).toHaveURL(/\/contact$/);

  // Старите страници вече ги няма — остават само PDF файловете.
  for (const path of ['/privacy-policy', '/cookie-policy', '/terms']) {
    const res = await page.request.get(path, { headers: { Accept: 'text/html' } });
    expect(res.status(), path).toBe(404);
  }
  const map = await (await page.request.get('/sitemap.xml')).text();
  expect(map).not.toMatch(/privacy-policy|cookie-policy|\/terms/);
});
