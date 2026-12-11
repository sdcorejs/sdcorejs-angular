# `<sd-scan-input>`

**Type**: Component (form control)
**Selector**: `sd-scan-input`
**Import path**: `@sdcorejs/angular/forms/scan-input`
**Class**: `SdScanInput`
**Standalone**: yes
**Change detection**: `OnPush`

## Purpose

Scan field for warehouse and transport operation screens: a receiving or packing desk with a USB scanner, or a quick lookup by parcel or waybill code. It takes codes from a keyboard-wedge scanner, the keyboard or the camera, checks every scan with your `validate` callback, and reports the result as text, icon and colour (never colour alone). While `validate` runs, the next scans wait in order; none is lost. A code sent again inside a time window is counted as a duplicate. A scan station can keep the focus in the field.

Use `<sd-input>` (`keyupEnter`) for a plain text field. This field reads codes; it does not draw them.

## Import

```ts
import { SdScanInput, SdScanResult, SdScanContext, SD_SCAN_DECODER } from '@sdcorejs/angular/forms/scan-input';
```

```html
<!-- Scan station: history, scanner mode, async check -->
<sd-scan-input
  size="lg"
  label="Parcel code"
  [historySize]="20"
  [(keepFocus)]="station"
  [validate]="checkParcel"
  undoable
  (sdUndo)="revert($event)" />
```

```ts
readonly checkParcel = async (code: string, ctx: SdScanContext): Promise<SdScanResult> => {
  const parcel = await this.api.receive(code, { signal: ctx.signal });
  return parcel
    ? { status: 'accepted', message: `${parcel.count}/${parcel.total} scanned` }
    : { status: 'rejected', message: 'Not on this delivery' };
};
```

## Inputs

| Name | Type | Default | Notes |
| --- | --- | --- | --- |
| `autoId` | `string \| null \| undefined` | `undefined` | `data-autoid="forms-scan-input-<autoId>"` on the `<input>`. See E2E hooks. |
| `name` | `string` | random uuid | Control name in the parent form (`[form]`). |
| `form` | `FormGroup \| NgForm \| { form: FormGroup }` | `undefined` | Parent form; the control registers itself and leaves on destroy. |
| `label` | `string \| null \| undefined` | `undefined` | Real `<label for>`. Without a label the field is named by its placeholder (`aria-label`). |
| `labelPlacement` | `'float' \| 'top'` | `'float'` | `'float'`: the label sits on the top border, like a floated outlined `sd-input` label, so the placeholder instruction stays visible. `'top'`: `<sd-label>` above the field. |
| `placeholder` | `string \| null \| undefined` | "Scan or type a code, then press Enter" (localized) | |
| `helperText` | `string \| null \| undefined` | `undefined` | Line under the field, linked with `aria-describedby`; a validation error replaces it. |
| `required` | `boolean` | `false` | `Validators.required` on the value (the last accepted code). |
| `disabled` | `boolean` | `false` | Disables the form control, keyboard input, chip, camera and Undo. A scan already being validated completes. Scans still waiting in the queue are discarded and can be submitted again. |
| `viewed` | `boolean \| 'inline'` | `false` | Shows the value as read-only text (`<sd-view>`), like `sd-input` `[viewed]`. `'inline'` shows the same text: a scan field has no inline editor. |
| `hideInlineError` | `boolean` | `false` | Error icon with tooltip instead of the error line; the message stays in a screen-reader-only element. |
| `model` | `string \| null` (model) | `null` | Code of the last accepted scan, `[(model)]`. The field empties after every send. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | `sm` 32px, 13px code: toolbar or table filter, no chip, no history. `md` 40px, 14px mono: forms, drawers. `lg` 48px, 20px mono: scan station. |
| `formats` | `readonly SdScanFormat[] \| null \| undefined` | every format the decoder supports | Camera only. |
| `terminators` | `readonly ('Enter' \| 'Tab')[]` | `['Enter', 'Tab']` | Keys that send the code. `Tab` sends only a wedge burst (see Keyboard). |
| `wedgeInterval` | `number` (ms) | `30` | Largest gap between two characters of a scanner burst. |
| `camera` | `'auto' \| 'off' \| 'only'` | `'auto'` | `auto`: camera button when the decoder can scan. `off`: no camera. `only`: the field and the chip are replaced by a "Scan with camera" button; when the camera cannot be used, the field comes back with a warning. |
| `cameraContinuous` | `boolean` | `false` | Keeps the camera dialog open after a code. A code is read once while it stays in the frame. |
| `keepFocus` | `boolean` (model) | `false` | Scan station: the field takes the focus back when it falls to the page body. The mode chip toggles it; bind `[(keepFocus)]` to keep the choice. |
| `virtualKeyboard` | `boolean` | `true` | `false` sets `inputmode="none"` (handheld with a built-in scanner: no on-screen keyboard). |
| `duplicate` | `'allow' \| 'warn' \| 'block'` | `'warn'` | What a code sent again inside `duplicateWindow` does. See Scan pipeline. |
| `duplicateWindow` | `number` (ms) | `10000` | |
| `validate` | `(code: string, ctx: SdScanContext) => Promise<SdScanResult>` | `undefined` | Checks one code. Without it every scan is accepted. Keep the function as a class property. |
| `queueSize` | `number` | `5` | Scans that may wait while `validate` runs. |
| `historySize` | `number` | `0` | Rows of the session history (`md`, `lg`). `0` hides it. Larger than 50 is clamped, with a dev-mode warning. |
| `undoable` | `boolean` | `false` | Undo button after an accepted or duplicate scan. |
| `feedback` | `{ sound?: boolean; vibrate?: boolean }` | `{ sound: false, vibrate: false }` | Short tone (Web Audio, no audio file) and vibration (`navigator.vibrate`, when the device has it) after each result. |

