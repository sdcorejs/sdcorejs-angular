import { expect, test, type Locator, type Page } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// QB-E-01…05 of the query bar panels handoff (.sdcorejs/handoff/design-query-bar-panels/query-bar-panels.md, 13.8): the
// examples of the sd-query-bar and sd-table pages, driven like a user.
//
// why: the dev server serves no /docs/**; the doc pages read the published archive, so it is served from the
// committed published-docs (latest → versions.json.latest).
const DOCS = join(__dirname, '..', '..', 'published-docs');
const LATEST: string = JSON.parse(readFileSync(join(DOCS, 'versions.json'), 'utf8')).latest;

async function serveDocs(page: Page): Promise<void> {
  await page.route('**/docs/**', async route => {
    const path = new URL(route.request().url()).pathname;
    const rel = decodeURIComponent(path.slice(path.indexOf('/docs/') + '/docs/'.length)).replace(/^latest\//, `${LATEST}/`);
    const file = join(DOCS, rel);
    if (existsSync(file)) await route.fulfill({ path: file });
    else await route.fulfill({ status: 404, body: '' });
  });
}

/**
 * Opens one example of a component page and waits for its live preview. Each example is an
 * `article#components-<slug>-<section>`; its preview is created once it scrolls into view (@defer on viewport).
 */
async function openExample(page: Page, slug: string, sectionId: string): Promise<Locator> {
  await serveDocs(page);
  await page.goto(`/v/latest/components/${slug}/examples`);
  const example = page.locator(`[id="components-${slug}-${sectionId}"]`);
  const preview = page.locator(`[id="components-${slug}-${sectionId}-preview"]`);
  await preview.scrollIntoViewIfNeeded();
  const load = preview.locator('.example__load');
  if (await load.isVisible().catch(() => false)) await load.click();
  await expect(preview.locator('sd-query-bar')).toBeVisible({ timeout: 60_000 });
  return example;
}

const panel = (page: Page, autoId: string): Locator => page.locator(`.cdk-overlay-container [data-autoid="${autoId}"]`);

/** The input of the bar: the keyword, and the search of the list of conditions. */
const inputOf = (bar: Locator): Locator => bar.locator('.c-query-bar__input');
const searchOf = (bar: Locator): Locator => bar.locator('.c-search button.c-button').first();

/** Opens the menu of the last button of a bar with the mouse: away first, so entering the button counts again. */
async function openMenu(page: Page, bar: Locator, menu: Locator): Promise<void> {
  await page.mouse.move(4, 4);
  await expect(menu).toBeHidden();
  await bar.locator('sd-filter-actions').locator('.c-search, .c-menu').hover();
  await expect(menu).toBeVisible();
}

// The scenarios do not depend on the browser zone; run once.
test.beforeEach(async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'asia-bangkok', 'zone independent');
  await page.addInitScript(() => {
    for (const key of Object.keys(localStorage)) if (key.includes(':savedFilters:')) localStorage.removeItem(key);
  });
});

