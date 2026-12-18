import { expect, test, type Locator, type Page } from '@playwright/test';

// E2E of the sd-table filter menus: the buttons of the search bar on a desktop table (Search, its menu with Clear, Save and
// the saved filters, the bookmark button of applyOn 'commit', the arrow of a touch screen), and the operator menu of the
// phone filter sheet (handoff design-tree-selection, tree-selection.md §15), with the callbacks that run once on Áp dụng.

const PAGE = '/v/latest/components/table/examples';

/** Opens one example of the table page and returns its preview (each section is created when it scrolls into view). */
async function open(page: Page, section: string): Promise<Locator> {
  await page.goto(PAGE);
  const preview = page.locator(`[id="components-table-${section}-preview"]`);
  await preview.scrollIntoViewIfNeeded();
  const load = preview.locator('.example__load');
  if (await load.isVisible().catch(() => false)) await load.click();
  await expect(preview.locator('sd-table').first()).toBeVisible();
  return preview;
}

const popover = (page: Page): Locator => page.locator('.cdk-overlay-container .sd-action-popover');

const SEARCH_BAR = 'example-search-bar-voi-nut-tim-kiem';
const ACTIVE = /Đang có bộ lọc/;
const PENDING = /Có thay đổi chưa áp dụng/;

/** The search bar of the example and the panel its last button opens. */
const searchBar = (page: Page, root: Locator) => {
  const prefix = 'components-table-search-bar-filter';
  const menu = page.locator(`[data-autoid="${prefix}-panel-saved-filters"]`);
  const item = (name: string) => menu.locator(`[data-autoid="${prefix}-${name}"]`);
  return {
    search: root.locator('.c-search button.c-button').first(),
    arrow: root.locator(`[data-autoid="components-button-${prefix}-submit-menu"]`),
    bookmark: root.locator('.c-menu button.c-button').first(),
    keyword: root.locator('.sd-search-bar-keyword input'),
    rows: root.locator('tbody tr.c-row'),
    menu,
    clear: item('clear'),
    save: item('saved-filters-save'),
    saved: item('saved-filter-0'),
    remove: item('saved-filter-0-delete'),
  };
};

