# @sdcorejs/angular 19.3.15

Release tag `v3.15`, published 2026-12-28.

Packages `19.3.15` · `20.3.15` · `21.3.15` · `22.3.15`, validated against `*.3.14`.

> [!IMPORTANT]
> **Before upgrading:** Replace `SdScanInput` with `SdInputScan` as shown under **Input Scan**. Move `externalFilters` and `quickSearch` of every `sd-table` to `filter.search` with the conversion table under **Table**, give tables whose users turned filters on `config: { visible: true }`, then go through the changes there that compile without an error. Rename `inlineExternal` to `visible` where code reads `filterRegister.configuration`. Remove `externalFilterCollapsed` from `sd-page-list`. Remove `(click)` from an `sd-button` with `sd-button-item` where it was dead code: it now runs. Move `sd-query-bar` code and tests to its one input: `(searchChange)` fires when the term is confirmed, and its `data-autoid`s and classes changed. Set `initialZoom="page-fit"` and `scrollMode="page"` on `sd-preview-pdf` to keep its previous view. Set `disableEscapeClose` on an `sd-modal` that ESC must not close, in place of the deprecated `disableBackdropClose`. Give tests that stub `window.confirm` to answer the unsaved-changes prompt an `SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER`, and set `canSave: false` on a watcher whose `save` does not store the changes. Check `context.canSave` in custom prompt adapters. Mark server values applied by a form's `save` callback pristine. Before removing all tabs through a custom guard, `@if` or `[disabled]`, use `confirmLeave({ reason: 'manual' })` to include background tabs. Custom i18n catalogs need the new keys listed under **General**, must take `{count}` out of `core.component.query-bar.clear-all`, and must turn `core.service.unsaved-changes.message` into a statement.

**Highlights**

- `sd-table` has two filter forms: a search bar with fields, and a query bar that is one input. Both come from the same option `filter.search`, and users can switch between them.
- `filter.applyOn: 'search'` makes every filter of a table wait for the Search button. `filter.savedFilters` lets users save up to 10 filters and pick them again in either form.
- `sd-button` can run a command and have a menu at the same time.
- Leaving a page with unsaved changes asks in a Core dialog that can save, and inside `sd-tab-router-outlet` it asks only about the open tab.

### Changed (BREAKING for consumers)

#### Button

- An `sd-button` with `sd-button-item` now runs its `(click)`, which never fired before. An arrow joined at its right opens the menu; with `openOnHover` the menu opens on hover and there is no arrow. Remove a `(click)` that was dead code.
  - Listening from code (`click.subscribe()`) counts too. Such a button keeps its `htmlType`, so `htmlType="submit"` submits the form.
  - A button with a menu and no `(click)` opens the menu as before.

#### Input Scan

- Use `SdInputScan` and `<sd-input-scan>` to match the naming of `SdInputNumber`. The old exports, selector and entry point have been removed. Update standalone `imports` and any component queries at the same time. The scan events, decoder and validation contract are unchanged.

```diff
-import { SdScanInput, type SdScanInputSize } from '@sdcorejs/angular/forms/scan-input';
+import { SdInputScan, type SdInputScanSize } from '@sdcorejs/angular/forms/input-scan';

-imports: [SdScanInput]
+imports: [SdInputScan]

-<sd-scan-input autoId="parcel" (sdScan)="receive($event)" />
+<sd-input-scan autoId="parcel" (sdScan)="receive($event)" />
```

- Update overrides and automation using these prefixes.

| Previous prefix | New prefix |
| --- | --- |
| `core.component.scan-input.` | `core.component.input-scan.` |
| `--sd-scan-input-` | `--sd-input-scan-` |
| `.sd-scan-input` | `.sd-input-scan` |
| `forms-scan-input-` | `forms-input-scan-` |

#### Modal

- ESC closes `sd-modal` by default, as the WAI-ARIA dialog pattern expects. It used to share the backdrop flag, so a modal without `enableBackdropClose` could not be closed with ESC. `beforeClose` still decides, and an ESC that inner content already handled (`defaultPrevented`) or typed with a modifier is ignored. `[enableBackdropClose]="false"` still blocks both. Set `disableEscapeClose` to block ESC independently. Changes to these inputs take effect while the modal is open.

```diff
-<sd-modal title="Ký hợp đồng">
+<sd-modal title="Ký hợp đồng" disableEscapeClose>
```

