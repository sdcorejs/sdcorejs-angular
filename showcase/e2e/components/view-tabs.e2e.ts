import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { axe } from './schedule.support';

// E2E of sd-view-tabs on its Showcase page (issue 184: VTB-E-01…05, VTB-A-01/02, pictures VTB-V-01/02).

const PAGE = '/v/latest/components/view-tabs/examples';
const SECTIONS = {
  orders: 'hang-doi-don-hang',
  counts: 'so-dem-tai-va-loi',
  offline: 'store-loi',
  pill: 'dang-pill-trong-khung-hep',
  many: '50-che-do-xem',
} as const;
type Section = keyof typeof SECTIONS;
const AUTO_IDS: Record<Section, string> = { orders: 'orders', counts: 'counts', offline: 'offline', pill: 'pill', many: 'many' };
const LEGACY_STORAGE_KEY = 'sd-view-tabs:views:showcase-orders';

// why: Playwright loads the e2e files as CommonJS here, so __dirname instead of import.meta.url.
const SHOTS = resolve(__dirname, '../../../.sdcorejs/handoff/issue-184');

/** Pictures of the handoff, written by the Bangkok project only (the UTC run would only repeat them). */
async function shot(target: Locator, name: string, margin = 8): Promise<void> {
  if (test.info().project.name !== 'asia-bangkok') return;
  mkdirSync(SHOTS, { recursive: true });
  const page = target.page();
  const box = (await target.boundingBox())!;
  const viewport = page.viewportSize()!;
  const x = Math.max(0, box.x - margin);
  const y = Math.max(0, box.y - margin);
  const clip = { x, y, width: Math.min(viewport.width - x, box.width + 2 * margin), height: box.height + 2 * margin };
  await page.screenshot({ path: resolve(SHOTS, `${name}.png`), animations: 'disabled', clip });
}

const preview = (page: Page, section: Section): Locator => page.locator(`[id="components-view-tabs-example-${SECTIONS[section]}-preview"]`);
/** A part of a view-tabs by the suffix of its data-autoid, e.g. `orders-save-as`. */
const part = (page: Page, suffix: string): Locator => page.locator(`[data-autoid="components-view-tabs-${suffix}"]`);
const selectedTab = (root: Locator): Locator => root.getByRole('tab', { selected: true });

/** Opens one example and waits until it shows its tabs (each section is created when it scrolls into view). */
async function open(page: Page, section: Section, theme: 'light' | 'dark' = 'light'): Promise<Locator> {
  await page.goto(PAGE, { waitUntil: 'domcontentloaded' });
  if (theme === 'dark') await page.evaluate(() => document.documentElement.setAttribute('data-sd-theme', 'dark'));
  const box = preview(page, section);
  await box.scrollIntoViewIfNeeded();
  await expect(box.locator('demo-section')).toBeVisible();
  const hideCode = page.locator(`[id="components-view-tabs-example-${SECTIONS[section]}"]`).getByRole('button', { name: 'Hide code' });
  if (await hideCode.isVisible()) await hideCode.click();
  const root = part(page, AUTO_IDS[section]);
  await root.scrollIntoViewIfNeeded();
  await expect(root.getByRole('tab').first()).toBeVisible();
  return root;
}

/** The text of every row of the orders table. */
const rows = async (page: Page): Promise<string[]> =>
  (await preview(page, 'orders').locator('sd-table tbody tr').allInnerTexts()).filter(text => text.trim() !== '');

/** Picks a value in a column filter of the orders table, the way a user does. */
async function pickColumnFilter(page: Page, field: 'status' | 'carrier', label: string): Promise<void> {
  const control = preview(page, 'orders').locator(`[data-autoid$="-inline-${field}"]`).first();
  await control.click();
  await page.getByRole('option', { name: label, exact: true }).click();
  await page.keyboard.press('Escape');
}

