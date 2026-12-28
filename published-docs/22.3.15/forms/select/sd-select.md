# `<sd-select>`

Vùng lỗi trong panel được căn giữa và nằm sau danh sách dữ liệu đang giữ lại, bao gồm các mục đã chọn ở chế độ multiple. Panel hẹp tự giảm khoảng đệm và kích thước icon, cho phép thông báo xuống dòng; nút Thử lại vẫn dùng SdButton nhỏ. Bố cục compact ngoài panel không đổi.

## Trạng thái đọc lazy và retry

`readState()` là signal readonly `SdSearchReadState`; `(sdReadStateChange)` phát
snapshot có `status`, `operation` và hai kênh độc lập `channels.VALUE/SEARCH`.
Lỗi VALUE không bị SEARCH thành công che mất. Khi hai kênh lỗi, `retryRead()` ưu tiên
VALUE rồi SEARCH. Retry trả `Promise<void>`, giữ nguyên value/text và loader;
không reset model/selection hoặc phát change giả. Chỉ kết quả thành công được cache,
kể cả `[]`. Multiple-select giữ tất cả item đã chọn cộng thêm `limit` item chưa chọn.

Panel ưu tiên loading trong lúc đang debounce, đọc hoặc retry; không hiện vùng lỗi
cùng spinner, kể cả khi kênh còn lại vẫn giữ lỗi. Khi loading kết thúc, lỗi còn hiệu
lực mới hiển thị qua `SdDataState` compact. Áp dụng cho cả chế độ thường và inline.
`readState()` vẫn giữ snapshot lỗi độc lập trong thời gian này.
`hideReadError` (boolean transform,
default `false`) ẩn cả UI mặc định và custom, vẫn giữ state/output/retry.
Tab từ trigger hoặc input tìm kiếm tới nút retry; Enter/Space retry không chọn option,
không submit form và không đóng panel. Mảng `items` local giữ hành vi hiện có.

```html
<sd-select [items]="loadOptions" valueField="id" displayField="name"
  (sdReadStateChange)="readState.set($event)">
  <ng-template sdDataStateTemplate let-state let-retry="retry">
    <p>{{ state }}</p>
    <button type="button" (click)="retry()">Thử lại</button>
  </ng-template>
</sd-select>
```

Import directive từ `@sdcorejs/angular/components/data-state`; types từ
`@sdcorejs/angular/utilities/read-state`. Xem
[contract và migration](../../utilities/read-state/sd-read-state.md).

**Type**: Component (form input)
**Selector**: `sd-select`
**Import path**: `@sdcorejs/angular/forms/select` (or barrel: `@sdcorejs/angular/forms`)
**Class**: `SdSelect<T>`
**Standalone**: yes
**Change detection**: `OnPush`

## One-line purpose

Dropdown picker — single OR multi-select from a static array OR an async API. Built-in search/filter (auto-enabled when items > 10 or when `items` is a search function), `[multiple]` mode with checkboxes, paging via `[limit]`, label/value field accessors with nested-key support, and DETAIL `[viewed]` read-only mode. After `<sd-input>` this is the most-used form control.

For `[multiple]=true`, hovering the field shows an `SdTooltipDirective` tooltip with a localized selection count and each selected display label on its own line. Labels containing commas stay intact. This also works for disabled controls, custom selected templates, and the inline text face; empty selections show no tooltip.

## When to use

With `size="sm"`, the resting floating label is vertically centered in the 32px field, matching the focused placeholder and selected text. This uses the shared small-control label style, so other Core form controls align consistently.

- Pick from a known list (status, currency, country, partner, ...) — static `items` array
- Pick from an API-loaded list — pass an async `SdSearch` function as `[items]`
- Multi-select with checkboxes via `[multiple]="true"`
- DETAIL state via `[viewed]="true"` to render the saved option's display text (or as a hyperlink)
- Cascade-style fields where the parent component already has the data array as a `Signal<T[]>`

## When NOT to use

- ≤ 6 short options where seeing all at once helps the user → use `<sd-radio>`
- Free-text input with typeahead suggestions (where any text is allowed) → use `<sd-autocomplete>`
- Boolean on/off → use `<sd-switch>` / `<sd-checkbox>`
- Multi-tag chip input → use `<sd-chip>`

## Inputs