test.describe('sd-table search bar (MM-01)', () => {
  const STORAGE = 'sd-table:savedFilters:showcase-search-bar';

  /** Colour of a theme token, as the browser computes it. */
  const token = (page: Page, name: string) =>
    page.evaluate(property => {
      const probe = document.body.appendChild(document.createElement('i'));
      probe.style.color = `var(${property})`;
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    }, name);
  const color = (target: Locator) => target.evaluate(node => getComputedStyle(node).color);

  test('Search: changes wait for it, hovering opens the menu, and a saved filter applies at once', async ({ page }) => {
    const root = await open(page, SEARCH_BAR);
    const { search, arrow, keyword, rows, menu, clear, save, saved, remove } = searchBar(page, root);
    await expect(rows.first()).toBeVisible();
    const total = await rows.count();

    // One button of 32px: no arrow where a mouse can hover.
    const box = (await search.boundingBox())!;
    expect([box.width, box.height].map(Math.round)).toEqual([32, 32]);
    await expect(arrow).toHaveCount(0);
    await search.hover();
    await expect(menu).toBeVisible();
    await expect(clear).toBeDisabled();
    await expect(save).toBeDisabled();
    await page.mouse.move(4, 4);
    await expect(menu).toBeHidden();

    // Typed and not applied yet: the rows stay, and the button says so.
    await keyword.fill('Nguyễn');
    await expect(search).toHaveAccessibleDescription(PENDING);
    await expect(rows).toHaveCount(total);
    await search.click();
    await expect(menu).toBeHidden();
    await expect(rows).toHaveCount(1);
    await expect(search).toHaveAccessibleDescription(ACTIVE);
    await expect(search).not.toHaveAccessibleDescription(PENDING);

    // Save the current filter from the menu.
    await page.mouse.move(4, 4);
    await search.hover();
    await save.click();
    await expect(menu).toBeHidden();
    const dialog = page.locator('mat-dialog-container');
    await dialog.locator('textarea').fill('Họ Nguyễn');
    await dialog.locator('[data-confirm-accept] button').click();
    await expect(dialog).toBeHidden();
    expect(await page.evaluate(key => localStorage.getItem(key), STORAGE)).toContain('Nguyễn');

    // Clear and the bin are red; the saved filter is not.
    await page.mouse.move(4, 4);
    await search.hover();
    await expect(saved).toContainText('Họ Nguyễn');
    const red = await token(page, '--sd-error');
    expect(await color(clear)).toBe(red);
    expect(await color(remove)).toBe(red);
    expect(await color(saved)).not.toBe(red);

    await clear.click();
    await expect(menu).toBeHidden();
    await expect(keyword).toHaveValue('');
    await expect(rows).toHaveCount(total);

    await page.mouse.move(4, 4);
    await search.hover();
    await saved.click();
    await expect(keyword).toHaveValue('Nguyễn');
    await expect(rows).toHaveCount(1);
  });

  test('the keyboard: Enter searches, ↓ opens the menu, walks it, deletes a saved filter and closes it', async ({ page }) => {
    await page.addInitScript(
      ([key, value]) => localStorage.setItem(key, value),
      [STORAGE, JSON.stringify([{ id: 'a', name: 'Họ Trần', value: JSON.stringify({ q: { t: 'Trần' } }) }])]
    );
    const root = await open(page, SEARCH_BAR);
    const { search, keyword, rows, menu, clear, save, saved, remove } = searchBar(page, root);
    await expect(rows.first()).toBeVisible();
    await keyword.fill('Lê');
    await keyword.press('Enter');
    await expect(rows).toHaveCount(1);

    await search.focus();
    await page.keyboard.press('Enter');
    await expect(menu).toBeHidden();
    await page.keyboard.press('ArrowDown');
    await expect(search).toHaveAttribute('aria-expanded', 'true');
    await expect(clear).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(save).toBeFocused();
    await page.keyboard.press('End');
    await expect(saved).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(remove).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Delete');
    await expect(saved).toHaveCount(0);
    await expect(menu).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(search).toBeFocused();
    await expect(search).toHaveAttribute('aria-expanded', 'false');
  });

  test("applyOn 'commit': a choice filters at once and the bookmark button holds the menu", async ({ page }) => {
    const root = await open(page, SEARCH_BAR);
    const { search, bookmark, rows, menu, clear } = searchBar(page, root);
    await expect(rows.first()).toBeVisible();
    const total = await rows.count();
    await root.getByRole('checkbox', { name: "applyOn: 'search'" }).uncheck();
    await expect(search).toHaveCount(0);
    await expect(bookmark).toBeVisible();
    await expect(rows).toHaveCount(total);

    await root.locator('[data-field="department"] mat-select').click();
    await page.getByRole('option', { name: 'Công nghệ' }).click();
    await expect(rows).toHaveCount(3);
    await expect(bookmark).toHaveAccessibleDescription(ACTIVE);
    await bookmark.hover();
    await expect(menu).toBeVisible();
    // The menu opened by the mouse stays on the first click.
    await bookmark.click();
    await expect(menu).toBeVisible();
    await clear.click();
    await expect(rows).toHaveCount(total);
    await expect(bookmark).not.toHaveAccessibleDescription(ACTIVE);
  });

  test('without savedFilters the row ends with Clear, which keeps its place and the required tenant', async ({ page }) => {
    const root = await open(page, 'example-search-bar');
    const { keyword, rows } = searchBar(page, root);
    const clear = root.locator('.c-clear button.c-button');
    const tenant = root.locator('[data-field="tenantId"]');
    await expect(rows).toHaveCount(2);
    await expect(clear).toBeHidden();
    const place = async () => (await keyword.boundingBox())!.x;
    const before = await place();

    await keyword.fill('Minh');
    await keyword.press('Enter');
    await expect(rows).toHaveCount(1);
    await expect(clear).toBeVisible();
    expect(await place()).toBe(before);
    await clear.click();
    await expect(keyword).toHaveValue('');
    await expect(rows).toHaveCount(2);
    await expect(clear).toBeHidden();
    await expect(tenant).toContainText('Miền Bắc');
    expect(await place()).toBe(before);
  });
});

