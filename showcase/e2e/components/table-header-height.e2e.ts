import { expect, test, type Locator, type Page } from '@playwright/test';
import { initPattern } from '../pattern/pattern.support';

// Height of the sd-table header: 40px for the titles alone, 88px with the filter row under them, and one more row of 32px
// above a group of columns. Measured on the showcase, with the styles an application gets.

const TITLES = 40;
const WITH_FILTERS = 88;
const GROUP = 32;

// why: the layout does not depend on the browser zone; run once instead of once per zone project.
test.beforeEach(async ({ page: _page }, testInfo) => {
  test.skip(testInfo.project.name !== 'asia-bangkok', 'layout only');
});

/** Opens one example of the table page and waits for its rows. */
async function open(page: Page, section: string): Promise<Locator> {
  await page.goto('/v/latest/components/table/examples');
  const preview = page.locator(`[id="components-table-${section}-preview"]`);
  await preview.scrollIntoViewIfNeeded();
  const load = preview.locator('.example__load');
  if (await load.isVisible().catch(() => false)) await load.click();
  await expect(preview.locator('sd-table tbody tr.c-row').first()).toBeVisible();
  return preview;
}

const header = (root: Locator | Page): Locator => root.locator('sd-table thead').first();
// why: sd-date-range at size sm is 32.5px tall (as in 3.14), so a header with a date range filter measures 88.5px. Whole
// pixels are what the layout sets; the half pixel belongs to that field.
const height = (root: Locator | Page) =>
  expect.poll(async () => Math.floor((await header(root).boundingBox())?.height ?? 0), { message: 'height of the header' });

test('search bar: 40px without the filter row, 88px with it, back to 40px', async ({ page }) => {
  const root = await open(page, 'example-search-bar-voi-nut-tim-kiem');
  const inline = root.getByRole('checkbox', { name: 'Lọc dưới cột' });
  await height(root).toBe(TITLES);
  await inline.check();
  await height(root).toBe(WITH_FILTERS);
  await inline.uncheck();
  await height(root).toBe(TITLES);
});

test('query bar: never a filter row, with a row for the group of columns', async ({ page }) => {
  const root = await open(page, 'example-loc-bang-query-bar');
  await height(root).toBe(TITLES + GROUP);
  await expect(header(root).locator('input')).toHaveCount(0);
});

for (const [label, cfg, expected] of [
  ['with the filter row', {}, WITH_FILTERS],
  ['without the filter row', { inlineFilter: false }, TITLES],
  ['without the filter row, no records', { inlineFilter: false, records: 0 }, TITLES],
  ['with the filter row, no records', { records: 0 }, WITH_FILTERS],
] as const) {
  test(`a table that fills the screen, ${label}: ${expected}px`, async ({ page }) => {
    await initPattern(page);
    await page.goto(`/pattern/order?cfg=${encodeURIComponent(JSON.stringify(cfg))}`);
    await expect(page.locator('sd-page-list sd-table.sd-table--fill .c-paginator')).toBeVisible();
    await height(page).toBe(expected);
  });
}