| Name              | Type                                                                     | Default                                     | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------- | ------------------------------------------------------------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `autoId`          | `string \| null \| undefined`                                            | `undefined`                                 | Generates `data-autoId="forms-select-<value>"` for E2E selectors.                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `name`            | `string`                                                                 | random uuid                                 | FormGroup control name when bound via `[form]`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `size`            | `Size` (`'sm' \| 'md' \| 'lg'`)                                          | `'md'`                                      | Field height. Use `size="sm"` inside `<sd-table>` filters/cells or other dense table UI.                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `operators`       | `readonly Operator[]`                                                    | `[]`                                        | Operators offered by the prefix chip, in display order (wave 2 · G). Two or more show the chip; exactly one sets `operator` to it without a chip; none hides it. Keep the array as a class property.                                                                                                                                                                                                                                                                                                                      |
| `operator`        | `Operator \| undefined` (model)                                          | `undefined`                                 | Current operator, two-way via `[(operator)]`. Changing it keeps the value; the clear button clears only the value.                                                                                                                                                                                                                                                                                                                                                                                                        |
| `form`            | `FormGroup \| NgForm \| { form: FormGroup } \| undefined`                | `undefined`                                 | Parent form. `NgForm` and `{ form }` wrappers are auto-unwrapped to `FormGroup`.                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `label`           | `string \| undefined`                                                    | `undefined`                                 | Field label.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `labelPlacement` | `'float' \| 'top'` | `'float'` | `'float'` (default) keeps the Material floating label. `'top'` renders `label` above the field; `mat-select` is not labelable, so the select points `aria-labelledby` at the label and clicking the label focuses the select. `helperText` becomes a described-by hint that a validation error replaces. Used by `<sd-form-render>`. |
| `helperText`      | `string \| undefined`                                                    | `undefined`                                 | Hint text (rendered as info icon next to label).                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `placeholder`     | `string \| undefined`                                                    | `undefined`                                 | Placeholder when empty.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `valueField`      | `NestedKeyOf<T> \| ''`                                                   | `''`                                        | Key in each item used as the bound value. Supports nested paths (e.g. `'meta.code'`). **Optional** — leave it (and `displayField`) unset for a primitive `items` array (`string[]` / `number[]`), where the item itself is the value.                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `displayField`    | `NestedKeyOf<T> \| ''`                                                   | `''`                                        | Key in each item used as the visible label. Supports nested paths. **Optional** — see `valueField`; both must be set together for object items, or both left unset for primitives.                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `disabledField`   | `NestedKeyOf<T> \| ''`                                                   | `''`                                        | Key whose truthy value disables the option.                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `cacheChecksum`   | `any`                                                                    | `undefined`                                 | Invalidates async-search cache when the value changes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `limit`           | `number`                                                                 | `50`                                        | Max items rendered in the panel (paging via `ArrayUtilities.paging`). Ignored when `virtualScroll` is on.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `virtualScroll`   | `boolean`                                                                | `false`                                     | Opt-in virtual scrolling for long lists: the panel renders only the rows in view, the list is **not** cut at `limit`, and the component (not `mat-select`) owns the value. See *Virtual scroll*. Bare attribute = `true`. |
| `itemSize`        | `number`                                                                 | `36`                                        | Fixed row height in px used by the virtual viewport (every row gets exactly this height; long labels end with an ellipsis). Only used with `virtualScroll`. |
| `showTooltipValue` | `boolean` | `false` | Adds the bound value to the tooltip of a disabled or read-only select: `• <value> - <label>`. By default the tooltip shows only the label, because `valueField` is often an internal id. Bare attribute = `true`. |
| `hyperlink`       | `string \| null \| undefined`                                            | `undefined`                                 | In DETAIL mode, render value as a link.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `minWidthPanel`   | `string \| number`                                                       | `'auto'`                                    | Minimum panel width. If host is narrower, panel expands to this value.                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `appearance`      | `MatFormFieldAppearance`                                                 | from `SD_FORM_CONFIGURATION` ?? `'outline'` | Material form-field style.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `floatLabel`      | `FloatLabelType`                                                         | `'auto'`                                    | Material float-label behaviour.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `items`           | `T[] \| SdSearch \| Signal<T[]> \| undefined \| null`                    | `undefined`                                 | Static array, async search function (`(req: { type: 'SEARCH' \| 'VALUE', searchText?, value? }) => Promise<T[]>`), or a Signal — auto-unwrapped.                                                                                                                                                                                                                                                                                                                                                                          |
| `model`           | `boolean \| number \| string \| (number\|string)[] \| null \| undefined` | `undefined`                                 | Two-way bound value. Single value or array (when `[multiple]`).                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `required`        | `boolean`                                                                | `false`                                     | Adds `Validators.required`. Bare attribute = `true`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `disabled`        | `boolean`                                                                | `false`                                     | Disables the underlying `FormControl`. Bare attribute = `true`.                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `viewed`          | `boolean \| 'inline'`                                                    | `false`                                     | Display mode. `false` = edit. `true` = static read-only DETAIL (renders via `<sd-view>`, no editor). `'inline'` = **click-to-edit**: the editor is still rendered but its chrome is hidden (host gets `.sd-bare`, no clear-×); the `<sd-view>` text is the visible face/trigger. Click the text → opens the picker panel. **The text is retained while the panel is open — it only changes when a value is committed.** Panel min-width floors at `200px` in inline mode. Bare attribute (`<sd-select viewed>`) = `true`. |
| `multiple`        | `boolean`                                                                | `false`                                     | Multi-select with checkboxes; value becomes an array. Bare attribute = `true`.                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `hideInlineError` | `boolean`                                                                | `false`                                     | Hide inline message; surface error via tooltip on a red error icon. Bare attribute = `true`.                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `validator`       | `SdCustomValidator \| undefined`                                         | `undefined`                                 | Async custom validator (wrapped via `HandleSdCustomValidator`).                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `inlineError`     | `string \| undefined`                                                    | `undefined`                                 | Forces a synthetic `inlineError` validator with this message.                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `showSelectAll`   | `boolean`                                                                | `false`                                     | Renders a "Tất cả" (i18n `core.form.select.selectAll`) checkbox row at the top of the panel. Only in `[multiple]` mode with a **static array / Signal** `items` (ignored for `SdSearch` lazy items). See *Select all* section. Bare attribute = `true`.                                                                                                                                                                                                                                                                     |
| `clearable`       | `boolean`                                                                | `true`                                      | Whether a clear-× can empty the value (via `clear()`, `stopPropagation` so it does NOT open the panel): the suffix button of the box, and the hover × at the end of the text face in `viewed='inline'`. With `false` the box keeps its chevron. Set `false` where the value may only be swapped, or where the HOST owns removal (e.g. `<sd-query-bar>` chips, whose own `×` removes the whole filter) to avoid two ×.                                                                                                                                                                                                                                   |

