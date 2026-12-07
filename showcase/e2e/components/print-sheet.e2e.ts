import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { axe } from './schedule.support';

// E2E of sd-print-sheet on its Showcase page (issue #179): what prints (media print and the PDF of Chromium), the
// page size of the PDF, dark mode, the 390px toolbar, axe, timings of large runs and the evidence pictures.
// The print dialog itself is not opened: window.print is replaced, and the PDF of page.pdf() stands in for paper.

const PAGE = '/v/latest/components/print-sheet/examples';
const SECTIONS = {
  receipt: 'phieu-thu-kho-a5',
  parcel: 'nhan-kien-100-150-mm',
  sheet: 'to-nhan-a4-3-8-dung-do',
  states: 'trang-thai-chuan-bi-rong-nhan-loi',
  dark: 'dark-mode',
} as const;
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
] as const;
const THEMES = ['light', 'dark'] as const;
// 1 mm in PDF points; the PDF size check allows 1 pt.
const MM = 72 / 25.4;
// why: Playwright loads the e2e files as CommonJS here, so __dirname instead of import.meta.url.
const EVIDENCE = resolve(__dirname, '../../..', '.sdcorejs/handoff/issue-179');

type Example = keyof typeof SECTIONS;
type Theme = (typeof THEMES)[number];

interface PdfPage {
  readonly width: number;
  readonly height: number;
  readonly text: string;
}

declare global {
  interface Window {
    __prints: number;
  }
}

// Printing does not depend on the time zone: the UTC project skips (like the record-360 print test).
test.beforeEach(async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'asia-bangkok', 'zone-independent');
  await page.addInitScript(() => {
    localStorage.setItem('sdcorejs.docs.lang', 'vi');
    localStorage.setItem('sd-core.language', 'vi');
    window.__prints = 0;
    // The dialog closes right away: the browser fires afterprint once the user leaves it.
    window.print = () => {
      window.__prints++;
      setTimeout(() => window.dispatchEvent(new Event('afterprint')), 50);
    };
  });
});

const sheetOf = (page: Page, example: Example): Locator => page.locator(`[data-autoid="components-print-sheet-${example}"]`);
const part = (page: Page, example: Example, name: string): Locator =>
  page.locator(`[data-autoid="components-print-sheet-${example}-${name}"]`);
const articleOf = (page: Page, example: Example): Locator => page.locator(`[id="components-print-sheet-example-${SECTIONS[example]}"]`);
const previewOf = (page: Page, example: Example): Locator =>
  page.locator(`[id="components-print-sheet-example-${SECTIONS[example]}-preview"]`);

/**
 * Opens one example and returns its sheet. A page prints with one sheet, so the examples share it: when another
 * example holds the sheet, this one shows a button that moves it here.
 */
async function open(page: Page, example: Example, navigate = true): Promise<Locator> {
  if (navigate) await page.goto(PAGE);
  const article = articleOf(page, example);
  await article.scrollIntoViewIfNeeded();
  const sheet = sheetOf(page, example);
  const closed = previewOf(page, example).locator('app-print-sheet-demo-closed');
  await expect(sheet.or(closed)).toBeVisible();
  if (await closed.isVisible()) await closed.getByRole('button', { name: 'Mở khung in ở đây' }).click();
  await expect(sheet).toBeVisible();
  const hideCode = article.getByRole('button', { name: /Hide code|Ẩn code|Ẩn mã/ });
  if (await hideCode.isVisible().catch(() => false)) await hideCode.click();
  await article.scrollIntoViewIfNeeded();
  return sheet;
}

async function setTheme(page: Page, theme: Theme): Promise<void> {
  await page.evaluate(value => {
    if (value === 'dark') document.documentElement.setAttribute('data-sd-theme', 'dark');
    else document.documentElement.removeAttribute('data-sd-theme');
  }, theme);
}

