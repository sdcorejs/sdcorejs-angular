import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { axe } from './schedule.support';

// E2E of the `offline` and `not-found` states of sd-data-state on its Showcase page (issue #185): axe in light and
// dark at 1440 and 390, no horizontal scroll at 390, icon/tile contrast and the offline auto-retry.

const PAGE = '/v/latest/components/data-state/examples';
const SECTIONS = ['offline', 'not-found'] as const;
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
] as const;
const THEMES = ['light', 'dark'] as const;
// why: Playwright loads the e2e files as CommonJS here, so __dirname instead of import.meta.url.
const EVIDENCE = resolve(__dirname, '../../..', '.sdcorejs/handoff/issue-185');

type Section = (typeof SECTIONS)[number];
type Theme = (typeof THEMES)[number];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('sdcorejs.docs.lang', 'vi');
    localStorage.setItem('sd-core.language', 'vi');
  });
});

/** Opens one example of the data-state page and returns its preview (each section is created when it scrolls into view). */
async function open(page: Page, section: Section): Promise<Locator> {
  await page.goto(PAGE);
  const article = page.locator(`[id="components-data-state-example-${section}"]`);
  const preview = page.locator(`[id="components-data-state-example-${section}-preview"]`);
  await article.scrollIntoViewIfNeeded();
  const load = article.locator('.example__load');
  if (await load.isVisible().catch(() => false)) await load.click();
  await expect(preview.locator(`section[data-state="${section}"]`).first()).toBeVisible();
  const hideCode = article.getByRole('button', { name: /Hide code|Ẩn code|Ẩn mã/ });
  if (await hideCode.isVisible().catch(() => false)) await hideCode.click();
  // `fullPage` is 100dvh tall inside a 360px preview frame: bring its content into the frame.
  await preview
    .locator(`section[data-state="${section}"] .sd-data-state__title`)
    .first()
    .evaluate(title => {
      const frame = title.closest('.full-page-preview');
      if (frame) frame.scrollTop = (frame.scrollHeight - frame.clientHeight) / 2;
    });
  return preview;
}

async function setTheme(page: Page, theme: Theme): Promise<void> {
  await page.evaluate(value => {
    if (value === 'dark') document.documentElement.setAttribute('data-sd-theme', 'dark');
    else document.documentElement.removeAttribute('data-sd-theme');
  }, theme);
}

/**
 * WCAG contrast of the default icon against its tile. Every background from `<html>` down to the tile is painted
 * on a canvas in order, so the translucent offline tile (`color-mix(… 40%, transparent)`) is measured as it shows.
 */
async function iconContrast(root: Locator, section: Section): Promise<{ icon: string; tile: string; ratio: number }> {
  return root
    .locator(`section[data-state="${section}"]`)
    .first()
    .evaluate(element => {
      const symbol = element.querySelector('.sd-data-state__symbol') as HTMLElement;
      const icon = element.querySelector('sd-icon') as HTMLElement;
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const context = canvas.getContext('2d', { willReadFrequently: true })!;
      const layers: string[] = [];
      for (let node: HTMLElement | null = symbol; node; node = node.parentElement) layers.unshift(getComputedStyle(node).backgroundColor);
      const paint = (color: string): number[] => {
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
      };
      context.fillStyle = 'white';
      context.fillRect(0, 0, 1, 1);
      let tile = [255, 255, 255];
      for (const layer of layers) tile = paint(layer);
      const glyph = paint(getComputedStyle(icon).color);
      const luminance = (rgb: number[]): number => {
        const [r, g, b] = rgb.map(value => {
          const channel = value / 255;
          return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const [light, dark] = [luminance(tile), luminance(glyph)].sort((a, b) => b - a);
      const hex = (rgb: number[]): string => `#${rgb.map(value => value.toString(16).padStart(2, '0')).join('')}`;
      return { icon: hex(glyph), tile: hex(tile), ratio: Math.round(((light + 0.05) / (dark + 0.05)) * 100) / 100 };
    });
}

const writesEvidence = (): boolean => test.info().project.name === 'asia-bangkok';

test.describe('sd-data-state offline and not-found on the Showcase', () => {
  for (const viewport of VIEWPORTS) {
    test(`[DS-E-01][DS-V-01] axe, layout and contrast at ${viewport.width}px in light and dark`, async ({ page }) => {
      await page.setViewportSize(viewport);
      const measurements: Record<string, unknown>[] = [];
      for (const section of SECTIONS) {
        const root = await open(page, section);
        for (const theme of THEMES) {
          await setTheme(page, theme);
          const context = `${section} ${viewport.width} ${theme}`;
          await axe(page, root);

          const states = root.locator(`section[data-state="${section}"]`);
          for (const state of await states.all()) {
            await expect(state).toHaveAttribute('role', 'alert');
            expect(await state.evaluate(node => node.scrollWidth <= node.clientWidth + 1), context).toBe(true);
          }
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), context).toBe(true);
          if (viewport.width === 390) {
            // The actions wrap below the text instead of widening the state.
            const box = (await states.first().boundingBox())!;
            for (const button of await states.first().locator('sd-button').all()) {
              const rect = (await button.boundingBox())!;
              expect(rect.x + rect.width, context).toBeLessThanOrEqual(box.x + box.width + 1);
            }
          }

          const measured = await iconContrast(root, section);
          expect(measured.ratio, `${context}: icon ${measured.icon} on tile ${measured.tile}`).toBeGreaterThanOrEqual(3);
          measurements.push({ section, viewport: viewport.width, theme, ...measured });

          if (writesEvidence()) {
            mkdirSync(EVIDENCE, { recursive: true });
            await root.screenshot({ path: resolve(EVIDENCE, `${section}-${viewport.width}-${theme}.png`), animations: 'disabled' });
          }
        }
        await setTheme(page, 'light');
      }
      test.info().annotations.push({ type: 'contrast', description: JSON.stringify(measurements) });
      if (writesEvidence()) {
        writeFileSync(resolve(EVIDENCE, `contrast-${viewport.width}.json`), JSON.stringify(measurements, null, 2) + '\n');
      }
    });
  }

  test('[DS-E-03] going offline and back online emits one automatic retry', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS[0]);
    const root = await open(page, 'offline');
    const counter = root.locator('[data-offline-retries]');
    await expect(counter).toHaveText('Tự thử lại: 0');

    await page.context().setOffline(true);
    await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(false);
    await expect(counter).toHaveText('Tự thử lại: 0');
    await page.context().setOffline(false);
    await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(true);
    await expect(counter).toHaveText('Tự thử lại: 1');

    // Another `online` while the state stays offline does not retry again; the compact copy has no retryable.
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(counter).toHaveText('Tự thử lại: 1');

    // The Retry button still works next to the automatic retry.
    await root.locator('section[data-state="offline"] sd-button[data-state-retry] button').first().click();
    await expect(counter).toHaveText('Tự thử lại: 2');
  });

  test('[AC-06] not-found offers its action inside the full-page frame', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS[1]);
    const root = await open(page, 'not-found');
    const action = root.locator('section[data-state="not-found"] sd-button[data-state-action] button');
    await expect(action).toHaveText(/Về danh sách/);
    await expect(action).toHaveAttribute('type', 'button');
    await action.click();
    await expect(root.locator('[data-not-found-actions]')).toHaveText('Về danh sách: 1');
  });
});