> **Coerce note**: `required`, `disabled`, `multiple`, `showSelectAll`, `hideInlineError`, `clearable` use the `booleanAttribute` transform — bare attribute presence (e.g. `<sd-select multiple>`) is treated as `true`. `viewed` uses a custom `sdViewedTransform` (shared from `forms/models`) — same bare-attribute coercion, but also accepts the literal `'inline'`. Computeds `isViewed()` (`=== true`, static view) / `isInline()` (`=== 'inline'`) drive the template; `enterInlineEdit()` opens the picker from the inline text face.

## Outputs

| Name          | Type              | Notes                                                                                                                                                                                        |
| ------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sdChange`    | `any`             | Emitted **only when the panel closes** AND the value changed since opening (intentional — avoids spamming on each click in `[multiple]` mode).                                               |
| `sdSelection` | `SdSelectionData` | Emitted alongside `sdChange`. Shape varies by `[multiple]`: single → `{ multiple: false, value, selectedItem, values, selectedItems }`; multi → `{ multiple: true, values, selectedItems }`. |

## Public methods

| Name                | Signature          | Notes                                                                           |
| ------------------- | ------------------ | ------------------------------------------------------------------------------- |
| `clear($event?)`    | `(Event?) => void` | Clears the selected value (`null` / `[]`) and emits `sdChange` + `sdSelection`. |
| `clearSearch()`     | `() => void`       | Clears the panel search/filter input and resets `searchText`.                   |
| `open()`            | `() => void`       | Opens the dropdown panel programmatically.                                      |
| `focus()`           | `() => void`       | Focuses and opens the picker (legacy path for `sdViewDef` click-to-edit).       |
| `enterInlineEdit()` | `() => void`       | Opens the picker from the `viewed='inline'` text face.                          |
| `reValidate()`      | `() => void`       | Re-runs validators on `formControl` (where all validators live), with events.   |
| `toggleSelectAll()` | `() => void`       | Toggles the *Select all* scope (see below). No-op when the scope is empty.       |

## Select all (`showSelectAll`, multiple + static items)

`<sd-select multiple showSelectAll [items]="staticArray">` renders a checkbox row (`.sd-select-all-row`) in the sticky panel header (`.c-filter-input-container`, which also gets `.sd-with-select-all`), below the search box when search is enabled. The row stays visible while the options scroll, and the header's bottom line is the only divider between it and the list. Without a search box (10 items or fewer) the header holds only the row.

- **Scope** = items in the SOURCE array that match the current search text (same `aliasIncludes` rule as the option filter, on both value + display) AND are not disabled via `disabledField`. The scope ignores `limit` paging — ticking selects **all** matching enabled items, not just the rendered ones.
- **Tick** (from unchecked/indeterminate): selects the whole scope, **union** with the current selection — items selected outside the current search filter are kept (additive).
- **Untick** (from checked): removes only the scope values. Disabled items that were already selected are kept (disabled items are never touched, in either direction).
- **Checkbox state**: `checked` when every enabled item in scope is selected · `indeterminate` when some are · unchecked when none.
- **Counter**: the end of the row shows `selected/total` (`.sd-select-all-count`, 12px `--sd-text-secondary`, tabular figures) over the same scope — `total` is the enabled items matching the search, `selected` how many of them are selected. Disabled items count in neither. The visible counter is `aria-hidden`; the row's `aria-describedby` points to a visually hidden sentence from i18n `core.form.select.selectAllCount` (`{selected}`, `{total}`; vi "Đã chọn 1/3"), so the checkbox keeps "Tất cả" as its name. The component exposes the numbers as `selectAllCount()` (`{ selected, total }`).
- **Emissions**: unchanged — `sdChange`/`sdSelection` fire only when the panel closes with a changed value.
- **Not available** for `SdSearch` (lazy/server) items — the full dataset is unknown, so "all" is undefined; the input is silently ignored.
- **Markup**: the row reuses the option's own `<mat-pseudo-checkbox>` + `.mdc-list-item__primary-text`, so it inherits the option sizing, spacing, and theme colour instead of re-styling a real `mat-checkbox`. The pseudo-checkbox is `aria-hidden`, so the row itself carries `role="checkbox"`, `aria-checked` (`mixed` when indeterminate), `tabindex="0"` and Enter/Space.
- **E2E**: the row carries `data-autoid="<autoId>-select-all"` when `[autoId]` is set.

```html
<sd-select
  label="Tags" multiple showSelectAll
  [items]="tagOptions"
  valueField="id" displayField="label"
  [(model)]="selectedTagIds">
