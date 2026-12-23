import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { axe } from '../components/schedule.support';

// E2E of sd-input-scan on its Showcase page (issue #183, SCN-E-01…07, SCN-A-01/02, SCN-V-01/02).
// A scanner is a keyboard wedge: `keyboard.type(code, { delay: 5 })` then Enter. The camera runs on a canvas stream
// with the demo decoder of the page; no real camera or scanner is used.

const PAGE = '/v/latest/forms/input-scan/examples';
// why: Playwright loads the e2e files as CommonJS here, so __dirname instead of import.meta.url.
const SHOTS = process.env['INPUT_SCAN_EVIDENCE'] ?? resolve(__dirname, '../../..', '.sdcorejs/handoff/issue-183');

declare global {
  interface Window {
    __camera: 'allow' | 'deny';
    __long: number[];
  }
}

/** A fake camera: a canvas stream, or a refusal when `window.__camera` is `'deny'`. */
async function stubCamera(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__camera = 'allow';
    const media = navigator.mediaDevices;
    if (!media) return;
    media.getUserMedia = async () => {
      if (window.__camera === 'deny') throw new DOMException('Permission denied', 'NotAllowedError');
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 240;
      const context = canvas.getContext('2d')!;
      context.fillStyle = 'rgb(60, 64, 72)';
      context.fillRect(0, 0, canvas.width, canvas.height);
      return canvas.captureStream(5);
    };
    media.enumerateDevices = async () => [
      { kind: 'videoinput', deviceId: 'demo', groupId: '', label: 'Demo camera', toJSON: () => ({}) } as MediaDeviceInfo,
    ];
  });
}

/** Brings one example into view (each preview is created when it scrolls into the viewport) and hides its code. */
async function section(page: Page, slug: string): Promise<Locator> {
  const preview = page.locator(`[id="forms-input-scan-example-${slug}-preview"]`);
  await preview.scrollIntoViewIfNeeded();
  await expect(preview.locator('demo-section')).toBeVisible();
  const hideCode = page.locator(`[id="forms-input-scan-example-${slug}"]`).getByRole('button', { name: 'Hide code' });
  if (await hideCode.isVisible()) await hideCode.click();
  return preview;
}

/** The `<sd-input-scan>` whose field has `forms-input-scan-<autoId>`, and its parts. */
function control(preview: Locator, autoId: string) {
  const id = `forms-input-scan-${autoId}`;
  const root = preview
    .locator('sd-input-scan')
    .filter({ has: preview.page().locator(`[data-autoid="${id}"], [data-autoid="${id}-camera"]`) });
  return {
    root,
    field: root.locator(`input[data-autoid="${id}"]`),
    box: root.locator('.sd-input-scan__box'),
    status: root.getByRole('status'),
    alert: root.getByRole('alert'),
    feedback: root.locator('.sd-input-scan__feedback'),
    rows: root.locator('tbody tr[data-code]'),
    chip: root.locator(`[data-autoid="${id}-mode"]`),
    camera: root.locator(`[data-autoid="${id}-camera"] button`),
    undo: root.locator(`[data-autoid="${id}-undo"] button`),
  };
}

/**
 * Stops the clock of the demo decoder (it reads its code one second after the camera starts, by `Date.now()`), so
 * the dialog stays open while a test looks at it. Returns the function that starts the clock again.
 */
async function holdDecoder(page: Page): Promise<() => Promise<void>> {
  await page.evaluate(() => {
    const now = Date.now();
    (window as unknown as { __now: () => number }).__now = Date.now;
    Date.now = () => now;
  });
  return () => page.evaluate(() => void (Date.now = (window as unknown as { __now: () => number }).__now));
}

/** A wedge scan into the focused field. */
async function scan(page: Page, code: string): Promise<void> {
  await page.keyboard.type(code, { delay: 5 });
  await page.keyboard.press('Enter');
}

/** A picture of `target` with a margin (so the focus ring is in it), written by the Bangkok project only. */
async function shot(page: Page, target: Locator, name: string, margin = 8): Promise<void> {
  if (test.info().project.name !== 'asia-bangkok') return;
  mkdirSync(SHOTS, { recursive: true });
  await target.scrollIntoViewIfNeeded();
  const box = (await target.boundingBox())!;
  const viewport = page.viewportSize()!;
  const x = Math.max(0, box.x - margin);
  const y = Math.max(0, box.y - margin);
  const clip = { x, y, width: Math.min(viewport.width - x, box.width + 2 * margin), height: box.height + 2 * margin };
  await page.screenshot({ path: resolve(SHOTS, `${name}.png`), animations: 'disabled', clip });
}

