# `<sd-datetime>`

**Type**: Component (form input)
**Selector**: `sd-datetime`
**Import path**: `@sdcorejs/angular/forms/datetime` (or barrel: `@sdcorejs/angular/forms`)
**Class**: `SdDatetime`
**Standalone**: yes
**Change detection**: `OnPush`

## One-line purpose

Single date + time-of-day picker — user picks a calendar date AND an `HH:mm` (optionally `HH:mm:ss`) time in a CDK Overlay popup. Reuses the native-Date adapter and picker primitives from `@sdcorejs/angular-material-datetime@1.0.4` with SDCoreJS label, validators, and `[viewed]` read-only support.

The calendar trigger uses `SdIcon`, matching the outlined default used by `sd-date`, `sd-date-range`, and the `sd-time` clock. It respects the application icon configuration.

## When to use

- Capturing a precise moment (start time of a meeting, scheduled job, posting timestamp)
- Audit-trail fields that need both date and time (created at, approved at)
- Form fields where the user expects to see and edit minutes — NOT just a date
- DETAIL state via `[viewed]="true"` to render the formatted datetime (or a hyperlink)

## When NOT to use

- Date only (no time) → use `<sd-date>`
- A range of dates → use `<sd-date-range>`
- Time-only (no date) → not supported by this component
- Read-only display where the input chrome should disappear → use `[viewed]="true"` (preferred over `[disabled]`)

## Inputs

| Name              | Type                                            | Default                                     | Notes                                                                                                                                                                                                                                                              |
| ----------------- | ----------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `autoId`          | `string \| null \| undefined`                   | `undefined`                                 | Generates `data-autoId="forms-datetime-<value>"` for E2E selectors.                                                                                                                                                                                                |
| `name`            | `string`                                        | random uuid                                 | FormGroup control name when bound via `[form]`.                                                                                                                                                                                                                    |
| `size`            | `Size` (`'sm' \| 'md' \| 'lg'`)                 | `'md'`                                      | Field height. Use `size="sm"` inside `<sd-table>` filters/cells or other dense table UI.                                                                                                                                                                           |
| `form`            | `NgForm \| FormGroup \| undefined`              | `undefined`                                 | Parent form. NgForm is auto-unwrapped to its inner `FormGroup`.                                                                                                                                                                                                    |
| `label`           | `string \| undefined`                           | `undefined`                                 | Field label (rendered via `<sd-label>`).                                                                                                                                                                                                                           |
| `labelPlacement` | `'float' \| 'top'` | `'float'` | `'float'` (default) keeps the Material floating label. `'top'` renders `label` above the field as a real `<label for>` bound to the `<input>`, never repeats it as the placeholder, and shows `helperText` as a described-by hint under the field that a validation error replaces. Used by `<sd-form-render>`. |
| `helperText`      | `string \| undefined`                           | `undefined`                                 | Hint text near the label.                                                                                                                                                                                                                                          |
| `placeholder`     | `string \| undefined`                           | `undefined`                                 | Placeholder when empty.                                                                                                                                                                                                                                            |
| `appearance`      | `MatFormFieldAppearance`                        | from `SD_FORM_CONFIGURATION` ?? `'outline'` | Material form-field style.                                                                                                                                                                                                                                         |
| `floatLabel`      | `FloatLabelType`                                | `'auto'`                                    | Material float-label behaviour.                                                                                                                                                                                                                                    |
| `min` / `minDate` | `Date \| string \| 'TODAY'`                     | `undefined`                                 | Earliest allowed datetime. Both aliases accepted; `'TODAY'` resolves to `new Date()`.                                                                                                                                                                              |
| `max` / `maxDate` | `Date \| string \| 'TODAY'`                     | `undefined`                                 | Latest allowed datetime.                                                                                                                                                                                                                                           |
| `hyperlink`       | `string \| null \| undefined`                   | `undefined`                                 | Render value as a link in `[viewed]` mode.                                                                                                                                                                                                                         |
| `required`        | `boolean`                                       | `false`                                     | Adds `Validators.required`.                                                                                                                                                                                                                                        |
| `disabled`        | `boolean`                                       | `false`                                     | Disables input + picker trigger.                                                                                                                                                                                                                                   |
| `viewed`          | `boolean \| 'inline'`                           | `false`                                     | Display mode. `false` edit · `true` static DETAIL (formatted datetime / `sdViewDef`) · `'inline'` click-to-edit (text face → click opens the datetime overlay; text retained until commit; hover clear-× gated by `clearable`). Disabled `'inline'` → static view. |
| `clearable`       | `boolean`                                       | `false`                                     | Shows the value-gated clear button in edit and `'inline'` modes. Set the bare `clearable` attribute to opt in.                                                                                                                                                     |
| `hideInlineError` | `boolean`                                       | `false`                                     | Hide inline message; surfaces error as a tooltip via `errorMessage`.                                                                                                                                                                                               |
| `inlineError`     | `string \| undefined`                           | `undefined`                                 | Forces an inline error message (synthetic `inlineError` validator).                                                                                                                                                                                                |
| `model`           | `string \| number \| Date \| null \| undefined` | `undefined`                                 | Two-way bound value (use `[(model)]`). Stored / emitted as `yyyy/MM/dd HH:mm:ss` string (or `yyyy/MM/dd HH:mm:00` when `showSeconds = false`).                                                                                                                     |
| `showSeconds`     | `boolean`                                       | `false`                                     | When `true`, displays and stores seconds in the popup spinner and the stored/emitted format.                                                                                                                                                                       |

