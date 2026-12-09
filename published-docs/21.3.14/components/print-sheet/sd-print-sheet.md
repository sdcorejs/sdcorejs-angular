# `<sd-print-sheet>`

**Type**: Standalone component
**Selector**: `sd-print-sheet`
**Import path**: `@sdcorejs/angular/components/print-sheet`
**Classes**: `SdPrintSheet<T>`, `SdPrintLabelDirective<T>`
**Change detection**: `OnPush`

## Purpose

A print frame with a paper size. It previews the pages at their real proportions and, when printed, sends only its own pages to the printer: the application shell, the menu, the toolbar of the sheet and everything else on the screen are left out, and the application writes no `@media print` rule.

Two modes:

- **Document**: the content you project (a receipt, a delivery note on A5 or A4).
- **Labels**: `ng-template[sdPrintLabel]` repeated for every item × copy, one label per page on a label paper (shipping label 100×150 mm, SKU or shelf label 50×30 mm) or in the cells of a sheet of labels (A4 sheet of 3×8).

The printed pages are always black on white, also in dark mode.

## Import

```ts
import { SdPrintLabelDirective, SdPrintSheet, SD_PAPERS, SD_PRINT_SHEET_ADAPTER } from '@sdcorejs/angular/components/print-sheet';
```

## Quick start

Document mode, a receipt on A5:

```html
<sd-print-sheet autoId="receipt" paper="A5" [papers]="['A5', 'A4']">
  <h1>Receipt R-0001</h1>
  <p>Received 1,250,000 for order SO-1042.</p>
</sd-print-sheet>
```

Label mode, one shipping label per parcel, with copies and the paper picker:

```ts
@Component({
  imports: [SdPrintSheet, SdPrintLabelDirective],
  template: `
    <sd-print-sheet autoId="parcels" [(paper)]="paper" [papers]="papers" [items]="parcels()" [(copies)]="copies" (sdAfterPrint)="markPrinted()">
      <ng-template [sdPrintLabel]="parcels()" let-parcel let-fail="fail">
        <shipping-label [parcel]="parcel" (invalid)="fail($event)" />
      </ng-template>
    </sd-print-sheet>
  `,
})
export class ParcelLabels {
  readonly paper = signal<SdPaperId | SdPaper>('label-100x150');
  readonly papers: SdPaperId[] = ['label-100x150', 'a4-3x8'];
  readonly copies = signal(1);
  readonly parcels = input.required<readonly Parcel[]>();
}
```

## API

### Inputs