const historyCodes = (rows: Locator): Promise<(string | null)[]> =>
  rows.evaluateAll(items => items.map(item => item.getAttribute('data-code')));

test.describe('sd-input-scan', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await stubCamera(page);
    await page.goto(PAGE);
  });

  test('[SCN-E-01] a wedge scan updates the feedback line and the history', async ({ page }) => {
    const station = control(await section(page, 'receiving-station'), 'station');
    await expect(station.rows).toHaveCount(0);
    await station.field.focus();
    await scan(page, 'PKG-24001');

    await expect(station.status).toContainText('PKG-24001');
    await expect(station.status).toContainText('Đã nhận');
    await expect(station.status).toContainText('Parcel 1/6');
    await expect(station.feedback).toHaveAttribute('data-state', 'accepted');
    await expect(station.rows).toHaveCount(1);
    await expect(station.rows.first()).toHaveAttribute('data-status', 'accepted');
    await expect(station.field).toHaveValue('');
    await expect(page.getByText('Received 1 of 6')).toBeVisible();
  });

  test('[SCN-E-02] four scans while validate takes 400ms: four rows, in order', async ({ page }) => {
    const station = control(await section(page, 'receiving-station'), 'station');
    await station.field.focus();
    const codes = ['PKG-24001', 'PKG-24002', 'PKG-24003', 'PKG-24004'];
    for (const code of codes) await scan(page, code);
    await expect(station.root.locator('.sd-input-scan')).toHaveAttribute('aria-busy', 'true');
    await expect(station.status).toContainText('Đang kiểm tra…');

    await expect(station.rows).toHaveCount(4, { timeout: 10_000 });
    // Newest first.
    expect(await historyCodes(station.rows)).toEqual([...codes].reverse());
    await expect(station.root.locator('.sd-input-scan')).not.toHaveAttribute('aria-busy', 'true');
  });

  test('[Core review] disabling the scanner drops pending codes and permits a rescan', async ({ page }) => {
    const preview = await section(page, 'receiving-station');
    const station = control(preview, 'station');
    const start = new Date();
    await page.clock.install({ time: start });
    await page.clock.pauseAt(new Date(start.getTime() + 1000));
    await station.field.focus();
    await scan(page, 'PKG-24001');
    await scan(page, 'PKG-24002');
    await page.clock.runFor(100);
    await expect(station.feedback).toHaveAttribute('data-state', 'validating');

    await preview.getByRole('button', { name: 'Disable scanner' }).dispatchEvent('click');
    await page.clock.runFor(1000);
    await expect(station.field).toBeDisabled();
    await expect(station.field).toHaveAttribute('data-value', 'PKG-24001');
    await expect(station.rows).toHaveCount(1);
    await expect(preview.getByText('Received 1 of 6')).toBeVisible();

    await preview.getByRole('button', { name: 'Enable scanner' }).dispatchEvent('click');
    await page.clock.runFor(50);
    await station.field.focus();
    await scan(page, 'PKG-24002');
    await page.clock.runFor(500);
    await expect(station.field).toHaveAttribute('data-value', 'PKG-24002');
    await expect(preview.getByText('Received 2 of 6')).toBeVisible();
  });

  test('[SCN-E-03] a rejected code is announced in the alert region with the code', async ({ page }) => {
    const station = control(await section(page, 'receiving-station'), 'station');
    await station.field.focus();
    await scan(page, 'PKG-99999');

    await expect(station.alert).toContainText('PKG-99999');
    await expect(station.alert).toContainText('Bị từ chối');
    await expect(station.alert).toContainText('Not on this delivery note');
    await expect(station.feedback).toHaveAttribute('data-state', 'rejected');
    await expect(station.box).toHaveClass(/sd-input-scan__box--flash-error/);
  });

  test('[SCN-E-04] scanner mode brings the focus back after a click on an empty area', async ({ page }) => {
    const toolbar = control(await section(page, 'inline-in-a-toolbar'), 'toolbar');
    const preview = await section(page, 'receiving-station');
    const station = control(preview, 'station');
    await station.chip.click();
    await expect(station.chip).toHaveAttribute('aria-pressed', 'true');
    await expect(station.field).toBeFocused();

    // The focus falls to <body>, as after a click on an empty part of the page: the field takes it back. (A click on
    // the docs preview would give the focus to its focusable container instead, which keep focus leaves alone.)
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await expect(station.field).toBeFocused();
    await scan(page, 'PKG-24005');
    await expect(station.rows.first()).toHaveAttribute('data-code', 'PKG-24005');

    // Another control that takes the focus keeps it.
    await toolbar.field.focus();
    await page.waitForTimeout(100);
    await expect(toolbar.field).toBeFocused();

    await station.chip.scrollIntoViewIfNeeded();

    await station.chip.click();
    await expect(station.chip).toHaveAttribute('aria-pressed', 'false');
  });

  test('[SCN-E-05] camera: the demo decoder reads a code and the dialog closes; Esc closes it too', async ({ page }) => {
    const preview = await section(page, 'camera');
    const camera = control(preview, 'camera');
    await expect(control(await section(page, 'receiving-station'), 'station').camera).toHaveCount(0);

    await camera.camera.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('video')).toBeVisible();
    await expect(dialog).toBeHidden({ timeout: 10_000 });
    await expect(preview.getByText('Last read: 2000000000015 (camera, ean_13)')).toBeVisible();
    await expect(camera.rows.first()).toHaveAttribute('data-code', '2000000000015');
    await expect(camera.field).toBeFocused();

    // Esc closes the dialog before a code is read.
    const release = await holdDecoder(page);
    await camera.camera.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(camera.field).toBeFocused();
    await release();

    // The camera opens again after Esc and reads the code again. (sd-button ignores a click within 300ms of the last.)
    await page.waitForTimeout(350);
    await camera.camera.click();
    await expect(dialog).toBeVisible();
    await expect(dialog).toBeHidden({ timeout: 10_000 });
    await expect(camera.rows).toHaveCount(2);
  });

  test('[SCN-E-05] camera: a refused permission shows the warning and gives the focus back to the field', async ({ page }) => {
    const preview = await section(page, 'camera');
    const camera = control(preview, 'camera');
    await page.evaluate(() => (window.__camera = 'deny'));
    await camera.camera.click();
    await expect(camera.root.locator('sd-inform')).toContainText('Chưa có quyền camera hoặc trình duyệt không hỗ trợ quét.');
    await expect(preview.getByText('Camera error: camera-denied')).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(camera.field).toBeFocused();
  });

  test('[SCN-E-06] heights of the three sizes', async ({ page }) => {
    const toolbar = control(await section(page, 'inline-in-a-toolbar'), 'toolbar');
    const station = control(await section(page, 'receiving-station'), 'station');
    const seal = control(await section(page, 'form-integration'), 'seal');
    expect((await toolbar.box.boundingBox())!.height).toBeCloseTo(32, 0);
    expect((await seal.box.boundingBox())!.height).toBeCloseTo(40, 0);
    expect((await station.box.boundingBox())!.height).toBeCloseTo(48, 0);

    // The feedback line keeps its height in every state.
    const idle = (await station.feedback.boundingBox())!.height;
    await station.field.focus();
    await scan(page, 'PKG-24001');
    await expect(station.status).toContainText('Đang kiểm tra…');
    expect((await station.feedback.boundingBox())!.height).toBe(idle);
    await expect(station.feedback).toHaveAttribute('data-state', 'accepted');
    expect((await station.feedback.boundingBox())!.height).toBe(idle);
    await scan(page, 'PKG-00000');
    await expect(station.feedback).toHaveAttribute('data-state', 'rejected');
    expect((await station.feedback.boundingBox())!.height).toBe(idle);
  });

  test('[SCN-E-07] 50 scans of 13 characters, 300ms apart, validate 100ms: none lost', async ({ page }) => {
    const warn = control(await section(page, 'duplicates'), 'dup-warn');
    const count = page.locator('[data-demo-count="dup-warn"]');
    await warn.field.focus();
    await page.evaluate(() => {
      window.__long = [];
      new PerformanceObserver(list => list.getEntries().forEach(entry => window.__long.push(entry.duration))).observe({
        entryTypes: ['longtask'],
      });
    });
    const start = Date.now();
    for (let index = 0; index < 50; index++) {
      const wait = start + index * 300 - Date.now();
      if (wait > 0) await page.waitForTimeout(wait);
      await scan(page, `2000000${String(index).padStart(6, '0')}`);
    }
    await expect(count).toHaveText('50 scans', { timeout: 15_000 });
    await expect(warn.alert).not.toContainText('Đang xử lý');
    const longTasks = await page.evaluate(() => window.__long);
    test.info().annotations.push({ type: 'scan-50-long-tasks-ms', description: JSON.stringify(longTasks) });
    console.log(`[input-scan perf] 50 scans in ${Date.now() - start}ms, long tasks ${JSON.stringify(longTasks)} (budget 50ms each)`);
  });

  test('[SCN-A-02] axe with the camera dialog open', async ({ page }) => {
    const camera = control(await section(page, 'camera'), 'camera');
    await holdDecoder(page);
    await camera.camera.click();
    const dialog = page.locator('.cdk-overlay-container [role="dialog"]');
    await expect(dialog).toBeVisible();
    // why: axe measures contrast on the rendered colours; wait until the open transition of the dialog has ended.
    await expect
      .poll(() => dialog.evaluate(element => getComputedStyle(element.querySelector('.mat-mdc-dialog-inner-container') ?? element).opacity))
      .toBe('1');
    await page.waitForTimeout(300);
    await axe(page, dialog);
    await shot(page, dialog, 'camera-dialog-1440-light');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
});

