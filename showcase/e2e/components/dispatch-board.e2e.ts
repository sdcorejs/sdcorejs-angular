import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { axe, button, cycle } from './schedule.support';

// E2E of sd-dispatch-board on its Showcase page (issue #181). The data is the fictional depots, vehicles and orders of
// the demo; the clock is pinned to Monday 09/11/2026 10:40, the day of the demo.

const PAGE = '/v/latest/components/dispatch-board/examples';
const NOW = new Date('2026-11-09T10:40:00+07:00');
const SECTIONS = { vehicles: 'dieu-phoi-xe-giao-hang', paged: 'hang-cho-nap-theo-trang' } as const;
type Section = keyof typeof SECTIONS;
type Theme = 'light' | 'dark';

// why: Playwright loads the e2e files as CommonJS here, so __dirname instead of import.meta.url.
const SHOTS = resolve(__dirname, '../../../.sdcorejs/handoff/issue-181');
/** Pictures of the handoff, written by the Bangkok project only (the zone labels stay GMT+7). */
const writes = (): boolean => test.info().project.name === 'asia-bangkok';

async function shot(target: Locator, name: string): Promise<void> {
  if (!writes()) return;
  mkdirSync(SHOTS, { recursive: true });
  await target.screenshot({ path: resolve(SHOTS, `${name}.png`), animations: 'disabled' });
}

/** A picture of `target` with a margin, so a focus ring drawn outside it is in it. */
async function shotAround(page: Page, target: Locator, name: string, margin = 12): Promise<void> {
  if (!writes()) return;
  mkdirSync(SHOTS, { recursive: true });
  const box = (await target.boundingBox())!;
  const clip = {
    x: Math.max(0, box.x - margin),
    y: Math.max(0, box.y - margin),
    width: box.width + 2 * margin,
    height: box.height + 2 * margin,
  };
  await page.screenshot({ path: resolve(SHOTS, `${name}.png`), animations: 'disabled', clip });
}

async function setTheme(page: Page, theme: Theme): Promise<void> {
  await page.evaluate(value => document.documentElement.setAttribute('data-sd-theme', value), theme);
}

/**
 * Opens one example and waits for its board. `expand`: the docs column is about 760px wide, under the 900px of the
 * two-column layout, so a desktop test opens the example at full width.
 */
async function open(page: Page, section: Section, expand = true): Promise<Locator> {
  // why: a fixed Date only, so the timers of the page (the simulated delays) still run.
  await page.clock.setFixedTime(NOW);
  await page.goto(PAGE);
  const id = `components-dispatch-board-example-${SECTIONS[section]}`;
  const preview = page.locator(`[id="${id}-preview"]`);
  await preview.scrollIntoViewIfNeeded();
  await expect(preview.locator('demo-section')).toBeVisible();
  if (expand) await page.locator(`[id="${id}"]`).getByRole('button', { name: 'Expand live example' }).click();
  const root = preview.locator(`[data-autoid="components-dispatch-board-${section}"]`);
  await root.scrollIntoViewIfNeeded();
  await expect(root).toBeVisible();
  await expect(root.locator('[role="progressbar"]')).toHaveCount(0, { timeout: 15_000 });
  return root;
}

const card = (root: Locator, id: string): Locator => root.locator(`[data-job-id="${id}"]`);
const name = (root: Locator, id: string): Locator => root.locator(`[data-dispatch-job-main="${id}"]`);
const track = (root: Locator, resourceId: string): Locator => root.locator(`[data-track][data-resource-id="${resourceId}"]`);
const block = (root: Locator, id: string): Locator => root.locator(`[data-event-id="${id}"]`).first();
const status = (root: Locator): Locator => root.locator('[data-dispatch-status]');
const banner = (root: Locator, kind: 'placing' | 'pending'): Locator => root.locator(`[data-dispatch-banner="${kind}"]`);
const failure = (root: Locator): Locator => root.locator('[data-dispatch-failure]');
const log = (page: Page): Locator => page.locator('[data-dispatch-demo-log] li');

