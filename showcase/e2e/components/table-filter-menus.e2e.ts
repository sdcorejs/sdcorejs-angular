import { expect, test, type Locator, type Page } from '@playwright/test';

// E2E of two sd-table filter menus: the menu of the external filter row on a desktop table (Clear, the saved filters,
// Save), and the operator menu of the phone filter sheet (handoff design-tree-selection, tree-selection.md §15), with
// the callbacks that run once on Áp dụng.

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

test.describe('sd-table external filter row (MM-01)', () => {
  const T = 'components-table-external-filters';
  const STORAGE = 'sd-table:savedFilters:showcase-external-filters';

  const parts = (page: Page, root: Locator) => {
    const button = (name: string) => root.locator(`[data-autoid="components-button-${T}-external-${name}"]`);
    const menu = page.getByRole('menu', { name: 'Tuỳ chọn lọc' });
    return {
      search: button('submit'),
      options: button('options'),
      name: root.locator('.sd-external-filter-field input').first(),
      names: root.locator('tbody tr td:first-child'),
      menu,
      clear: menu.locator(`[data-autoid="${T}-external-clear"]`),
      saved: menu.locator(`[data-autoid="${T}-external-saved-filter-0"]`),
      remove: menu.locator(`[data-autoid="${T}-external-saved-filter-0-delete"]`),
      save: menu.locator(`[data-autoid="${T}-external-saved-filters-save"]`),
    };
  };

  test('saves the typed filter, clears, and picks it again: one block with Search, red only on the bin', async ({ page }) => {
    const root = await open(page, 'example-external-filters');
    const { search, options, name, menu, clear, saved, remove, save } = parts(page, root);

    // One block: same height, 1px apart, and the menu button is the narrow one.
    const [left, right] = [(await search.boundingBox())!, (await options.boundingBox())!];
    expect(Math.round(right.x - (left.x + left.width))).toBe(1);
    expect([left.width, left.height, right.width, right.height].map(Math.round)).toEqual([32, 32, 24, 32]);

    await options.click();
    await expect(menu).toBeVisible();
    await expect(clear).toBeDisabled();
    await expect(save).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();

    // Typed and not applied yet: it can already be saved.
    const total = await root.locator('tbody tr').count();
    await name.fill('Nguyễn');
    await options.click();
    await save.click();
    await expect(menu).toBeHidden();
    const dialog = page.locator('mat-dialog-container');
    await dialog.locator('textarea').fill('Họ Nguyễn');
    await dialog.locator('[data-confirm-accept] button').click();
    await expect(dialog).toBeHidden();
    expect(await page.evaluate(key => localStorage.getItem(key), STORAGE)).toContain('Nguyễn');

    await options.click();
    await expect(saved).toContainText('Họ Nguyễn');
    await saved.hover();
    const color = (target: Locator) => target.evaluate(node => getComputedStyle(node).color);
    const red = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement('i'));
      probe.style.color = 'var(--sd-error)';
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    });
    expect(await color(remove)).toBe(red);
    expect(await color(clear)).not.toBe(red);

    await clear.click();
    await expect(menu).toBeHidden();
    await expect(name).toHaveValue('');
    await expect(root.locator('tbody tr')).toHaveCount(total);

    await options.click();
    await saved.click();
    await expect(name).toHaveValue('Nguyễn');
    await expect(root.locator('tbody tr')).not.toHaveCount(total);
  });

  test('the keyboard opens the menu, walks it, deletes a saved filter and closes it', async ({ page }) => {
    await page.addInitScript(
      ([key, value]) => localStorage.setItem(key, value),
      [STORAGE, JSON.stringify([{ id: 'a', name: 'Họ Trần', value: JSON.stringify({ e: { name: 'Trần' } }) }])]
    );
    const root = await open(page, 'example-external-filters');
    const { options, name, menu, clear, saved, remove, save } = parts(page, root);
    await name.fill('Lê');

    await options.focus();
    await page.keyboard.press('Enter');
    await expect(options).toHaveAttribute('aria-expanded', 'true');
    await expect(clear).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(saved).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(remove).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('End');
    await expect(save).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Delete');
    await expect(saved).toHaveCount(0);
    await expect(menu).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(options).toBeFocused();
    await expect(options).toHaveAttribute('aria-expanded', 'false');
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

  test('an external filter onChange runs on Áp dụng, not while the draft is edited, and not after Huỷ', async ({ page }) => {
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
