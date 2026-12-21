import { expect, test, type Locator, type Page } from '@playwright/test';
import { confirmDialog, openPattern, tableRows, throttleGap } from './pattern.support';

// /pattern/order: tabs and score cards on one state, bulk actions with partial results, detail with the approval
// workflow, form with lines, and the "Tuỳ chỉnh hiển thị" drawer (doc 08). The E1 layout suite is page-list.e2e.ts.

test.beforeEach(({}, testInfo) => test.skip(testInfo.project.name !== 'asia-bangkok', 'zone-independent'));

const cfg = (value: Record<string, unknown>) => `order?cfg=${encodeURIComponent(JSON.stringify(value))}`;
const tabs = (page: Page) => page.locator('sd-page-list [sdSubheader] [role="tab"]');
const card = (page: Page, key: string) => page.locator(`[data-autoid="components-card-order-summary-${key}"]`);
const bulkResult = (page: Page) => page.locator('bulk-result');

test.describe('order list', () => {
  test('keeps tabs, score cards and the request on one status', async ({ page }) => {
    await openPattern(page, cfg({ tabs: true, score: true }));
    const rows = await tableRows(page);
    await expect(tabs(page).nth(1)).toContainText('Chờ xác nhận');

    await tabs(page).nth(1).click();
    await expect(card(page, 'pending')).toHaveAttribute('aria-pressed', 'true');
    for (const text of await rows.allInnerTexts()) expect(text).toContain('Chờ xác nhận');

    await card(page, 'shipping').click();
    await expect(tabs(page).nth(2)).toHaveAttribute('aria-selected', 'true');
    await expect(rows.first()).toContainText('Đang giao');
    await expect(page.locator('sd-page-list .mat-mdc-paginator-range-label')).toContainText(/^\s*1 ?[-–]/);
  });

  test('keeps the open status in the URL, through the detail drawer and a reload', async ({ page }) => {
    await openPattern(page, cfg({ tabs: true }));
    await tableRows(page);
    await tabs(page).nth(2).click();
    await expect(page).toHaveURL(/[?&]view-order-status=shipping/);

    // The link to a detail page drops the query; the strip keeps its view and writes it back.
    await page.locator('sd-table tr.c-row a').first().click();
    await expect(page).toHaveURL(/\/detail(\?|$)/);
    await page.goBack();
    await expect(tabs(page).nth(2)).toHaveAttribute('aria-selected', 'true');

    await page.reload();
    const rows = await tableRows(page);
    await expect(tabs(page).nth(2)).toHaveAttribute('aria-selected', 'true');
    for (const text of await rows.allInnerTexts()) expect(text).toContain('Đang giao');

    await tabs(page).nth(0).click();
    await expect(page).not.toHaveURL(/view-order-status/);
  });

  test('reports a bulk confirmation per order, keeps the failed rows selected and retries them', async ({ page }) => {
    await openPattern(page, cfg({ selector: true }));
    const rows = await tableRows(page);
    // ĐH-2400 waits for confirmation; ĐH-2399 ships already; ĐH-2398 is done.
    for (let index = 0; index < 3; index++) await rows.nth(index).locator('input[type="checkbox"]').check();
    await page.locator('sd-table selector-action').getByRole('button', { name: 'Xác nhận' }).click();
    await confirmDialog(page).getByRole('button', { name: 'Xác nhận' }).click();

    await expect(bulkResult(page)).toContainText('Đã xác nhận 1/3. 2 đơn lỗi.');
    await expect(bulkResult(page)).toContainText('ĐH-2399');
    await expect(rows.nth(0)).toContainText('Đang giao');
    await expect(rows.nth(0).locator('input[type="checkbox"]')).not.toBeChecked();
    await expect(rows.nth(1).locator('input[type="checkbox"]')).toBeChecked();
    await expect(rows.nth(2).locator('input[type="checkbox"]')).toBeChecked();

    await bulkResult(page).getByRole('button', { name: 'Thử lại phần lỗi' }).click();
    await expect(bulkResult(page)).toContainText('Đã xác nhận 0/2. 2 đơn lỗi.');
  });

  test('asks for a reason before cancelling orders', async ({ page }) => {
    await openPattern(page, cfg({ selector: true }));
    const rows = await tableRows(page);
    await rows.nth(0).locator('input[type="checkbox"]').check();
    // sd-table shows two selection actions inline; the third one is in the "Thêm" menu.
    await page.locator('sd-table selector-action').getByRole('button', { name: 'Thêm' }).click();
    await page.getByRole('menuitem', { name: 'Huỷ đơn' }).click();
    await expect(confirmDialog(page)).toContainText('Lý do huỷ');
    await confirmDialog(page).getByRole('textbox').fill('Khách đổi địa chỉ, tạo đơn mới.');
    await confirmDialog(page).getByRole('button', { name: 'Huỷ đơn' }).click();
    await expect(bulkResult(page)).toContainText('Đã huỷ 1/1.');
    await expect(rows.nth(0)).toContainText('Đã huỷ');
  });

  test('switches parts of the screen from the settings drawer and back to the defaults', async ({ page }) => {
    await openPattern(page, 'order');
    await tableRows(page);
    await expect(tabs(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'Tuỳ chỉnh hiển thị' }).click();
    const settings = page.locator('.sd-side-drawer-active');
    await expect(settings).toContainText('Vùng của trang');
    await settings.getByRole('switch').first().click();
    await expect(tabs(page)).toHaveCount(5);

    await settings.getByRole('button', { name: 'Mặc định' }).click();
    await expect(tabs(page)).toHaveCount(0);
  });

  test('drops the status of the tabs from the URL when the tabs are turned off, keeping the rest of the URL', async ({ page }) => {
    await openPattern(page, `${cfg({ tabs: true })}&keep=1#note`);
    await tableRows(page);
    await tabs(page).nth(2).click();
    await expect(page).toHaveURL(/[?&]view-order-status=/);

    await page.getByRole('button', { name: 'Tuỳ chỉnh hiển thị' }).click();
    const settings = page.locator('.sd-side-drawer-active');
    await settings.getByRole('switch').first().click();
    await expect(tabs(page)).toHaveCount(0);
    await expect(page).not.toHaveURL(/view-order-status=/);
    await expect(page).toHaveURL(/[?&]keep=1(&|#|$)/);
    await expect(page).toHaveURL(/#note$/);
  });

  test('opens a status link with a working switch without saving a preference', async ({ page }) => {
    // A new session: "Tab trạng thái" is off.
    await openPattern(page, 'order?view-order-status=shipping');
    const rows = await tableRows(page);
    await expect(tabs(page).nth(2)).toHaveAttribute('aria-selected', 'true');
    await expect(rows.first()).toContainText('Đang giao');
    for (const text of await rows.allInnerTexts()) expect(text).toContain('Đang giao');

    // A link overrides the switch for this visit, including when going back to All.
    await tabs(page).nth(0).click();
    await expect(page).not.toHaveURL(/view-order-status/);
    await expect(tabs(page)).toHaveCount(5);
    await page.getByRole('button', { name: 'Tuỳ chỉnh hiển thị' }).click();
    await expect(page.locator('.sd-side-drawer-active').getByRole('switch').first()).toBeChecked();

    // Without a status in the link, the screen follows the setting again.
    await page.goto('/pattern/order');
    await tableRows(page);
    await expect(tabs(page)).toHaveCount(0);
  });

  for (const action of ['switch', 'reset']) {
    test(`hides tabs opened by a status link using the ${action}`, async ({ page }) => {
      await openPattern(page, 'order?view-order-status=shipping&keep=1#note');
      await expect(tabs(page).nth(2)).toHaveAttribute('aria-selected', 'true');
      await page.getByRole('button', { name: 'Tuỳ chỉnh hiển thị' }).click();
      const settings = page.locator('.sd-side-drawer-active');
      const toggle = settings.getByRole('switch').first();
      await expect(toggle).toBeChecked();
      if (action === 'switch') await toggle.click();
      else await settings.getByRole('button', { name: 'Mặc định' }).click();
      await expect(toggle).not.toBeChecked();
      await expect(tabs(page)).toHaveCount(0);
      await expect(page).toHaveURL(/\/pattern\/order\?keep=1#note$/);
      await expect((await tableRows(page)).first()).toContainText('Chờ xác nhận');
    });
  }

  test('follows a later link to the same list with a status while the tabs are off', async ({ page }) => {
    await openPattern(page, 'order');
    await tableRows(page);
    await expect(tabs(page)).toHaveCount(0);

    // Same path, another query (a link inside the app): the router keeps the list and only the query changes.
    await page.evaluate(() => {
      history.pushState(history.state, '', `${location.pathname}?view-order-status=done`);
      dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
    });
    await expect(tabs(page).nth(3)).toHaveAttribute('aria-selected', 'true');
    const rows = await tableRows(page);
    await expect(rows.first()).toContainText('Hoàn tất');
    for (const text of await rows.allInnerTexts()) expect(text).toContain('Hoàn tất');
  });
});

test.describe('order detail and workflow', () => {
  test('submits, then rejects with a required reason, on the detail page', async ({ page }) => {
    await openPattern(page, `${cfg({ detail: 'page' }).replace('order?', 'order/2400/detail?')}`);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Chi tiết đơn hàng #ĐH-2400');
    await expect(page.locator('approval-steps')).toContainText('Chưa gửi duyệt');

    await page.getByRole('button', { name: 'Gửi duyệt' }).click();
    await confirmDialog(page).getByRole('button', { name: 'Gửi duyệt' }).click();
    await expect(page.locator('sd-page-detail sd-badge').nth(1)).toContainText('Chờ duyệt');

    await throttleGap(page);
    await page.getByRole('button', { name: 'Từ chối' }).click();
    await confirmDialog(page).getByRole('textbox').fill('Sai đơn giá dòng 1.');
    await confirmDialog(page).getByRole('button', { name: 'Từ chối' }).click();
    await expect(page.locator('sd-page-detail sd-badge').nth(1)).toContainText('Bị từ chối');
    await expect(page.locator('approval-steps')).toContainText('Sai đơn giá dòng 1.');
  });

  test('opens the detail instead of the form of an order that can no longer change', async ({ page }) => {
    // ĐH-2399 ships already.
    await openPattern(page, 'order/2399/update');
    await expect(page).toHaveURL(/\/pattern\/order\/2399\/detail$/);
    await expect(page.locator('toast').filter({ hasText: 'không còn sửa được' }).first()).toBeVisible();
  });

  test('update keeps the stopped customer and shows the API error on the line', async ({ page }) => {
    await openPattern(page, 'order/2400/update');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Cập nhật đơn hàng #ĐH-2400');
    await expect(page.locator('customer-select')).toContainText('Phạm Dũng');

    const quantity = page.locator('[data-line="0"] sd-input-number').first().locator('input');
    await quantity.fill('60');
    await page.getByRole('button', { name: 'Lưu' }).click();
    await expect(page.locator('[data-line="0"]')).toContainText('Vượt tồn kho');
    await expect(page).toHaveURL(/\/pattern\/order\/2400\/update$/);
    // hideInlineError: the message is an icon with a tooltip, so the row keeps the height of the others.
    await expect(page.locator('[data-line="0"] mat-error')).toHaveCount(0);
    await expect(page.locator('[data-line="0"] sd-input-number').first().locator('.sd-error-icon')).toBeVisible();
  });

  test('shows the order status and the approval status as badges in the drawer', async ({ page }) => {
    await openPattern(page, 'order/2400/detail');
    const status = page.locator('.sd-side-drawer-active sd-section-item').filter({ hasText: 'Trạng thái' });
    await expect(status.locator('sd-badge')).toHaveText(['Chờ xác nhận', 'Nháp']);
    // The showcase gives /pattern the library's typography, overlays included (not the docs' IBM Plex Sans).
    const font = await status
      .locator('sd-badge')
      .first()
      .evaluate(element => getComputedStyle(element).fontFamily);
    expect(font).toMatch(/^Roboto/);
  });
});

test.describe('order form', () => {
  const centerY = (locator: Locator) =>
    locator.evaluate(element => {
      const box = element.getBoundingClientRect();
      return box.top + box.height / 2;
    });
  // Middle of the text itself, not of the cell around it.
  const textCenterY = (locator: Locator) =>
    locator.evaluate(element => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const box = range.getBoundingClientRect();
      return box.top + box.height / 2;
    });

  test('lines keep small fields and the line total on one line; the button says what it creates', async ({ page }) => {
    await openPattern(page, 'order/create');
    await expect(page.locator('sd-page-form').getByRole('button', { name: 'Tạo đơn hàng' })).toBeVisible();

    const line = page.locator('[data-line="0"]');
    const fields = line.locator('.mat-mdc-text-field-wrapper');
    await expect(fields).toHaveCount(3);
    const middle = await centerY(fields.first());
    for (const box of [fields.nth(1), fields.nth(2), line.locator('sd-button button')]) {
      expect(Math.abs((await centerY(box)) - middle)).toBeLessThanOrEqual(1);
    }
    expect(Math.abs((await textCenterY(line.locator('[data-autoid="order-line-0-amount"]'))) - middle)).toBeLessThanOrEqual(1.5);
    // size="sm": 32px fields.
    for (const height of await fields.evaluateAll(elements => elements.map(element => element.getBoundingClientRect().height))) {
      expect(height).toBe(32);
    }
  });

  test('builds the same lines with sd-table: add from the command header, total under the table', async ({ page }) => {
    await openPattern(page, 'order/create?lines=sd-table');
    const rows = page.locator('lines-table-form sd-table tr.c-row');
    await expect(rows).toHaveCount(1);

    await rows.nth(0).locator('sd-input-number').nth(0).locator('input').fill('3');
    await rows.nth(0).locator('sd-input-number').nth(1).locator('input').fill('1000');
    await rows.nth(0).locator('sd-input-number').nth(1).locator('input').blur();
    await expect(page.locator('[data-autoid="order-line-0-amount"]')).toHaveText('3,000');

    await page.locator('lines-table-form').getByRole('button', { name: 'Thêm dòng' }).click();
    await expect(rows).toHaveCount(2);
    // The table reloads after the row is added; what was typed in the first row stays.
    await expect(rows.nth(0).locator('sd-input-number').nth(0).locator('input')).toHaveValue('3');
    await expect(page.locator('lines-table-form')).toContainText('2 dòng hàng');
    await expect(page.locator('[data-autoid="order-total"]')).toHaveText('3,000');

    await throttleGap(page);
    await rows.nth(1).getByRole('button', { name: 'Xoá dòng' }).click();
    await expect(rows).toHaveCount(1);
    await expect(page.locator('lines-table-form')).toContainText('1 dòng hàng');
  });

  // sd-table renders its rows after its first read: the lines must not count as a change of the form just opened.
  test('leaves the sd-table form just opened without asking', async ({ page }) => {
    await openPattern(page, 'order/2400/update?lines=sd-table');
    await expect(page.locator('lines-table-form sd-table tr.c-row')).toHaveCount(2);
    await page.locator('sd-page-form').getByRole('button', { name: 'Huỷ' }).click();
    await expect(page).toHaveURL(/\/pattern\/order\/2400\/detail$/);
    await expect(confirmDialog(page)).toHaveCount(0);
  });
});