| `transform`       | `SdTemporalValueTransform \| undefined`          | `undefined`                                 | Output serialization strategy for the committed value — see **Value transform** below. Does not affect the display. |

> **Coerce**: `required`, `disabled`, `viewed`, `clearable`, `hideInlineError`, `showSeconds` use `booleanAttribute` — bare attribute = `true`.


## Value transform (`transform`)

`transform` names how a **committed** value leaves the component. It changes `model` / `modelChange`
/ `sdChange` and the registered `FormGroup` field — and nothing else. What the field *shows* is
untouched.

| `transform` | Serializer      | Output                                                        |
| ----------- | --------------- | ------------------------------------------------------------- |
| `undefined` | existing canonical formatter | Unchanged behaviour (the default).               |
| `ISOString` | `toISOString()` | UTC ISO 8601 with a `Z` suffix and milliseconds.               |
| `UTCString` | `toUTCString()` | UTC RFC-1123, English, `GMT` suffix, no milliseconds.          |

```text
ISOString   2026-08-15T03:20:30.000Z
UTCString   Sat, 15 Aug 2026 03:20:30 GMT
```

Notes that bite if missed:

- **The UTC calendar day can differ from the local one.** A value picked late in the day east of
  Greenwich, or early in the day west of it, serializes to the neighbouring date. That is correct —
  both name the same instant — but a server comparing date strings will see the other day.
- **Reading is wider than writing.** The active `transform` decides the output shape only; every
  input the component accepted before is still accepted, plus ISO and UTC strings. A model arriving
  in one shape is not rewritten into another just because `transform` is set.
- **Changing `transform` at runtime rewrites nothing.** The bound model keeps its current string and
  no event fires; the next user commit uses the new strategy.
- `transform` is a value-serialization strategy, not an Angular input-coercion `transform`.

Precision follows `showSeconds`, exactly as it does without a transform: seconds are kept only when
they are displayed, and milliseconds are always zero. Incoming values are left alone — a model that
arrives with seconds or milliseconds keeps them until the user commits again.

```html
<sd-datetime transform="UTCString" [showSeconds]="true" [(model)]="createdAt"></sd-datetime>
```

The field still shows `dd/MM/yyyy HH:mm` (or `dd/MM/yyyy HH:mm:ss` with `showSeconds`).

## Time zone (`ISdCoreConfiguration.timeZone`)

With a configured zone, `<sd-datetime>` shows and edits the wall clock of that zone instead of the browser's:

- An instant model (`'1960-05-19T16:00:00Z'`, `Date`) shows `20/05/1960 00:00` under `'Asia/Ho_Chi_Minh'`, in every browser. A zone-less model (`'1960/05/20 08:00:00'`) keeps its digits.
- A `transform` commits the typed or picked wall clock as an instant **in the zone**: `20/05/1960 08:00` with `transform="ISOString"` is `'1960-05-20T00:00:00.000Z'` under `'Asia/Ho_Chi_Minh'` (UTC+08 in 1960).
- `TODAY` in `[min]` / `[max]`, the picker's Now button and its suggested time use the current wall clock of the zone. Instant limits are shown in the zone.
- **`form.value` changes:** the parent `FormGroup` holds the model value (`'yyyy/MM/dd HH:mm:ss'`, or the transformed string) instead of the display string.
- **`form.valueChanges`:** each user edit that changes the model emits once with the model value (as in local mode); writes from the parent `[(model)]` binding stay silent. The same holds with a `transform` and no zone.

Without the setting (or with `'local'`) nothing changes. See [`SdDateTimeService`](../../services/date-time/sd-date-time.md).

## Outputs

| Name       | Type             | Notes                                                                  |
| ---------- | ---------------- | ---------------------------------------------------------------------- |
| `sdChange` | `string \| null` | Emitted when picker confirms a new value or when the field is cleared. |
| `sdFocus`  | `void`           | Fires when the input element gains focus.                              |

## Host classes

Applied automatically on `<sd-datetime>` for styling hooks:

| Class          | Condition                             | Effect                                                                                                                            |
| -------------- | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `sd-has-label` | `[label]` is truthy                   | Adds `padding-top: 4px` so the floating label has room and is not clipped. Absent → no top padding.                               |
| `sd-viewed`    | `[viewed]="true"`                     | Removes top padding (read-only text only). Overrides `sd-has-label` when both are set (source order).                             |
| `sd-bare`      | (internal — set by `viewed='inline'`) | Flattens the mat-form-field shell for the inline editor. **No longer a public `[bare]` input** (removed); driven by `isInline()`. |

## Content projection (slots)

- `#sdLabel` template — custom label rendering
- `#sdValue` template — custom display rendering inside the field
- `<ng-template sdViewDef>` — read-only display template used in `[viewed]` mode

## Form integration

- **Does NOT implement `ControlValueAccessor`.** Forms use the SDCoreJS pattern: pass the parent form via `[form]="formGroup"` (or `[form]="ngForm"`) plus a `name`. On `ngOnInit`, the component calls `formGroup.addControl(name, formControl)` and removes it in `ngOnDestroy`.
- **`formControlName` and `[(ngModel)]` are NOT supported.** Use `[(model)]` for two-way value binding and `[form]+[name]` for FormGroup integration.
- **`[viewed]="true"`** flips into DETAIL read-only mode: the input is hidden and the value (or `<ng-template sdViewDef>`) is rendered. If `hyperlink` is set, the value renders as a link.
- **Validators**: `[required]` adds `Validators.required`. `[inlineError]="msg"` injects a synthetic error and shows `msg`. The picker emits its own `matDatepickerMin` / `matDatepickerMax` errors (via the min/max bounds on `<input>`). Direct text entry validates against `dd/MM/yyyy HH:mm` (and `dd/MM/yyyy HH:mm:ss`) regex — bad format raises a synthetic `date: 'Sai định dạng'` error. Error tooltip messages: required → "Vui lòng nhập thông tin"; min → "Ngày nhỏ nhất: <localized>"; max → "Ngày lớn nhất: <localized>"; bad format → "Sai định dạng"; `inlineError` → the provided message.
- **The `date` format error is a real validator, not a `setErrors()` injection.** It is produced by a stable `ValidatorFn` registered on `formControl` through the shared connector, so it survives any later `updateValueAndValidity()` — whether triggered by the component, by a `setValue`, or by the consumer. Clearing it removes the `date` key entirely (the validator returns `null`); the control is never left with a `{ date: null }` errors object, so a well-formed datetime is never transiently reported as `INVALID` to a parent `FormGroup`. All validators are attached **additively** (`addValidators` / `removeValidators`), so a validator a consumer attaches directly to the exposed `formControl` is preserved.
- **Date adapter**: `SdNativeDateAdapter` and the date-format tokens from `@sdcorejs/angular-material-datetime` are provided locally by `SdDatetime`, so consumers do not need app-level adapter configuration. Internally native `Date` objects are used; emitted/stored values are `yyyy/MM/dd HH:mm:ss` strings (or `yyyy/MM/dd HH:mm:00` when `showSeconds = false`).