</sd-select>
```

## Keyboard in the search box

A list with more than 10 items has a search box, which takes the focus when the panel opens. The rows are reached from there:

- **ArrowUp / ArrowDown** move by one row, **PageUp / PageDown** by 10. After typing, the first matching row is active. The box points `aria-activedescendant` at the active row.
- **Enter** chooses the active row. A single select closes; a `multiple` select stays open with the focus in the box. While a server search has not answered yet, Enter does nothing.
- **Escape** (or Alt + ArrowUp / ArrowDown) closes the panel and gives the focus back to the field. The value stays. A dialog or drawer around the select does not see that Escape.
- **Tab** goes to the next control of the panel (the retry button of a failed read, "Select all", a footer action). From the last one it closes the panel and moves to the next field, without choosing a row. **Shift+Tab** does the same backwards.
- Characters, Space, Home and End edit the search text (with `virtualScroll`, Home and End jump to the first and last row).

## Virtual scroll (`virtualScroll`, opt-in)

For lists of thousands of rows. Off by default: without `virtualScroll` the panel, the DOM and every behaviour are exactly as before.

```html
<sd-select label="Customer" [items]="customers" valueField="id" displayField="name" virtualScroll [(model)]="customerId"></sd-select>
<sd-select label="Tags" multiple showSelectAll virtualScroll [items]="tags" valueField="id" displayField="label" [(model)]="tagIds"></sd-select>
```

- **Rendering**: the rows sit in a CDK viewport (6 rows tall at most) and only the rows in view — plus a small buffer — are in the DOM, also after *Select all* on 10,000 items. Every row is `itemSize` px tall (default `36`, the compact option row); a label that does not fit ends with an ellipsis instead of wrapping.
- **No `limit` cut**: a static array renders every row that matches the search; an `SdSearch` loader's result renders as returned. The order is the same as without virtual scrolling (selected rows pinned first where the non-virtual list pins them).
- **Value ownership**: `mat-select` is only the shell — it receives the value one way and never gets `formControl`. Clicks and keys update the component's model, so selected values that are scrolled away (or never rendered) are kept, and the value is emitted in list order, like the non-virtual branch. `sdChange` / `sdSelection` still fire only when the panel closes with a changed value. Required/validator errors, touched state and `disabled` behave as before.
- **Keyboard** (over the whole list, not only the rendered rows): in the search box, ArrowUp/ArrowDown move the active row, PageUp/PageDown move 10 rows, **Home/End jump to the first/last row** (the search box only filters, so they do not move the caret), Enter chooses the active row. Typing, Escape and Tab work as in [Keyboard in the search box](#keyboard-in-the-search-box). On the trigger: the same keys plus typeahead (type the start of a label; diacritics are ignored), Enter/Space to choose, Shift+Arrow and Ctrl+A in `multiple` mode. A closed single select steps its value through the whole list with the arrows, Home/End and PageUp/PageDown, as Material does.
- **Accessibility**: the search box and the trigger point `aria-activedescendant` at the active row while it is rendered; a disabled row can be active but not chosen.
- **Trigger**: labels come from the selected items, not from rendered options — a hidden sentinel option keeps Material's trigger showing them while the selected rows are scrolled away.

## Host classes

Applied automatically on `<sd-select>` for styling hooks:

| Class          | Condition           | Effect                                                                                                |
| -------------- | ------------------- | ----------------------------------------------------------------------------------------------------- |
| `sd-has-label` | `[label]` is truthy | Adds `padding-top: 4px` so the floating label has room and is not clipped. Absent → no top padding.   |
| `sd-viewed`    | `[viewed]="true"`   | Removes top padding (read-only text only). Overrides `sd-has-label` when both are set (source order). |
| `sd-bare`      | (internal — set by `viewed='inline'`) | Strips the mat-form-field shell for inline contexts (chip, token). **No longer a public `[bare]` input** (removed); driven by `isInline()`. |

## Content projection (slots)

- `<ng-template #sdLabel>` — custom label template (used by `<sd-view>` in DETAIL mode)
- `<ng-template #sdValue>` — custom value-display template for the view layer (DETAIL / inline)
- `*sdItemDef` (via `SdItemDefDefDirective`) — custom rendering of each option in the dropdown panel
- `<ng-template #sdSelected>` — **custom rendering of the SELECTED value inside the editable trigger** (Material `<mat-select-trigger>`). Distinct from `#sdValue` / `sdViewDef`, which only drive the read-only `viewed` / `inline` face — `#sdSelected` affects the **edit-mode** trigger only. Context = `{ $implicit, item, items, display, multiple }`: in single mode `$implicit` / `item` is the selected **item object** (`items` is still the full selected array); in multiple mode `item` is the selected-item **array**, `items` the same array, `multiple` = `true`; `display` is the default comma-joined display text. Falls back to plain `display` text when not projected, so existing usages are unaffected. Only renders once the select has a value (Material shows the custom trigger only when non-empty).
- `<ng-template sdViewDef>` — **custom view-display override** (unified): it simply replaces the view rendering — fed into `<sd-view>`'s `valueTemplate`, so it wins over `#sdValue`. Used wherever the view shows (`viewed=true` static DETAIL **and** `viewed='inline'` text face). Context = `{ $implicit: display, value, selectedItems, selectedItem }`. It no longer does its own focus-swap / `.sd-view` class — click-to-edit is governed by `viewed='inline'`. (Breaking vs the old behaviour where `sdViewDef` on a plain `viewed=false` field swapped to the input on focus; migrate that to `viewed='inline'`.)
- `<ng-template sdSelectFooterAction>` — sticky footer action below the option list (`SdSelectFooterActionDirective`). Input on the template: `when` (`'always' | 'empty' | 'has-result' | (ctx: SdSelectFooterActionContext) => boolean | Promise<boolean>`, default `'always'`). String values: `always` = always render; `empty` = searchText non-empty AND no item value exactly matches searchText; `has-result` = ≥1 filtered item visible. Function value: called with `{ searchText, filteredItems, selectedItems }` context on every change — supports both sync and async (the result is cached in a signal until the Promise resolves, initial value is `false`). Context: `let-searchText="searchText"` / `let-filteredItems="filteredItems"` / `let-selectedItems="selectedItems"`. Import `SdSelectFooterActionDirective` alongside `SdSelect` in standalone hosts. Use the function form instead of the old `pattern` input (which has been removed) to gate visibility by regexp or any custom logic. **Do not** call parent component methods inside the template _expression_ to gate visibility — use `[when]="myFn"` instead.

