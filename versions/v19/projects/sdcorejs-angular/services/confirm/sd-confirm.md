# SdConfirmService

**Type**: Service (Angular `@Injectable`)
**Class**: `SdConfirmService`
**Provided in**: `'root'`
**Import path**: `@sdcorejs/angular/services/confirm`

## One-line purpose
Opens a confirm/input/radio/select/date/datetime prompt — a Material dialog on desktop, a Material bottom sheet on mobile — and returns a `Promise` that resolves on Accept and rejects on every other way of closing.

## When to use
- Confirming destructive actions ("Are you sure you want to delete?").
- Asking the user for a short reason/comment before submitting (use `withInput`).
- Picking one of a small number of options inline (use `withRadio`).
- Picking one or more values from a longer list (use `withSelect`).
- Asking for a date alongside a confirmation (use `withDate`).
- Asking for date and time alongside a confirmation (use `withDatetime`).

## Dismissal always settles the promise

Every method settles on every close path. Anything that is not an explicit Accept — the Cancel button, the ESC key or a backdrop click (when `enableBackdropClose: true`), or a programmatic close — **rejects with the string `'CANCEL'`**. This holds for the dialog and the bottom sheet alike.

ESC follows `enableBackdropClose` here: without it, ESC does not close the confirm dialog. This differs from `sd-modal`, where ESC closes by default and has its own `disableEscapeClose`.

This changed in release 1.7. Previously the result was only inspected via `if (result) { … }`, so any close that did not come from one of the two buttons produced `undefined` and the promise **never settled**: `await` hung forever and the caller's closure (plus everything it captured) stayed pinned for the rest of the session. If you were relying on that hang, you were relying on a leak.

```typescript
try {
  await confirmService.confirm('Delete this record?');
  // accepted
} catch {
  // cancelled, dismissed with ESC, or closed programmatically
}
```

## When NOT to use
- For richer forms — use a dedicated dialog component with `MatDialog.open(...)`.
- For non-blocking notifications — use `SdNotifyService` (toast/snackbar).
- For multi-step flows — use a wizard/stepper, not a confirm dialog.

## Public API

### `confirm(message, option?): Promise<unknown>`
Plain confirm dialog. Resolves with `result.value` on accept, rejects with the string `'CANCEL'` on cancel.

```typescript
confirm(
  message: string,
  option?: {
    icon?: string;                   // optional; blank uses the contextual default
    iconShape?: SdIconShape;         // 'square' | 'circle' | 'none'; default: provideSdIcon({ defaultShape }) → 'square'
    title?: string;                  // default: 'Xác nhận'
    yesTitle?: string;               // default: 'Đồng ý'
    noTitle?: string;                // default: 'Hủy bỏ'
    yesButtonColor?: Color;        // default: 'primary'
    noButtonColor?: Color;         // default: 'secondary'
    width?: string;                  // default: '440px'
    view?: 'dialog' | 'bottom-sheet'; // default: auto (bottom-sheet on mobile, dialog on desktop)
    enableBackdropClose?: boolean;   // default: false; when passed it wins over disableBackdropClose
    disableBackdropClose?: boolean;  // @deprecated — use enableBackdropClose; default: true
  }
): Promise<unknown>;
```

### `withInput(message?, option?): Promise<string>`
Confirm dialog with a text input. Resolves with the entered string on accept; rejects with `'CANCEL'` on cancel.

```typescript
withInput(
  message?: string,
  option?: {
    icon?: string;                   // optional; blank uses the contextual default
    iconShape?: SdIconShape;         // 'square' | 'circle' | 'none'; default: provideSdIcon({ defaultShape }) → 'square'
    title?: string;                  // default: 'Xác nhận'
    yesTitle?: string;               // default: 'Có'
    noTitle?: string;                // default: 'Không'
    required?: boolean;
    label?: string;                  // label for the textarea
    placeholder?: string;            // placeholder for the textarea
    maxlength?: number;              // default: 255
    yesButtonColor?: Color;
    noButtonColor?: Color;
    defaultValue?: string;
    view?: 'dialog' | 'bottom-sheet'; // default: auto (bottom-sheet on mobile, dialog on desktop)
    enableBackdropClose?: boolean;   // default: false; when passed it wins over disableBackdropClose
    disableBackdropClose?: boolean;  // @deprecated — use enableBackdropClose; default: true
  }
): Promise<string>;
```