## Typing behaviour

The input writes its text into `formControl` after every keystroke (the editor control holds the display string). While the field has focus that text reaches `model` / `sdChange` only when it is a finished datetime:

- The text must match the display format exactly (`dd/MM/yyyy HH:mm` or `dd/MM/yyyy HH:mm:ss`, two-digit day, month, hour, minute). `19/1/2026 10:30` while the month is being retyped is not read as January, `19/11/2026 1:30` is not read as 01:30, and `19/11/202 10:30` is not read as year 202 — `model` keeps the last committed value until the text is finished.
- A field that was just emptied keeps its value too. `null` is committed when the user leaves the empty field or presses Enter on it (`onConfirmInput`), or clicks the clear button.
- On blur or Enter, shorthand such as `1/2/2027 9:05` is accepted, rewritten to the display format and committed. Unfinished text raises `date: 'Sai định dạng'` (`core.form.datetime.invalid-format`) and keeps the value.
- **A datetime that does not exist stays in the field with an error.** Text that matches the format but names a day or a time that does not exist (`31/02/2026 10:30`, `29/02/2026 10:30`, `19/11/2026 25:30`, `19/11/2026 10:65`) raises `date: 'Ngày giờ không hợp lệ'` (`core.form.datetime.invalid-date`) on blur / Enter. Before, such text passed the format check and was left in the field with no error at all, while the form stayed valid with the old value. The text is kept as typed, `model` / `sdChange` are untouched, and the control is invalid, so the parent form cannot be submitted until the text is corrected.
- Both errors go away as soon as the text becomes a real datetime, when the empty field is left, on a picker confirm, on the clear button, or when `model` is set from outside.
- Only characters that are not part of `dd/MM/yyyy HH:mm` are blocked. Delete, the arrows, F5 and every combination with Ctrl, Cmd or Alt (select all, cut, undo, reload) work as in a plain input.
- Outside typing (the field is not focused), a string written to `formControl` from code is read as before: an empty string clears the model.

## Calendar language

The calendar follows the language of `I18nService`: weekdays, months, the names of the days for screen readers, the names of its buttons, and the first day of the week (Monday in `vi` and `zh`, Sunday in `en`, `ja` and `ko`). A language changed at runtime applies the next time the calendar opens. The text in the field stays `dd/MM/yyyy HH:mm`. To name the buttons yourself, provide a `MatDatepickerIntl` in the application: a label that differs from Material's default is kept.

## Public methods & getters

| Member                   | Kind                         | Description                                                                                                                                                                                            |
| ------------------------ | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `errorMessage`           | getter `string \| undefined` | Returns a Vietnamese error message for the first active error on `formControl` (`required`, `matDatepickerMin`, `matDatepickerMax`, `date`, `customValidator`, `inlineError`). `undefined` when valid. |
| `open()`                 | method                       | Opens the CDK Overlay datetime picker popup anchored to the component. No-op if already open or disabled.                                                                                              |
| `close()`                | method                       | Closes the popup overlay.                                                                                                                                                                              |
| `clear($event)`          | method                       | Stops propagation, resets `formControl` and `valueModel` to `null`, emits `sdChange(null)`. No-op if control is already empty.                                                                         |
| `focus()`                | method                       | Programmatically focuses the native input and opens the picker (deferred 100 ms).                                                                                                                      |
| `blur()`                 | method                       | Programmatically blurs the native input.                                                                                                                                                               |
| `focusInputElement()`    | method                       | Focuses the native `<input>` without opening the picker.                                                                                                                                               |
| `onFocus()`              | event handler                | Sets `isFocused = true` and emits `sdFocus`.                                                                                                                                                           |
| `onBlur()`               | event handler                | Sets `isFocused = false`.                                                                                                                                                                              |
| `onConfirmInput($event)` | event handler                | Validates typed text against `dd/MM/yyyy HH:mm[ss]` regex on blur/enter; syncs back to `valueModel` and emits `sdChange` when valid. Toggles the `date` format error **synchronously** through the validator pipeline (previously deferred by a `setTimeout` + `setErrors()`).                                                                   |
| `formControl`            | `SdFormControl`              | Underlying reactive control. Accessible for direct validator inspection in tests.                                                                                                                      |
| `pickerOpened`           | `Signal<boolean>`            | `true` while the CDK Overlay popup is open.                                                                                                                                                            |
| `isFocused`              | `boolean`                    | Current focus state (drives CSS classes).                                                                                                                                                              |