/** Page sizes (pt) and text of a PDF, read with the pdfjs-dist of the Showcase. */
async function readPdf(data: Buffer, pages: 'all' | 'ends' = 'all'): Promise<{ count: number; pages: PdfPage[] }> {
  // why: pdfjs-dist ships ES modules only; a real dynamic import (not turned into require) loads it from CommonJS.
  const load = new Function('specifier', 'return import(specifier)') as (specifier: string) => Promise<typeof import('pdfjs-dist')>;
  const pdfjs = await load('pdfjs-dist/legacy/build/pdf.mjs');
  const document = await pdfjs.getDocument({ data: new Uint8Array(data), isEvalSupported: false, useSystemFonts: false }).promise;
  const numbers = pages === 'all' ? [...Array(document.numPages).keys()].map(index => index + 1) : [1, document.numPages];
  const result: PdfPage[] = [];
  for (const number of numbers) {
    const pdfPage = await document.getPage(number);
    const viewport = pdfPage.getViewport({ scale: 1 });
    const content = await pdfPage.getTextContent();
    const text = content.items.map(item => ('str' in item ? item.str : '')).join(' ');
    result.push({ width: viewport.width, height: viewport.height, text: text.normalize('NFC').replace(/\s+/g, ' ') });
  }
  const count = document.numPages;
  await document.destroy();
  return { count, pages: result };
}

function expectPageSize(pdfPage: PdfPage, widthMm: number, heightMm: number, context: string): void {
  expect(Math.abs(pdfPage.width - widthMm * MM), `${context} width ${pdfPage.width}`).toBeLessThanOrEqual(1);
  expect(Math.abs(pdfPage.height - heightMm * MM), `${context} height ${pdfPage.height}`).toBeLessThanOrEqual(1);
}

/** Text the page shows, normalised: the whole body, and the pages of `sheet`. */
async function shownText(sheet: Locator): Promise<{ body: string; sheet: string }> {
  return sheet.evaluate(host => {
    const normalise = (value: string): string => value.replace(/\s+/g, ' ').trim();
    return {
      body: normalise(document.body.innerText),
      sheet: normalise((host.querySelector('.sd-print-sheet__pages') as HTMLElement).innerText),
    };
  });
}

/** Every label box lies inside the box of its page (CSS px, media print). */
async function labelsInsidePages(sheet: Locator): Promise<{ pages: number; labels: number; outside: string[] }> {
  return sheet.evaluate(host => {
    const outside: string[] = [];
    const pages = [...host.querySelectorAll<HTMLElement>('.sd-print-sheet__page:not([data-dropped])')];
    let labels = 0;
    for (const pageElement of pages) {
      const box = pageElement.getBoundingClientRect();
      for (const label of pageElement.querySelectorAll<HTMLElement>('.sd-print-sheet__label')) {
        labels++;
        const cell = label.getBoundingClientRect();
        if (cell.left < box.left - 0.5 || cell.right > box.right + 0.5 || cell.top < box.top - 0.5 || cell.bottom > box.bottom + 0.5)
          outside.push(`${pageElement.dataset['page']}:${label.dataset['index'] ?? 'blank'}`);
      }
    }
    return { pages: pages.length, labels, outside };
  });
}

// Examples whose toolbar has sd-input-number (copies, first cell).
const WITH_INPUT_NUMBER = new Set<Example>(['parcel', 'sheet', 'states']);
const AXE = resolve(__dirname, '../../..', 'versions/v19/node_modules/axe-core/axe.min.js');

/**
 * `axe()` of schedule.support, except one finding that is not in sd-print-sheet: sd-input-number (like sd-input,
 * sd-date, sd-datetime and sd-autocomplete) sets `autocomplete` to its own id to keep browser autofill away, which axe
 * reports as `autocomplete-valid`. Only that rule on those inputs is set aside, and counted; anything else serious
 * or critical fails. Returns the number of inputs set aside.
 */