async function draftView(page: Page, carrier: string, name: string): Promise<Locator> {
  await open(page, 'orders');
  await pickColumnFilter(page, 'carrier', carrier);
  await part(page, 'orders-save-as').locator('button').click();
  const dialog = part(page, 'orders-dialog');
  await dialog.getByRole('textbox').fill(name);
  return dialog;
}

async function expectSavedViewAfterReload(page: Page, name: RegExp): Promise<void> {
  await open(page, 'orders');
  await part(page, 'orders-more').locator('button').click();
  await expect(page.getByRole('menuitem', { name })).toHaveCount(1);
}

function logErrors(page: Page): void {
  page.on('pageerror', error => console.log(`PAGEERROR ${error.message}`));
  page.on('console', message => {
    if (message.type() === 'error') console.log(`CONSOLEERROR ${message.text()}`);
  });
}

test.describe('sd-view-tabs', () => {
  test.beforeEach(async ({ page }) => {
    logErrors(page);
    await page.setViewportSize({ width: 1440, height: 1000 });
  });

  test('[VTB-E-01] opening Đang giao filters the table; editing a column filter shows Filters changed', async ({ page }) => {
    const root = await open(page, 'orders');
    await expect(selectedTab(root)).toHaveAccessibleName(/^Chờ xử lý/);
    await expect.poll(async () => (await rows(page)).every(row => row.includes('Chờ xử lý'))).toBe(true);

    await root.getByRole('tab', { name: /^Đang giao/ }).click();
    await expect(selectedTab(root)).toHaveAccessibleName(/^Đang giao/);
    await expect.poll(async () => (await rows(page)).length).toBeGreaterThan(0);
    await expect.poll(async () => (await rows(page)).every(row => row.includes('Đang giao'))).toBe(true);
    await expect(part(page, 'orders-modified')).toHaveCount(0);

    await pickColumnFilter(page, 'carrier', 'Xe nội bộ');
    await expect(part(page, 'orders-modified')).toBeVisible();
    await expect(part(page, 'orders-modified')).toContainText('Đã sửa bộ lọc');
    await expect.poll(async () => (await rows(page)).every(row => row.includes('Đang giao') && row.includes('Xe nội bộ'))).toBe(true);
    // The table is the tab panel of the open tab.
    const panel = preview(page, 'orders').getByRole('tabpanel');
    await expect(panel).toHaveAttribute('aria-labelledby', (await selectedTab(root).getAttribute('id'))!);
  });

  test('[VTB-E-02] Save as new adds the view; the failing store shows an alert in the dialog', async ({ page }) => {
    test.setTimeout(120_000);
    const root = await open(page, 'orders');
    await pickColumnFilter(page, 'carrier', 'Bưu cục');
    await expect(part(page, 'orders-modified')).toBeVisible();
    await part(page, 'orders-save-as').locator('button').click();
    const dialog = part(page, 'orders-dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('textbox').fill('Chờ xử lý qua bưu cục');
    await part(page, 'orders-dialog-submit').locator('button').click();
    await expect(dialog).toHaveCount(0);
    await expect(selectedTab(root)).toHaveAccessibleName(/^Chờ xử lý qua bưu cục/);
    await expect(part(page, 'orders-modified')).toHaveCount(0);
    await expectSavedViewAfterReload(page, /^Chờ xử lý qua bưu cục,/);

    const offline = await open(page, 'offline');
    await expect(part(page, 'offline-load-error')).toContainText('Không tải được chế độ xem đã lưu.');
    await expect(offline.getByRole('tab')).toHaveCount(3);
    await part(page, 'offline-save-as').locator('button').click();
    const failing = part(page, 'offline-dialog');
    await failing.getByRole('textbox').fill('Bưu cục chờ xử lý');
    await part(page, 'offline-dialog-submit').locator('button').click();
    await expect(failing.getByRole('alert')).toContainText('Không lưu được "Bưu cục chờ xử lý".');
    await expect(failing).toBeVisible();
    await expect(preview(page, 'offline')).toContainText('sdStoreError · save · 503 Service Unavailable');
  });

  test('[Core review] blocked browser storage keeps the draft and reports the failed save', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'indexedDB', {
        get: () => {
          throw new DOMException('Blocked storage', 'SecurityError');
        },
      });
    });
    const dialog = await draftView(page, 'Bưu cục', 'Đơn cần lưu');
    await part(page, 'orders-dialog-submit').locator('button').click();

    await expect(dialog.getByRole('alert')).toContainText('Không lưu được "Đơn cần lưu"');
    await expect(dialog.getByRole('textbox')).toHaveValue('Đơn cần lưu');
    await expect(part(page, 'orders').getByRole('tab', { selected: true, includeHidden: true })).toHaveAttribute('data-view-id', 'pending');
  });

  test('[Core review] an open draft rejects a name already saved in another tab', async ({ page, context }) => {
    test.setTimeout(120_000);
    const other = await context.newPage();
    await other.setViewportSize({ width: 1440, height: 1000 });
    const first = await draftView(page, 'Bưu cục', 'Đơn ca sáng');
    const second = await draftView(other, 'Xe nội bộ', 'đơn ca sáng');

    await part(page, 'orders-dialog-submit').locator('button').click();
    await expect(first).toBeHidden();
    await part(other, 'orders-dialog-submit').locator('button').click();
    await expect(second.getByText('Tên "đơn ca sáng" đã có. Đổi tên rồi lưu lại.')).toBeVisible();
    await expectSavedViewAfterReload(other, /^Đơn ca sáng,/);
  });

  test('only one of two simultaneous View Tabs saves with the same name succeeds', async ({ page, context }) => {
    test.setTimeout(120_000);
    // Reproduce lagging storage snapshots in both renderers. IndexedDB and all other browser storage use their real APIs.
    await context.addInitScript(key => {
      const getItem = Storage.prototype.getItem;
      Storage.prototype.getItem = function (name: string): string | null {
        return name === key && this === window.localStorage ? null : getItem.call(this, name);
      };
    }, LEGACY_STORAGE_KEY);
    const other = await context.newPage();
    await other.setViewportSize({ width: 1440, height: 1000 });
    const first = await draftView(page, 'Bưu cục', 'Đơn đồng thời');
    const second = await draftView(other, 'Xe nội bộ', 'đơn đồng thời');

    await Promise.all([
      part(page, 'orders-dialog-submit').locator('button').click(),
      part(other, 'orders-dialog-submit').locator('button').click(),
    ]);

    await expect.poll(async () => [await first.isVisible(), await second.isVisible()].filter(Boolean)).toHaveLength(1);
    const firstRejected = await first.isVisible();
    const rejected = firstRejected ? first : second;
    const winner = firstRejected ? other : page;
    const winningName = new RegExp(firstRejected ? '^đơn đồng thời,' : '^Đơn đồng thời,');
    await expect(rejected.getByText(/Tên "đơn đồng thời" đã có\. Đổi tên rồi lưu lại\./i)).toBeVisible();
    await expect(rejected.getByRole('textbox')).toHaveValue(firstRejected ? 'Đơn đồng thời' : 'đơn đồng thời');
    await expect(selectedTab(part(winner, 'orders'))).toHaveAccessibleName(winningName);

    await open(page, 'orders');
    await part(page, 'orders-more').locator('button').click();
    const persisted = page.getByRole('menuitem', { name: /^đơn đồng thời,/i });
    await expect(persisted).toHaveCount(1);
    await expect(persisted).toHaveAccessibleName(winningName);
  });

  test('[Core review] Tab saves a renamed view and continues to the next control', async ({ page }) => {
    await page.addInitScript(key => {
      localStorage.setItem(key, JSON.stringify([{ id: 'mine', label: 'Đơn gấp', query: { filters: [] }, scope: 'personal' }]));
    }, LEGACY_STORAGE_KEY);
    const root = await open(page, 'orders');
    const more = part(page, 'orders-more').locator('button');
    await more.click();
    await page.getByRole('menuitem', { name: /^Đơn gấp/ }).click();
    const mine = root.getByRole('tab', { name: /^Đơn gấp/ });
    await expect(mine).toBeFocused();
    await mine.press('F2');
    const rename = part(page, 'orders-rename');
    await rename.fill('Đơn gấp ca sáng');
    await rename.press('Tab');

    await expect(more).toBeFocused();
    await expect(selectedTab(root)).toHaveAccessibleName(/^Đơn gấp ca sáng/);
  });

  test('[VTB-E-03] keyboard only: open a hidden view from More, F2 renames, Delete removes, Undo restores', async ({ page }) => {
    test.setTimeout(120_000);
    await page.addInitScript(key => {
      if (localStorage.getItem(key)) return;
      const query = { filters: [{ field: 'carrier', operator: 'EQUAL', data: 'internal' }] };
      localStorage.setItem(key, JSON.stringify([{ id: 'mine', label: 'Đơn gấp', query, scope: 'personal' }]));
    }, LEGACY_STORAGE_KEY);
    const root = await open(page, 'orders');
    await selectedTab(root).focus();
    await page.keyboard.press('Tab');
    const more = part(page, 'orders-more').locator('button');
    await expect(more).toBeFocused();
    await expect(more).toHaveAttribute('aria-haspopup', 'menu');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem').first()).toBeVisible();
    await page.keyboard.press('End');
    await expect(page.getByRole('menuitem', { name: /Đơn gấp/ })).toBeFocused();
    await page.keyboard.press('Enter');
    const mine = root.getByRole('tab', { name: /^Đơn gấp/ });
    await expect(mine).toBeFocused();
    await expect(mine).toHaveAttribute('aria-selected', 'true');

    await page.keyboard.press('F2');
    const rename = part(page, 'orders-rename');
    await expect(rename).toBeFocused();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type('Đơn gấp ca sáng');
    await page.keyboard.press('Enter');
    await expect(root.getByRole('tab', { name: /^Đơn gấp ca sáng/ })).toBeFocused();

    await page.keyboard.press('Delete');
    const confirm = page.getByRole('button', { name: 'Xoá chế độ xem', exact: true });
    // Material focuses Cancel after opening. Start from that focus before moving to the destructive action.
    await expect(page.getByRole('dialog').locator('[data-confirm-cancel] button')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(confirm).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(confirm).toHaveCount(0);
    await expect(root.getByRole('tab', { name: /^Đơn gấp ca sáng/ })).toHaveCount(0);
    await expect(selectedTab(root)).toHaveAccessibleName(/^Chờ xử lý/);
    const undo = page.getByRole('button', { name: 'Hoàn tác', exact: true });
    await undo.focus();
    await page.keyboard.press('Enter');
    await expect(selectedTab(root)).toHaveAccessibleName(/^Đơn gấp ca sáng/);
    // A system view has neither rename nor delete.
    await root.getByRole('tab', { name: /^Đang giao/ }).click();
    await page.keyboard.press('F2');
    await expect(part(page, 'orders-rename')).toHaveCount(0);
    await expect(part(page, 'orders-actions')).toHaveCount(0);
    await expectSavedViewAfterReload(page, /^Đơn gấp ca sáng,/);
  });

  test('[VTB-A-01] axe: no serious or critical violation at 1440 and 390, light and dark', async ({ page }) => {
    for (const width of [1440, 390]) {
      for (const theme of ['light', 'dark'] as const) {
        await page.setViewportSize({ width, height: 1000 });
        // why: scoped to sd-view-tabs; the inline column filters of the sd-table below it are out of scope here.
        await axe(page, await open(page, 'orders', theme));
        const counts = await open(page, 'counts', theme);
        await expect(counts.locator('.sd-view-tabs__count[data-state="error"]')).toHaveCount(1);
        await axe(page, preview(page, 'counts'));
        await axe(page, await open(page, 'offline', theme));
        await open(page, 'pill', theme);
        await axe(page, preview(page, 'pill'));
      }
    }
  });

  test('[VTB-A-02] axe with the save dialog open and with the More menu open', async ({ page }) => {
    const root = await open(page, 'orders');
    await pickColumnFilter(page, 'carrier', 'Bưu cục');
    await part(page, 'orders-save-as').locator('button').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await axe(page, dialog);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);

    await part(page, 'orders-more').locator('button').click();
    const menu = page.getByRole('menu');
    await expect(menu).toBeVisible();
    await axe(page, menu);
    await axe(page, root);
  });

  test('[VTB-E-05] 50 views: resize 1440 → 390 → 1440 without a long task over the budget', async ({ page }) => {
    const root = await open(page, 'many');
    await page.evaluate(() => {
      window.__long = [];
      new PerformanceObserver(list => list.getEntries().forEach(entry => window.__long.push(entry.duration))).observe({
        type: 'longtask',
      });
    });
    const started = Date.now();
    for (const width of [390, 1440, 390, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await expect.poll(() => inStrip(selectedTab(root))).toBe(true);
    }
    const elapsed = Date.now() - started;
    const long = await page.evaluate(() => window.__long);
    const max = Math.max(0, ...long);
    const summary = `50 views, 4 resizes in ${elapsed} ms; long tasks ${long.length}, max ${Math.round(max)} ms`;
    test.info().annotations.push({ type: 'VTB-E-05', description: summary });
    console.log(`VTB-E-05 ${summary}`);
    await expect(part(page, 'many-more')).toContainText(/Thêm \(\d+\)/);
    expect(max).toBeLessThan(200);
  });

  test('[VTB-V-01] pictures at 1440, light and dark', async ({ page }) => {
    await shoot(page, 1440);
  });
});

