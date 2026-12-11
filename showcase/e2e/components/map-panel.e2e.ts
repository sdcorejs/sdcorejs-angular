import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { axe, button } from './schedule.support';

// E2E of sd-map-panel on its Showcase page (issue 182: MP-E-01, MP-E-02, MP-E-03, MP-V-01). Every example uses the
// fake adapter of the page (an SVG it draws itself) and fictional data: no map engine, no tile, no key.

// why: Playwright loads the e2e files as CommonJS here, so __dirname instead of import.meta.url.
const EVIDENCE = resolve(__dirname, '../../..', '.sdcorejs/handoff/issue-182');
const PAGE = '/v/latest/components/map-panel/examples';
const SECTIONS = { fleet: 'van-tai', states: 'trang-thai-ban-do', empty: 'danh-sach-rong', narrow: 'bo-cuc-hep', large: '500-muc' } as const;
type Section = keyof typeof SECTIONS;
type Theme = 'light' | 'dark';
const THEMES: readonly Theme[] = ['light', 'dark'];
/** Width of the frame for the wide layout: the docs column leaves ~760px at 1440, under the 900px breakpoint. */
const WIDE = 1200;

// MP-E-02: every request of every test goes to the Showcase itself (or is data:/blob:).
let requests: string[] = [];
test.beforeEach(async ({ page }) => {
  requests = [];
  page.on('request', request => requests.push(request.url()));
});
test.afterEach(async ({}, testInfo) => {
  const outside = requests.filter(url => !allowed(url));
  const origins = [...new Set(requests.map(url => (url.startsWith('data:') || url.startsWith('blob:') ? url.slice(0, 5) : new URL(url).origin)))];
  await testInfo.attach('network-log', { body: requests.join('\n'), contentType: 'text/plain' });
  console.log(`[MP-E-02] ${testInfo.title}: ${requests.length} requests, origins ${origins.join(', ')}, outside localhost ${outside.length}`);
  expect(outside, 'requests outside localhost').toEqual([]);
});

function allowed(url: string): boolean {
  if (url.startsWith('data:') || url.startsWith('blob:')) return true;
  const parsed = new URL(url);
  return (parsed.protocol === 'http:' || parsed.protocol === 'ws:') && parsed.hostname === 'localhost';
}

/** Screenshots into `.sdcorejs/handoff/issue-182/`, written by the Bangkok project only. */
async function shot(target: Locator, name: string): Promise<void> {
  if (test.info().project.name !== 'asia-bangkok') return;
  mkdirSync(EVIDENCE, { recursive: true });
  await target.screenshot({ path: resolve(EVIDENCE, `${name}.png`), animations: 'disabled' });
}

async function load(page: Page, width: number, theme: Theme): Promise<void> {
  await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
  await page.goto(PAGE);
  await page.evaluate(value => {
    document.documentElement.setAttribute('data-sd-theme', value);
    document.documentElement.style.scrollBehavior = 'auto';
  }, theme);
}

/** The panel of one example; the section renders when it scrolls into view. */
async function panel(page: Page, section: Section, autoId: string): Promise<Locator> {
  const preview = page.locator(`[id="components-map-panel-example-${SECTIONS[section]}-preview"]`);
  await preview.scrollIntoViewIfNeeded();
  await expect(preview.locator('demo-section')).toBeVisible();
  const root = preview.locator(`[data-autoid="components-map-panel-${autoId}"]`);
  await root.scrollIntoViewIfNeeded();
  await expect(root).toBeVisible();
  return root;
}

/** Pins the box of an example to the top left of the viewport, `width` wide, so the panel gets its wide layout. */
async function frame(root: Locator, width = WIDE): Promise<void> {
  await root.evaluate((element, size) => {
    const box = element.closest<HTMLElement>('.map-example')!;
    Object.assign(box.style, {
      position: 'fixed',
      top: '0',
      left: '0',
      zIndex: '10000',
      width: `${size}px`,
      maxWidth: 'none',
      padding: '16px',
      boxSizing: 'border-box',
      background: 'var(--sd-surface)',
    });
  }, width);
  // The attribute is only set while narrow.
  await expect(root).not.toHaveAttribute('data-narrow', 'true');
}

const option = (root: Locator, title: string): Locator => root.getByRole('option', { name: new RegExp(title) });
const marker = (root: Locator, id: string): Locator => root.locator(`svg[data-fake-map] [data-marker-id="${id}"] circle`).last();