> **`#sdSelected` vs `sdViewDef`**: `#sdSelected` styles the value shown while EDITING (the dropdown trigger); `sdViewDef` styles the value shown in read-only/inline DETAIL. They are independent — project both if you want a custom face in both modes.

## Form integration

- **Does NOT implement `ControlValueAccessor`.** Forms use the SDCoreJS pattern: pass the parent form via `[form]="formGroup"` (or `[form]="ngForm"`) plus a `name`. An `effect()` calls `formGroup.addControl(name, formControl)` and tears it down via `onCleanup` when the component is destroyed OR when `form`/`name` change.
- **`formControlName` and `[(ngModel)]` are NOT supported.** Use `[(model)]` for two-way value binding and `[form]+[name]` for FormGroup integration.
- **`[viewed]="true"`** flips into DETAIL read-only mode rendered by `<sd-view>` — selected item's `displayField` is shown, optionally as a hyperlink.
- **Validators**: `[required]` → `Validators.required`. `[validator]` → async custom validator. `[inlineError]="msg"` → synthetic `inlineError` validator. Error tooltip messages: required → "Vui lòng nhập thông tin"; customValidator → message returned by validator; inlineError → echoes `inlineError`.
- **Reactive validator updates (additive)** — `required`, `validator`, and `inlineError` are signal inputs routed through the shared form-control connector, which uses `addValidators` / `removeValidators` (plus their async counterparts). Validators can be toggled at runtime without manual re-wiring, and **any validator you attach yourself to the publicly exposed `formControl` survives** — the component only adds/removes the validators it owns. (Previously an internal `effect()` called `clearValidators()` + `clearAsyncValidators()` + `setValidators()`, which silently wiped consumer-attached validators.)
- **`[disabled]` reactive** — toggling `disabled` calls `formControl.disable() / enable()` via an effect with `emitEvent: false` (no spurious `statusChanges`).
- **`[(model)]` two-way** — host writes propagate via an effect: when `model` changes the component calls `formControl.setValue(val, { emitEvent: false })` to avoid double-triggering `valueChanges`. The reverse direction (selection → `formControl.setValue` → `valueModel.set()` → `(modelChange)`) flows through the normal signal-model mechanism. Picking an option mirrors the value to `formControl` **with events enabled**, so an async `[validator]` completing after the pick reaches the error message (suppressing the event there used to leave a red outline with no text).
- **`[form]` transform** — accepts `NgForm` (unwrapped to its inner `FormGroup`), `FormGroup` (used directly), or an object with shape `{ form: FormGroup }` as a safety fallback.
- **Default `appearance`** — when `[appearance]` is omitted, reads `SD_FORM_CONFIGURATION` injection token; falls back to `'outline'` if the token is absent.
- **Async search**: when `items` is a function, the component calls it on each search keystroke (debounced 500ms) with `{ type: 'SEARCH', searchText }`, and on initial bind / value-change with `{ type: 'VALUE', value }` to resolve already-selected values into items. Results are cached per `cacheChecksum`+`searchText`.
- **Selected-label recovery**: if `VALUE` returns no matching item or fails, the unresolved selection shows "Không tìm thấy" (`core.form.select.not-found`) or, after a failed read, "Chưa tải được tên" (`core.form.select.label-unavailable`) instead of its value, which is often an internal id. The model and `data-value` keep the value. A select without `displayField`, or with the same field for value and label, still shows the value. A later accepted `SEARCH` result containing that value updates `selectedItems`, the trigger, custom selected templates, read-only/inline display and tooltip together, even when `model` has not changed. Existing labels can also refresh from newer search data. Multiple selections keep model order and unresolved values; results outside the selection are not added to the model. This is a display update: it does not emit `modelChange`, `sdChange` or `sdSelection`, or automatically retry a failed `VALUE` request. A `VALUE` error remains available for explicit retry.
- **Async race protection**: label recovery uses the current selection and request context. Responses from a replaced loader, changed checksum/field mapping/search, cleared or changed selection, or a destroyed control cannot restore stale selected labels. A successful `SEARCH` retry follows the same recovery path.
- **Dependent filters**: bind the checksum value, such as `[cacheChecksum]="provinceId()"` or `[cacheChecksum]="cacheChecksum()"` when using signals. Unlike `items`, `cacheChecksum` does not unwrap a signal passed as an object. The loader must propagate errors if the control should expose its read-error state; a caller that converts a rejected request to `[]` makes it indistinguishable from an empty successful response.

