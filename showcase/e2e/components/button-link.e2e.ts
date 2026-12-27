import { expect, test, type Page } from '@playwright/test';

// E2E of `link` on sd-button and sd-button-item (issue 235): what only a real browser shows, the Tab order and new tabs.

const PAGE = '/v/latest/components/button/examples?example=components-button-example-lien-ket';
const SECTION = '[id="components-button-example-lien-ket"]';

async function openExample(page: Page) {
  await page.goto(PAGE);
  const article = page.locator(SECTION);
  await article.scrollIntoViewIfNeeded();
  const load = article.locator('.example__load');
  if (await load.isVisible().catch(() => false)) await load.click();
  const links = article.locator('app-button-link-example');
  await expect(links.getByRole('link', { name: 'Khách hàng', exact: true })).toBeVisible({ timeout: 30_000 });
  return links;
}

test.beforeEach(async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'asia-bangkok', 'links do not depend on the zone');
  await page.addInitScript(() => localStorage.setItem('sd-core.language', 'vi'));
});

test('is one Tab stop in both directions and opens with Enter', async ({ page }) => {
  const example = await openExample(page);
  const customers = example.getByRole('link', { name: 'Khách hàng', exact: true });
  const orders = example.getByRole('link', { name: 'Đơn đang giao' });
  const report = example.getByRole('link', { name: 'Mở danh sách đơn ở thẻ mới' });
  await customers.focus();
  await page.keyboard.press('Tab');
  await expect(orders).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(report).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(orders).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(customers).toBeFocused();

  await orders.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/pattern\/order\?view-order-status=shipping$/);
});

test('opens a new tab with the whole address on Ctrl + click and on the middle button', async ({ page, context }) => {
  const example = await openExample(page);
  const orders = example.getByRole('link', { name: 'Đơn đang giao' });
  const before = page.url();
  for (const options of [{ modifiers: ['ControlOrMeta' as const] }, { button: 'middle' as const }]) {
    const opened = context.waitForEvent('page');
    await orders.click(options);
    const tab = await opened;
    await expect(tab).toHaveURL(/\/pattern\/order\?view-order-status=shipping$/);
    await tab.close();
    expect(page.url()).toBe(before);
  }
});

test('goes nowhere while disabled or loading, and keeps its menu next to it', async ({ page }) => {
  const example = await openExample(page);
  const update = example.getByRole('link', { name: 'Cập nhật', exact: true });
  await expect(update).toHaveAttribute('href', '/pattern/customer/1/360');
  await example.getByRole('button', { name: 'Khoá nút Cập nhật' }).click();
  await expect(update).toBeDisabled();
  await expect(update).not.toHaveAttribute('href');
  await update.click({ force: true });
  await expect(page).toHaveURL(/\/button\/examples/);
  // why: sd-button throttles clicks for 300ms.
  await page.waitForTimeout(350);
  await example.getByRole('button', { name: 'Mở khoá nút Cập nhật' }).click();
  await example.getByRole('button', { name: 'Bật loading' }).click();
  await expect(update).toHaveAttribute('aria-disabled', 'true');
  await expect(update).not.toHaveAttribute('href');
  await update.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/button\/examples/);
  await page.waitForTimeout(350);
  await example.getByRole('button', { name: 'Dừng loading' }).click();

  await example.getByRole('button', { name: 'Mở menu của Cập nhật' }).click();
  const item = page.getByRole('menuitem', { name: 'Đơn của khách hàng' });
  await expect(item).toBeFocused();
  await expect(item).toHaveAttribute('href', '/pattern/order');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/pattern\/order$/);
});

test('looks like the normal button, without an underline on hover', async ({ page }) => {
  const example = await openExample(page);
  const link = example.getByRole('link', { name: 'Khách hàng', exact: true });
  await link.hover();
  expect(await link.evaluate(element => getComputedStyle(element).textDecorationLine)).toBe('none');
  const [height, cursor] = await link.evaluate(element => [element.getBoundingClientRect().height, getComputedStyle(element).cursor]);
  expect(height).toBe(32);
  expect(cursor).toBe('pointer');
});