> **Coerce**: `required`, `disabled`, `hideInlineError`, `cameraContinuous`, `virtualKeyboard`, `undoable` use `booleanAttribute`; `viewed` uses `sdViewedTransform`; the numbers use `numberAttribute`. `model` and `keepFocus` are models: bind a value, not a bare attribute.

## Outputs

| Name | Payload | When |
| --- | --- | --- |
| `sdChange` | `string \| null` | The value changed: an accepted scan with a new code, `clear()`, or a write of the registered form control (as `sd-segmented`). |
| `sdFocus` | `void` | The field got the focus. |
| `sdBlur` | `string \| null` | The field lost the focus. Payload: the value. The control is marked touched. |
| `sdScan` | `SdScanEvent` | Every result: `accepted`, `rejected`, `duplicate`. In the order the codes were sent. |
| `sdScanError` | `SdScanError` | `rejected` (from `validate`), `duplicate` (`duplicate="block"` only), `validate-failed`, `queue-full`, `camera-denied`, `unsupported` (camera errors have `code: null`). |
| `sdUndo` | `SdScanEvent` | Undo was pressed. Revert your own data; the component removes the history row and no longer counts that send as a duplicate. `model` does not change. |

## Methods

| Method | Notes |
| --- | --- |
| `focus()` | Focuses the field (or the camera button with `camera="only"`). |
| `clear()` | Clears the value (`sdChange(null)` when it was set), the field and the feedback line. The history stays. |
| `openCamera()` | Opens the camera dialog. Emits `sdScanError` (`unsupported`, `camera-denied`) and shows the warning when it cannot. |
| `closeCamera()` | Closes the dialog, stops every track, focus back to the field. |
| `reValidate()` | Runs the validators of the form control again. |

`formControl` (`FormControl<string | null>`) is public for inspection, as in other Core UI controls.

## Model

```ts
type SdScanFormat =
  | 'aztec' | 'codabar' | 'code_39' | 'code_93' | 'code_128' | 'data_matrix'
  | 'ean_8' | 'ean_13' | 'itf' | 'pdf417' | 'qr_code' | 'upc_a' | 'upc_e';
type SdScanSource = 'scanner' | 'keyboard' | 'camera';
interface SdScanResult { status: 'accepted' | 'rejected' | 'duplicate'; message?: string }
interface SdScanContext { source: SdScanSource; format?: SdScanFormat; count: number; signal: AbortSignal }
interface SdScanEvent { code: string; format?: SdScanFormat; source: SdScanSource; at: Date; result: SdScanResult }
interface SdScanError {
  code: string | null;
  reason: 'rejected' | 'duplicate' | 'validate-failed' | 'queue-full' | 'camera-denied' | 'unsupported';
  error?: unknown;
}
interface SdScanDecoder {
  isSupported(formats: readonly SdScanFormat[]): Promise<boolean>;
  detect(source: HTMLVideoElement, formats: readonly SdScanFormat[]): Promise<readonly SdScanDetection[]>;
}
interface SdScanDetection { rawValue: string; format: SdScanFormat }
const SD_SCAN_DECODER: InjectionToken<SdScanDecoder | null>;
const SD_SCAN_FORMATS: readonly SdScanFormat[]; // every format, in the order of the type
function sdBarcodeDetectorScanDecoder(document: Document): SdScanDecoder;
```