async function axeBesideInputNumber(page: Page, root: Locator): Promise<number> {
  await page.addScriptTag({ path: AXE });
  const handle = await root.elementHandle();
  const result = await page.evaluate(async element => {
    type Node = { target: string[] };
    type Violation = { id: string; impact: string; nodes: Node[] };
    const run = (await (window.axe.run as (context: Element) => Promise<{ violations: Violation[] }>)(element!)).violations;
    const known = (violation: Violation, node: Node): boolean =>
      violation.id === 'autocomplete-valid' &&
      !!document.querySelector(node.target.join(' '))?.closest('sd-input-number.sd-print-sheet__number');
    const serious = run.filter(violation => violation.impact === 'serious' || violation.impact === 'critical');
    return {
      violations: serious
        .filter(violation => violation.nodes.some(node => !known(violation, node)))
        .map(violation => `${violation.id} (${violation.impact})`),
      known: serious.reduce((count, violation) => count + violation.nodes.filter(node => known(violation, node)).length, 0),
    };
  }, handle);
  expect(result.violations).toEqual([]);
  expect(result.known).toBeGreaterThan(0);
  return result.known;
}

/** Clicks a demo sd-button. sd-button drops a click that comes within 300 ms of the previous one. */
async function toggle(page: Page, autoId: string): Promise<void> {
  await page.waitForTimeout(350);
  await page.locator(`[data-autoid="components-button-${autoId}"]`).click();
}

function writeEvidence(name: string, data: Buffer | string): void {
  mkdirSync(EVIDENCE, { recursive: true });
  writeFileSync(resolve(EVIDENCE, name), data);
}