test.describe('sd-table search bar on a wide touch screen (MM-01)', () => {
  test.use({ viewport: { width: 1280, height: 800 }, hasTouch: true, isMobile: true });

  test('Search has an arrow that opens the menu, and a tap on Search only searches', async ({ page }) => {
    const root = await open(page, SEARCH_BAR);
    const { search, arrow, keyword, rows, menu, clear } = searchBar(page, root);
    await expect(rows.first()).toBeVisible();
    const total = await rows.count();
    await keyword.fill('Nguyễn');
    await search.tap();
    await expect(rows).toHaveCount(1);
    await expect(menu).toBeHidden();

    // One block: the same height, side by side.
    const [left, right] = [(await search.boundingBox())!, (await arrow.boundingBox())!];
    expect(Math.round(right.x - (left.x + left.width))).toBeLessThanOrEqual(1);
    expect(Math.round(right.height)).toBe(Math.round(left.height));
    await arrow.tap();
    await expect(menu).toBeVisible();
    await clear.tap();
    await expect(rows).toHaveCount(total);
  });
});

test.describe('sd-table phone filter sheet (MM-02)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const T = 'components-table-mobile-orders';

  const openSheet = async (page: Page, root: Locator, field: string) => {
    await root.locator(`[data-autoid="${T}-mobile-filter"]`).click();
    await page.locator(`[data-autoid="${T}-mobile-filter-row-${field}"]`).click();
  };
  const button = (page: Page, name: string) => page.locator(`[data-autoid="components-button-${T}-mobile-filter-${name}"]`);
  /** Xong on the page of one filter, back to the list, then Áp dụng or Huỷ of the sheet. */
  const close = async (page: Page, action: 'apply' | 'cancel') => {
    await button(page, 'done').click();
    await button(page, action).click();
  };

  test('the operator menu is an Action Popover with a check on the current operator; Áp dụng runs operatorChange once', async ({
    page,
  }) => {
    const root = await open(page, 'example-loc-va-sap-xep-tren-dien-thoai');
    const status = root.locator('app-table-mobile-data-demo > p[role="status"]');
    await openSheet(page, root, 'code');

    const operator = page.locator(`[data-autoid="${T}-mobile-filter-code-operator"]`);
    const before = (await operator.innerText()).trim();
    await operator.locator('button').click();
    const items = popover(page).locator('.sd-action-item');
    await expect(items).toHaveCount(2);
    // The current operator carries a check; the other does not.
    await expect(items.nth(0).locator('.sd-action-label ~ sd-icon')).toHaveText('check');
    await expect(items.nth(1).locator('.sd-action-label ~ sd-icon')).toHaveCount(0);

    await items.nth(1).click();
    await expect(popover(page)).toBeHidden();
    await expect(operator).not.toHaveText(before);
    // The sheet edits a draft: nothing has run yet.
    await expect(status).toHaveText('');

    await close(page, 'apply');
    await expect(status).toHaveText('Toán tử của Mã đơn: EQUAL');
  });

  test('onChange of a search filter runs on Áp dụng, not while the draft is edited, and not after Huỷ', async ({ page }) => {
    const root = await open(page, 'example-loc-va-sap-xep-tren-dien-thoai');
    const status = root.locator('app-table-mobile-data-demo > p[role="status"]');
    const online = page.locator(`[data-autoid*="${T}-mobile-filter-channel-option-0"]`).first();

    await openSheet(page, root, 'channel');
    await online.click();
    await expect(status).toHaveText('');
    await close(page, 'apply');
    await expect(status).toHaveText('Kênh bán: online');

    await openSheet(page, root, 'channel');
    await online.click();
    await close(page, 'cancel');
    await expect(status).toHaveText('Kênh bán: online');
  });
});
