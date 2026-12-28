# `<sd-date>`

**Type**: Component (form input)
**Selector**: `sd-date`
**Import path**: `@sdcorejs/angular/forms/date` (or barrel: `@sdcorejs/angular/forms`)
**Class**: `SdDate`
**Standalone**: yes
**Change detection**: `OnPush`

## One-line purpose

Single-date picker — Material datepicker with date-fns adapter (`dd/MM/yyyy` parse/display) plus SDCoreJS form-group registration, `[viewed]` read-only mode, and built-in min/max date validation messages.

## When to use

- Any single date field (birth date, expiry date, effective date)
- Inside a `<form>` group with reactive validation (required + min/max bounds)
- DETAIL state read-only via `[viewed]="true"`

## When NOT to use

- Date RANGE (start + end) → use `<sd-date-range>`
- Multi-date selection → use `<sd-chip-calendar>`
- Date + time combined → use `<sd-datetime>`

## Inputs

| Name              | Type                                            | Default                                     | Notes                                                                                                                                                                                                                                                                            |
| ----------------- | ----------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `autoId`          | `string \| null \| undefined`                   | `undefined`                                 | Generates `data-autoId="forms-date-<value>"` for E2E hooks.                                                                                                                                                                                                                      |
| `name`            | `string`                                        | random uuid                                 | Control name registered into `[form]`.                                                                                                                                                                                                                                           |
| `size`            | `Size` (`'sm' \| 'md' \| 'lg'`)                 | `'md'`                                      | Field height. Use `size="sm"` inside `<sd-table>` filters/cells or other dense table UI.                                                                                                                                                                                         |
| `operators`       | `readonly Operator[]`                           | `[]`                                        | Operators offered by the prefix chip, in display order (wave 2 · G). Two or more show the chip; exactly one sets `operator` to it without a chip; none hides it. Keep the array as a class property.                                                                             |
| `operator`        | `Operator \| undefined` (model)                 | `undefined`                                 | Current operator, two-way via `[(operator)]`. Changing it keeps the value; the clear button clears only the value.                                                                                                                                                               |
| `form`            | `FormGroup \| NgForm \| undefined`              | `undefined`                                 | Parent form. NgForm auto-unwrapped. Object containing a `.form` is also accepted.                                                                                                                                                                                                |
| `label`           | `string \| undefined`                           | `undefined`                                 | Field label.                                                                                                                                                                                                                                                                     |
| `labelPlacement` | `'float' \| 'top'` | `'float'` | `'float'` (default) keeps the Material floating label. `'top'` renders `label` above the field as a real `<label for>` bound to the `<input>`, never repeats it as the placeholder, and shows `helperText` as a described-by hint under the field that a validation error replaces. Used by `<sd-form-render>`. |
| `helperText`      | `string \| undefined`                           | `undefined`                                 | Hint under field.                                                                                                                                                                                                                                                                |
| `placeholder`     | `string \| undefined`                           | `undefined`                                 | Placeholder when empty.                                                                                                                                                                                                                                                          |
| `appearance`      | `MatFormFieldAppearance`                        | from `SD_FORM_CONFIGURATION` ?? `'outline'` | Material form-field style.                                                                                                                                                                                                                                                       |
| `floatLabel`      | `FloatLabelType`                                | `'auto'`                                    | When the label floats.                                                                                                                                                                                                                                                           |
| `min` / `minDate` | `Date \| string \| 'TODAY' \| undefined`        | `undefined`                                 | Minimum allowed date. `'TODAY'` resolves to `new Date()`. Either alias works.                                                                                                                                                                                                    |
| `max` / `maxDate` | `Date \| string \| 'TODAY' \| undefined`        | `undefined`                                 | Maximum allowed date. `'TODAY'` resolves to `new Date()`.                                                                                                                                                                                                                        |
| `dateFilter` | `((date: Date) => boolean) \| null \| undefined` | `null` | Return `false` to disable individual calendar days. The same rule applies to typed and pasted dates. |
| `required`        | `boolean`                                       | `false`                                     | Adds `Validators.required`.                                                                                                                                                                                                                                                      |
| `disabled`        | `boolean`                                       | `false`                                     | Disables the field.                                                                                                                                                                                                                                                              |
| `viewed`          | `boolean \| 'inline'`                           | `false`                                     | Display mode. `false` edit · `true` static DETAIL (formatted date / `sdViewDef`) · `'inline'` click-to-edit (text face → click opens the calendar; text retained until a value is committed; hover clear-× gated by `clearable`). Disabled `'inline'` falls back to static view. |
| `clearable`       | `boolean`                                       | `false`                                     | Shows the value-gated clear button in edit and `'inline'` modes. Set the bare `clearable` attribute to opt in.                                                                                                                                                                   |
| `hideInlineError` | `boolean`                                       | `false`                                     | Hide inline error; expose via `errorMessage`.                                                                                                                                                                                                                                    |
| `inlineError`     | `string \| undefined`                           | `undefined`                                 | Forces an inline error message.                                                                                                                                                                                                                                                  |
| `hyperlink`       | `string \| null \| undefined`                   | `undefined`                                 | Used in `[viewed]` mode to render the date as a link.                                                                                                                                                                                                                            |
| `model`           | `string \| number \| Date \| null \| undefined` | `undefined`                                 | Two-way bound value (use `[(model)]`). Persisted as `'yyyy/MM/dd'` string internally.                                                                                                                                                                                            |