Also exported: `SdScanInputSize`, `SdScanCameraMode`, `SdScanDuplicateMode`, `SdScanTerminator`, `SdScanFeedback`, `SdScanErrorReason`, `SdScanValidator`.

- `ctx.count`: how many times this code was sent inside `duplicateWindow`, this scan included (1 the first time).
- `ctx.signal`: aborted when the component is destroyed while `validate` runs.
- `at`: when the code was sent, not when `validate` answered.
- Format names are those of the browser `BarcodeDetector`, so the default adapter passes them through.

### Camera decoder

The library bundles no decoding engine, the same policy as charts. `SD_SCAN_DECODER` defaults to `sdBarcodeDetectorScanDecoder`, an adapter over the browser `BarcodeDetector` that reads nothing from `window` until it is used. When the browser has no `BarcodeDetector` the camera button stays hidden. To use another engine, provide your own decoder; provide `null` to turn the camera off everywhere:

```ts
providers: [{ provide: SD_SCAN_DECODER, useValue: myDecoder }];
```

The component itself calls `navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })` and hands the `<video>` to `detect` about every 150ms. It makes no network request.

## Scan pipeline

1. The code is trimmed. An empty code does nothing (Enter in an empty field, or only spaces).
2. Duplicates are counted before `validate`, on the codes sent inside `duplicateWindow` (a send exactly `duplicateWindow` ms old still counts; 1ms later it is a new scan).
   - `allow`: a new scan; `ctx.count` still counts.
   - `warn` (default): `validate` runs with `ctx.count > 1`; a result that is not `rejected` is shown and emitted as `duplicate`.
   - `block`: `validate` is not called; `sdScan` with `status: 'duplicate'` and `sdScanError` with `reason: 'duplicate'`.
3. While `validate` runs, up to `queueSize` scans wait and run in order (FIFO). One more is refused: `sdScanError` `queue-full`, an alert, and a "Rejected" history row with the reason. Nothing is dropped silently.
4. `validate` throws, rejects or resolves something that is not an `SdScanResult`: `sdScanError` `validate-failed` with the error, an alert, a "Rejected" history row; the value does not change. There is no `sdScan` for a scan without a result.
5. `accepted`: the value becomes the code (`model`, form control, `sdChange` when it changed).

## Keyboard

| Key / event | Behaviour |
| --- | --- |
| `Enter` | Sends the code. Source `'scanner'` when every character came less than `wedgeInterval` after the previous one (at least two characters), else `'keyboard'`. Paste and edits make it `'keyboard'`. |
| `Tab` (in `terminators`) | Sends the code only after a wedge burst (scanners often end a code with Tab) and keeps the focus. After typing, Tab moves the focus as usual and sends nothing. |
| `Esc` | Clears what is typed (and stops there, so a surrounding drawer does not close). In the camera dialog: closes the camera, focus back to the field. |
| `Tab` order | Field → mode chip → camera button → Undo (when shown). |
| IME | Keys during a composition (`compositionstart` … `compositionend`) never send; composed text counts as typing. |

Keep focus (`keepFocus`): after each result, and when the field loses the focus, the focus returns to the field only when `document.activeElement` is `body` (or `null`) and no dialog is open (`[aria-modal="true"]`, `dialog[open]`, or a `role="dialog"` in the CDK overlay such as an `sd-modal`). It never takes the focus from an open `sd-modal` or another control. Turning the chip on moves the focus to the field.

Characters are buffered in plain fields, not signals, and the key handlers run outside the Angular zone: a scanner burst triggers no change detection until the code is sent.

## States

| State | Display |
| --- | --- |
| Default | Placeholder "Scan or type a code, then press Enter". |
| Hover | Border `--sd-control-border-hover`. |
| Focus | Border `--sd-control-border-focus` and `--sd-control-ring`; feedback line "Ready to scan" until a first result. |
| Disabled | Background `--sd-control-bg-disabled`; chip, camera and Undo disabled; keys ignored. |
| Viewed | The value as text (`<sd-view>`). |
| Checking | Code, "Checking…" and a spinner; `aria-busy="true"` on the control and its status region; the next scans wait. |
| Empty history | "No scans in this session yet." |
| Accepted | Flash `--sd-scan-input-flash-success`; check icon, "Accepted" and the message; `role="status"`. |
| Rejected | Flash `--sd-scan-input-flash-error`; cross icon, "Rejected" and the message; `role="alert"`. |
| Duplicate | Repeat icon, "Duplicate", "Scanned {code} {count} times in {seconds} seconds." and the message; `role="alert"`; Undo when `undoable`. |
| Queue full | "Processing {count} codes. Wait a moment, then scan again."; `role="alert"`. |
| Camera unavailable | `sd-inform` warning "Camera access is not granted or this browser cannot scan…". The camera button is hidden when the browser cannot scan. |
| Form error | Required message under the field (or the icon with `hideInlineError`), linked with `aria-describedby`; `aria-invalid="true"`. |