for (const width of [1440, 390] as const) {
  test.describe(`sd-input-scan · states at ${width}px`, () => {
    if (width === 390) test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    for (const theme of ['light', 'dark'] as const) {
      test(`[SCN-V-0${width === 1440 ? 1 : 2}] [SCN-A-01] nine states, ${theme}`, async ({ page }) => {
        if (width === 1440) await page.setViewportSize({ width: 1440, height: 900 });
        await stubCamera(page);
        await page.goto(PAGE);
        if (theme === 'dark') await page.evaluate(() => document.documentElement.setAttribute('data-sd-theme', 'dark'));
        const name = (state: string): string => `${state}-${width}-${theme}`;

        const form = await section(page, 'form-integration');
        const seal = control(form, 'seal');
        await shot(page, seal.root, name('default'));
        await seal.field.focus();
        await shot(page, seal.root, name('focus'));
        await shot(page, control(form, 'disabled').root, name('disabled'));

        const stationPreview = await section(page, 'receiving-station');
        const station = control(stationPreview, 'station');
        await shot(page, station.root, name('empty'));
        await station.field.focus();
        for (const code of ['PKG-24001', 'PKG-24002', 'PKG-24003']) await scan(page, code);
        await expect(station.status).toContainText('Đang kiểm tra…');
        await shot(page, station.root, name('validating'));
        await expect(station.rows).toHaveCount(3, { timeout: 10_000 });
        await expect(station.feedback).toHaveAttribute('data-state', 'accepted');
        await expect(station.undo).toBeVisible();
        await shot(page, station.root, name('accepted'));
        await scan(page, 'PKG-77777');
        await expect(station.feedback).toHaveAttribute('data-state', 'rejected');
        await shot(page, station.root, name('rejected'));
        await scan(page, 'PKG-24002');
        await expect(station.feedback).toHaveAttribute('data-state', 'duplicate');
        await expect(station.undo).toBeVisible();
        await shot(page, station.root, name('duplicate'));

        if (width === 390) {
          // [SCN-E-06] coarse pointer: Undo and the camera button are 44px or more.
          expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
          const undo = (await station.undo.boundingBox())!;
          expect(undo.height).toBeGreaterThanOrEqual(44);
          expect(undo.width).toBeGreaterThanOrEqual(44);
        }

        const cameraPreview = await section(page, 'camera');
        const camera = control(cameraPreview, 'camera');
        if (width === 390) {
          const button = (await camera.camera.boundingBox())!;
          expect(button.height).toBeGreaterThanOrEqual(44);
          expect(button.width).toBeGreaterThanOrEqual(44);
        }
        await page.evaluate(() => (window.__camera = 'deny'));
        await camera.camera.click();
        await expect(camera.root.locator('sd-inform')).toBeVisible();
        // Move the pointer away so the tooltip of the camera button is not in the picture.
        await page.mouse.move(0, 0);
        await expect(page.locator('.mat-mdc-tooltip')).toHaveCount(0);
        await shot(page, camera.root, name('camera-unavailable'));

        // No horizontal overflow of the page.
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

        // [SCN-A-01] axe on every example.
        for (const slug of ['inline-in-a-toolbar', 'receiving-station', 'duplicates', 'camera', 'form-integration']) {
          await axe(page, await section(page, slug));
        }
      });
    }
  });
}