| `transform`       | `SdTemporalValueTransform \| undefined`          | `undefined`                                 | Output serialization strategy for the committed value — see **Value transform** below. Does not affect the display. |

> **Coerce**: `required`, `disabled`, `viewed`, `clearable`, `hideInlineError` use `booleanAttribute` — bare attribute = `true`.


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

`<sd-date>` and `<sd-date-range>` serialize **local start-of-day**: the calendar day the user picked,
at midnight in their own timezone, never whatever time the editor happened to carry.

```html
<sd-date transform="ISOString" [(model)]="filterDate"></sd-date>
```

The field still shows `dd/MM/yyyy`.

## Time zone (`ISdCoreConfiguration.timeZone`)

With a configured zone, `<sd-date>` works on the calendar day of that zone instead of the browser's:

- An instant model (`'1960-05-19T16:00:00Z'`, `Date`) shows its day in the zone (`20/05/1960` under `'Asia/Ho_Chi_Minh'`, in every browser). A date-only model (`'1960/05/20'`) keeps its digits.
- A `transform` commits the first instant of the picked day **in the zone**: `20/05/1960` with `transform="ISOString"` is `'1960-05-19T16:00:00.000Z'` under `'Asia/Ho_Chi_Minh'`.
- `TODAY` in `[min]` / `[max]` and the calendar's today marker are today in the zone. Instant limits are compared by their day in the zone.
- **`form.value` changes:** the parent `FormGroup` holds the model value (`'yyyy/MM/dd'`, or the transformed string) instead of a `Date`. Read the model, not `Date` methods, from `form.value`.
- **`form.valueChanges`:** each user edit that changes the model emits once with the model value (as in local mode); writes from the parent `[(model)]` binding stay silent. The same holds with a `transform` and no zone.

Without the setting (or with `'local'`) nothing changes. See [`SdDateTimeService`](../../services/date-time/sd-date-time.md).

## Outputs

| Name       | Type   | Notes                                                                                   |
| ---------- | ------ | --------------------------------------------------------------------------------------- |
| `sdChange` | `any`  | Emits the new value as `'yyyy/MM/dd'` string (or `null` when cleared / on parse error). |
| `sdFocus`  | `void` | Emits when the input is focused.                                                        |

## Host classes

Applied automatically on `<sd-date>` for styling hooks:

| Class          | Condition                             | Effect                                                                                                                            |
| -------------- | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `sd-has-label` | `[label]` is truthy                   | Adds `padding-top: 4px` so the floating label has room and is not clipped. Absent → no top padding.                               |
| `sd-viewed`    | `[viewed]="true"`                     | Removes top padding (read-only text only). Overrides `sd-has-label` when both are set (source order).                             |
| `sd-bare`      | (internal — set by `viewed='inline'`) | Flattens the mat-form-field shell for the inline editor. **No longer a public `[bare]` input** (removed); driven by `isInline()`. |

## Content projection (slots)

- `#sdLabel` template — custom label
- `#sdValue` template — custom value rendering
- `<ng-template sdLabelDef>` — alternate label
- `<ng-template sdViewDef>` — read-only display template used in `[viewed]` mode

## Form integration

- **Does NOT implement `ControlValueAccessor`.** Standard SDCoreJS pattern: pass `[form]` + `name`, the internal `SdFormControl` registers into the group on `ngOnInit`.
- **`formControlName` and `[(ngModel)]` are NOT supported.** Use `[(model)]` for two-way binding and `[form]+[name]` for FormGroup integration.
- **`[viewed]="true"`** = DETAIL read-only mode: input + calendar icon are hidden, the formatted date (or `<ng-template sdViewDef>`) is shown. With `hyperlink` it renders a clickable link.
- **Date adapter**: providers include `provideSdStrictDateFnsAdapter` configured for `dd/MM/yyyy` parse/display. Internal storage uses native `Date` objects; emitted values are `'yyyy/MM/dd'` strings.
- **Validators**: `[required]` adds `Validators.required`. `[min]` / `[max]` flow into Material's `matDatepickerMin` / `matDatepickerMax` validators. Manual typed text is validated against `dd/MM/yyyy`; text that is not a date raises a `date` error through a **real `ValidatorFn`** attached to the control: `'Sai định dạng'` for text that does not match the format, `'Ngày không hợp lệ'` for a day that does not exist (see Typing behaviour). Previously that error was injected out-of-band via `setErrors()`, so the next `updateValueAndValidity()` or `setValue()` — from the connector or from consumer code — silently dropped it; it now survives both. `[inlineError]` injects a synthetic `inlineError` validator. `errorMessage` gives Vietnamese messages for each error key, including Material's `matDatepickerParse` (raised when typed text cannot be parsed at all — this branch previously checked a non-existent `matDatetimePickerParse` key and was unreachable).

## Typing behaviour

Separators are inserted as you type: `2` → `2`, `22` → `22/`, `2208` → `22/08/`, `22081991` → `22/08/1991`. Non-digits are dropped and input is capped at eight digits. Deleting never re-adds the separator you just removed. Delete in front of a separator moves the caret past it.

Only characters that are not part of `dd/MM/yyyy` are blocked. Delete, the arrows, F5 and every combination with Ctrl, Cmd or Alt (select all, cut, undo, reload) work as in a plain input.

**A half-typed date is never accepted as a value.** The field is bound with `[matDatepicker]`, so Angular Material re-parses the text after *every* keystroke and writes the result straight into the form control. The stock date-fns adapter is too permissive for that:

| Typed | Stock adapter | Now |
| --- | --- | --- |
| `11/12/2` | year 0002, error flag cleared → field looks valid | rejected, control stays empty |
| `11/12/20` | year 0020 | rejected |
| `11` (after deleting) | year 1100, via the `parseISO` century fallback | rejected |
| `11/12/2026` | 11 Dec 2026 | 11 Dec 2026 |

`SdStrictDateFnsAdapter` closes both holes: it skips the ISO fallback and requires the text to round-trip through the configured format, so the control only ever receives a date the user actually finished typing. Text that is not a date is never turned into a value, and it is no longer wiped: it stays in the field with an error (see below).

