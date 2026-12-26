import { devices, expect, test, type Locator, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

// Phone layout of the sd-page header (issue 236), paging of a table inside a scrolling page (issue 237) and the row action
// sheet of a table (issue 234).

test.use({ userAgent: devices['Pixel 7'].userAgent, isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } });

// why: Playwright loads the e2e files as CommonJS here, so __dirname instead of import.meta.url.
const SHOTS = resolve(__dirname, '../../../.sdcorejs/handoff/issue-236');

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'asia-bangkok', 'geometry does not depend on the zone');
});

async function openExample(page: Page, slug: string, section: string): Promise<Locator> {
  await page.goto(`/v/latest/components/${slug}/examples?example=components-${slug}-${section}`);
  const article = page.locator(`[id="components-${slug}-${section}"]`);
  await article.scrollIntoViewIfNeeded();
  const load = article.locator('.example__load');
  if (await load.isVisible().catch(() => false)) await load.click();
  const preview = article.locator('.example__preview');
  await expect(preview).toBeVisible({ timeout: 30_000 });
  return preview;
}

/** The frame of the docs is narrower than the screen: give the page the width it has in an app. */
const fullWidth = (preview: Locator) =>
  preview.locator('.frame').evaluate((frame: HTMLElement) => {
    Object.assign(frame.style, { position: 'fixed', inset: '0 0 auto 0', width: '100vw', zIndex: '9999', borderRadius: '0', border: '0' });
  });

const box = async (element: Locator) => (await element.boundingBox())!;

test.describe('sd-page header', () => {
  const SECTION = 'example-header-nhieu-nut-tren-dien-thoai';

  for (const width of [390, 360]) {
    test(`${width}px: the buttons sit in one row under the title and the description`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const preview = await openExample(page, 'page', SECTION);
      const header = preview.locator('.c-page-header');
      await fullWidth(preview);
      const title = header.getByRole('heading', { name: 'Tiến độ xử lý' });
      const [first, second] = [header.getByRole('button', { name: 'Xuất dữ liệu' }), header.getByRole('button', { name: 'Tải lại' })];
      await expect(second).toBeVisible();
      expect(await title.evaluate(node => node.scrollWidth <= node.clientWidth && node.getClientRects().length === 1)).toBe(true);
      expect((await box(title)).height).toBeLessThan(40);
      const description = await box(header.getByText('Kế hoạch năm 2026', { exact: false }));
      const [a, b, bar] = [await box(first), await box(second), await box(header)];
      expect(a.y).toBeGreaterThanOrEqual(description.y + description.height);
      expect(a.y).toBe(b.y);
      expect(bar.x + bar.width - (b.x + b.width)).toBeCloseTo(16, 0);
      if (width === 390) {
        mkdirSync(SHOTS, { recursive: true });
        await header.screenshot({ path: resolve(SHOTS, 'page-header-390.png'), animations: 'disabled' });
      }

      await page.evaluate(() => (document.documentElement.dir = 'rtl'));
      const [endMost, rtlBar] = [await box(second), await box(header)];
      expect(endMost.x - rtlBar.x).toBeCloseTo(16, 0);
    });
  }

  test('a short title and one button stay in one row', async ({ page }) => {
    const preview = await openExample(page, 'page', 'example-man-cu-chi-dung-title-va-headerright');
    await fullWidth(preview);
    const title = await box(preview.getByRole('heading', { name: 'Danh sách khách hàng' }));
    const button = await box(preview.getByRole('button', { name: 'Tạo mới' }));
    expect(button.x).toBeGreaterThan(title.x + title.width);
    expect(button.y).toBeLessThan(title.y + title.height);
  });

  test('a tablet keeps the row', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1100 });
    const preview = await openExample(page, 'page', SECTION);
    const title = await box(preview.getByRole('heading', { name: 'Tiến độ xử lý' }));
    const button = await box(preview.getByRole('button', { name: 'Tải lại' }));
    expect(button.x).toBeGreaterThan(title.x);
    expect(await preview.locator('.c-page-header > .justify-content-between').evaluate(row => getComputedStyle(row).flexWrap)).toBe('nowrap');
  });
});

test('a table shows its first row after every page change', async ({ page }) => {
  const preview = await openExample(page, 'table', 'example-mobile-qua-nhieu-trang');
  const surface = preview.locator('.sd-table-surface');
  const cards = preview.locator('.sd-mobile-card');
  await expect(cards.first()).toBeVisible({ timeout: 30_000 });
  const top = () => surface.evaluate(node => Math.round(node.getBoundingClientRect().top));
  const firstRow = await cards.first().innerText();
  const next = preview.locator('.mat-mdc-paginator-navigation-next');

  await next.scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollBy(0, 200));
  expect(await top()).toBeLessThan(0);
  await next.click();
  await expect(cards.first()).not.toHaveText(firstRow, { useInnerText: true });
  await expect.poll(top).toBeGreaterThanOrEqual(0);
  expect(await top()).toBeLessThan(200);
  await expect(next).toBeFocused();

  const previous = preview.locator('.mat-mdc-paginator-navigation-previous');
  await previous.scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollBy(0, 200));
  expect(await top()).toBeLessThan(0);
  await previous.click();
  await expect(cards.first()).toHaveText(firstRow, { useInnerText: true });
  await expect.poll(top).toBeGreaterThanOrEqual(0);
});

test('the row action sheet is readable whatever the primary colour is', async ({ page }) => {
  const preview = await openExample(page, 'table', 'example-the-mobile-va-thao-tac');
  await expect(preview.locator('.sd-mobile-card').first()).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => document.documentElement.style.setProperty('--sd-primary', 'rgb(0, 121, 91)'));
  await preview.locator('.sd-mobile-card').first().locator('strong').click();
  const action = page.locator('.sd-mobile-sheet-action').first();
  await expect(action).toBeVisible();
  const text = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement('i'));
    probe.style.color = 'var(--sd-text)';
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  });
  await expect.poll(() => action.evaluate(node => getComputedStyle(node).color)).toBe(text);
});
