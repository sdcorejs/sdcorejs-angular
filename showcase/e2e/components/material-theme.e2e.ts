import { expect, test, type Locator, type Page } from '@playwright/test';

// Colours that Angular Material draws, read from the browser with a palette nobody uses by default (issue 234).

const PRIMARY = 'rgb(0, 121, 91)';
const CONTRAST = 'rgb(255, 250, 200)';

async function openExample(page: Page, category: string, slug: string, section: string): Promise<Locator> {
  await page.goto(`/v/latest/${category}/${slug}/examples?example=${category}-${slug}-${section}`);
  const article = page.locator(`[id="${category}-${slug}-${section}"]`);
  await article.scrollIntoViewIfNeeded();
  const load = article.locator('.example__load');
  if (await load.isVisible().catch(() => false)) await load.click();
  const preview = article.locator('.example__preview');
  await expect(preview).toBeVisible({ timeout: 30_000 });
  return preview;
}

/** What an app does when the user picks another brand colour at runtime. */
const usePalette = (page: Page) =>
  page.evaluate(
    ([primary, contrast]) => {
      document.documentElement.style.setProperty('--sd-primary', primary);
      document.documentElement.style.setProperty('--sd-primary-contrast', contrast);
    },
    [PRIMARY, CONTRAST]
  );
const css = (element: Locator, property: string) =>
  expect.poll(() => element.evaluate((node, name) => getComputedStyle(node).getPropertyValue(name), property));

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'asia-bangkok', 'colours do not depend on the zone');
});

for (const theme of ['light', 'dark'] as const) {
  test(`checkbox follows --sd-primary in every state (${theme})`, async ({ page }) => {
    const preview = await openExample(page, 'forms', 'checkbox', 'example-kich-thuoc');
    await page.evaluate(value => document.documentElement.setAttribute('data-sd-theme', value), theme);
    const box = preview.locator('.mdc-checkbox').first();
    const input = box.locator('input');
    await input.check();
    await usePalette(page);
    const background = box.locator('.mdc-checkbox__background');
    const ripple = box.locator('.mdc-checkbox__ripple');
    await page.mouse.move(0, 0);
    await css(background, 'background-color').toBe(PRIMARY);
    await css(background, 'border-top-color').toBe(PRIMARY);
    await css(box.locator('.mdc-checkbox__checkmark'), 'color').toBe(CONTRAST);
    await input.focus();
    await css(background, 'background-color').toBe(PRIMARY);
    await input.hover();
    await css(background, 'background-color').toBe(PRIMARY);
    await css(ripple, 'background-color').toBe(PRIMARY);
    await page.mouse.down();
    await css(background, 'background-color').toBe(PRIMARY);
    await css(ripple, 'background-color').toBe(PRIMARY);
    await page.mouse.up();
  });
}

test('indeterminate checkbox follows --sd-primary', async ({ page }) => {
  const preview = await openExample(page, 'components', 'table', 'example-giu-selection-xuyen-trang');
  const all = preview.locator('th .mdc-checkbox').first();
  await expect(all).toBeVisible({ timeout: 30_000 });
  await preview.locator('td .mdc-checkbox input').first().check();
  await usePalette(page);
  await page.mouse.move(0, 0);
  await expect(all.locator('input')).toHaveJSProperty('indeterminate', true);
  await css(all.locator('.mdc-checkbox__background'), 'background-color').toBe(PRIMARY);
  await css(all.locator('.mdc-checkbox__mixedmark'), 'border-top-color').toBe(CONTRAST);
});

test('radio follows --sd-primary', async ({ page }) => {
  const preview = await openExample(page, 'forms', 'radio', 'example-hien-thi');
  const input = preview.locator('.mdc-radio input').first();
  await input.check();
  await usePalette(page);
  const radio = preview.locator('.mdc-radio').first();
  await page.mouse.move(0, 0);
  for (const state of [async () => undefined, () => input.focus(), () => input.hover()]) {
    await state();
    await css(radio.locator('.mdc-radio__outer-circle'), 'border-top-color').toBe(PRIMARY);
    await css(radio.locator('.mdc-radio__inner-circle'), 'border-top-color').toBe(PRIMARY);
  }
});

test('a plain mat-button follows --sd-primary', async ({ page }) => {
  const preview = await openExample(page, 'components', 'button', 'example-bien-the');
  await usePalette(page);
  // The text sd-button without the classes and the host of Core is what an app gets from `<button mat-button>`.
  await preview.locator('button.c-text').first().evaluate(source => {
    const copy = source.cloneNode(true) as HTMLElement;
    copy.className = 'mdc-button mat-mdc-button-base mat-mdc-button';
    copy.id = 'plain-mat-button';
    Object.assign(copy.style, { position: 'fixed', top: '120px', left: '40px', zIndex: '99999' });
    document.body.append(copy);
  });
  const plain = page.locator('#plain-mat-button');
  await css(plain, 'color').toBe(PRIMARY);
  await plain.hover();
  expect(await plain.locator('.mat-mdc-button-persistent-ripple').evaluate(node => getComputedStyle(node, '::before').backgroundColor)).toBe(PRIMARY);
  await css(plain, 'color').toBe(PRIMARY);
});

test('sd-modal has the same text in a dialog and in a bottom sheet', async ({ page }) => {
  const read = (body: Locator) =>
    body.evaluate(node => {
      const { fontSize, lineHeight, letterSpacing, fontWeight, fontFamily } = getComputedStyle(node);
      return { fontSize, lineHeight, letterSpacing, fontWeight, fontFamily };
    });
  const dialog = await openExample(page, 'components', 'modal', 'example-basic-modal-footer-right');
  await dialog.getByRole('button', { name: 'Open detail' }).click();
  const dialogText = await read(page.locator('mat-dialog-container .sd-modal-body'));
  await page.keyboard.press('Escape');
  await expect(page.locator('mat-dialog-container')).toHaveCount(0);

  const sheet = await openExample(page, 'components', 'modal', 'example-bottom-sheet-form');
  await sheet.getByRole('button', { name: 'Pick time' }).click();
  const body = page.locator('mat-bottom-sheet-container .sd-modal-body');
  await expect(body).toBeVisible();
  expect(await read(body)).toEqual(dialogText);
  // `body` sets it, 14px in an app and 15px in the docs. Material's own bottom sheet text is 16px / 24px.
  expect(dialogText).toEqual(await read(page.locator('body')));
});