### Three ways to integrate

```html
<!-- 1. Template-driven with [(model)] only (no FormGroup needed) -->
<sd-select label="Trạng thái" [items]="statusOptions" valueField="code" displayField="name" [(model)]="model.status"> </sd-select>

<!-- 2. Reactive FormGroup (component self-registers via addControl) -->
<form [formGroup]="form">
  <sd-select
    label="Trạng thái"
    name="status"
    [form]="form"
    [items]="statusOptions"
    valueField="code"
    displayField="name"
    [(model)]="model.status"
    required>
  </sd-select>
</form>

<!-- 3. NgForm (template-driven group) -->
<form #f="ngForm">
  <sd-select
    label="Trạng thái"
    name="status"
    [form]="f"
    [items]="statusOptions"
    valueField="code"
    displayField="name"
    [(model)]="model.status">
  </sd-select>
</form>
```

> **How it works**: the `[form]` signal-input has a `transform` that detects `NgForm` (via `instanceof NgForm` — unwraps `.form`) and `FormGroup` (used directly). In all three patterns the component manages `addControl` / `removeControl` lifecycle internally — never call them yourself.

## Visual cues (helps agent map screenshots → component)

- An input-like field with a chevron-down (`keyboard_arrow_down`) icon on the right. The outline follows the shared control tokens (8px corner, `--sd-control-border` at rest, darker on hover, 1px primary plus a soft ring on focus, `--sd-control-bg-disabled` when disabled) — see `assets/THEME.md` "Control tokens"
- Click opens a dropdown panel below; if `items.length > 10` (or `items` is a function) a search input appears at the top of the panel. The panel opens 6px away from the field, has a 10px corner (`--sd-panel-radius`) on all four sides, a thin border, `--sd-shadow-md`, the `--sd-select-panel-bg` background and 4px of vertical padding; options stay 36px high (virtual scroll included), are inset 4px with a 6px corner and a 2px gap between neighbouring backgrounds, and the selected one is `--sd-primary-dark` on `--sd-primary-light`, weight 500. The "select all" row has the same inset as the options. The search input is drawn as a control too (8px corner, control border, focus border plus ring): it is the shared internal search field at size sm, 32px high with a leading search icon (see `sd-form-directives.md`, "Internal (ɵ)")
- In `[multiple]="true"` mode: each row in the panel has a checkbox; the field shows a comma-joined list of display values, with a hover tooltip listing each as `• <display>`. The tooltip shows only while the panel is closed: opening the panel hides it, since the panel already shows every choice
- Loading spinner appears in the panel while an async `SdSearch` is in flight
- A slim clear-button (`.sd-clear-btn` — round transparent button with a thin `close` icon, grey → red on hover) appears as a suffix when `clearable` (default), a value is set and the field is not `required`/`disabled`; it **replaces the chevron** and clears via `clear()`. Because it replaces the dropdown icon, it is **always shown** when there's a value — NOT hover-gated (unlike `sd-input`/`sd-date`/`sd-datetime`). Styled identically via the shared class in `assets/scss/core/form.scss`. **Not rendered when the host is bare** (`viewed='inline'`, which sets `.sd-bare`) — bare is "value + caret only" for inline chip/token contexts; the clear-× duplicated the chip's own remove-× and was easy to hit while dismissing the panel (would clear the value). The caret is shown instead, and the inline text face carries its own hover clear-× gated by `[clearable]`; a chip host sets `[clearable]="false"` so it owns removal.
- Required marker shows as a red `*` next to the label
- When `[hideInlineError]="true"`: red error-icon suffix with tooltip; otherwise inline `<mat-error>` below the field
- In `[viewed]="true"` mode: rendered by `<sd-view>` — plain text (or hyperlink) of the selected display value(s)
- In `[viewed]="'inline'"` mode: the `<sd-view>` text is a click target (`.sd-inline-view`); the real picker is rendered underneath but invisible (`.sd-inline-editor` — `opacity:0`, `pointer-events:none` incl. descendants) purely to host the panel. Click (or Enter) on the text opens the panel anchored under it; the text stays put and only updates when you pick a value. No visible input box at any point — just text + the dropdown panel. The face has a light background that darkens on hover (editable affordance); a hover clear-× appears at the end when `clearable` (default) + value present + not required/disabled.

## Standalone imports and table-cell usage

Every standalone host that uses `<sd-select>` must import `SdSelect`. Projected option/view templates require their directives in `imports`.