The feedback line has the same height in every state (one line, the message is cut with an ellipsis; the full text is in the history and in the screen-reader text), so a series of scans does not move the layout. At 390px the field takes the whole width, the chip and the camera button wrap under it, long codes wrap in the history, nothing scrolls sideways.

### Camera dialog

`sd-modal` (dialog on desktop, bottom sheet on a phone) with the viewfinder, "Switch camera" (more than one camera) and "Type manually". It closes after the first code, unless `cameraContinuous`. Closing it, destroying the component or switching camera stops every track. Refused permission: `sdScanError` `camera-denied`, warning, focus back to the field. No camera, no decoder or no `BarcodeDetector`: `unsupported`.

## Accessibility

- Real `<label for>`; without a label the placeholder names the field. `aria-required`, `aria-invalid` and `aria-describedby` (error or helper text) on the `<input>`. `autocomplete="off"`, `spellcheck="false"`.
- Two live regions are always in the DOM: accepted scans in `role="status"` (`aria-live="polite"`), rejected, duplicate and failed scans in `role="alert"`. Each announcement holds the code, the result and the message ("{code}: {result}. {message}").
- Results show an icon and a word, never colour alone. The mode chip is a toggle button with `aria-pressed`; its label does not change with the state. The camera button is named by its tooltip.
- `prefers-reduced-motion` turns off the flash and the spinner animation; `forced-colors` uses outlines and borders instead of backgrounds.
- Coarse pointer: camera button, Undo and the chip are at least 44px (`--sd-control-height-coarse`).
- Sound and vibration are off by default.

## Theming

| Token | Use |
| --- | --- |
| `--sd-scan-input-flash-success`, `--sd-scan-input-flash-error` | Field flash after an accepted / rejected or duplicate scan. |
| `--sd-control-border`, `--sd-control-border-hover`, `--sd-control-border-focus`, `--sd-control-ring`, `--sd-control-ring-error`, `--sd-control-bg-disabled` | Field box, as other Core UI box controls. |
| `--sd-control-height-sm`, `-md`, `-lg`, `-coarse` | Field heights and touch targets. |
| `--sd-control-label-bg` | Patch behind the label on the top border (default `--sd-surface`). Set it to the background the field sits on when that is not `--sd-surface` (a muted toolbar, a tinted card), as for the table filter fields. |
| `--sd-status-{success,warning,error,info}-{bg,fg}` | Feedback line and history results. |
| `--sd-radius-8`, `--sd-duration-fast`, `--sd-focus-ring-color` | Corners, transitions, focus ring of the chip. |

## E2E hooks

With `autoId="parcel"`:

| Element | Selector / attributes |
| --- | --- |
| Field | `[data-autoid="forms-scan-input-parcel"]`: `data-value` (last accepted code), `data-empty`, `data-required`, `data-disabled`, `data-invalid` |
| Mode chip | `…-parcel-mode` (`aria-pressed`) |
| Camera button | `…-parcel-camera` (also the "Scan with camera" button of `camera="only"`) |
| Undo | `…-parcel-undo` |
| History table | `…-parcel-history`; rows carry `data-status` and `data-code` |
| Camera dialog | `…-parcel-camera-close`, `…-parcel-camera-switch`, `…-parcel-camera-manual` |

Always present: `.sd-scan-input` has `data-busy`; `.sd-scan-input__feedback` has `data-state` (`idle`, `ready`, `validating`, `accepted`, `rejected`, `duplicate`, `error`) and `data-tone`.

A scanner is a keyboard: `await page.keyboard.type('2000000000015', { delay: 5 }); await page.keyboard.press('Enter');`.

## Limits

- No decoding engine is bundled; without `BarcodeDetector` (most desktop browsers) the camera needs an application decoder.
- The history is UI state of the session; nothing is stored or sent.
- `wedgeInterval` 30ms is a default, not measured on every scanner; slow Bluetooth scanners may need more.
- Undo does not change `model`; the application reverts its own data in `sdUndo`.
- Web only; no native mobile scanning.