test('QB-E-01 popover mode: add a condition, edit a chip, save, apply again, delete and undo', async ({ page }) => {
  const example = await openExample(page, 'query-bar', 'example-che-do-popover');
  const bar = example.locator('sd-query-bar');

  await inputOf(bar).click();
  const picker = panel(page, 'query-bar-popover-panel-field-picker');
  await expect(picker).toBeVisible();
  await picker.getByRole('option', { name: /Họ tên/ }).click();

  const chipPanel = panel(page, 'query-bar-popover-panel-chip');
  await expect(chipPanel).toBeVisible();
  await expect(chipPanel).toHaveAttribute('role', 'dialog');
  await page.keyboard.type('An');
  await page.keyboard.press('Escape');
  await expect(chipPanel).toBeHidden();
  const nameChip = bar.locator('.c-chip[data-field="name"]');
  // why: nút × nằm cạnh trigger `.c-chip`, không nằm trong nó (QB-B-11).
  const nameRemove = bar.locator('sd-query-popover-chip:has(.c-chip[data-field="name"]) .c-chip-remove');
  await expect(nameChip).toContainText('An');

  await nameChip.click();
  await expect(chipPanel).toBeVisible();
  await page.keyboard.press('Control+A');
  await page.keyboard.type('Bình');
  await example.locator('h3').first().click();
  await expect(chipPanel).toBeHidden();
  await expect(nameChip).toContainText('Bình');

  // Save the current filter.
  const saved = panel(page, 'query-bar-popover-panel-saved-filters');
  await openMenu(page, bar, saved);
  await expect(saved).toHaveAttribute('role', 'menu');
  await saved.locator('[data-autoid="query-bar-popover-saved-filters-save"]').click();
  const dialog = page.locator('mat-dialog-container');
  await dialog.locator('textarea').fill('Nhân viên Bình');
  await dialog.locator('[data-confirm-accept] button').click();
  await expect(dialog).toBeHidden();

  // Remove the chip, then apply the saved filter again.
  await expect(nameRemove).toHaveAccessibleName('Xoá bộ lọc Họ tên');
  await nameRemove.click();
  await expect(nameChip).toHaveCount(0);
  await openMenu(page, bar, saved);
  await saved.locator('[data-autoid="query-bar-popover-saved-filter-0"]').click();
  await expect(saved).toBeHidden();
  await expect(nameChip).toContainText('Bình');

  // Delete without a question, then undo from the toast.
  await openMenu(page, bar, saved);
  await saved.locator('.c-sf-row').first().hover();
  await saved.locator('[data-autoid="query-bar-popover-saved-filter-0-delete"]').click();
  await expect(saved.locator('.c-sf-row')).toHaveCount(0);
  await expect(saved.locator('.c-sf-state')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Hoàn tác' }).click();
  await openMenu(page, bar, saved);
  await expect(saved.locator('.c-sf-name')).toHaveText(['Nhân viên Bình']);
});

test('QB-E-02 inline mode: "kh" picks a condition or becomes the keyword; Backspace selects, then removes', async ({ page }) => {
  const example = await openExample(page, 'query-bar', 'example-che-do-inline');
  const bar = example.locator('sd-query-bar');
  const box = inputOf(bar);
  // One input, 32px tall while the chips fit on one row.
  await expect(bar.locator('input[role="combobox"]')).toHaveCount(1);
  expect(Math.round((await bar.locator('.c-query-bar__box').boundingBox())!.height)).toBe(32);

  // A click on the empty part of the chip row opens the list and puts focus in the box.
  const main = bar.locator('.c-query-bar__main');
  const rect = (await main.boundingBox())!;
  await main.click({ position: { x: rect.width - 4, y: rect.height / 2 } });
  const picker = panel(page, 'query-bar-inline-panel-field-picker');
  await expect(picker).toBeVisible();
  await expect(box).toBeFocused();
  await expect(box).toHaveAttribute('aria-expanded', 'true');

  // The first row searches the text; ↓ goes on to the condition.
  await page.keyboard.type('kh');
  const options = picker.getByRole('option');
  await expect(options).toHaveText([/Tìm.*kh/, /Khu vực/]);
  await expect(options.first()).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(box).toHaveValue('');

  // The value picker of the new chip opens; pick a value and leave it.
  await page.locator('.cdk-overlay-container mat-option', { hasText: 'Miền Bắc' }).click();
  await page.keyboard.press('Escape');
  const region = bar.locator('sd-query-inline-chip', { hasText: 'Khu vực' });
  await expect(region).toContainText('Miền Bắc');

  // Enter right away makes the text the keyword, the last chip; another text replaces it.
  const term = bar.locator('sd-query-term-chip');
  await box.focus();
  await page.keyboard.type('kh');
  await page.keyboard.press('Enter');
  await expect(term).toContainText('kh');
  await expect(box).toHaveValue('');
  await page.keyboard.type('an phát');
  await page.keyboard.press('Enter');
  await expect(term).toHaveCount(1);
  await expect(term).toContainText('an phát');

  // Backspace on the empty box selects the last chip, then removes it. Focus stays in the box.
  for (const chip of [term, region]) {
    await page.keyboard.press('Backspace');
    await expect(chip).toHaveCount(1);
    await page.keyboard.press('Backspace');
    await expect(chip).toHaveCount(0);
    await expect(box).toBeFocused();
  }
  // The required chip stays.
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Backspace');
  await expect(bar.locator('sd-query-inline-chip', { hasText: 'Phòng ban' })).toContainText('Công nghệ');
});

test('QB-E-03 table with a required filter: Clear keeps it; a filter saved by 3.14 without it keeps it too', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'sd-query-bar:savedFilters:sd-table:showcase-table-query-bar',
      JSON.stringify([
        {
          id: 'paid',
          name: 'Đã thanh toán',
          query: { logic: 'AND', filters: [{ field: 'column:payment', operator: 'IN', data: ['paid'] }] },
        },
      ])
    );
  });
  const example = await openExample(page, 'table', 'example-loc-bang-query-bar');
  const bar = example.locator('sd-query-bar');
  const chip = (text: string) => bar.locator('sd-query-inline-chip, sd-query-popover-chip', { hasText: text });
  await expect(chip('Kho xuất')).toContainText('Hà Nội');

  // Clear, the first item of the menu, is enabled only when something differs from the defaults, and never empties the
  // required chip.
  const menu = page.locator('.cdk-overlay-container .c-saved-filters-menu');
  const clear = menu.locator('.c-sf-clear');
  await openMenu(page, bar, menu);
  await expect(clear).toBeDisabled();
  await menu.locator('.c-sf-apply', { hasText: 'Đã thanh toán' }).click();
  await expect(chip('Kho xuất')).toContainText('Hà Nội');
  await expect(chip('Trạng thái TT')).toContainText('Đã thanh toán');
  await openMenu(page, bar, menu);
  await clear.click();
  await expect(chip('Kho xuất')).toContainText('Hà Nội');
  await expect(chip('Trạng thái TT')).toHaveCount(0);
  await openMenu(page, bar, menu);
  await expect(clear).toBeDisabled();
});