test.describe('sd-view-tabs at 390px', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test.beforeEach(({ page }) => logErrors(page));

  test('[VTB-E-04] the strip scrolls sideways, the open tab stays in sight, the page does not overflow', async ({ page }) => {
    const root = await open(page, 'orders');
    await expect(root).toHaveClass(/sd-view-tabs--narrow/);
    const last = root.getByRole('tab').last();
    await last.tap();
    await expect(last).toHaveAttribute('aria-selected', 'true');
    await expect.poll(() => inStrip(last)).toBe(true);
    const strip = await root.locator('.sd-view-tabs__scroller').evaluate(element => ({
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
      scrollLeft: element.scrollLeft,
    }));
    expect(strip.scrollWidth).toBeGreaterThan(strip.clientWidth);
    expect(strip.scrollLeft).toBeGreaterThan(0);
    const document_ = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(document_.scrollWidth).toBeLessThanOrEqual(document_.clientWidth);

    // The actions of an open view of your own sit in the "⋮" button.
    const pill = await open(page, 'pill');
    await expect(pill).toHaveClass(/sd-view-tabs--narrow/);
    await expect(part(page, 'pill-actions')).toBeVisible();
    await expect(part(page, 'pill-save-as')).toHaveCount(0);
  });

  test('[VTB-V-02] pictures at 390, light and dark', async ({ page }) => {
    await shoot(page, 390);
  });
});

