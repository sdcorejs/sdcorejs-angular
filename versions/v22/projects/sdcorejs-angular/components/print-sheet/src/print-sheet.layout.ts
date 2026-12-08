import type { SdPaper, SdPaperGrid, SdPrintSheetOrientation } from './print-sheet.model';

/** Page margin in mm, in CSS order. */
export interface SdPrintMargins {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

/** Size of the printed page in mm, after the orientation. */
export interface SdPrintPageSize {
  readonly width: number;
  readonly height: number;
}

/** How a label run fills the pages. */
export interface SdPrintLabelLayout {
  /** Cells on one page: `cols × rows` with a grid, `1` without. */
  readonly perPage: number;
  /** Empty cells before the first label (a sheet that was already used). `0` without a grid. */
  readonly startAt: number;
  /** `items × copies`. */
  readonly labels: number;
  /** `startAt + labels`, or `0` when there is no label. */
  readonly cells: number;
  /** `ceil(cells / perPage)`. */
  readonly pages: number;
}

/** One cell of a label page: an empty cell of a used sheet, or copy `copy` of item `index`. */
export type SdPrintCell =
  | { readonly kind: 'blank'; readonly slot: number }
  | { readonly kind: 'label'; readonly slot: number; readonly index: number; readonly copy: number };

const MM_LENGTH = /^(?:0|(\d+(?:\.\d+)?|\.\d+)mm)$/;

/**
 * Parses a CSS `margin` of 1 to 4 lengths in `mm` (`0` without a unit is allowed). Returns `null` for anything else,
 * such as another unit, a negative length or `auto`.
 */
export function sdParsePrintMargin(value: string | null | undefined): SdPrintMargins | null {
  const parts = (value ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length < 1 || parts.length > 4) return null;
  const lengths: number[] = [];
  for (const part of parts) {
    const match = MM_LENGTH.exec(part);
    if (!match) return null;
    lengths.push(match[1] === undefined ? 0 : Number(match[1]));
  }
  const [top, right = top, bottom = top, left = right] = lengths;
  return { top, right, bottom, left };
}

/** CSS text of parsed margins, one length per side collapsed like the shorthand. */
export function sdFormatPrintMargin(margins: SdPrintMargins): string {
  const { top, right, bottom, left } = margins;
  const mm = (value: number): string => `${round(value)}mm`;
  if (top === right && top === bottom && top === left) return mm(top);
  if (top === bottom && right === left) return `${mm(top)} ${mm(right)}`;
  if (right === left) return `${mm(top)} ${mm(right)} ${mm(bottom)}`;
  return `${mm(top)} ${mm(right)} ${mm(bottom)} ${mm(left)}`;
}

/** Size of the page: the paper, turned when `landscape`. */
export function sdPrintPageSize(paper: SdPaper, orientation: SdPrintSheetOrientation): SdPrintPageSize {
  const { width, height } = paper;
  return orientation === 'landscape' ? { width: height, height: width } : { width, height };
}

/** Printable area of a page: the page without its margins. Never below 1 mm. */
export function sdPrintContentSize(page: SdPrintPageSize, margins: SdPrintMargins): SdPrintPageSize {
  return {
    width: Math.max(1, page.width - margins.left - margins.right),
    height: Math.max(1, page.height - margins.top - margins.bottom),
  };
}

const whole = (value: number, fallback: number): number => (Number.isFinite(value) ? Math.floor(value) : fallback);

/**
 * Cells and pages of a label run. Each item is repeated `copies` times (copies of one item are next to each other).
 * On a grid paper the first `startAt` cells stay empty and a page holds `cols × rows` cells; without a grid, every
 * label is one page and `startAt` does not apply.
 */
export function sdPrintLabelLayout(input: {
  readonly items: number;
  readonly copies: number;
  readonly startAt: number;
  readonly grid?: SdPaperGrid | null;
}): SdPrintLabelLayout {
  const grid = input.grid;
  const perPage = grid ? Math.max(1, whole(grid.cols, 1)) * Math.max(1, whole(grid.rows, 1)) : 1;
  const copies = Math.max(1, whole(input.copies, 1));
  const items = Math.max(0, whole(input.items, 0));
  const startAt = grid ? Math.min(perPage - 1, Math.max(0, whole(input.startAt, 0))) : 0;
  const labels = items * copies;
  const cells = labels ? startAt + labels : 0;
  return { perPage, startAt, labels, cells, pages: Math.ceil(cells / perPage) };
}

/** The cells of every page of `layout`, in print order. `copies` must be the value the layout was made with. */
export function sdPrintLabelPages(layout: SdPrintLabelLayout, copies: number): SdPrintCell[][] {
  const perCopy = Math.max(1, whole(copies, 1));
  const pages: SdPrintCell[][] = [];
  for (let slot = 0; slot < layout.cells; slot++) {
    const page = Math.floor(slot / layout.perPage);
    if (!pages[page]) pages[page] = [];
    if (slot < layout.startAt) {
      pages[page].push({ kind: 'blank', slot });
    } else {
      const label = slot - layout.startAt;
      pages[page].push({ kind: 'label', slot, index: Math.floor(label / perCopy), copy: label % perCopy });
    }
  }
  return pages;
}

const round = (value: number): number => Math.round(value * 1000) / 1000;

/** Attribute of the one `<style>` the active sheet puts in `<head>`. */
export const SD_PRINT_STYLE_ATTRIBUTE = 'data-sd-print-sheet';
/** Marks every ancestor of the active sheet, so the print rules can hide their other children. */
export const SD_PRINT_PATH_ATTRIBUTE = 'data-sd-print-path';
/** Marks the host of the active sheet. */
export const SD_PRINT_ROOT_ATTRIBUTE = 'data-sd-print-root';

/**
 * Text of the `<style>` of the active sheet: the `@page` box, and print rules that keep only the sheet. Every
 * ancestor of the sheet is turned into a plain block that does not clip, and their other children are hidden, so
 * an application shell (fixed header, scrolling panes, tab panels) needs no print CSS of its own.
 */
export function sdPrintPageCss(page: SdPrintPageSize, margin: string): string {
  const path = `[${SD_PRINT_PATH_ATTRIBUTE}]`;
  const root = `[${SD_PRINT_ROOT_ATTRIBUTE}]`;
  return [
    `@page { size: ${round(page.width)}mm ${round(page.height)}mm; margin: ${margin}; }`,
    '@media print {',
    `  ${path} > :not(${path}, ${root}) { display: none !important; }`,
    `  ${path}, ${root} {`,
    '    display: block !important; position: static !important; float: none !important; inset: auto !important;',
    '    width: auto !important; min-width: 0 !important; max-width: none !important;',
    '    height: auto !important; min-height: 0 !important; max-height: none !important;',
    '    margin: 0 !important; padding: 0 !important; border: 0 !important; box-shadow: none !important;',
    '    overflow: visible !important; transform: none !important; filter: none !important; contain: none !important;',
    '    background: white !important; color: black !important; color-scheme: light !important;',
    '  }',
    '}',
  ].join('\n');
}