test('QB-E-04 keyboard only: Tab through the bar and its three panels', async ({ page }) => {
  const example = await openExample(page, 'query-bar', 'example-che-do-popover');
  const bar = example.locator('sd-query-bar');
  const chips = bar.locator('sd-query-popover-chip .c-chip');
  const removeOf = (index: number) => bar.locator('sd-query-popover-chip').nth(index).locator('.c-chip-remove');
  const input = inputOf(bar);
  const search = searchOf(bar);
  const term = bar.locator('sd-query-term-chip');
  const picker = panel(page, 'query-bar-popover-panel-field-picker');

  // Tab: the chip, its remove button, then the input, which opens nothing by itself.
  await chips.first().focus();
  await page.keyboard.press('Tab');
  await expect(removeOf(0)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(input).toBeFocused();
  await expect(picker).toBeHidden();

  // Text and Enter: the keyword, applied at once.
  await page.keyboard.type('nguyen');
  await page.keyboard.press('Enter');
  await expect(term).toContainText('nguyen');
  await expect(search).not.toHaveAccessibleDescription(/Có thay đổi chưa áp dụng/);

  // ↓ opens the list of conditions; focus stays in the input. Enter picks, and the chip popover takes focus.
  await page.keyboard.press('ArrowDown');
  await expect(picker).toBeVisible();
  await expect(input).toBeFocused();
  await expect(picker.getByRole('option').first()).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowDown');
  await expect(picker.getByRole('option', { name: 'Email' })).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Enter');
  await expect(picker).toBeHidden();
  const chipPanel = panel(page, 'query-bar-popover-panel-chip');
  await expect(chipPanel).toBeVisible();
  await expect.poll(() => chipPanel.evaluate(el => el.contains(document.activeElement))).toBeTruthy();
  await page.keyboard.type('a@b');
  await page.keyboard.press('Escape');
  await expect(chipPanel).toBeHidden();

  // Escape gives focus back to the input, which opened the popover. The new chip comes before the keyword: Shift+Tab goes
  // back through the keyword to the chip, and Tab goes on from there through its remove button, the keyword, the input
  // and the AND / OR toggle (two chips now) to Search. The new chip is not applied yet, and Search says so.
  await expect(chips).toHaveCount(2);
  await expect(input).toBeFocused();
  for (const stop of [term.locator('.c-term-remove'), term.locator('.c-term-text'), removeOf(1), chips.nth(1)]) {
    await page.keyboard.press('Shift+Tab');
    await expect(stop).toBeFocused();
  }
  const logic = bar.locator('.c-logic-toggle .c-logic-segment');
  for (const stop of [
    removeOf(1),
    term.locator('.c-term-text'),
    term.locator('.c-term-remove'),
    input,
    logic.first(),
    logic.nth(1),
    search,
  ]) {
    await page.keyboard.press('Tab');
    await expect(stop).toBeFocused();
  }
  await expect(search).toHaveAccessibleDescription(/Có thay đổi chưa áp dụng/);
  await page.keyboard.press('Enter');
  await expect(search).not.toHaveAccessibleDescription(/Có thay đổi chưa áp dụng/);
  await expect(search).toHaveAccessibleDescription(/Đang có bộ lọc/);

  // ↓ opens the menu on its first item, Clear; Escape gives focus back to the button.
  await page.keyboard.press('ArrowDown');
  const saved = panel(page, 'query-bar-popover-panel-saved-filters');
  await expect(saved.locator('[data-autoid="query-bar-popover-clear"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(saved).toBeHidden();
  await expect(search).toBeFocused();

  // Clear applies at once and gives focus back to the same button.
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(chips).toHaveCount(0);
  await expect(term).toHaveCount(0);
  await expect(search).toBeFocused();
  await expect(search).not.toHaveAccessibleDescription(/Có thay đổi chưa áp dụng|Đang có bộ lọc/);

  // Search is the last stop; the next Tab leaves the bar.
  await page.keyboard.press('Tab');
  await expect.poll(() => bar.evaluate(el => el.contains(document.activeElement))).toBeFalsy();
});

test('hovering an active text chip keeps the border blended until the input has focus', async ({ page }) => {
  const example = await openExample(page, 'query-bar', 'example-che-do-inline');
  const bar = example.locator('sd-query-bar');
  // Disable the transition so the first frame of a fade cannot satisfy the hover check.
  await page.addStyleTag({ content: 'sd-query-inline-value-chip { --sd-duration-fast: 0ms; }' });
  await inputOf(bar).click();
  const picker = panel(page, 'query-bar-inline-panel-field-picker');
  await picker.getByRole('option', { name: /Họ tên/ }).click();
  const chip = bar.locator('sd-query-inline-value-chip .c-seamless');
  const field = chip.locator('input');
  await field.fill('Linh');
  await field.press('Enter');
  await expect(chip).toHaveAttribute('data-state', 'active');

  const fill = await chip.evaluate(el => getComputedStyle(el).backgroundColor);
  const accent = await field.evaluate(el => getComputedStyle(el).color);
  await field.hover();
  await expect(chip).toHaveCSS('border-top-color', fill);
  await field.click();
  await expect(chip).toHaveAttribute('data-state', 'focus');
  await expect(chip).toHaveCSS('border-top-color', accent);
  await field.press('Enter');
  await expect(chip).toHaveAttribute('data-state', 'active');
  await expect(chip).toHaveCSS('border-top-color', fill);
});

test('a number chip still shows the accent border on hover', async ({ page }) => {
  const example = await openExample(page, 'query-bar', 'example-che-do-inline');
  const bar = example.locator('sd-query-bar');
  await inputOf(bar).click();
  await panel(page, 'query-bar-inline-panel-field-picker').getByRole('option', { name: /Lương/ }).click();
  await page.locator('.cdk-overlay-container').getByText('Bằng', { exact: true }).click();
  const chip = bar.locator('sd-query-inline-value-chip .c-seamless');
  const field = chip.locator('input');
  await field.fill('300');
  await field.press('Enter');
  await expect(chip).toHaveAttribute('data-state', 'active');
  const accent = await field.evaluate(el => getComputedStyle(el).color);
  await field.hover();
  await expect(chip).toHaveCSS('border-top-color', accent);
});

test('empty table values chip has a visible pointer target and commits the selected value', async ({ page }) => {
  const root = await openExample(page, 'table', 'example-loc-bang-query-bar');
  const chip = root.locator('sd-query-inline-chip', { hasText: 'Trạng thái' });
  const trigger = chip.getByRole('button', { name: 'Chọn giá trị' });
  const rows = root.locator('tbody tr.c-row');
  await expect(rows.first()).toBeVisible();
  await trigger.hover();
  expect((await trigger.boundingBox())!.height).toBeGreaterThanOrEqual(24);
  await trigger.click();
  await page.getByRole('option', { name: 'Hoàn tất' }).click();
  await page.keyboard.press('Escape');
  await expect(chip).toContainText('Hoàn tất');
  await expect(root.locator('.table-paging-req')).toContainText('"done"');
  await expect(rows).toHaveCount(0);

  // A new column chip uses the build editor before switching to the completed chip.
  await root.locator('[data-autoid$="-filter-trigger-payment"]').click();
  await page.getByRole('option', { name: 'Đã thanh toán', exact: true }).click();
  await expect(root.locator('sd-query-inline-chip', { hasText: 'Trạng thái TT' })).toContainText('Đã thanh toán');
  await expect(root.locator('.table-paging-req')).toContainText('"paid"');
});

test('QB-E-05 a narrow 700px table: the panel flips above when the bar is at the bottom of the page', async ({ page }) => {
  // why: a 700px window would switch the table to its phone layout, which has no query bar — the table is narrow, the
  // window is not.
  await page.setViewportSize({ width: 1280, height: 720 });
  const example = await openExample(page, 'table', 'example-loc-bang-query-bar');
  await example
    .locator('sd-table')
    .first()
    .evaluate(element => {
      (element as HTMLElement).style.display = 'block';
      (element as HTMLElement).style.width = '700px';
    });
  const bar = example.locator('sd-query-bar');
  await expect(bar).toBeVisible();
  // Bring the bar to the bottom of the viewport.
  await bar.evaluate(element => element.scrollIntoView({ block: 'end' }));
  const box = inputOf(bar);
  await box.click();
  const listbox = page.locator('.cdk-overlay-container .c-field-picker-menu');
  await expect(listbox).toBeVisible();
  const trigger = (await box.boundingBox())!;
  const list = (await listbox.boundingBox())!;
  expect(list.y + list.height).toBeLessThanOrEqual(trigger.y + 1);
});

test('QB-E-06 a keyword sends the same request from the query bar and from the search bar picked in Settings', async ({ page }) => {
  const example = await openExample(page, 'table', 'example-loc-bang-query-bar');
  const request = async () => JSON.parse((await example.locator('.table-paging-req').textContent()) || 'null') as unknown;
  await expect(example.locator('tbody tr.c-row').first()).toBeVisible();
  const first = await request();
  const bar = example.locator('sd-query-bar');
  await inputOf(bar).click();
  await page.keyboard.type('DH-243');
  await page.keyboard.press('Enter');
  await expect(bar.locator('sd-query-term-chip')).toContainText('DH-243');
  await expect.poll(request).not.toEqual(first);
  const typedInBar = await request();

  // Settings › Filters: pick the search bar. The keyword moves there and nothing about the request changes.
  await example.getByRole('button', { name: 'Thiết lập', exact: true }).click();
  const modal = page.locator('mat-dialog-container').last();
  await modal.getByRole('tab', { name: 'Bộ lọc' }).click();
  await modal.getByRole('radio', { name: 'Thanh tìm kiếm', exact: true }).check();
  await modal.getByRole('button', { name: 'Áp dụng' }).click();
  const keyword = example.locator('.sd-search-bar-keyword input');
  await expect(keyword).toHaveValue('DH-243');
  expect(await request()).toEqual(typedInBar);
  await keyword.fill('');
  await keyword.press('Enter');
  await expect.poll(request).toEqual(first);
});
