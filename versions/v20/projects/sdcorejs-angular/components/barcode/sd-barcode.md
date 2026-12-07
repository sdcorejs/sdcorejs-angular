# `<sd-barcode>`

**Type**: standalone component
**Selector**: `sd-barcode`
**Import path**: `@sdcorejs/angular/components/barcode`
**Class**: `SdBarcode`
**Change detection**: `OnPush`

## Purpose

Draw a Code 128, EAN-13 or QR code as a black-on-white SVG at its true print size, so parcel labels, shelf location labels, waybills and receipts in an admin application carry a scannable code without an encoding library of their own.

Code 128 and EAN-13 are encoded by Core UI (pure TypeScript, no dependency). QR needs an encoder from the application through `SD_BARCODE_ENCODER`; see [Encoder](#encoder).

## Import

```ts
import { SdBarcode } from '@sdcorejs/angular/components/barcode';

@Component({
  imports: [SdBarcode],
  template: `
    <sd-barcode value="ABC-123"></sd-barcode>
    <sd-barcode value="590123412345" format="ean_13"></sd-barcode>
    <sd-barcode [value]="location.code" format="qr_code" (sdError)="report($event)"></sd-barcode>
  `,
})
export class LabelComponent {}
```

## Inputs

| Name              | Type                          | Default                                        | Notes                                                                                                                                                                |
| ----------------- | ----------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`           | `string \| null \| undefined` | —                                              | Data to encode. Never trimmed or corrected. `null`, `undefined` and `''` draw nothing and emit no error.                                                             |
| `format`          | `SdBarcodeFormat`             | `'code_128'`                                   | `'code_128' \| 'ean_13' \| 'qr_code'`. Same strings as W3C `BarcodeDetector` and `SdScanFormat` of `sd-scan-input`, so a scanned format can be passed straight back. |
| `height`          | `number`                      | `48`                                           | Bar height of Code 128 / EAN-13 in CSS px (1px = 1/96 in when printed). QR ignores it.                                                                               |
| `moduleWidth`     | `number \| null \| undefined` | `0.25` (Code 128), `0.33` (EAN-13), `0.5` (QR) | Width of one module in mm. Invalid values (≤ 0, `NaN`) fall back to the default of the format.                                                                       |
| `showText`        | `boolean`                     | `true`                                         | Human-readable text under the code.                                                                                                                                  |
| `errorCorrection` | `SdBarcodeQrErrorCorrection`  | `'M'`                                          | `'L' \| 'M' \| 'Q' \| 'H'`. QR only, passed to the encoder.                                                                                                          |
| `ariaLabel`       | `string \| null \| undefined` | `core.component.barcode.aria`                  | Replaces the default label ("Code 128 barcode: ABC-123").                                                                                                            |
| `autoId`          | `string \| null \| undefined` | —                                              | Adds `data-autoid="components-barcode-<autoId>"` to the host only when set.                                                                                          |

## Outputs

| Name      | Payload          | When                                                                                                  |
| --------- | ---------------- | ----------------------------------------------------------------------------------------------------- |
| `sdError` | `SdBarcodeError` | Once per erroneous (`value`, `format`) pair; not again on re-render. Again after the value was valid. |

```ts
interface SdBarcodeError {
  readonly value: string;
  readonly format: SdBarcodeFormat;
  readonly reason: 'length' | 'charset' | 'checksum' | 'no-encoder' | 'encoder';
  /** Translated sentence, the same text shown on screen. */
  readonly message: string;
}
```

A host that prints many labels can collect `sdError` instead of checking every label on screen.

## Encoder

Core UI does not bundle a QR algorithm (the same policy as chart engines): the application picks a library and provides `SD_BARCODE_ENCODER`. Without it, `format="qr_code"` shows "No QR encoder is configured" and emits `reason: 'no-encoder'`.

```ts
interface SdBarcodeEncoder {
  /** Synchronous so printing never waits. Throw when the value cannot be encoded. */
  encode(value: string, options: { format: 'qr_code'; errorCorrection: 'L' | 'M' | 'Q' | 'H' }): readonly (readonly boolean[])[];
}
```

The matrix is row by row, `true` = dark module, **without** the quiet zone (`sd-barcode` adds 4 modules on each side). An adapter around an MIT library the application installs, for example `qrcode-generator`:

```ts
import { ApplicationConfig } from '@angular/core';
import { SD_BARCODE_ENCODER, type SdBarcodeEncoder } from '@sdcorejs/angular/components/barcode';
import qrcode from 'qrcode-generator';

// UTF-8 for non-ASCII payloads (the library defaults to ISO-8859-1).
qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

const qrEncoder: SdBarcodeEncoder = {
  encode(value, { errorCorrection }) {
    const qr = qrcode(0, errorCorrection); // 0 = the smallest version that fits
    qr.addData(value, 'Byte');
    qr.make(); // throws when the data is too long → reason 'encoder'
    const size = qr.getModuleCount();
    return Array.from({ length: size }, (_, row) => Array.from({ length: size }, (_, column) => qr.isDark(row, column)));
  },
};

export const appConfig: ApplicationConfig = {
  providers: [{ provide: SD_BARCODE_ENCODER, useValue: qrEncoder }],
};
```

A library with only an asynchronous API: compute the matrix before rendering and return it from a synchronous `encode`.

An encoder that throws gives `reason: 'encoder'` ("Cannot build a QR code from this data"). An empty or non-square matrix gives the same error plus a `console.warn` in dev mode.

## Rules

- **Code 128.** Set B (ASCII 32–126) and set C (digit pairs), chosen for the fewest symbols per ISO/IEC 15417 Annex E restricted to B/C: start C when the data is exactly 2 digits or begins with 4 or more digits; an odd leading digit run in C gets Code B before its last digit; 4 or more digits in B switch to C (even run: before the first digit; odd run: after it); a non-digit in C switches back to B. Check symbol = (start + Σ position × value) mod 103. Any other character (accented letters such as `Đ` or `é`, tab, line break) → `reason: 'charset'`.
- **EAN-13.** Digits only. 12 digits → the check digit is appended (weights 1, 3 from the left). 13 digits → the check digit is verified; a wrong one → `'checksum'` and the sentence names the correct digit. Other lengths → `'length'`; any non-digit (including a leading space) → `'charset'`, both with the sentence "Cannot build an EAN-13 code from …".
- **QR.** See [Encoder](#encoder).

| State                             | Display                                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------------------------ |
| Valid                             | SVG code with human-readable text                                                                |
| Empty (`null`, `undefined`, `''`) | Nothing, no `sdError`                                                                            |
| Data error                        | Text block instead of the code, `--sd-status-error-bg` / `--sd-status-error-fg`, `--sd-radius-8` |
| QR without encoder                | "No QR encoder is configured"                                                                    |
| Encoder failure                   | "Cannot build a QR code from this data"                                                          |

Encoding is a pure O(n) function inside a `computed` of (`value`, `format`, and `errorCorrection` for QR). Size inputs only lay the code out again; a page of 24–100 labels is not re-encoded when change detection runs for another reason.

## Sizes

The SVG `viewBox` is in modules; `width` / `height` are in mm, from `moduleWidth` and `height`:

| Format   | Quiet zone           | Width                                    | Example                                        |
| -------- | -------------------- | ---------------------------------------- | ---------------------------------------------- |
| Code 128 | 10 modules each side | (11 × symbols + 13 + 20) × `moduleWidth` | `ABC-123`: 132 modules = **33 mm** at 0.25 mm  |
| EAN-13   | 11 left, 7 right     | (95 + 18) × `moduleWidth`                | 113 modules = **37.29 mm** at 0.33 mm          |
| QR       | 4 modules each side  | (n + 8) × `moduleWidth`                  | 21 × 21 matrix: 29 modules = 14.5 mm at 0.5 mm |

- 0.25 mm is 2 dots on a 203 dpi thermal printer. EAN-13 defaults to 0.33 mm, the GS1 nominal size; retail EAN-13 should not go below 0.264 mm.
- EAN-13 guard bars are 5 modules longer than the data bars; the first digit sits in the left quiet zone and two groups of six under the two halves.
- Human-readable text is SVG `<text>` in a monospace font, sized in modules so it scales with the code. Very long Code 128 digit strings shrink the text to the code width. QR text wraps at the code width, at most 3 lines; the rest ends with "…" (the full value stays in the `aria-label`).

## Print

On screen the host is `inline-block` with `max-width: 100%`; the SVG scales down (keeping its ratio) when its container is narrower, so a 390px page does not scroll sideways. In `@media print` the SVG keeps its exact mm size and does not shrink. Bars are black (`fill: black`) on white (`background: white`) in light and dark themes — the code is a "sticker" for the scanner, like the printed label — with `print-color-adjust: exact`. No rounded corners or shadows.

## Accessibility

- `<svg role="img" aria-label="Code 128 barcode: ABC-123">`; `ariaLabel` replaces the default.
- The human-readable text is SVG `<text>`: it can be selected and copied, and as a child of `role="img"` it is not read twice.
- Nothing receives focus. The error block is plain text, not a live region: a data-entry form reports its own errors and a host collects errors through `sdError`.
- `forced-color-adjust: none` so forced-colors / high-contrast mode does not invert the bars.

## Limits

- Not supported: GS1-128 (FNC1, application identifiers), Code 128 set A (control characters), UPC-A, EAN-8, DataMatrix, PDF417.
- No PNG/canvas export or image download.
- Scanning is `sd-scan-input`; page frames, paper sizes and repeated labels belong to a print sheet.
- QR output is only as good as the application's encoder.