- The deprecated `disableBackdropClose` no longer blocks ESC; use `disableEscapeClose`.
- The modal handles the backdrop and ESC itself (Material's `disableClose` is always `true`), so an ESC a child control already handled never closes it, also when the backdrop closes it.
- A modal without a `title` now shows its header with the close button, unless `hideClose` is set. The button's accessible name comes from i18n `core.common.close`, and a heading projected into `sdHeaderLeft` names the modal.

#### Page List

- `SdPageList.externalFilterCollapsed` is removed: the table has no panel to collapse. Set `invisible: true` on fields that take too much room on short screens.

#### Preview PDF

- `sd-preview-pdf` defaults to fit width and continuous scrolling. The sidebar starts open only from 960px; below 560px it opens over the page. To retain the previous zoom and reading mode, set both inputs explicitly.

  ```diff
  -<sd-preview-pdf [source]="file" />
  +<sd-preview-pdf [source]="file" initialZoom="page-fit" scrollMode="page" />
  ```

- The floating toolbar and the header of `sd-preview-pdf` are now one toolbar on top. Tests that use its auto IDs need an update: `first`, `last` and `scroll-mode` are in the **More options** menu (`more`), `prev` and `next` exist only with `scrollMode="page"`, and one button carries `fit-page` or `fit-width`, whichever it will apply. `showToolbar` now hides the page, zoom and view controls, not the toolbar. `downloadable="false"` also hides open in new tab.

#### Query Bar

- `sd-query-bar` is one input. Each condition is a chip, and text confirmed with Enter becomes the search term, the last chip. The separate search box, the **+** button and the **Add condition** box are gone.
  - `search` and `(searchChange)` change when the term is entered, edited or removed, no longer on every key.
  - Tests that fill the search box type into `<autoId>-search` and press Enter. `<autoId>-search-clear` is now `<autoId>-term-clear`; `<autoId>-add-condition` is gone, since the list of conditions opens from the input.
  - `.c-clear-all`, `.c-search-trigger` and `.c-saved-filters` are gone. Search, Clear and the menu are `sd-button`s with `data-autoid` `<autoId>-submit`, `<autoId>-clear` and `<autoId>-saved-filters`, and the real `button` is inside them.
  - Members of `SdQueryBar` that only its template used are removed: `searchPlaceholder`, `searchLabel`, `searchClearLabel`, `addConditionLabel`, `addFilterLabel`, `addDisabled`, `addQuery`, `usedFieldKeys`, `openAddList`, `onAddInput`, `onAddKeydown`, `onMainKeydown`, `clearSearch` and `onSearchEscape`.
- `core.component.query-bar.clear-all` no longer gets `{count}`: a custom catalog that still has it shows the text `{count}`.
- At most 10 filters can be saved under one `savedFiltersKey`. A longer list from before stays and can still be picked.

#### Query builder

- The AND/OR connector of `sd-query-builder` is now an `sd-segmented`: its two choices are `role="radio"` with `aria-checked`, and the `active` class is gone. Tests that find them as buttons need an update; the AND and OR texts are the same.

  ```diff
  -page.getByRole('button', { name: 'OR' })
  +page.getByRole('radio', { name: 'OR' })
  ```

- The `+` and remove buttons of `sd-query-builder` are now `sd-button`s, and the `+` menu uses `sd-button-item`. The `qb-btn*` and `qb-dropdown` classes are gone and the menu actions are `role="menuitem"` without the "+" in their text. The component methods `toggleDropdown` and `closeAllDropdowns`, the computed `addLabel` and the `open` field of `SdQbGroup` are removed.

  ```diff
  -page.getByRole('button', { name: '+ Điều kiện' })
  +page.getByRole('menuitem', { name: 'Điều kiện' })
  ```

#### Select

- `[clearable]="false"` also hides the clear button of the box, which then keeps its chevron. It used to apply only to `viewed="inline"`. Remove the input where users still need to clear the value.

#### Table

- The external filter panel is removed. Its fields and quick search are one option, `filter.search`, shown as `filter.mode: 'search-bar'` (default) or `'query-bar'`. The compiler reports every row below except the rows for `hidden` and for filters without `defaultShowing`.

  | 3.14 | Now |
  | --- | --- |
  | `externalFilters: [...]` | `search: { filters: [...], hideTerm: true }`, or add them to `search.filters` when the table also had quick search |
  | external filter with `defaultShowing: true` | delete the line |
  | external filter without `defaultShowing`, or with `false` | `invisible: true`; users turn it on in the settings, so the table needs `config: { visible: true }` |
  | external filter with `hidden` (had no effect) | delete the line: `hidden: true` now removes the field for good |
  | `quickSearch: {...}` | `search: {...}` |
  | `mode: 'default'` | delete the line, or `mode: 'search-bar'` |
  | `manualFilter: true` | `applyOn: 'search'`, also in `SD_TABLE_CONFIGURATION.filter` |
  | `hideExternalFilterToolbar`, `externalFilterPerRow`, `collapsible`, `externalFilterCollapsed` | delete the line, also in `SD_TABLE_CONFIGURATION.filter` and `SD_TABLE_LAYOUT` |
  | `queryBar: { savedFilters: { key } }` | `savedFilters: { key }` |
  | `TableFilterConfiguration.inlineExternal` (`filterRegister.configuration`) | `visible` |
  | `filterReq.rawExternalFilter.x` | `filterReq.search?.filters['x']` |
  | `filterReq.quickSearch` | `filterReq.search` |
  | `onFilter(req, { externalFilterValid, quickSearchValid })` | `onFilter(req, { searchValid })` |
  | `setFilter({ externalFilter, quickSearch })` | `setFilter({ search: { term, filters } })` |
  | `SdConvertToPagingReq(req, { externalFilters, quickSearch })` | `SdConvertToPagingReq(req, { search })` |
  | `sdTableQueryParams(id, { quickSearch: 'a', externalFilter: x })` | `sdTableQueryParams(id, { search: { term: 'a', filters: x } })` |
  | `sdTableQuickSearchRightDef`, `SdTableQuickSearchRightDefDirective` | `sdTableSearchRightDef`, `SdTableSearchRightDefDirective` |
  | `SdTableExternalFilter`, `SdTableQuickFilter`, `SdTableQuickSearchFilter` | `SdTableSearchFilter` |
  | `SdTableOptionQuickSearch` | `SdTableOptionSearch` |
  | `SdTableQuickSearchValue`, `SdTableQuickSearchFilterValue` | `SdTableSearchValue` and its `filters` |

  ```diff
    filter: {
  -   manualFilter: true,
  -   hideExternalFilterToolbar: false,
  -   quickSearch: { containFields: ['code', 'name'] },
  -   externalFilters: [
  -     { field: 'status', title: 'Status', type: 'string', defaultShowing: true },
  -     { field: 'note', title: 'Note', type: 'string' },
  -   ],
  +   applyOn: 'search',
  +   search: {
  +     containFields: ['code', 'name'],
  +     filters: [
  +       { field: 'status', title: 'Status', type: 'string' },
  +       { field: 'note', title: 'Note', type: 'string', invisible: true },
  +     ],
  +   },
    }
  ```

- These changes compile without an error. Search the code for them:
  - **Templates of `custom` fields and `sdTableFilterDef`** get `filters` instead of `externalFilter`: change `let-externalFilter="externalFilter"` to `let-filters="filters"`. `autoId` in them ends with `-search-<field>` instead of `-external-<field>`.
  - **`reload()`** of a table with `applyOn: 'search'` reads with the applied values. With `manualFilter: true` it also applied what the user was still entering. Call `setFilter()` to apply values of your own. The Reload button still applies everything.
  - **`setFilter({ columnFilter })`** keeps the fields of `search`. It used to empty the external filters. Add `search: { filters: {} }` to empty them.
  - **Local tables** filter their rows by every field of `search.filters` except `custom`; external filters used to leave that to the application. Drop your own filtering in `items()`, or use a `custom` field. A `required` field without a value shows no rows.
  - **Query bar:** only `required` fields have a chip from the start. Shown external filters and dropdowns used to have one too; list them in `queryBar.pinned`. Columns are offered also with `hideInlineFilter: true`; leave them out with `queryBar.exclude` or `filter.disabled` of the column. `onChange` and `operatorChange` run when a chip is finished, not when the values apply.
  - **Clear** leaves `hidden` and `disabled` fields, hidden columns and columns with `filter.disabled` alone. They used to go back to their default.
  - **Phones** keep only `required` `values` and `lazy-values` fields in the top row. Other dropdowns of quick search are in the filter sheet and the chips.
  - **`pagingReq.filters`** lists the fields of `search.filters` before the columns. The quick-search dropdowns used to come after them.
  - **`sdViewsFromSavedFilters('sd-table:<key>')`** of `sd-view-tabs` only finds filters saved before the upgrade.
- The header is 40px high without the filters under the column titles, instead of 56px. With them it stays 88px. Grouped titles take 32px per row.
- Tests that use `data-autoid` need an update. Unless a row says otherwise, the part before these endings is the same.

  | 3.14 | Now |
  | --- | --- |
  | `-quick-search-term`, `-quick-search-clear` | `-search-term`, `-search-clear`, also on phones |
  | `-quick-search-<field>`, `-external-<field>` | `-search-<field>` |
  | `components-button-<B>-external-submit`, `components-button-<B>-external-clear` on the `button` | `<B>-filter-submit`, `<B>-filter-clear` on the `sd-button`; the `button` inside has `components-button-<B>-filter-submit` only with `savedFilters` |
  | — | `<B>-filter-options`: the menu button with `savedFilters` and `applyOn: 'commit'` |
  | `-external-setting` and its entries | gone; users turn fields on in the settings modal, tab **Bộ lọc** |
  | `-query-bar-add-condition`, `-query-bar-search-clear` | see **Query Bar** |
  | `-query-bar-saved-filters` | `-query-bar-options`; with `applyOn: 'search'` the menu is on `-query-bar-submit` |
  | `data-filter-mode="default"` | `data-filter-mode="search-bar"` |
  | `-mobile-filter-back` on the arrow at the title, `components-button-<B>-mobile-filter-done` | `components-button-<B>-mobile-filter-back` in the footer |
  | `-mobile-filter-<field>-operator` on an `sd-button` with a menu | the same on the group of operators; each choice is a radio input with `-mobile-filter-<field>-operator-<OPERATOR>` |

- The i18n key `core.component.table.mobile.done` is removed from the five locales. Custom catalogs typed as `I18nCatalog` must drop it.

- Members of `SdTable` that its templates used are removed: `externalFilter`, `quickSearchOption`, `quickSearchValue`, `quickSearchValid`, `externalFilterCollapsedByDefault`, `sdQuickSearchRightDef`, `onQuickSearchChange`, `onFilterChange`, `onFilterCommit`, `onOperatorChange` and `onQueryBarApply`. `columnFilter` and `columnOperator` are read-only references. Read the applied values from `filterReq` or `filterRegister.value.get()` and write them with `setFilter()`.

#### Unsaved changes

- The default `SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER` now opens a non-blocking Core dialog in the app's theme and language. It offers "Ở lại" and "Bỏ thay đổi", plus "Lưu và rời" when every changed watcher can save. ESC or a backdrop click keeps the page open. The new title asks the question. Update `core.service.unsaved-changes.message` to a statement ("Bạn có thay đổi chưa lưu.").
  - Replace test stubs for `window.confirm` with an adapter. To retain the browser prompt, provide a typed adapter so TypeScript can infer the type of `message`.

  ```ts
  import type { ApplicationConfig } from '@angular/core';
  import { SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER, type SdUnsavedChangesConfirmationAdapter } from '@sdcorejs/angular/services/unsaved-changes';

  const browserPrompt: SdUnsavedChangesConfirmationAdapter = {
    confirm: ({ message }) => (window.confirm(message) ? 'discard' : 'cancel'),
  };

  export const appConfig: ApplicationConfig = {
    providers: [{ provide: SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER, useValue: browserPrompt }],
  };
  ```

- A watcher with a `save` callback now gets the "Lưu và rời" button. Set `canSave: false` if the callback only accepts the current value locally. A custom adapter should offer `'save'` only when `context.canSave` is true. If any participant cannot save, that answer now keeps the user on the page.
  - Await the save request, report errors in the callback and return `false` or throw on failure. Let the guard handle navigation. A concurrent navigation cannot assume an in-flight save succeeded.
  - `registerSdUnsavedChangesForm` now keeps edits made during a save. If the user edits again, `save()` and `saveAll()` can return `false` even when the submitted value was stored. When a callback writes the server result back into the form, call `form.markAsPristine()` after applying it.
- The default adapter opens a Material dialog, so it needs the animation setup that `SdConfirmService` needs (already part of the SD shell).
- In `sd-tab-router-outlet`, `confirmLeave({ reason: 'navigation' })` now skips background tabs. A `createSdUnsavedChangesCloseGuard` created inside a tab checks that tab and watchers outside tabs. Both previously covered every tab in scope.
  - Use `sdUnsavedChangesGuard` or `sdPageFormLeaveGuard` for route changes. They check the destination and include background tabs when the navigation removes the outlet's route.
  - A custom guard calling `confirmLeave` cannot infer the destination. When leaving the shell or removing the outlet through `@if` or `[disabled]`, ask about every tab first. A guard on the shell route can use the same call.

  ```ts
  if (await this.unsaved.confirmLeave({ reason: 'manual' })) this.auth.logout();
  ```

### Added

#### Button

- `link` turns `sd-button` and `sd-button-item` into a real link to a route, with `queryParams`, `fragment` and `target`. It is one Tab stop, reads as a link and opens in a new tab with Ctrl or Cmd + click, the middle button or the browser's menu. `disabled` and `loading` take the address away.
  - `[routerLink]` on `<sd-button>` still navigates. It no longer adds an empty Tab stop and warns in development mode.

    ```diff
    -<sd-button title="Tạo mới" routerLink="/customer/create" [queryParams]="params" />
    +<sd-button title="Tạo mới" link="/customer/create" [queryParams]="params" />
    ```

- `openOnHover` also works on a button with `(click)`: hovering for 0.2 s opens the menu, clicking runs the command. On a device that cannot hover, an arrow opens the menu.
- The part that opens a menu can be used from the keyboard: ↓ and ↑ open it at the first or last item. Screen readers are told about the menu, and the arrow has its own name.

#### Confirm

- `SdConfirmService.withActions(message, { actions })` asks to pick one of several buttons and resolves the `value` of the clicked one (type `SdConfirmAction`). The last action is the main, filled button; the first gets the focus. Closing without a choice rejects `'CANCEL'`, like the other methods; an empty `actions` list rejects without opening a dialog.

#### Modal

- `disableEscapeClose` blocks closing by ESC, with the same name as `sd-window`.
- `ariaLabel` names a dialog or bottom sheet without a visible title or heading. Use a short description of the task, such as `ariaLabel="Choose a delivery time"`.

#### Notify

- `SD_NOTIFY_CONFIGURATION` sets where toasts appear, once for the whole app: `position` (`top-right`, `top-left`, `top-center`, `bottom-right`, `bottom-left`, `bottom-center`) and `offset: { block, inline }`. Without it they stay 20px from the top right corner.
  - `offset.block` alone moves the toasts under the header, so they no longer cover the button that was just pressed. It replaces the global CSS override.
  - `mobile: { position, offset }` sets another place for phones. Values it leaves out come from the common ones.

#### Operator

- `sd-operator-group` (`SdOperatorGroup`, same entry point) shows the operators of a filter as chips with an icon and a label, picked with one tap. A single operator, or `readonly`, is one tinted chip; without an operator it takes no space. For phone sheets and forms with room; dense rows keep `sd-operator`.
  - Details: `[(model)]`, `operators`, `label`, `disabled`, `readonly`, `autoId`; native radio inputs with a 44px touch area.

#### Page

- `backLink` of `sd-page` and `sd-page-list` accepts a `UrlTree`, so the ← link can keep query params such as the filters of a table with `syncQueryParams`.

#### Pattern

- `/pattern/order` uses one `sd-view-tabs` system view per status, with counts. A valid `view-order-status` link opens the selected tab for this visit even if tabs were off. Turning tabs off clears that parameter and preserves the rest of the URL.

#### Preview PDF

- Text in a PDF can be selected and copied, in both reading modes.
- New action and method `openInNewTab()` opens the file in a browser tab, separate from download.
  - Details: auto IDs `open-new-tab` and `more`, i18n keys `core.component.preview-pdf.open-new-tab` and `core.component.preview-pdf.more`, optional adapter members `openInNewTab` and `devicePixelRatio`.

#### Query Bar

- With `applyOn: 'search'`, the Search button turns solid while chips, AND/OR or the search term are not applied; `pending()` holds the same state. A value written by the host counts as applied.
- A red dot on the Search or menu button tells that something is being filtered.
- Typing in the input narrows the list of conditions, ignoring case and Vietnamese accents. Backspace in the empty input selects the last chip; pressed again, it removes the chip.
- `focusInput()`, `openList()` and `removeTerm()`.

#### Section

- The title of `sd-section` is a heading for screen readers (`role="heading"`). `headingLevel` (`2`–`6` or `'none'`) sets its level; the default is `2`. The look does not change.
  - A section inside another section sets its own, deeper level. Tests that look up headings by role now find section titles too.

#### Select

- `showTooltipValue` brings the bound value back into the tooltip of a disabled or read-only select.

#### Table

- Search bar: `filter.search` has the keyword and the filter fields in one row at the top of the card, with any type a filter field can have.
  - `hideTerm: true` leaves only the fields.
  - `invisible: true` hides a field until the user turns it on in the settings, `hidden` removes it and `disabled` makes it read-only. `hidden` and `disabled` also take a `Signal`, and so does `default` of every type.
- Query bar: one input for the keyword and the conditions, as described under **Query Bar**.
- `filter.applyOn: 'commit' | 'search'` covers the whole table: fields, keyword and filters under the columns.
- `filter.savedFilters: { key }` works in both forms and on a table that only has column filters. It keeps up to 10 filters in this browser under `sd-table:savedFilters:<key>`. Picking one reads the data once, also with `applyOn: 'search'`.
- One block of buttons in both forms: Search, or the menu of saved filters, with Clear. Clear puts every filter of the table back to its default. A red dot tells that the table is filtered; Search turns solid while values are not applied.
- A field that is turned off shows itself while it has a value. A condition that a form cannot show is dropped when the user switches to that form, and a toast names it.
- Output `sdDataStateAction` re-emits the action of the empty or error state, so an `sdDataStateTemplate` button wired to `action()` reaches the page.
- Row controls on desktop have accessible names that say which row they act on: the select-all checkbox ("select page"), each row checkbox or radio, the expand button, and icon commands ("Sửa, ĐH-1"). The row is named by `mobile.rowLabel`, else a primitive `rowKey`, else its number, with the existing `core.component.table.mobile.*` i18n keys. The index column and fallback row numbers skip group headers. Group rows name their checkbox and their collapse button after the group values (new keys `core.component.table.select-group` and `core.component.table.toggle-group`).
- `--sd-table-cell-padding-block` sets the vertical padding of desktop cells (default `6px`).

#### Textarea

- `readonly` input, like `sd-input`: the value can be selected and copied but not edited.

#### Time

- `sdCompleteTimeDigits(text, final?)` completes digits typed without `:`. `sd-time` uses it, see Fixed.

#### Unsaved changes

- "Lưu và rời" in the leave prompt (default adapter and `sdPageFormLeaveGuard`) when every changed part can save. A watcher says so with the new optional `canSave`, which defaults to `true` when `save` is set; `registerSdUnsavedChangesForm` sets it from its `save` option. `SdUnsavedChangesPromptContext.canSave` gives the result to custom adapters.
  - Details: i18n keys `core.service.unsaved-changes.title`, `.stay`, `.discard` and `.save`.

#### View Tabs

- `syncQueryParams` writes the open view's id to the query param `view-<autoId>` and opens that view again from a link, like `sd-table`, `sd-tab-group` and `sd-anchor`. Needs `autoId`. The default view keeps a clean URL; a personal view opens once the store has listed it.

#### General

- New i18n keys in the five locales: `core.component.button.menu`, `.menu-of` and `.menu-hint`; `core.component.modal.label`; `core.component.query-bar.active`, `.chip-selected`, `.edit-term`, `.pending`, `.placeholder.add`, `.placeholder.search-or-add`, `.saved-filters.count`, `.saved-filters.full` and `.search-for`; `core.component.table.filters-dropped`, `.select-group` and `.toggle-group`; `core.component.table.config.mode-search-bar`, `.mode-search-bar-hint`, `.drag-hint-touch` and `.truncate-hint-touch`; `core.component.table.mobile.condition` and `.value`; `core.module.pattern.order.status`, `core.service.unsaved-changes.title`, `.stay`, `.discard` and `.save`; `core.component.preview-pdf.more`, `.open-new-tab`, `.renewal.title`, `.renewal.body` and `.retrying`.

### Changed

#### Entity picker

- `label` now renders a visible `sd-label` above the picker (the view label in viewed mode); it used to only name the trigger. Remove a label the page draws itself above the picker.

#### Modal

- On a phone, an `sd-button` in the footer keeps its own size (`sm` is 32px) with a 48px touch area. It was stretched to 44px. Other buttons there stay 44px high. The ✕ lines up with the text inset.

#### Pattern

- Create and Update buttons that open another page use the new `link` of `sd-button`, so they are links that can open in a new tab. Tests that find them as buttons look for `role="link"`.
- The list pages use `filter.search`. The display settings of `/pattern/order` choose the keyword, the filter fields and `filter.applyOn`. Stored settings and `?cfg=` links from before still work.
- Decision E6 allows the keyword and filter fields on one screen, since they share one row; each field still has one place to filter. The warning in the display settings is gone.

#### Query Bar

- Clear applies at once with the default `applyOn: 'search'` too. Before, it removed the chips and locked Search, so the list stayed filtered. A host that applied by itself after Clear can drop that code; `onClearAll` and `clearAll()` from code still apply nothing.
- Clear, Search and the saved filters are one block of round buttons at the end of the bar. With saved filters, hovering Search opens the menu; with `applyOn: 'commit'` there is the menu button alone. Clear reads “Bỏ lọc” / “Clear filters”.
- Search is locked only while a `required` field is empty. Before, it was also locked on an empty bar, so removing the last chip could not be applied; `canSearch()` follows.

#### Select

- The tooltip of a disabled or read-only select shows only the label. It also showed the bound value, often an internal id. Set `showTooltipValue` to keep it.
- A selected value whose item cannot be found shows "Không tìm thấy" / "Not found", or "Chưa tải được tên" / "Name not loaded" when reading it failed, instead of the raw value. The value itself is unchanged.

#### Table

- Filter values, the fields users turned on or off, the filter form, links and saved filters of 3.14 are still read. Links made by this version and opened in 3.14 lose the former external filters.
  - Stored values and choices start over when the same release also changes default values, columns or the list of filters, or when a table had more than four `values` fields spread over quick search and the external filters. Saved filters and links are not affected.
- The settings modal names the forms **Thanh tìm kiếm** and **Thanh bộ lọc**. Its list of fields is for the search bar only, since the query bar offers every field.
- Callbacks of a column get the column object of the option instead of the copy with the user's settings.
- The dot on the footer settings button is red instead of primary.
- Desktop cells have 6px of vertical padding, so the text of a multi-line row keeps away from the row lines and from the next row. One-line rows stay 36px high. A row whose cell holds something taller than 24px, such as a 32px button, grows by the padding.
- The total in the pagination range is written in the format of the active language: `1-25/1.234` in Vietnamese, `1-25/1,234` in English. It used a comma in every language, so update tests that compare this text.
- The phone filter shows the operators of a filter as chips with an icon instead of a text button with a menu, under **Điều kiện**. A single operator is a tinted chip with its icon; it was small grey text.
- In the phone filter sheet, **Quay lại** is in the footer, in the place and size of **Hủy**, instead of an arrow at the title. **Áp dụng** next to it applies every filter without going back to the list first; it replaces **Xong**.
- The title, the controls and the footer of every phone sheet of the table share one 20px edge. **Xóa** and **Xóa tất cả** show only while there is something to clear. The button of one filter reads **Xóa** instead of **Bỏ chọn**.
- On a phone, the table settings put the column count and a hint for touch at the left, show **Hiện tất cả** only while a column is hidden, and run the list to both edges with 48px rows. The list takes the height that is left, so only it scrolls.

### Deprecated

#### Table

- `defaultShowing` of `sdTableFilterDef` has no effect.

### Fixed

#### Anchor

- After scrolling to a section, that section is marked instead of the one above it, when that one ends exactly at the top edge. With `syncQueryParams` the address names the right section too.

#### Code editor

- The copy button is `type="button"`, so copying inside a form no longer submits it. Its text is translated (it is the button's name; Vietnamese "Sao chép mã" / "Đã sao chép!"), and the tooltip that repeated it is gone.

#### Confirm

- While another bottom sheet is open (for example an `sd-modal` on a phone), every method opens a dialog, also with `view: 'bottom-sheet'`. Opening a second sheet closed the first, so a `beforeClose` prompt closed the modal it was guarding before the user answered.

#### Date pickers

- The calendar of `sd-date`, `sd-date-range`, `sd-datetime` and `sd-chip-calendar` follows the UI language: weekdays, months, day names for screen readers, button names and the first day of the week (Monday in Vietnamese and Chinese). It was always in English.
- `sd-date` and `sd-datetime` block only characters they cannot use. Delete, F5 and shortcuts such as `Ctrl+A`, `Ctrl+X` and `Ctrl+Z` work again.

#### Dispatch Board

- Changing the queue source cancels a pending search from the previous source.

#### Entity picker

- The trigger's accessible name is the label (or `ariaLabel`) followed by the selected value; `ariaLabel` used to replace the value.
- A `readonly` picker stays focusable with `aria-disabled="true"` and does not open; it used to be removed from the tab order. The clear button stays hidden while readonly. If the picker becomes readonly, disabled or view-only with its dialog open, Apply closes it without changing the selection.

#### Excel

- Dates in the additional sheets of `export()` and `generateTemplate()` show as dates. They showed as numbers when a cell before them held text.

#### Form fields

- An error or `helperText` longer than one line pushes the next field down instead of covering it. A one-line message still does not move the form.
- The message updates when `required`, `inlineError` or a validator changes after the field was created. This applies to `sd-date`, `sd-date-range`, `sd-datetime`, `sd-time`, `sd-time-range`, `sd-autocomplete`, `sd-tree-select`, `sd-entity-picker` and `sd-switch`.

#### Href directive

- `a[sdHref]` no longer hands every non-http address to the router as a path.
  - The fragment of an internal link goes to the router as `fragment` (`/orders?id=1#history`), and a link that is only a fragment stays on the current page and its query.
  - `mailto:` and `tel:` links open the mail or phone app. `javascript:`, `data:`, `file:` and `//host` links open nothing.

#### Input number

- `sd-input-number` no longer blocks keys that do not type a character: Enter (form submit), Escape, arrows, Home, End, Tab, Backspace, Delete, function keys, and shortcuts with Ctrl or Cmd (copy, cut, select all, undo, redo). Keys during IME composition and events without a key (autofill) pass through. The format check still applies to printable characters, including those typed with AltGr.
- Typing the decimal separator of the other format no longer drops it: `49.5` and `49,5` are both 49.5, where `49.5` used to become 495 in a `1.234.567,89` field (and `49,5` in a `1,234,567.89` field). Typing follows the same rule as pasting: a single separator before exactly three digits (`1.234`) is read as the field's own format reads it.
  - The decimal key of the numeric keypad always types the decimal separator. `.5` and `,5` are 0.5. Decimals beyond `precision` are dropped, also with `precision` 0: `49.5` gives 49.
  - Pasting `0.125` or `0,125` gives 0.125, since a group of thousands never starts with 0.
  - The caret stays behind the typed character when the thousands separators move. Deleting everything before the decimal separator shows `0` there instead of `null`.

#### Map Panel

- Closing the detail card returns keyboard focus to the active view switch when the list is hidden on a narrow screen.

#### Modal

- Text in the bottom sheet of `sd-modal` has the same size, line height and letter spacing as in the dialog (those of `body`). It used Material's 16px / 24px.
- Both dialog and bottom-sheet containers have an accessible name when opened without a title or a projected heading. Changing or removing the heading updates the name while the overlay is open.

#### Notify

- `clearAll()` and `clearByType()` also drop the warnings and errors still being collected. A cleared message no longer comes back with the next one.
- A toast is never wider than the viewport minus 40px, so it fits a 360px phone screen.
- Clicking the action of a toast runs `onAction` and closes the toast, so an action such as Undo cannot run twice, also with a held Enter during the exit animation. The toast closes even when `onAction` throws.

#### Page

- On a phone, the buttons in `headerRight` move under the title and the description when both do not fit in one row. They used to squeeze the title and the description into a narrow column.
- The header of `sd-page` follows dark mode through the new token `--sd-page-header-bg`. It stayed white, with light text on it. Light mode is unchanged.

#### Preview PDF

- `sd-preview-pdf` accepts a single-source signal or a sync, promise or observable provider. Signed links can renew twice automatically. A compact error view lets readers request a fresh link manually.
- The PDF find bar no longer covers a match at the top of the first page. Returning to a match at the scroll limit skips redundant scrolling.
- PDF search preserves spaces between words when a Vietnamese keyboard replaces a letter, including when typing `chủ đầu tư`.
- Download saves the file. A URL on another origin no longer opens in a new tab once the document has loaded.
- Search highlights sit on the matching words instead of along the edge of the page, and the current result is scrolled into view. Words that the file splits into pieces or across lines are found.
- `Ctrl+F` puts the cursor in the find field. `Ctrl+R` and `Ctrl` with `+`, `-` or `0` stay with the browser.
- Pages are sharp on high-density screens.
- Opening a PDF with selectable text in `sd-preview-pdf` no longer adds an extra scrollbar to a full-height page. The document still scrolls inside the viewer.
- The PDF viewer accounts for padding and scrollbars when fitting a page. Zoom preserves the aspect ratio and both edges stay reachable.
- The PDF toolbar stays visible while a zoomed document scrolls. Scrolling over its buttons also moves the document.
- A viewer that is hidden and shown again (a background tab, a minimised window) keeps its page and reading position. It went back to page 1 and emitted `pageChange`.

#### Query Bar

- In `sd-table` with `filter.mode: 'query-bar'` and `applyOn: 'search'`, edits that were not applied yet can be cleared. A `required` value changed but not applied no longer goes back to the old one on Clear.
- Clear also drops a chip that is still being built. Before, `sd-table` kept the old chips on the bar until that chip was closed.
- In `sd-table`, a pinned column whose `operator.list` has no `default` no longer calls `operatorChange` when another chip applies.
- Saving, deleting and Undo of a saved filter keep the filters another browser tab or page has saved under the same key in the meantime.
- The number chip accepts decimals. `12.5` used to become 125 in Vietnamese and an error in English. It reads both ways of writing a number, like `sd-input-number`, and shows every decimal of a stored value.

#### Query builder

- The icon and the text of the field and value source pickers sit on one line, in a box as tall as the inputs beside it.
- The field of a condition can no longer be cleared. Clearing emptied the picker while the condition stayed in `value`.
- Removing a condition or group keeps keyboard focus in the builder instead of sending it to the top of the page.
- The default icon of `values` fields here and in `sd-query-bar` is no longer fainter than the others.
- The value editors of all conditions end at the same edge. They used to have one width per type, which left ragged rows and cut off multi-select text with free space next to it.
  - The value column fills the row up to 520px. The two editors of a range are equally wide, and the date mode picker shows its icon in the list only.
- A condition wraps by its own width instead of pushing its value and remove button out of view in nested groups, narrow dialogs and on phones.
- The Vietnamese labels of the date mode, value source and relative unit pickers are no longer cut off.

#### Input Scan

- Disabling the field discards scans that are waiting for validation. A scan already being checked can finish, and discarded codes can be scanned again.

#### Select

- A `#sdSelected` template that starts with an icon no longer makes the box taller or moves its content up.
- The search box can be left and used with the keyboard. Tab goes to the next control of the panel and then to the next field, Escape closes only the panel, the arrows and Page keys move the active row, and Enter chooses it.

#### Sidebar

- Sidebar V1, V2 and V3, their mobile versions and the account menu follow dark mode through `--sd-sidebar-bg`. They stayed white, with light text on them. Light mode is unchanged.
  - An app that overrides `--sd-sidebar-bg` now colours these panels too.
  - The count on the Notifications item of the account menu is readable in dark mode. It was white on light red.
- One Escape closes the flyout of the Sidebar V4 rail while the tooltip of another rail item is open. The tooltip used to take that Escape.

#### Splitter

- A layout is reported once. `layoutChange` and `onLayoutChange` no longer fire again without a change, for example when a closed panel is closed again, or a second time after a drag that snapped a panel shut.
- A panel that snapped shut reports the size it opens with, like a panel closed by `toggle()`. It reported `0`. `getLayout()` follows the same rule.

#### Stepper

- `goTo()` changes nothing when `linear` or `editable` refuses the step. `selectedIndex` used to change and `selectedIndexChange` fired for a step that was not selected.
- `errorMessage` of a step shows under its label when `state` is `'error'`. It had no effect unless the app turned on Material's `showError`.

#### Tab group

- When a tab before the selected one is added or removed, `selectedIndex` follows the selected tab. It kept the old place, which named another tab than the one shown.
- Closing a tab with its close button keeps the focus on the tabs instead of sending it to the top of the page.
- With `syncQueryParams`, a link to a disabled tab no longer opens it when the tabs come from `@for`.

#### Tab router

- A pending close no longer removes a replacement tab or navigates after the outlet is disabled or destroyed. If the tab has moved to the background, closing it keeps the current route.

#### Table

- On a phone, **Thiết lập bảng** in the Tools sheet opens the settings again. They closed at once, because closing the sheet steps the browser history back and Material closes an open dialog on that step.
- On a phone, closing a sheet of the table (filters, one filter, sort, tools) keeps the page where it is. In an app with `scrollPositionRestoration` the router scrolled it to the top.
- On a phone, changing the page shows the top of the table when it is out of view. The new page used to open at its end. `reload()` and pull to refresh keep the position.
- The page buttons and the page-size selector have a name while the translations load, and an open table takes new labels when they arrive or the language changes. A table opened before the catalog was ready kept buttons without an accessible name.
- On a phone, the icon-only filter button of a table without cards has an accessible name and a tooltip. Both this button and the **Filters** chip of a table with cards read `Filter` until the translations load.
- On a phone, a filter sheet opened while the translations load has its title, with the focus on it, and named buttons. It had no header, and its buttons were empty until the translations arrived.
- A `sdTableFooterDef` cell lines up with its header and data cells. Its side padding was 16px instead of 8px.
- The commands in the row action sheet are readable in dark mode and with every palette. They took Material's own text colour.
- On a phone, the filter chips and the "more fields" button take their text, hover and ripple colours from `--sd-*` tokens and keep their own padding. They could show Material's default blue and 16px of padding, depending on which stylesheet loaded last; the sort icon then sat against the edge of its chip.

#### Time

- On a phone numeric keyboard, which has no `:` key, digits are completed: four digits become `HH:mm` while typing (`0905` → `09:05`, not while deleting or during an IME composition, nor on the Enter that ends one); on blur or Enter, three digits read as `H:mm` (`930` → `09:30`) and one or two digits as a whole hour (`9` → `09:00`).

#### Unsaved changes

- A watcher that throws while checking for changes keeps browser unload protection active, including for other dirty forms.
- An adapter that calls `confirmLeave()` synchronously for the same scope opens one prompt and runs each save or discard callback once per answer.
- With `sd-tab-router-outlet`, leaving the open tab no longer asks about the changes of pages kept alive in other tabs, and no longer discards them. "Lưu và rời" saves only the open tab and watchers registered outside any tab. The tab of a page is known when the page registers its watcher while it is created (a field initializer or the constructor); a watcher registered later, for example in `ngOnInit`, is asked about on every navigation. For custom guards and an outlet removed without a navigation, see **Changed (BREAKING for consumers)**.
- `createSdUnsavedChangesCloseGuard` created inside a tab page asks only about that tab and about watchers registered outside any tab, so closing a background tab no longer discards the changes of the open one.
- Two tabs of the same screen that register the same `id` while the page is created (for example `product/1/update` and `product/2/update`) get their own registration. The second tab used to share the first one's, so its edits were not tracked and closing it removed the protection of the first.
- Concurrent prompts in the same scope share a decision for the watchers they have in common. If the first decision allows leaving, the next prompt asks about any additional watchers.
- Each answer covers the edits the prompt asked about. A single follow-up checks for new edits, including a form edited again after it was saved while another form was still saving. Further unconfirmed edits keep the page open.
- "Lưu và rời" no longer hangs when `save` starts a navigation and waits for it. That navigation is cancelled, and the page is left once the save succeeds.

#### View Tabs

- Inside `sd-tab-router-outlet`, `syncQueryParams` isolates the URL of the open tab even when Angular reuses the same route configuration for different IDs. Background tabs keep their state. This applies to `sd-view-tabs`, `sd-table`, `sd-tab-group` and `sd-anchor`.
- The default store uses an IndexedDB transaction to reject duplicate names even when two tabs save at the same time. Existing views in `localStorage` are carried over on the first write. Saving reports a failure when the database is unavailable.
- Pressing Tab after renaming a view saves the name and moves focus to the next control.

#### Window

- Loading is announced once, with the localized label of the window. The loading overlay in the body also announced an English "Loading".

#### General

- A checked `mat-checkbox` and `mat-radio-button`, and `mat-button`, take their colours from `--sd-primary` and `--sd-primary-contrast` in every state, also when the palette changes at runtime and in dark mode. They kept Material's default blue. Text in a bottom sheet takes `--sd-text`.
  - With `$source: 'material'`, or a palette that reads `--mat-sys-*`, nothing changes.

### Security

#### Editor

- `parse5` is 8.1.1. Version 7.3.0 throws on two consecutive low surrogates ([GHSA-wp8c-jm64-5g84](https://github.com/advisories/GHSA-wp8c-jm64-5g84)), so `sd-editor` could not open content that holds them.
  - On Angular 19, `npm audit` can still list 7.3.0 under `@angular/cdk` 19, which pins `^7.1.2`. The CDK uses it only in its schematics (`ng add`, `ng update`), not in your app.

## Compare with the previous release

- Previous documented release: [19.3.14](https://sdcorejs.github.io/sdcorejs-angular/docs/19.3.14/index.json)
- Source diff: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.14...v3.15