## Visual cues (helps agent map screenshots → component)

- An outlined input field with a single calendar+clock icon on the trailing side
- The text inside reads as `dd/MM/yyyy HH:mm` (e.g. `09/05/2026 14:30`)
- Clicking the icon opens a themed calendar panel next to the field. Mobile and tablet users see a centered dialog. The period button in the header switches calendar views.
- The time row under the calendar contains hour and minute spinbuttons, plus seconds when `showSeconds` is enabled. **Now** stages the current date and time in the configured time zone. **Cancel** discards the draft. **Confirm** commits it when it satisfies the configured bounds.
- An optional slim clear-button (`clearable`, default `false`; `.sd-clear-btn` — round transparent button with a thin `close` icon, grey → red on hover) appears next to the calendar icon when a value is set and the field is not `required`/`disabled`; clears via `clear()` (emits `sdChange(null)`). **Hover-gated** (`sd-hover`) — hidden until the field is hovered or focused. Shared style with `sd-input`/`sd-input-number`/`sd-input-color`/`sd-date` (`assets/scss/core/form.scss`). **Not rendered when the host is bare** (`viewed='inline'`, which sets `.sd-bare`) — bare is "value + caret only" for inline chip contexts where the clear-× duplicated the chip's own remove-× and could clear the value when dismissing the picker.
- In `[viewed]="true"` mode: no input chrome — just the formatted datetime as plain text (or as a hyperlink if `hyperlink` is set)

## Standalone imports and table-cell usage

Every standalone host that uses `<sd-datetime>` must import `SdDatetime`. Projected view templates require their directives in `imports`.

```ts
import { Component } from '@angular/core';
import { SdTable, SdTableCellDefDirective, SdTableOption } from '@sdcorejs/angular/components/table';
import { SdDatetime } from '@sdcorejs/angular/forms';
import { SdViewDefDirective } from '@sdcorejs/angular/forms/directives';

@Component({
  standalone: true,
  imports: [SdTable, SdTableCellDefDirective, SdDatetime, SdViewDefDirective],
  template: `
    <sd-table [option]="tableOption">
      <ng-template sdTableCellDef="scheduledAt" let-row>
        <sd-datetime size="sm" hideInlineError [(model)]="row.scheduledAt"> </sd-datetime>
      </ng-template>
    </sd-table>
  `,
})
export class DatetimeTableComponent {
  tableOption!: SdTableOption<unknown>;
}
```

Inside `<sd-table>` custom cells or custom inline filters, always use `size="sm"` and `hideInlineError`.

```html
<ng-template sdTableCellDef="scheduledAt" let-row>
  <sd-datetime size="sm" hideInlineError [(model)]="row.scheduledAt"> </sd-datetime>
</ng-template>
```

For read-only datetime display, use `sdFormatDatetime` and `sdView`.

```html
{{ row.scheduledAt | sdFormatDatetime : 'dd/MM/yyyy HH:mm' | sdView }}
```

## Dense dashboard/filter usage

When this control is rendered in dashboard cards, filter bars, external filter panels, table toolbars, query bars, or other compact non-form surfaces, prefer `hideInlineError` so Material does not reserve the inline error/subscript row under the field. Pair it with `size="sm"` when the component supports `size`. Validation remains visible through the compact error icon/tooltip without increasing the control height, and the message is also exposed to assistive tech through a screen-reader-only element (`span.sd-visually-hidden`) referenced by `aria-describedby`.

