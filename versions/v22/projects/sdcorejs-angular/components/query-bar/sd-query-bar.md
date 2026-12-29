# `<sd-query-bar>`

**Type**: Component
**Selector**: `sd-query-bar`
**Import path**: `@sdcorejs/angular/components/query-bar`
**Class**: `SdQueryBar`
**Standalone**: yes
**Change detection**: `OnPush`

## One-line purpose

One input for the search text and the conditions (Jira / Linear / Notion / GitLab style): each condition is a chip, and text confirmed with Enter becomes the search term, the last chip. Emits `SdQuery` (filters + global AND/OR logic + optional search) consumable by any list endpoint. `sd-table` has this bar built in as `filter.mode: 'query-bar'`.

## When to use

- Page-level filter strip above a list view that is not an `sd-table`, such as cards or a board. An `sd-table` needs no separate bar: set its `filter.mode` to `'query-bar'`.
- "Quick query" panel where users add filter chips dynamically.
- As an alternative to `sd-table`'s inline column filters when ≥3 filters are typical.

## When NOT to use

- ❌ Per-row filter (use the inline column filter on `sd-table`).
- ❌ Form-style multi-field input (use `<sd-input>` + `<sd-select>` directly).
- ❌ Single-filter UI (overkill — use one form control).

## Modes