### `withRadio(message?, option?): Promise<string>`
Confirm dialog with a radio group.

```typescript
withRadio(
  message?: string,
  option?: {
    icon?: string;                   // optional; blank uses the contextual default
    iconShape?: SdIconShape;         // 'square' | 'circle' | 'none'; default: provideSdIcon({ defaultShape }) → 'square'
    title?: string;
    yesTitle?: string;               // default: 'Có'
    noTitle?: string;                // default: 'Không'
    required?: boolean;
    yesButtonColor?: Color;
    noButtonColor?: Color;
    defaultValue?: string | number;
    items: any[];                    // required at runtime
    valueField: string;              // key in items used as value (default 'value')
    displayField: string;            // key in items used as label (default 'label')
    display?: 'row' | 'column';      // default: 'row'
    view?: 'dialog' | 'bottom-sheet'; // default: auto (bottom-sheet on mobile, dialog on desktop)
    enableBackdropClose?: boolean;   // default: false; when passed it wins over disableBackdropClose
    disableBackdropClose?: boolean;  // @deprecated — use enableBackdropClose; default: true
  }
): Promise<string>;
```

### `withDate(message?, option?): Promise<string>`
Confirm dialog with a date picker.

```typescript
withDate(
  message?: string,
  option?: {
    icon?: string;                   // optional; blank uses the contextual default
    iconShape?: SdIconShape;         // 'square' | 'circle' | 'none'; default: provideSdIcon({ defaultShape }) → 'square'
    title?: string;
    yesTitle?: string;               // default: 'Có'
    noTitle?: string;                // default: 'Không'
    required?: boolean;
    yesButtonColor?: Color;
    noButtonColor?: Color;
    defaultValue?: string | Date;
    placeholder?: string;
    min?: string | Date;
    max?: string | Date;
    view?: 'dialog' | 'bottom-sheet'; // default: auto (bottom-sheet on mobile, dialog on desktop)
    enableBackdropClose?: boolean;   // default: false; when passed it wins over disableBackdropClose
    disableBackdropClose?: boolean;  // @deprecated — use enableBackdropClose; default: true
  }
): Promise<string | Date>;
```

### `withSelect(message?, option?): Promise<string | number | (string | number)[]>`
Confirm dialog with an `sd-select`.

```typescript
withSelect(
  message?: string,
  option?: {
    icon?: string;                   // optional; blank uses the contextual default
    iconShape?: SdIconShape;         // 'square' | 'circle' | 'none'; default: provideSdIcon({ defaultShape }) → 'square'
    title?: string;
    yesTitle?: string;               // default: 'Có'
    noTitle?: string;                // default: 'Không'
    required?: boolean;
    yesButtonColor?: Color;
    noButtonColor?: Color;
    defaultValue?: string | number | (string | number)[];
    items: any[];
    valueField: string;              // default: 'value'
    displayField: string;            // default: 'label'
    placeholder?: string;
    multiple?: boolean;
    view?: 'dialog' | 'bottom-sheet'; // default: auto (bottom-sheet on mobile, dialog on desktop)
    enableBackdropClose?: boolean;   // default: false; when passed it wins over disableBackdropClose
    disableBackdropClose?: boolean;  // @deprecated — use enableBackdropClose; default: true
  }
): Promise<string | number | (string | number)[]>;
```

### `withDatetime(message?, option?): Promise<string | Date>`
Confirm dialog with an `sd-datetime` picker.

```typescript
withDatetime(
  message?: string,
  option?: {
    icon?: string;                   // optional; blank uses the contextual default
    iconShape?: SdIconShape;         // 'square' | 'circle' | 'none'; default: provideSdIcon({ defaultShape }) → 'square'
    title?: string;
    yesTitle?: string;               // default: 'Có'
    noTitle?: string;                // default: 'Không'
    required?: boolean;
    yesButtonColor?: Color;
    noButtonColor?: Color;
    defaultValue?: string | Date;
    placeholder?: string;
    min?: string | Date;
    max?: string | Date;
    showSeconds?: boolean;
    view?: 'dialog' | 'bottom-sheet'; // default: auto (bottom-sheet on mobile, dialog on desktop)
    enableBackdropClose?: boolean;   // default: false; when passed it wins over disableBackdropClose
    disableBackdropClose?: boolean;  // @deprecated — use enableBackdropClose; default: true
  }
): Promise<string | Date>;
```