async function noHorizontalScroll(page: Page): Promise<void> {
  const { scroll, client } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(scroll, 'page scroll width').toBeLessThanOrEqual(client);
}

for (const theme of THEMES) {
  test.describe(`sd-map-panel · ${theme}`, () => {
    test(`[MP-E-01] axe on every example at 1440 and 390 · ${theme}`, async ({ page }) => {
      for (const width of [1440, 390]) {
        await load(page, width, theme);
        for (const [section, autoId] of [
          ['fleet', 'fleet'],
          ['states', 'states'],
          ['empty', 'empty'],
          ['narrow', 'narrow'],
          ['large', 'large'],
        ] as const) {
          const root = await panel(page, section, autoId);
          await axe(page, root);
        }
        if (width === 390) await noHorizontalScroll(page);
      }
    });

    test(`[MP-V-01] wide fleet: default, hover, focus, selected with its card · ${theme}`, async ({ page }) => {
      await load(page, 1440, theme);
      const root = await panel(page, 'fleet', 'fleet');
      await frame(root);
      await expect(root).toHaveAttribute('data-map-status', 'ready');
      await expect(root.locator('svg[data-fake-map] [data-marker-id]')).toHaveCount(14);
      await expect(root.locator('svg[data-fake-map] [data-stale="true"]')).toHaveCount(2);
      await expect(root.getByRole('region', { name: 'Bản đồ, 14 mục có vị trí' })).toBeVisible();
      await expect(root.locator('.sd-map-panel__summary')).toContainText('1 chưa có vị trí');
      await axe(page, root);
      await shot(root, `1440-${theme}-default`);

      // Hover: the marker of the hovered item gets a ring (highlight), the list does not change.
      await option(root, 'Xe 02').hover();
      await expect(root.locator('svg[data-fake-map] [data-marker-id="xe-02"] circle')).toHaveCount(2);
      await shot(root, `1440-${theme}-hover`);
      await page.mouse.move(1430, 890);
      await expect(root.locator('svg[data-fake-map] [data-marker-id="xe-02"] circle')).toHaveCount(1);

      // Focus: Tab from the toolbar lands on the active option.
      await root.getByRole('textbox', { name: 'Tìm theo tên' }).focus();
      await page.keyboard.press('Tab');
      await expect(option(root, 'Xe 01')).toBeFocused();
      await shot(root, `1440-${theme}-focus`);

      // Enter selects: the card opens, the focus stays on the option, sdSelect says "list".
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      await expect(option(root, 'Xe 02')).toHaveAttribute('aria-selected', 'true');
      await expect(option(root, 'Xe 02')).toBeFocused();
      await expect(root.locator('.sd-map-panel__detail')).toBeVisible();
      await expect(page.locator('[data-select-log]')).toContainText('Xe 02 (từ danh sách)');
      await axe(page, root);
      await shot(root, `1440-${theme}-selected`);

      // A marker click selects in the list and leaves the focus where it was.
      await marker(root, 'xe-05').click();
      await expect(option(root, 'Xe 05')).toHaveAttribute('aria-selected', 'true');
      await expect(page.locator('[data-select-log]')).toContainText('Xe 05 (từ bản đồ)');
      // The live region is the last child of the host, after the panel section.
      await expect(root.locator('xpath=..').locator('.sd-map-panel__sr-only[role="status"]')).toHaveText('Đã chọn Xe 05');

      // Esc twice: closes the card, then clears the selection.
      await option(root, 'Xe 05').focus();
      await page.keyboard.press('Escape');
      await expect(root.locator('.sd-map-panel__detail')).toHaveCount(0);
      await expect(option(root, 'Xe 05')).toHaveAttribute('aria-selected', 'true');
      await page.keyboard.press('Escape');
      await expect(root.locator('[role="option"][aria-selected="true"]')).toHaveCount(0);
    });

    test(`[MP-V-01] wide map states: off, loading, error and retry · ${theme}`, async ({ page }) => {
      await load(page, 1440, theme);
      const root = await panel(page, 'states', 'states');
      await frame(root);
      await expect(root).toHaveAttribute('data-map-status', 'ready');
      const preview = page.locator(`[id="components-map-panel-example-${SECTIONS.states}-preview"]`);
      const choose = (label: string): Promise<void> => preview.getByRole('radio', { name: label }).click();

      await choose('Tắt');
      await expect(root).toHaveAttribute('data-map-status', 'disabled');
      await expect(root).toContainText('Bản đồ chưa bật cho môi trường này. Danh sách vẫn dùng đầy đủ.');
      await axe(page, root);
      await shot(root, `1440-${theme}-off`);

      await choose('Đang tải');
      await expect(root).toHaveAttribute('data-map-status', 'loading');
      await expect(root).toContainText('Đang tải bản đồ…');
      // The list still selects while the map loads.
      await option(root, 'Xe 02').click();
      await expect(option(root, 'Xe 02')).toHaveAttribute('aria-selected', 'true');
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
      await axe(page, root);
      await shot(root, `1440-${theme}-loading`);

      await choose('Lỗi');
      await expect(root).toHaveAttribute('data-map-status', 'error');
      await expect(root).toContainText('Không tải được bản đồ. Danh sách vẫn dùng được.');
      await expect(page.locator('[data-error-log]')).toHaveText('sdMapError: 1');
      await axe(page, root);
      await shot(root, `1440-${theme}-error`);

      await root.getByRole('button', { name: 'Thử lại' }).click();
      await expect(root).toHaveAttribute('data-map-status', 'ready');
      await expect(root.locator('svg[data-fake-map] [data-marker-id]')).toHaveCount(5);
    });

    test(`[MP-V-01] wide empty list · ${theme}`, async ({ page }) => {
      await load(page, 1440, theme);
      const root = await panel(page, 'empty', 'empty');
      await frame(root);
      await expect(root).toHaveAttribute('data-map-status', 'ready');
      await expect(root.locator('[role="option"]')).toHaveCount(0);
      await expect(root.locator('svg[data-fake-map] [data-marker-id]')).toHaveCount(0);
      await axe(page, root);
      await shot(root, `1440-${theme}-empty`);
    });

    test(`[MP-V-01] 390px: the list, then the map with its bottom sheet · ${theme}`, async ({ page }) => {
      await load(page, 390, theme);
      const root = await panel(page, 'fleet', 'fleet');
      await expect(root).toHaveAttribute('data-narrow', 'true');
      await expect(root).toHaveAttribute('data-map-status', 'idle');
      const list = root.getByRole('radio', { name: 'Danh sách' });
      const map = root.getByRole('radio', { name: 'Bản đồ' });
      // AC-07: the switch (the segmented track) is at least 44px high.
      expect((await root.locator('.sd-map-panel__switch [role="radiogroup"]').boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await expect(list).toHaveAttribute('aria-checked', 'true');
      await noHorizontalScroll(page);
      await shot(root, `390-${theme}-list`);

      await map.click();
      await expect(root).toHaveAttribute('data-map-status', 'ready');
      await expect(root.getByRole('listbox')).toBeHidden();
      await marker(root, 'xe-01').click();
      const sheet = root.locator('.sd-map-panel__detail');
      await expect(sheet).toBeVisible();
      await expect(sheet).toHaveClass(/--sheet/);
      await noHorizontalScroll(page);
      await axe(page, root);
      await shot(root, `390-${theme}-map-sheet`);
    });
  });
}

test('[Core review] Escape returns focus to the visible Map switch on mobile', async ({ page }) => {
  await load(page, 390, 'light');
  const root = await panel(page, 'fleet', 'fleet');
  const map = root.getByRole('radio', { name: 'Bản đồ' });
  await map.click();
  await expect(root).toHaveAttribute('data-map-status', 'ready');
  await marker(root, 'xe-01').click();
  const detail = root.locator('.sd-map-panel__detail');
  await detail.getByRole('button', { name: 'Đóng' }).focus();
  await page.keyboard.press('Escape');

  await expect(detail).toBeHidden();
  await expect(map).toBeFocused();
  await marker(root, 'xe-01').click();
  await detail.getByRole('button', { name: 'Đóng' }).click();
  await expect(map).toBeFocused();
});

test('[MP-E-03] measures the render of 500 items', async ({ page }) => {
  await load(page, 1440, 'light');
  const root = await panel(page, 'large', 'large');
  await frame(root);
  await expect(root).toHaveAttribute('data-map-status', 'ready');
  await button(page, 'map-load-500').click();
  const time = page.locator('[data-render-time]');
  await expect(time).toContainText('Render 500 mục');
  await expect(root.locator('[role="option"]')).toHaveCount(500);
  await expect(root.locator('svg[data-fake-map] [data-marker-id]')).toHaveCount(490);
  const text = (await time.textContent())!.trim();
  test.info().annotations.push({ type: 'MP-E-03', description: text });
  console.log(`[MP-E-03] ${test.info().project.name}: ${text}`);
});