/** Whether `tab` lies inside the visible part of its scrolling strip. */
function inStrip(tab: Locator): Promise<boolean> {
  return tab.evaluate(element => {
    const strip = element.closest('.sd-view-tabs__scroller')!.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    return box.left >= strip.left - 1 && box.right <= strip.right + 1;
  });
}

/** VTB-V-01/02: every state of the ticket, light then dark. */
async function shoot(page: Page, width: number): Promise<void> {
  const wide = width > 600;
  for (const theme of ['light', 'dark'] as const) {
    const name = (state: string): string => `${state}-${width}-${theme}`;

    // Orders: default (no view of your own yet: the empty note), hover, focus, More, Filters changed.
    const root = await open(page, 'orders', theme);
    await expect(root.locator('.sd-view-tabs__count[data-state="loading"]')).toHaveCount(0);
    await expect(part(page, 'orders-empty')).toBeVisible();
    await shot(root, name('default-empty'));
    if (wide) {
      await root.getByRole('tab', { name: /^Đang soạn hàng/ }).hover();
      await shot(root, name('hover'));
      await page.mouse.move(0, 0);
    }
    await selectedTab(root).focus();
    await page.keyboard.press('ArrowRight');
    await shot(root, name('focus'));
    await part(page, 'orders-more').locator('button').click();
    await expect(page.getByRole('menu')).toBeVisible();
    await shot(page.getByRole('menu'), name('more-menu'));
    await page.keyboard.press('Escape');
    if (wide) {
      await pickColumnFilter(page, 'carrier', 'Bưu cục');
      await expect(part(page, 'orders-modified')).toBeVisible();
      await shot(root, name('modified'));
    }

    // Counts: error, then loading.
    const counts = await open(page, 'counts', theme);
    await expect(counts.locator('.sd-view-tabs__count[data-state="error"]')).toHaveCount(1);
    await shot(counts, name('count-error'));
    await page.locator('[data-autoid="components-button-view-tabs-counts-hold"]').first().click();
    // Numbers stay until new ones arrive; a view without one (the failed count) shows ··· while the backend hangs.
    await expect(counts.locator('.sd-view-tabs__count[data-state="loading"]').first()).toBeVisible();
    await shot(counts, name('count-loading'));

    // Failing store: the load error and Filters changed, the dialog with a missing name, then the save error.
    const offline = await open(page, 'offline', theme);
    await expect(part(page, 'offline-load-error')).toBeVisible();
    await shot(offline, name(wide ? 'store-load-error' : 'store-load-error-modified'));
    if (wide) {
      await part(page, 'offline-save-as').locator('button').click();
    } else {
      await part(page, 'offline-actions').locator('button').click();
      await expect(page.getByRole('menu')).toBeVisible();
      await shot(page.getByRole('menu'), name('actions-menu'));
      await page.getByRole('menuitem', { name: 'Lưu thành mới…' }).click();
    }
    const dialog = part(page, 'offline-dialog');
    await expect(dialog).toBeVisible();
    await part(page, 'offline-dialog-submit').locator('button').click();
    await expect(dialog).toContainText('Nhập tên chế độ xem');
    await shot(page.getByRole('dialog'), name('dialog'), 0);
    await dialog.getByRole('textbox').fill('Bưu cục chờ xử lý');
    // why: sd-button throttles clicks for 300ms.
    await page.waitForTimeout(350);
    await part(page, 'offline-dialog-submit').locator('button').click();
    await expect(dialog.getByRole('alert')).toBeVisible();
    await shot(page.getByRole('dialog'), name('dialog-save-error'), 0);
    await part(page, 'offline-dialog-cancel').locator('button').click();
    await expect(dialog).toHaveCount(0);

    // Pill in a narrow frame, with a disabled view and its reason.
    const pill = await open(page, 'pill', theme);
    await shot(pill, name('pill'));
    const locked = pill.getByRole('tab', { name: /^Kiểm kê/ });
    await expect(locked).toHaveAttribute('aria-disabled', 'true');
    await locked.hover();
    // MatTooltip: the bubble is aria-hidden; the reason reaches assistive technology through aria-describedby.
    await expect(page.locator('mat-tooltip-component')).toContainText('Chỉ trưởng ca được mở kiểm kê');
    await expect(locked).toHaveAccessibleDescription('Chỉ trưởng ca được mở kiểm kê');
    await shot(pill, name('disabled'), 48);
  }
}