### `withActions(message, option): Promise<TValue>`
A dialog with several action buttons instead of yes/no, for a choice such as "Ở lại / Bỏ thay đổi / Lưu và rời". Resolves the `value` of the clicked button; closing without a choice (ESC or a click on the backdrop, both only with `enableBackdropClose`) rejects `'CANCEL'`. An empty `actions` list rejects with an error without opening a dialog.

```typescript
interface SdConfirmAction<TValue extends string = string> {
  value: TValue;   // what the promise resolves to
  title: string;
  color?: Color;   // default: 'primary' for the last action, 'secondary' for the others
}

withActions<TValue extends string>(
  message: string,
  option: {
    actions: readonly SdConfirmAction<TValue>[];
    title?: string;                  // default: 'Xác nhận'
    icon?: string;                   // optional; blank uses the contextual default
    iconShape?: SdIconShape;
    width?: string;                  // default: '480px'
    view?: 'dialog' | 'bottom-sheet'; // default: auto (bottom-sheet on mobile, dialog on desktop)
    enableBackdropClose?: boolean;   // default: false
    disableBackdropClose?: boolean;  // @deprecated — use enableBackdropClose; default: true
  }
): Promise<TValue>;
```

- Put the main action **last**: it is the filled button, on the right of a dialog and on top of a bottom sheet (actions are stacked in reverse order there). The other actions are light buttons.
- The **first** action gets the focus, so make it the safe one (Enter does not drop data).
- The icon takes the color of an `error` or `warning` action when there is one, else the color of the main action.
- Buttons carry `data-confirm-action="<value>"` and `data-confirm-action-index="<i>"` for tests.

## Configuration / DI tokens
None. The service depends on `MatDialog` from `@angular/material/dialog` and `MatBottomSheet` from `@angular/material/bottom-sheet` (both provided in root), so the host app must include Angular Material's animation setup in its bootstrap (typically already done by the SD shell).

## Behavior notes
- **Default labels are Vietnamese**: "Xác nhận", "Đồng ý", "Hủy bỏ", "Có", "Không". Override with `title` / `yesTitle` / `noTitle`.
- **Mobile uses a bottom sheet**: when `BrowserUtilities.isMobile()` is true (read once when the service is created, the same source `sd-modal` uses) every method opens a `MatBottomSheet` instead of a dialog. Pass `view: 'dialog'` or `view: 'bottom-sheet'` to force one. While another bottom sheet is open (for example an `sd-modal` on a phone), every method opens a dialog, even with `view: 'bottom-sheet'`: Material keeps one sheet at a time and opening a second one would close the first. In the bottom sheet the two actions are full-width, 48px tall and stacked, with the accept button on top; the panel class is `sd-confirm-bottom-sheet`, and each method keeps its initial focus target.
- **Backdrop click and Esc**: blocked by default. Pass `enableBackdropClose: true` to allow both. The flag controls the backdrop click **and** the Esc key, for the dialog and the bottom sheet.
- **`disableBackdropClose` is deprecated**: it still works while `enableBackdropClose` is not passed. When both are passed, `enableBackdropClose` decides.

  | `enableBackdropClose` | `disableBackdropClose` | Backdrop / Esc closes |
  | --- | --- | --- |
  | not passed | not passed | No |
  | not passed | `false` | Yes |
  | not passed | `true` | No |
  | `true` | any | Yes |
  | `false` | any | No |