Both modes show the same input (see [The input](#the-input)). They differ in how a chip is edited. Pick via `[mode]`:

- **`'popover'`** (default) — compact chips. Picking a condition adds its chip and opens the chip popover (`<sd-query-chip-popover>`, a dialog panel) for operator + value; a click on a chip opens it again. Staged edits commit when the popover closes (no per-chip "Apply" button).
- **`'inline'`** — GitLab-style token builder. Each filter's operator + value controls render directly on the bar. Edits write `filters` live.

`canSearch()` gates the Search action: it is `false` only while a `required` field is empty. Search stays usable on an emptied bar, so removing the last chip can be applied.

In inline mode, hovering over an active text chip keeps its border the same colour as its background. The accent border appears when the input receives focus.

### When edits apply (`option.applyOn`)

| `applyOn` | Fires `(apply)` | Search button |
|---|---|---|
| `'search'` (default) | The Search button, Enter in the input, a saved filter, and Clear when there was something to clear. Chip edits stay a draft. | shown |
| `'commit'` | Also: a popover that closes with a changed operator or value, an inline chip commit that changes it, a completed inline build chip with a value, removing a chip that had a value, removing the search term. A popover that closes unchanged, or removing an empty chip, does not apply. | none |

- With `'commit'`, an added (unpinned) chip whose popover closes empty is dropped; it applies only when the chip had a value before.
- Text still being typed is never part of the query. Enter turns it into the term and applies. Search does the same, and it also confirms a chip that is still being edited. Any other change applies without that text.
- Clear applies once after `clearAll()`, with both values of `applyOn`; with `'search'` it waits for Search while a `required` field is empty. With `onClearAll` the bar applies nothing and the host reloads itself. `clearAll()` called from code never applies.
- Enter applies also when nothing changed, unless a `required` field is empty (like the disabled Search button).

**Changes not applied yet.** With `'search'`, the Search button turns solid (“Có thay đổi chưa áp dụng” for screen readers) while the chips with a value, the AND/OR logic or the search term differ from what was applied last, and goes back when the change is undone. Empty chips, the order of the chips and the order of `IN` values do not count. A value the host writes (`filters`, `logic`, `search`, or the same members of `option`) counts as applied, field by field; `pending()` holds the same state.

**Red dot.** The Search button, or the menu button with `'commit'`, shows a red dot while a search term or a chip that Clear would empty has a value (“Đang có bộ lọc” for screen readers).

## Models

Reuses `Filter` and `Operator` from `@sdcorejs/utils/models`. No new operator vocabulary.

```ts
// Field config — discriminated union by `type` (mirrors sd-table column.type)
type SdQueryFieldType =
  | 'string' | 'number' | 'boolean'
  | 'date' | 'datetime'
  | 'values' | 'lazy-values';

type SdQueryField<T = any> =
  | SdQueryFieldString<T>
  | SdQueryFieldNumber<T>
  | SdQueryFieldBoolean<T>
  | SdQueryFieldDate<T>
  | SdQueryFieldValues<T, K>
  | SdQueryFieldLazyValues<T, K>;

// Composite output
interface SdQuery<T = any> {
  filters: Filter<T>[];
  logic?: 'AND' | 'OR';
  search?: string;
}

// Persisted snapshot — managed by `[savedFiltersKey]`
interface SdSavedFilter<T = any> {
  id: string;
  name: string;
  query: SdQuery<T>;
}

// In-progress chip (inline mode only) — exposed via `building()`
interface BuildingChip {
  field: SdQueryField;
  operator?: Operator;
  step: 'operator' | 'value';
  value?: unknown;
}
```

Per-type options match `sd-table` column options:

| type | extra options |
|---|---|
| `string` | (none) |
| `number` | `min`, `max`, `step` |
| `boolean` | `trueLabel`, `falseLabel` |
| `date` / `datetime` | `min`, `max` (range bounds) |
| `values` | `option.items` (array \| signal \| `() => Promise<K[]>`), `valueField`, `displayField` |
| `lazy-values` | `option.search: SdSearch<K>` (unified `{type:'SEARCH'\|'VALUE', searchText?, value?}`), `valueField`, `displayField`, optional `views(values)` |

Knobs shared by every type:

| Field option | Effect |
|---|---|
| `pinned` | The chip is always on the bar: no remove button, `removeFilter` and Backspace leave it, left out of the list of conditions, never dropped when it closes empty. An empty pinned chip reads `core.component.query-bar.all`. When `filters` has no chip for the field, the bar adds an empty one (default operator), first and in `fields` order, without emitting `(apply)`. `clearAll()` keeps pinned chips and empties them. |
| `required` | Implies `pinned` (everything above applies). An empty chip gets the error look, `aria-invalid="true"` and `aria-describedby` = `option.invalidHintId`; it reads `core.component.query-bar.placeholder.select-value`. `canSearch()` is false while `invalidFields()` is not empty. The bar renders no message itself — the host does. Once it has a value, the value cannot be emptied, and `clearAll()` keeps it — see [Required fields](#required-fields). Chips carry `aria-required="true"`. |
| `group` | Heading in the list of conditions. Groups keep the order in which they first appear; a single group shows no heading. |
| `disabled` | The field cannot be picked from the list, and its chip is read-only: no popover, no remove button, `aria-disabled="true"`. In inline mode it renders as that read-only chip too, instead of an editable inline chip. |

**Chip text.** `date` / `datetime` values show as `dd/MM/yyyy` / `dd/MM/yyyy HH:mm` through `SdDateTimeService`, never the model string. A `BETWEEN` range inside one year shortens to `01/10 – 31/10/2026`; a range with one end shows `core.component.query-bar.range.from` / `.range.to` (`Từ 01/10/2026`). A `BETWEEN` with both ends empty counts as empty (`isFilterActive()` is false).

**Labels of restored values.** A `lazy-values` chip whose value is not among loaded options asks `option.views(values)` when the field has it, else `option.search({ type: 'VALUE', value })` — once per value, same shape as `sd-select`. A `values` field whose `items` is a function loads it once. Until the answer arrives, or when it fails, the chip shows the raw value.

The `operators` field knob is a tri-state:

| `operators` value | Effect |
|---|---|
| omitted / `false` | **Simple mode** — no operator dropdown, fixed default per type |
| `true` | Full operator set for the type (see `SD_QUERY_OPERATORS_BY_TYPE`) |
| `Operator[]` | Exact subset (caller's order preserved) |

Per-type defaults: `string→CONTAIN`, `number→EQUAL`, `boolean→EQUAL`, `date/datetime→BETWEEN`, `values/lazy-values→IN`. Override via `field.defaultOperator`.

Multi-select is **derived from the operator** (`IN` / `NOT_IN`), not a field flag.

Constants & helpers exported alongside the models:

- `SD_QUERY_OPERATORS_BY_TYPE` — full operator set per type
- `SD_QUERY_DEFAULT_OPERATOR_BY_TYPE` — initial operator per type
- `SD_QUERY_TYPE_ICON` — Material icon fallback per type
- `SD_QUERY_NO_DATA_OPERATORS` (`NULL`, `NOT_NULL`) — operators that hide the value control
- `SD_QUERY_MULTI_OPERATORS` (`IN`, `NOT_IN`) — operators that switch the value to an array
- `sdQueryFieldIcon(field)` — `field.icon ?? SD_QUERY_TYPE_ICON[type] ?? 'tune'`
- `sdQueryAllowedOperators(field)` — resolves the tri-state to an `Operator[]`; a `required` field never offers `NULL` / `NOT_NULL`
- `sdQueryDefaultOperator(field)` — picks the initial operator
- `sdQueryShowOperatorSelector(field)` — true when the field exposes >1 operator

Operator labels + icons live in the `@sdcorejs/utils` `OPERATORS` table (`BETWEEN` included). They are NOT redefined in this component.

## Inputs

New usage should bind only `[option]`, like `sd-table`. Put `autoId`, `fields`, initial `filters` / `logic` / `search`, display flags, and callbacks (`onQueryChange`, `onApply`) inside `SdQueryBarOption`. The split inputs and model outputs below remain as a migration bridge.

```html
<sd-query-bar [option]="queryBarOption"></sd-query-bar>
```

| Name | Type | Default | Notes |
|---|---|---|---|
| `option` | `SdQueryBarOption` | `undefined` | Main option object for new usage. |
| `autoId` | `string` | `undefined` | Prefix for `data-autoid` on inner controls. |
| `fields` | `SdQueryField[]` | `[]` | Available fields. null/undefined coerced to `[]`. |
| `filters` | `Filter[]` (model) | `[]` | Two-way: `[(filters)]`. |
| `logic` | `'AND' \| 'OR'` (model) | `'AND'` | Two-way: `[(logic)]`. |
| `search` | `string` (model) | `''` | The search term, shown as the last chip. Two-way: `[(search)]`. It changes when the term is entered, edited or removed, not while the user types. Used only with `showSearch`. |
| `mode` | `'popover' \| 'inline'` | `'popover'` | Editing UX (see Modes). |
| `density` | `'compact' \| 'comfortable'` | `'compact'` | Height of the input with one row of chips: 32px / 40px. |
| `showSearch` | `boolean` | `false` | Text entered in the input can become the search term. Without it the input only finds conditions. |
| `showSavedFilters` | `boolean` | `false` | Render the menu with Clear and the saved filters. There is no menu without `savedFiltersKey`. |
| `savedFiltersKey` | `string \| undefined` | `undefined` | Namespace for `localStorage` persistence (`sd-query-bar:savedFilters:<key>`). |
| `showLogicToggle` | `boolean` | `false` | Render AND/OR segmented toggle (only when ≥2 filters). |
| `showClearAll` | `boolean` | `true` | Offer Clear (“Bỏ lọc”): the ✕, or the first item of the menu when there are saved filters. ✕ shows, and the item is enabled, only while there is something to clear: a search term, or a chip with a value. `required` chips keep their value, so they do not count. |
| `showOperatorOnChip` | `boolean \| 'auto'` | `false` | Render the operator icon on the chip face (else hidden — operator only visible in popover). `'auto'`: only on chips whose field offers more than one operator, or whose operator is not `SD_QUERY_DEFAULT_OPERATOR_BY_TYPE[type]`. |

All `boolean` inputs go through `booleanAttribute` (bare attribute = true). All other inputs accept `null | undefined` and transform to the canonical shape.

Options without a split input (set them in `[option]`):

| Option | Type | Default | Notes |
|---|---|---|---|
| `applyOn` | `'search' \| 'commit'` | `'search'` | See [When edits apply](#when-edits-apply-optionapplyon). |
| `appearance` | `'default' \| 'flush'` | `'default'` | `'flush'` drops the bar's border, radius, shadow and background (padding `8px 12px`) to sit inside a host card. |
| `onClearAll` | `() => void` | `undefined` | Replaces the built-in `clearAll()` on the clear button. The host should keep required values like `clearAll()` does (`sd-table` does) and reload itself: the bar emits no `(apply)` after it. The chips the host writes next, also later, for example after a confirm dialog, count as applied. A host that writes no new `filters` array leaves Search as it is. |
| `clearDisabled` | `boolean` | `undefined` | `true`: there is nothing to clear, so ✕ hides or the menu item is disabled. For a host that knows nothing differs from its defaults. `false` or left out does not offer Clear on a bar that has nothing to clear. |
| `searchPlaceholder` | `string` | i18n | Placeholder and `aria-label` of the input. Default: `core.component.query-bar.placeholder.search-or-add` (“Tìm hoặc thêm bộ lọc…”), or `.placeholder.add` (“Thêm bộ lọc…”) without `showSearch`. |
| `invalidHintId` | `string` | `undefined` | Id set as `aria-describedby` on empty required chips. |

Content projection: `<ng-content select="[sdQueryBarEnd]">` renders after the buttons, inside the bar.

## Outputs

| Name | Payload | When |
|---|---|---|
| `filtersChange` | `Filter[]` | Auto-paired with `filters` model. |
| `logicChange` | `'AND' \| 'OR'` | Auto-paired with `logic` model. |
| `searchChange` | `string` | Auto-paired with `search` model. |
| `queryChange` | `SdQuery` | Emitted by `triggerApply()` only (mutations no longer auto-emit). |
| `apply` | `SdQuery` | The query was applied — see [When edits apply](#when-edits-apply-optionapplyon). |

> **Trigger model:** mutations (`addFilter`, `updateFilter`, …) ONLY mutate `filters` / `logic` / `search` models. The composite `(queryChange)` + `(apply)` outputs fire together, exactly once each time the query is applied.

## Visual cues
- One input: the icon `filter_alt`, the chips of the conditions, the chip of the search term (icon `search`), then the text being typed. The box grows with its rows of chips; the buttons stay on the first row.
- Popover mode renders compact chips; chip click opens the chip popover for operator/value. All three panels (list of conditions, chip popover, saved filters) share the frame of the `sd-button` Action Popover.
- Inline mode renders GitLab-style tokens where operator/value controls sit directly in the chip row.
- Active chips show field label, value summary, optional operator glyph (read-only, with its name as tooltip), and a remove `×` button named after the field (`core.component.query-bar.remove-filter`, "Xoá bộ lọc Trạng thái").
- For multiple selections, both modes show the first label and a `+N` count on one line. Long labels shorten with an ellipsis to keep the count and remove button visible. With one value selected, the count disappears.
- The placeholder shows only while the input has no chip.
- Search, Clear and the menu are one block of round 32px buttons (`sd-button`, light primary), the same as at the end of the Search bar of `sd-table`:

  | | `applyOn: 'search'` | `applyOn: 'commit'` |
  |---|---|---|
  | no saved filters | Search (`search`). While there is something to clear, ✕ (`close`) joins it on the left. | No button: ✕ is inside the input, at its end. |
  | saved filters | Search. Hovering it opens the menu; on a device without hover an arrow next to it does. | The menu button (`bookmark_border`), opened by hovering or clicking it. |

  ✕ keeps its place while it is hidden, so the chips do not move when it shows. After a click it hides itself and focus goes to Search, else to the input.
- AND/OR toggle appears only when enabled and there are at least two filters.

## Public API

| Method | Purpose |
|---|---|
| `addFilter(field)` | Popover mode: create a chip with default operator + open its popover. |
| `onPick(field)` | What the list of conditions calls: `addFilter` in popover mode, `beginBuild` in inline mode. |
| `beginBuild(field)` | Inline mode: start the build flow (field → operator → value). |
| `pickBuildOperator(op)` | Inline mode: advance the build chip from operator step → value step. |
| `commitBuildValue(value)` | Inline mode: finalize the build chip into a completed filter. |
| `cancelBuild()` | Inline mode: abandon the in-progress chip. |
| `changeFilterField(index, field)` | Swap the field of an existing chip (resets operator + value to new defaults). |
| `updateFilter(index, patch)` | Replace chip at index. |
| `removeFilter(index)` | Drop chip at index. No-op for a pinned or required chip. With `applyOn: 'commit'`, applies when the chip had a value. |
| `clearAll()` | Required chips stay as they are (operator and value), pinned chips stay with no value, the rest go. Never emits `(apply)`; the clear button applies after it. |
| `openField(key, returnFocusTo?)` | Open the editor of a field from outside the bar (e.g. a table header icon). Popover mode opens the chip's popover, adding the chip first; called again while that popover is open, it closes it. Inline mode focuses the chip or starts building one. `returnFocusTo` gets focus when the popover closes. |
| `invalidFields()` | Signal — required fields without a value. |
| `pending()` | Signal — the bar holds changes that were not applied yet (Search turns solid). |
| `focusInput()` | Focus the input. The list stays closed. |
| `openList()` | Open the list of conditions under the input. Does nothing when there is nothing to list. |
| `applySearch()` | What Search and Enter do: confirm the chip being edited, turn the text being typed into the term, then apply unless a `required` field is empty. |
| `onInlineCommit(index, data)` / `onInlineRange(index, range)` | Template handlers of completed inline chips: `updateFilterData` / `setFilterRange` plus the `applyOn: 'commit'` check. |
| `setLogic(value)` | Toggle AND ↔ OR. |
| `setSearch(value)` | Set the search term without applying it. |
| `removeTerm()` | Remove the search term. With `applyOn: 'commit'`, applies. |
| `triggerApply()` | Emit `(queryChange)` + `(apply)` with the current composite query. |
| `onApplyFilter(saved)` | Install a `SdSavedFilter` (filters + logic + search) + trigger apply. Entries of fields the bar no longer has, or of disabled fields, are dropped; a required or pinned field keeps its current chip unless the saved filter has a value for it. Text being typed and a half built chip are dropped. |
| `canSaveFilter()` | Signal — "Save current filter" is enabled: there is a search term or a chip with a value (required chips not counted). |
| `isLocked(field)` | Helper — the field is `pinned` or `required`, so its chip is always on the bar. |
| `isFilterActive(filter)` | Helper — true if filter has non-empty data or NULL/NOT_NULL operator. |
| `chipValueText(filter)` | Helper — value string shown on chip (handles BETWEEN range + multi-value `+N` summary). |
| `allowedOperatorsFor(field)` | Helper — operators offered for `field`. The array is referentially stable per field object, so it is safe in a template binding. |
| `rowId(filter)` | Template helper — stable synthetic id of a filter row, used as the `@for ... track` key. Not part of the emitted payload. |

### Chip identity

Chips track by `rowId(filter)`, **not** by index. Each `Filter` object gets a synthetic id on first render, held in an internal `WeakMap` so the emitted `SdQuery.filters` payload stays a clean `Filter[]` (no injected id property). Editing a chip (`updateFilter` / popover commit) carries the id onto the replacement object, so the chip is patched in place; removing a chip destroys exactly that chip instead of shifting every later chip up one slot. This is what keeps per-chip local state (`inline-value-chip` draft, `inline-chip` boolean edit toggle) attached to the filter it belongs to.

`removeFilter(index)` also keeps `editingIndex` aligned: removing the chip being edited closes its popover and clears the index; removing a chip **before** it shifts the index down by one so a later popover commit still lands on the same filter.

#### Two constraints on the `filters` array

Both are consumer contracts, and both follow from the id being keyed on object identity:

1. **The same `Filter` object must not appear twice.** Two positions produce the same track key and Angular raises `NG0955`. Disambiguating with an `$index` suffix was tried and is not viable: Angular evaluates the `track` expression against the *previous* collection too while diffing, so a just-removed filter resolves differently, its key changes, and every chip is destroyed and rebuilt. Letting `NG0955` surface is the correct behaviour — its message already names the problem.
2. **The objects must be stable across change detection.** Building the array inline (`[option]="{ filters: buildFilters() }"`, or a getter that maps fresh objects) hands every chip a new identity on every pass, so every chip is destroyed and rebuilt — worse than the `track $index` this replaced. Hold `filters` in a field or a signal.

## Sub-components

`<sd-query-bar>` is an orchestrator. State surface: `filters` / `logic` / `search` models, `editingIndex` (which popover-chip is open), `building` (inline in-progress chip), `text` (what is being typed). The input itself is in the template of the bar, the rest lives in children:

| Child selector | File (under `src/`) | Responsibility |
|---|---|---|
| `ɵSdQueryPanelDirective` / `ɵSdQueryPanelTriggerDirective` / `ɵSdQueryPanelGroup` | `components/panel/query-panel.ts` | Internal CDK Overlay frame of the three panels — see [Panels](#panels). |
| `ɵSdQueryPanelButtonDirective` | `components/panel/query-panel-button.directive.ts` | Internal: gives an `sd-button` a panel as its menu. |
| `<sd-filter-actions>` | `components/filter-actions/filter-actions.component.*` | Internal (`ɵSdFilterActions`): the block of Search, Clear and the menu button, shared with the Search bar of `sd-table`. Every rule about icons, the red dot, the solid look and the menu lives here. Joined corners: `assets/scss/core/_joined-buttons.scss`. |
| `<sd-saved-filters-panel>` | `components/saved-filters-menu/saved-filters-panel.component.*` | Internal (`ɵSdSavedFiltersPanel`): the menu and its `localStorage` persistence (`saved-filters-storage.ts`: reader, `Date` reviver, limit of 10). |
| `<sd-query-field-picker>` | `components/field-picker/field-picker.component.*` | The list under the input: the row “Tìm “…””, then the conditions. Driven by the input (`setQuery`, `move`, `pickActive`). |
| `<sd-query-term-chip>` | `components/term-chip/term-chip.component.*` | Chip of the search term: a button that edits it and a × that removes it. |
| `<sd-query-popover-chip>` | `popover-chip.component.*` | Popover-mode chip face — `div[role=button]` trigger + nested `<sd-operator>` (button-in-button is invalid HTML); the × remove is a `<button>` beside the trigger in `.c-chip-shell`, drawn over the end of the pill. Triggers the `[panel]` of `<sd-query-chip-popover>`. |
| `<sd-query-chip-popover>` | `chip-popover.component.*` | Popover-mode editor (a dialog panel). Owns operator + value staging signals, async option loading, range mutators, multi toggle. Emits `(commit)` whenever the panel closes → parent splices. `seed(filter, field, index)` reseeds before each open, before the panel renders. |
| `<sd-query-inline-value-chip>` | `inline-value-chip.component.*` | Seamless string / number chip — the pill IS the input. Numbers are shown the way `I18nService.locale()` writes them (vi `25.000.000,5`, en `25,000,000.5`), with all their decimals. Typed text is read that way first, then the other way, by the same rule as `sd-input-number`: `12.5` is 12.5 in Vietnamese too, `1.234` is 1234 there, BETWEEN dual input, Enter commits / Esc reverts. Used by both completed and build chips. |
| `<sd-query-inline-chip>` | `inline-chip.component.*` | Inline-mode completed chip for non-string/number types (boolean / date / datetime / values / lazy-values + BETWEEN). Owns its own click-to-edit / focusout-to-exit lifecycle and `#chipPicker` viewChild. |
| `<sd-query-build-chip>` | `build-chip.component.*` | In-progress chip rendered while `building()` is non-null. Renders both seamless (string/number) and `.c-token-building` (operator step menu / value step picker) branches. Exposes `openOperator()` / `openPicker()` for the parent's auto-open `afterNextRender` flow. |

`<sd-operator>` (`components/operator`) is shared with `sd-table` column-filter — operator picker (icon + label + SVG via `OPERATORS` table).

### Where to look when…

| Symptom | File |
|---|---|
| Chip face wrong (popover mode) | `popover-chip.component.*` |
| Popover editor branch wrong | `chip-popover.component.html` |
| Inline chip in edit mode broken | `inline-chip.component.*` (focusout, picker open) |
| Build flow broken | `build-chip.component.*` + parent `beginBuild` / `pickBuildOperator` |
| Seamless string/number input | `inline-value-chip.component.*` |
| The input: keys, the term, when the list opens | `query-bar.component.ts` (`onInputKeydown`, `openList`) |
| List of conditions | `field-picker.component.*` |
| Search / Clear / the menu button | `filter-actions.component.*` |
| Saved filters in the menu | `saved-filters-panel.component.*` |
| A panel opens in the wrong place, closes too early or loses focus | `components/panel/query-panel.ts` |

## Inline chip rendering rules

- **Multi sd-select (`IN` / `NOT_IN`):** the chip projects a `<ng-template #sdValue>` so the viewed display renders `"<first label> +<N-1>"` instead of the comma-joined default. Same pattern in build chip + completed chip + chip popover.
- **`BETWEEN` (date / datetime):** uses one `<sd-date-range [viewed]="'inline'">` for both the build chip and the completed-chip edit. The `datetime` type downgrades to date precision (no time picker on the range panel) — committed `{from, to}` carries date values only.
- **`values` / `lazy-values` — `sd-select [viewed]="'inline'"` (self-managed):** the completed chip delegates the entire edit lifecycle to `sd-select`'s inline mode — the `<sd-view>` text is the visible face, the real picker is mounted invisibly underneath to host the panel, click the text opens the panel (min 200px), and the text only changes when a value is committed. The chip no longer wires `enterEdit` / `onFocusOut` / `#editing` for this branch. (See `sd-select`'s tri-state `viewed`.)
- **All non-string/number branches delegate to `[viewed]="'inline'"`:** `values` / `lazy-values` (sd-select), `date` (sd-date), `datetime` (sd-datetime), and BETWEEN (sd-date-range) all render with `[viewed]="'inline'" [clearable]="false"` — the control owns click-to-edit + the panel; the chip no longer wires `enterEdit` / `onFocusOut` / `#editing`. Only the **boolean** branch keeps the chip-managed `#editing` toggle (boolean has no `viewed`-aware control). The **build chip** uses the same `[viewed]="'inline'"` pickers and auto-opens the panel via the parent's `openPicker()` when the value step renders. (The old `[bare]` input on those controls has been removed.)
- **No inline clear-× in chip pickers:** the chip pickers never render their own `.sd-clear-btn` — `sd-select` inline-active is bare (gated on `bare() || inlineEditing()`); `sd-date` / `sd-datetime` / `sd-date-range` are gated on `!bare()`. The chip already owns removal via `.c-token-remove`; a second × next to the trigger was easy to hit while dismissing the panel and would clear the value (commit empty `data`), making the chip look like it "lost its display on close without change".
- **Operator on chip:** only rendered when `[showOperatorOnChip]=true`; else a `:` separator sits between label and value. Finished chips (inline, inline-value, popover chips and the value step of the build chip) render `<sd-operator size="xs" readonly>`: a 14px glyph in the chip colour, named after the operator (`role="img"`, `aria-label`, tooltip), not a disabled button. The operator step of the build chip is the interactive `size="xs"` glyph with a 24px hit area; the popover header uses the `size="sm"` chip. Icons and labels come from `OPERATORS`; the chips no longer restyle `.c-op-*` with `::ng-deep`.
- **Inline build flow — date / datetime skip operator step:** when `beginBuild(field)` runs for a `date` / `datetime` field whose default operator (BETWEEN) is in `allowedOperators`, the operator step is skipped and the build chip lands on the value step with BETWEEN pre-selected. Reasoning: BETWEEN is overwhelmingly the common case for date filters; skipping one click matters. Other types keep the operator step when `allowed.length > 1`.
- **Chip popover value controls** carry `hideInlineError` so the value editor stays compact (no reserved error-subscript row under each input).

## Panels

The list of conditions (listbox), the chip popover (dialog) and saved filters (menu) open in a CDK Overlay with the frame of the `sd-button` Action Popover (`assets/scss/core/_popover-panel.scss`: theme border, 10px radius, medium shadow, 40px rows with 14px text, 12px headings). No Material menu is involved.

- **Position.** Panels follow their trigger when scrolling and sit 6px below it, flipping above when space is limited. The list of conditions and the chip popover align to the start edge, saved filters to the end. The list and saved filters are 280px wide, the chip popover 280–320px. Panels are at most 360px high (less on a short screen). The chip popover scrolls its body and keeps its header visible.
- **Open.** The list opens from the input ([The input](#the-input)) and focus stays there. The chip popover opens with a click, Enter or Space on its chip; from the keyboard focus lands on the first value control. Saved filters open like every `sd-button` menu (`components/button/sd-button.md`): hover, click or ↓.
- **Close:** Escape, a click outside, Tab out of the panel (a list on any Tab, a form past its first / last control), picking an item, `closeMenu()`. Focus returns to the trigger, or to `returnFocusTo` of `openField()`; a click outside on another focusable element keeps focus there. The chip popover commits its value on every one of these. Escape is left to a control whose own popup (sd-select panel, date picker, sd-operator menu) is open above the panel; a click or focus inside such a popup does not close the panel.
- **One at a time:** opening a panel closes the other panel of the same bar. Hovering a button does not open its menu while a chip is being edited, since that would close and confirm the editor; a click does.

## Saved filters (`[savedFiltersKey]` + `[showSavedFilters]`)

When both are set, the Search button carries a menu; with `applyOn: 'commit'` the menu has its own button (`bookmark_border`). From top to bottom it holds:

- **“Bỏ lọc”** (`cleaning_services`, in `--sd-error`), unless `showClearAll` is `false`. It is disabled while there is nothing to clear.
- **“Lưu bộ lọc hiện tại”** (`bookmark_add`), disabled while there is no search term and no chip with a value (`canSaveFilter()`; required chips do not count), and once the list is full.
- A divider and the heading (`saved-filters.heading`) with the count, such as `3/10`.
- One row per `SdSavedFilter` stored in `localStorage` under `sd-query-bar:savedFilters:<key>`: an **apply** button (`filter_alt` + name) and, beside it, a **delete** button (`delete` in `--sd-error`, `aria-label` = `saved-filters.delete` with `{name}`).

Behaviour:

- **At most 10 filters.** With 10 in the list, “Lưu bộ lọc hiện tại” is disabled and reads “Đã đủ 10”. A longer list saved by an earlier version is still shown, applied and deleted; nothing is added until it is below 10.
- The delete button is hidden until its row is hovered or has focus, always shown (40px) on a coarse pointer.
- **Keyboard:** ↑ ↓ Home End move over “Bỏ lọc”, “Lưu bộ lọc hiện tại” and the apply buttons; → or Tab reach the delete button of the row, ← or Shift+Tab come back; Delete on an apply button deletes. After a delete, focus moves to the next row, else to “Lưu bộ lọc hiện tại”.
- **Apply** closes the panel and calls `onApplyFilter(saved)`.
- **Delete** asks nothing: the list is written at once and an `info` toast (`saved-filters.deleted`, the name, action `saved-filters.undo`) offers Undo, which puts the filter back at its old index (clamped to the current length).
- **Save** asks for a name with `SdConfirmService.withInput`, not `window.prompt`, and adds the filter at the end of the list. Nothing is saved when the dialog is cancelled or the name is blank. The bar does not change after a save.
- **States:** empty (`saved-filters.empty`); unreadable storage — broken JSON or not an array — shows `saved-filters.read-error` with an `error` icon, and saving replaces the broken list; entries without `id`, `name` or `query` are dropped one by one. A failing write (quota, blocked storage) on save, delete or Undo puts the previous list back and shows an `error` toast (`saved-filters.write-error`), never the exception text.
- Dates come back as `Date`: strings in `Date#toJSON` form are revived when the list is read.
- Bars or browser tabs with the same key use one list. Save, delete and Undo work on the list stored at that moment; a bar shows what another one saved when it is created again or its key changes.

Without a key there is no menu.

## Required fields

A `required` field is always on the bar (it implies `pinned`), and once its chip has a value, the value cannot be emptied:

- Its operators never include `NULL` / `NOT_NULL`.
- A single-value select is `required` and not clearable; picking the selected item again does not clear it.
- A multi-value select keeps its previous values when a change would empty it, and shows `required-min-one` (`aria-live="polite"`) under the control in the popover, beside the chip in inline mode. It is referenced by the `aria-describedby` of the popover body or of the inline chip — `sd-select` takes no `aria-describedby` of its own.
- Text, number, date, datetime and `BETWEEN` values that are cleared get their previous value back when the popover closes or the inline chip loses focus (`BETWEEN` needs one end).
- With `applyOn: 'commit'`, a required chip is never dropped.
- `clearAll()` keeps the chip as it is; `onApplyFilter()` keeps it unless the saved filter has a value for it.
- The only empty state is the first one, when there is no default: the chip is invalid and Search / Enter are blocked.

The bar enforces this in its mutators too (`onInlineCommit`, `onInlineRange`, `commitBuildValue`), so a host calling them directly cannot empty a required chip.

## The input

The input is a combobox over the list of conditions. Focus stays in it while the list is open; the arrow keys move `aria-activedescendant`.

**The list**

- **Opens** on a click in the input or on an empty part of the box, on typing, and on ↓ or Alt+↓ — not when the input only receives focus from Tab.
- **Rows.** With `showSearch` and some text, the first row is “Tìm “…”” (`search-for`, icon `search`, key hint Enter). Below it are the conditions that can still be added: fields without a chip, and neither pinned nor required. `disabled` fields are listed but cannot be picked.
- **Typing** filters the conditions by label, ignoring case and Vietnamese accents (`don` finds “Mã đơn” and “Đơn vị”), and points at the first row that can be picked, so Enter searches for the text. Without `showSearch` that is the first matching condition.
- With no text the list points at nothing until ↓ or ↑ is pressed. It does not open when there is neither text nor a condition left to add.

**The search term** (`showSearch`)

- Enter or Search turns the text into the term: one chip with the icon `search`, always after the chips of the conditions. New text replaces the old term.
- A click on the chip puts its text back into the input to edit it. Escape, or leaving the bar, gives the chip back unchanged. Emptying the text and pressing Enter removes the term.
- × on the chip removes the term. With `applyOn: 'search'` the removal waits for Search.

**Keys**

| Key | Effect |
|---|---|
| Enter | Picks the row the list points at. With no text and no row it applies, like Search. Without `showSearch`, text that matches no condition does nothing. |
| ↓ ↑ | Move over the rows that can be picked, wrapping. ↓ opens the list first. |
| Escape | Closes the list; pressed again, drops the text. |
| Backspace, with no text | Selects the last chip (read out through `chip-selected`); pressed again, removes it. The term goes first. Pinned, required and disabled chips stay. Holding the key down does not reach the chips. |
| Tab | Closes the list and moves on. The text stays. |

Keys pressed while an input method is composing (Vietnamese, Japanese, Chinese…) belong to the input method.

- When a chip is finished in inline mode (value committed, build cancelled), focus returns to the input and the list stays closed. The same happens after a chip is removed.
- The input has `enterkeyhint="search"` with `showSearch`, else `"enter"`, and `autocomplete="off"`.
- A bar without `fields` and without `showSearch` has a disabled input with the tooltip `no-fields`.

## E2E (`data-autoid`)

With an `autoId` (`<A>`):

| Element | `data-autoid` |
| --- | --- |
| The input | `<A>-search` |
| Chip of the search term / its × | `<A>-term` / `<A>-term-clear` |
| Search | `<A>-submit`; with saved filters its arrow on a device without hover is `components-button-<A>-submit-menu` |
| Clear (✕ or the menu item) | `<A>-clear` |
| Panels | `<A>-panel-field-picker`, `<A>-panel-chip`, `<A>-panel-saved-filters` |
| Menu button (`applyOn: 'commit'`) | `<A>-saved-filters`; `<A>-options` in the query bar of `sd-table` |
| Apply / delete of saved filter `<i>` | `<A>-saved-filter-<i>` / `<A>-saved-filter-<i>-delete` |
| "Lưu bộ lọc hiện tại" | `<A>-saved-filters-save` |
| Chip controls | `<A>-chip<i>-<role>` (popover), `<A>-inline<i>-value` (inline) |

## Examples

### 1. Popover query bar with explicit apply

```html
<sd-query-bar
  [fields]="fields"
  [showSearch]="true"
  (apply)="reload($event)">
</sd-query-bar>
```

```ts
fields: SdQueryField<Order>[] = [
  { key: 'code', label: 'Mã đơn', type: 'string' },
  { key: 'status', label: 'Trạng thái', type: 'values',
    option: { items: STATUSES, valueField: 'value', displayField: 'label' } },
  { key: 'createdAt', label: 'Ngày tạo', type: 'date' },
];

reload(query: SdQuery<Order>): void {
  this.query.set(query);
  this.table.reload();
}
```

### 2. Inline mode with saved filters

```html
<sd-query-bar
  mode="inline"
  [fields]="fields"
  [showSearch]="true"
  [showSavedFilters]="true"
  savedFiltersKey="orders.list"
  [showLogicToggle]="true"
  (apply)="onApplyQuery($event)">
</sd-query-bar>
```

### 3. Apply every edit at once

```html
<sd-query-bar [option]="queryBarOption"></sd-query-bar>
```

```ts
queryBarOption: SdQueryBarOption<Order> = {
  autoId: 'orders',
  fields: this.fields,
  showSearch: true,
  applyOn: 'commit',
  onApply: query => this.reload(query),
};
```

### 4. Load a list that is not an `sd-table`

```html
<sd-query-bar
  [fields]="fields"
  [showSearch]="true"
  (apply)="load($event)">
</sd-query-bar>

@for (order of orders(); track order.id) {
  <app-order-card [order]="order" />
}
```

```ts
readonly orders = signal<Order[]>([]);

async load(query: SdQuery<Order>): Promise<void> {
  const { items } = await this.api.searchOrders({
    filters: query.filters,
    logic: query.logic ?? 'AND',
    search: query.search,
  });
  this.orders.set(items);
}
```

`SdQuery.filters` is the canonical `Filter[]` payload. For an `sd-table`, use its `filter.mode: 'query-bar'` (see `components/table/sd-table.md`) instead of wiring a separate bar: the table then also feeds its column filters and its own search fields into the bar.

## Dependencies

Internal: `@sdcorejs/angular/components/{operator, button}`, `@sdcorejs/angular/forms/{input, input-number, select, date, datetime, date-range}`, `@sdcorejs/angular/i18n`.
External: `@sdcorejs/utils` (`OPERATORS` table + `BETWEEN` icon).

## Tests

Each sub-component has its own spec (`<name>.component.spec.ts`) covering its public surface and the rendering branches it owns. Run the whole group with:

```
npx ng test sdcorejs-angular --watch=false --browsers=ChromeHeadless \
  --include='projects/sdcorejs-angular/components/query-bar/**/*.spec.ts'
```

## Known limitations / next iterations

- Operator picker dropdown doesn't support keyboard arrow navigation yet (planned).
- Saved filters live in this browser only (`localStorage`), at most 10 per key; there is no loading state, sharing, renaming or "active filter" marker.
- One search term at a time.
- No `Esc` shortcut to cancel an in-progress build chip (planned).
- `(values | lazy-values).option.items` async-function variant is loaded once per popover open — no caching across opens. Acceptable for the current usage; revisit if a heavy endpoint hurts UX. (Chip labels are resolved separately, once — see "Labels of restored values".)

## Time zone — backend contract

`ISdCoreConfiguration.timeZone` changes only what the chips **show** (date chips use the read-only text of `sd-date-range`, which follows the zone). The emitted `SdQuery` is unchanged: date values stay zone-less (`'yyyy/MM/dd'`), and `TODAY` / relative-date tokens are sent as tokens. The backend must resolve them in the **same zone** the app configures. See [`SdDateTimeService`](../../services/date-time/sd-date-time.md).

## Anti-patterns
- ❌ Using query-bar for a single simple filter — one form control is lighter.
- ❌ Putting a separate `sd-query-bar` above an `sd-table` — use the table's `filter.mode: 'query-bar'`, which also covers its column filters, cache and URL.
- ❌ Reading `search` while the user types — it changes only when the term is entered.
- ❌ Recreating `fields` inline in the template — keep field config stable so chips/pickers do not churn.
- ❌ Enabling saved filters without `savedFiltersKey` — nothing shows, since there is nowhere to keep them.
- ❌ Using `mode="inline"` for very complex fields if the row becomes crowded — prefer `popover` mode or `<sd-query-builder>`.

## Related
- `<sd-query-builder>` — nested AND/OR rule builder for advanced filters.
- `<sd-table>` — has this bar built in: `filter.mode: 'query-bar'`.
- `<sd-operator>` — operator picker reused inside chips.
- `<sd-select>`, `<sd-date>`, `<sd-date-range>`, `<sd-datetime>`, `<sd-input>` — value editors used by query fields.

## Accessibility

- **The input** is `role="combobox"` with `aria-expanded`, `aria-controls` and `aria-activedescendant` while the list is open. Its name is `option.searchPlaceholder`, else the default placeholder. A chip selected with Backspace is announced through a `role="status"` line (`chip-selected`).
- **Panels:** the list of conditions is `role="listbox"` named `add-condition` (options `role="option"`, disabled fields `aria-disabled="true"`); chip popover `role="dialog"` named by the field label (`aria-labelledby`); saved filters `role="menu"` named by its heading, whose Clear, save, apply and delete buttons are all `menuitem` (a menu owns menu items only), the delete button beside its apply button, not nested in it; the arrow keys skip the delete buttons. Triggers carry `aria-haspopup`, `aria-expanded` and, while open, `aria-controls`.
- **Chip popover** (`<sd-query-chip-popover>`): the header and body wrappers are `role="group"` and are not tab stops — Tab goes straight to the operator picker and value editors.
- **Required chips** carry `aria-required="true"`; the `required-min-one` line is `aria-live="polite"` and referenced by `aria-describedby`.
- **Inline value chip** (`<sd-query-inline-value-chip>`): the pill shell is `role="group"` labelled with the field name. Its click-to-focus affordance is mirrored on Enter through the same handler, which already skips events originating from the inner `<input>` or from the remove `×` button.
- **Required chips** carry `aria-invalid="true"` while empty and point `aria-describedby` at `option.invalidHintId`, so the host's explanation is read with the chip.
- **`openField(key, returnFocusTo)`** returns focus to `returnFocusTo` when the popover closes — the chip it opened may be dropped on close (`applyOn: 'commit'`), and the user started from the host control.
- **Clear, Search and menu buttons** are icon-only; the `aria-label` and the tooltip of each carry the same text (`clear-all`, `search`, `saved-filters.tooltip`), so none is read as its icon ligature. The red dot and the solid look are also read out (`active`, `pending`).
- **The search term** is two buttons: “Sửa từ khoá …” (`edit-term`) and “Xoá từ khoá” (`search-clear`).
- **Remove buttons** (×) of the popover, inline and inline value chips are native `<button>`s named `core.component.query-bar.remove-filter` with the field label (`{label}`): "Xoá bộ lọc Trạng thái", "Remove Trạng thái filter". In popover mode the × sits beside the chip trigger (`div[role=button]`), not inside it, so no button is nested in another; Tab goes from the chip to its ×.

## i18n

Every string the bar renders itself resolves through `I18nService`. The bar and its children expose the labels
as `computed()` signals (not the `sdTranslate` pipe) because the pipe is pure and would not refresh on a runtime
`setLanguage()`:

| What                                        | Key                                             | Owner                     |
| ------------------------------------------- | ----------------------------------------------- | ------------------------- |
| Placeholder and name of the input, with / without `showSearch` | `core.component.query-bar.placeholder.search-or-add` / `.placeholder.add` | `inputLabel()` |
| Tooltip of the input, no fields configured  | `core.component.query-bar.no-fields`            | `noFieldsLabel()`         |
| First row of the list (`{term}`)            | `core.component.query-bar.search-for`           | list of conditions `searchLabel()` |
| Name and heading of the list                | `core.component.query-bar.add-condition`        | list of conditions `listLabel()` |
| Chip selected with Backspace (`{label}`)    | `core.component.query-bar.chip-selected`        | `selectedStatus()`        |
| Search term: edit (`{term}`) / remove       | `core.component.query-bar.edit-term` / `.search-clear` | term chip `editLabel()` / `removeLabel()` |
| Clear tooltip + `aria-label`, or menu item  | `core.component.query-bar.clear-all`            | `clearLabel()` (filter actions and the bar) |
| Clear on the phone filter of `sd-table`     | `core.component.query-bar.clear`                | `sd-table` |
| Empty pinned chip                           | `core.component.query-bar.all`                  | `allLabel()` |
| Empty required chip                         | `core.component.query-bar.placeholder.select-value` | `selectValueLabel()` |
| Open-ended range on a chip (`{value}`)      | `core.component.query-bar.range.from` / `.range.to` | `chipValueText()` |
| Required hint rendered by a host (`{label}`) | `core.component.query-bar.required`            | host (e.g. `sd-table`) |
| Search tooltip + `aria-label`               | `core.component.query-bar.search`               | filter actions `searchLabel()`  |
| Red dot / solid Search, for screen readers  | `core.component.query-bar.active` / `.pending`  | filter actions `stateLabel()`   |
| Chip remove button `aria-label` (`{label}`) | `core.component.query-bar.remove-filter`        | `removeLabel()` (popover, inline and inline value chips) |
| AND/OR group `aria-label`                   | `core.component.query-bar.logic-operator`       | `logicGroupLabel()` |
| Boolean chip value, default true / false    | `core.component.query-bar.boolean.true` / `.false` | `chipValueText()`, plus the build chip and inline chip toggle buttons (same keys, so one field never shows two languages) |
| Seamless value placeholder (number / text)  | `core.component.query-bar.placeholder.value` / `.text` | inline value chip `ph()` |
| BETWEEN from / to placeholders              | `core.component.query-bar.placeholder.from-number` / `.to-number` / `.from-text` / `.to-text` | inline value chip `phFrom()` / `phTo()`; popover editor `fromPlaceholder()` / `toPlaceholder()` |
| Popover: value placeholders (select / text)  | `core.component.query-bar.placeholder.select-value` / `.enter-value` | chip popover `selectValuePlaceholder()` / `enterValuePlaceholder()` |
| Popover: lazy-values loading text           | `core.component.query-bar.loading-values`       | chip popover `loadingValuesLabel()` |
| List of conditions: no match                | `core.component.query-bar.field-empty`          | list of conditions `emptyLabel()` |
| Menu button                                 | `core.component.query-bar.saved-filters.tooltip` | filter actions `menuLabel()` |
| Saved filters: delete (`{name}`) / empty / save | `core.component.query-bar.saved-filters.delete` / `.empty` / `.save` | saved filters panel |
| Saved filters: heading                      | `core.component.query-bar.saved-filters.heading` | saved filters panel |
| Saved filters: count in words (`{count}`, `{max}`) / full list (`{max}`) | `core.component.query-bar.saved-filters.count` / `.full` | saved filters panel |
| Saved filters: delete toast title / Undo    | `core.component.query-bar.saved-filters.deleted` / `.undo` | saved filters panel `remove()` |
| Saved filters: read / write error           | `core.component.query-bar.saved-filters.read-error` / `.write-error` | saved filters panel |
| Saved filters: name prompt label            | `core.component.query-bar.saved-filters.name-label` | saved filters panel `promptSave()` |
| Required multi-value hint                   | `core.component.query-bar.required-min-one`     | chip popover / inline chip `minOneLabel()` |

`SdQueryField.trueLabel` / `falseLabel` still override the boolean defaults when a field supplies them.