/** Client point of `minutes` after midnight on the row of `resourceId` (day view). */
async function at(root: Locator, resourceId: string, minutes: number): Promise<{ x: number; y: number }> {
  const box = (await track(root, resourceId).boundingBox())!;
  const hour = (await root.locator('[data-axis-hour]').first().boundingBox())!.width;
  return { x: box.x + (minutes / 60) * hour + 4, y: box.y + box.height / 2 };
}

/** Clicks the empty slot at `minutes` of a row once the layout has stopped moving, after checking the row is under it. */
async function clickSlot(page: Page, root: Locator, resourceId: string, minutes: number): Promise<void> {
  let point = await at(root, resourceId, minutes);
  for (let tries = 0; tries < 10; tries++) {
    await page.waitForTimeout(50);
    const next = await at(root, resourceId, minutes);
    if (next.x === point.x && next.y === point.y) break;
    point = next;
  }
  const hit = await page.evaluate(
    ({ x, y }) => document.elementFromPoint(x, y)?.closest('[data-resource-id]')?.getAttribute('data-resource-id') ?? null,
    point
  );
  expect(hit, `the point is on the row of ${resourceId}`).toBe(resourceId);
  await page.mouse.click(point.x, point.y);
}

async function horizontalOverflow(page: Page): Promise<{ scrollWidth: number; clientWidth: number }> {
  return page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
}