```ts
import { Component } from '@angular/core';
import { SdTable, SdTableCellDefDirective, SdTableOption } from '@sdcorejs/angular/components/table';
import { SdSelect } from '@sdcorejs/angular/forms';
import { SdItemDefDefDirective, SdViewDefDirective } from '@sdcorejs/angular/forms/directives';

@Component({
  standalone: true,
  imports: [SdTable, SdTableCellDefDirective, SdSelect, SdItemDefDefDirective, SdViewDefDirective],
  template: `
    <sd-table [option]="tableOption">
      <ng-template sdTableCellDef="status" let-row>
        <sd-select size="sm" hideInlineError [items]="statusList" valueField="code" displayField="name" [(model)]="row.status">
          <ng-template sdItemDef let-item>
            <span>{{ item.code }} - {{ item.name }}</span>
          </ng-template>
        </sd-select>
      </ng-template>
    </sd-table>
  `,
})
export class StatusTableComponent {
  statusList = [
    { code: 'ACTIVE', name: 'Active' },
    { code: 'INACTIVE', name: 'Inactive' },
  ];

  tableOption!: SdTableOption<unknown>;
}
```

Inside `<sd-table>` custom cells or custom inline filters, always use `size="sm"` and `hideInlineError`.

```html
<ng-template sdTableFilterDef="status" let-filter let-update="update">
  <sd-select
    size="sm"
    hideInlineError
    [items]="statusList"
    valueField="code"
    displayField="name"
    [(model)]="filter.status"
    (sdChange)="update()">
  </sd-select>
</ng-template>
```

## Dense dashboard/filter usage

When this control is rendered in dashboard cards, filter bars, external filter panels, table toolbars, query bars, or other compact non-form surfaces, prefer `hideInlineError` so Material does not reserve the inline error/subscript row under the field. Pair it with `size="sm"` when the component supports `size`. Validation remains visible through the compact error icon/tooltip without increasing the control height, and the message is also exposed to assistive tech through a screen-reader-only element (`span.sd-visually-hidden`) referenced by `aria-describedby`.

```html
<sd-select size="sm" hideInlineError [items]="statusList" valueField="code" displayField="name" [(model)]="filter.status"></sd-select>
```

## Examples

### 1. Static items, single select, required

```html
<sd-select
  [form]="form"
  name="status"
  label="Trạng thái"
  required
  [items]="statusList"
  valueField="code"
  displayField="name"
  [(model)]="model.status">
</sd-select>
```

### 1b. Primitive items (no `valueField` / `displayField`)

Leave **both** field inputs unset and each item is used as its own value and label.

```html
<sd-select label="Cỡ" [items]="['S', 'M', 'L']" [(model)]="model.size"></sd-select>
```

### 2. Multi-select with checkboxes

```html
<sd-select [form]="form" name="tags" label="Tags" multiple [items]="tagList" valueField="id" displayField="label" [(model)]="model.tagIds">
</sd-select>
```

### 3. Async-search (API-loaded) with cache invalidation

```html
<sd-select
  [form]="form" name="customer"
  label="Khách hàng"
  [items]="searchCustomers"        <!-- (req) => Promise<Customer[]> -->
  [cacheChecksum]="model.branchId"  <!-- invalidate when branch changes -->
  valueField="id" displayField="fullName"
  [(model)]="model.customerId"
  (sdSelection)="onCustomerPicked($event)">
</sd-select>
```

### 4. Custom item rendering (`*sdItemDef`)

```html
<sd-select [items]="users" valueField="id" displayField="name" [(model)]="model.userId">
  <ng-template sdItemDef let-item>
    <div class="d-flex align-items-center gap-8">
      <img [src]="item.avatar" class="avatar-24" />
      <div>{{ item.name }} <small class="text-secondary">{{ item.email }}</small></div>
    </div>
  </ng-template>
</sd-select>
```

### 5. DETAIL state with hyperlink

```html
<sd-select
  label="Đơn vị"
  [items]="orgUnits"
  valueField="code"
  displayField="name"
  [model]="model.orgUnitCode"
  [viewed]="true"
  hyperlink="/org-unit/{{ model.orgUnitCode }}">
</sd-select>
```

### 6. Custom selected-value rendering in the trigger (`#sdSelected`)

```html
<!-- single: show an avatar + name as the picked value -->
<sd-select [items]="users" valueField="id" displayField="name" [(model)]="model.userId">
  <ng-template #sdSelected let-item>
    <span class="d-flex align-items-center gap-6"> <img [src]="item?.avatar" class="avatar-20" /> {{ item?.name }} </span>
  </ng-template>
</sd-select>

<!-- icon + text: the template owns its layout, so use flex and reset the option's icon margin -->
<ng-template #channelTpl let-channel>
  <span style="display: flex; align-items: center; gap: 6px">
    <sd-icon size="18px" style="margin: 0" [name]="channel?.icon" />
    <span>{{ channel?.name }}</span>
  </span>
</ng-template>
<sd-select [items]="channels" valueField="code" displayField="name" [(model)]="model.channel">
  <ng-template #sdSelected let-item>
    <ng-container [ngTemplateOutlet]="channelTpl" [ngTemplateOutletContext]="{ $implicit: item }" />
  </ng-template>
  <ng-template sdItemDef let-item>
    <ng-container [ngTemplateOutlet]="channelTpl" [ngTemplateOutletContext]="{ $implicit: item }" />
  </ng-template>
</sd-select>

<!-- multiple: render a count chip instead of the comma list -->
<sd-select [items]="tags" valueField="id" displayField="label" multiple [(model)]="model.tagIds">
  <ng-template #sdSelected let-items="items" let-display="display">
    <span class="chip">{{ items?.length }} đã chọn</span>
  </ng-template>
</sd-select>
```