- **Cancel rejects, not resolves**: every method returns a `Promise` that **rejects** (with the string `'CANCEL'`) when the user cancels — wrap calls in `try/catch` (or `.then(...).catch(...)`).
- **Width**: only `confirm()` exposes `width`, and it applies to the dialog only (the bottom sheet is always full-width). The other variants are fixed at `'440px'`.
- **Icon tile shape**: `iconShape` (`SdIconShape` from `@sdcorejs/angular/modules/icon`) picks `square` (8px radius), `circle` or `none`; see [icon tile shape](../../modules/icon/sd-icon.md#icon-tile-shape).
- **`Color`** comes from `@sdcorejs/utils/models` (theme color tokens like `'primary'`, `'secondary'`, etc.).

## Examples

### 1. Plain delete confirmation
```typescript
import { SdConfirmService } from '@sdcorejs/angular/services/confirm';
import { inject } from '@angular/core';

const confirmSvc = inject(SdConfirmService);

try {
  await confirmSvc.confirm('Delete this record?', {
    title: 'Delete',
    yesTitle: 'Delete',
    yesButtonColor: 'warn',
  });
  await api.delete('/api/records/' + id);
} catch {
  // user clicked Cancel
}
```

### 2. Ask a reason before rejecting
```typescript
try {
  const reason = await confirmSvc.withInput('Reason for rejection', {
    title: 'Reject',
    required: true,
    maxlength: 500,
  });
  await api.post('/api/orders/reject', { id, reason });
} catch { /* canceled */ }
```

### 3. Pick one of several reasons
```typescript
const choice = await confirmSvc.withRadio('Select a reason', {
  items: [
    { value: 'PRICE',   label: 'Wrong price' },
    { value: 'STOCK',   label: 'Out of stock' },
    { value: 'OTHER',   label: 'Other' },
  ],
  valueField: 'value',
  displayField: 'label',
  required: true,
  display: 'column',
});
```

### 4. Pick a department
```typescript
const department = await confirmSvc.withSelect('Select department', {
  items: [
    { value: 'sales', label: 'Sales' },
    { value: 'hr', label: 'Human Resources' },
  ],
  valueField: 'value',
  displayField: 'label',
  required: true,
});
```

### 5. Pick a target date
```typescript
const dateIso = await confirmSvc.withDate('Schedule for', {
  title: 'Schedule',
  required: true,
  placeholder: 'dd/MM/yyyy',
});
```

### 6. Pick a target date and time
```typescript
const scheduledAt = await confirmSvc.withDatetime('Schedule at', {
  title: 'Schedule',
  required: true,
  placeholder: 'dd/MM/yyyy HH:mm',
});
```

### 7. Choose between three actions
```typescript
const choice = await confirmSvc
  .withActions('Bạn có thay đổi chưa lưu.', {
    title: 'Rời đi khi chưa lưu?',
    actions: [
      { value: 'stay', title: 'Ở lại' },
      { value: 'discard', title: 'Bỏ thay đổi', color: 'warning' },
      { value: 'save', title: 'Lưu và rời' },
    ],
  })
  .catch(() => 'stay');
```

## Testing

### In unit / integration tests

`SdConfirmService` opens its internal confirm component through `MatDialog.open(...)` (or `MatBottomSheet.open(...)` on mobile / `view: 'bottom-sheet'`) and wraps `afterClosed()` / `afterDismissed()` in a `Promise`. No real component or DOM is needed — replace `MatDialog` with a spy. To exercise the bottom-sheet path, also provide a `MatBottomSheet` spy and stub `BrowserUtilities.isMobile` **before** `TestBed.inject(SdConfirmService)`, because the service reads it once at creation:

```typescript
import { TestBed } from '@angular/core/testing';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { Subject } from 'rxjs';
import { SdConfirmService } from './confirm.service';

describe('SdConfirmService', () => {
  let service: SdConfirmService;
  let dialogOpenSpy: jasmine.Spy;
  let afterClosed$: Subject<any>;

  beforeEach(() => {
    afterClosed$ = new Subject();
    const fakeRef: Partial<MatDialogRef<any>> = {
      afterClosed: () => afterClosed$.asObservable(),
      close: jasmine.createSpy('close'),
    };
    const dialogSpy = jasmine.createSpyObj('MatDialog', ['open']);
    dialogSpy.open.and.returnValue(fakeRef as MatDialogRef<any>);
    dialogOpenSpy = dialogSpy.open;

    TestBed.configureTestingModule({
      providers: [{ provide: MatDialog, useValue: dialogSpy }],
    });
    service = TestBed.inject(SdConfirmService);
  });
});
```

Key points:
- **No `NoopAnimationsModule` needed** — `MatDialog` is fully mocked; no real dialog is opened.
- **`afterClosed subject** drives promise resolution: emit `{ action: 'ACCEPT', value: x }` to resolve, `{ action: 'CANCEL', value: null }` to reject.
- Test `Promise` outcomes with Jasmine's `expectAsync(...).toBeResolvedTo(...)` / `toBeRejectedWith('CANCEL')`.
- No `fakeAsync` / `tick` required — `Subject.next()` is synchronous.

### Spec file
`projects/sdcorejs-angular/services/confirm/src/lib/confirm.service.spec.ts`

Covers (15 specs total):
- Instantiation: service created
- `confirm()`: opens `MatDialog`; default title "Xác nhận"; custom title/yesTitle/noTitle; resolves on ACCEPT; rejects with `'CANCEL'` on CANCEL; custom width; `disableClose` defaults to `true`
- `withInput()`: opens dialog with `input` data + default `maxlength: 255`; resolves with entered value; rejects with `'CANCEL'`
- `withRadio()`: opens dialog with `radio` data + default `display: 'row'`; resolves with selected value
- `withSelect()`: opens dialog with `select` data; resolves with selected value
- `withDate()`: opens dialog with `date` data; resolves with selected date
- `withDatetime()`: opens dialog with `datetime` data; resolves with selected date/time

## Anti-patterns
- Do NOT use `await confirmSvc.confirm(...)` without a `try/catch` — Cancel is a rejection, not a resolved `false`.
- Do NOT pass UI-bound objects in `items` for `withRadio`/`withSelect` — only primitive value/display fields are read.
- Do NOT inject `MatDialog` separately to open `DialogConfirmComponent` directly — that component is internal; use the service.
- Do NOT use this for long-running async work inside the dialog — the dialog closes synchronously on user action.

## Related
- `SdNotifyService` (`@sdcorejs/angular/services/notify`) — for non-blocking confirmations / toasts.
- `MatDialog` (`@angular/material/dialog`) — underlying dialog driver.
- `Color` (`@sdcorejs/utils/models`) — color token type for the buttons.

## Confirm presentation and icons

All six methods accept `icon?: string`. The icon is always shown in a decorative 40px circular background, with an outlined 22px glyph. A custom nonblank icon name takes priority; omitted, empty or whitespace-only values use the defaults below. Custom names are trimmed. Rendering uses SdIcon and respects the configured Material/Lucide icon provider.

| Context (in priority order) | Default icon |
|---|---|
| `yesButtonColor: error` | `delete` |
| `yesButtonColor: warning` | `warning_amber` |
| Text input | `edit_note` |
| Date / datetime | `today` |
| Radio / select | `list` |
| Other confirmation | `check_circle` |

Icon color follows the primary action tone (primary, success, info, warning or error), with a light background. Dialogs use 18px left-aligned titles, 14px descriptions, 20px padding, an 8px radius and 440px default width. Explicit `confirm(..., { width })` still wins, constrained to the viewport with 16px side gutters. Long content scrolls above the action row.

Actions reuse `SdButton size="sm"`: cancel uses light, accept uses fill, both native type button. Mobile uses 16px padding and actions at least44px tall. Focus begins on cancel for plain confirmation, on the textarea for text input, and on the first focusable control for choices/date/datetime. Backdrop/Escape behavior remains controlled by `disableBackdropClose`; the default remains true. Reduced motion disables the panel transitions.

`withInput()` additionally accepts `label` and `placeholder`. Required whitespace-only text cannot be submitted from the UI; numeric zero remains a valid choice. Returned values and existing Promise semantics are preserved. Default button labels remain backward-compatible; callers should set specific labels such as `yesTitle: 'Xóa bản ghi'` or `yesTitle: 'Gửi lý do'`, with `noTitle: 'Hủy'`.

Example custom icon:

```typescript
confirm.confirm('Kiểm tra thông tin trước khi tiếp tục.', {
  icon: 'info_outline',
  title: 'Xác nhận thông tin',
  yesTitle: 'Tiếp tục',
  noTitle: 'Hủy',
});
```

### Radio layout in constrained dialogs

`withRadio` contains the full 48px M3 touch target in each choice row and removes inline baseline overflow. Row choices wrap when the dialog is narrow. Long choice lists and messages still scroll inside the content area when they exceed the viewport; the action footer remains reachable.