test.describe('sd-dispatch-board · showcase', () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test('[DSP-E-01] picks a job and places it on a free slot: dashed block, then the trip', async ({ page }) => {
    const root = await open(page, 'vehicles');
    await expect(root).not.toHaveAttribute('data-compact', 'true');
    await name(root, 'o-1041').click();
    await expect(name(root, 'o-1041')).toHaveAttribute('aria-pressed', 'true');
    await expect(banner(root, 'placing')).toContainText('Đang đặt Đơn 1041');
    await expect(root.locator('[data-dispatch-resource="a02"] [data-dispatch-refused]')).toContainText('chở tối đa 1 tấn');
    await shot(root, 'flow-1-placing-light');

    await clickSlot(page, root, 'a01', 11 * 60);
    await expect(root.locator('[data-create-ghost][data-pending]')).toBeVisible();
    await expect(banner(root, 'pending')).toContainText('Đang gán Đơn 1041 cho Xe A-01');
    await expect(root).toHaveAttribute('data-busy', 'true');
    await shot(root, 'flow-2-pending-light');

    await expect(block(root, 'trip-o-1041')).toBeVisible();
    await expect(card(root, 'o-1041')).toHaveCount(0);
    await expect(status(root)).toContainText('Đã gán Đơn 1041 cho Xe A-01, 11:00–12:30');
    await expect(root.locator('[data-dispatch-resource="a01"] [data-dispatch-capacity]')).toContainText('3/2,5 tấn');
    await expect(root.locator('[data-dispatch-resource="a01"] [data-dispatch-capacity]')).toHaveAttribute('data-level', 'over');
    await expect(log(page).first()).toContainText('sdAssigned: Đơn 1041 → a01 11:00–12:30');
    await shot(root, 'flow-3-accepted-light');
  });

  test('[DSP-E-02] a vehicle the server turns down: the error band with Retry; the job stays in the queue', async ({ page }) => {
    const root = await open(page, 'vehicles');
    await name(root, 'o-1042').click();
    await clickSlot(page, root, 'b09', 11 * 60);
    await expect(failure(root)).toBeVisible({ timeout: 5_000 });
    await expect(failure(root)).toHaveAttribute('data-dispatch-failure', 'assign');
    await expect(failure(root)).toContainText('Không gán được Đơn 1042');
    await expect(card(root, 'o-1042')).toHaveCount(1);
    await expect(name(root, 'o-1042')).toHaveAttribute('aria-pressed', 'false');
    await expect(log(page).first()).toContainText('sdAssignError: Đơn 1042 (rejected)');
    await shot(root, 'flow-4-rejected-light');
    // [DSP-A-02] with the error band.
    await axe(page, root);

    await root.locator('[data-dispatch-retry]').click();
    await expect(banner(root, 'pending')).toBeVisible();
    await expect(failure(root)).toBeVisible({ timeout: 5_000 });
    await expect(log(page).filter({ hasText: 'sdAssignError' })).toHaveCount(2);
    await expect(card(root, 'o-1042')).toHaveCount(1);

    // 'cancel' goes back without an error.
    await failure(root).locator('.c-inform-close').click();
    await cycle(page, 'dispatch-vehicles-mode', 'cancel');
    await name(root, 'o-1044').click();
    await clickSlot(page, root, 'a03', 13 * 60);
    await expect(banner(root, 'pending')).toBeVisible();
    await expect(banner(root, 'pending')).toHaveCount(0, { timeout: 5_000 });
    await expect(failure(root)).toHaveCount(0);
    await expect(card(root, 'o-1044')).toHaveCount(1);
    await expect(log(page).filter({ hasText: 'sdAssignError' })).toHaveCount(2);
  });

  test('[DSP-E-03] keyboard only: Tab into the queue, ↓, Shift+F10, choose a suggestion', async ({ page }) => {
    const root = await open(page, 'vehicles');
    await root.locator('.sd-dispatch-board__search input').focus();
    await page.keyboard.press('Tab');
    await expect(name(root, 'o-1041')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(name(root, 'o-1042')).toBeFocused();
    await page.keyboard.press('Shift+F10');
    const menu = page.locator('[role="menu"]');
    await expect(menu).toBeVisible();
    const first = page.locator('[data-autoid$="-job-o-1042-suggestion-0"]');
    await expect(first).toBeFocused({ timeout: 5_000 });
    await expect(first).toContainText('Xe A-03');
    // [DSP-A-02] with the "Assign to…" menu open.
    await axe(page, menu);
    await shotAround(page, menu, 'v01-menu-light');
    await page.keyboard.press('Enter');
    await expect(status(root)).toContainText('Đang gán Đơn 1042 cho Xe A-03');
    await expect(status(root)).toContainText('Đã gán Đơn 1042 cho Xe A-03, 12:00–12:30', { timeout: 5_000 });
    await expect(block(root, 'trip-o-1042')).toBeVisible();
    await expect(card(root, 'o-1042')).toHaveCount(0);
    await expect(name(root, 'o-1043'), 'the next card takes the focus').toBeFocused();

    // Esc ends a placement and gives the focus back to the card.
    await page.keyboard.press('Enter');
    await expect(banner(root, 'placing')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(banner(root, 'placing')).toHaveCount(0);
    await expect(status(root)).toContainText('Đã huỷ đặt Đơn 1043');
    await expect(name(root, 'o-1043')).toBeFocused();
  });

  test('[DSP-E-04] under 900px of host the queue is a collapsible panel above the scheduler', async ({ page }) => {
    const root = await open(page, 'vehicles');
    await root.evaluate(element => {
      // why: the board takes the width of its box (`width: 100%`); fix a narrower one.
      (element.closest('sd-dispatch-board') as HTMLElement).style.width = '820px';
    });
    await expect(root).toHaveAttribute('data-compact', 'true');
    const toggle = root.locator('[data-dispatch-queue-toggle]');
    await expect(toggle).toContainText('Hàng chờ (8)');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const height = (await name(root, 'o-1041').boundingBox())!.height;
    expect(height, 'a card is at least 44px high').toBeGreaterThanOrEqual(44);
    await name(root, 'o-1041').click();
    await expect(toggle, 'picking a job closes the panel').toHaveAttribute('aria-expanded', 'false');
    await expect(banner(root, 'placing')).toBeVisible();
  });

  test('[DSP-A-01] axe while placing at 1440, light and dark', async ({ page }) => {
    const root = await open(page, 'vehicles');
    for (const theme of ['light', 'dark'] as const) {
      await setTheme(page, theme);
      await name(root, 'o-1041').click();
      await expect(banner(root, 'placing')).toBeVisible();
      await axe(page, root);
      await page.keyboard.press('Escape');
      await expect(banner(root, 'placing')).toHaveCount(0);
    }
  });

  test('[DSP-V-01] the states at 1440, light and dark', async ({ page }) => {
    test.setTimeout(120_000);
    for (const theme of ['light', 'dark'] as const) {
      const root = await open(page, 'vehicles');
      await setTheme(page, theme);
      await page.mouse.move(0, 0);
      await shot(root, `v01-default-${theme}`);
      await name(root, 'o-1041').hover();
      await shotAround(page, card(root, 'o-1041'), `v01-hover-${theme}`);
      await root.locator('.sd-dispatch-board__search input').focus();
      await page.keyboard.press('Tab');
      await expect(name(root, 'o-1041')).toBeFocused();
      await page.mouse.move(0, 0);
      await shotAround(page, card(root, 'o-1041'), `v01-focus-${theme}`);
      await shotAround(page, card(root, 'o-1046'), `v01-locked-${theme}`);
      await name(root, 'o-1041').click();
      await expect(banner(root, 'placing')).toBeVisible();
      await shot(root, `v01-placing-${theme}`);
      await page.keyboard.press('Escape');
      await cycle(page, 'dispatch-vehicles-mode', 'slow');
      await name(root, 'o-1044').click();
      await clickSlot(page, root, 'a03', 13 * 60);
      await expect(banner(root, 'pending')).toBeVisible();
      await shot(root, `v01-pending-${theme}`);

      const paged = await open(page, 'paged');
      await setTheme(page, theme);
      await expect(paged.locator('[data-job-id]')).toHaveCount(5);
      await expect(paged.locator('[data-dispatch-more]')).toContainText('Xem thêm 5');
      // A reload keeps the jobs on screen, busy; the failed first page shows the error, and Retry the loading state.
      await button(page, 'dispatch-paged-fail').click();
      await expect(paged.locator('.sd-dispatch-board__jobs')).toHaveAttribute('aria-busy', 'true');
      await expect(paged.locator('[data-dispatch-queue-state="error"]')).toBeVisible({ timeout: 5_000 });
      await shot(paged, `v01-error-${theme}`);
      await paged.locator('[data-dispatch-queue-state="error"] [data-state-retry]').click();
      await expect(paged.locator('[data-dispatch-queue-state="loading"]')).toBeVisible();
      await shot(paged, `v01-loading-${theme}`);
      await expect(paged.locator('[data-job-id]')).toHaveCount(5, { timeout: 5_000 });
      await page.waitForTimeout(350);
      await button(page, 'dispatch-paged-empty').click();
      await expect(paged.locator('[data-dispatch-queue-state="empty"]')).toBeVisible({ timeout: 5_000 });
      await shot(paged, `v01-empty-${theme}`);
    }
  });

  test('[DSP-U-03] the paged example loads by cursor and searches after 300ms', async ({ page }) => {
    const root = await open(page, 'paged');
    await expect(root.locator('[data-job-id]')).toHaveCount(5);
    await expect(root.locator('[data-dispatch-count]')).toHaveText('23');
    await root.locator('[data-dispatch-more]').click();
    await expect(root.locator('[data-job-id]')).toHaveCount(10);
    await root.locator('.sd-dispatch-board__search input').fill('Đơn 2003');
    await expect(root.locator('[data-job-id]')).toHaveCount(1, { timeout: 5_000 });
    await expect(page.getByText('keyword: "Đơn 2003"')).toBeVisible();
  });

  test('[Core review] switching the queue source discards a pending search of the old queue', async ({ page }) => {
    const root = await open(page, 'paged');
    await expect(root.locator('[data-job-id]')).toHaveCount(5);
    await page.clock.install({ time: NOW });
    await page.clock.pauseAt(new Date(NOW.getTime() + 1000));

    await root.locator('.sd-dispatch-board__search input').fill('Đơn 2003');
    await page.clock.runFor(100);
    await expect(page.getByText('keyword: "Đơn 2003"')).toBeVisible();
    await button(page, 'dispatch-paged-empty').dispatchEvent('click');
    await page.clock.runFor(1100);

    await expect(root.locator('[data-dispatch-queue-state="no-results"]')).toBeVisible();
    await expect(root.locator('[data-job-id]')).toHaveCount(0);
  });

  test('[DSP-E-05] 150 vehicles × 200 jobs: pick → placing band, and long tasks while placing', async ({ page }) => {
    test.setTimeout(120_000);
    const root = await open(page, 'vehicles');
    await button(page, 'dispatch-vehicles-perf').click();
    await expect(card(root, 'o-3001')).toBeVisible({ timeout: 15_000 });
    await expect(root.locator('[data-dispatch-count]')).toHaveText('200');
    await expect(track(root, 'p0')).toBeVisible({ timeout: 15_000 });
    const samples: number[] = [];
    for (let run = 0; run < 5; run++) {
      const id = `o-${3001 + run}`;
      const measure = page.evaluate(
        () =>
          new Promise<number>(done => {
            const board = document.querySelector('[data-autoid="components-dispatch-board-vehicles"]')!;
            let start = 0;
            document.addEventListener('click', () => (start = performance.now()), { capture: true, once: true });
            const observer = new MutationObserver(() => {
              if (!start || !board.querySelector('[data-dispatch-banner="placing"]')) return;
              observer.disconnect();
              requestAnimationFrame(() => done(performance.now() - start));
            });
            observer.observe(board, { subtree: true, childList: true, attributes: true });
          })
      );
      await name(root, id).click();
      samples.push(await measure);
      await page.keyboard.press('Escape');
      await expect(banner(root, 'placing')).toHaveCount(0);
    }
    samples.sort((a, b) => a - b);
    test.info().annotations.push({ type: 'pick-to-band-median-ms', description: samples[2].toFixed(1) });
    test.info().annotations.push({ type: 'pick-to-band-samples-ms', description: samples.map(value => value.toFixed(1)).join(', ') });

    await page.evaluate(() => {
      window.__long = [];
      new PerformanceObserver(list => list.getEntries().forEach(entry => window.__long.push(entry.duration))).observe({
        entryTypes: ['longtask'],
      });
    });
    await name(root, 'o-3001').click();
    await expect(banner(root, 'placing')).toBeVisible();
    await clickSlot(page, root, 'p0', 11 * 60);
    await expect(block(root, 'trip-o-3001')).toBeVisible({ timeout: 10_000 });
    await expect(card(root, 'o-3001')).toHaveCount(0);
    const longTasks = await page.evaluate(() => window.__long);
    test.info().annotations.push({ type: 'place-long-tasks-ms', description: JSON.stringify(longTasks) });
    // The numbers go to the report; a budget overrun is reported at review, not failed here (as [SCH-E-12]).
    console.log(
      `[dispatch-board perf] pick → band median ${samples[2].toFixed(1)}ms (samples ${samples.map(value => value.toFixed(1)).join(', ')}), long tasks while placing ${JSON.stringify(longTasks)}`
    );
  });
});

test.describe('sd-dispatch-board · mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('[DSP-E-04] at 390 with touch: the queue panel, "⋯" at least 44px, no sideways scroll', async ({ page }) => {
    const root = await open(page, 'vehicles', false);
    await expect(root).toHaveAttribute('data-compact', 'true');
    const toggle = root.locator('[data-dispatch-queue-toggle]');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const queueHeight = (await root.locator('[data-dispatch-queue]').boundingBox())!.height;
    expect(queueHeight, 'the open queue keeps room for its cards').toBeGreaterThanOrEqual(200);
    const more = root.locator('[data-dispatch-menu="o-1041"]');
    const box = (await more.boundingBox())!;
    expect(Math.round(box.width), '"⋯" width').toBeGreaterThanOrEqual(44);
    expect(Math.round(box.height), '"⋯" height').toBeGreaterThanOrEqual(44);
    const overflow = await horizontalOverflow(page);
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);
  });

  test('[DSP-A-01] [DSP-V-02] axe and pictures at 390, light and dark', async ({ page }) => {
    test.setTimeout(120_000);
    for (const theme of ['light', 'dark'] as const) {
      const root = await open(page, 'vehicles', false);
      await setTheme(page, theme);
      await shot(root, `v02-compact-${theme}`);
      const toggle = root.locator('[data-dispatch-queue-toggle]');
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      await axe(page, root);
      await shot(root, `v02-queue-open-${theme}`);
      await name(root, 'o-1041').tap();
      await expect(banner(root, 'placing')).toBeVisible();
      await axe(page, root);
      await shot(root, `v02-placing-${theme}`);
      const overflow = await horizontalOverflow(page);
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);
    }
  });
});
