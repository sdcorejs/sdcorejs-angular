import {
  sdFormatPrintMargin,
  sdParsePrintMargin,
  sdPrintContentSize,
  sdPrintLabelLayout,
  sdPrintLabelPages,
  sdPrintPageCss,
  sdPrintPageSize,
} from './print-sheet.layout';
import { SD_PAPERS } from './print-sheet.model';

describe('sd-print-sheet layout', () => {
  it('[PRS-U-09] a paper without grid prints one label per page', () => {
    const layout = sdPrintLabelLayout({ items: 3, copies: 1, startAt: 4, grid: SD_PAPERS['label-100x150'].grid });
    expect(layout).toEqual({ perPage: 1, startAt: 0, labels: 3, cells: 3, pages: 3 });
    const pages = sdPrintLabelPages(layout, 1);
    expect(pages.map(page => page.map(cell => (cell.kind === 'label' ? cell.index : -1)))).toEqual([[0], [1], [2]]);
  });

  it('[PRS-U-10] 30 items on a4-3x8 from cell 6 fill 35 cells on 2 pages and leave the first 5 empty', () => {
    const layout = sdPrintLabelLayout({ items: 30, copies: 1, startAt: 5, grid: SD_PAPERS['a4-3x8'].grid });
    expect(layout).toEqual({ perPage: 24, startAt: 5, labels: 30, cells: 35, pages: 2 });
    const pages = sdPrintLabelPages(layout, 1);
    expect(pages.map(page => page.length)).toEqual([24, 11]);
    expect(pages[0].slice(0, 5).every(cell => cell.kind === 'blank')).toBeTrue();
    expect(pages[0][5]).toEqual({ kind: 'label', slot: 5, index: 0, copy: 0 });
    expect(pages[1].at(-1)).toEqual({ kind: 'label', slot: 34, index: 29, copy: 0 });
  });

  it('[PRS-U-11] 7 items × 2 copies on a4-3x8 is 14 cells on one page, copies of an item side by side', () => {
    const layout = sdPrintLabelLayout({ items: 7, copies: 2, startAt: 0, grid: SD_PAPERS['a4-3x8'].grid });
    expect(layout).toEqual({ perPage: 24, startAt: 0, labels: 14, cells: 14, pages: 1 });
    const [page] = sdPrintLabelPages(layout, 2);
    expect(page.slice(0, 4)).toEqual([
      { kind: 'label', slot: 0, index: 0, copy: 0 },
      { kind: 'label', slot: 1, index: 0, copy: 1 },
      { kind: 'label', slot: 2, index: 1, copy: 0 },
      { kind: 'label', slot: 3, index: 1, copy: 1 },
    ]);
  });

  it('keeps counts whole and in range', () => {
    const grid = SD_PAPERS['a4-3x8'].grid;
    expect(sdPrintLabelLayout({ items: 0, copies: 3, startAt: 5, grid })).toEqual({
      perPage: 24,
      startAt: 5,
      labels: 0,
      cells: 0,
      pages: 0,
    });
    expect(sdPrintLabelLayout({ items: 2.9, copies: 0, startAt: -4, grid }).labels).toBe(2);
    expect(sdPrintLabelLayout({ items: 2, copies: Number.NaN, startAt: 99, grid })).toEqual({
      perPage: 24,
      startAt: 23,
      labels: 2,
      cells: 25,
      pages: 2,
    });
    expect(sdPrintLabelLayout({ items: 240, copies: 1, startAt: 0, grid }).pages).toBe(10);
    expect(sdPrintLabelLayout({ items: 200, copies: 1, startAt: 0, grid: undefined }).pages).toBe(200);
  });

  it('parses 1 to 4 margin lengths in mm like the CSS shorthand', () => {
    expect(sdParsePrintMargin('10mm')).toEqual({ top: 10, right: 10, bottom: 10, left: 10 });
    expect(sdParsePrintMargin(' 5mm  8mm ')).toEqual({ top: 5, right: 8, bottom: 5, left: 8 });
    expect(sdParsePrintMargin('5mm 8mm 6mm')).toEqual({ top: 5, right: 8, bottom: 6, left: 8 });
    expect(sdParsePrintMargin('1mm 2mm 3mm 4.5mm')).toEqual({ top: 1, right: 2, bottom: 3, left: 4.5 });
    expect(sdParsePrintMargin('0')).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
    for (const invalid of ['', '10px', '-2mm', 'auto', '1mm 2mm 3mm 4mm 5mm', '1cm', null, undefined]) {
      expect(sdParsePrintMargin(invalid)).withContext(String(invalid)).toBeNull();
    }
    expect(sdFormatPrintMargin(sdParsePrintMargin('10mm')!)).toBe('10mm');
    expect(sdFormatPrintMargin(sdParsePrintMargin('5mm 8mm')!)).toBe('5mm 8mm');
    expect(sdFormatPrintMargin(sdParsePrintMargin('5mm 8mm 6mm')!)).toBe('5mm 8mm 6mm');
    expect(sdFormatPrintMargin(sdParsePrintMargin('1mm 2mm 3mm 4mm')!)).toBe('1mm 2mm 3mm 4mm');
  });

  it('turns the page for landscape and subtracts the margins from the printable area', () => {
    expect(sdPrintPageSize(SD_PAPERS.A5, 'portrait')).toEqual({ width: 148, height: 210 });
    expect(sdPrintPageSize(SD_PAPERS.A5, 'landscape')).toEqual({ width: 210, height: 148 });
    expect(sdPrintContentSize({ width: 148, height: 210 }, { top: 10, right: 10, bottom: 10, left: 10 })).toEqual({
      width: 128,
      height: 190,
    });
    expect(sdPrintContentSize({ width: 50, height: 30 }, { top: 20, right: 30, bottom: 20, left: 30 })).toEqual({ width: 1, height: 1 });
  });

  it('writes the @page box and print rules that only keep the marked chain', () => {
    const css = sdPrintPageCss({ width: 148, height: 210 }, '10mm');
    expect(css).toContain('@page { size: 148mm 210mm; margin: 10mm; }');
    expect(css).toContain('@media print');
    expect(css).toContain('[data-sd-print-path] > :not([data-sd-print-path], [data-sd-print-root]) { display: none !important; }');
    expect(css).not.toContain(':has(');
    expect(css).not.toContain('visibility');
  });
});