**Unfinished text never touches the committed value.** The component owns the write from the input to the form control (it re-registers `onChange` on Material's value accessor), so while the field has focus:

- Text that is not a finished `dd/MM/yyyy` date — one digit of a month being retyped, or a field that was just emptied — leaves `formControl.value`, `model`, the parent form's value and `sdChange` on the last committed date. Editing `19/11/2026` into `19/10/2026` goes from one date to the other and never through `null`.
- A finished date is committed at once: `formControl`, `model` and `sdChange` change on the keystroke that completes it.
- `null` is committed only when the user leaves the **empty** field, presses Enter on an empty field, or clicks the clear button.
- **Text that is not a date stays in the field with an error.** On blur or Enter, unfinished text (`19/1`) raises `date: 'Sai định dạng'` (`core.form.date.invalid-format`), and a complete `dd/MM/yyyy` text for a day that does not exist (`31/02/2026`, `29/02/2026`) raises `date: 'Ngày không hợp lệ'` (`core.form.date.invalid-date`). The second one is raised as soon as the tenth character is typed. In both cases the text is kept as typed, the committed value does not change (`formControl`, `model`, the form value and `sdChange` are untouched), and the control is invalid, so the parent form cannot be submitted until the text is corrected. The message is shown once the control is touched, like every other error.
- The error goes away when the text becomes a date, when the field is emptied and left, on a calendar pick, on the clear button, or when `model` is set from outside. It survives `updateValueAndValidity()`: it comes from a validator, not from `setErrors()`.
- `required` is therefore not reported while an existing date is being edited; it appears once the emptied field is left.
- The control is marked dirty on the first keystroke.

## Calendar language

The calendar follows the language of `I18nService`: weekdays, months, the names of the days for screen readers, the names of its buttons, and the first day of the week (Monday in `vi` and `zh`, Sunday in `en`, `ja` and `ko`). A language changed at runtime applies the next time the calendar opens. The text in the field stays `dd/MM/yyyy`. To name the buttons yourself, provide a `MatDatepickerIntl` in the application: a label that differs from Material's default is kept.

## Public methods & getters

| Member                | Kind                         | Description                                                                                                                                                                         |
| --------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `errorMessage`        | getter `string \| undefined` | Returns a Vietnamese error message for the first active error on `formControl` (`required`, `matDatepickerMin`, `matDatepickerMax`, `matDatepickerParse`, `date`, `customValidator`, `inlineError`). `undefined` when valid. |
| `clear($event)`       | method                       | Stops propagation, nulls `formControl` value, updates `valueModel`, and emits `sdChange(null)`. No-op if the control is already empty.                                              |
| `focus()`             | method                       | Programmatically focuses the native input and opens the datepicker popup (deferred 100 ms).                                                                                         |
| `blur()`              | method                       | Programmatically blurs the native input.                                                                                                                                            |
| `focusInputElement()` | method                       | Focuses the native `<input>` without opening the picker.                                                                                                                            |
| `onFocus()`           | event handler                | Sets `isFocused = true` and emits `sdFocus`.                                                                                                                                        |
| `onBlur()`            | event handler                | Sets `isFocused = false`.                                                                                                                                                           |
| `formControl`         | `SdFormControl`              | Underlying reactive control. Accessible for direct validator inspection in tests.                                                                                                   |
| `isFocused`           | `boolean`                    | Current focus state (drives CSS classes and view-def toggle).                                                                                                                       |

## Visual cues (helps agent map screenshots → component)

- Outlined input field showing `DD/MM/YYYY` formatted date
- The calendar button opens the date panel. Page through months with the arrow buttons or press the month label to choose a year and month. Choosing an enabled day commits it and closes the panel. Phones and tablets use the Material touch dialog.
- Optional slim clear-button (`clearable`, default `false`; `.sd-clear-btn` — round transparent button with a thin `close` icon, grey → red on hover) when a value is set and the field is not `required`/`disabled`; shown alongside the calendar icon, suppresses parent click. **Hover-gated** (`sd-hover`) — hidden until the field is hovered or focused. Emits `sdChange(null)` on clear. Shared style with `sd-input`/`sd-input-number`/`sd-input-color`/`sd-datetime` (`assets/scss/core/form.scss`). **Not rendered when the host is bare** (`viewed='inline'`, which sets `.sd-bare`) — bare is "value + caret only" for inline chip contexts where the clear-× duplicated the chip's own remove-× and could clear the value when dismissing the picker.
- Min/max enforcement: dates outside the range are greyed-out and unselectable in the popup

**Filtering individual days.** `dateFilter` receives the day shown in the calendar as a `Date` (use its calendar fields, such as `getDay()`). It works together with `min` and `max`. A typed or pasted blocked day stays visible with a `matDatepickerFilter` error. The last committed value stays in the form, and `sdChange` fires only after an allowed value is committed. If a new filter blocks an existing model value, the value is retained and the form is invalid until the value is corrected or the rule changes. Pass a new function when the rule changes. If the new rule allows a previously rejected draft, the field restores the committed value.
- Text error: red outline + "Sai định dạng" for text that does not match `dd/MM/yyyy`, "Ngày không hợp lệ" for a day that does not exist; the typed text stays in the field
- In `[viewed]="true"` mode: no input, no icon — plain formatted date or hyperlink

## Standalone imports and table-cell usage

Every standalone host that uses `<sd-date>` must import `SdDate`. Projected label/view templates require their directives in `imports`.

```ts
import { Component } from '@angular/core';
import { SdTable, SdTableCellDefDirective, SdTableOption } from '@sdcorejs/angular/components/table';
import { SdDate } from '@sdcorejs/angular/forms';
import { SdLabelDefDirective, SdViewDefDirective } from '@sdcorejs/angular/forms/directives';

@Component({
  standalone: true,
  imports: [SdTable, SdTableCellDefDirective, SdDate, SdLabelDefDirective, SdViewDefDirective],
  template: `
    <sd-table [option]="tableOption">
      <ng-template sdTableCellDef="dueDate" let-row>
        <sd-date size="sm" hideInlineError [(model)]="row.dueDate"> </sd-date>
      </ng-template>
    </sd-table>
  `,
})
export class DateTableComponent {
  tableOption!: SdTableOption<unknown>;
}
```

Inside `<sd-table>` custom cells or custom inline filters, always use `size="sm"` and `hideInlineError`.

```html
<ng-template sdTableFilterDef="dueDate" let-filter let-update="update">
  <sd-date size="sm" hideInlineError [(model)]="filter.dueDate" (sdChange)="update()"> </sd-date>
</ng-template>
```

For read-only date display, do not use Angular's built-in `date` pipe in SDCoreJS docs/examples. Use `sdFormatDate` and `sdView`.

```html
{{ row.dueDate | sdFormatDate | sdView }}
```

## Dense dashboard/filter usage

When this control is rendered in dashboard cards, filter bars, external filter panels, table toolbars, query bars, or other compact non-form surfaces, prefer `hideInlineError` so Material does not reserve the inline error/subscript row under the field. Pair it with `size="sm"` when the component supports `size`. Validation remains visible through the compact error icon/tooltip without increasing the control height, and the message is also exposed to assistive tech through a screen-reader-only element (`span.sd-visually-hidden`) referenced by `aria-describedby`.

```html
<sd-date size="sm" hideInlineError [(model)]="filter.date"></sd-date>
```

## Examples

### 1. Birth-date inside a reactive form

```html
<sd-date [form]="form" name="dob" label="Ngày sinh" [(model)]="model.dob" max="TODAY" required (sdChange)="onDobChange($event)"> </sd-date>
```

### 2. Date range guard via min/max

```html
<sd-date
  [form]="form"
  name="effectiveDate"
  label="Ngày hiệu lực"
  [min]="contract.startDate"
  [max]="contract.endDate"
  [(model)]="model.effectiveDate"
  required>
</sd-date>
```

### 3. DETAIL read-only with hyperlink

```html
<sd-date label="Ngày tạo" [model]="model.createdAt" [viewed]="true" hyperlink="/audit/{{ model.id }}"> </sd-date>
```

## Operator chip (`operators`)

For filter forms, the field can carry its own operator as a prefix chip instead of a separate `<sd-operator>` beside it.

```html
<sd-date label="…" [(model)]="createdAt" [operators]="['EQUAL', 'GREATER_THAN', 'LESS_THAN']" [(operator)]="operator" />
```

- The chip is a real `<button type="button">` in the `matPrefix` slot. It shows the operator icon and an `expand_more` arrow; the translated label is in its tooltip, its `aria-label` ("Operator: …") and the menu.
- While the chip is shown the floating label always floats and the label is not repeated as the placeholder.
- `NULL` / `NOT_NULL` need no value: picking one in the chip clears the value and disables the entry until another operator is picked; the chip stays usable and keeps the focus.
- Keyboard: Tab reaches the chip before the field. Enter, Space or Alt+↓ opens the menu. Picking a row moves focus to the date input; Escape closes the menu and returns focus to the chip.
- The menu is the shared `.c-op-menu` panel of `<sd-operator>`: icon, label and operator code, the current row highlighted. Like the `sd-select` panel it opens 6px away from the field box and lines up with the field start.
- Tone: muted without a value, `--sd-primary-light` / `--sd-primary-dark` once the field has a value, solid `--sd-primary` while the menu is open.
- `autoId` gives the chip `data-autoid="<autoId>-operator"`.
- `<sd-table>` column filters pass their operator list here automatically (see `sd-table.md`).

## E2E test attributes

Rendered on the inner `<input>` element (same anchor as `data-autoid`):

| Attribute            | Value                 | Source                                                                        |
| -------------------- | --------------------- | ----------------------------------------------------------------------------- |
| `data-autoid`        | `forms-date-<autoId>` | input `autoId`                                                                |
| `data-disabled`      | `"true"` / `"false"`  | `formControl.disabled`                                                        |
| `data-invalid`       | `"true"` / `"false"`  | `formControl.invalid && (touched \|\| dirty)`                                 |
| `data-empty`         | `"true"` / `"false"`  | `sdIsEmpty(formControl.value)`                                                |
| `data-value`         | string                | `sdSerializeDataValue(formControl.value)`                                     |
| `data-required`      | `"true"` / `"false"`  | `required` input; always present                                              |
| `data-error-message` | string                | present only when the component is currently showing an error tooltip message |

> **Note**: `sd-date` does not support maxlength / minlength / pattern. No `data-maxlength`, `data-minlength`, or `data-pattern` attributes are emitted.

Selector example:

```ts
const el = page.locator('[data-autoid="forms-date-hireDate"]');
await expect(el).toHaveAttribute('data-empty', 'false');
await expect(el).toHaveAttribute('data-required', 'true');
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

- The calendar trigger is a real `<button type="button">` with an `aria-label` (it used to be a bare
  `<sd-icon (click)>`: not reachable by keyboard, no accessible name).

## Anti-patterns

- ❌ Using `formControlName` / `[(ngModel)]` — not wired; use `[(model)]` + `[form]+[name]`.
- ❌ Setting `model` to a moment object — pass `Date`, ISO string, or `'yyyy/MM/dd'` string. Component normalizes via `DateUtilities`.
- ❌ Trying `[disabled]` for DETAIL state — use `[viewed]="true"` for the proper read-only visual.
- ❌ Bypassing `min`/`max` and validating manually — built-in validators surface localized tooltip messages.
- ❌ Using `<sd-date>` for a date+time field — switch to `<sd-datetime>`.

## Related

- `<sd-date-range>` — start/end pair
- `<sd-datetime>` — date + time
- `<sd-chip-calendar>` — multi-date chip strip
- `<sd-input>` — free text fallback
- `SD_FORM_CONFIGURATION` token — global default `appearance`