test.describe('sd-print-sheet on the Showcase', () => {
  test('[PRS-E-01][PRS-E-02] the A5 receipt prints alone: shell and toolbar hidden, one 148×210 mm PDF page', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const sheet = await open(page, 'receipt');
    const style = page.locator('head style[data-sd-print-sheet]');
    await expect(style).toHaveCount(1);
    expect(await style.textContent()).toContain('@page { size: 148mm 210mm; margin: 10mm; }');

    // The print button goes through the adapter, then gives the focus back and announces the print.
    const print = part(page, 'receipt', 'print').locator('button');
    await print.click();
    await expect.poll(() => page.evaluate(() => window.__prints)).toBe(1);
    await expect(part(page, 'receipt', 'live')).toHaveText('Đã gửi bản in tới hộp thoại in');
    await expect(print).toBeFocused();

    await page.emulateMedia({ media: 'print' });
    await expect(part(page, 'receipt', 'toolbar')).toBeHidden();
    await expect(page.locator('.example__header').first()).toBeHidden();
    await expect(page.locator('h1, h2').first()).toBeHidden();
    await expect(sheet.locator('.receipt')).toBeVisible();
    const text = await shownText(sheet);
    expect(text.sheet).toContain('PT-2026-0412');
    expect(text.body).toBe(text.sheet);

    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    writeEvidence('prs-e-02-receipt-a5.pdf', pdf);
    const { count, pages } = await readPdf(pdf);
    expect(count).toBe(1);
    expectPageSize(pages[0], 148, 210, 'A5');
    expect(pages[0].text).toContain('PT-2026-0412');
    expect(pages[0].text).toContain('24.640.000');
    for (const outside of ['Print Sheet', 'Khổ giấy', 'Xem trước', 'Mở khung in', 'Examples', 'sd-print-sheet'])
      expect(pages[0].text, outside).not.toContain(outside);
  });

  test('[PRS-E-03] 3 parcels print 3 pages of 100×150 mm; the a4-3x8 sheet from cell 6 keeps every cell on its page', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const parcel = await open(page, 'parcel');
    await expect(part(page, 'parcel', 'summary')).toHaveText('3 nhãn · 3 trang');
    await page.emulateMedia({ media: 'print' });
    expect(await labelsInsidePages(parcel)).toEqual({ pages: 3, labels: 3, outside: [] });
    const parcels = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    writeEvidence('prs-e-03-parcel-100x150.pdf', parcels);
    const parcelPdf = await readPdf(parcels);
    expect(parcelPdf.count).toBe(3);
    parcelPdf.pages.forEach((pdfPage, index) => {
      expectPageSize(pdfPage, 100, 150, `parcel page ${index + 1}`);
      expect(pdfPage.text).toContain(`VD-2026-00000${index + 1}`);
    });

    await page.emulateMedia({ media: 'screen' });
    const sheet = await open(page, 'sheet', false);
    await expect(part(page, 'sheet', 'summary')).toHaveText('30 nhãn · 2 trang');
    await expect(part(page, 'sheet', 'page-1').locator('[data-blank]')).toHaveCount(5);
    await expect(part(page, 'sheet', 'page-1').locator('.sd-print-sheet__label')).toHaveCount(24);
    await expect(part(page, 'sheet', 'page-2').locator('.sd-print-sheet__label')).toHaveCount(11);

    // copies=2 from the toolbar: 60 labels from cell 6 is 65 cells on 3 pages, copies of a code side by side.
    const copies = part(page, 'sheet', 'copies').locator('input');
    await copies.fill('2');
    await copies.press('Tab');
    await expect(part(page, 'sheet', 'summary')).toHaveText('60 nhãn · 3 trang');
    await expect(page.locator('[data-autoid="sheet-readout"]')).toHaveText('startAt = 5 · copies = 2');
    const order = await part(page, 'sheet', 'page-1')
      .locator('.sd-print-sheet__label:not([data-blank])')
      .evaluateAll(cells =>
        cells.slice(0, 4).map(cell => `${(cell as HTMLElement).dataset['index']}.${(cell as HTMLElement).dataset['copy']}`)
      );
    expect(order).toEqual(['0.0', '0.1', '1.0', '1.1']);
    await copies.fill('1');
    await copies.press('Tab');
    await expect(part(page, 'sheet', 'summary')).toHaveText('30 nhãn · 2 trang');

    await page.emulateMedia({ media: 'print' });
    expect(await labelsInsidePages(sheet)).toEqual({ pages: 2, labels: 35, outside: [] });
    const sheets = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    writeEvidence('prs-e-03-sheet-a4-3x8-start-6.pdf', sheets);
    const sheetPdf = await readPdf(sheets);
    expect(sheetPdf.count).toBe(2);
    sheetPdf.pages.forEach((pdfPage, index) => expectPageSize(pdfPage, 210, 297, `a4-3x8 page ${index + 1}`));
    expect(sheetPdf.pages[0].text).toContain('SKU-1001');
    expect(sheetPdf.pages[1].text).toContain('SKU-1030');
  });

  test('[PRS-E-03] failed labels are left out of the print', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const sheet = await open(page, 'states');
    await expect(part(page, 'states', 'errors')).toContainText('2 nhãn lỗi, sẽ bị bỏ qua khi in');
    await expect(part(page, 'states', 'summary')).toHaveText('10 nhãn · 10 trang');
    await expect(page.locator('[data-autoid="states-readout"]')).toContainText('#4 mã không đủ 8 chữ số');
    await expect(sheet.locator('.sd-print-sheet__label[data-failed]')).toHaveCount(2);
    await page.emulateMedia({ media: 'print' });
    const pdf = await readPdf(await page.pdf({ preferCSSPageSize: true, printBackground: true }));
    expect(pdf.count).toBe(10);
    pdf.pages.forEach((pdfPage, index) => expectPageSize(pdfPage, 50, 30, `shelf page ${index + 1}`));
    expect(pdf.pages.map(pdfPage => pdfPage.text).join(' ')).not.toContain('X12');
  });

  test('[PRS-E-04] dark mode: the paper stays white and prints black on white', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const sheet = await open(page, 'dark');
    await setTheme(page, 'dark');
    const colours = (): Promise<{ page: string; text: string; ground: string }> =>
      sheet.evaluate(host => ({
        page: getComputedStyle(host.querySelector('.sd-print-sheet__page')!).backgroundColor,
        text: getComputedStyle(host.querySelector('.handover')!).color,
        ground: getComputedStyle(host.querySelector('.sd-print-sheet__preview')!).backgroundColor,
      }));
    const screen = await colours();
    expect(screen.page).toBe('rgb(255, 255, 255)');
    expect(screen.ground).not.toBe('rgb(255, 255, 255)');

    await page.emulateMedia({ media: 'print' });
    const printed = await colours();
    expect(printed.text).toBe('rgb(0, 0, 0)');
    expect(printed.page).toBe('rgb(255, 255, 255)');
    const body = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(['rgb(255, 255, 255)', 'rgba(0, 0, 0, 0)']).toContain(body);
    const pdf = await readPdf(await page.pdf({ preferCSSPageSize: true, printBackground: true }));
    expect(pdf.count).toBe(1);
    expectPageSize(pdf.pages[0], 210, 148, 'A5 landscape');
  });

  test('[PRS-E-05] at 390px the toolbar wraps, the page does not scroll sideways and the preview fits', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const sheet = await open(page, 'sheet');
    const tops = await part(page, 'sheet', 'toolbar').evaluate(toolbar =>
      [...toolbar.children].filter(child => (child as HTMLElement).offsetWidth > 0).map(child => (child as HTMLElement).offsetTop)
    );
    expect(new Set(tops).size, `toolbar rows ${tops}`).toBeGreaterThan(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    const region = page.getByRole('region', { name: 'Xem trước bản in' });
    await expect(region).toHaveAttribute('aria-describedby', /.+/);
    expect(await region.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
    expect(await sheet.locator('.sd-print-sheet__pages').getAttribute('aria-hidden')).toBeNull();
    // `fit`: the scale in the caption is the one of the pages.
    const caption = (await sheet.locator('.sd-print-sheet__caption').textContent())!;
    const scale = Number(/(\d+)%/.exec(caption)![1]);
    expect(scale).toBeLessThan(100);
    const width = await part(page, 'sheet', 'page-1').evaluate(node => node.getBoundingClientRect().width);
    expect(Math.abs(width - ((210 * 96) / 25.4) * (scale / 100))).toBeLessThan(6);
  });

  for (const viewport of VIEWPORTS) {
    test(`[PRS-A-01] axe on every example at ${viewport.width}px in light and dark`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize(viewport);
      await page.goto(PAGE);
      let known = 0;
      for (const example of Object.keys(SECTIONS) as Example[]) {
        await open(page, example, false);
        for (const theme of THEMES) {
          await setTheme(page, theme);
          if (WITH_INPUT_NUMBER.has(example)) known += await axeBesideInputNumber(page, previewOf(page, example));
          else await axe(page, previewOf(page, example));
        }
        await setTheme(page, 'light');
      }
      test.info().annotations.push({ type: 'known sd-input-number autocomplete-valid nodes', description: String(known) });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    });
  }

  test('[PRS-E-06] 240 labels on a4-3x8 and 200 labels of 100×150 mm render and print to PDF', async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const timings: Record<string, number> = {};

    await open(page, 'sheet');
    // The whole sheet from cell 1: 240 labels fill 10 pages.
    const startAt = part(page, 'sheet', 'start-at').locator('input');
    await startAt.fill('1');
    await startAt.press('Tab');
    await expect(page.locator('[data-autoid="sheet-readout"]')).toHaveText('startAt = 0 · copies = 1');
    let started = Date.now();
    await page.locator('[data-autoid="components-button-sheet-sample"]').click();
    await expect(part(page, 'sheet', 'summary')).toHaveText('240 nhãn · 10 trang');
    await expect(part(page, 'sheet', 'page-10').locator('.sd-print-sheet__label')).toHaveCount(24);
    timings['a4-3x8 240 render ms'] = Date.now() - started;
    await page.emulateMedia({ media: 'print' });
    started = Date.now();
    const sheetPdf = await readPdf(await page.pdf({ preferCSSPageSize: true, printBackground: true }), 'ends');
    timings['a4-3x8 240 pdf ms'] = Date.now() - started;
    expect(sheetPdf.count).toBe(10);

    await page.emulateMedia({ media: 'screen' });
    await open(page, 'parcel', false);
    started = Date.now();
    await page.locator('[data-autoid="components-button-parcel-sample"]').click();
    await expect(part(page, 'parcel', 'summary')).toHaveText('200 nhãn · 200 trang');
    await expect(part(page, 'parcel', 'page-200')).toHaveCount(1);
    timings['label-100x150 200 render ms'] = Date.now() - started;
    await page.emulateMedia({ media: 'print' });
    started = Date.now();
    const parcelPdf = await readPdf(await page.pdf({ preferCSSPageSize: true, printBackground: true }), 'ends');
    timings['label-100x150 200 pdf ms'] = Date.now() - started;
    expect(parcelPdf.count).toBe(200);
    expectPageSize(parcelPdf.pages[1], 100, 150, 'parcel page 200');

    for (const [type, value] of Object.entries(timings)) test.info().annotations.push({ type, description: String(value) });
    writeEvidence('prs-e-06-timings.json', `${JSON.stringify(timings, null, 2)}\n`);
  });
});