```html
<sd-datetime size="sm" hideInlineError [(model)]="filter.scheduledAt"></sd-datetime>
```

## Examples

### 1. Simple required datetime

```html
<sd-datetime [form]="form" name="postingDateTime" label="Thời điểm hạch toán" required [(model)]="model.postingDateTime"> </sd-datetime>
```

### 2. With min/max boundaries

```html
<sd-datetime
  [form]="form"
  name="meetingStart"
  label="Bắt đầu cuộc họp"
  min="TODAY"
  [max]="meetingEnd"
  [(model)]="model.meetingStart"
  (sdChange)="onMeetingStartChange($event)">
</sd-datetime>
```

### 3. DETAIL state read-only with hyperlink

```html
<sd-datetime label="Tạo lúc" [model]="row.createdAt" [viewed]="true" hyperlink="/audit/{{ row.id }}"> </sd-datetime>
```

## E2E test attributes

Rendered on the inner `<input>` element (same anchor as `data-autoid`):

| Attribute            | Value                     | Source                                                                        |
| -------------------- | ------------------------- | ----------------------------------------------------------------------------- |
| `data-autoid`        | `forms-datetime-<autoId>` | input `autoId`                                                                |
| `data-disabled`      | `"true"` / `"false"`      | `formControl.disabled`                                                        |
| `data-invalid`       | `"true"` / `"false"`      | `formControl.invalid && (touched \|\| dirty)`                                 |
| `data-empty`         | `"true"` / `"false"`      | `sdIsEmpty(formControl.value)`                                                |
| `data-value`         | string                    | `sdSerializeDataValue(formControl.value)`                                     |
| `data-required`      | `"true"` / `"false"`      | `required` input; always present                                              |
| `data-error-message` | string                    | present only when the component is currently showing an error tooltip message |

> **Note**: `sd-datetime` does not support maxlength / minlength / pattern. No `data-maxlength`, `data-minlength`, or `data-pattern` attributes are emitted.

Selector example:

```ts
const el = page.locator('[data-autoid="forms-datetime-createdAt"]');
await expect(el).toHaveAttribute('data-empty', 'false');
await expect(el).toHaveAttribute('data-required', 'false');
```

## Accessibility

`aria-hidden="true"` used to sit on the real `<input>` **and** on the layout `<div>` that wraps the
whole `mat-form-field`. That single attribute removed the label, the control, the `mat-error` and the
clear button from the accessibility tree at once, while the control still took keyboard focus — a
screen reader landed on it and announced nothing.

- The control element carries **no** `aria-hidden`.
- The layout wrapper is marked `role="presentation"` (layout only). Unlike `aria-hidden` this does
  **not** hide descendants; its `(click)` handler is a mouse convenience that keyboard users already
  get by tabbing straight into the control.
- When the inline error renders, the control gets `aria-invalid="true"` and an
  `aria-describedby` pointing at the `<mat-error>` (stable id, exposed as `errorId`). Both are gated
  on the same condition as the message itself.

- The picker trigger is a real `<button type="button">` with an `aria-label` (it used to be a bare
  `<span (click)>`: not reachable by keyboard, no accessible name).

## Anti-patterns

- ❌ Using `formControlName` / `[(ngModel)]` — not wired; use `[form]+[name]` and `[(model)]`.
- ❌ Using `[disabled]="true"` to express read-only DETAIL state — use `[viewed]="true"` instead so labels/links render correctly.
- ❌ Storing the model as a `Date` object — the component normalizes to `yyyy/MM/dd HH:mm:ss` strings on emit; treat the value as a string.
- ❌ Setting both `min`/`minDate` (and `max`/`maxDate`) at the same time — they are aliases; pick one.
- ❌ Using this when only date matters — `<sd-date>` is simpler and avoids confusing users with an irrelevant time picker.

## Related

- `<sd-date>` — date-only picker
- `<sd-date-range>` — two-date range picker
- `<sd-chip-calendar>` — date with quick preset chips
- `<sd-label>` — label primitive used internally
- `SdViewDefDirective` — DETAIL-mode template projection
- `SD_FORM_CONFIGURATION` token — global default `appearance`
