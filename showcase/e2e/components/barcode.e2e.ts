import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { axe } from './schedule.support';

// E2E of sd-barcode on its Showcase page (issue #180): axe, print size, no horizontal scroll at 390px, screenshots.

const PAGE = '/v/latest/components/barcode/examples';
const SECTIONS = ['code-128', 'ean-13', 'qr', 'loi-du-lieu', 'kich-thuoc-in'] as const;
type Section = (typeof SECTIONS)[number];
const WIDTHS = [1440, 390] as const;
const THEMES = ['light', 'dark'] as const;

// why: Playwright loads the e2e files as CommonJS here, so __dirname instead of import.meta.url.
const EVIDENCE = resolve(__dirname, '../../../.sdcorejs/handoff/issue-180');
/** 1 mm in CSS px (96 px per inch). */
const PX_PER_MM = 96 / 25.4;

const preview = (page: Page, section: Section): Locator => page.locator(`[id="components-barcode-example-${section}-preview"]`);
const barcode = (page: Page, autoId: string): Locator => page.locator(`[data-autoid="components-barcode-${autoId}"]`);

async function open(page: Page, width: number, theme: (typeof THEMES)[number]): Promise<void> {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(PAGE);
  // Each example is created when it scrolls into view (`@defer (on viewport)`); `show()` scrolls to it.
  await expect(preview(page, 'code-128')).toBeAttached();
  await page.evaluate(dark => {
    if (dark) document.documentElement.setAttribute('data-sd-theme', 'dark');
    else document.documentElement.removeAttribute('data-sd-theme');
  }, theme === 'dark');
}

/** Scrolls one example into view and closes its code panel so the picture shows only the example. */
async function show(page: Page, section: Section): Promise<Locator> {
  const root = preview(page, section);
  await root.scrollIntoViewIfNeeded();
  await expect(root.locator('demo-section')).toBeVisible();
  const hideCode = page.locator(`[id="components-barcode-example-${section}"]`).getByRole('button', { name: 'Hide code' });
  if (await hideCode.isVisible()) await hideCode.click();
  return root;
}

test.describe('sd-barcode · Showcase', () => {
  test('[BC-E-03] keeps the exact mm size when printed: ABC-123 33 mm, EAN-13 37.29 mm, QR 14.5 mm', async ({ page }) => {
    await open(page, 390, 'light');
    await show(page, 'kich-thuoc-in');
    // On a 390px screen the codes may shrink; print must not.
    await page.emulateMedia({ media: 'print' });
    const width = async (autoId: string): Promise<number> => (await barcode(page, autoId).locator('svg').boundingBox())!.width;

    const code128 = await width('print-code128');
    expect(Math.abs(code128 - 33 * PX_PER_MM)).toBeLessThanOrEqual(0.1 * PX_PER_MM);
    expect(Math.abs(code128 - 124.72)).toBeLessThanOrEqual(0.38);
    expect(Math.abs((await width('print-ean13')) - 37.29 * PX_PER_MM)).toBeLessThanOrEqual(0.1 * PX_PER_MM);
    expect(Math.abs((await width('print-qr')) - 14.5 * PX_PER_MM)).toBeLessThanOrEqual(0.1 * PX_PER_MM);
    await page.emulateMedia({ media: 'screen' });
  });

  test('shows the data errors and counts sdError once per code', async ({ page }) => {
    await open(page, 1440, 'light');
    await show(page, 'qr');
    const root = await show(page, 'loi-du-lieu');
    await expect(root.locator('.sd-barcode__error')).toHaveCount(4);
    await expect(barcode(page, 'error-no-encoder')).toContainText('QR');
    await expect(root.locator('[data-error-log]')).toContainText('sdError: 4');
    await expect(barcode(page, 'qr').locator('svg[role="img"]')).toHaveAttribute('viewBox', /^0 0 29 /);
  });

  for (const width of WIDTHS) {
    for (const theme of THEMES) {
      test(`[BC-E-01][BC-V-01] ${width}px ${theme}: axe, black on white, no horizontal scroll, screenshots`, async ({ page }) => {
        await open(page, width, theme);
        for (const section of SECTIONS) {
          const root = await show(page, section);
          await axe(page, root);
          if (test.info().project.name === 'asia-bangkok') {
            mkdirSync(EVIDENCE, { recursive: true });
            await root.screenshot({ path: resolve(EVIDENCE, `bc-v-01-${section}-${width}-${theme}.png`), animations: 'disabled' });
          }
        }
        // AC-08: the bars stay black on white in both themes.
        const colors = await barcode(page, 'code128-0').evaluate(element => ({
          bars: getComputedStyle(element.querySelector('path')!).fill,
          background: getComputedStyle(element.querySelector('svg')!).backgroundColor,
        }));
        expect(colors).toEqual({ bars: 'rgb(0, 0, 0)', background: 'rgb(255, 255, 255)' });

        const scroll = await page.evaluate(() => ({
          width: document.documentElement.scrollWidth,
          client: document.documentElement.clientWidth,
        }));
        expect(scroll.width).toBeLessThanOrEqual(scroll.client);
      });
    }
  }
});