test.describe('sd-print-sheet evidence pictures', () => {
  for (const viewport of VIEWPORTS) {
    test(`[PRS-V-01][PRS-V-02] pictures at ${viewport.width}px in light and dark`, async ({ page }) => {
      test.setTimeout(240_000);
      await page.setViewportSize(viewport);
      await page.goto(PAGE);
      const wide = viewport.width === 1440;
      const shot = async (example: Example, name: string, theme: Theme): Promise<void> => {
        mkdirSync(EVIDENCE, { recursive: true });
        await page.mouse.move(0, 0);
        await articleOf(page, example).scrollIntoViewIfNeeded();
        await previewOf(page, example).screenshot({
          path: resolve(EVIDENCE, `prs-v-${viewport.width}-${theme}-${name}.png`),
          animations: 'disabled',
        });
      };
      for (const theme of THEMES) {
        await setTheme(page, theme);
        await open(page, 'receipt', false);
        await shot('receipt', 'receipt-a5', theme);
        if (wide) {
          // The print button: hover, then keyboard focus.
          const toolbar = part(page, 'receipt', 'toolbar');
          await part(page, 'receipt', 'print').locator('button').hover();
          await toolbar.screenshot({
            path: resolve(EVIDENCE, `prs-v-${viewport.width}-${theme}-toolbar-hover.png`),
            animations: 'disabled',
          });
          await page.mouse.move(0, 0);
          await part(page, 'receipt', 'print').locator('button').focus();
          await page.keyboard.press('Shift+Tab');
          await page.keyboard.press('Tab');
          await toolbar.screenshot({
            path: resolve(EVIDENCE, `prs-v-${viewport.width}-${theme}-toolbar-focus.png`),
            animations: 'disabled',
          });
          await open(page, 'parcel', false);
          await shot('parcel', 'parcel-100x150', theme);
        }
        await open(page, 'sheet', false);
        await shot('sheet', 'sheet-a4-3x8-start-6', theme);
        await open(page, 'states', false);
        await expect(part(page, 'states', 'errors')).toBeVisible();
        await shot('states', 'label-errors', theme);
        if (wide) {
          await toggle(page, 'states-preparing');
          await expect(part(page, 'states', 'preparing')).toBeVisible();
          await shot('states', 'preparing', theme);
          await toggle(page, 'states-preparing');
          await expect(part(page, 'states', 'preparing')).toHaveCount(0);
          await toggle(page, 'states-empty');
          await expect(part(page, 'states', 'empty')).toBeVisible();
          await expect(part(page, 'states', 'print').locator('button')).toBeDisabled();
          await shot('states', 'empty-print-disabled', theme);
          await toggle(page, 'states-empty');
          await expect(part(page, 'states', 'empty')).toHaveCount(0);
          await open(page, 'dark', false);
          await shot('dark', 'dark-example', theme);
        }
      }
      await setTheme(page, 'light');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    });
  }
});