| Input | Type | Default | Notes |
| --- | --- | --- | --- |
| `paper` | `SdPaperId \| SdPaper` | `'A4'` | Model: `[(paper)]`. The paper picker of the toolbar writes the entry of `papers` the user picks. An unknown id falls back to A4. |
| `papers` | `readonly (SdPaperId \| SdPaper)[]` | `[]` | Options of the paper picker. Empty: no picker. A current `paper` missing from the list is shown first. A paper is always picked: the picker is required and has no clear button. |
| `orientation` | `'portrait' \| 'landscape'` | `'portrait'` | `landscape` swaps the width and the height of the page. |
| `margin` | `string` | margin of the paper, else `'10mm'` | CSS `margin` of the page, 1 to 4 lengths in `mm` (`0` allowed). Anything else is reported in dev mode and the margin of the paper is used. |
| `items` | `readonly T[] \| null \| undefined` | `undefined` | Items of label mode. Label mode starts when the sheet holds an `ng-template[sdPrintLabel]`. |
| `copies` | `number` | `1` | Model: `[(copies)]`. Every item is printed `copies` times, copies side by side. Whole numbers from 1. |
| `startAt` | `number` | `0` | Model: `[(startAt)]`. Empty cells before the first label, for a sheet of labels that was already used. Only on a paper with a `grid`; at most `cols × rows - 1`. The toolbar shows it as "Start at cell" (`startAt + 1`). |
| `ready` | `boolean` | `true` | `false` while the content is being prepared: the print button shows a spinner and `print()` waits. `booleanAttribute`. |
| `progress` | `{ done: number; total: number } \| null` | `null` | Count shown in the preparing message while `ready` is `false`. |
| `preview` | `'fit' \| 'actual' \| false` | `'fit'` | `'fit'`: the pages shrink to the width of the preview (never grow). `'actual'`: 1 mm is 1 CSS mm. `false`: no preview on screen; the pages are still printed. |
| `hideToolbar` | `boolean` | `false` | Hides the toolbar (paper, copies, start cell, print button, `[sdPrintToolbar]`). `booleanAttribute`. |
| `autoId` | `string \| null` | `undefined` | E2E scope, see [E2E hooks](#e2e-hooks). |

### Outputs

| Output | Payload | Notes |
| --- | --- | --- |
| `sdBeforePrint` | `void` | `print()` is about to open the print dialog. |
| `sdAfterPrint` | `void` | The print dialog of `print()` has closed (`afterprint`). |
| `sdError` | `{ index: number; message: string }` | A label called `fail(message)`. Once per failed cell; `index` is the index of the item. With `copies > 1`, each copy that fails reports itself. |

`sdBeforePrint` and `sdAfterPrint` belong to `print()`. `Ctrl`/`Cmd`+`P` is not intercepted and emits neither.

### Methods

| Method | Returns | Notes |
| --- | --- | --- |
| `print()` | `Promise<void>` | Waits while `ready` is `false`, emits `sdBeforePrint`, opens the dialog through the adapter, and when it closes emits `sdAfterPrint`, moves focus back to the print button and announces "Sent {count} labels to the print dialog". Calls made while a dialog is open share the same promise. Rejects when another sheet is the active one, when the adapter throws, or when the sheet is destroyed first. Resolves at once on the server. |

### Content projection

| Slot | Type | Notes |
| --- | --- | --- |
| default | content | The document of document mode. |
| `ng-template[sdPrintLabel]` | template | One label. Context: `$implicit: T`, `index`, `copy`, `fail(message)`. Bind the items (`[sdPrintLabel]="items"`) for a typed `let-item`. |
| `[sdPrintToolbar]` | content | Controls of the application, in the toolbar before the print button. Hidden when printing. |

## Model

```ts
export type SdPaperId = 'A4' | 'A5' | 'label-100x150' | 'label-50x30' | 'a4-3x8';

export interface SdPaper {
  id: string;
  label?: string; // option text; built-in papers use core.component.print-sheet.paper.*
  width: number; // mm, portrait
  height: number; // mm, portrait
  unit: 'mm';
  grid?: { cols: number; rows: number; gapX?: number; gapY?: number }; // mm
  margin?: string; // page margin when the `margin` input is not set
}

export const SD_PAPERS: Readonly<Record<SdPaperId, SdPaper>>;

export interface SdPrintSheetAdapter {
  print(): void;
  onAfterPrint(callback: () => void): () => void;
}
export const SD_PRINT_SHEET_ADAPTER: InjectionToken<SdPrintSheetAdapter>; // optional
```

| `id` | Size | Margin | Use for |
| --- | --- | --- | --- |
| `'A4'` | 210×297 mm | `10mm` | Forms, records |
| `'A5'` | 148×210 mm | `10mm` | Receipts, delivery notes |
| `'label-100x150'` | 100×150 mm | `3mm` | Shipping and parcel labels (thermal printer) |
| `'label-50x30'` | 50×30 mm | `2mm` | SKU and shelf labels |
| `'a4-3x8'` | A4, 3×8 cells of 70×37 mm | `0mm`, no gap | Office label sheets |

Label sheets differ by maker. A sheet with other margins or gaps is your own `SdPaper`:

```ts
const SHEET_2X7: SdPaper = { id: 'sheet-2x7', label: 'A4 · 2×7', width: 210, height: 297, unit: 'mm', margin: '15mm 5mm', grid: { cols: 2, rows: 7, gapX: 3 } };
```

### Pages and cells

- A grid page holds `cols × rows` cells. Cells = `startAt` empty cells + `items × copies` labels; pages = `ceil(cells / (cols × rows))`.
- Without a grid, one label is one page and `startAt` does not apply.
- The `@page` margin frames the printable area; a printed page (and the grid) is the paper minus its margin.
- Labels never break across pages (`break-inside: avoid`); every page starts on a new sheet.
- The root element of the label template fills its cell (or its page without a grid): it needs no `height: 100%`. Further root elements follow at their own height.
- Document mode is one sheet that grows with its content. The preview draws a dashed line where each printed page ends; the browser paginates the content when printing (`break-inside: avoid` on table rows, images and figures). There is no other automatic page breaking.

## Printing

While the sheet is attached in the browser it is the **active print sheet**:

1. It puts one `<style data-sd-print-sheet>` in `<head>`: `@page { size: <W>mm <H>mm; margin: <margin>; }` and print rules. The style follows the paper, the orientation and the margin, and is removed with the sheet.
2. It marks its host (`data-sd-print-root`) and every ancestor up to `<html>` (`data-sd-print-path`). At print time, the other children of those ancestors are hidden and the ancestors become plain blocks that do not clip or scroll (no `:has()`, no `visibility`), so a fixed shell, scrolling panes and tab panels print nothing but the sheet.
3. The rules apply the whole time the sheet is attached, not only on `beforeprint`, so `Ctrl+P`, `print()`, Playwright `emulateMedia({ media: 'print' })` and `page.pdf()` give the same result. On `beforeprint` the marks are refreshed; when the sheet is hidden at that moment (an inactive tab panel), the style is turned off (`media="not all"`) and the browser prints the page as usual.

Only one sheet is active per page. A second sheet attached while one is active reports it with `console.error` in dev mode, adds no style and its `print()` rejects (its print button is locked). When the active sheet is destroyed, the next attached one takes over.

### Adapter

The browser dialog sits behind `SD_PRINT_SHEET_ADAPTER` (optional; the default uses `window.print()` and `afterprint`). Provide it to test the print flow without a dialog, or to print through another host:

```ts
providers: [{ provide: SD_PRINT_SHEET_ADAPTER, useValue: { print: () => kiosk.print(), onAfterPrint: done => kiosk.onDone(done) } }];
```

## Keyboard

| Key | Behavior |
| --- | --- |
| `Tab` | Paper → copies → start cell → `[sdPrintToolbar]` controls → Print → preview (the preview region is focusable so it can scroll) → focusable content of the preview. |
| `Ctrl`/`Cmd`+`P` | Not intercepted. While the sheet is shown, the browser prints only the sheet. When `ready` is `false` the pages printed are the ones already there, and the toolbar shows that the print is being prepared. |
| After `print()` | Focus returns to the Print button; the polite live region reads "Sent {count} labels to the print dialog" (document mode: "Sent the document to the print dialog"). |

## States

| State | Display |
| --- | --- |
| Default / hover / focus | Print button: `sd-button` fill, `md`. |
| Disabled | Nothing to print (document without content, label mode without items, every label failed): the Print button is locked and "Nothing to print yet" shows next to it. |
| Preparing (`ready=false`) | Print button shows its spinner; an info `sd-inform` reads "Preparing print ({done}/{total} labels)…" with `progress`, "Preparing print…" without. |
| Empty (label mode, `items` empty) | `sd-data-state` empty "Nothing to print yet" instead of the preview. |
| Label error | A warning `sd-inform`: "{count} labels have errors and will be skipped when printing". The failed cell has an error frame and "Label {index}: {message}" in the preview; it is blank in print (a page left without any label is not printed). The other labels print. |
| Sent | "Sent {count} labels to the print dialog" in the live region; focus on the Print button. |
| Inactive (another sheet is active) | Print button locked; `print()` rejects. |

## Accessibility

- The preview is a `role="region"` named "Print preview", described by the caption "Page {page}/{total} · scale {scale}%" above it. It is focusable (`tabindex="0"`) so keyboard users can scroll it. Its content is not `aria-hidden`: screen readers read the labels and the document.
- Status messages: the preparing message is a polite `sd-inform` (`role="status"`), the label error a warning (`role="alert"`), the "Sent…" message a polite live region.
- The disabled reason is visible text next to the Print button.
- Toolbar controls are `sm` (32px), the Print button `md` (40px); on a coarse pointer the Print button is at least 44px high. At 390px the toolbar wraps; the preview shrinks to the width.

## Theming

| Token | Use |
| --- | --- |
| `--sd-print-sheet-ground` | Ground of the preview around the pages (follows light and dark). |
| `--sd-print-sheet-safe-area` | Dashed line of the printable area, of grid cells and of page ends in the preview (drawn on white paper in both modes). |
| `--sd-shadow-sm` | Shadow of a preview page. |
| `--sd-status-error-fg`, `--sd-status-error-bg` | Frame and message of a failed label. |
| `--sd-focus-ring-color` | Focus ring of the preview. |

The paper is always white with black text: the page container carries `data-sd-theme="light"`, so Core UI components inside a label use the default light palette (Material system colours of a dark theme are not reset). In print the sheet sets `color-scheme: light`, black text on white and `print-color-adjust: exact`, so barcode bars keep their colour. Dark mode only changes the ground of the preview.

## E2E hooks

With `autoId="x"` the root is `data-autoid="components-print-sheet-x"`, and:

| Element | `data-autoid` |
| --- | --- |
| Toolbar | `components-print-sheet-x-toolbar` |
| Paper picker (`sd-select` host) | `components-print-sheet-x-paper` |
| Copies (`sd-input-number` host) | `components-print-sheet-x-copies` |
| Start cell (`sd-input-number` host) | `components-print-sheet-x-start-at` |
| Label summary | `components-print-sheet-x-summary` |
| Print button (`sd-button` host) | `components-print-sheet-x-print` |
| Disabled reason | `components-print-sheet-x-reason` |
| Preparing / label error message | `components-print-sheet-x-preparing`, `components-print-sheet-x-errors` |
| Live region | `components-print-sheet-x-live` |
| Empty state | `components-print-sheet-x-empty` |
| Preview region | `components-print-sheet-x-preview` |
| Page `n` (from 1) | `components-print-sheet-x-page-{n}` |
| Label of item `i` (copy 0 / copy `c`) | `components-print-sheet-x-label-{i}` / `components-print-sheet-x-label-{i}-{c}` |

The host also carries `data-mode="document" | "labels"`; a page left out of the print has `data-dropped="true"`, a failed label `data-failed="true"`.

## Limits

- Only one active sheet per page (see [Printing](#printing)).
- Printing goes through the print dialog of the browser: no direct or silent printing, no background printing, no server-side PDF.
- Paper size, margins and `print-color-adjust` are honoured by Chromium; other browsers may round sizes differently or let the user override the paper in the dialog. Checked with Chromium (Playwright PDF); real printers and Firefox/Safari are not covered by the tests.
- `afterprint` is what ends `print()`. A browser that does not fire it leaves the promise pending.
- Document mode has no automatic page breaking beyond the basic `break-inside: avoid`.
- Barcodes and QR codes are not drawn by this component; put `sd-barcode` (or your own) in the label template.
- The preview renders every page; it is not virtualised. Measured with the Chromium of Playwright on a development machine: 240 labels on `a4-3x8` (10 pages) render in about 0.1 s and export to PDF in about 0.3 s; 200 labels on `label-100x150` (200 pages) render in about 0.2 s and export in about 0.4 s. Much larger runs are not measured.