## Operator chip (`operators`)

For filter forms, the field can carry its own operator as a prefix chip instead of a separate `<sd-operator>` beside it.

```html
<sd-select label="…" [items]="statuses" [(model)]="status" [operators]="['EQUAL', 'GREATER_THAN', 'LESS_THAN']" [(operator)]="operator" />
```

- The chip is a real `<button type="button">` in the `matPrefix` slot. It shows the operator icon and an `expand_more` arrow; the translated label is in its tooltip, its `aria-label` ("Operator: …") and the menu.
- While the chip is shown the floating label always floats and the label is not repeated as the placeholder.
- `NULL` / `NOT_NULL` need no value: picking one in the chip clears the value and disables the entry until another operator is picked; the chip stays usable and keeps the focus.
- Keyboard: Tab reaches the chip before the field. Enter, Space or Alt+↓ opens the menu. Picking a row moves focus to the select trigger (the panel stays closed); Escape closes the menu and returns focus to the chip.
- The menu is the shared `.c-op-menu` panel of `<sd-operator>`: icon, label and operator code, the current row highlighted. Like the `sd-select` panel it opens 6px away from the field box and lines up with the field start.
- Tone: muted without a value, `--sd-primary-light` / `--sd-primary-dark` once the field has a value, solid `--sd-primary` while the menu is open.
- `autoId` gives the chip `data-autoid="<autoId>-operator"`.
- `<sd-table>` column filters pass their operator list here automatically (see `sd-table.md`).

## E2E test attributes

Rendered on the `<mat-select>` element (same anchor as `data-autoid`):

| Attribute            | Value                   | Source                                                                        |
| -------------------- | ----------------------- | ----------------------------------------------------------------------------- |
| `data-autoid`        | `forms-select-<autoId>` | input `autoId`                                                                |
| `data-disabled`      | `"true"` / `"false"`    | `formControl.disabled`                                                        |
| `data-loading`       | `"true"` / `"false"`    | async fetch in progress                                                       |
| `data-empty`         | `"true"` / `"false"`    | `sdIsEmpty(formControl.value)`                                                |
| `data-value`         | string                  | `sdSerializeDataValue(formControl.value)`                                     |
| `data-required`      | `"true"` / `"false"`    | `required` input; always present                                              |
| `data-error-message` | string                  | present only when the component is currently showing an error tooltip message |

> **Note**: `sd-select` does not support maxlength / minlength / pattern. No `data-maxlength`, `data-minlength`, or `data-pattern` attributes are emitted. The `pattern` input on `SdSelectFooterActionDirective` has been removed — use a function `[when]` instead.

Selector example:

```ts
const el = page.locator('[data-autoid="forms-select-status"]');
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

- The in-panel filter input has an `aria-label` (there is no visible `<label>` in the overlay).
- `aria-invalid` / `aria-describedby` on `<mat-select>` are owned by Angular Material; the component
  only guarantees the `<mat-error>` has a stable id (`errorId`) for Material to link to.

## Anti-patterns

The document `keydown` listener used to focus the read-error retry button is registered only while the panel is open, outside Angular's zone. Closing the panel, replacing the inner select (`viewed` or virtual mode), or destroying the component removes it. Closed selects do not register this listener, even in large editable grids. Tab to retry, Escape, and Shift+Tab retain their existing behavior.


- ❌ Using `formControlName` / `[(ngModel)]` — not wired; use `[form]+[name]` and `[(model)]`.
- ❌ Using `<sd-select>` for ≤ 6 short options — use `<sd-radio>` so all options are visible without a click.
- ❌ Subscribing to `sdChange` and expecting it to fire on every click in `[multiple]` mode — it ONLY fires when the panel CLOSES, by design. For per-toggle reactions, derive from `[(model)]`.
- ❌ Re-creating the `items` array reference on every change-detection cycle — it forces re-fetch / re-cache. Memoize or use a `Signal<T[]>`.
- ❌ Forgetting `cacheChecksum` when async results depend on another field — stale cached results will leak across context switches.
- ❌ Using `[disabled]="true"` to express read-only DETAIL state — use `[viewed]="true"` so the value renders as text/hyperlink.
- ❌ Setting only one of `valueField` / `displayField` — the template renders options only when **both** are set (object items) or **both** are unset (primitive items); setting one alone renders an empty panel.

## Related

- `<sd-autocomplete>` — text input with typeahead (free text allowed)
- `<sd-radio>` — pick-one for short, all-visible lists
- `<sd-checkbox>` — multi-select group / boolean
- `<sd-chip>` — multi-tag input
- `<sd-view>` — DETAIL renderer used internally
- `<sd-label>` — label primitive
- `SdItemDefDefDirective` / `SdViewDefDirective` — content-projection slots
- `SdSearch` — async-search function signature
- `SdSelectionData` — output payload shape
- `SD_FORM_CONFIGURATION` token — global default `appearance`
