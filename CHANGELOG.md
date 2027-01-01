# Changelog

All notable changes to `@sdcorejs/angular`: public API, runtime behavior, usage documentation, release tooling, and the migrations consumers need.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). A release suffix such as `3.2` ships as one package per Angular line (`19.3.2`, `20.3.2`, `21.3.2`, `22.3.2`). The first version number is reserved for Angular, so every release lists consumer-breaking changes first, under **Changed (BREAKING for consumers)**, with migration steps.

<!--
    Release template. Keep the release heading format exactly: scripts/generate-showcase-changelog.mjs
    and scripts/collect-docs.mjs parse "## [x.y] - YYYY-MM-DD".

    ## [x.y] - YYYY-MM-DD

    Packages `19.x.y` · `20.x.y` · `21.x.y` · `22.x.y`, validated against `*.x.y`.

    > [!IMPORTANT]
    > **Before upgrading:** one clause per consumer-breaking change.

    **Highlights**

    - The main additions, one line each.

    ### Changed (BREAKING for consumers)   (then Added, Changed, Deprecated, Removed, Fixed)

    #### Component name                    (alphabetical inside each section)

    - One-line summary of the change.
      - Details: inputs, tokens, i18n keys, sizes, edge cases.

      ```diff
      - old usage
      + new usage
      ```
-->

## [Unreleased]

> [!IMPORTANT]
> **Before upgrading:** Send CORS headers from the servers whose PDFs users view in `sd-upload-file`, and add `blob:` to `worker-src` if your application has a Content Security Policy. Add `blob:` to `img-src` too if users print from `sd-preview-pdf`, and allow `connect-src 'self'` if you call `SdUtilities.download`, or let users download from `sd-preview-video`, with absolute links on your own origin.

### Changed (BREAKING for consumers)

#### Preview PDF

- Printing sends an image of each page at 300 DPI to the print dialog, drawn by PDF.js, instead of the file in the browser's own PDF viewer.
  - A PDF saved from the print dialog no longer has selectable text. Users get the original from **Open in new tab** or **Download**.
  - The dialog opens after every page is prepared, and the viewer shows which page it is on. In Chrome, a 50-page A4 text document took about 16 seconds.
  - With a Content Security Policy, allow `img-src blob:`. Printing no longer needs `frame-src blob:`.

    ```diff
    -Content-Security-Policy: default-src 'self'; worker-src 'self' blob:; frame-src blob:
    +Content-Security-Policy: default-src 'self'; worker-src 'self' blob:; img-src 'self' blob:
    ```

  - A document opened with a password prints without asking for it again.
  - A custom `SD_PDF_PRINT_ADAPTER` works as before. `start()` also receives `SdPdfPrintOptions` with the open `document` and an optional `onProgress` callback.

#### Upload File

- The viewer of `sd-upload-file` draws PDFs with `sd-preview-pdf` (PDF.js) instead of the browser's own PDF viewer in an `<iframe>`.
  - A PDF on another origin is shown only if its server sends `Access-Control-Allow-Origin` for your application. The request carries no cookies to another origin. If the PDF cannot be read, users see the file name, "No preview available", **Download** and **Open in new tab**. A broken PDF and one with a password show the same message.
  - With a Content Security Policy, allow `worker-src 'self' blob:` and list the origins of the PDFs in `connect-src`, with `blob:` if you pass `blob:` URLs. This viewer no longer needs `frame-src`.

    ```diff
    -Content-Security-Policy: default-src 'self'; frame-src https://cdn.example.com blob:
    +Content-Security-Policy: default-src 'self'; worker-src 'self' blob:; connect-src 'self' https://cdn.example.com
    ```

  - The toolbar of the browser's PDF viewer, with its print button, is gone, and links and form fields inside a PDF do not respond. Users have them in **Open in new tab**.
  - Inside a PDF, ←/→ turn its pages. They still change file when the focus is elsewhere in the viewer.
- **Open in new tab** in the viewer now depends on the file. A link on another origin opens as before. A local file, a `blob:` URL or a link on your own origin has the button only if it is a PDF, PNG, JPG, GIF, WebP or BMP file. Other files have **Download**. The tab shows a temporary copy at a `blob:` address that cannot be shared.

#### Utilities

- `SdUtilities.download` reads a link that is an absolute URL of your own origin and saves its content. It used to open the link in a new tab. Links on another origin still open in a new tab. The download button of `sd-preview-video` follows the same rule.
  - The link still opens in a new tab when it redirects to another origin that sends no CORS headers, or when the server answers with an error.
  - The browser shows the download once the whole file has arrived, without progress before that.
  - With a Content Security Policy, allow `connect-src 'self'`. Without it nothing is saved.
  - Relative paths are downloaded by the browser, as before.

### Changed

#### Preview PDF

- **Open in new tab** opens a `blob:` URL, a `data:` URL or a link on your own origin from its bytes, as `application/pdf`, instead of opening the address itself. The tab then shows a temporary copy at a `blob:` address that cannot be shared. Links on another origin open as before.
  - A custom `SD_PDF_BROWSER_ADAPTER` now receives a promise from `openInNewTab()` for these sources, as it already did for URLs with headers or credentials.

### Fixed

#### Table

- The value input in a mobile filter now has a label even when opened before translations load. Chrome can read the translated name without closing the sheet or moving focus ([#245](https://github.com/sdcorejs/sdcorejs-angular/issues/245)).

#### Upload File

- Without a `download` handler, a file whose `src` is an absolute URL of your own origin is read and saved. It used to open in a new tab, and still does when it redirects to another origin without CORS headers.

## [3.15] - 2026-12-28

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

## [3.14] - 2026-12-09

Packages `19.3.14` · `20.3.14` · `21.3.14` · `22.3.14`, validated against `*.3.13`.

> [!IMPORTANT]
> **Before upgrading:** If your code reads `SdDataState.state()` directly, update it to handle the two new presentation states.

**Highlights**

- Inline editors open usable panels again on Angular 21 and 22: the options of `sd-select` and `sd-autocomplete` in `viewed: 'inline'`, and so the value chips of an `sd-table` query bar with the default inline editor, take hover and clicks.
- New operations components: `sd-barcode`, `sd-dispatch-board`, `sd-map-panel`, `sd-print-sheet`, `sd-scan-input` and `sd-view-tabs`, plus the `offline` and `not-found` states of `sd-data-state`.

### Changed (BREAKING for consumers)

#### Data State

- The return type of `SdDataState.state()` is now `SdDataStatePresentationKind`. Update explicit types and exhaustive switches that read the component instance to handle `offline` and `not-found`. Existing Angular template bindings and the shared `SdDataStateKind` and `SdDataStateTemplateContext` types remain compatible.

### Added

#### Barcode

- `<sd-barcode>` (`SdBarcode`) in the new entry point `@sdcorejs/angular/components/barcode`: Code 128, EAN-13 and QR drawn as a black-on-white SVG at their true print size, for parcel, shelf and waybill labels.
  - Details: `format` (`SdBarcodeFormat`: `'code_128'`, `'ean_13'`, `'qr_code'`), `value`, module width and height in mm, optional human-readable text. Code 128 (sets B and C) and EAN-13 (check digit added or verified) are encoded by the library; QR needs an encoder provided through `SD_BARCODE_ENCODER`, and shows `core.component.barcode.error.no-qr-encoder` without one. Invalid values show an inline error and emit `sdError`. New i18n keys `core.component.barcode.*`. No new dependency.

#### Data State

- `<sd-data-state>` has two more states, `offline` and `not-found`, through the new type `SdDataStatePresentationKind` (`SdDataStateKind | 'offline' | 'not-found'`) accepted by `state`. `SdDataStateKind`, the template context and `sdDataStateTemplate` are unchanged.
  - Details: `offline` uses the `wifi_off` icon on a warning tile, `not-found` the `search_off` icon on the neutral tile; both are announced with `role="alert"`. With `offline` and `retryable`, the component emits `sdRetry` once when the browser goes back online. A custom `sdDataStateTemplate` does not apply to these two states. New i18n keys `core.component.data-state.{offline,not-found}.{title,message}`; icon alias `wifi_off` ↔ Lucide `wifi-off`.

#### Dispatch Board

- `<sd-dispatch-board>` (`SdDispatchBoard`) in the new entry point `@sdcorejs/angular/components/dispatch-board`: a queue of unassigned jobs beside `sd-scheduler`. Pick a job, then place it on a free slot of a resource row (mouse, touch or `Enter`), or choose a resource in "Assign to…". Each resource row shows its load as text and a bar.
  - Details: client `queue` or paged `option.queue.onLoad` with "Show {count} more" and keyword search; asynchronous `onAssign` with pending, accepted and rejected states (a rejected job goes back to the queue with Retry); locked jobs; capacity near / over / idle marks. The queue is one Tab stop (`↑` `↓` `Home` `End`), `Esc` cancels placing, and every step is announced. Tokens `--sd-dispatch-queue-bg`, `--sd-dispatch-capacity-track`, `--sd-dispatch-capacity-fill`; i18n keys `core.component.dispatch-board.*`. Dragging a job from the queue onto the scheduler is not supported yet.

#### Inform

- `<sd-inform>` takes `live` (boolean, default `true`). `[live]="false"` renders the default banner as `role="note"` instead of a `status` / `alert` live region, for a component that already announces the same sentence through its own live region. `sd-dispatch-board` uses it for its placing, pending and error bands.

#### Map Panel

- `<sd-map-panel>` (`SdMapPanel`) in the new entry point `@sdcorejs/angular/components/map-panel`: a list kept in sync with a map slot. Core UI draws the list, the layer legend, stale and no-position marks, the detail card and the states; the map is drawn by an adapter the application provides (`SD_MAP_PANEL_ADAPTER` or the `adapter` input). Core UI ships no map engine, makes no network request and has no API key setting.
  - Details: `[(selectedId)]`, `sdSelect` (`{ item, source }`), `sdMapError`, `staleAfter`, layers, `ng-template[sdMapPanelItemTemplate]`; list and map views on small screens; `role="listbox"` with `↑` `↓` `Home` `End`, `Enter` / `Space` and two-step `Esc`. If the map is disabled or fails, the list keeps working. Tokens `--sd-map-panel-overlay-bg`, `--sd-map-panel-marker-stale` (a plain colour that adapters can read with `getComputedStyle`); i18n keys `core.component.map-panel.*`.

#### Print Sheet

- `<sd-print-sheet>` (`SdPrintSheet`) in the new entry point `@sdcorejs/angular/components/print-sheet`: a print frame with a paper size that previews its pages at their real proportions and prints only its own pages, without application `@media print` rules. The print is always black on white, also in dark mode.
  - Details: document mode (projected content) and label mode (`ng-template[sdPrintLabel]` repeated for `items × copies`); papers `SD_PAPERS` (`A4`, `A5`, `label-100x150`, `label-50x30`, `a4-3x8`), `[(paper)]`, `[(copies)]`, `[(startAt)]`, `orientation`, `margin`, `ready` / `progress`, `preview: 'fit' | 'actual' | false`; `print()` with `sdBeforePrint` / `sdAfterPrint`; print hook `SD_PRINT_SHEET_ADAPTER`. Tokens `--sd-print-sheet-ground`, `--sd-print-sheet-safe-area`; i18n keys `core.component.print-sheet.*`.

#### Scan Input

- `<sd-scan-input>` (`SdScanInput`) in the new entry point `@sdcorejs/angular/forms/scan-input`: a form field for keyboard-wedge barcode and QR scanners, typing and, optionally, the camera. It tells a scan from typing, checks each code with an async `validate` callback, queues scans that arrive meanwhile, counts duplicates in a time window and answers with text, icon and a flash.
  - Details: form contract as `sd-input` (`[form]` + `name`, `required`, `disabled`, `viewed`, `[(model)]`, `sdChange`); scan history with undo; optional focus keeping for scan stations; formats `SdScanFormat` (same names as `SdBarcodeFormat`). Camera decoding goes through `SD_SCAN_DECODER` (default: the browser `BarcodeDetector` when available; otherwise the camera button is hidden). Tokens `--sd-scan-input-flash-success`, `--sd-scan-input-flash-error`; i18n keys `core.component.scan-input.*`. No new dependency.

#### View Tabs

- `<sd-view-tabs>` (`SdViewTabs`) in the new entry point `@sdcorejs/angular/components/view-tabs`: saved views with record counts above a list. Each tab is a named `SdQuery`; system views come from code, personal and shared views from a store (`SdViewTabStore`, `localStorage` by default).
  - Details: `[(selectedId)]`, `sdChange`, `sdSaved`, `sdRemoved`, `sdStoreError`; counts from a `counts` map or a `count(view, signal)` callback, with loading and error states; "Filters changed" with Save / Save as new…; save dialog with a unique name, optional sharing scope and default view; rename (`F2`) and delete with undo; overflow menu "More ({count})"; `appearance` and `density`. Named `SdViewTab*` to stay apart from `SdView`. Tokens `--sd-view-tabs-indicator`, `--sd-view-tabs-count-bg`, `--sd-view-tabs-count-active-bg`; i18n keys `core.component.view-tabs.*`.

### Changed

#### Dispatch Board

- The host is a flex column with `width: 100%` and `height: 100%`, as `sd-table`: a sized box, a flex row, a grid cell or `sdPageListMain` in `sd-page-list` reaches the scheduler without CSS on the board. A board in a parent with a definite height now fills it; without one, the scheduler stays at most about 640px tall.

#### Print Sheet

- A label cell is a one-cell grid: the root element of the `sdPrintLabel` template fills its cell (or its page) without `height: 100%`. Further root elements follow at their own height.

#### View Tabs

- In the `[sdSubheader]` slot of `sd-page` / `sd-page-list`, the strip lines up with the header row: a 16px inset at the inline end, and at the start for pills and for the tools row of a narrow strip.

### Fixed

#### Autocomplete

- `viewed: 'inline'` on Angular 21 and 22: the options of the open panel take hover and clicks again, so a value can be picked with the mouse. Before, the pointer went through the panel to the page below.
  - From Angular Material 21 the autocomplete panel is a popover inserted next to its input, inside the hidden editor of the inline control, and the rule that keeps that editor from taking the pointer also covered the panel. The panel (`.cdk-overlay-pane` and its content) and the overlay backdrop are now left out of that rule, so they keep the pointer events of Angular CDK. The hidden field still lets clicks through to the text face. Angular 19 and 20 render the panel in the body overlay container and were not affected.

#### Dispatch Board

- Screen readers read the placing, "Assigning…" and failure sentences once: the bands are `sd-inform` with `[live]="false"`, and only the board's own live region reads them.
- Docs: the scheduler size variables (`--sd-scheduler-*`) are set on `sd-scheduler` inside the board; a value set on the board does not reach it.

#### Map Panel

- The panel is its own stacking context and the map slot has `z-index: 0`: the panes and controls of a map engine (Leaflet 400 / 1000) stay under the overlay, the layer card, Fit and the detail card, and those cards no longer rise above the page header or drawers.

#### Scan Input

- Logical properties for the floating label, the undo button and the history table, so they follow right-to-left pages.

#### Select

- `viewed: 'inline'` on Angular 21 and 22: the options of the open panel take hover and clicks again, so a value can be picked with the mouse, and a click outside the panel closes it. This also fixes the value chips of an `sd-table` in `filter.mode: 'query-bar'` with the default `queryBar.editor: 'inline'`, and of an inline `sd-query-bar`: their dropdown can be used again without the `editor: 'popover'` workaround.
  - Before, the pointer went through the panel to the page below (a click on an option landed on the table cell or header under it), and the click-outside backdrop did not take the click either, so the panel stayed open. Same cause and fix as Autocomplete: the panel and its backdrop are left out of the hidden editor's `pointer-events: none` rule; the popover host and the positioning box keep CDK's `none`, as they are larger than the panel. The date, date-range, datetime and time pickers open in the body overlay container and were not affected.

## [3.13] - 2026-12-07

Packages `19.3.13` · `20.3.13` · `21.3.13` · `22.3.13`, validated against `*.3.12`.

> [!IMPORTANT]
> **Before upgrading**, replace `tone` on Sidebar V4 menu badges with `color`, including in menus your app builds from server data, and read `color` instead of `tone` where your code calls `resolveMenuTrailing` itself.

**Highlights**

- Sidebar V4 badges take the `color` and `type` of `sd-badge`, so a menu count can be a light pill (`type: 'round'`) in any theme colour, without app CSS.

### Changed (BREAKING for consumers)

#### Layout

- `SdLayoutMenuBadge.tone` is removed; set `color` instead. `tone: 'warning'` and `tone: 'error'` become `color: 'warning'` and `color: 'error'`, which render the same solid pill, and `tone: 'neutral'` is dropped.
  - TypeScript flags `tone` in typed menus. A `tone` left in untyped data, such as menus loaded as JSON, is ignored: that badge becomes a plain count, leaves the collapsed rail and the mobile bottom bar, and is no longer read out as "{count} pending".
  ```diff
  - badge: { value: 3, tone: 'warning' }
  + badge: { value: 3, color: 'warning' }
  - badge: { value: 12, tone: 'neutral' }
  + badge: { value: 12 }
  ```
- `resolveMenuTrailing` returns `{ kind: 'badge', value, color, type }` for a pill badge, without `tone`. Only code that reads or builds an `SdLayoutMenuTrailing` itself changes.
  ```diff
  - if (trailing.kind === 'badge' && trailing.tone === 'error') { … }
  + if (trailing.kind === 'badge' && trailing.color === 'error') { … }
  ```

### Added

#### Layout

- Sidebar V4: `SdLayoutMenuBadge` takes `color` (`Color`: `primary`, `secondary`, `info`, `success`, `warning`, `error`) and `type` (`SdLayoutMenuBadgeType`: `'solid' | 'round'`), with the names and values of `sd-badge`. The menu tree, the collapsed rail and the mobile bottom bar render them.
  - `type: 'round'` is a light pill, `--sd-<color>-light` with `--sd-<color>-dark` text. `solid`, the default, is `--sd-<color>` with `--sd-<color>-contrast` text. These are the pairs `sd-badge` uses; a solid `warning` pill still takes `--sd-sidebar-v4-attention`.
  - `color` defaults to `secondary` when only `type` is set. A badge without `color` and `type` stays a plain count.
  - The collapsed rail shows pills on top-level items. Child pills appear in the group's flyout. The mobile bottom bar shows pills on the destinations configured in `mobile.bottomBar`. Each visible pill is read out as "{count} pending".
  - On the active row a round pill has a 1px ring in its text colour, so it stays apart from the `--sd-primary-light` active background of the default preset.

  ```ts
  badge: { value: 3, color: 'primary', type: 'round' }
  ```

### Fixed

#### Layout

- Sidebar V4: badge numbers are vertically centred in the menu row badge (20px), the collapsed rail badge and the mobile bottom-bar badge (16px). Before, the badge centred the font's line box, so in Roboto 500 the digits sat about 0.9px above the middle of a 20px badge and 0.6px in a 16px badge.
  - Each badge trims its line to the cap height and the baseline (`text-box: trim-both cap alphabetic`) and centres that box (`align-content: center`), so the digits are centred whatever the font's ascent and descent. Browsers without `text-box` centre the line box as before.
  - The badges are block containers (`display: inline-block`) instead of inline flex containers. Size, colours and tokens are unchanged.

## [3.12] - 2026-12-06

Packages `19.3.12` · `20.3.12` · `21.3.12` · `22.3.12`, validated against `*.3.11`.

**Highlights**

- Sidebar V4 groups can start closed with `defaultCollapsed`, and top-level menus can be pinned above the account footer with `placement: 'bottom'`.
- Sidebar V4 active, hover and focus states are easier to read: the active item has a 3px primary bar, and `graphite` uses a softer focus ring.

### Added

#### Layout

- Sidebar V4: set `defaultCollapsed: true` on a menu with `children` (`SdLayoutChildrenMenu`) to start that group closed in the desktop tree and the mobile drawer. A group that holds the current route still opens. Without the flag, groups start open as before.
- Sidebar V4: set `placement: 'bottom'` (`SdLayoutMenuPlacement`) on a top-level menu to pin it in a block above the account footer, outside the scrolling menu. This works in the desktop drawer, the collapsed rail and the mobile drawer.
  - The block scrolls on its own past 40% of the menu area. Search, the active route and `defaultCollapsed` behave as in the main menu, and Tab reaches the block after the main menu.
  - The navigation landmark (`nav[data-v4-nav]`, `nav[data-v4m-nav]`) now wraps a scrolling `.sd-sidebar-v4__list` / `.sd-sidebar-mobile-v4__list` and the optional bottom block. Styles that target the list class keep applying to the scrolling area.

#### Theme

- Sidebar V4 colour tokens `--sd-sidebar-v4-active-hover-bg` (the hovered active item: 3% text over `--sd-sidebar-v4-active-bg`) and `--sd-sidebar-v4-focus-ring-color` (every focus ring in the V4 drawer, `var(--sd-focus-ring-color)` by default). `graphite` sets the focus ring to `var(--sd-border-strong)`.

### Fixed

#### Layout

- Sidebar V4: a new `menus` array on the same route, such as one rebuilt for a badge count, no longer reopens a group the user closed. Open and closed groups are tracked by `id`, else by title path.
- Sidebar V4: hover, active and focus states are consistent across the drawer, built from the theme palette.
  - The active item has a 3px primary bar that reaches 3:1 on the drawer (WCAG 1.4.11): left of a top-level row, a rail item or a flyout row, as the marker a child already had on its branch rail. Before, a top-level active item in `graphite` differed from the drawer only by a 1.08:1 white background and its font weight.
  - Hovering the active item tints it (`--sd-sidebar-v4-active-hover-bg`). Before, it did not change.
  - Rows draw the keyboard focus ring as an inset outline, so an active row keeps its own ring under it. Every focus ring in the drawer, the shared Context Switcher and account menu included, uses `--sd-sidebar-v4-focus-ring-color`; in `graphite` that is `border-strong` (4:1) instead of a near-black ring.
  - Child labels use the secondary text colour and take the text colour on hover, so the hierarchy no longer rests on indentation alone. Active children keep the active colour.
  - A group that holds the current route, open or closed, now has a medium-weight label and a text-coloured icon. Before, only a closed group showed it, as a dot.
  - The collapsed rail names its items and the search button in a tooltip that also appears on keyboard focus, instead of a native `title`.
  - The account footer uses the menu hover background, which was close to invisible on the V4 background, and the inset focus ring of the menu rows.
  - The header Context Switcher trigger leaves room between its focus ring and the text.
  - A search that holds text drops to a 1px outline in the focus colour once focus leaves it, and its selected result to a 1px border, so two focus rings no longer stay on screen.

## [3.11] - 2026-12-03

Packages `19.3.11` · `20.3.11` · `21.3.11` · `22.3.11`, validated against `*.3.10`.

> [!IMPORTANT]
> **Before upgrading**, migrate the AutoID Inspector input and update callers that consume mention results directly or exhaustively switch on chat events and parts.

### Changed (BREAKING for consumers)

#### AutoID Inspector

- Replace the `enabled` input with `disabled` (default `false`). Omit the attribute for an active Inspector, or use the bare `disabled` attribute to hide it. Applications reading the component instance can migrate `inspector.enabled()` to `!inspector.disabled()`.
  - Convert static `enabled="false"` to bare `disabled`. Leaving the old static attribute in a template activates the Inspector by default. For string-valued flags, apply Angular's `booleanAttribute` before inverting the value.
  ```diff
  - <sd-autoid-inspector [enabled]="showInspector" />
  + <sd-autoid-inspector [disabled]="!showInspector" />
  ```

#### SD AI Chat

- `SdAiChatAdapter.mention` accepts either the existing array or a result object containing items and a pin limit. Direct consumers can normalize both shapes before applying array methods. Existing adapters can continue returning arrays.
  ```ts
  const items = 'items' in result ? result.items : result;
  const labels = items.map(item => item.label);
  ```
- Handle `ask` and `limit` in exhaustive part switches and the new stream events in exhaustive event switches. Proposal handlers can continue acknowledging the whole proposal with `complete(true)` or return a result for each changed field.

### Added

#### SD AI Chat

- Support structured questions, per-field proposal results, pinned references, shared message authors and resumable streams. Applications can handle allowance requests, open internal sources and project their own composer tools and reply actions. A complete English label set and a project workspace example are included.

### Changed

#### SD AI Chat

- Group input and tools in a rounded focusable card. Render inline citations, selectable choices, source chips and progress indicators across layouts. Small button icons can be sized with `--sd-button-icon-size`.

### Fixed

#### SD AI Chat

- Keep masking policies and language overrides scoped to the correct chat. Submitting an inline choice or questionnaire preserves staged text, mentions and files.
- Restore quota locks consistently, wait for final proposal values before applying changes, and reset interaction state when replaying a reply.
- Expose actions on table and source replies. Announce active mention suggestions and support keyboard navigation between questionnaire answers.

## [3.10] - 2026-12-03

Packages `19.3.10` · `20.3.10` · `21.3.10` · `22.3.10`, validated against `*.3.9`.

> [!IMPORTANT]
> **Before upgrading:** Update Inspector automation selectors and migrate local export integrations to the multi-step bundle.

**Highlights**

- SD AI Chat includes five layouts, three example profiles and a live Showcase demo at `/demo/ai-chat`.
- AutoID Inspector can pick elements on the page and export a multi-step QA bundle.

### Changed (BREAKING for consumers)

#### AutoID Inspector

- Local export now uses a multi-step bundle. Replace `copyJson()` and the individual download methods (`exportCsv()`, `exportJson()`, `exportMdPom()`, `exportMdTable()`) with `copyBundle(format)` or `exportBundle(format)`. Use `captureStep()` before either call to capture the current screen. JSON changes from `{ meta, elements }` to `{ version: 2, meta, steps }`. Read elements from `steps[].regions[].elements`.
- Remove `host` from `[config]` and `SD_AUTOID_INSPECTOR_CONFIGURATION`. The deprecated E2E and Robot context methods and types have been removed. Pass the local bundle to your app's test generator.
- Update panel automation selectors from `data-segment` to `data-view="list|export"`. Replace `setSegment('audit')` and `setSegment('elements')` with `openPanel()` to open the unified list. Use **Xuất cho AI** to open the export view or call the bundle methods to export from code.

  ```diff
  - inspector.exportJson();
  + inspector.captureStep();
  + inspector.exportBundle('json');
  ```

### Added

#### AI Chat

- Added `sd-ai-chat` with five layouts, pluggable streaming and upload adapters, and profile capabilities. Form proposals wait for explicit user approval and apply through the application's draft handlers.
  - Proposal actions align to the right and wrap on narrow layouts. The integration guide covers the adapter, capabilities and draft handlers.

#### AutoID Inspector

- The right-side panel scans the active tab, its tables, and open overlays. Use search, warnings, and **Select on page** to find locators. Turn on `includeShell` to scan app chrome or set `includeOverlays: false` to limit scans to the page.
- Capture multiple screens as steps, choose which groups to include, and preview and copy or download locally as Markdown, JSON, or CSV. Steps and requirements stay in the browser tab's session.

## [3.9] - 2026-12-02

Packages `19.3.9` · `20.3.9` · `21.3.9` · `22.3.9`, validated against `*.3.8`.

> [!IMPORTANT]
> **Before upgrading:** Migrate Inspector test generation to an app-owned tool that reads the local JSON export. Move IP logging to the backend and pass any IP displayed in the UI through first-party app state.

### Changed (BREAKING for consumers)

#### AutoId Inspector

- The Export tab now uses local copy and file export only. Remove `host` from `[config]` or `SD_AUTOID_INSPECTOR_CONFIGURATION`. Keep the provider if it sets the scan root or required selectors. Use **Copy JSON** or **JSON** as input to an app-owned test generator. The deprecated `exportE2eTest()` method resolves to `false`, and the Robot context methods have no effect.
  See the [Inspector migration guide](https://github.com/sdcorejs/sdcorejs-angular/blob/v3.9/versions/v19/projects/sdcorejs-angular/components/autoid-inspector/sd-autoid-inspector.md#migration-cho-t%C3%ADch-h%E1%BB%A3p-sinh-test).

  ```diff
  - [config]="{ host: generatorUrl, root: scanRoot }"
  + [config]="{ root: scanRoot }"
  ```

#### Utilities

- `SdUtilities.getClientPublicIp(endpoint)` is deprecated and resolves to `null` without making a request. For audit logs, capture the IP from the request already received by the backend and trust only configured, authenticated proxies. For display, pass the optional value from first-party app bootstrap or session data to the view.
  See the [IP migration guide](https://github.com/sdcorejs/sdcorejs-angular/blob/v3.9/versions/v19/projects/sdcorejs-angular/utilities/extensions/extensions.md#migrate-sdutilitiesgetclientpublicip).

  ```diff
  - const clientIp = await SdUtilities.getClientPublicIp('/api/client-ip');
  + const clientIp = session.clientIp ?? null;
  ```

## [3.8] - 2026-12-01

Packages `19.3.8` · `20.3.8` · `21.3.8` · `22.3.8`, validated against `*.3.7`.

> [!IMPORTANT]
> **Before upgrading:** If your portal reads translated text during startup or renders HTML on the server, register `provideSdCore()` at bootstrap or preload the catalogs. Await live language changes before reading translated text, and add the new date message to custom catalogs.

**Highlights**

- Portals load the selected language catalog on demand. The default language is Vietnamese when storage is empty.
- Date pickers can block individual days. Utility columns keep their controls centered when a table shows inline filters.

### Changed (BREAKING for consumers)

#### i18n

- Built-in catalogs load asynchronously. Register `provideSdCore()` for translations during initial render and SSR. A component that caches translated strings can also await `i18n.initialize()` before it reads them. See the [i18n migration and eager provider](https://github.com/sdcorejs/sdcorejs-angular/blob/v3.8/versions/v19/projects/sdcorejs-angular/i18n/i18n.md#load-only-the-portal-languages).

- Await `i18n.setLanguage(language, { reload: false })` before reading the selected language or its messages. A live switch can return a promise while it fetches the catalog.
- Add `core.form.date.unavailable-date` to custom exhaustive `I18nCatalog` objects. The five built-in catalogs supply this validation message.

### Added

#### i18n

- Built-in languages now load on demand by default. Register `provideSdCore()` for translation before first render, or supply `provideSdI18n` to restrict languages. Migrate code that needs synchronously initialized catalogs using the [bootstrap or eager compatibility provider](https://github.com/sdcorejs/sdcorejs-angular/blob/v3.8/versions/v19/projects/sdcorejs-angular/i18n/i18n.md#load-only-the-portal-languages).

#### SdDate

- `[dateFilter]` disables individual calendar days and rejects typed or pasted dates that the filter blocks.

### Fixed

#### Table

- Desktop inline filters appear only under data columns. The select-all checkbox and utility header actions are centered, and the row drag handle stays centered in its cell.

### Security

#### Excel

- Use the MIT-licensed `exceljs-lts@4.5.6` distribution under the existing `exceljs` import name. It removes the vulnerable UUID dependency from workbook metadata and the prebuilt browser bundle (CVE-2026-41907).

## [3.7] - 2026-11-25

Packages `19.3.7` · `20.3.7` · `21.3.7` · `22.3.7`, validated against `*.3.6`.

> [!IMPORTANT]
> **Before upgrading:** Update integrations that access `SdTime.menuTrigger`, add the three date-range messages to custom `I18nCatalog` providers, and opt in to size limits if you use the popover panel Sass mixin directly.

**Highlights**

- Configure section dividers and open a customer's Record 360 overview or printable sheet.
- Date and time pickers share calendar navigation and themed panels. The range picker announces the end date and shows the inclusive day count.

### Changed (BREAKING for consumers)

#### i18n

- Add `core.form.date-range.pick-end`, `core.form.date-range.summary-day`, and `core.form.date-range.summary-days` to exhaustive custom catalogs. Translate the end-date prompt and keep the `{count}` placeholder in both day-count messages.

#### Popover styles

- If your Sass uses the exported popover panel mixin and relies on its width, height or scrolling limits, change `@include popover.panel;` to `@include popover.panel($constrained: true);`.

#### Time

- `sd-time` now uses a CDK connected overlay with `role="dialog"`. Replace direct calls to the removed Material menu trigger with the component methods below. Tests that inspect the open state can read `aria-expanded` on `[data-time-picker-trigger]` and find the picker through `.sd-time-panel[role="dialog"]`. The component exposes no equivalent to the Material menu's open and close event streams.

  ```diff
  - time.menuTrigger()?.openMenu();
  + time.open();
  - time.menuTrigger()?.closeMenu();
  + time.cancelPicker();
  ```

### Added

#### Date Range

- The calendar announces when to choose the end date and shows the selected period with its inclusive day count.

#### Page

- The table of contents links to a section by its host ID and restores that position when a link opens.

#### Pattern

- Open a customer's Record 360 overview, filter overdue invoices from a metric, or print the one-page customer sheet.

#### Section

- Choose header and footer rules with `dividers`, the frame with `appearance`, and horizontal padding with `--sd-section-padding-inline`.
- Set `labelWidth="auto"` on a section item to give the label the remaining space and align its values to the end.

#### Tab

- Use `badgeColor` for an individual tab and `ariaLabel` to describe its count.

#### Table

- Use `sdTableQueryParams()` to link to a table with filters, sort and page size applied.

### Changed

#### Button and Query Bar

- Action Popover and query panels share the control panel's 10px corners, themed border and medium shadow. List rows have 6px corners.

#### Date, Datetime and Time

- Date and range pickers use the chip calendar's month navigation and day states, including in touch dialogs. Datetime adds the same navigation above its time controls and actions.
- The time field opens an anchored dialog with its hour input focused. Press Alt+Down to open, Escape to cancel, or Confirm to apply.

### Fixed

#### Section

- Elevated and outlined sections keep a visible frame in forced-colors mode.

#### Table

- Inline filters show disabled placeholders in headers without a filter control. Empty values chips in the query bar show a clickable value prompt.

## [3.6] - 2026-11-20

Packages `19.3.6` · `20.3.6` · `21.3.6` · `22.3.6`, validated against `*.3.5`.

> [!IMPORTANT]
> **Before upgrading:** `sd-tab-router-outlet` now identifies a tab by its path only — the same path with another query or fragment reuses the open tab and its component instead of opening a new tab; screens that read their own query params must subscribe to `ActivatedRoute.queryParamMap`; a standalone `sd-card` (outside `sd-card-group`) is now `static` and no longer toggles — add `behavior="select"` to keep the toggle; `@sdcorejs/angular/components/history` (`sd-history`) is removed — move to `sd-timeline`; the panels of `sd-query-bar` are no longer `mat-menu` — selectors such as `.mat-mdc-menu-panel` must move to the `sd-query-panel` classes or the new `data-autoid` values, and the `sd-table` header filter icon announces `aria-haspopup="dialog"` with the popover editor; a `required` query-bar field now behaves as pinned and keeps its value; custom i18n catalogs must drop `core.component.query-bar.swap-field`; `sd-kanban` takes `SdKanbanCard<T>` cards through `items` or `option.dataSource` instead of `[(model)]` with mapping functions, and `option.move` becomes `{ movable, droppable, reorder, onMove }` — follow the conversion table in `sd-kanban.md`; `@sdcorejs/angular/services/confirm` no longer exports `DialogConfirmComponent` and `DialogData` — open confirm prompts through `SdConfirmService`; an `sd-tree` selection action without `color` is now `secondary` (was `primary`), and from the third action on it is an entry of "More" with a new `data-autoid`; the external filter settings menu of `sd-table` no longer has the `…-external-setting-menu` and `…-external-setting-<field>-checkbox` autoIds — its entries are `menuitemcheckbox` items.

**Highlights**

- `syncQueryParams` on `sd-table`, `sd-tab-group` and `sd-anchor`: filters, sort, page, selected tab and current section go into the URL, so a copied link opens the same state
- `sd-card` gets `behavior` (`static`, `link`, `select`) and five content layouts (`stat`, `option`, `entity`, `file`, `shortcut`) with shared `loading`, `error` and `size`; the score cards of `modules/pattern` use `layout: 'stat'`
- `sd-timeline` (`@sdcorejs/angular/components/timeline`): activity timeline with comment, change and event layouts, day groups and cursor paging; it replaces `sd-history`
- `sd-calendar` (`@sdcorejs/angular/components/calendar`): month, week, day and agenda views with `dataSource.onLoad`, create by click/sweep/Enter and move by drag, edge or `Alt` + arrows through `onMove` (which can also answer `'cancel'`)
- `sd-scheduler` (`@sdcorejs/angular/components/scheduler`): resource rows (rooms, vehicles, people) in day, week and month views, collapsible groups, create by sweeping a row, and move on two axes with `droppable` and `axis` through the same `onMove` pipeline as `sd-calendar`
- `sd-kanban` new API: cards as `SdKanbanCard<T>`, a data source per column with cursor paging, totals and summaries, `droppable` checked while dragging, card selection and dragging by the whole card
- `sd-query-bar`: one panel frame (the `sd-button` Action Popover) for the field picker, the chip popover and saved filters instead of `mat-menu`; saved filters with Undo and empty / error states; required fields always keep a chip and a value; an **Add condition** box in inline mode; `sd-table` saves its query-bar filters with `filter.queryBar.savedFilters`
- `sd-tree` navigation mode for tree-detail screens: an open node (`activeId`) revealed from the URL, server search with `tree.onSearch`, counts on items, keyboard access to row commands, and the selection bar of `sd-table`

### Changed (BREAKING for consumers)

#### Card

- A standalone `sd-card` (outside `sd-card-group`) is `static` by default: no role, no focus, its native click passes through, it no longer toggles `selected()` and it never emits `(click)`. Cards inside a group still default to `select` and look and behave as before.
  - **Migration:** add `behavior="select"` to a standalone card that must toggle.

    ```diff
    - <sd-card #card="sdCard" value="participating" (click)="onToggle(card.selected())">…</sd-card>
    + <sd-card #card="sdCard" behavior="select" value="participating" (click)="onToggle(card.selected())">…</sd-card>
    ```

- `value` is optional (`NonNullable<T> | undefined`). It is still required for a `select` card inside a group: without it the card logs a dev-mode error and ignores clicks. `SdCard<T>` infers `T` from `[value]` only when it is bound.

#### Confirm

- `@sdcorejs/angular/services/confirm` no longer exports `DialogConfirmComponent` and the `DialogData` interface. The component is an internal detail of `SdConfirmService`; it now also runs inside a bottom sheet, so its `dialogRef` can be absent.
  - **Migration:** open confirm prompts through `SdConfirmService` instead of `MatDialog.open(DialogConfirmComponent, …)`.

    ```diff
    - import { DialogConfirmComponent } from '@sdcorejs/angular/services/confirm';
    - this.dialog.open(DialogConfirmComponent, { data: { title, message, yesTitle, noTitle } });
    + import { SdConfirmService } from '@sdcorejs/angular/services/confirm';
    + await this.confirm.confirm(message, { title, yesTitle, noTitle });
    ```

#### History

- `@sdcorejs/angular/components/history` is removed: `SdHistoryItem` (`sd-history`), `ViewDateTimePipe` (`viewDateTime`), the i18n key `core.component.history.by` and the tokens `--sd-history-line`, `--sd-history-meta`, `--sd-history-meta-strong`. Use `sd-timeline` with `layout: 'event'`; `groupBy="none"` keeps the full `HH:mm dd/MM/yyyy` time of the old list.
  - **Migration:**

    | `SdHistoryItemType` | `SdTimelineItem` |
    | --- | --- |
    | — | `id` (new, required) |
    | — | `content.layout: 'event'` |
    | `title` | `content.data.title` |
    | `status { title, color, icon }` | `content.data.badge` (`SdBadgeData`); `icon` can become the entry `icon` |
    | `date` | `at` (required) |
    | `actor` (username) | `actor.name` (display name; no "By @" prefix) |
    | `source` | `source` |
    | `description` | `content.data.note` |

    ```diff
    - <sd-history [items]="history" />
    + <sd-timeline groupBy="none" [items]="timeline" />
    ```

#### Kanban

- Cards are `SdKanbanCard<T>` (`id: string`, `columnId`, `title`, `searchText?`, `data?: T`) passed through `items`, or loaded per column by `option.dataSource`. Removed: the `model` input and `modelChange`, `sdChange`, the `loading` and `error` inputs, `sdRetry`, the type `SdKanbanId` and `option.getId`, `getColumnId`, `getTitle`, `getSearchText`, `withColumn`, `filter`, `canMove`, `searchable`, `collapsible`.
  - A new `items` reference replaces the board's copy and cancels a pending move: build the array once (a `computed`), never in the template.
  - Ids are strings; `1` and `'1'` are no longer different cards.
- `option.move` is `{ movable?, droppable?, reorder?, onMove }`. Without it nothing moves (the old local mode committed moves at once; accept locally with `onMove: () => true`). `reorder` defaults to `false`: a drop only changes the column.
  - `SdKanbanMoveRequest<T>` is `{ card, from: { columnId, index }, to: { columnId, index, beforeId }, source, signal }`; `to.index` and `to.beforeId` are `null` without `reorder`, and `beforeId: null` means after the last loaded card. `previousItems` and `nextItems` are gone.
  - `move(itemId, toColumnId, toIndex?, source?)` becomes `move(cardId, { columnId, beforeId? }, source?)`.
- `sdMove` emits after the board's data changed; read the new place from the request.
- `pendingId` is a read-only signal (it was a writable `signal`); the board alone sets it.
- `searchable` is an input and defaults to `false` (the option defaulted to `true`); `collapsible` is an input.
- The drag handle is gone: the whole card drags (400ms press on touch), and the card's name is a button that is the tab stop and the keyboard target. The card template renders inside that button, so controls belong in `sdKanbanCardActionsTemplate`. Card template context: `item` becomes `card` (your object is `card.data`); column template context: `count` becomes `total` (`null` while unknown).
- The narrow layout follows the host width under 600px (`data-compact`) instead of `@media (max-width: 599px)`.
- `data-autoid` tokens of cards and columns are `encodeURIComponent(id)` (was `` `${typeof id}-${encodeURIComponent(id)}` ``).
- i18n: `core.component.kanban.move-card` is removed; `instructions` no longer mentions a handle; `invalid-data` no longer mentions mappings.
  - **Migration:** map your domain objects once and replace the option. `portal-template` (`src/modules/component/features/kanban`, its e2e and `docs/core-demo-coverage.md`) uses the old API and needs this when it upgrades.

    ```diff
    - readonly option: SdKanbanOption<Ticket> = {
    -   getId: item => item.key,
    -   getColumnId: item => item.state,
    -   getTitle: item => item.subject,
    -   withColumn: (item, columnId) => ({ ...item, state: String(columnId) }),
    -   canMove: request => this.canTransition(request.fromColumnId, request.toColumnId),
    -   move: request => this.api.moveTicket(request.itemId, request.toColumnId, request.signal),
    - };
    + readonly cards = computed(() => this.tickets().map(t => ({ id: t.key, columnId: t.state, title: t.subject, data: t })));
    + readonly option: SdKanbanOption<Ticket> = {
    +   move: {
    +     droppable: ({ from, to }) => this.canTransition(from.id, to.id),
    +     onMove: request => this.api.moveTicket(request.card.id, request.to.columnId, request.signal),
    +   },
    + };
    ```

    ```diff
    - <sd-kanban [columns]="columns" [option]="option" [(model)]="tickets" [loading]="loading()" [error]="error()" (sdRetry)="load()">
    -   <ng-template [sdKanbanCardTemplate]="option" let-ticket>{{ ticket.subject }}</ng-template>
    + <sd-kanban [columns]="columns" [option]="option" [items]="cards()" searchable (sdMove)="saved($event)">
    +   <ng-template [sdKanbanCardTemplate]="option" let-card>{{ card.data?.subject }}</ng-template>
      </sd-kanban>
    ```

    The full before/after table is in `sd-kanban.md` ("Migration from the previous API").

#### Query bar

- The field picker, the chip popover and saved filters are no longer `mat-menu` panels: they open in a CDK Overlay with the frame of the `sd-button` Action Popover (`assets/scss/core/_popover-panel.scss`, shared with it pixel for pixel). Selectors such as `.mat-mdc-menu-panel`, `button[mat-menu-item]` or `[matMenuTriggerFor]` no longer match anything in the bar.
  - **Migration:** use the panel classes `sd-query-panel` (`--list` / `--form`) with `c-field-picker-menu`, `c-chip-popover`, `c-saved-filters-menu`, or the new `data-autoid` values (see Added).

    ```diff
    - page.locator('.mat-mdc-menu-panel button[mat-menu-item]', { hasText: 'Trạng thái' })
    + page.locator('[data-autoid="orders-panel-field-picker"] [role="option"]', { hasText: 'Trạng thái' })
    ```

- `required` now implies `pinned`: the bar adds the chip of a required field when it is missing, the chip has no × and is left out of the field picker, its value cannot be emptied once set, and `clearAll()` keeps it. A host no longer needs to add required chips itself; a field that must stay removable cannot be `required`.
- The i18n key `core.component.query-bar.swap-field` is removed from the five locales (the bar never offered changing the field of a chip).
  - **Migration:** custom catalogs typed as `I18nCatalog` must drop the key.

#### Table

- Query-bar mode with `queryBar.editor: 'popover'`: the header filter icon announces `aria-haspopup="dialog"` (was `menu`), since the chip popover is a dialog.
  - **Migration:** E2E selectors that match `aria-haspopup="menu"` on the header icon must match `dialog`.
- The settings menu of the external filters is an `sd-button` Action Popover of toggle entries (see Changed). The autoId of the entries (`…-external-setting-<field>`) is kept, now on a `button[role="menuitemcheckbox"]` with `aria-checked`; the `…-external-setting-menu` autoId of the old `mat-menu` element and the `…-external-setting-<field>-checkbox` autoId of the `sd-checkbox` inside each entry are gone.
  - **Migration:** open the menu with the settings button, then click the entry and read `aria-checked` instead of the checkbox.

    ```diff
    - page.locator('[data-autoid="orders-external-setting-salary-checkbox"] input').check()
    + page.locator('[data-autoid="orders-external-setting-salary"]').click()
    + await expect(page.locator('[data-autoid="orders-external-setting-salary"]')).toHaveAttribute('aria-checked', 'true')
    ```

#### Tab router

- A tab is identified by its path only (the URL before `?` and `#`); the key was a hash of the path and the query params, and a fragment without a query also split tabs.
  - Navigating to the path of an open tab — from a link, a menu, the back button or a component writing its query — activates that tab and keeps its component instance; only `state.forceReload: true` still recreates it. The tab stores the latest `queryParams` (a new `SdTabRouterTab` descriptor, so a function `name` sees them), and clicking the tab later goes back to that query.
  - `SdTabActivated` fires when a tab goes from the background to active; a query change on the tab that is already open does not fire it again.
  - The `ActivatedRoute` injected inside a tab is now a live proxy (`instanceof ActivatedRoute` still holds): when the tab is opened again it follows the new route of the path, so `queryParamMap`, `queryParams`, `paramMap`, `fragment`, `data` and `snapshot` show the latest values. Before, a subscription made by the tab component stopped emitting after the user switched away and back.
  - **Migration:** a screen that reads a query param of its own must subscribe and update; reading `route.snapshot.queryParamMap` once in the constructor or `ngOnInit` keeps the first value. When each record needs its own tab, put the identity in the path.

    ```diff
    - readonly id = inject(ActivatedRoute).snapshot.queryParamMap.get('id');
    + readonly id = toSignal(inject(ActivatedRoute).queryParamMap.pipe(map(params => params.get('id'))));
    ```

    ```diff
    - { path: 'orders/detail', component: OrderDetailPage }   // /orders/detail?id=5 and ?id=6 now share one tab
    + { path: 'orders/detail/:id', component: OrderDetailPage } // one tab per order
    ```

#### Tree

- An action of the selection bar without `color` follows `sd-button` and is `secondary`, as in `sd-table`; it was `primary`.
  - **Migration:** set `color: 'primary'` on the actions that must stay primary.

    ```diff
    - { icon: 'drive_file_move', title: 'Chuyển', click: move }
    + { icon: 'drive_file_move', title: 'Chuyển', color: 'primary', click: move }
    ```

- Up to two selection actions are buttons; from the third action on, an action is an entry of "More". Its `data-autoid` is `components-tree-<autoId>-selection-action-<index>` (it was `components-button-components-tree-<autoId>-selection-action-<index>`), on a menu item that exists only while the menu is open. The first two actions and the clear button keep their autoIds.
  - **Migration:** E2E tests open "More" first, then match the entry without the `components-button-` prefix.

### Added

#### Anchor

- `syncQueryParams` (`booleanAttribute`, default `false`): writes the current section to the query param `anchor-<autoId>` (the `key` of `sd-anchor-item`, or its 0-based position without a key) once the section has stayed active for 300ms, and scrolls to that section when the link is opened or the param changes (a key whose section renders later waits for it). The first section removes the param. Needs `autoId`.

#### Assets

- Opt-in `h-dvh`, `h-svh`, `min-h-dvh` and `min-h-svh` sizing utilities with `vh` fallbacks. `h-screen` and `min-h-screen` keep their existing meaning. See `assets/STYLE-GUIDE.md#83-mobile-viewport` for browser support, keyboard limitations and physical-device checks.

#### Button

- `checked` on `sd-button-item` (`boolean | null | undefined`, default `undefined`): `true` / `false` makes the entry a toggle — `role="menuitemcheckbox"` with `aria-checked`, a check box before the label (muted when off, primary when on) — and the mouse, Enter and Space emit `click` without closing the menu, with focus kept on the entry. `null` / `undefined` keeps a plain `menuitem`.

#### Calendar

- `sd-calendar` (`@sdcorejs/angular/components/calendar`, `SdCalendar<T>`): month, week, day and agenda views of `SdCalendarEvent<T>` (`id`, `title`, `start`, `end`, `allDay`, `color`, `occurrence`, `data`).
  - `option.dataSource.onLoad({ from, to, view, signal })` per range, with abort of late results, `reload()`, a load-error band with Retry and the `sdLoadError` output.
  - `option.create = { creatable?, onCreate }`: click, sweep, tap or `Enter` on an empty slot; the dashed block waits for `onCreate`.
  - `option.move = { movable?, onMove }`: drag, bottom edge and `Alt` + arrows; `onMove` answers `true`/nothing (accept), `false` (reject), `'cancel'` (silent) or throws; `sdMove`, `sdMoveError` and the public `move(eventId, to, source)` for undo. `request.source` is `'drag'`, `'resize'` (bottom edge or `Alt` + `Shift` + ↑ ↓), `'keyboard'` or `'api'`; a block that has the focus keeps it after its move.
  - Recurring occurrences ask for the scope (`this`, `following`, `all`) before `onMove`.
  - Two-way `view`, `date`, `selectedId`; `step`, `firstDayOfWeek`, `hideWeekends`, `workingHours`, `holidays`, `minDate`/`maxDate`, `scrollTime`, `agendaDays`, `dimPast`, `transform`, `readonly`, `disabled`; `SD_CALENDAR_CONFIGURATION`.
  - Compact layout under 600px of host width, 44px targets on a coarse pointer at every width, touch, print, forced colors and reduced motion; dates in `ISdCoreConfiguration.timeZone`.
- Theme tokens `--sd-calendar-line`, `--sd-calendar-line-half`, `--sd-calendar-off-hours`, `--sd-calendar-now`, `--sd-calendar-today`, and the i18n keys `core.component.calendar.*` in the five locales.

#### Card

- `behavior: 'static' | 'link' | 'select'` (`SdCardBehavior`): resolves to `select` inside `sd-card-group` and to `static` elsewhere.
  - `link` wraps the card in one `<a class="sd-card__link">`: `RouterLink` from `link` + `queryParams`, or `href` + `target` (`_blank` adds `rel="noopener noreferrer"`); `link` wins over `href` with a dev-mode warning. `(click)` emits after navigation started. A disabled link has no `href`, `aria-disabled="true"` and `tabindex="-1"`; the focus ring is drawn on the card.
  - A group ignores cards whose behavior is not `select`, so a read-only card can sit in a filter group.
- `content: SdCardContent` renders a built-in layout (`{ layout, data }`), checked at compile time per layout; without it the card projects `ng-content` as before.
  - `stat` (`SdCardStatData`): label, value, delta chip, context line, optional icon. `format` is `number` (with `precision`), `compact` (`86,4 triệu` in Vietnamese, `86.4M` elsewhere; `SD_CARD_CONFIGURATION.compactDisplay` overrides), `percent` (a ratio) or `text`, in the active i18n locale. `null` shows `—`; the full number goes into `title` and the accessible name. A `link` stat whose value is `0` renders static.
  - `option` (`SdCardOptionData`, `select` only): icon tile, title, description, badge and a check mark. A single group of option cards becomes `role="radiogroup"` with one tab stop and arrow-key selection; a multiple group uses checkboxes.
  - `entity` (`SdCardEntityData`): avatar (text, image or icon), title, subtitle, badge and up to three meta fields; `sm` is one row.
  - `file` (`SdCardFileData`): thumbnail or a type icon (pdf, sheet, doc, image, other) from the MIME type or extension, a two-line name and "TYPE · size".
  - `shortcut` (`SdCardShortcutData`, `link` only): icon, label, description; `sm` is one row.
  - An invalid behavior for a layout (for example `option` with `link`) logs a dev-mode error and renders static.
- `size: 'md' | 'sm'` (`SdCardSize`); without it a card turns `sm` while the new `SD_CARD_LAYOUT` token reports `compact()`. `sd-page-list` provides it. `option` and `file` stay `md`.
- `loading` (skeleton, `aria-busy`, no activation, same height) and `error` with the `sdRetry` output (Retry never triggers the card behavior); both need `content`.
- `SdCardActionsDirective` (`<ng-template sdCardActions>`): an action area for `entity` (md) and `file`, outside the anchor of a link card; clicks inside it never select or navigate.
- Global classes `sd-card-grid` (auto-fit columns of at least 200px, 12px gap) and `sd-card-grid--sm` (wrapping row, 8px gap).
- i18n keys `core.component.card.{error,retry,delta-unchanged,delta-up,delta-down,loading}` in the five locales.

#### Confirm

- `view?: 'dialog' | 'bottom-sheet'` on every `SdConfirmService` method (`confirm`, `withInput`, `withRadio`, `withSelect`, `withDate`, `withDatetime`) forces the presentation; omitted, it follows the device. Same name and values as the `view` input of `sd-modal`.
- `enableBackdropClose?: boolean` on every method: `true` lets a backdrop click or the Esc key close the prompt (the promise rejects with `'CANCEL'`). Omitted = `false`. When passed, it decides and `disableBackdropClose` is ignored.

#### Kanban

- `option.dataSource.onLoad({ columnId, cursor, pageSize, keyword, signal })` loads each column on its own, with `pageSize` (20) and `loadMore: 'button' | 'auto'`.
  - Per column: three skeleton blocks on the first load, "Show {count} more" or an `IntersectionObserver` feed, first-page and later-page errors with Retry, `sdLoadError({ columnId, error })`, `reload(columnId?)` and `loadMore(columnId)`.
  - `total` and `summary` of the first page set the header count and a summary line under the label (`SdKanbanColumn.summary` without a data source). The count shows "n+" while more pages exist and "–" before a collapsed column first loads; collapsed columns load when expanded.
  - `keyword` reloads the loaded columns after 300ms; a new `option` reloads every column; a new `columns` loads only the new ones. Late results, cards of another column, cards without a title and duplicate ids are dropped (dev-mode warning).
  - An accepted move updates both columns and their totals without calling `onLoad` again. A column without its first page (collapsed and never opened, loading, failed) is not a destination until it loads, and the cards of a column that loads its first page again cannot move until it is back.
- `option.move.droppable({ card, from, to })` runs when a drag starts: refused lanes fade, get `data-blocked` and `aria-disabled`, and refuse the drop ("Can't move to {column}" is announced). The menu disables those destinations and `Alt` + `←` `→` skips them.
- `option.move.onMove` may return `'cancel'`: the card goes back without an error or `sdMoveError`, and "Change cancelled" is announced.
- Card selection: `selectedId` (two-way, back to `null` when the card leaves the data) and `sdSelect`, from a click, tap, `Enter` or `Space`; `Esc` clears it. The selected card has a primary outline and `aria-current="true"`; the card template context has `selected`.
- With `reorder` off the old place of a dragged card stays drawn at 40% instead of a drop slot; the cursor is `grabbing` while dragging.
- E2E hooks: `data-status`, `data-blocked`, `data-summary`, `data-selected`, `data-pending`, `data-movable`, `data-kanban-card-main`, `data-kanban-menu`, `data-skeleton`, `data-load-error`, `data-load-more`, `data-action="retry"`, `data-compact`, and a `data-autoid` on each column.
- i18n keys `core.component.kanban.{load-more,loading,load-error,drop-blocked,cancelled,instructions-column,selected}` in the five locales; Retry and Dismiss use `core.common.retry` and `core.common.dismiss`.

#### Modal

- `enableBackdropClose` input on `sd-modal`: `true` lets a backdrop click or the Esc key close the modal, `false` blocks both. Not passed (`undefined`/`null`), `disableBackdropClose` decides as before; when passed, `enableBackdropClose` decides. A bare attribute means `true`. With `beforeClose`, an allowed backdrop click or Esc still goes through the guard.

#### Query bar

- Inline mode: an **Add condition** box (`core.component.query-bar.add-condition`, `role="combobox"`) at the end of the chips replaces the **+** button and drives the field list (`aria-expanded`, `aria-controls`, `aria-activedescendant`). It opens on a click in the box or on the empty part of the chip row, on typing, ↓ or Alt+↓ — not when Tab only focuses it. Typing filters (accents ignored) and points at the first match; Enter picks it and empties the box; Enter on an empty box with the list closed applies like Search; Escape closes and empties; Backspace on an empty box focuses the last chip, a second Backspace removes it (never a required or pinned chip); a finished chip sends focus back to the box. Disabled when every field is used. Popover mode keeps **+**. `data-autoid` `<autoId>-add-condition`.
- `data-autoid` for the search box (`<autoId>-search`, `-search-clear`), the panels (`-panel-field-picker`, `-panel-chip`, `-panel-saved-filters`) and saved filters (`-saved-filters`, `-saved-filter-<i>`, `-saved-filter-<i>-delete`, `-saved-filters-save`).
- `SdQueryBar.canSaveFilter()` and `isLocked(field)`.
- i18n keys `core.component.query-bar.{saved-filters.heading,saved-filters.deleted,saved-filters.undo,saved-filters.read-error,saved-filters.write-error,search-clear,add-condition,required-min-one,remove-filter}` in the five locales.

#### Scheduler

- `sd-scheduler` (`@sdcorejs/angular/components/scheduler`, `SdScheduler<T, R>`): one row per `SdSchedulerResource<R>` (`id`, `title`, `description`, `group`, `icon`, `avatar`, `workingHours`, `data`), a day on the hour axis or a week or a month on the day axis, for `SdSchedulerEvent<T>` (the calendar event plus `resourceId`).
  - `option.dataSource.onLoad({ from, to, view, resourceIds, signal })` per range; a `resources` array with other ids loads again (the same ids only redraw the rows), an empty one shows the empty state without a load.
  - Resource groups (`group`) that collapse and stay collapsed across ranges; per-resource `workingHours`.
  - `option.create = { creatable?, onCreate }`: sweep on one row, click, tap or `Enter`; the context carries `resource` and `resourceId`.
  - `option.move = { movable?, droppable?, axis?, onMove }`: drag on two axes (row and time), the end handle and `Alt` + arrows (`Alt` + ↑ ↓ to the nearest resource `droppable` allows); `droppable({ event, to, resource })` is checked while dragging and for `move()`; `axis: 'time' | 'resource'` locks one axis. `onMove`, the recurring scope bar, `sdMove`, `sdMoveError` and `move(eventId, to, source)` behave as in `sd-calendar`.
  - Templates: `sdSchedulerEventTemplate`, `sdSchedulerResourceTemplate`, `sdSchedulerEmptyTemplate` and `sdSchedulerCellTemplate` (week and month cells instead of blocks, with `sdCellSelect`).
  - The grid is one tab stop with a cursor (`aria-activedescendant`); compact layout under 600px of host width, 44px targets on a coarse pointer at every width, touch, forced colors and reduced motion. It reuses `SD_CALENDAR_CONFIGURATION` and the `--sd-calendar-*` tokens; the size variables `--sd-scheduler-*` take `px`.
- i18n keys `core.component.scheduler.*` in the five locales.

#### Search field

- The internal search primitive (`sd-search-field`, `ɵSdSearchField`) gets size `xs`: 28px high, padding `0 4px 0 8px`, 6px gap, 13px text, 16px icon, 20px clear button; touch sizes as the other sizes. Used by `sd-query-bar` at `density: 'compact'`.

#### Tab

- `sd-tab-group` `syncQueryParams` (`booleanAttribute`, default `false`): writes the selected tab index to the query param `tab-<autoId>` and selects it again when the link is opened or the param changes. The tab selected when the group opened removes the param; an index on a disabled tab is ignored, and an index past the last tab waits for that tab to render. Needs `autoId`.

#### Table

- `syncQueryParams` (`booleanAttribute`, default `false`): writes quick search, column filters and operators, external filters, sort, page and page size to the query param `table-<autoId>` as compact JSON (`{"q","c","o","e","s","p","z"}`, only what differs from the default; the default state removes the param), and reads them back. Needs `autoId`.
  - A link wins over the cached filters and goes into the first read, so the table reads once; a param changed from outside is applied with one more read; a param that disappears is written back from the current state; malformed values, unknown fields, disabled column filters, operators outside the column's `filter.operator.list` and page sizes outside `paginate.pages` are ignored.
  - `paginate.total: 'unknown'` restores the page size only.
- `filter.queryBar.savedFilters: { key }` (query-bar mode, desktop): turns on the saved filters of the bar, stored in this browser under `sd-query-bar:savedFilters:sd-table:<key>`. A saved filter holds the chips, the AND/OR logic and the search term (not sort, columns or page size); applying one reads once and drops fields the table no longer has. Read from the table option only — `SD_TABLE_CONFIGURATION.filter.queryBar` cannot set it.
- Default operator lists for `string` and `number` columns: a column with `filter.operator.enable` and no `filter.operator.list` falls back to a list built into the library when `SD_TABLE_CONFIGURATION.filter.operator.list` has none for its type. It used to show no operator.
  - `string`: `CONTAIN`, `NOT_CONTAIN`, `EQUAL`, `NOT_EQUAL`, `START_WITH`, `END_WITH`, `NULL`, `NOT_NULL`, preselected `CONTAIN`. `number`: `EQUAL`, `NOT_EQUAL`, `GREATER_THAN`, `GREATER_OR_EQUAL`, `LESS_THAN`, `LESS_OR_EQUAL`, `NULL`, `NOT_NULL`, preselected `EQUAL`. Other column types have no built-in list.
  - The application configuration wins per column type, and an empty array turns the operators of that type off. Columns and applications that declare their own list keep their behavior, including no preselected operator without a `default`.
  - Such columns start showing the operator chip (and the operators in query-bar mode): the backend must support the listed operators, or the application narrows the list.
- Configuration by key, for portals whose modules call different backends: `SD_TABLE_CONFIGURATION` takes one configuration or several (an array in `useValue`, or `multi: true`), each with an optional `key`, like `SD_UPLOAD_FILE_CONFIGURATION` and `SD_PERMISSION_CONFIGURATION`; a table picks one with the new `option.configurationKey`.
  - The keyed configuration is merged field by field over the configuration without a `key` (the portal default), so a module declares only what differs, for example its own `filter.operator.list`. Arrays are replaced as a whole.
  - A missing or unknown `configurationKey` uses the portal default; two configurations with the same `key` throw. Applications that provide a single configuration are unchanged.

#### Timeline

- New entry point `@sdcorejs/angular/components/timeline` with `SdTimeline<T>` (`sd-timeline`).
  - Entries (`SdTimelineItem<T>`: `id`, `at`, `actor`, `icon`, `color`, `source`, `data`) take a body from `content: { layout, data }`: `comment` (framed text clamped to three lines with show more/less, `edited`), `change` (rows "label: old → new" with struck-through old text, dashes for empty values, badges, "+N more changes", `note`) and `event` (`badge`, `note`).
  - Marker: `sd-avatar` for an actor, otherwise the layout icon or `icon` in a neutral or `color` ring; `--sd-timeline-line` colours the connector.
  - `groupBy: 'day' | 'none'` (day headings "Today", "Yesterday", `dd/MM/yyyy` in the zone of `SdDateTimeService`, entries never reordered), `size: 'md' | 'sm'`, `emptyText`, `ariaLabel`, `autoId`, `headingLevel`.
  - `option.dataSource.onLoad({ cursor, pageSize, signal })` with `pageSize` (20) and `loadMore: 'button' | 'auto'`: skeleton, load-more button or `IntersectionObserver` feed, first-load and load-more errors with Retry, `sdLoadError`, `reload()` (aborts the running load) and `loadMore()`.
  - Relative times ("just now", "N min ago") within the last hour of today; `<time datetime>` with a zone title.
  - Templates `sdTimelineItemContent`, `sdTimelineItemActions`, `sdTimelineEmpty`; i18n keys `core.component.timeline.*` in five locales.

#### Tree

- `option.navigation` (default `false`): navigation mode for a tree-detail screen. A row click or Enter opens the node; the open node gets the selected background, a primary icon and `aria-selected`; a ticked checkbox no longer paints the row in this mode.
  - `activeId` (model on the component) holds the open node; `activeChange` and `option.onActivate` fire each time the user opens a node.
  - `reveal(id)` opens every ancestor and scrolls to the node with `scrollTop` without taking focus; lazy trees use the new `tree.onResolvePath`. Setting `activeId` from outside reveals the node; a newer change or a row click aborts the reveal in flight.
  - `expandedIds` (model on the component): when defined it is the source of the open state, both ways.
  - `reloadNode(id)`, `expand(id)`, `collapse(id)`, `focusNode(id)`.
- `count` on tree items: a number after the label, grouped by the active locale and read as "{label}, {count}".
- The row command trigger shows on focus, on the open node and always on touch screens; Shift+F10 or the ContextMenu key opens the menu of the focused row in navigation mode, and closing it returns focus to the row. i18n key `core.component.tree.open-menu`.
- `tree.onSearch` (lazy): `filter(text)` searches on the server (300ms debounce, the previous request is aborted) and shows the merged result paths in place of the tree, with nodes that are only on the way to a match muted. Clearing the text restores the previous open state. Selection made before or during the search is kept.
- The matching part of a label is highlighted while filtering, in static and lazy trees.
- Root states: an empty tree shows `core.component.tree.empty`, a search without a match shows `core.component.tree.no-match`, both inside `role="status"` (with `aria-busy` while the next server search runs); `sdTreeEmptyDef` (`SdTreeEmptyDefDirective`) replaces both with a template that receives `{ searching, text }`.

#### General

- i18n keys `core.common.retry` and `core.common.dismiss` in the five locales, shared by the Retry and Dismiss buttons of `sd-calendar`, `sd-scheduler` and `sd-kanban`.
- i18n keys `core.form.date.invalid-date` ("Ngày không hợp lệ") and `core.form.datetime.invalid-date` ("Ngày giờ không hợp lệ") in the five locales, for text that matches the format of `sd-date` / `sd-datetime` but names a day or a time that does not exist. Custom catalogs fall back to the key until they add them.
- The three `syncQueryParams` inputs share one behavior: the URL is updated with `replaceUrl` (no history entry per change), writes from several components in one turn go out as one navigation, other query params and the fragment are kept, a component whose route is not on screen (a background router tab, a page being left) does not write, and nothing happens without Angular routes. Without `autoId` nothing is synced and a warning is logged once.

### Changed

#### Confirm

- On mobile (`BrowserUtilities.isMobile()`, read once when the service is created — the source `sd-modal` uses) every `SdConfirmService` method opens a Material bottom sheet instead of a dialog. The two actions are full-width, 48px tall and stacked, with the accept button on top. Desktop keeps the dialog unchanged. Pass `view: 'dialog'` to keep the dialog on mobile.
  - The bottom sheet uses the panel class `sd-confirm-bottom-sheet`, takes its accessible name from the title as plain text, and keeps each method's initial focus target.
  - `width` of `confirm()` applies to the dialog only; the bottom sheet is always full-width.

#### Date

- `sd-date` no longer changes its value while a date is being edited, and no longer clears text that is not a date.
  - Text that is not a finished `dd/MM/yyyy` date, including a field that was just emptied, used to put `null` in the form control, `model` and `sdChange` on the first keystroke. The last committed date now stays until the text is a finished date (committed on that keystroke).
  - Leaving the field with unfinished text (`19/1`) or with a day that does not exist (`31/02/2026`) used to empty the field and commit `null`. The text now stays as typed, the committed value does not change, nothing is emitted, and the control carries a `date` error — "Sai định dạng" for unfinished text, the new "Ngày không hợp lệ" for a day that does not exist (raised as soon as it is typed in full) — so the parent form is invalid until the text is corrected. Enter reports the same error and commits nothing.
  - `null` is committed only when the **empty** field is left, on Enter over an empty field, or by the clear button.
  - While an existing date is being edited the form value is no longer `null` and `required` is not reported; it appears once the emptied field is left. Screens that relied on an invalid entry resetting the value to `null` must now check the control's validity. See [date](versions/v19/projects/sdcorejs-angular/forms/date/sd-date.md#typing-behaviour).

#### Datetime

- `sd-datetime` changes `model` / `sdChange` while typing only for a finished datetime: the text must match `dd/MM/yyyy HH:mm` or `dd/MM/yyyy HH:mm:ss` exactly. Before, every keystroke was parsed loosely, so retyping a month emitted January in between (`19/1/2026 10:30`), retyping an hour emitted 01:30, a three-digit year emitted year 202, and emptying the field emitted `null` at once. A field emptied while focused now keeps its value until it is left or Enter is pressed. Shorthand such as `1/2/2027 9:05` is still accepted on blur or Enter. Strings written to the control from code while the field is not focused are read as before. See [datetime](versions/v19/projects/sdcorejs-angular/forms/datetime/sd-datetime.md#typing-behaviour).
- `sd-datetime` reports a datetime that does not exist. Text such as `31/02/2026 10:30`, `29/02/2026 10:30`, `19/11/2026 25:30` or `19/11/2026 10:65` passed the format check on blur / Enter and was left in the field with no error, while the control stayed valid with the old value. It now raises the new "Ngày giờ không hợp lệ" error; the text and the committed value are kept. The `date` error clears as soon as the text becomes a real datetime, without waiting for blur.

#### Kanban

- On a coarse pointer the "⋯" button, Dismiss, Retry and "Show more" are at least 44px high (`--sd-control-height-coarse`, was 40px), as in `sd-calendar` and `sd-scheduler`.
- The card template and the card actions template render inside an `sd-kanban-card-outlet` element (`display: contents`, OnPush) with one context object per card, so a change of the board's own state (a saved move, a selection set through `selectedId`) checks only the cards it concerns. A style that reaches the template's root through a child combinator from `.sd-kanban__card-main` or `.sd-kanban__card-actions` must allow the extra element.
- The live region says "Saving {title}" while `onMove` runs (was "Moving {title}") and "Change cancelled" after `'cancel'`, the words of `sd-calendar`; "{title} moved to {column}, position {position}" keeps its own wording.

#### Pattern

- Drawers of `modules/pattern` open on the current screen instead of as child routes, so opening or closing one no longer changes the URL. Customer detail, create and update and category create and update are rendered with `@if` from a signal of the list; the 360° profile opens the update drawer over itself and shows the saved record.
  - Removed sample routes: `customer/create`, `customer/:id/detail`, `customer/:id/update`, `category/create?parent=`, `category/:id/update`. Only `customer/:id/360` stays a child route of the customer list.
  - Detail and update drawers take the record `id` and load it with `detail(id)` inside the drawer, showing loading and error with `sd-data-state` and a retry button. Detail switches to update by replacing the drawer, never stacking two.
  - The list routes and the profile route declare `canDeactivate: [sdPageFormLeaveGuard]`, so leaving with unsaved changes in a drawer still asks first.
  - `docs/drawer.md` describes the new rules; `docs/list.md`, the pattern README and the `/pattern` catalog follow.
- The score cards of the customer and order lists use `sd-card` with `layout: 'stat'`, `loading` until the counts arrive and automatic `sm` in compact mode; the order revenue tile is a `behavior="static"` card at the end of the group. The `.summary*` styles are gone; the group uses `sd-card-grid`. The compact row is 32px high (was 36px).
- The approval column of the order detail (`approval-steps`) uses `sd-timeline groupBy="none" size="sm"`: "created" with an `add` icon, submit (`send`, primary), approve (`check`, success, "Đã duyệt" badge) and reject (`close`, error, "Từ chối" badge, the reason as the note). It takes the new inputs `createdAt` and `creator`; the `.approval-steps*` styles are gone.
- Decision E14 in the pattern README: a screen that reads a query param of its own subscribes to `ActivatedRoute.queryParamMap` instead of reading the snapshot once (the tab router keeps the component when only the query changes), and table / tab / anchor state shared through links uses `syncQueryParams`. The order create and update pages follow it: they react to `?lines=sd-table` changing without being reopened.

#### Query bar

- The panels (see Changed (BREAKING)) open below the trigger, 4px away, flipping above without room; saved filters end-aligned. Escape, a click outside, Tab out and picking an item close them; focus returns to the trigger or to the `returnFocusTo` of `openField()` (a click on another focusable element keeps focus there). The chip popover commits its value on every way out. Opening a panel closes the other one. No backdrop: a click outside reaches the element under it.
  - Roles: field picker `listbox` (used fields `aria-disabled`), chip popover `dialog` named by the field label, saved filters `menu` (apply, delete and save buttons are `menuitem`). Triggers carry `aria-haspopup`, `aria-expanded`, `aria-controls`.
  - Field picker rows are 40px with 14px text (were 36px / 13px); group headings are 12px, not uppercase. Its find box (popover mode) appears from ten fields (was above eight) and is `sd-search-field` sm, a combobox: the arrows move `aria-activedescendant` while focus stays in it.
  - The find box reads "Tìm kiếm" / "Search" (`core.component.query-bar.find-field`, was "Tìm trường" / "Find field"). The listbox is named by what opens it — `core.component.query-bar.add-filter` in popover mode, `.add-condition` inline — instead of the find box label.
  - `openField()` called again for the chip whose popover is open closes it, as the menu backdrop did.
  - On a screen too short for the chip popover, its body scrolls and the header stays (the frame used to cut the content off).
- Saved filters: rows are an apply button and, beside it, a delete button (shown on hover or focus, always on a coarse pointer), with a heading, a divider and "Lưu bộ lọc hiện tại". Arrow keys move over the apply buttons and Save; → / Tab reach the delete button; Delete deletes. Deleting asks nothing and offers Undo in an `info` toast (back at its old index). Save is disabled when no chip has a value and the search box is empty. Empty, read-error (broken list; bad entries dropped one by one) and write-error states (the list is kept, an `error` toast, no exception text). Dates are read back as `Date`. The storage key is unchanged.
  - `core.component.query-bar.saved-filters.delete` takes `{name}` ("Xoá {name}").
- Required and pinned chips (see Changed (BREAKING)): a missing one is added empty (default operator), first and in field order, without emitting `(apply)`. A required chip with a value cannot be emptied: its operators drop `NULL` / `NOT_NULL` (`sdQueryAllowedOperators` too), a single select is required and not clearable, a multi select keeps its last values with a `required-min-one` line, and cleared text, number, date, date-time and `BETWEEN` values come back when the editor closes, in popover and inline mode. Required chips carry `aria-required="true"`.
- `clearAll()` keeps required chips as they are (pinned chips are emptied, others removed); the clear label does not count them, and with the built-in `clearAll()` the button is disabled when nothing is left to clear.
- With `applyOn: 'commit'`, the built-in clear button applies once after emptying the bar, with the search text applied last as a chip change does; before, a standalone bar kept filtering by the cleared chips because it has no Search button in this mode. A host `onClearAll`, `applyOn: 'search'` and `clearAll()` called from code still apply nothing.
- `onApplyFilter()` drops entries of unknown or disabled fields and keeps the current chip of a required or pinned field unless the saved filter has a value for it.
- The search box is `sd-search-field` (`xs` at compact density, `sm` at comfortable) with a clear button: clear or Escape with text empties it and applies once. The input is named by `searchPlaceholder`, else `core.component.query-bar.search`.

#### Table

- The icon cell of the selection bar uses the primary colours (`--sd-primary-light` / `--sd-primary`) instead of success. The bar now stacks below 600px of its own width instead of below a 600px viewport, so a table in a narrow column or drawer also gets the stacked layout.
- The settings menu of the external filter and the operator menu of the mobile filter page are Action Popovers (`sd-button` + `sd-button-item`) instead of `mat-menu`, with the same entries in the same order; the operator in use has a check. The settings menu uses toggle entries (`checked`): each one shows a check box, says whether its field is shown through `aria-checked`, and the mouse, Enter and Space toggle it without closing the menu, as the old menu did. Its autoIds are listed under Changed (BREAKING). The operator trigger keeps its `data-autoid`, now on the `sd-button` host, so the old selector still matches.
- Query-bar mode: the clear button keeps the values of `required` quick filters and external filters (hidden ones included), like `SdQueryBar.clearAll()`, and is no longer enabled by required values alone. The search box of the bar is `sd-search-field`.
- A required filter left empty is explained in the empty block of the table, where the rows will be, instead of a line under the query bar or the quick search row: that line pushed the table down and back up once the value was chosen. The block shows the filter-required image and "Chọn {label} để xem dữ liệu" (`core.component.query-bar.required`, the titles of the missing filters) in place of `core.component.table.choose-filter-hint`, and in place of "no results" when other filters hold values; the status region reads the same text.
  - Quick search names the missing filters too (it said "Chọn các bộ lọc bắt buộc trước khi tìm kiếm."), hidden ones included, and so does the phone layout, which had no hint.
  - Empty required chips and the disabled keyword input point `aria-describedby` at the new block. The elements `.sd-table-query-bar-hint` and `.sd-quick-search-hint` are gone; E2E tests read `.sd-table-required-hint`.

#### Theme

- The rest outline of box controls is lighter: `--sd-control-border` mixes 60% of `--sd-border-strong` into `--sd-surface` (was 82%). It applies to the outlined form fields (`sd-input`, `sd-select`, `sd-date`, `sd-datetime`, `sd-textarea`, `sd-autocomplete`, …), `sd-entity-picker` and the internal search fields (`sd-select` panel, `sd-table` quick search, `sd-kanban`).
  - Contrast on `surface`: 2.13–2.30:1 in every light preset (default 3.14 → 2.20) and 2.87:1 in dark (was 4.33). The outline stays darker than `--sd-border`, so an empty field still differs from a disabled one. Hover, focus, ring and disabled are unchanged; hover (`--sd-border-strong`) reaches at least 4:1.
  - To keep the 3:1 rest outline, set the previous value at the root:

    ```scss
    :root {
      --sd-control-border: color-mix(in srgb, var(--sd-border-strong) 82%, var(--sd-surface));
    }
    ```

#### Tree

- The root error state no longer shows `error.message`: it shows `core.component.tree.load-error` (now "The list couldn't be loaded.") with an error icon and an `sd-button` Retry. Read the error from `loadError` or `rootError()`.
- The selection bar is the bar of `sd-table` and sits inside the tree host, sticky at the bottom of the nearest scroll area, instead of a floating `sd-quick-action`; the host grows by the height of the bar, so the last row is not covered. Up to two actions are buttons and the rest go under "More" (colour and autoIds under Changed (BREAKING)). The classes `.c-bg-length`, `.c-length`, `.c-message` and `.sd-tree__qa-*` are gone.

### Deprecated

#### Confirm

- `disableBackdropClose` on every `SdConfirmService` method: use `enableBackdropClose` (the opposite meaning). It keeps working while `enableBackdropClose` is not passed.

#### Kanban

- `core.component.kanban.dismiss` is no longer read: Dismiss uses `core.common.dismiss`. The key stays in the five catalogs so a custom catalog that sets it still compiles; move an override to `core.common.dismiss`.

#### Modal

- `disableBackdropClose` on `sd-modal`: use `enableBackdropClose`. It keeps working while `enableBackdropClose` is not passed.

#### Table

- `core.component.table.quick-search.required` is no longer read: the quick search hint uses `core.component.query-bar.required` with the filter titles. The key stays in the five catalogs so a custom catalog that sets it still compiles.

#### Tree

- `SdTree.errorMessage()`: the tree no longer uses it for its own UI.
- `SdTree.selectionActionViews()`, `SdTree.clearSelectionAutoId()` and the `SdTreeSelectionActionView` type: the selection bar builds the autoIds of its buttons itself and the tree no longer reads them. Use `visibleSelectionActions()` for the actions left after `hidden`.

### Removed

#### Query bar

- The internal chip popover drops its `switchPickerMenu` input and `swapField` output, and the internal field picker its `currentKey` input: changing the field of a chip was not offered by the bar (remove the chip and add another). Its i18n key is listed under Changed (BREAKING).

### Fixed

#### Confirm

- Bottom sheets share a dynamic viewport height cap between their Material container and content host; only the content scrolls, with action padding that respects the bottom safe area.

#### Date

- `sd-date`: editing a typed date in the middle of the text (`19/11/2026` → `19/10/2026`) could empty the value when the field lost focus. While the text was being re-formatted the date picker kept reading the unformatted text, so its `change` event reported no date even though the field showed a complete one. The picker now reads the text that is shown.

#### Layout

- The mobile V1 shell uses dynamic viewport height with a `vh` fallback, so its content scrollport follows browser toolbar changes.

#### Modal

- Modal and side-drawer footer safe-area padding also applies in landscape beyond the narrow-layout breakpoint.

#### Query bar

- The × of the popover, inline and inline value chips read "Remove filter" in English in every language and did not say which filter. It is named by the new key `core.component.query-bar.remove-filter` with the field label (`{label}`): "Xoá bộ lọc Trạng thái", "Remove Trạng thái filter".
- Popover mode: the × of a chip was a `span[role=button]` inside the chip's `div[role=button]`, a button nested in a button. It is now a native `<button>` beside the trigger, in a `.c-chip-shell` wrapper, drawn over the end of the pill: the chip keeps its size and look, Space removes too, and `.c-chip` (the trigger) no longer contains `.c-chip-remove`.
  - E2E selectors that look for the × inside the chip must start from the chip host.

    ```diff
    - bar.locator('.c-chip[data-field="name"] .c-chip-remove')
    + bar.locator('sd-query-popover-chip:has(.c-chip[data-field="name"]) .c-chip-remove')
    ```

- The icon-only Search button had a tooltip but no `aria-label`, so it was read as its icon ligature "search". It now carries `core.component.query-bar.search` as `aria-label` too.
- The type label of each field in the field picker (11px) used `--sd-query-bar-text-muted`, 4.2:1 on the light panel of the default theme, under the 4.5:1 of WCAG AA. It uses `--sd-query-bar-text-secondary`: 5.9:1 light, 10.9:1 dark.

#### Scroll

- On a touch screen, `sdScroll` (the scroll area of `sd-table`) only scrolled horizontally after a first tap: `overflow-x` stayed `hidden` until an emulated `mouseover`, which the browser fires after a tap. A device that matches `(hover: none), (any-pointer: coarse)` now gets `overflow-x: auto` from the first render. Laptops with a touch screen match `any-pointer: coarse` and always show the horizontal scrollbar.
- Mouse devices keep the scrollbar hidden at rest. The toggle listens to `mouseenter`/`mouseleave` outside `NgZone` instead of `mouseover`/`mouseout`, so moving across table cells no longer runs change detection, and `overflow-x` is written only when it changes.
- One root service holds a single media query listener for every `sdScroll`. Mouse listeners and a pending `scrollTop()` are removed on destroy, and a new `scrollTop()` replaces a pending one.
- Code that dispatched synthetic `mouseover`/`mouseout` on the host to toggle the scrollbar should call `onMouseOver()`/`onMouseOut()`. Details in `sd-scroll.md`.

#### Select

- On the Angular 22 line, the filter box in the panel of `sd-select` sat 5px below its search icon, so the caret looked misaligned. Angular Material renders the panel as a popover inside `mat-select` there, and the `margin-top: 10px` that `core/form.scss` gives the control of an outline form field also matched the filter input. The rule now skips inputs and textareas inside `.mat-mdc-select-panel`.

#### Table

- Shared filter and sort sheet footer styles preserve bottom and side safe-area padding instead of overriding it with a fixed 16px inset.

- On the phone, the filter sheet and the one-filter chip sheet wrote their copy straight to the filter register on **Áp dụng**, so column `filter.onChange`, `filter.operatorChange` and external `onChange` never ran there. They now run after the write, once per filter whose value changed, like the query bar. Closing without applying calls nothing, an untouched `default` is not a change, external `custom` filters are skipped, and a `time` column edited through the column filter is not called twice.
- The copy is no longer made with `JSON`, so `Date` values in the filters (including `Date` defaults) stay `Date`s instead of turning into ISO strings after **Áp dụng**. Details in `sd-table.md` ("Callbacks on the phone").
- RTL: in the narrow selection bar (also used by `sd-tree`) the × sat in the start corner, next to the icon cell. It now sits at the inline end, and the message keeps its room on that side.

#### Tree

- RTL: child rows were not indented, because the indent was a left padding. The indent, the lines of `showLines`, the count and the row command trigger now use logical sides.
- ← on a leaf did not move to its parent when the leaf counted as open (`defaultExpanded: true`, or `expanded: true` on the item): it tried to close the leaf. A leaf is never open for ← now.
- Lazy trees: a child load still running when the tree reloads (`reload()`, new `items`) no longer opens the node of the new tree with no children once it ends. The chevron does nothing and `expand(id)` resolves `false`; open the node again to load it.

#### Upload file

- The preview pane owns dynamic viewport height in both orientations; its viewer fills the remaining shell space and avoids safe-area edges. Resizing preserves explicit image zoom and pan.

#### General

- Documentation search bounds the dialog at every viewport width and lets the results fill the remaining space, including landscape on phones.

## [3.5] - 2026-11-05

Packages `19.3.5` · `20.3.5` · `21.3.5` · `22.3.5`, validated against `*.3.4`.

> [!IMPORTANT]
> **Before upgrading:** the table query bar (`filter.mode: 'query-bar'`) now edits chips inline on the bar; set `filter.queryBar.editor: 'popover'` (per table or in `SD_TABLE_CONFIGURATION`) to keep the popover chips. The table settings modal gets a **Bộ lọc** tab where users can switch between the filter panel and the query bar; set `filter.modeSelectable: false` to keep `filter.mode` fixed. Default client XLSX export writes untransformed `date`, `datetime` and `time` columns as Excel date/time cells instead of date strings. On phones, table cards get a new frame, the filter drawer becomes a bottom sheet with filter chips, **⋮** (Tools) moves to the top row and pull to refresh replaces Reload; E2E tests that use `-mobile-tool-filter`, `-mobile-tool-sort-<field>` or `-mobile-tool-reload` must use the chips, the sort sheet and the reload button, and tests that use the filter drawer ids `-mobile-filter-ext-<field>`, `-mobile-filter-col-<field>` or `-mobile-filter-def-<field>` must open the filter's page first.

**Highlights**

- Table phone cards from `mobile.template`, filter chips, bottom sheets for filters and sorting, a redesigned Tools sheet, and pull to refresh
- Table settings: a filter tab with a saved choice between the filter panel and query bar, plus inline query-bar chip editing
- Excel export: typed date/time cells and `SdExcelColumn.numFmt` for numeric and date values
- Modal accessibility: dialogs and bottom sheets use their heading as their accessible name

### Changed (BREAKING for consumers)

#### Table

- `filter.queryBar.editor` defaults to `'inline'` (was `'popover'`): each chip's operator and value are edited directly on the bar. A standalone `sd-query-bar` still defaults to `'popover'`.
  - The header filter icon focuses the field's chip, or starts building one when the field has none. Its `aria-haspopup` follows what opens: `menu` with the popover editor; with the inline editor nothing for a field with a chip, else `menu` (operator menu), `listbox` (value picker) or `dialog` (date picker).
  - **Migration:** to keep the previous look, set the editor per table or for every table.

    ```diff
      filter: {
        mode: 'query-bar',
    +   queryBar: { editor: 'popover' },
      },
    ```

- Default client XLSX export now writes untransformed `date`, `datetime` and `time` columns as Excel numeric date/time cells, displayed as `dd/MM/yyyy`, `dd/MM/yyyy HH:mm:ss` and `HH:mm:ss`.
  - **Migration:** code reading these XLSX files must accept numeric/date cells instead of the previous date strings. Existing transforms still take priority; their strings remain text. CSV retains its existing string formats.
  - Configured timezone, column selection, export limits and unknown-total paging are preserved. Invalid values remain blank; valid dates outside 1900–9999 stay formatted text.

- Phone **Tools** sheet: Filter, Sort and Reload are gone (they moved to the chip row, the sort sheet and pull to refresh), so the autoIds `{autoId}-mobile-tool-filter`, `{autoId}-mobile-tool-sort-<field>` and `{autoId}-mobile-tool-reload` no longer exist. `{autoId}-mobile-tools` is now the **⋮** button in the top row (same accessible name), not a labelled button in the footer.
  - **Migration:** open the filters with `{autoId}-mobile-filter` (all) or `{autoId}-mobile-filter-<field>` (one), sort with `{autoId}-mobile-sort`, reload with `{autoId}-mobile-reload` (or pull the card list down).
- Phone filter drawer: the controls no longer sit in one list, so `{autoId}-mobile-filter-ext-<field>`, `{autoId}-mobile-filter-col-<field>`, `{autoId}-mobile-filter-col` and `{autoId}-mobile-filter-def-<field>` no longer exist; `{autoId}-mobile-filter-apply` and `-cancel` keep their names. The `autoId` an external `custom` filter template gets is `{autoId}-mobile-filter-<field>` (was `{autoId}-mobile-filter-ext-<field>`).
  - **Migration:** open a filter's page with `{autoId}-mobile-filter-row-<field>`, then use `{autoId}-mobile-filter-<field>-value` (one box), `-<field>-from` / `-<field>-to` (ranges), `-<field>-option-<n>` (checkboxes), `-<field>-options` (radio list), `-<field>-operator` and `-<field>-search`; **Xong** is `{autoId}-mobile-filter-done`.

### Added

#### Excel

- `SdExcelColumn.numFmt` sets an Excel number format for numeric or `Date` data cells in `SdExcelService.export()`. Strings are never parsed as dates. Omitted or empty formats preserve integer `0` / decimal General defaults; templates, CSV and additional sheets retain their existing behavior.

#### Modal

- `closeOnNavigation` input (default `true`, Material's name): `false` keeps the dialog or sheet open on a browser history change, so the content can handle Back itself.

#### Table

- `mobile.template` builds phone cards without a template: `{ layout?: 'card', data: (item, { index, selected }) => SdTableMobileCardData<T> }` with `title`, `subtitle`, `badge`, `highlight`, `fields` and `maxFields` (default 4, then a "{n} more fields" button), or a `TemplateRef`; `false` keeps the desktop table on phones.
  - Types `SdTableMobileTemplate`, `SdTableMobileData`, `SdTableMobileCardData`, `SdTableMobileDataContext`, `SdTableMobileDataFn`, `SdTableMobileField` and `SdTableMobileText` from `@sdcorejs/angular/components/table`. Fields are `NestedKeyOf<T>` and checked again at run time: an unknown field drops its slot, a badge field without `useBadge` shows as text, an unknown layout draws a card, each with one dev warning per table.
  - Priority: `sdTableRowMobileDef` → `mobile.template` → `autoTemplate` → desktop table. `data` runs again only when the rows are read again, `table.detectChanges()` runs, or the row's index or selection changes; a row whose `data` throws uses the card derived from the columns.

  ```ts
  mobile: {
    rowLabel: row => row.code,
    template: { data: row => ({ title: 'code', subtitle: 'customerName', badge: 'status', highlight: 'total', fields: ['createdAt', 'warehouse'] }) },
  },
  ```

- `SD_TABLE_CONFIGURATION.mobile.autoTemplate` (default `false`): tables without a card body get phone cards derived from their visible columns.
- Phone filter chips under the table search: **Bộ lọc** with the number of active filters, a sort chip, then one chip per filter with the same summary as the query bar chip. A chip opens the sheet of that filter (Clear, Cancel, Apply).
- Phone sort sheet: **Ascending | Descending** and one column, `invisible` and settings-hidden columns included, with **Bỏ sắp xếp**.
- Pull to refresh on the phone card list (with `reload.visible`; the browser's own pull to refresh is held during the pull), and a reload button for keyboards and screen readers that shows when focused.
- New i18n keys `core.component.table.mobile.more-fields`, `show-less`, `filter-open`, `filter-count`, `clear-field`, `search-options`, `date-from`, `date-to`, `done`, `sort-clear`, `sort-asc`, `sort-desc`, `sort-active`, `refresh-pull`, `refresh-release`, `tools-export`, `tools-table`, `export-excel-hint`, `export-csv-hint`, `export-custom-hint`, `exporting`, `config-hint` and `config-custom` in all five languages.
- The settings modal gets a **Bộ lọc** tab next to **Cột**, with one footer for both: Apply stores both tabs, Skip drops both, **Khôi phục mặc định** resets both.
  - **Kiểu lọc:** two radio cards, **Khung bộ lọc** and **Thanh bộ lọc**, to pick the filter mode (hidden with `filter.modeSelectable: false`).
  - **Bộ lọc hiển thị:** one switch row per external filter: shown in the panel, or pinned as a chip on the bar. Required filters are locked; on the bar, a filter the bar cannot show is off and locked, and `queryBar.pinned` locks the list. With the bar picked, a warning says that filters not on the bar still filter by their value.
  - **Thanh bộ lọc** is disabled, with a note naming them, while a `required` external filter cannot go on the bar.
  - The tab shows on desktop when filtering is on and the table has a filter. New i18n keys `core.component.table.config.tab-columns`, `filter-kind`, `mode-default`, `mode-default-hint`, `mode-query-bar`, `mode-query-bar-hint`, `filter-list`, `filters-hint-panel`, `filters-hint-bar`, `filters-hint-pinned`, `filter-required`, `filter-off-bar`, `mode-query-bar-blocked`, `filters-off-bar-warning` and `fixed-hint` in all five languages.
- The filter mode can be a user setting: `TableFilterConfiguration.mode` stores the mode the user picks, next to the inline external filters, and wins over `filter.mode`.
  - `filter.modeSelectable` (default `true`, also in `SD_TABLE_CONFIGURATION.filter`): `false` always uses `filter.mode` and ignores a stored choice.
  - The stored mode turns on the dot of the settings button while it differs from `filter.mode`, and **Khôi phục mặc định** clears it. Mobile still renders the default controls.
  - With `filter.key` the choice survives reloads; without it, it lasts until the table gets a new option object (as `inlineExternal`).

### Changed

#### Layout

- Performance: the account menu's document Escape and outside-pointer listeners are active only while the menu is open; closing or destroying it removes both listeners.

#### Modal

- The dialog or bottom sheet is named by its heading: the default title, or the first heading (`h1`–`h6`, `role="heading"`) of a projected `[sdHeaderLeft]`, instead of the whole header-left cell with its buttons. The name follows a heading that is swapped while the modal is open; a header-left without a heading still names it as a whole.

#### Query bar

- The chip value text moved to the shared `ɵsdQueryChipValueText` / `ɵSdQueryChipLabels`, which the phone table filters use too. The text is unchanged.

#### Select

- Performance: the read-error retry keyboard listener runs outside Angular only while the select panel is open. Closing the panel, replacing the inner select or destroying the component removes it, so closed selects in editable grids do not process document key events.

#### Table

- Phone card frame: the selector sits in a 44px left column (no longer over the top-right border), ⋯ in the top-right corner, and **Chi tiết** is the last line of the card, above the details it opens; the "Chi tiết · ⋯" row is gone. Cards are 12px rounded and 8px apart on a low surface.
- The phone filter side drawer is a bottom sheet with two levels (the list of filters with their summary → the page of one filter), also when a phone shows the desktop table. The list has no ✕ (Cancel closes it). Controls are 44px, a date range has floating **Từ ngày** / **Đến ngày** labels, operators are a text button, values lists are checkboxes with a search box above 8 options. Apply writes every filter and reads once; on the list, Cancel, the scrim, a swipe down and Back drop the edits, and on a page, ←, **Xong**, Escape and Back return to the list. Each open level adds a browser history entry, except when the table sits in a dialog or a sheet. A column hidden through the settings keeps its filter while it still filters.
- Phone footer: only the paginator. **⋮** (Tools) moved to the top row next to the search.
- Phone Tools sheet: the exports are tiles with their file kind (Excel `.xlsx`, CSV `.csv`), which show the progress while an export runs and close the sheet when it is done; the table settings are a row marked **Đã tùy chỉnh** while the table uses a setup of its own. The sheet has a handle and no ✕ like the other phone sheets; its autoIds are unchanged.
- Phone sheets start with focus on their title, so **Bỏ chọn**, **Bỏ sắp xếp** and **Xóa tất cả** look the same when a sheet opens.
- Phone selection bar: the count uses the primary light color (was the success fill) and the bar sits 12px off both screen edges.
- Phone cards scroll with the page: the table is no scroll box of its own (`sd-table--cards`: `height: auto; overflow: visible`) and drops the `sd-page-list` fill mode while it shows cards, so the page scrolls once instead of the cards scrolling in a short box (and inside the page on short screens). The phone footer is at least 48px, so the paginator's touch targets no longer made the table scroll by 2px. `style.maxHeight` still applies.
- `filterRegister.configuration.set()` keeps the fields it is not given (it used to replace the whole filter setup): setting only `inlineExternal` keeps the mode, and `mode: undefined` clears it.
- The **Cố định khi cuộn ngang** and **Rút gọn nội dung dài** options of an open row in the settings modal are rows with the label and a description on the left and an `sd-switch` on the right (were checkboxes); the description no longer pushes the other option out of line.

### Fixed

#### Table

- Apply in the settings modal no longer reads the data again when the column setup did not change, for example when only the **Bộ lọc** tab changed or nothing changed at all; a read in flight keeps going and renders. A column set back to its original value counts as unchanged.
  - A changed column setup (shown, hidden, reordered, renamed, resized, fixed or truncated columns) still reads once, as does **Khôi phục mặc định**; both drop a read in flight.

## [3.4] - 2026-10-30

Packages `19.3.4` · `20.3.4` · `21.3.4` · `22.3.4`, validated against `*.3.3`.

> [!IMPORTANT]
> **Before upgrading:** no public API is removed or renamed. Defaults that change: the table settings modal is a list, and its **Khôi phục mặc định** (was **Mặc định**) also restores the inline external filters; a click on a column resize grip that does not change the width no longer stores a width or calls `config.onResize`. `SD_API_CONFIG`, `SD_CACHE_CONFIG` and `SD_STORAGE_CONFIG` are deprecated: use `SD_API_CONFIGURATION`, `SD_CACHE_CONFIGURATION` and `SD_STORAGE_CONFIGURATION`.

**Highlights**

- Table `filter.mode: 'query-bar'`: one query bar for quick search, external and column filters, with a filter icon in each column header
- Table settings modal: an expandable column list with a find box, keyboard reorder, and a dot on the settings button while custom settings are in use
- Query bar: pinned, required and grouped fields, `applyOn`, `openField()` and a field-picker find box
- Pattern order form: order lines built with `<sd-table>` as well as `<table>`

### Added

#### Pattern

- The order lines can also be built with `<sd-table>`: `/pattern/order/create?lines=sd-table` (and `/pattern/order/:id/update?lines=sd-table`) renders `lines-table-form`, next to the `<table>` of `lines-form`, so the two can be compared.
  - The add button sits in the header of the command column (`sdTableCommandHeaderDef`), deleting a line is a row command, and the line count and total are under the table. Both components share `orderLines()` for the `form.lines` FormArray, the line totals and the unit price of the picked product. The catalog lists the new route and `docs/form.md` shows both.
- `product-select` passes `size`, `hideInlineError` and `inlineError` to `<sd-select>`.

#### Query bar

- Options for a host that owns the chip list (used by the table's query-bar mode); a bar that sets none of them behaves as before.
  - Fields: `pinned` (always on the bar, no remove button, out of the field picker, an empty chip reads “Tất cả”), `required` (empty chip marked invalid with `aria-invalid`, Search disabled, listed by `invalidFields()`), `group` (field-picker headings) and `option.views` on `lazy-values`. A `disabled` field's chip is read-only: it no longer opens its popover, and in inline mode it is not an editable chip.
  - `SdQueryBarOption`: `applyOn: 'search' | 'commit'` (`'commit'` applies every committed chip edit with the search text applied last, and hides the Search button; Enter waits for the required fields), `appearance: 'flush'`, `onClearAll`, `clearDisabled`, `searchPlaceholder`, `invalidHintId`; `showOperatorOnChip` (option and input) also takes `'auto'`.
  - `openField(key, returnFocusTo?)` opens a field's editor from outside the bar; `[sdQueryBarEnd]` projects content after the toolbar.
  - The field picker gets a find box above eight fields (accent-insensitive).
  - Chips show dates as `dd/MM/yyyy` (`dd/MM/yyyy HH:mm`), a range in one year as `01/10 – 31/10/2026`, an open range as “Từ …” / “Đến …”, and the labels of restored `lazy-values` values (looked up once) and of `values` whose `items` is a function.
  - i18n: `core.component.query-bar.all`, `.required`, `.find-field`, `.range.from`, `.range.to`, `.clear`.

#### Table

- `filter.mode: 'query-bar'` (also `SD_TABLE_CONFIGURATION.filter.mode`): one `sd-query-bar` at the top of the table replaces quick search, the external filter section and the column filter row. The filter state, cache, `pagingReq`, `required`, `manualFilter`, `onFilter` and the filter callbacks are unchanged — the same edit sends the same request as the default mode.
  - Visible quick filters and external filters shown inline or `required` are pinned chips; the rest is under `+`, grouped “Bộ lọc” / “Cột”. `filter.queryBar` sets `editor` (`'popover'` / `'inline'`), `pinned` and `exclude`.
  - Each filterable column header gets a filter icon that opens its chip; it stays visible in the primary colour while the column filters.
  - Mobile keeps the default controls. Filters the bar cannot edit (custom templates, `time` columns, date external filters without `GREATER_OR_EQUAL` / `LESS_OR_EQUAL`, …) keep their values and are listed by a dev-mode console warning.
  - The host gets `data-filter-mode="default" | "query-bar"` in both modes.
  - i18n: `core.component.table.query-bar.filters`, `.query-bar.columns`, `core.component.table.filter-by`, `core.component.table.filtering-by`.
  - See `sd-table.md`, “Query bar mode”.
- `TableFilterRegister.value.default()` (optional): the value `remove()` stores, read without writing it.
- The settings button carries a primary dot while the table uses custom settings: stored columns that differ from the option (settings modal or a width dragged on the table) or inline external filters that differ from `defaultShowing`. Columns added to or removed from the option do not count; Restore defaults turns it off; mobile shows none.
  - Uses the `sd-button` indicator with `indicatorLabel` “Đang dùng thiết lập riêng” (`core.component.table.config.customized`).
- Settings modal: columns can be reordered from the keyboard. Focus the handle ⠿, press Space or Enter to pick the row up, ↑ ↓ to move it, Space or Enter to drop it, Escape to cancel. A live region inside the modal reads each step.

### Changed

#### Pattern

- Order form: the fields of an order line use `size="sm"` and `hideInlineError`, and the product, quantity, unit price, line total and delete button share one middle line. An API error on a line, the product included, is an icon with a tooltip on its cell, so the row keeps its height. Required columns get a red `*` after the title.
- The form sections of the order, product and settings screens use `row px-16 pt-16 pb-8`, so fields line up with the 16px section title instead of sitting 8px from the edge.
- The order create page saves with “Tạo đơn hàng” and the update page with “Lưu”, both with the `save` icon.
- The other form screens follow the same save button: product, customer and category create save with “Tạo sản phẩm”, “Tạo khách hàng” and “Tạo danh mục”; their update screens and settings keep “Lưu”. Every save button has the `save` icon.
- Order detail: “Trạng thái” in the drawer and “Trạng thái duyệt” on the page show badges instead of plain text.

#### Query bar

- The number in the clear-all label counts the chips that hold a value, not every chip; with none, the label has no number. The button also gets an `aria-label`.

#### Table

- The columns tab of the settings modal is a list instead of a five-column table. Each row has the handle, the **Hiện** checkbox and a summary (title, fixed and shortened flags, width); the row opens to edit the title (with “Gốc: … · Khôi phục”), the width and the **Cố định khi cuộn ngang** / **Rút gọn nội dung dài** checkboxes. The **Hiện** checkbox is never locked; a hidden column locks its details.
  - Above eight columns, a find box matches the current or original title without accents; reordering is off while searching. “Hiện {shown}/{total} cột” and **Hiện tất cả** sit next to it.
  - Width: a number is stored as `${n}px` and an empty field as `undefined`; a value in another unit is kept as written. It is rounded and kept within the column's px `minWidth` / `maxWidth` on blur and on Apply.
  - Footer: **Khôi phục mặc định** (was **Mặc định**) moves to the left as a text button; **Bỏ qua** is outlined and **Áp dụng** filled, all small. Footer autoIds are unchanged; the find box and **Hiện tất cả** get `-config-find` and `-config-show-all`.
  - Restore defaults also puts the inline external filters back to `defaultShowing`.
  - i18n: new `core.component.table.config.*` keys (`reset`, `find-column`, `shown-count`, `show-all`, `drag-disabled-search`, `width-auto`, `hidden`, `origin`, `restore`, `fixed-label`, `truncate-label`, `truncate-hint`, `customized`, `reorder-*`); `config.drag-hint` has new text. `core.component.table.fixed`, `char-limit` and `core.component.form-builder.default` are kept but no longer used by the modal.
  - See `sd-table.md`, “Settings modal”.
- A click on the column resize grip that does not change the width no longer stores a width or calls `config.onResize`.

### Deprecated

#### API

- `SD_API_CONFIG`; use `SD_API_CONFIGURATION`. This reverses the 1.4 aliasing: `SD_API_CONFIGURATION` is now the name to use and `SD_API_CONFIG` the deprecated one.
  - Both names are the same injection token, so existing `{ provide: SD_API_CONFIG, multi: true }` providers, including those in lazy routes and `loadChildren` modules, keep working unchanged.

  ```diff
  - { provide: SD_API_CONFIG, useClass: OrdersApiConfiguration, multi: true }
  + { provide: SD_API_CONFIGURATION, useClass: OrdersApiConfiguration, multi: true }
  ```

#### Cache

- `SD_CACHE_CONFIG`; use `SD_CACHE_CONFIGURATION`. Both names are the same injection token.

#### Storage

- `SD_STORAGE_CONFIG`; use `SD_STORAGE_CONFIGURATION`. Both names are the same injection token.

### Fixed

#### Page

- The table of contents (`toc`) no longer flickers through the entries in between when you click an entry: the clicked entry stays current while the page scrolls to its section.
  - When the scroll stops, the clicked entry stays current as long as its section is in view, also a section too near the end of the page to reach the top. If you scrolled elsewhere in the meantime, the current entry follows the scroll position again.
  - The end of the scroll is detected without `scrollend` as well, so the table of contents keeps following the scroll in browsers without that event.
- The current entry of the table of contents follows sections that are added, removed or change height without a scroll. Before, it kept its old position in the list: it could mark the wrong entry, or none at all, until the next scroll.

#### Query bar

- A `BETWEEN` chip with both ends empty counts as empty: no “ — ” value, and it no longer counts as active.

#### Table

- The filter of a column under a grouped header (`type: 'children'`) is sent, matched and restored. Before, only top-level `columns` were read: the value was left out of `pagingReq`, ignored by local filtering and sorting, and the column's `filter.default`, cached value and `SD_TABLE_CONFIGURATION.filter.operator` were never applied.
  - `SdConvertToPagingReq` reads leaf columns, so passing `option.columns` by hand now sends child columns too; a grouped header itself sends nothing (it used to send its own field when `rawColumnFilter` held one).
- A `values` column under a grouped header shows the display text of its values and offers its list in the column filter. Before, the table loaded the lists of top-level columns only: the cells (and the export) showed the raw codes, and with `items` as a function the filter list was empty.
- Clearing the filters of a table with a `split-number` or `split-date` column no longer throws `Cannot read properties of undefined (reading 'from')`. Both ends show empty, and typing one end recreates `{ from, to }`.

## [3.3] - 2026-10-29

Packages `19.3.3` · `20.3.3` · `21.3.3` · `22.3.3`, validated against `*.3.2`.

> [!IMPORTANT]
> **Before upgrading:** `SdChip` drops its unused autocomplete path (`onSelect()`, `selectable`, `separatorKeysCodes`), stops exporting `SdRemovableChipPipe`, and `isFocused` becomes a signal. Upload file `upload()` now rejects unless the handler returns one non-empty string ID per file, in order. Defaults that change: chips are added on blur, one-line table rows are 36px, upload previews are 72px, and `<sd-table>` no longer covers itself with a dark overlay while loading (skeleton rows, or a progress bar after 300 ms); apps that styled `.c-loading` or `.lds-ring` inside the table must drop those overrides.

**Highlights**

- Pattern screens in `@sdcorejs/angular/modules/pattern`
- `<sd-page-list>`, `<sd-page-detail>` and `<sd-page-form>`, with a page table of contents and a leave guard
- Chip limits, paste, validation and clear-all
- Tab router keyboard support, context menu and unsaved-tab dot
- Upload file dark viewer and `variant="inline"`
- Table loading without an overlay: skeleton rows, a delayed progress bar over dimmed rows, and an announced result

### Changed (BREAKING for consumers)

#### Chip

- The unused autocomplete path is gone — `onSelect()`, `selectable`, `separatorKeysCodes` and the `MatAutocompleteModule` / `MatProgressSpinnerModule` imports.
  - The template never rendered an autocomplete, so only code that called `onSelect()` itself is affected; add the value through `[(model)]`.
- `SdRemovableChipPipe` (`sdRemovableChip`) is no longer exported from `@sdcorejs/angular/forms/chip`; `<sd-chip>` stopped using it. Apply the `removable` value yourself.
- `isFocused` is a signal (read `isFocused()`), and `SdChip` no longer has `ngAfterViewInit()` / `ngOnDestroy()`.

  ```diff
  - chip.onSelect(event);
  + model = [...model, event.option.value];

  - @let canRemove = item | sdRemovableChip: removable;
  + @let canRemove = typeof removable === 'function' ? removable(item) : removable;

  - if (chip.isFocused) { … }
  + if (chip.isFocused()) { … }
  ```

#### Upload file

- `upload()` rejects with an `Error` when the `upload` handler does not return exactly one non-empty string ID per file it received, in the same order (a non-array, too few or too many IDs, an empty or non-string ID).
  - It used to drop from `model`, without an error, the local files it got no ID for. `model` and the cache keep the local files, so the call can be retried. The handler also receives each distinct local file once: a file that appears twice in `model` is uploaded once and both positions get its ID.

  ```diff
    upload: async files => {
      const res = await api.upload(files);
  -   return res.ids.filter(Boolean);
  +   if (res.ids.length !== files.length) throw new Error('Upload returned no ID for some files');
  +   return res.ids.map(String); // one ID per file, in the order of `files`
    },
  ```

### Added

#### Badge

- `SdBadgeData` (`{ title, type, color, icon, label, tooltip }`) is exported from `@sdcorejs/angular/components/badge`.
  - `useBadge` of `<sd-table>` columns returns it, so a cell badge can show the `label` of `type: 'pair'` and a `tooltip`. The column `tooltip` still wins when both are set. Objects of the old `{ type, color, icon, title }` shape still type-check.

#### Chip

- `minCount` / `maxCount` replace `min` / `max`. `maxCount` also stops adding once reached: an `n/max` counter shows under the field, the placeholder says “Đã đủ {max} giá trị”, and typing or pasting more is announced instead of added.
- `addOnBlur` (default `true`) turns the typed text into a chip when the field loses focus.
- `separators` (default `['Enter', ',']`) sets the keys that commit the typed text, compared with `KeyboardEvent.key`.
  - Pasting a list that holds a separator, a new line or a tab adds every value in one change, skips duplicates, keeps refused values in the input and announces the result (“Đã thêm 3 · bỏ 1 trùng”).
- `chipTransform(raw)` normalises typed and pasted text before it is compared and stored (default trim; `null` drops it).
  - `chipValidator(value)` refuses a value with an i18n key or a message: the value does not become a chip, its text stays in the input and the message shows under the field.
- `clearable` (default `false`) shows a clear-all button like `<sd-date>`, reachable by keyboard and always visible on touch screens. It removes every chip `removable` allows in one change and keeps the locked ones.
- `maxVisible` folds the chips past that number into a “+N” button while the field is not focused; `2` suits `<sd-table>` cells. Chip text stops at 240px with an ellipsis and a tooltip.
- A duplicate highlights the chip it repeats for 1.4s and is announced, and Backspace / Delete on a locked chip announces “Không xoá được”, through a polite live region.
  - New keys `core.form.chip.placeholder`, `locked`, `duplicate`, `full`, `added`, `skipped`, `more`, `clear` in the five locales, and the component token `--sd-chip-duplicate-bg`.

#### Page

- `<sd-page-detail>` and `<sd-page-form>` are selectors of the same `SdPageComponent`; only the default `width` changes (`wide` and `medium`; `sd-page` stays `full`).
  - `aside="start"` puts the aside column before the body (the default `end` keeps it after). `toc` on a page lists the titled top-level `<sd-section>`s of the body, including those of child components, in DOM order as a table of contents in the aside column, scrolls to a section on click and marks the current one; it is hidden below 1200px of viewport. `sdPageFormLeaveGuard` (a `CanDeactivateFn`) asks with the Core confirm dialog before leaving a page with unsaved changes. New keys `core.module.layout.page.toc` and `core.module.layout.page.leave.{title,message,stay,leave}`.
- `<sd-page>` gains `backLink` (a ← link before the title, URL or router commands), `[badges]` (at most two `SdBadgeData` next to the title, `round` by default) and `width` (`full` · `wide` 1200px · `medium` 960px · `narrow` 720px).
  - New slots: `[sdSubheader]` under the header row, `[sdAside]` as a 320px sticky column that moves under the body below 1200px, and `[sdFooterLeft]` / `[sdFooterRight]` in a footer pinned to the bottom and hidden while empty. `[sdHeaderLeft]` / `[sdHeaderRight]` are aliases of `[headerLeft]` / `[headerRight]`. New keys `core.common.back` and `core.module.layout.page.actions`, new component tokens `--sd-page-divider`, `--sd-page-back-fg` and `--sd-page-back-hover-bg`, and a new doc `sd-page.md` with its showcase page. A page that uses none of these renders the same header and body as before.

#### Page list

- `<sd-page-list>` (`SdPageList`, `@sdcorejs/angular/modules/layout`) for list screens with an `sd-table`.
  - The body fits the viewport, the main table (the last direct `sd-table`, or an `[sdPageListMain]` wrapper) takes the space left, and the paginator stays visible and still while rows, page size and read states change; the data area keeps room for the header and 5 rows, and only then does the page body scroll. On a viewport lower than 720px `compact()` is on (turn it off with `[autoCompact]="false"`): the main table's external filter starts collapsed and features can fold their summary. The detail is a child route rendered by the list: `detail="page"` hides the list and restores its scroll and focus on the way back, also when one child route replaces another (detail → update); `detail="drawer"` keeps it on screen; `detail="none"` renders no outlet, for a screen that places the child route itself (list and detail side by side). `SD_PAGE_LIST` gives the content `compact`, `childActive` and `detail`. Live screen `/pattern/order` and Playwright suite `showcase/e2e/page-list.e2e.ts` (E1 at 1440×960, 1440×800, 1280×768, 1440×650).

#### Pattern

- New entry point `@sdcorejs/angular/modules/pattern` with sample screens by entity that a host app mounts: `SD_PATTERN_ROUTES` (`product`, `customer`, `order`, `approval`, `category`, `import`, `partner/create`, `settings` and an index page) and `provideSdPatterns({ mockApi, apiBaseUrl, latencyMs, storage, forbiddenUrl })`.
  - The routes get their own `HttpClient` with a mock API over seeded data kept in `sessionStorage` (the blueprint list request, field errors on 400/409, bulk actions with a result per record), sample roles over `PATTERN_<ENTITY>_<R|C|U|D>_<ACTION>` permission codes, and a toolbar that switches the role, the latency and a simulated failure (500, timeout, 404, 403), resets the data and shows the source of the screen. Each pattern has a doc in `modules/pattern/docs/` — list, detail, form, flow, drawer, split, select, relation, header actions, states — whose code blocks are extracted from `features/` by `npm run pattern:docs`, and `modules/pattern/README.md` picks the pattern for a screen. The package ships the `features/` source, the docs and the README, so an app reads them under `node_modules/@sdcorejs/angular/modules/pattern/`. The showcase mounts it at `/pattern`; Playwright suites in `showcase/e2e/pattern/`.

#### Section

- `SD_SECTION_REGISTRY` and `SdSectionRegistry` (`@sdcorejs/angular/components/section`). A top-level `<sd-section>` registers with the nearest registry, so a page's table of contents also lists the sections that child components render.

#### Splitter

- The `SdSplitterOption` type is exported from `@sdcorejs/angular/components/splitter`.

#### Tab router

- The tab bar works from the keyboard as a WAI-ARIA tablist with one tab stop (roving tabindex): ←/→ move focus (wrapping), Home/End go to the first/last tab, Enter/Space open the focused tab, Delete closes it.
  - Focus coming back into the bar lands on the open tab, and when the focused tab closes, focus moves to the tab on its right (on its left at the end).
- A right-click menu on a tab, also opened with Shift+F10 or the Menu key, with “Đóng tab” and “Đóng các tab khác”.
  - New `SdTabRouterService.closeOthers(tab?)` closes every other tab after asking each `beforeClose` in turn; tabs that refuse stay, and the kept tab opens when the open tab was closed. New key `core.component.tab-router.close-others` in the five locales.
- While a tab is dragged it floats with a shadow and four 8px corners over a `--sd-primary` 12% drop spot, and the other tabs slide aside (no motion under `prefers-reduced-motion`).
- `SdTabInfo.dirty` shows an 8px dot where the close button of the tab is; on hover or keyboard focus it turns into the close button, and the open tab keeps the dot until hover.
  - Screen readers hear “Chưa lưu” (new key `core.component.tab-router.unsaved` in the five locales). Send it through `tabInfoChanges`, from the same state as `beforeClose`.
- `syncBrowserTitle` on `<sd-tab-router-outlet>` (default `false`) sets the browser title to “{tab name} – {app name}”, with “● ” in front while the tab is dirty.
  - The app name is the title when the outlet starts; turning the input off, `disabled` or destroying the outlet gives it back.

#### Table

- `reloadFirstPage()` reads the first page again with the current filters, for a condition outside the table (a status tab, a score card); `reload()` keeps the current page.
- `SD_TABLE_LAYOUT` lets a page frame put one table in fill mode (`sd-table--fill`): it takes the height left in a flex column, keeps the header and five rows, and gives the footer at least 48px.
  - `filter.externalFilterCollapsed` sets the initial collapsed state of the external filter.
- `option.loading` and `SD_TABLE_CONFIGURATION.loading` (`SdTableOptionLoading`, merged field by field, option first) tune the loading layer: `skeleton` (default `true`), `skeletonRows` (5, or enough to fill a fixed-height table; 1–20), `showDelay` (300 ms), `minDuration` (400 ms) and `dim` (`true`).
  - The host attribute `data-loading-view` is `none`, `skeleton` or `refresh`; `data-loading` keeps following `loading()` at once.
  - New i18n keys `core.component.table.loaded` (“Đã tải xong {count} dòng”), `core.component.table.loaded-one` and `core.component.table.tree-toggle` (“Mở/đóng dòng con”) in the five locales.

#### Theme

- The component tokens `--sd-chip-locked-bg` and `--sd-chip-more-hover-bg`, shared by `<sd-chip>` and `<sd-chip-calendar>`. `--sd-chip-calendar-chip-locked-bg` and `--sd-chip-calendar-more-hover-bg` keep their names and now default to them.
- Component tokens `--sd-table-skeleton-bg`, `--sd-table-skeleton-highlight` and `--sd-table-progress-track` for the table loading layer, one `color-mix()` expression for light and dark.
- Component tokens `--sd-upload-file-viewer-*` (bg, fg, fg-muted, divider, control-bg, thumb-bg, accent, on-accent, error, ext-pdf / -word / -excel) for the dark viewer, and `--sd-upload-file-scrim` / `--sd-upload-file-empty-text` for the field.
  - New i18n keys `core.component.upload-file.viewer.*`, `retry`, `add-image`, `upload-tile`, `drop-hint`, `choose-file`, `drop-to-upload`, `remove-named` and `no-files` in the five locales.

#### Unsaved changes

- `registerSdUnsavedChangesForm(..., { dirty: 'value' })` counts the form as changed only while its value differs from the last saved value, also for fields that write a user edit without marking their control dirty (`<sd-input-number>`, `<sd-date>`, pickers).
  - A control added later, such as a Core field registering itself, starts from the value it holds once its model is in. The saved value is taken again on `save()`, `reset()`, `discard()`, when the form or a control is marked pristine, and on `markPristine()`, which in this mode keeps reporting later edits. The default `'control'` keeps the form's `dirty` flag. `confirmLeave({ adapter })` asks with that adapter for one prompt instead of `SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER`.

#### Upload file

- `variant="inline"` — one 32px line for `<sd-table>` cells and dense lists: a 32px upload tile, 32px images, document chips (at most 140px) and `+N` for the rest (`maxOfImage` items show), “Chưa có tệp” when empty, 16px remove badges, a primary tint while files are dragged over, and the required error as an error border around the tile.
  - No label, description, counter or reordering. `variant` defaults to `default`.

### Changed

#### Chip

- Leaving the field now adds the typed text as a chip (`addOnBlur` defaults to `true`). It used to drop the text, and so did focusing the input again. For the old behaviour set `[addOnBlur]="false"`.
- The placeholder no longer repeats the label; without `placeholder` it is “Nhập rồi nhấn Enter”.
- With `[addable]="false"` the input is read-only and out of the Tab order instead of accepting text that was then thrown away.
- `onClear()` keeps the chips `removable` keeps and emits nothing when no chip goes.
- Chips look like those of `<sd-chip-calendar>`, through one SCSS mixin (`sd-chip-row()` in `core/form.scss`): 20 / 24 / 28px chips centred in a 32 / 40 / 48px field at `sm` / `md` / `lg` (`size="lg"` had no style), a 6px radius, a 1px `--sd-border` outline on `--sd-surface`, tabular digits, 4px between chips, and a square clear-all button of 24 / 28 / 32px.
  - The `md` field is no longer taller than other controls (its chips sat 10px lower). The typing area wraps to a new line only when less than 80px is left (Material kept 150px), and while chips are folded into “+N” it only fills the rest of the line and shows no placeholder, so a table cell stays one line.
- A chip that `removable` keeps has the locked background (`--sd-chip-locked-bg`), a lock icon whose tooltip says “Không xoá được”, and an accessible name that ends with “, Không xoá được”. It used to differ only by the missing ✕.

#### Chip calendar

- The field and chip styles moved to the shared mixin, with no visible change except the clear-button icon below.

#### Form generic

- Chip fields pass `validation.maxItems` as `maxCount`.

#### Page

- The header of `<sd-page>` is a `<header class="c-page-header bg-white">` instead of a `<div>`, and its `title` renders in an `<h1 class="T20M">` instead of a `<div class="T20M">`, with its margin reset, so the page has one main heading.
  - Pages that project `[headerLeft]` are not affected. `SdPageComponent` now uses `OnPush`.

#### Tab router

- A tab is a `role="tab"` element without `href` instead of an `<a href>` (selector `.tab-router__item` is unchanged), with `aria-selected` and `aria-controls`; panes are `role="tabpanel"`.
  - With the link, CDK drag cancelled the mouse-down of the natively draggable anchor, so clicking a tab did not focus it. The browser no longer offers “Open link in new tab” on a tab; the bar menu takes its place. The close button is out of the Tab order (`tabindex="-1"`); the keyboard closes a tab with Delete.
- `tabs` of `<sd-tab-router-nav>` is a `model`. Dropping a dragged tab emits a reordered copy through `tabsChange`, which the outlet binds two-way, instead of reordering the outlet array in place; a tab dropped where it started emits nothing.

#### Table

- The page-size dropdown of the paginator looks like `<sd-select>`: 14px text and a `keyboard_arrow_down` chevron instead of Material's 12px text and triangle, centred in a 32px field, and its list opens in the `<sd-select>` panel (rounded, bordered, 36px options). Same for the pager of `paginate.total: 'unknown'`.
- A one-line row is 36px high instead of Material's 52px (`--mat-table-row-item-container-height: 36px` on `<sd-table>`), as the table's dense design intended.
  - Rows with longer text or buttons still grow. A screen that relied on 52px rows can set the token back with a selector more specific than the component's own, for example `.orders sd-table { --mat-table-row-item-container-height: 52px; }`.
- Loading no longer covers the table with a dark overlay and a 100px spinner (which also blocked the header, filters and scrollbars, and stopped 56px above the bottom whatever the footer). The header, filters, sort, paginator and scrolling stay usable, and the keyboard is never blocked.
  - No rows yet (first read, after an empty result or an error, before the configuration is ready): skeleton rows under the real header at once, aligned with the columns; mobile cards show up to 3 skeleton cards.
  - Rows on screen: they stay; a read longer than 300 ms dims the table body to 55% (pointer input off, buttons in cells included) and shows a 2px progress bar under the last header row, kept at least 400 ms. Faster reads show nothing.
  - A hidden status region (`.sd-table-live`) reads “Đang tải dữ liệu bảng” when that layer shows for a running read and “Đã tải xong {count} dòng” (rows on screen, expanded tree rows included) when the read ends; the overlay's own status role is gone.
  - The same region reads the title of the empty block (“Không có kết quả phù hợp”, “Vui lòng chọn bộ lọc để bắt đầu” or “Chưa có dữ liệu”) when a read ends without rows, fast reads included, also under a custom `sdDataStateTemplate`. The empty block itself loses `role="status"` / `aria-live`: its text was inserted together with the role, which screen readers often skip.
  - A tree toggle or expand button that is loading stays in place, so keyboard focus no longer falls back to the page and the row keeps its height: the tree chevron becomes a 16px spinner (`aria-busy`, `aria-disabled`), the expand `sd-button` shows its own loading spinner (`aria-busy` on `<sd-button>`). Mobile tree and expand buttons swap `hourglass_empty` for the 16px spinner.
- A failed local read shows the same `sd-data-state` error block as a server table (title, message, “Thử lại” calling `reload()`, `sdDataStateTemplate`) instead of a line of text and a “Tải lại” button. The warning toast stays.

#### Upload file

- File sizes read `{n} KB` below 1 MB (whole kilobytes, rounded up) and `{n} MB` with one decimal from 1 MB, in the number format of the current language (`2,4 MB`); a document row shows `{EXT} · {size}`. Sizes used to be always `fileSize / 1024` KB.
- File-type icons cover the 51 SVGs of the set (pdf, doc/docx, xls/xlsx, ppt/pptx, csv, zip, txt, mp4, …, `jpeg` → jpg, `tif` → tiff), the generic file icon for the rest, through one internal icon component shared by the field and the popup; the bundle no longer inlines the SVGs three times.
- The preview popup is a dark viewer (CDK `Dialog`, `min(1200px, 100vw − 48px)` × `100vh − 48px`, full screen at ≤ 600px): a top bar with the file name, `{EXT} · {size}` and the position (`3 / 7`), zoom (fit, 50–400%), rotate, download and open in a new tab for images, download and open in a new tab for other files; a stage that shows a PDF inline in an `<iframe>`, a loading state after 150ms and an error state with Retry; previous / next buttons that stop at the ends instead of wrapping; and an 88px filmstrip. ←/→, `+`/`=`/`-`/`0` and Esc work from the keyboard; focus moves to the stage and back to the opener.
  - It used to be an `sd-modal` with a fixed “Xem ảnh” title, a vertical thumbnail rail and no toolbar.
- `previewWidth` / `previewHeight` default to `72px` (they were `50px`). Bind `previewWidth="50px" previewHeight="50px"` to keep the old size, or use `variant="inline"` in table cells.
- The field follows the new design (variant `default`): the label with a `{n} / {max}` counter right after it; a wrapping image grid whose first tile is the upload tile (“Thêm ảnh” / “Tải lên”, dashed `--sd-border-strong`, tinted while files are dragged over the field); image tiles that open the popup at that image (no zoom icon or dark overlay) with a scrim and a 20px remove badge on hover or focus (always under `pointer: coarse`); a full-width drop zone for `type="document"`; 52px document rows (icon, name, `{EXT} · {size}`, download) whose click opens the popup at that file instead of downloading it; a read-only grid whose last tile is covered by `+N`; and the required error as an icon and 12px text like other fields.
- A file refused when picked or dropped (wrong extension, too large, not an image, image size) stays in the list with its reason, outside the value, until removed; the valid files of the same pick are still added (one invalid file used to drop the whole pick).
  - Only “too many files” still uses a toast. The file dialog filters by `extensions` (`accept`) and no longer refuses files itself.
- While `upload()` runs, its files show as uploading (spinner on an image, “Đang tải tệp lên…”, a cancel button and an indeterminate bar on a row); when it fails they show as failed with Retry, which calls `upload()` again. `upload()` still rejects.
- Drag listeners are host listeners that Angular removes on destroy, and react only while files are dragged.

### Deprecated

#### Chip

- `min` / `max`; use `minCount` / `maxCount`. Both still work, the new name wins when both are set, and each instance warns once in dev mode.

#### Upload file

- `selectedFile`, `onSelect()` and `onSelectKeydown()` — a tap on a tile opens the popup and the remove badge is always shown on touch screens. They are no longer used.

### Removed

#### Tab router

- The component token `--sd-tab-router-badge-bg`, deprecated in 3.2.
  - Its only reader filled the icon of the old tab, which had not been rendered since the tabs moved to `sd-badge`, so no tab used it. Code that set or read it can drop it. `--sd-tab-router-item-muted-bg` stays deprecated.

#### Table

- The internal loading markup and its styles: the `.c-loading` overlay with its `<mat-spinner>`, `.lds-ring`, `@keyframes lds-ring` and `.sd-tree-spinner`.
  - They were never public API, but an app may have restyled them with `::ng-deep`; those rules now match nothing. Use `option.loading`, `--sd-table-loading-dim` and the `--sd-table-skeleton-*` / `--sd-table-progress-track` tokens instead.

#### Upload file

- The unused `thumbnailPosition` and `title` fields of the internal preview component (`<preview>`), and its `modal` reference.

### Fixed

#### Badge

- The title of an `md` round, solid or tag badge, counters included, sits 1px lower, in the middle of the badge.
  - With Roboto at 13px the baseline of the 18px line falls on a half pixel, so digits and capitals were drawn 0.5–1.6px above the middle, depending on the badge's position and the screen scale. `sm`, `lg`, `pair` and a tag with a description are unchanged.

#### Chip

- `removable` now applies on every removal path.
  - A predicate used to reach `mat-chip-row` as a function, which is always truthy, so Backspace / Delete on a chip (or Backspace twice from the empty input) removed a chip the predicate kept; each chip now gets its own boolean and `onRemove` checks it again.
- Every model item except `null`, `undefined` and `''` is a chip, so `0` shows (it was counted but hidden). Chips are tracked by value, so removing one no longer rebuilds the chips after it and moves focus.
- A typed value that equals an existing chip as a string is a duplicate: a model `[1, 2]` plus a typed “1” stays `[1, 2]`.
- Setting `model` to `null` or `undefined` clears the chips and sets `formControl` to `[]`. The control used to keep the old array and send it on submit.
- One rule decides when the error shows — invalid, and touched or the parent `NgForm` / `FormGroupDirective` submitted — for the red outline, `<mat-error>`, the `hideInlineError` icon and `aria-invalid`.
  - A submit without touching the field used to show a red outline without a message, a field that was only dirty turned red, and the input carried `aria-invalid="true"` before any interaction.
- The ✕ button of a chip is named “Xoá {value}” (`core.form.chip.remove`, in the five locales) and uses the `close` icon; it was hidden from assistive technology.
- The wrapper around the field is layout only.
  - It used to sit in the Tab order with no role or name, disabled included; with `sdViewDef` the face itself is now a `role="button"` that Enter or Space opens, and it leaves the Tab order when disabled.
- With `hideInlineError`, the hidden error text has an id and the input points `aria-describedby` at it.
- Leaving the field no longer rewrites its value.
  - `mat-chip-grid`, bound to the control as its value accessor, wrote the text of the rendered chips into the control after every blur: number items became strings without a `modelChange`, and a form reset made while the input had focus was undone. The grid now has a control of its own, and the field is marked touched when focus leaves it (moving between the input and its chips does not count).
- In a field narrower than a chip, the chip text is cut with “…” and the ✕ or the lock stays inside the chip.
  - The text used to keep its width (up to 240px) while the chip shrank to the field, so the ✕ or the lock was pushed past the chip's edge, and past the field's edge in a narrow one. Chips that fit are unchanged.

#### Chip calendar

- The clear button icon is 18 / 20px at `md` / `lg`, as designed. A shared `.sd-clear-btn sd-icon` rule forced 16px.

#### Forms

- A user edit now marks the control of the parent form dirty before writing its value, as Angular's value accessors do, so `form.dirty` and the default `'control'` mode of `registerSdUnsavedChangesForm` see it.
  - Before, the control stayed pristine for a number typed into `<sd-input-number>`, the clear button of `<sd-input>`, `<sd-select>`, `<sd-date>`, `<sd-datetime>` and `<sd-autocomplete>`, a masked `<sd-input>`, select-all and the virtual list of `<sd-select>`, a day picked in `<sd-date>` or `<sd-datetime>`, an option chosen in `<sd-autocomplete>`, chips added or removed in `<sd-chip>` and `<sd-chip-calendar>`, and `<sd-date-range>`; leaving a page after such an edit did not ask. Blurring an empty `<sd-input-number>` still leaves it pristine.

#### Input number, Textarea

- An `[inlineError]` set while the field is already touched — the field error of a save the API rejected — shows its message, `data-invalid` and `aria-invalid` (and the red outline of `<sd-input-number>`) at once.
  - It stayed hidden until the value changed, because the validator was installed without a control event.

#### Section

- Clicking the header of a collapsible `<sd-section>` placed inside a focusable element collapses it again.
  - The click was ignored whenever any ancestor had a `tabindex`, so the external filter header of `<sd-table>` (whose host has `tabindex="0"`) only toggled from its chevron button. Clicks on actions inside the header still do not toggle.

#### Select

- With an async `items` loader, the selected value shows its label once a `SEARCH` result contains it, also when the `VALUE` request returned nothing or failed: `selectedItems`, the trigger, custom selected templates, the read-only and inline views and the tooltip update together, also with `virtualScroll`, without `modelChange`, `sdChange` or `sdSelection`.
  - A retry updates them the same way. A response for a replaced loader, `cacheChecksum`, field mapping, search text or selection — such as the ward list after the province changed — no longer sets the label.

#### Select, Autocomplete

- The `sdItemDef` template context has `$implicit` as well as `item`, so `<ng-template sdItemDef let-option>` gets the item; it used to be `undefined` and the template threw. `let-item="item"` keeps working.

#### Side drawer

- Opening a drawer focuses its close button (X) also when `[sdHeaderRight]` holds actions, which come before X in the tab order. It used to focus the first of them, such as a Delete icon, where an Enter started the deletion prompt.

#### Tab router

- Navigations that finish one after another while an earlier tab is still being activated (for example while the outlet loads an NgModule lazy route) each open their own tab.
  - The outlet read the router state when the queued activation ran, so the tab of an earlier URL got the component, route and name of the later one; it now captures the route when `NavigationEnd` is emitted.
- The tab being dragged keeps its rounded shadow on all four corners.
  - CDK opens the drag preview as a popover, whose default style has `overflow: auto`, so the shadow was clipped to the square host and showed only as grey patches outside the rounded corners. The preview host now has `overflow: visible`.

#### Table

- The desktop tree toggle has an accessible name (“Mở/đóng dòng con”) and `aria-expanded`, like the mobile one; screen readers announced it as an unnamed button.

#### Upload file

- A `details` response that arrives after `model` changed no longer replaces the preview or emits `filesChanged`, and the `FileReader`s of a replaced preview are aborted.
  - `upload()` reads the local files from `model` instead of the preview, so a file whose preview is still loading is uploaded, server IDs and URLs without metadata stay in `model`, and a missing handler keeps the local files. The returned IDs replace the local keys in the latest `model`: files removed, reordered or added while the upload ran keep that change. Concurrent calls share one upload. Each control keeps its own picked files, so uploading the same file from another control no longer loses this control's pending file. A pick that finishes its checks (resize, image validation) after `model` changed adds its files to the current value and checks `max` again; it used to write back the value from before, which replaced the IDs of an upload that finished meanwhile with stale keys. After destruction, no callback updates `model`.
- Ppt and pptx files show their own icons (they showed the xls / xlsx ones). `SdUploadFileDetail.size` is documented in bytes, as the component always read it (the JSDoc said MB).
- The download button of the popup is labelled “Tải xuống”; it used the upload key (“Tải file”). The thumbnail rail followed the current file only by looking up ids that were never set; the filmstrip now scrolls to it.
- Dragging an image to reorder moves it among the image positions of `model` only; the index of the image group used to be applied to the mixed array of images and documents. Documents can be reordered too.
- The remove badge is no longer clipped (the field had `overflow-y: hidden` and the badge sat at −8px of a 3px margin).

## [3.2] - 2026-10-23

Packages `19.3.2` · `20.3.2` · `21.3.2` · `22.3.2`, validated against `*.3.1`.

> [!IMPORTANT]
> **Before upgrading:** custom i18n catalogs need new keys, the CKEditor-specific editor API is gone, exhaustive switches over `SdFormGenericField['type']` and the sidebar `version` need new cases, and the server payload changes for `NULL` / `NOT_NULL` and `split-number` table filters.

**Highlights**

- Design handoff waves 1–3: control tokens and box controls, operator chip in the form controls, select panel, checkbox and radio, segmented, kanban, badge, badge picker, avatar status and group, tab bar with scrolling and a tab list
- Sidebar V4 with the context switcher and the `graphite` preset
- The generic CRUD module
- Form-generic static elements and buttons
- A fixed app time zone
- Unknown-total table pagination
- The Tiptap editor engine
- `sd-chip-calendar` limits and popup

### Changed (BREAKING for consumers)

#### Chip calendar

- The `removable` predicate receives the normalised `'yyyy/MM/dd'` day instead of the raw model item, and after the first user action the model is a new `string[]` in the `transform` form — a `number[]` or `Date[]` model no longer keeps its item type.
  - `sdChange` is typed `string[]`. E2E selectors that rely on `.mat-mdc-menu-panel` must use `role="dialog"` or `data-autoid="forms-chip-calendar-<autoId>-panel"`.

  ```diff
  - canRemove = (item: Date) => item >= this.today;
  + canRemove = (day: string) => day >= DateUtilities.toFormat(this.today, 'yyyy/MM/dd');
  ```

#### Editor

- CKEditor-specific public `Editor`, `editorConfig` and `onReady(ClassicEditor)` surfaces are removed.
  - Deprecated `EditorOption`, `SdMiniEditorConfig` and `MentionFeedObjectItem` names now refer to Core-owned contracts; CK plugins/config/licenseKey/itemRenderer are unsupported. See component migration guides before upgrading.
- `SdCKEditorStyles` / `sd-ckeditor-styles` and the legacy stylesheet import path remain deprecated compatibility loaders for shared Core content styles. They no longer load CKEditor CSS.
- Unsafe content getters/upload and lossy format conversions report `SdEditorImportError` instead of silently exporting stripped content. Handle diagnostics before repairing or replacing stored values.

#### Form generic

- Code that switches exhaustively over `SdFormGenericField['type']` (or `SD_FORM_GENERIC_FIELD_TYPES`) no longer compiles until it handles `time` and `json`:

  ```diff
   switch (field.type) {
     case 'datetime':
       return formatDate(value);
  +  case 'time':
  +    return String(value ?? ''); // 'HH:mm'
  +  case 'json':
  +    return JSON.stringify(value);
   }
  ```

#### i18n

- Custom typed i18n catalogs must add the new `core.module.generic.*`, `core.component.form-builder.preset.time`, `core.component.form-builder.preset.json`, `core.component.form-generic.json.invalid`, `core.data-type.*`, `core.module.generic.field.visible-hint`, `core.module.generic.action.drag`, `core.component.form-builder.page.single-hint`, `core.component.form-builder.page.hidden-in-single`, `core.component.form-builder.page.title`, `core.component.form-builder.page.description`, `core.component.form-builder.page.description-hint`, `core.component.form-builder.page.back-to-form`, `core.component.form-builder.page.navigation-card` and `core.component.form-builder.page.settings-tip` keys present in the built-in catalogs, and drop `core.module.generic.field.external-filter`.
  - Copy the entries from the built-in catalog of the same language, or let the compiler list the missing keys.
- Custom typed i18n catalogs must add the new editor toolbar/content/import/upload/mention keys present in the built-in catalogs. VI/EN labels are localized; other built-in catalogs currently use explicit English fallback for the new keys.
- Custom typed i18n catalogs must add the new `core.module.layout.sidebar.v4-search-placeholder`, `.result-count`, `.no-match`, `.search-hint`, `.coming-soon`, `.badge-pending`, `.expand`, `.collapse`, `.open-menu` and `core.module.layout.context.*` keys present in the built-in catalogs.
- Custom typed i18n catalogs must add the new `core.form.chip-calendar.*` keys present in the built-in catalogs.

#### Layout

- Code that switches exhaustively over `ISdSidebarConfiguration['version']` no longer compiles until it handles Sidebar V4:

  ```diff
   switch (sidebar.version) {
     case 3:
       return renderV3(sidebar);
  +  case 4:
  +    return renderV4(sidebar); // SidebarConfigurationV4
   }
  ```

#### Storage

- Hand-written implementations of `SdStorage<T>` or `SdStorageWithDefault<T>` (for example test doubles) must add `refresh()`. Code that only calls the storage API is unaffected.

### Added

#### Avatar

- `sd-avatar-group` (`SdAvatarGroup`, in `@sdcorejs/angular/components/avatar`) shows `items` (`SdAvatarGroupItem`: `src`, `name`, `status`, `statusLabel`, `statusPulse`) as overlapping avatars — each overlaps the previous one by `round(size × 0.15)`, has a 2px ring (3px from 64) in `--sd-avatar-status-ring`, and the left one is on top.
  - At most `max` (default 4) are shown; the rest fold into a "+N" button, except that one leftover person is shown instead of "+1". "+N" opens a 280px list of the hidden people (avatar, name, status; focus on the first row, Esc returns to the button), or emits `moreClick` with them when that output is listened to. The host is `role="group"` named by `ariaLabel` (default "{n} người"). `sd-avatar` gains a `tooltip` input, which the group sets to "{name} · {statusLabel}". New i18n keys `core.component.avatar.group-label`, `.more-label` and `.more-title` are in all five built-in catalogs.
- `sd-avatar` shows a status dot with the new inputs `status` (`Color`), `statusLabel` and `statusPulse`.
  - The dot is an `sd-badge type="dot"` on the lower-right edge: diameter `clamp(8px, size × 0.25, 20px)`, a 2px ring (3px from size 64) in the new component token `--sd-avatar-status-ring` (`var(--sd-surface)` in light and dark), centred on the edge at 45°. `statusLabel` is the dot's tooltip and is appended to the accessible name; a dev-mode warning says when `status` has no `statusLabel`. New input `name`: the accessible name and, for an image avatar, the tooltip; a failed image now takes its initials and colour from `name` when it is set. `sd-badge` gains the hook `--sd-badge-dot-size` for the diameter of its dot.

#### Badge

- `sd-badge-picker` (`SdBadgePicker`, in `@sdcorejs/angular/components/badge`) picks the type, colour and icon of an `sd-badge` in one panel: a live preview, a 3-column grid of the six types, six colour swatches and a searchable 8-column icon grid.
  - Models `[(type)]`, `[(color)]` and `[(icon)]` are written when the panel closes (outside click, Done, or Tab out); Esc discards the draft; the footer hint draws Esc as a key cap (`<kbd>`) inside the sentence, so `core.component.badge.picker.esc-hint` carries a `{key}` placeholder ("{key} huỷ thay đổi"; a custom catalog without it shows the plain sentence). `sdChange` emits `{ type, color, icon }` once, only when something changed. The trigger is a `mat-form-field` like `sd-select` (`size`, `floatLabel`, `labelPlacement`, `appearance`, `label`, `placeholder`, `helperText`, `required`, `validator`, `inlineError`, `hideInlineError`, `disabled`, `viewed`, `autoId`), and `[form]` + `name` register a control whose value is `{ type, color, icon } | null`. Each panel group is a radio group with one tab stop and arrow-key movement. Also exported: `SD_BADGE_TYPE_OPTIONS` (`{ value, labelKey, descriptionKey }`), `SD_BADGE_ICON_PRESET` (23 icons) and the types `SdBadgePickerValue` and `SdBadgeTypeOption`. New i18n keys `core.component.badge.type.*` (with `.description`), `core.component.badge.color.*` and `core.component.badge.picker.*` are in all five built-in catalogs; custom catalogs should add them.
- `sd-badge` has three new types.
  - `solid` is a `--sd-*` pill with `--sd-*-contrast` text (as `round` otherwise, counters included) for a status that needs attention at once. `dot` shows only an 8px (10px at `lg`) dot; its `title` is not shown but is the tooltip and the accessible name (`role="img"`, or `role="button"` with a 20px hit area when clickable). `pair` joins a secondary `label` (weight 400) to the coloured value (`title`, weight 500) in one 4px / 6px-corner box and cuts the value first when it is too narrow. New input `label` (the left part of `pair`) and `pulse` (boolean attribute: a 3px ring of 28% of the colour around the dot of `dot` and of `icon` without an icon, pulsing every 1.6s, still under `prefers-reduced-motion`). `SdBadgeType` gains `'solid' | 'dot' | 'pair'`. `npm run test:theme` now checks `*-contrast` on the base colour and `*-dark` on `*-light` for every preset and dark.

#### Button

- `indicator`, `indicatorColor`, `indicatorMax` and `indicatorLabel` on `sd-button`.
  - `indicator` shows a dot (`true`) or a count (a number above 0, floored; `0`, negatives, `NaN`, `false` and `null` hide it) on the top-end corner, anchored at 0.146 × the button height so it sits on the corner arc of every type, size and shape; a count above `indicatorMax` (default 99) reads `{max}+`. It uses `--sd-{indicatorColor}` (default `error`) with its `-contrast` text and a 2px ring of the new `--sd-button-indicator-ring` token (`var(--sd-surface)`), turns grey on a disabled button, stays while loading, and never changes the button size. Under forced colors it is drawn in `CanvasText` with a `Canvas` ring (`GrayText` when disabled), so the dot stays visible. It is a sibling of the native button, `aria-hidden`; `indicatorLabel` is a visually hidden text added to the button's `aria-describedby`. See `sd-button.md`, "Indicator".

#### Chip calendar

- New inputs `minDate` and `maxDate` (`'TODAY'` is today in the configured zone), `dateFilter`, `startAt`, `minCount`, `maxCount`, `clearable`, `maxVisible`, `displayFormat` (Angular `DatePipe` syntax, default `dd/MM/yyyy`) and `transform` (the string forms of `sd-date`), and the types `SdChipCalendarValue`, `SdChipCalendarModel`, `SdChipCalendarDate` and `SdChipCalendarRemovable`.
  - The field has a calendar button in its suffix and, with `clearable`, a clear button; `maxVisible` folds the extra chips into a "+N" button while the popup is closed. The popup has its own header (previous month, month label, next month), a count line ("Đã chọn {n} ngày · Tối đa {max}"), a polite live message when `maxCount` is reached, and a footer with "Xoá hết" (`clearable`) and "Xong". New component tokens `--sd-chip-calendar-panel-width` (296px), `--sd-chip-calendar-chip-locked-bg` and `--sd-chip-calendar-more-hover-bg` (both derived from the palette). New i18n keys `core.form.chip-calendar.placeholder`, `.dialog-label`, `.clear`, `.clear-all`, `.done`, `.selected-count`, `.max-count`, `.no-limit`, `.full`, `.remove`, `.locked` and `.more` are in all five built-in catalogs.

#### Editor

- Editor and MiniEditor use a shared Tiptap OSS document engine with full and compact Core toolbars. Supported rich HTML, merged tables, image figures/captions, fonts, alignment and mentions use the same schema in both components.
- Import diagnostics preserve untouched safe source, lock unsupported content and reject unsafe/lossy exports or paste. HTML/Markdown conversion verifies preservation; no Pro/paid conversion or DocumentEditor is included.
- Selected-image sizing/alignment actions, composition-aware form output, SSR-safe initialization/counting, and upload generation/result/retry safeguards. OSS license notices ship with package assets.

#### Form generic

- `time` (`HH:mm`, `<sd-time>`) and `json` (`<sd-code-editor>`, stores the parsed value) field types in the renderer, builder palette, preview and inspector. The JSON field exposes its label, required state and error to assistive technology.
- Static elements and buttons.
  - A page or a group can hold seven static elements — `heading` (`level` 2–4, default 3), `paragraph`, `quote` (`cite`), `image` (`src`, `alt`, `width`, `caption`), `link` (`href`, `newTab`), `divider` and `notice` (`title`, `color` `info` / `success` / `warning` / `error`) — and `button` elements. They sit on the same 12-column grid as fields (`layout.span`, `layout.newRow`), are shown or hidden by `hidden` and `rules.visible` / `rules.hidden` (a button also by `disabled` and `rules.disabled`) and have no `key`, so they never reach the value, `validate()` or `viewEntities()`. Texts are plain text (no HTML, no `${key}`). `href` and `src` go through one URL policy: a link accepts absolute http(s) without credentials, a same-origin relative path, `mailto:` and `tel:`; an image accepts http(s), a relative path and `data:image/*`. A rejected URL renders no link or image (a dev-mode warning in the renderer, a warning in the builder inspector); a link opened in a new tab always has `rel="noopener noreferrer"`. `sdValidateSchema` adds `text-missing`, `heading-level-invalid`, `button-action-invalid`, `button-name-missing` and `button-name-reserved`.
  - A button runs `submit`, `reset` or a `custom` action (`name`, optional `validate`), drawn with `sd-button` (`variant`, `color`, `icon`, `align`). `<sd-form-render>` emits `sdAction` — `{ action, buttonId, value, messages }` — and never calls an API or uploads: `submit` emits only when `validate()` passes (otherwise field errors and a form-level error block above the grid are shown), `reset` restores the last value the host loaded with `defaultValue` applied again and marks the form pristine, a custom action emits at once or like submit with `validate: true`. `submit()` (resolves `{ valid, messages, value }`) and `reset()` run the same pipeline from code; while a validating run is in progress other actions are ignored and `submit()` returns the same promise. Buttons are hidden in `[viewed]` mode unless `showWhenViewed: true`; static elements and buttons are hidden while `[keys]` is set. The public runtime surface is unchanged (new types only: `SdFormGenericStatic`, `SdFormGenericButton`, `SdFormGenericAction`, `SdFormGenericSubmitResult`, …).
  - In `<sd-form-builder>` the palette has *Static* (7 entries) and *Buttons* groups before *Layout*; the canvas previews the real elements inside an `inert` region; the inspector has *General* / *Conditions* / *Layout* tabs, keeps an empty text, label or action name (or `submit` / `reset` as a name) as an unsaved draft so every emitted schema stays valid, warns about unsafe URLs and a missing or reserved name, and gives a button switched to `custom` — or a duplicated custom button — an unused name. Drag and drop, resize, duplicate, delete with Undo, undo / redo, *Structure* and key rename (their `rules` follow) work as for fields. Custom i18n catalogs must add the 52 new `core.component.form-builder.*` keys present in the built-in catalogs.

#### Forms

- `operators` and `operator` on `sd-input`, `sd-input-number`, `sd-select`, `sd-date` and `sd-date-range`.
  - With two or more `operators` the field shows the current operator as a prefix chip (`matPrefix`): a `<button type="button">` with the operator icon and an arrow, 24px high at `sm` and 28px at `md`, muted without a value, `--sd-primary-light` once the field has a value and solid `--sd-primary` while its menu is open; the arrow shows in every field, narrow ones included. The menu opens 6px away from the field box and lines up with the field start, like the `sd-select` panel. The menu is the `sd-operator` one. With exactly one operator the control sets `operator` to it and shows no chip; with none nothing changes. The label always floats while the chip is shown. Tab reaches the chip before the field; Enter, Space or Alt+↓ open the menu; picking a row moves focus to the field and Escape returns it to the chip. Changing the operator keeps the value and the clear button keeps the operator; `NULL` / `NOT_NULL` need no value, so picking one clears the value and disables the entry until another operator is picked (the chip stays usable). The label is not repeated as the placeholder while the chip is shown. `autoId` gives the chip `data-autoid="<autoId>-operator"`. New i18n keys `core.component.operator.current` and `core.component.operator.choose` (the chip's accessible name) are in all five built-in catalogs; custom catalogs should add them.

#### Generic module

- New entry point `@sdcorejs/angular/modules/generic`: list, detail, create, update, Excel import and configuration screens generated from one `SdGenericSchema` per entity.
  - Backends plug in through `provideSdGeneric({ adapters })` (`SdGenericConfiguration`; one adapter per module, nearest injector wins); `provideSdGenericEntity` adds schema adjustments, a dedicated search, page/side-drawer display, `beforeSave`/`afterSave` hooks and custom actions. Routes `generic/:module/:entity[/create|/:id/detail|/:id/update|/configuration]` are guarded by `<MODULE>_<ENTITY>_C_GENERIC_<ACTION>` codes, refuse unsafe module/entity names and close the form routes hidden by `hiddenDefaults`. Stored configurations (`adapter.schemaStore`, default `localStorage`) are checked by `validateSdGenericSchema` and merged with the backend schema; a configuration may narrow but never reopen `insertable`/`updatable`. Excel import looks records up in batches of 100 and reports ambiguous matches and every failed row in `<sd-import-excel>`. Screens render in `<sd-page>`; the list opens a record from a link on its first column, keeps edit in the detail screen and delete in the selector, and shows external filters declared in code (backend schema or `provideSdGenericEntity`) without the filter toolbar. The configuration screen does not edit external filters, and a stored configuration neither carries nor contributes them.
- Configuration screen: every property row of General, List and Import shows its data-type icon and its `key` under the label.
  - List columns reorder by dragging a handle, and the move buttons stay for keyboard use. The column "Visible" checkbox reads "Show by default" and has a tooltip saying the end user can still show the column.

#### i18n

- `core.module.layout.sidebar.*` keys for the V4 search, "Soon", badge descriptions, the collapse/expand toggle and the mobile menu button, and `core.module.layout.context.*` keys for the Context Switcher, in all five built-in catalogs.

#### Icon

- Shared data-type icon set in `@sdcorejs/angular/modules/icon`, made of `SdDataTypeIconKey` (22 keys), `SD_DATA_TYPE_ICON`, `SD_DATA_TYPE_LABEL_KEY` (`core.data-type.<key>`), `sdDataTypeIcon()` and `SD_DATA_TYPE_LUCIDE_ICONS`.
  - The form builder palette uses it with unchanged icons. Every icon also renders under the Lucide renderer once `SD_DATA_TYPE_LUCIDE_ICONS` is passed to `provideSdIcon({ lucideIcons })`.

#### Layout

- Sidebar V4 (`version: 4`) — `SdSidebarV4` / `sd-sidebar-v4` on desktop and `SdSidebarMobileV4` / `sd-sidebar-mobile-v4` below `mobileBreakpoint`.
  - It keeps the V3 routing, Pinned/Recent and collapsed preference (stored in the same version 3 entry), and adds menu section headings, one trailing count, badge, status or "Soon" chip per row, a pill search focused with `Ctrl+K` / `⌘K` and driven with `↑ ↓ Enter Esc`, a 72px rail with section separators and group flyouts, and colours that come only from theme tokens (`brandColor` / `brandLightColor` are ignored). `SidebarConfigurationV4` adds `itemShape` (`'pill'` | `'soft'`), `density` (`'compact'` | `'comfortable'`), `collapsedGroup` (`'flyout'` | `'expand'`) and `mobile.bottomBar` (at most 4 menu ids, plus "More"); `normalizeSidebarConfiguration` fills the defaults. On mobile, V4 has a 56px app bar, a `min(88vw, 360px)` drawer with 44px rows, and the bottom bar when `mobile.bottomBar` is set. See `sd-layout.md`, "Sidebar V4".
- Context Switcher for sidebar V1–V4 and their mobile variants.
  - Assign `sidebar.context = { label?, items, searchable? }` (`SdLayoutContextConfiguration`, `SdLayoutContext`); Core persists the selected context in the layout storage namespace, restores it on the next load, falls back to `items[0]` (with at most one reload) when the stored id is missing or stale, and reloads the page after a switch. There is no change event: read the context at bootstrap with `SdLayoutContextService.getCurrentContext()`, for example in `provideAppInitializer`. A switch in another tab shows a "Context changed in another tab" notice with a Reload button and never reloads by itself. `SD_LAYOUT_CONTEXT_RUNTIME` (`SdLayoutContextRuntime`, `createSdLayoutContextBrowserRuntime`, `SD_LAYOUT_CONTEXT_MARKER_KEY`) carries the page reload, `storage` events and the per-tab reconcile marker, so specs and demos can provide a fake. `SdLayoutContextSwitcher` / `sd-layout-context-switcher` is exported; the CSS hooks `--sd-layout-context-switcher-popover-width` (popover width) and `--sd-layout-context-switcher-dot-ring-color` (ring of the rail "changed in another tab" dot) can be set on or above it. Without `context`, every sidebar renders as before. See `sd-layout.md`, "Context switcher".
- `SdLayoutMenu` accepts optional `section`, `badge` (`SdLayoutMenuBadge`), `status` (`SdLayoutMenuStatus`) and `comingSoon`.
  - Only Sidebar V4 renders them; V1–V3 ignore them, and a `comingSoon` item still navigates there. New helpers `searchAvailableMenuLeaves`, `groupMenusBySection` and `resolveMenuTrailing`; `searchMenuLeaves` is unchanged.

#### Operator

- `sd-operator` gains `size` (`SdOperatorSize`: `'xs' | 'sm' | 'md'`, default `md`), `readonly`, `active` and `showCode`.
  - `sm` / `md` are the 24 / 28px chip that the form controls draw for `[operators]`; `xs` is a bare 14px glyph with a 24px hit area that does not grow the layout. `readonly` shows only the glyph with the operator name (`role="img"`, `aria-label`, tooltip) — no menu, no tab stop; `disabled` wins over it. `active` tints the chip primary while the condition has a value. `showCode` shows the operator code after the label in the menu.

#### Storage

- `SdStorage.refresh()` and `SdStorageWithDefault.refresh()` re-read the persisted value, replace the shared in-memory entry and notify subscribers only when the value changed — for values written by another tab, or to confirm that a write persisted (see `sd-storage.md`).

#### Table

- Unknown-total pagination for server tables whose API pages by offset/limit but returns no count.
  - Declare `paginate: { total: 'unknown' }` and resolve `{ items, hasMore }` (`SdTableServerHasMoreResult<T>`) from `items()`; `SdTableServerTotalResult<T>` names the existing `{ items, total }` shape. The table footer then shows page size, the range of the rows actually loaded (`26-32`, no total), Previous/Next and First (with `showFirstLastButtons`), never Last; it reuses the `mat-paginator` classes, tokens and `SdTablePaginatorIntl` labels. The requested page and the shown page are separate: range, row numbers and Next follow only a successfully rendered page; every control is locked while a read is scheduled or running; filter, quick search, sort and page-size changes restart at the first page; a failed page keeps the existing rows-or-error rule and `retryRead()` replays it exactly. Rows past `pageSize` are dropped as lookahead and mean "more", an empty page always ends paging, and a result without a boolean `hasMore` is a read error. Default export fetches chunks until `hasMore` is false, a chunk is not exactly one page, or 1,048,575 rows (one Excel sheet) when `export.max` is not set. Known-total and local tables render as before; a known-total loader that resolves `{ items, hasMore }` without `total` logs one `console.warn`. Type change: the server `items` return type is now `Promise<SdTableServerTotalResult<T> | SdTableServerHasMoreResult<T>>`. Loaders that return `{ items, total }` still compile; code that calls `option.items(...)` itself and reads `.total` must narrow with `'total' in result`. See `sd-table.md`, "Phân trang không biết tổng".
- `SdConvertToPagingReq` accepts an optional `dateTime` (pass `inject(SdDateTimeService)`) so a hand-built paging request uses the same zone bounds as the table. Omitted, the payload is unchanged.

#### Theme

- `graphite` preset (`sd.theme($preset: 'graphite')`), a light-only near-black palette for back-office consoles.
  - A named preset may carry an optional `components` map that overrides component tokens with single values; unknown keys fail the Sass build. `graphite` uses it to raise the active Sidebar V4 item (`--sd-sidebar-v4-active-bg: var(--sd-surface)` plus a ring in `--sd-sidebar-v4-active-shadow`). With `graphite`, links and text buttons share the body text colour because `--sd-link` and `--sd-primary` are the text colour; no link token is added (see `THEME.md`).
- Sidebar V4 colour tokens `--sd-sidebar-v4-bg`, `-line`, `-hover-bg`, `-active-bg`, `-active-shadow`, `-active-ink`, `-avatar-bg`, `-avatar-ink`, `-attention` and `-live`, emitted in light and dark and by every preset.
- The `copper` and `teal` presets darken Sidebar V4 text that sits on a primary tint to `--sd-primary-dark` through their `components` map, so it reaches WCAG AA 4.5:1.
  - `copper` sets `--sd-sidebar-v4-active-ink` (the active item label, 4.41:1 before, 7.50:1 now) and `--sd-sidebar-v4-avatar-ink` (the avatar initials, 4.18:1 before, 7.10:1 now); `teal` sets `--sd-sidebar-v4-avatar-ink` (4.498:1 before, 6.23:1 now). Other presets are unchanged. `npm run test:theme` now checks both pairs for every preset.
- Control height scale `--sd-control-height-sm` (32px), `-md` (40px), `-lg` (48px) and `-coarse` (44px, the minimum height under `pointer: coarse`).
  - `sd-button` sizes and the outlined `mat-form-field` heights now read these tokens, with the old pixel value as fallback, so nothing changes visually.
- Control tokens shared by every box control.
  - Scales `--sd-control-radius` (8px) and `--sd-panel-radius` (10px); semantic roles `--sd-control-border` (`color-mix(in srgb, var(--sd-border-strong) 82%, var(--sd-surface))`, at least 3:1 on `surface` for every preset), `--sd-control-border-hover`, `--sd-control-border-focus`, `--sd-control-border-disabled`, `--sd-control-ring`, `--sd-control-ring-error` and `--sd-control-bg-disabled`, also listed in `SD_COLOR_TOKENS`. See `assets/THEME.md` "Control tokens".
- Kanban tokens `--sd-kanban-lane-bg`, `--sd-kanban-lane-target-bg`, `--sd-kanban-lane-target-border`, `--sd-kanban-drop-slot-border`, `--sd-kanban-card-border` and `--sd-kanban-card-hover-border`, `color-mix()` of the palette with one expression for light and dark (see `assets/THEME.md`, "Kanban tokens").

#### Time zone

- Fixed time zone: `ISdCoreConfiguration.timeZone` (`SdTimeZone`: `'local'`, the default, or an IANA id such as `'Asia/Ho_Chi_Minh'`) makes every Core UI surface show, parse, filter and serialize dates in that zone instead of the browser's.
  - A date saved in Vietnam in 1960 (UTC+08 until 1975) now keeps its day when viewed in Thailand. Numeric offsets (`'+07:00'`) and unknown ids throw; the setting is read once from the root injector. The new `SdDateTimeService` (`@sdcorejs/angular/services/date-time`) holds the conversions: `toFormat`, `parse`, `parseFrom`, `begin`, `end`, `beginOfNextDay`, `today`, `now`, `toWallClock`, `fromWallClock`. Surfaces that follow the zone: `sdFormatDate`, `sdFormatDatetime`, `sdTimeDifferent`; `sd-date`, `sd-datetime`, `sd-date-range` (display, `TODAY` limits, picker today/Now, `transform` output); `sd-table` cells, server filters, client filter, local sort, aggregate MIN/MAX and Excel export; `sd-import-excel`; `sd-form-generic` rules, validations, read-only display and `'today'` limits; `sd-history`; `sd-file-explorer` `modifiedAt`. `sd-time` and `sd-chip-calendar` have no zone. A day filter is `[begin of the day, begin of the next calendar day)` in the zone, so 23- and 25-hour days are bounded correctly. Without the setting every value stays as before. See `sd-date-time.md`.

#### View

- Component tokens `--sd-view-label-color` and `--sd-view-value-color`, and the classes `.sd-view-label` / `.sd-view-value` for custom read-only layouts (see `sd-view.md`, "Styling tokens").

#### Window

- `SdWindow` / `sd-window` and `components/window` are the preferred public API.
  - Additive `hideClose`, `windowClass`, `beforeClose`, `sdClosed`, `sdCloseError`, `requestClose` and `forceClose` match Core overlay conventions, with stale-guard protection. Added Core header/default-body slots, readable state/action names, docs and four Showcase examples. The nonmodal window intentionally has no backdrop, focus trap or body scroll lock.

### Changed

#### Avatar

- The `sd-avatar` host is `display: inline-flex; position: relative; vertical-align: middle` instead of the default inline box, and it is `role="img"` with `aria-label` = the name (plus ", {statusLabel}" with a status) — the name is `name`, or `src` when it is a name; without a name and a status the avatar stays decorative.
  - The inner image has `alt=""` instead of `alt="avatar"`, so the name is not read twice.

#### Badge

- `sd-badge` has a fixed height of 20 / 24 / 28px for `sm` / `md` / `lg`, whatever the line-height around it.
  - `round` and `tag` use 12px/16px, 13px/18px and 14px/20px text with weight 500 and 14 / 16 / 18px icons (they were 14 / 16 / 18px text and 16 / 18 / 24px icons, so screens on the default `sm` get smaller badges); `type="icon"` uses 13px/18px, 14px/20px and 14px/20px text in `--sd-text` with 16 / 18 / 18px icons, 6px from the text. Titles and descriptions stay on one line and are cut with an ellipsis (a long `round` title used to wrap into a centred block). The tag border is `color-mix(in srgb, *-dark 22%, *-light)` instead of the full `*-dark`, with a 4px corner at `sm` and 6px at `md` / `lg`. A number `title` on `round` is a counter: tabular figures, `min-width` equal to the height (one digit is a circle) and `99+` above 99, with the real number for screen readers. Descriptions are 12px/16px `--sd-text-secondary` for `icon` and `tag` (the `icon` description was 10px); a tag with a description becomes a two-line block (padding 4px 8px, 6px corner, 13px/18px title), and the icon lines up with the first line. `type="icon"` without an icon draws an 8px (10px at `lg`) CSS dot in the base colour instead of the `fiber_manual_record` glyph. A clickable badge gets a hover (6% `*-dark` mixed into its background, 10% while pressed) and its focus ring keeps the badge's corner (focus used to square it to 4px). The tooltip is `[sdTooltip]` instead of a `matTooltip` on every badge, and appears only when `tooltip` is set or the title is cut (then it shows the full title); the host's `title` attribute is removed, so the browser no longer adds its own tooltip. New size tokens `--sd-badge-height-sm` / `-md` / `-lg`, `--sd-badge-radius-tag` and `--sd-badge-font-weight` are read with a fallback; set them on any ancestor. Inputs, outputs and the colour precedence do not change.

#### Checkbox and radio

- An unchecked checkbox, radio or multi-select pseudo-checkbox has a lighter `--sd-border-strong` border (was Material's on-surface-variant), `--sd-text-secondary` on hover and focus; the border stays 2px and a checked control keeps its colour.
  - `sd-checkbox` rounds its box by size — 3 / 4 / 5px for `sm` / `md` / `lg` (Material's 2px before) — and a `mat-checkbox` used directly (the `sd-table` selection column) and the pseudo-checkbox in a multiple `sd-select` take 4px. Radios stay round.

#### Chip calendar

- The popup is a CDK overlay with `role="dialog"` under the field (6px gap, it flips above when there is no room) instead of a `mat-menu`.
  - Tab cycles inside it, Esc and "Xong" close it and return focus to the chip input, a click outside closes it, and the field keeps its focused outline while it is open. The calendar opens at the month of the chosen day nearest to today (or at `startAt`), and chosen days are solid primary cells.
- Chips are sorted by date (the model keeps its order), shown in `displayFormat`, and are 20 / 24 / 28 px high in a one-line field of 32 / 40 / 48 px at `sm` / `md` / `lg`.
  - A chip that `removable` keeps shows a lock icon with a tooltip instead of ✕. The ✕ and the lock are 12 / 14 / 16 px, sit 4px after the date and 5px from the chip's end and are centred in the chip (the lock takes the place of the ✕), and hovering the ✕ shows a round background (16 / 18 / 20 px) instead of Material's oval state layer. The default placeholder is "Chọn ngày" instead of the label and shows only while no day is chosen; the chips and the input share one line until the chips fill it. The viewed text lists the days sorted, in `displayFormat`, joined by ", ".
- `model` accepts `(string | number | Date)[]`, read like the model of `sd-date` (in `ISdCoreConfiguration.timeZone` when it is configured); the same day in two forms is one chip, and a model set by the parent is not written back.
  - With `transform`, the parent form receives a control that carries the model.
- An error shows once the control is touched (closing the popup touches it) or the parent form is submitted, no longer while it is only dirty.

#### Date forms

- Only for apps that set `timeZone`: `sd-date`, `sd-datetime` and `sd-date-range` register their model value in the parent `FormGroup`, as they already do with a `transform`.
  - Without a `transform`, `form.value` of `sd-date` changes from `Date` to `'yyyy/MM/dd'`, of `sd-datetime` from the display string to `'yyyy/MM/dd HH:mm:ss'`, and of `sd-date-range` from `{ from: Date, to: Date }` to `{ from: 'yyyy/MM/dd', to: 'yyyy/MM/dd' }`. Apps that keep `'local'` see no change. Before turning `timeZone` on, read `form.value` dates as model values:

  ```diff
  - const day: Date = form.value.birthDate;
  + const day: string = form.value.birthDate; // 'yyyy/MM/dd' under a configured zone
  ```

- With `transform` or `timeZone`: `form.valueChanges` emits once per user edit that changes the model, with the model value, as it does without them.
  - Before, the parent form stayed silent for those edits because the control registered in it received the model with `emitEvent: false`. Writes from the parent `[(model)]` binding still emit nothing. Apps that use `transform` and listen to `form.valueChanges` now receive these events.

#### Dependencies

- `@sdcorejs/utils` 1.3.0 is required (time zone options of `DateUtilities` and `FilterUtilities`).
- `@sdcorejs/utils` 1.3.1, which redraws the 17 operator icons (wider comparison signs, larger string pills, one negation slash, the set-membership sign for `IN`, a slashed ring for `NULL`, a ring with a dot for `NOT_NULL`).

#### Entity picker

- Focus moves from an outline on the trigger to the focus outline and ring of the whole control box; viewed mode drops the outline; a disabled picker gets the disabled outline and background; a visible validation message also turns the outline red.

#### Form builder

- The toolbar modes (_Design · Preview · Schema_) and levels (_Desktop · Tablet · Mobile_) are `sd-segmented` groups of size `sm` instead of hand-written radio groups.
  - The levels show icons only, and below 720px the modes do too, with their names kept as accessible names; the design mode icon is `design_services` (was `edit`). The choices switch with ← → Home End as in every `sd-segmented` (↑ ↓ no longer do). Pages are underline tabs; the five page buttons are replaced by a 24px ⋯ button on the selected tab whose menu holds _Duplicate_, _Move left_, _Move right_ and _Delete_ (in the error colour), with the same disabled rules, and an _Add page_ text button ends the strip. The `data-builder-page` and `data-page-action` hooks stay, and the ⋯ button has `data-page-menu-trigger`. New i18n keys `core.component.form-builder.page.actions`, `.page.move-left` and `.page.move-right` are in all five built-in catalogs; custom catalogs should add them.
- Page settings and form settings are separate inspector panels.
  - Clicking a page in the page strip (or adding/duplicating one) opens the page panel — title, description, icon, visibility rules; clicking the empty canvas or the back button in the page panel header opens the form panel — a tip pointing to the page strip, page navigation, variables, form validations, shortcuts. The page "Display label" field is now "Title".
- With "Single page" navigation and two or more pages, the form settings show a warning that only the first page is rendered, and every later page in the page strip is muted with a `visibility_off` icon and a screen-reader description.
  - Navigation is not changed automatically; choose Tabs or Steps to show the other pages.
- The page settings card uses the same layout as the Variables and Form validations cards, its fields take the full card width, and the page icon is picked from the group icon presets instead of typed.
  - The Vietnamese label "Xác thực cấp form" becomes "Xác thực của biểu mẫu", and its hint says "biểu mẫu" too. Clicking the selected group icon again removes it, as for the page icon.

#### Form generic

- Pages accept an optional plain-text `description`, edited in the page panel and shown above the page fields in every navigation mode (also the `aria-describedby` of the page region with tabs/steps).

#### Form render

- The `chip-calendar` field passes `validation.maxItems` as `maxCount` instead of the deprecated `max`.

#### Forms

- Box controls look the same everywhere.
  - The outlined `mat-form-field` (`sd-input`, `sd-input-number`, `sd-textarea`, `sd-select`, `sd-autocomplete`, `sd-date`, `sd-datetime`, `sd-date-range`, `sd-time`, the box of `sd-input-color`), the filter input of the `sd-select` panel, `sd-entity-picker` and the inputs of the editor link/image popup, the form builder option editor and canvas preview, the file explorer dialogs and the query bar search box move from a 4–6px corner and the `--sd-border` outline to the 8px control corner and the darker `--sd-control-border` outline. Hover darkens the outline, focus is a 1px primary outline plus a soft 3px ring (an error ring on an invalid field, a 2px `Highlight` outline under forced colors), and every disabled control gets the `--sd-control-bg-disabled` background (`sd-autocomplete` used `--sd-surface-muted`). Heights, label typography, error messages and padding do not change. The query bar no longer forces its own 6px radius and border colours on the form fields inside it. To keep the previous look, set `--sd-control-radius: 4px`, `--sd-control-border: var(--sd-border)` and `--sd-control-ring: none` at the root.
- The `sd-select` and `sd-autocomplete` panels, the `sd-operator` menu and the datepicker calendar take a 10px corner on all four sides, a thin border and `--sd-shadow-md`.
  - The select and autocomplete panels open 6px away from the field (on the side the panel opens), use the white `--sd-select-panel-bg` instead of Material's tinted surface container, and have 4px of padding above the first and below the last option. Options keep their 36px height (virtual scroll unchanged) and are inset 4px with a 6px corner; a transparent 1px top and bottom border inside those 36px leaves a 2px gap between the hover or selected backgrounds of neighbouring options (under forced colors the border takes `Canvas`, so no line shows between options). The "select all" row of a multiple `sd-select` has the same inset, so its checkbox lines up with the options. The selected option of `sd-select` / `sd-autocomplete` is `--sd-primary-dark` on `--sd-primary-light` with weight 500 (the global `--mat-option-selected-state-label-text-color` stays `--sd-primary`); `sd-autocomplete` now also highlights the option that matches its value when the panel opens again (class `sd-option--selected`).
- The outline of a focused field is `--sd-primary`.
  - It used to stay `--sd-border` grey and only grow thicker, because Core forced the outline colour with `!important` in every state. The floating label, caret, select arrow and datepicker toggle of a focused field, the selected option and checkmark in option panels, and the selected day, range and "today" ring of the datepicker also use `--sd-primary` instead of Material's own azure palette, so a preset or a custom primary recolours them. Core sets these through Material's tokens in `sd.theme()` (see `THEME.md`, "Material tokens"), so an app can still override a Material token for a subtree.
- An invalid field turns its outline red and keeps the floating label in the colour of a valid field (primary while focused).
  - It used to keep a grey outline (except with `hideInlineError`) and paint the label red. The error message, the error icon and the required `*` stay red.

#### Icon

- `SD_DEFAULT_LUCIDE_ALIASES` gains Lucide targets for `access_time`, `arrow_drop_down_circle`, `calculate`, `call`, `check_box`, `checklist`, `data_object`, `event_note`, `hub`, `label`, `link`, `mail`, `notes`, `numbers`, `payments`, `percent`, `pin` and `schedule`.
  - Under the Lucide renderer, existing uses of those names now render the mapped icon (for example `schedule` in `sd-time` and `sd-datetime` renders `clock`). Existing keys keep their targets, app aliases still win, and Material rendering is unchanged. `notes` renders `align-justify`, so the `text` data type stays distinct from `string` (`text_fields`, which renders `text`).
- `provideSdIcon({ lucideIcons })` also accepts a readonly array or map, such as `SD_DATA_TYPE_LUCIDE_ICONS`, without a copy.

#### Kanban

- Lanes are neutral (`--sd-kanban-lane-bg`) instead of tinted with the column colour; the colour marks an 8px dot before the label (between the expand button and the count when collapsed), or the prefix icon.
  - The count is plain 13px secondary text with tabular figures, `2/5` while filtering (was a pill reading `2 / 5`). Cards have a `--sd-kanban-card-border` outline and no shadow, darker on hover. With a mouse the drag handle and the movement menu are transparent until the card is hovered or focused, pending or failed, or its menu is open, and they stay in the tab order; on touch they are always shown. While dragging only the lane under the pointer is highlighted, and the drop position is a dashed slot instead of a faded copy of the card. Under forced colors lanes get a `CanvasText` border. Inputs, outputs, the move contract, keyboard and live region do not change.

#### Layout

- The expanded Sidebar V3 header keeps 12px between the app icon (or logo) and the app name, as Sidebar V4 does (was 8px, which crowded the two-line name when `context` is set).
- The user menu hides its avatars from screen readers (`aria-hidden`), because the user name is shown beside them and the avatar now carries the name as well.
- `ISdSidebarConfiguration` includes `SidebarConfigurationV4` (`version: 4`), and `SidebarConfigurationBase` gains `context`.
- `SdLayoutStorageService` has an eighth handle, `currentContext` — the context snapshot `{ id, title, subtitle?, avatar? }`, namespaced like the other entries and removed by `clear()`.
  - The service also exposes `readCurrentContext()`, `writeCurrentContext()`, `refreshCurrentContext()` and `resolvedNamespace()` for `SdLayoutContextService`; apps keep using `SdLayoutContextService`.

#### Operator

- The `sd-operator` menu uses the white select panel surface (`--sd-select-panel-bg`) opens 6px away from its trigger, and highlights the current operator (no tick).
  - Inputs, outputs and `open()` do not change; the operator resolution and the menu styles are now shared with the form-control chip.
- The `sd-operator` trigger is a grey chip (primary tint only with `active`, solid primary while open, `expand_less` arrow while open) named "Điều kiện: {label}" / "Chọn điều kiện"; it was a primary icon button without a name.
  - The menu is shared with the operator chip of the form controls: one 36px line per row, rows are `menuitemradio` with `aria-checked` on the current one (still no tick), operator codes only with `showCode`, a separator between operator families (comparison, text, list, range, empty) when the list has more than four items, and up to `min(360px, 100vw - 32px)` wide. Icon stroke follows the icon size (18px 2.1, 16px 2.25, 14px 2.5) and every glyph is `aria-hidden`.
- `core.component.operator.current` / `.choose` read "Điều kiện: {operator}" / "Chọn điều kiện" (and "Condition: …" / "Choose condition" in English, matching wording in ja / ko / zh); the shorter Vietnamese operator labels are "Khác", "Lớn hơn hoặc bằng", "Nhỏ hơn hoặc bằng", "Bắt đầu bằng", "Không bắt đầu bằng", "Kết thúc bằng", "Không kết thúc bằng", "Trống" and "Không trống".

#### Query bar

- Finished chips show the operator as a read-only xs glyph with its name and tooltip instead of a disabled button; the build step for the operator uses the xs glyph with a 24px hit area and the popover header the sm chip.
  - The `::ng-deep` overrides of `.c-op-trigger` / `.c-op-icon` are gone.

#### Search boxes

- The `sd-kanban` board search, the `sd-table` quick-search keyword, the form builder palette search and the filter box of the `sd-select` panel are drawn by one internal search field (`ɵSdSearchField` in `@sdcorejs/angular/forms/directives`; internal, not covered by SemVer).
  - All four use size `sm`: 32px high, 8px control corner, `--sd-control-border` with the hover and focus ring of the other box controls, an 18px search icon and 14px text. The kanban search was 40px high, the form builder search 36px with 13px text, and the quick-search keyword had a 6px corner. Under `pointer: coarse` they are at least 44px high with 16px text. The quick-search clear button keeps its label and `data-autoid`, and the field keeps its 44px height in containers of 550px or less. Clicking the icon or the padding still focuses the input. Each search keeps its own behaviour (Enter to apply, Escape to clear, ↵ hint, disabled state, `aria-describedby`). The new i18n key `core.form.search-field.clear` (the default name of the clear button) is in all five built-in catalogs; custom catalogs should add it.

#### Segmented

- `sd-segmented` is now exactly as tall as an `sd-button` of the same size — 32 / 40 / 48px for `sm` / `md` / `lg` (38 / 46 / 54px before, from a 4px top margin and a 4px track padding).
  - Choices are 24 / 32 / 40px with the label centred, the track padding is 3px (4px inline), the track corner is `--sd-control-radius` and choices are concentric with it (5px, was 4px). A `label` sits 4px above the track. Under `pointer: coarse` the track is at least 44px (was 50px). The focus ring is offset by a new host variable `--sd-segmented-ring-offset` (1px) instead of `--sd-focus-ring-offset`, and keyboard scrolling reserves the same ring. API, template, keyboard and colours do not change.

#### Select

- The "select all" row of a multiple `sd-select` (`showSelectAll`) moves into the sticky panel header, below the search box, so it stays visible while the options scroll.
  - It lines up with the options (same inset, checkbox column, 36px height, hover and full 6px corner) and loses its own bottom border: the header line is the only divider. A `selected/total` counter in 12px secondary tabular figures ends the row, over the same scope as the checkbox (enabled items matching the search). Screen readers get the counter as the row description through the new i18n key `core.form.select.selectAllCount`, which is in all five built-in catalogs; custom catalogs should add it. Without a search box the header holds only the row. The row keeps `.sd-select-all-row`, `role="checkbox"`, its keyboard and `data-autoid`.

#### Select, Autocomplete

- Options are 14px, the size of the value shown in the field. Single-select options were 16px.

#### Tab router

- New tab bar.
  - The bar is 40px on `--sd-tab-router-nav-bg` with the tabs on its bottom edge; a tab prefers 200px and shrinks to 120px (it used to stretch over the bar and shrink to a few pixels), is 34px tall with 8px top corners, and shows a 16px icon in `--sd-<color>-dark` of `SdTabInfo.color` (primary when unset) and the name in 13px/18px, cut with an ellipsis. Tabs that are not open have no background and `--sd-tab-router-item-text`; a hovered tab gets the new `--sd-tab-router-item-hover-bg` instead of the white of the open tab; the open tab is `--sd-tab-router-item-active-bg` with `--sd-text` at weight 500. The close button is 20×20 with a 14px icon, always shown on the open tab and on touch screens (32px hit area), and on other tabs only on hover or focus. The divider hides on both sides of the open and the hovered tab. Focus draws a 2px ring inside the tab; under forced colours the open tab is outlined in `CanvasText`. The tab no longer uses `sd-badge`: a tab without an icon shows no dot, and the tooltip appears only when the name is cut or `@SdTabComponent` sets `tooltip` (it used to repeat the name on every tab). Tab router tokens now derive from the palette with one expression for light and dark (see `assets/THEME.md`, "Tab router tokens"); `npm run test:theme` checks the tab text on the bar, on a hovered tab and on the open tab.
- The outlet is `height: 100dvh` after a `100vh` fallback, so it no longer runs under the address bar of mobile browsers. Under a header, set the height on the element (`<sd-tab-router-outlet style="height: calc(100dvh - 56px)">`).
- The bar grows from 0 to 40px in 150ms when the second tab opens (no motion under `prefers-reduced-motion`).
- When the tabs no longer fit at 120px, the bar scrolls sideways (hidden scrollbar; a vertical mouse wheel scrolls it too) instead of clipping the extra tabs, and keeps the open tab fully in view whenever it changes.
  - A 32px fade shows on an edge that still hides tabs. A button at the end of the bar, shown only while the tabs overflow, shows the tab count and opens a 320px list of every open tab: pick a tab to switch to it, or close it from its row (the open tab is tinted primary, the list scrolls past 300px, Escape or a click outside closes it). New i18n keys `core.component.tab-router.tab-list`, `.open-tabs` and `.close-tab` are in all five built-in catalogs; custom catalogs should add them. The internal nav component loses its no-op `mode` and `checkUI()`.
- The outlet creates `SdTabRouterTab.tabInfoChanges` as a `ReplaySubject(1)` (still a `Subject`), so a late subscriber — such as the tab list — receives the last tab info sent.

#### Table

- A `useBadge` cell is a button (`role="button"`, focusable, hover) only when the column has `click`; before, every badge cell was one because the cell always listened to the badge's `click`.
  - The cell tooltip now goes to the badge's `tooltip` input, so a badge whose text is cut shows one tooltip instead of two.
- `sd-table` colours derive from the palette instead of fixed hex values.
  - `--sd-table-header-bg`, `--sd-table-row-divider`, `--sd-table-row-hover-bg`, `--sd-table-row-selected-bg`, `--sd-table-row-activated-bg` and `--sd-table-group-row-bg` are `color-mix()` of the palette over `--sd-table-bg`; `--sd-table-header-text` is `--sd-text`, `--sd-table-select-arrow` `--sd-text-secondary`, `--sd-table-spinner` `--sd-primary`, and `--sd-table-group-header-mix` / `--sd-table-group-row-border` follow the header band and the divider. Light and dark use the same expression, so presets and a custom palette now tint the table (the default light look changes slightly: the header band is a softer grey, selected rows a primary tint). The sort arrows are tinted `--sd-text-secondary`, and `--sd-text` on the sorted column, instead of a fixed grey; the drag preview, the reorder handle, the resize and tree-toggle hovers and the add button shadow use theme tokens, so they also work in dark mode. `--sd-table-bg`, the tree levels and the export panel keep their values. Overriding any of these tokens still works as before. See `assets/THEME.md`, "Table tokens".
- The inline column filter shows the operator as the chip inside its control for `string`, `number`, `boolean`, `values`, `lazy-values`, `date`, `datetime` and `time` columns, instead of a separate `sd-operator` before the control.
  - Columns with a `filter.filterDef` template, `split-number` / `split-date` filters and an operator list of a single entry keep the separate `sd-operator` (a control given one operator would set it itself and emit `operatorChange` on start-up). `filter.operatorChange`, `filterChange`, `filterCommit` and when they emit do not change. **Server payload change for `NULL` / `NOT_NULL` on these columns:** `SdConvertToPagingReq` now sends `{ field, operator }` without `data`, also when the cell is empty (before, it sent nothing for an empty cell and `{ field, operator, data }` with a value); local tables keep rows whose value is `null` / `undefined` (`NULL`) or not (`NOT_NULL`), and picking or leaving either operator filters again at once. `filterDef` and split columns still filter only with a value.
- The column filter lists its operators in the order of `filter.operator.list`, not the order of `OPERATORS`.
  - The separate `sd-operator` (split filters, `filterDef` templates, single-operator lists) uses `size="sm"` and is `active` while the column has a value; without an operator nothing is picked or emitted.

#### Tooltip

- `[sdTooltip]` opens as soon as its content arrives while the tooltip is wanted — after the hover delay with the pointer still over the host, or while the host has focus.
  - Content that arrives after the pointer left, after `focusout` or after Escape opens nothing.

#### View

- The label of `<sd-view>`, of every form control in `viewed` mode and of `<sd-section-item>` is lighter (`--sd-view-label-color`, ≈ `#5e5e62` instead of `#44474f`), so it stands apart from the value (`--sd-view-value-color`, the text colour).
  - The label element carries `.sd-view-label` instead of `.text-secondary`.

### Deprecated

#### Chip calendar

- `min` and `max`; use `minCount` and `maxCount`. The new names win when both are set, and dev mode warns once per instance.

#### Tab router

- `--sd-tab-router-item-muted-bg` (now an alias of `--sd-tab-router-nav-bg`) and `--sd-tab-router-badge-bg` are no longer read by the tab bar and will be removed in a later release.

#### Window

- `SdModalResizable` / `sd-modal-resizable` / `components/modal-resizable` remain aliases of the same Window component; no existing API is removed.
  - Legacy `maximize`/`toggleMaximum`, writable signals, projection slots, CSS hooks and selector autoId prefix remain supported. Prefer `restore`/`toggleFullscreen` and readonly `isMinimized`/`isFullscreen`. See `components/window/sd-window.md` for migration and Core API mapping.
- Standard npm build/prepack hooks preserve the alias's TypeScript deprecation hint on Angular 19–22, including single-version CI installations.
  - The annotation changes only the existing declaration export specifier's JSDoc; canonical exports, runtime code and signatures stay intact. Raw Angular CLI/watch artifacts need the documented annotation step before packaging.

### Removed

#### Chip calendar

- The unused autocomplete code (`onSelect`, `MatAutocompleteModule`, `MatProgressSpinnerModule`), the global `.sd-chip-calendar-selected-date` rule and the unused styles `.c-md`, `.no-padding-wrapper` and `mat-chip-listbox`.

#### Form builder

- The seven unused component tokens `--sd-form-builder-md-secondary`, `-md-secondary-container`, `-md-on-secondary-container`, `-md-warning`, `-md-warning-container`, `-md-success` and `-md-success-container`, the `--md-sys-color-*` aliases that `sd-form-builder` declared on its host for its configuration widgets (every widget reads the `--sd-*` tokens; the last reader, the number field of the renderer, used it only as a fallback), and the dead `.msi` icon-font rules.
  - Code that set or read these variables inside the builder should use the `--sd-*` tokens.

### Fixed

#### Chip calendar

- The `removable` predicate applies to Backspace / Delete on a chip, to pressing a chosen day in the calendar and to clearing, not only to the ✕ button.
  - Numeric model items are highlighted in the calendar and can be removed. Tab inside the calendar no longer closes it. The red outline no longer shows without its message. Picking more than `maxCount` days is no longer possible. The chips and their ✕ buttons have accessible names.

#### Editor

- MiniEditor now synchronizes external values before/after mount, implements CVA touched and disabled state, and retains its 500ms leading/trailing output contract. Editor retains form/name registration and 100ms debounce.

#### Forms

- The background of an outlined field (the table background in the inline filter row, the disabled background) is rounded with the 8px control outline in every state.
  - It used Material's 4px top / 0px bottom corners outside focus, so square corners showed outside the outline on a grey filter row or a disabled field.
- At size `lg` (Material's own field metrics) the suffix icons and icon buttons (the arrow of `sd-badge-picker`, the clear button of `sd-input`, the calendar button of `sd-date`, …) sat on the right border; the suffix now has the 12px padding and 8px gap of `md`.

#### Input

- `viewed=true` shows a value that arrives after the first render — through `[model]` or the parent form's `patchValue` — and keeps following later changes, masked values included.
  - It used to keep the first value it read, so a detail screen rendered before its record loaded showed "--". A `patchValue(…, { emitEvent: false })` still does not refresh the viewed text (see `sd-input.md`).

#### Layout

- Search field on Angular 20–22: the placeholder colour and the square shape apply again; they were set only under the Material 19 token names.

#### Operator

- The `sd-operator` trigger and the query-bar operator glyphs have an accessible name, and the query-bar operator keeps its tooltip (it was a disabled button).
  - The operator step of the query-bar build flow has a 24px hit area. The popover header of the query bar no longer paints the operator chip arrow primary.

#### Package

- The export map exposes `./assets/*` (`sass` and `default` conditions), so `@use '@sdcorejs/angular/assets/scss/themes/default' as sd;` from `THEME.md` resolves under every Angular builder.
  - The webpack-based builders (`browser`, `karma`) stopped with `Can't find stylesheet to import` because the subpath was not exported; the esbuild `application` builder already resolved it. Paths with an explicit extension (`@sdcorejs/angular/assets/scss/sd-core.scss`) resolve the same way. Remove relative `node_modules/@sdcorejs/angular/...` `@use` workarounds once on this release.

#### Select

- Options no longer show through a 4px strip above the panel's sticky search box while the list scrolls. The search box now covers the panel's top padding when stuck; at rest the panel keeps its 4px padding.
- The multiple-selection summary tooltip ("N selected • …") shows only while the panel is closed. Opening the panel hides a tooltip that is already visible.

#### Select, Autocomplete

- Select, Autocomplete and the other outlined `size="sm"` fields: the resting floating label shares the 24px line height of the value, so it sits on the same pixel row as the placeholder and the selected value on every OS.
  - On Windows it was 1px lower: Chrome floors the half-leading of the value line, and Roboto is 17px tall there (16px on Linux and macOS). The old `sm` label rule targeted a Material 2 class and never applied.

#### Tab router

- The tab bar is hidden when there is one tab or none and shown from the second tab. The condition was inverted (`tabs().length > 1`), so the bar disappeared exactly when several tabs were open.
- Tab names were cut at a fixed 184px without an ellipsis; they now take the width of the tab and end with "…".
- A middle-click on a tab closes it without also opening its url in a new browser tab.
  - The tab cancelled `mousedown` and `mouseup`, but the browser opens a link on `auxclick`, so the page opened in a new browser tab whenever the tab was still in the DOM at that moment: in apps with `eventCoalescing: true` or zoneless change detection, and for tabs with an async `beforeClose`.

#### Table

- A response dropped because a filter was committed without reload (`notReload`) no longer leaves the table loading; the read returns to `idle` and the spinner stops. `SdReadChannel` (internal) gains `isLatest(revision)`.
- `type: 'local'` tables apply the inline filter operator.
  - Local matching ignored `columnOperator`, so a number column always compared with `=` whatever operator was picked and a string column always used `CONTAIN`. It now reads `columnOperator[field]`, then `column.filter.operator.default`, the same fallback `SdConvertToPagingReq` uses for server tables. Number columns support `EQUAL`, `NOT_EQUAL`, `GREATER_THAN`, `GREATER_OR_EQUAL`, `LESS_THAN` and `LESS_OR_EQUAL`. String columns support `CONTAIN` (default), `NOT_CONTAIN`, `EQUAL`, `NOT_EQUAL`, `START_WITH`, `NOT_START_WITH`, `END_WITH` and `NOT_END_WITH`, case-insensitive.
- Local number filters treat `0` as a value.
  - A filter of `0` was dropped, and rows whose value is `0` were hidden whenever the column was filtered. The typed `>`, `>=`, `<`, `<=` prefix works (any prefix returned no rows) and wins over the operator dropdown. `filter.type: 'split-number'` filters local rows by its inclusive `{ from, to }` range, with open ends; it filtered nothing before.
- Changing the operator of a filter cell that has a value filters again at once, for local and server tables. Before, the new operator waited for the next Enter or reload. On an empty cell the operator is only stored.
- Pressing Tab within 700 ms of Enter in an inline column filter no longer cancels the search.
  - The blur committed the same value again with `notReload: true`, which dropped the pending read, so the filter was stored but the rows stayed stale. A blur now commits only a value that changed since the last commit; a changed value still replaces the pending read without searching, and `setFilter()` followed by a `notReload` commit stays silent.
- **Server payload change — backends that receive this filter must accept the new operators.** `SdConvertToPagingReq` sends the `{ from, to }` value of a `type: 'number'` column with `filter: { type: 'split-number' }` as a range.
  - Both ends → `{ field, operator: 'BETWEEN', data: { from, to } }` (inclusive); only `from` → `GREATER_OR_EQUAL`; only `to` → `LESS_OR_EQUAL`; no end → no filter. `0` is a bound; `undefined`, `null` and `''` are empty ends; the operator picked in the cell is ignored for this filter. It used to send `{ field, operator: 'EQUAL', data: { from, to } }`, or the picked operator with the same object, even when both ends were empty. Date columns and plain number filters are unchanged. See "server payload for `split-number`" in `sd-table.md`.

#### Tooltip

- `[sdTooltip]` hides a visible tooltip as soon as its bound content becomes empty, instead of keeping it until the pointer or focus leaves.

#### Window

- Neutral theme-aware chrome, shared Core UI icon buttons, token-based footer spacing/wrapping and viewport-bounded stacking.
  - Removed delayed lifecycle races, released owned loading refs and kept keyboard page focus visible. Loading content is inert with an exposed localized status; nested overlays retain their own focus behavior. Window/Modal/Drawer share the semantic overlay surface in light/dark; existing component surface overrides remain.
- Explicit boolean/bare-attribute write type for the unreleased `disableEscapeClose` input matches Core overlays and rejects invalid strict-template bindings without changing its default or runtime behavior.
  - Server rendering leaves the body portal client-only; lifecycle and teardown work on Angular 19–22.

## [3.1] - 2026-10-10

Packages `19.3.1` · `20.3.1` · `21.3.1` · `22.3.1`.

> [!IMPORTANT]
> **Before upgrading:** action-mode selection requires a usable configured action, and custom typed i18n catalogs must add the new keys present in the built-in catalogs.

### Changed (BREAKING for consumers)

#### File explorer

- Action-mode selection requires a usable configured action.
  - Explicit empty or statically fully hidden actions suppress file checkboxes, select-all and the band; withdrawing actions clears selection. Dynamic `hidden` predicates affect current action visibility while retaining checkboxes and intermediate selections, including actions that require exactly two files. For an intentional actionless picker, migrate `selector: {}` to `selector: { mode: 'picker' }`. Omitted mode with legacy `onSelect`/`onSelectAll` callbacks preserves callback-owned picker behavior. Disabled/loading actions retain selection affordances.

#### i18n

- Custom typed i18n catalogs must add the new selection/action/loading/item-actions, move/availability, and sixteen Form layout/transition keys present in the built-in catalogs.

### Added

#### File explorer

- Optional generic `Item<T>.data`, typed projected metadata columns, additive `dataSource` and grouped capability callbacks, `onClick` action aliases with legacy `click` retained, and consumer-controlled moves through drag, an accessible destination picker or `moveFiles()`.
  - Legacy callable root callbacks remain supported.
- Selection actions and per-item file/folder commands, ordered flat or one-level grouped definitions, current hidden/disabled/loading eligibility and compact viewport action drawers.
  - Explicit action arrays retain consumer order; omitted action arrays can supply Move/Share/Download from configured callbacks.

#### Form generic

- Optional schema tabs/linear steps, serialized guarded transitions, renderer keyboard navigation, active builder page synchronization and model/FormGroup support with legacy schemas retained.
  - Builder page create/remove/reorder, transition rules, undo and preview share the same schema.

#### Kanban

- Generic status columns and immutable mappings, card/header/action templates, search/filter/count/collapse, drag/menu/keyboard moves, consumer-confirmed asynchronous transitions and stale-response protection.
  - Columns retain horizontal mobile scrolling.

#### Section item

- Optional `label` defaults to an empty string; projected `[itemLeft]` content occupies the existing left column and keeps consumer-owned typography.

#### Segmented

- Single/multiple model choices, light/fill/outline variants, semantic colors/sizes, templates/icons and accessible keyboard navigation that scrolls its own track.

### Changed

#### Button

- Outline: neutral border and semantic foreground roles, light/dark overrides, subtle hover/pressed states, full-opacity loading and forced-colors support. Existing inputs/outputs, Material shape and other variants are retained.

#### Confirm

- Confirm dialog content padding is 20px desktop and 16px up to600px; existing mobile safe-area handling and service API are retained.

#### File explorer, Form generic

- Compact Explorer controls and mobile Form footer use actual Core `sm` buttons (32px visual, 48px touch target).
  - Selection Move is inside the selection band. Form renderer owns internal gaps; the page/dialog consumer owns outer gutter and safe-area.

### Fixed

#### File explorer

- Legacy Explorer `SdFileExplorerActionLeaf` and `SdFileExplorerActionGroup` retain callable `click` interfaces; additive definition types accept canonical `onClick` callbacks throughout the actual action component.
- Compact touch error folder rows keep wrapping when commands are present; a long destination picker stays inside consumer-supplied short Explorer hosts and retains a scrollable footer.
- Explorer destination-picker Tab/Shift+Tab ownership, dark surfaces, current selection/search move eligibility, changed-provider stale-response rejection and accepted-move cache refresh.
- Per-item Move rows permit the full Core48px touch span without clipping; filenames keep ellipsis and narrow rows can wrap without overlapping touch targets. Retry controls retain readable labels on narrow layouts.

#### Form builder

- Form builder/page-strip scrolling reveals selected/focused long labels. Dynamic helper/error heights, radio label wrapping, renderer tab scrolling/focus and blocked linear navigation remain usable on narrow screens and enlarged text.

#### Form generic

- Form navigation reacquires owned controls after consumer replacement/removal while validation is pending and checks cancellation before touching replacement schema controls.
  - Global validation configuration includes fields from every page; page changes dismiss stale delete Undo toasts, and page metadata edits seal history through Core `sdBlur`.

### Release tooling

#### General

- The reviewed3.1 contract compares exact same-major3.0 npm packages. The existing four-artifact OIDC transaction, immutable integrity checks, strict consumers and postpublish-only docs/page workflow remain release gates.
- Explicit Form signal types keep v19 declarations stable across repeated builds without changing their accepted values or weakening the package fingerprint guard.

## [3.0] - 2026-10-02

Packages `19.3.0` · `20.3.0` · `21.3.0` · `22.3.0`, validated against `*.2.15`.

> [!IMPORTANT]
> **Before upgrading:** `export.max` is now enforced for Excel and CSV export, editor output HTML goes through `sdSanitizeEditorHtml`, `SdUtilities.download(url)` requires a safe resource URL for anything that is not an absolute http(s) URL, the new schema `SdFormGenericSchema` replaces `SdFormGeneric` (stored schemas must be migrated once) and `SD_FORM_GENERIC_CONFIGURATION` is replaced by `provideSdFormGeneric()`, and a custom typed `I18nCatalog` must add the new keys. E2E selectors that assumed the old tooltip, toast or upload-file markup may need updating.

### Changed (BREAKING for consumers)

#### Editor, Mini-editor

- Output HTML (`[(model)]`, the form value, `sdChange`, `upload()`) goes through the allowlist filter `sdSanitizeEditorHtml`.
  - CKEditor formatting is kept; `<script>`, `<style>`, `<iframe>`, form controls, every `on*` attribute, links outside http/https/mailto/tel/relative/`#` and image sources outside http/https/`blob:`/relative/`data:image/*` are removed. Loaded content that needs filtering is written back once and the control is marked dirty. The mini-editor link dialog only accepts `https`, `http`, `mailto` and `tel` (`link.allowedProtocols`). Filter stored HTML rendered elsewhere with the same function:

  ```diff
  - <div [innerHTML]="article.body | sdSafeHtml"></div>
  + <div [innerHTML]="sanitize(article.body) | sdSafeHtml"></div>
  + // sanitize = sdSanitizeEditorHtml from '@sdcorejs/angular/utilities/extensions'
  ```

#### Form generic

- **New schema `SdFormGenericSchema` replaces `SdFormGeneric`.**
  - `<sd-form-builder>` and `<sd-form-render>` read and write the new schema only — this is its first version (no `schemaVersion` field) and there is no automatic conversion, so stored schemas must be migrated once. The tree is fixed: `pages[] → group | field`, groups hold fields and do not nest; this release designs and renders the first page (other pages and `navigation` are kept for the tabs/steps release).

  ```diff
  - const form: SdFormGeneric = {
  -   components: [
  -     {
  -       id: 'a', key: 'email', type: 'textfield', subtype: 'email', label: 'Email',
  -       layout: { columns: '6', mobileColumns: '12' },
  -       validate: { required: true, maxlength: 120 },
  -       properties: { viewed: false, visibleWhenExpression: { key: 'e', type: 'combinator', combinator: '&&', conditions: [/* … */] } },
  -     },
  -     { id: 'br', type: 'break' },
  -     { id: 'c', key: 'district', type: 'select', label: 'District', valuesKey: 'districts', properties: { query: { provinceId: '${province}' } } },
  -   ],
  -   variables: [{ id: 'v1', key: 'tenantId', label: 'Tenant' }],
  -   validations: [{ type: 'function', code: 'BUDGET', alert: 'error' }],
  - };
  + const schema: SdFormGenericSchema = {
  +   pages: [{
  +     id: 'main',
  +     elements: [
  +       {
  +         id: 'a', key: 'email', type: 'textfield', subtype: 'email', label: 'Email',
  +         layout: { span: { desktop: 6 } },                    // tablet follows desktop, mobile is a full row
  +         validation: { required: true, maxLength: 120 },
  +         rules: { visible: { field: 'agree', operator: 'EQUAL', data: true } },   // Filter from @sdcorejs/utils
  +       },
  +       {
  +         id: 'c', key: 'district', type: 'select', label: 'District',
  +         layout: { newRow: true },                            // replaces the break element
  +         options: { source: 'catalog', catalog: 'districts', params: [{ name: 'provinceId', value: { field: 'province' } }] },
  +       },
  +     ],
  +   }],
  +   variables: [{ key: 'tenantId', label: 'Tenant' }],
  +   validations: [{ type: 'function', validator: 'budget', alert: 'error' }],
  + };
  ```

  Property mapping: `components` → `pages[0].elements` (group `components` → `elements`); `layout.columns` / `layout.mobileColumns` → `layout.span.desktop` / `layout.span.mobile` (numbers, plus the new `tablet` level); a `break` element → `layout.newRow: true` on the next field; `validate.*` → `validation.*` with `minLength`, `maxLength`, `maxItems` (was `maxOfItems`), `pattern: { value, message }` (was `pattern` + `patternErrorMessage`) and `'today'` (was `'TODAY'`); `properties.{hidden, viewed, hyperlink, multiple, direction, precision, currency}` and group `properties.{icon, color, collapsible}` → top-level properties; `properties.{visible,hidden,disabled,required}WhenExpression` (`SdFormGenericExpression`) → `rules.{visible, hidden, disabled, required}` stored as `Filter`; `values` → `options: { source: 'static', items }`; `valuesKey` + `properties.query` / `properties.setVariables` → `options: { source: 'catalog', catalog, params, fill }` with structured value refs (`{ field }`, `{ variable }`, `{ value }`) instead of `${key}` strings; upload `properties.{type, max, maxSize, args}` → `accept`, `maxFiles`, `maxSizeMb`, `params`; html `template` + `properties.{variables, queries, query}` → `definition`, `variables` (a record), `query`; validation `{ type: 'expression', expression, message }` → `{ type: 'filter', filter, message }` and `{ type: 'function', code }` → `{ type: 'function', validator }`; variables drop `id`. The `table` and `checklist` field types and the `break` element are gone (a table field returns in a later release). `hyperlink` now URL-encodes every `${key}` value: keep the scheme, host and `/` separators in the template text — a template such as `${baseUrl}/x` or `/files/${path}` whose value carries them must be rewritten.

- **Component API.** `<sd-form-builder>` binds `[(schema)]` (a `model()`); `<sd-form-render>` takes `[schema]` and a `[(value)]` model that always emits a new object and never mutates the one you pass.

  ```diff
  - <sd-form-builder [formGeneric]="form()" (sdChange)="form.set($event)"></sd-form-builder>
  + <sd-form-builder [(schema)]="schema"></sd-form-builder>

  - <sd-form-render [configuration]="config" [form]="form" [entity]="entity" [properties]="keys"></sd-form-render>
  + <sd-form-render [schema]="schema()" [(value)]="value" [form]="form" [variables]="variables" [keys]="keys"></sd-form-render>
  ```

  ```diff
  - const errors = await render.getValidationMessages('error');
  - if (errors === undefined || errors.length) return;
  + const { valid, messages } = await render.validate();   // { valid, messages: { error: [], warning: [] } }, never undefined
  + if (!valid) return;
  ```

  Removed from the builder: `[formGeneric]`, `(sdChange)`, `getForm()`, `getComponents()`, `getVariables()` and the `components` / `variables` / `validations` accessors — use `[(schema)]` and `getSchema()`. Removed from the renderer: `configuration`, `entity`, `defaultEntity`, `properties`, `getValidationMessages()`, `entity` / `formValue` / `loadCompleted` fields, the `setVariables` subject, and the `onLoaded`, `beforeSubmit` and `onChange.setValues` hooks — use `[schema]`, `[(value)]`, field `defaultValue`, `[keys]`, `[variables]` and `validate()`. Labels sit above the controls by default (`labelPlacement="top"`); `labelPlacement="float"` restores the Material floating label.

- **Configuration.**
  - `SD_FORM_GENERIC_CONFIGURATION` is replaced by `provideSdFormGeneric()`. Catalogs replace selection definitions and `getValues`; the components never call HTTP. A `function` validation whose validator is not registered now **fails closed** (an error message, `valid: false`) instead of passing.

  ```diff
  - { provide: SD_FORM_GENERIC_CONFIGURATION, useValue: { form: { selections, getValues, htmls, validation: { functions } } } }
  + provideSdFormGeneric({
  +   catalogs: [{ id: 'districts', label: 'Districts', params: [{ name: 'provinceId', label: 'Province' }], load: params => api.districts(params) }],
  +   htmlDefinitions,
  +   validators: [{ id: 'budget', label: 'Budget', validate: value => (value['amount'] > value['budget'] ? 'Over budget' : null) }],
  +   breakpoints: { tablet: 700 },   // optional, partial override of SD_FORM_GENERIC_BREAKPOINTS
  + })
  ```

- **Removed exports.**
  - Runtime: `SdFeelExpression` (`<sd-feel-expression>`), `sdEvaluateExpression`, `sdExpressionToJavascriptExpression`, `sdTemplateToCondition`, `sdGetAttributes`, `sdGetComponentAttributes`, `sdGetVariableAttributes`, `sdGetDatetimeValue`, `sdGenerateId`, `sdGenerateKey`, `sdFormatComponent`, `SD_FORM_BUILDER_COMPONENTS`, `SD_COMPONENT_ICONS`, `SD_TABLE_COLUMN_TYPES`, `SD_ATTRIBUTE_OPERATORS`, `SD_DAY_INFO_TYPES`, `SD_DAY_INFO_PREVIOUSES`, `SdFormGenericOperators`, `ValidationAlerts` and `SD_FORM_GENERIC_CONFIGURATION`. Types: `ISdFormGenericConfiguration`, `IWorkflowConfigurationForm`, `SdFormGeneric`, `SdFormRenderConfiguration`, `SdFormRenderEntity`, `SdFormGenericArgs`, `SdFormGenericComponent`, `SdFormGenericComponentBase`, `SdFormGenericValues`, `SdFormGenericChecklist`, `SdFormGenericTable`, `SdFormGenericTableColumn`, `FormRenderComponentTableColumnValues`, `SdFormGenericBreak`, `FormBuilderComponent`, `FormBuilderComponentGroup`, `SdFormGenericExpression`, `SdFormGenericExpressionCondition`, `SdFormGenericOperator`, `Attribute`, `DayInfo`, `SdFormGenericSelectionItem`, `SdFormGenericSelectionStaticItem`, `SdFormGenericDefinitionSelection`, `SdFormGenericDefinitionTable`, `SdFormGenericDefinitionHtml`, `SdFormGenericValidationFunction` and `SdFormGenericValidationConfiguration`. These names are kept with a **new shape** (see the property mapping above): `SdFormGenericLayout`, `SdFormGenericVariable`, `SdFormGenericGroup`, `SdFormGenericTemplate`, `SdFormGenericValidation` and the field interfaces `SdFormGenericTextfield`, `SdFormGenericTextarea`, `SdFormGenericNumber`, `SdFormGenericSelect`, `SdFormGenericRadio`, `SdFormGenericCheckbox`, `SdFormGenericDatetime`, `SdFormGenericChipString`, `SdFormGenericChipCalendar`, `SdFormGenericUpload` and `SdFormGenericHtml`. The entry point now exports five runtime symbols — `SdFormBuilder`, `SdFormRender`, `SdFormRenderService`, `provideSdFormGeneric`, `SD_FORM_GENERIC_BREAKPOINTS` — plus the schema, field and configuration types.
- **Layout follows the form width at three levels.**
  - The renderer picks desktop (≥ 1024 px), tablet (600–1023 px) or mobile (< 600 px) from its **own** width, not the viewport, where 2.15 had a single 768 px switch. `[breakpoint]` forces a level. Tablet inherits the desktop span and mobile defaults to a full row, so a schema that only sets `span.desktop` keeps its desktop rows on tablet-width forms.

#### i18n

- New catalog keys `core.notify.close`, `core.form.select.clear`, `core.component.table.export-max-exceeded`, `core.component.preview-video.error`, `.retry`, `.download` and `.unsupported`. A custom typed `I18nCatalog` must add them.
- 217 new catalog keys — `core.component.form-builder.*` (210), `core.component.form-generic.validator.{integer,precision,number}`, `core.component.form-generic.validation.{unregistered,failed}`, `core.form.input.minlength` and `core.form.textarea.minlength` — and 54 `core.component.form-builder.*` keys of the previous builder removed.
  - A custom typed `I18nCatalog` must add and drop them.

#### Notify

- The toast container keeps two visually hidden live regions (`data-autoid="services-notify-live-polite"` and `services-notify-live-assertive`) that announce each toast; toasts no longer carry `aria-live`.
  - The close button is `type="button"` with the i18n label `core.notify.close`, and a toast pauses its timer while hovered or focused. Selectors that count the container's children must skip the two regions.

#### Table

- `export.max` is now enforced for Excel and CSV export (it was declared but never read).
  - The table total is checked before any data is fetched, and the `{ items, total }` totals and fetched row count are checked again while exporting; above the limit no file is written and a warning toast shows `core.component.table.export-max-exceeded`. Only a positive finite number is a limit — unset, `0`, negative or `NaN` stays unlimited; `export.type: 'custom'` is unaffected.

  ```diff
    export: {
  -   max: 5000, // ignored before 3.0
  +   max: 5000, // now blocks exports above 5,000 rows
    }
  ```

#### Tooltip

- `sdTooltip`: the bubble has `role="tooltip"` and an id referenced by the trigger's `aria-describedby` while it is shown; it opens on keyboard focus, stays open while the pointer is over the trigger or the bubble, and `Escape` hides it.
  - E2E selectors that assumed the old bubble markup may need updating. `MatTooltip` usages are unchanged.

#### Upload file

- The document name is a `<button type="button" class="c-file-name">` instead of `<a href="javascript:;">`; the link look is unchanged.

#### Utilities

- `SdUtilities.download(url)` with a string that is not an absolute http(s) URL now requires a safe resource URL — relative paths, `blob:`, `data:image/*` and `data:application/pdf`.
  - `javascript:`, `vbscript:` and other `data:` URLs are refused with a dev-mode warning. Preview image/PDF downloads and the upload-file document link apply the same guard.

  ```diff
  - SdUtilities.download('data:text/html,...');
  + SdUtilities.download(URL.createObjectURL(new Blob([html], { type: 'text/html' })), 'report.html');
  ```

### Added

#### API

- API handlers work from lazy routes, with no library change (`@sdcorejs/angular/services/api`).
  - `SdHttpInterceptor` is registered at the root injector and read `SD_API_CONFIG` once at construction, so a library that provided `{ provide: SD_API_CONFIG, multi: true }` in an NgModule loaded with `loadChildren` lost every handler without any error: no headers, no `beforeRemote` / `afterRemote`, no error toast. Now the root `SdApiHandlerRegistry` reads the `SD_API_CONFIG` entries of each injector that the Router creates for a route (`Route.providers`, or the NgModule of `loadChildren`). It registers them in the same navigation, before guards, resolvers and components run, and removes them when that injector is destroyed. Libraries keep their existing provider. A lazy handler exists only after its route has been navigated to, so a shell that calls a library's host itself before that, for example in a guard on a parent route, must keep a root handler for that host.
- `provideSdApiConfiguration(Configuration | value)` registers a configuration for any scope, including one that the Router does not create.
  - `provideSdApiConfiguration` registers the configuration in a root registry when its scope's injector is created and removes it when that injector is destroyed. The same declaration therefore works in root providers, an eager NgModule, a lazy `Route.providers` and a `loadChildren` module. The interceptor and `SdApiService` now resolve handlers per request from the root list plus the registry, and root `SD_API_CONFIG` providers keep working unchanged. `SdApiModule` still does not call `provideHttpClient`.

#### Form builder

- `<sd-form-builder>` is an embedded designer — toolbar Design / Preview / Schema, **Desktop / Tablet / Mobile** and undo / redo; presets palette (Text, Email, Phone, URL, Password, Integer, Decimal, Currency, Percent are `subtype` on `textfield` / `number`); canvas with in-place groups; inspector.
  - Resize and the _Layout_ tab write the span of the level in view and show the inherited value (_Same as Desktop_ / _Default_); _Start a new row_ sets `layout.newRow`. Drag and drop (Pointer Events, one planner for the indicator and the commit), 100-step undo, key rename that updates every structured reference (rules, catalog params/fill, upload params, html query, form validations), Undo toast after a delete, and keyboard paths for every drag. Preview is the real renderer forced to the level in view (tablet 768 px, mobile 390 px frames). Elements of an unknown `type` are kept unchanged and shown as unsupported.

#### Form render

- `[(value)]` model, `[variables]`, `[breakpoint]`, `[keys]`, `labelPlacement` (`'top'` default, `'float'`), `validate()` and `upload()`; rules and form validations evaluate `Filter` against `{ ...value, ...variables }`; select / radio options from a static list or a portal catalog (`load`, optional `search` and `labels`) with `params` and `fill`.
  - `SdFormRenderService.viewEntities(schema, entities)` formats values for lists.

#### Forms

- `labelPlacement: 'float' | 'top'` (type `SdLabelPlacement` in `@sdcorejs/angular/forms/models`) on `sd-input`, `sd-input-number`, `sd-textarea`, `sd-select`, `sd-date`, `sd-datetime`, `sd-chip` and `sd-chip-calendar` — default `'float'`, so existing screens are unchanged.
  - `sd-label` gains `for` and `labelId`. `sd-input` accepts `type="tel" | "url"`, `inputmode` and `autocomplete`; `sd-input-number` accepts `inputmode`; `sd-textarea` accepts `minlength`.

#### Highlight

- `sd-highlight` (`@sdcorejs/angular/components/highlight`): highlights a term in text without diacritics or case (including đ/Đ), rendering only text and `<mark>`; `sdNormalizeSearchText()` and `sdFindHighlightRanges()` in `@sdcorejs/angular/utilities/extensions`.

#### i18n

- `I18nService.locale()`: BCP 47 locale of the current language (`vi-VN`, `en-US`, `ja-JP`, `ko-KR`, `zh-CN`).

#### Icon

- Add default Lucide aliases for `broken_image`, `crop`, `flip`, `lock_open`, `photo_size_select_large`, `redo`, `rotate_left`, `tune`, `undo` and `zoom_out` (and the matching Material aliases).
- Tile shape (`@sdcorejs/angular/modules/icon`): new type `SdIconShape = 'square' | 'circle' | 'none'` for the decorative icon tile of `<sd-section>` (header), `<sd-inform>`, `<sd-data-state>`, `SdNotifyService` toasts and `SdConfirmService` dialogs.
  - Set it per instance with the `iconShape` input (`sd-section`, `sd-inform`, `sd-data-state`) or the `iconShape` option (`success`/`info`/`warning`/`error`, and all six confirm methods), or app-wide with `provideSdIcon({ defaultShape })`; the instance value wins. `none` drops the background but keeps the tile size. Each tile carries `data-icon-shape`, and the CSS custom property `--sd-icon-shape-radius` (default `var(--sd-radius-8, 8px)`) sets the square radius.

#### Image editor

- Add `SdImageEditor` (`@sdcorejs/angular/components/image-editor`), an inline editor for one still JPEG, PNG or WebP passed as a `File`/`Blob`.
  - It only edits — there is no Apply/Cancel footer: the consumer places its own buttons and calls `getResult()` (`SdImageEditorResult`: `blob`, `file`, `fileName` with the real extension, `mimeType`, `width`, `height`, `size`, `quality`, `edits`, `sizeLimited`), `getFile(fileName?)` or `getBlob()`; `reset()`, `undo()`, `redo()`, `rotate()`, `flip()` and `fitToView()` are public, and `status()`, `dirty()`, `edits()`, `sourceInfo()`, `error()`, `canUndo()`, `canRedo()` are read-only signals. Tools: crop with handles, keyboard and X/Y/width/height fields (`sd-input-number`, committed on blur/Enter); ratio chips (Free, 1:1, 4:3, 16:9, 3:4) and a "Keep ratio" row that locks or frees the crop shape (shown locked and disabled with `lockAspectRatio`, the reason in an info-icon `sdTooltip`); crop, output-size and format fields keep the Core floating label; 90° rotation; horizontal/vertical flip; output size that always follows the crop ratio (never stretched, no accidental upscaling); zoom/pan and fit that never affect the export; bounded undo/redo of small edit objects and reset in the toolbar; output format in an `sd-select` (JPEG/PNG/WebP, probed per browser and verified from the encoded bytes), quality and JPEG background; the real encoded size measured after each change. `(failed)` reports source errors; `getResult()` rejects with `SdImageEditorError` codes (`not-ready`, `format-unsupported`, `render-failed`, `encode-failed`; source codes `unsupported-format`, `animated`, `source-too-large`, `source-too-many-pixels`, `decode-failed`). EXIF orientation is applied once by the decoder; exports are drawn from the full-resolution source with the same matrices as the preview. Configurable `limits` are checked on the header before decoding. The editor never fetches, uploads, downloads or overwrites; `sd-upload-file` and `sd-file-explorer` do not import it. Ships JSDoc, API documentation, 56 i18n keys in the five catalogs, two theme tokens (`--sd-image-editor-checker-light/dark`) and a showcase with avatar, banner, modal (consumer footer), error, `sd-upload-file` (edit an uploaded evidence photo, keep the original) and `sd-file-explorer` (save an edited copy, `reload()`) demos.

#### Preview video

- `sd-preview-video` in `@sdcorejs/angular/components/preview`: native video preview from a URL or `Blob`, with poster, error/unsupported states, retry and a guarded download.

#### Select, Autocomplete

- Opt-in `virtualScroll` and `itemSize`.
  - Only the rows in view are rendered, the list is not cut at `limit`, and the keyboard reaches every row (select: arrows, PageUp/PageDown, Home/End, typeahead; autocomplete: arrows with wrap). In virtual mode `sd-select` owns its value, so selected rows scrolled out of view are kept. Default off: the non-virtual panels are unchanged.

#### Theme

- Tokens: `sd.theme()` also emits colour ramps `--sd-{primary,secondary,info,success,warning,error,neutral}-{50…950}`, semantic roles (`--sd-status-*-bg/fg`, `--sd-link`, `--sd-surface-inverse`, `--sd-text-on-solid`, `--sd-border-focus`, `--sd-border-danger`, `--sd-overlay-backdrop`, `--sd-focus-ring-color`), non-colour scales (`--sd-space-*`, `--sd-radius-*`, `--sd-shadow-*`, `--sd-z-*`, `--sd-duration-*`, `--sd-ease-standard`, `--sd-font-size-*`, `--sd-font-weight-*`, `--sd-line-height-*`, `--sd-focus-ring-width/offset`) and per-component tokens (`--sd-{component}-{part}`).
  - The light output keeps every 2.15 declaration and value.
- Modes: `sd.theme($mode: 'light' | 'dark' | 'auto')` for the default palette, with Material's dark colour tokens and `color-scheme`; `sd-core.scss` switches with `data-sd-theme="dark"` / `"light"` on `<html>`.
  - Named presets stay light — combining them with dark or auto stops the Sass build. New guide `assets/THEME.md` and a showcase _Theme & tokens_ page (swatches, ramps, scales, measured contrast table, dark toggle).
- `@sdcorejs/angular/utilities/theme`: `readSdTokens()`, `SdColorToken`, `SD_COLOR_TOKENS` for reading resolved colours from TypeScript.

#### Tooling

- `npm run check:scss-hex` (raw hex and focus-outline check for library SCSS/TS, `--report --literals` for scale literals), an ESLint rule for hex colours in library TS and templates, `test:theme` now includes the contrast matrix, `test:theme-token-list`, and a CI scripts job on Node 22.22.3.
  - Release tooling accepts an `x.0` suffix with an explicit lower-minor baseline (`--baseline-suffix`, `deploy.ps1 -BaselineSuffix`, `baselineSuffix` in the release snapshot).

#### Utilities

- `sdIsSafeResourceUrl()` and `sdSanitizeEditorHtml()` exported from `@sdcorejs/angular/utilities/extensions`.

### Changed

#### API

- Handler selection: when several handlers match a URL, the one with the **longest** matching host prefix (origin plus path) wins.
  - It used to be the first match in registration order, so when libraries share a gateway and differ by context path, provider order decided which handler received a request. Now `https://gw.example/bpm` wins over `https://gw.example` in either order; equally long prefixes keep registration order, with root providers first. If a broad host listed first was shadowing a more specific one on purpose, remove the broad host from that handler. Host matching itself (origin plus segment-aware path, blank hosts match nothing) is unchanged. `@sd-angular/core` 19.0.41 ships the same registry API and the same longest-prefix rule, but it keeps a raw `url.startsWith(host)` match.

#### Dependencies

- `@sdcorejs/utils` is upgraded from `1.1.4` to `1.2.5` on every line (a runtime dependency of the package, pinned exactly).
  - Consumers that import `@sdcorejs/utils` directly get the 1.2 contract: see its `MIGRATION-1.2.md`. The notable changes are that `getNestedValue` returns `T | undefined` and rejects property paths with whitespace, `normalizeAsync` returns a structural subscribable rather than an RxJS `Observable`, `BrowserUtilities.upload` rejects with `FilePickerCancelledError` when the picker is cancelled or times out instead of resolving empty, the date and number helpers are stricter, and a class that extends a `@sdcorejs/utils` error must declare its own `static override readonly errorName: string` (1.2.5). Behaviour of `@sdcorejs/angular` itself is kept:
  - Cancelling the file picker still produces no error: `sd-upload-file` shows no toast, `SdApiService.upload()` resolves `undefined` without a request, and `SdExcelService.upload()` resolves `{ items: [], file: null }`. 1.2.5 is needed for this in a bundled application: with 1.2.4 the cancel error thrown by one utils entry point was not `instanceof` the class the library imports from another, so the cancel surfaced as an error.
  - Table columns and row groups whose `field` is a backend key with spaces or `*` (for example `'Số phòng ngủ'`, `'Loại sản phẩm*'`) work as with 1.1.x. Cells, `lazy-values`, aggregates, quick search, local filter and sort, and export read such a key literally, or split it on dots, through own properties only; `__proto__`, `prototype` and `constructor` read as empty. Without this, the strict 1.2 path parser fails the whole read with "Không thể tải dữ liệu". Fields that are valid paths are read exactly as before.
  - Public async configuration slots keep accepting RxJS Observables of the same or a narrower type, as with 1.1.x. `MaybeAsync` from 1.2.0-1.2.3 rejects, for example, `Observable<string>` for `string | null | undefined` or an Observable of a subtype. The affected slots are the `sd-breadcrumb` `label`, the auth `signout` / `changePassword` / `authInfo`, the layout `sidebar` / `userInfo` factories, and the permission `loadPermissions` / `getToken`; each is typed `MaybeAsync<T> | Observable<T>`. 1.2.4 fixes the root cause in `@sdcorejs/utils` itself: `SubscribableLike.subscribe` no longer accepts `null` as its first argument, so narrower Observables fit `MaybeAsync<T>` in application code too. Only a literal `null` passed as the first `subscribe` argument on a `SubscribableLike` value is now rejected; pass `undefined` or omit it.
  - Table cells with backend timestamps carrying microsecond fractions or a colon-less offset are formatted as before; 1.2.3 is the first 1.2 release that restores them (1.2.0-1.2.2 rendered them as `--`).

#### File explorer

- Video files (`mp4`, `mov`, `webm`, …) play in `sd-preview-video` in the file detail, so `option.preview` is now also called for them. For large videos return a URL (signed or streamed) rather than a `Blob`.

#### Form render

- `defaultValue` fills a key only while it is `undefined` (a value the user cleared is not refilled), never in viewed mode and never for the password preset; `validation.minLength` applies to `textarea` and `validation.maxItems` to chip fields, and chip fields show their values in viewed mode.
- A viewed field is not validated (its `required` and constraints never fail `validate()`); on a multiple value `EQUAL` / `NOT_EQUAL` mean "one selected item equals" / "none equals"; an untouched checkbox counts as `false`; a `number` without `subtype` shows 3 decimals in viewed mode, like its input; an invalid `validation.pattern` is ignored instead of breaking the field; an `AND` / `OR` group without conditions is no condition (a rule that is only an empty group does not apply); values inserted into a `hyperlink` are URL-encoded; a key that is an `Object.prototype` name (`__proto__`, `constructor`…) is refused by the builder and its field is skipped by the renderer.
  - `provideSdFormGeneric()` in a route's `providers` applies to the builder, the renderer and `SdFormRenderService` under that route.

#### i18n

- Dates and numbers formatted by the library (date/datetime min/max messages, query-bar values, home page, 403/404 pages) follow `I18nService.locale()` instead of always `vi-VN`.

#### Icon

- Icon tiles of `<sd-section>`, `<sd-inform>`, `<sd-data-state>`, notify toasts and confirm dialogs are square with an 8px radius instead of round.
  - Keep the round tiles app-wide with `provideSdIcon({ defaultShape: 'circle' })`, or per instance with `iconShape="circle"`. The inform tip variant stays flat and transparent. `ISdIconResolvedConfiguration` now includes `defaultShape`: build hand-made `SD_ICON_CONFIGURATION` values with `resolveSdIconConfig(...)`, which fills it.

#### Table

- A failed server read or configuration clears the rows, total, aggregate totals and non-preserved selection of the previous read before the error panel is shown, so rows and a load error are never displayed together and stale rows never look like the result of a new filter.
  - `retryRead()` still replays the exact failed snapshot. This replaces keeping the old rows beside the error.
- A `values` column whose `option.items` lookup rejects or throws no longer fails the table. The lookup is logged and left uncached, so its cells show raw codes, the rows still load, and the next configuration retries the lookup.

#### Theme

- Components read colours, radii, font sizes/weights, line heights, motion and z-index layers from the new tokens, each with its 2.15 value as fallback; light rendering is unchanged.
- Focus rings use `--sd-focus-ring-color` (a component's own colour hook keeps priority). The breadcrumb focus ring now uses the primary colour instead of the info colour; controls whose hook was unset now show the primary ring.

### Fixed

#### Button

- A keyed `@for` of `sd-button-item` / `sd-button-item-divider` (for example `track group.id`) no longer throws `NotFoundError` from `insertBefore` when the list is reordered or an entry is inserted before the last one.
  - The button no longer moves entry hosts into a hidden container after rendering; they stay where Angular projects them, in the trigger's label slot, hidden and without text, so the label and the icon-only footprint are unchanged. `track $index` workarounds can go.

#### Docs

- The "Related" links at the end of the auth, keycloak and permission module docs point at the sibling module folders (for example `../keycloak/sd-keycloak.md`) and at `services/cache/sd-cache.md`.
  - The old `./sd-*.md` targets returned 404 on GitHub and in the raw published docs.

#### File explorer

- Let the detail preview shrink (down to 140 px for images and 240 px for PDFs) so the name, type, size and date stay visible without scrolling on short explorers.

#### Form render

- A group's `color` now colours its icon (`sd-section [iconColor]`); it used to be saved by the builder but ignored at render time. Unset still means `primary`.

#### Notify

- Toast announcements are reliable (persistent live regions) and the close button has an accessible name.

#### Showcase

- The "View demo source" link on each documentation page points at the root `showcase/` workspace (`showcase/src/app/pages/…`) instead of the removed `versions/v19/projects/showcase` path, which returned 404 on GitHub.
  - `npm run test:scripts` now checks that every registry entry links to the demo file its page loads.

#### Side drawer

- Locking page scroll adds the scrollbar width as right padding, so the page no longer shifts when a drawer opens.

#### Table

- A display callback that throws or rejects (`transform`, `htmlTemplate`, `tooltip`, `useBadge`, `lazy-values` `views`) no longer turns a successful server read into the "Không thể tải dữ liệu" error.
  - Only that cell falls back to its raw value (arrays joined with `, `, empty values `--`); the error is logged once per column for each format pass and the read stays `ready`/`empty`. Only a failing loader is a read error.
- A successful empty server read shows the three illustrated empty states again, as local tables do: filter returned nothing, required external filter not chosen, or no data yet, with `SD_TABLE_CONFIGURATION.images` (`filterEmpty`, `filterRequired`, `dataEmpty`).
  - It had shown a single generic "Chưa có dữ liệu" panel. A projected `sdDataStateTemplate` still renders the empty state, and the empty region only appears when the table has no rows.

#### Tooltip

- Meets WCAG 1.4.13 (hoverable, dismissible with Escape, persistent while hovered or focused).

## [2.15] - 2026-09-24

Packages `19.2.15` · `20.2.15` · `21.2.15` · `22.2.15`.

### Added

#### File explorer

- Add `SdFileExplorer` (`@sdcorejs/angular/components/file-explorer`), a storage-agnostic Google-Drive-like browser in one element — lazy folder tree, breadcrumb, list/grid, debounced search in the current folder, a file detail drawer (images, on-demand PDF viewer, fallback, metadata, download, share link), multi-file upload with drag-and-drop and a 3-slot queue, downloads, cancel/retry transfer queue, folder creation and a compact layout below 720 px of its own width.
  - Configured through `SdFileExplorerOption` callbacks (`list`, optional `search`, `preview`, `download`, `share`, `upload`, `createFolder`); UI for an absent callback is hidden, and `(open)` emits once per opened file. The file detail reuses `sd-side-drawer`, opened in the explorer item area (right of the folder tree, below the header) through the new `container` input, so search, upload, the folder tree and the transfer queue stay usable. File-type icons come from an embedded 45-icon SVG set (136 extensions, compound suffixes, dot-files and MIME fallbacks) that needs no consumer asset configuration; maintainers regenerate it with `npm run generate:file-explorer-icons`, guarded by `npm run test:scripts`. Ships JSDoc, API documentation and an interactive showcase with an in-memory drive.

#### Icon

- Add default Lucide aliases for `folder_open`, `format_list_bulleted`, `grid_view` and `swap_vert`.

#### Side drawer

- Add `container` (`HTMLElement | ElementRef<HTMLElement>`) to open the drawer inside an element instead of over the viewport.
  - Panel and backdrop stay within that element, page scroll stays unlocked, a static container becomes the positioning context while the drawer lives in it, and the narrow layout follows the container width. `null` (default) keeps the current behaviour.

### Fixed

#### Button

- Icon-only buttons use `tooltip` as their accessible name (`aria-label`), so screen readers no longer announce them as unnamed buttons.

#### Preview PDF

- Draw the light-theme "PDF" file tile label in the danger colour; it used the pale error tint and was nearly invisible.

## [2.14] - 2026-09-22

Packages `19.2.14` · `20.2.14` · `21.2.14` · `22.2.14`.

> [!IMPORTANT]
> **Before upgrading:** Core UI now owns its default colors instead of implicitly inheriting Material system colors; apps relying on Material-owned Core colors must opt in with `sd.theme($source: 'material')` after loading Core styles.

### Changed (BREAKING for consumers)

#### Theme

- Core UI now owns its default colors instead of implicitly inheriting Material system colors. Core styles consume `--sd-*`; Material-only controls retain their own theme configuration.

- Apps relying on Material-owned Core colors must opt in after loading Core styles:

  ```diff
  - @include sd.theme();
  + @include sd.theme($source: 'material');
  ```

  Existing `sd.theme((...))` overrides remain supported and take precedence over either source.

### Added

#### Tab group

- Add per-instance `headerClass`, `headerStyle`, `bodyClass` and `bodyStyle` inputs with reactive cleanup and separate header/body styling.

#### Table

- Add typed column aggregates (SUM/AVERAGE/COUNT/MIN/MAX, raw-data callbacks and templates), local page/filtered scope, group/tree subtotals with lazy-data completeness, independent sticky total above existing footers, and shared mobile summaries.
  - Include public JSDoc, complete consumer examples and an interactive showcase.

#### Theme

- Add eight Core-owned light presets (`ocean`, `indigo`, `teal`, `copper`, `slate`, `forest`, `plum`, `rose`) through `sd.theme($preset: ...)`, with consumer override precedence, invalid-argument guards, palette contrast tests and complete style-guide usage/migration guidance.
  - The default palette and existing mixin calls remain unchanged.

### Fixed

#### Layout

- Add regression coverage for focused V1 tree branches/routes and V2 route/pin controls to keep visible navigation outside `aria-hidden` ancestors. Existing runtime markup already meets this requirement.

#### Tab router

- Isolate activation errors so subsequent menu navigation remains responsive.

#### Table

- Stop reload from invoking the previous option's loader while an input change is waiting for its effect; cover early reload, pending lookups, stale responses, teardown and retry with regression tests.
- Use compact parent headers and vertically centered standalone titles, align filters in a separate sticky row for grouped columns, and apply automatic filter visibility consistently at both levels.
- Use fixed white backgrounds for quick search and pagination with square corners and no toolbar divider; balance toolbar spacing and retain compact stacking on narrow containers.

## [2.13] - 2026-09-15

Packages `19.2.13` · `20.2.13` · `21.2.13` · `22.2.13`.

### Added

#### Inform

- Add compact `type="tip"` guidance with theme tokens, optional title, projected rich text and Angular bindings; include API documentation and five showcase examples.

### Fixed

#### Inform

- Use outline warning/error icons by default and center title-only content with the status icon.
- Prioritize projected content within the title/description/action region while preserving the status icon and close button; retain existing action-only projection behavior.

## [2.12] - 2026-09-15

Packages `19.2.12` · `20.2.12` · `21.2.12` · `22.2.12`.

### Fixed

#### Stepper

- Use round indicators with active fill/contrast, completed light and neutral pending states; align and unify bottom-label connector segments to remove the short dark lines.

## [2.11] - 2026-09-15

Packages `19.2.11` · `20.2.11` · `21.2.11` · `22.2.11`.

### Added

#### Button

- Declarative `sd-button-item` / `sd-button-item-divider` Action Popover, keyboard/focus support and dynamic children.
- Optional `openOnHover` boolean attribute (default false), with delayed pointer exit and preserved keyboard navigation.

#### Checkbox

- Add `size` to `sd-checkbox` using the shared `Size` type and `data-size` pattern from `sd-switch`: `sm` / `md` / `lg` (default `md`), with proportional box/icons and label spacing, retained touch targets, and showcase examples.

#### Tree

- Optional `showLines` boolean attribute and option for visible parent/child connectors; stronger parent titles and neutral expansion icons.

### Changed

#### Button

- Omit the Action Popover chevron for icon-only triggers or triggers with `suffixIcon`; table commands and overflow actions reuse this rule.

#### Tab group, Avatar

- Pills tabs use a light active background with consistent accent text on hover/focus; text avatars use light backgrounds and darker initials while retaining name colors and image behavior.

#### Table

- Reuse Button Action Popover for desktop command children, selection actions and export menus; retain consumer models and current row/selection context.

#### Tree

- Reuse the shared Button Action Popover for node commands, retaining command metadata and node callbacks.

### Fixed

#### Button

- Make disabled secondary icon-only text buttons visibly dimmer while preserving enabled, loading and labeled-button styles.

#### Checkbox

- Preserve checkbox size-specific label spacing with Angular Material 22 markup and keep unlabeled table-configuration checkboxes centered.

#### Table

- Inset the `sd-table` selection message/action toolbar by 8px on both sides so it does not touch the table edges.

## [2.10] - 2026-09-12

Packages `19.2.10` · `20.2.10` · `21.2.10` · `22.2.10`.

### Fixed

#### Query builder

- Stabilize the existing Query Builder overlay test fixture's viewport position while retaining clipping, clickability and flip-above assertions. Query Builder runtime behavior is unchanged.

#### Table

- `sd-table` renders its first successful response when `onFilter` restores URL/saved filters, including the `setFilter()` followed by `notReload` sequence used by Enterprise Console's tenant list.
  - Synchronous hook updates now hydrate the current request and controls before validation instead of cancelling their own read/render subscription. Recheck required tenant validity after hydration; preserve later filter/scope cancellation and explicit refresh/retry. Real-table HTTP regressions verify row DOM and totals as well as loader/request counts with POST dedupe disabled.

### Consumer upgrade

#### Enterprise Console

- Upgrade Core to `20.2.10` to fix the tenant list staying empty after a successful initial paging response.
  - No table or POST-dedupe workaround is required. Keep the independent layout/configuration and tab-router patch hunks, rebasing only their package version/guard as part of the dependency upgrade; the initial-read duplication patch removed for `20.2.9` stays removed.

## [2.9] - 2026-09-11

Packages `19.2.9` · `20.2.9` · `21.2.9` · `22.2.9`.

> [!IMPORTANT]
> **Before upgrading:** `@sdcorejs/angular/components/chart` and its chart component exports are removed, and Chart.js is no longer a Core UI dependency.

### Changed (BREAKING for consumers)

#### Chart

- Remove `@sdcorejs/angular/components/chart` and its `SdLineChartComponent`, `SdBarChartComponent`, `SdPieChartComponent`, and `SdDoughnutChartComponent` exports (also removed from the root/components barrels).
  - Chart.js is no longer a Core UI dependency; consumers choose, install, and configure their own chart library. `sd-org-chart` remains available.

  Migration: remove the Core UI chart imports and replace `<sd-line-chart>`, `<sd-bar-chart>`, `<sd-pie-chart>`, and `<sd-doughnut-chart>` in consumer templates. If retaining Chart.js, declare `chart.js` as a direct application dependency and own its canvas lifecycle and registration:

  ```diff
  - import { SdLineChartComponent } from '@sdcorejs/angular/components/chart';
  - // Component imports: [SdLineChartComponent]
  + import { Chart, registerables } from 'chart.js'; // installed by the consumer
  + Chart.register(...registerables);
  + // Create a Chart on the application's canvas and destroy it during teardown.
  ```

### Added

#### Form builder

- Form builder groups support `properties.collapsible` (default `false`), matching `sd-section`.
  - Enable it to expand/collapse groups in preview and form render while preserving child values and validation. Group conditions remain limited to visibility; disabled-when rules belong to child fields.

#### Sidebar V3

- Sidebar V3 supports independent expand/collapse of menu groups at every depth, with keyboard-accessible disclosure buttons.
  - Group state survives search and sidebar rail toggles; navigation opens the active branch, and selecting a group icon in the rail opens that group.

#### Switch

- `sd-switch` supports `size="sm | md | lg"` (default `md`) with matching track, handle, icon and focus-layer dimensions. Switches rendered inside `sd-table`, including consumer cell templates, use the compact `sm` appearance automatically.

### Fixed

#### Query builder

- Query builder's add-condition/group menu renders outside ancestor overflow, keeping both actions visible in short modal bodies. Backdrop/Escape dismissal and focus restoration keep the surrounding modal open.

#### Tab group

- Tab group pills clip hover/ripple effects to their rounded shape and retain the active fill on hover. Segmented tabs have a 4px gap so adjacent hover backgrounds remain separate.

#### Table

- `sd-table` hydrates configuration, asynchronous lookups and filters before one initial read.
  - Remove duplicate initial BehaviorSubject emissions and coordinate subsequent reads through one cancellable scheduler. Preserve manual/notReload filters, required tenant, quick search, inline/saved/URL filters, paging/sort, explicit refresh/retry and loading/error states; discard stale scope/destroy responses. POST caching and deduplication remain opt-in. Real-table HTTP regressions count both loader calls and requests with dedupe disabled.
- Table row-command children and selection-action menus use a compact white CDK menu with 36px rows, 18px icons and 8px corners.
  - Preserve child filtering, disabled commands, callbacks, keyboard navigation, focus restoration and overlay placement outside clipped cells; touch targets remain 44px.
- Hover-copy confirmation tooltips render in a CDK overlay above table rows and outside clipped cells. Scrolling, disabling and teardown clean up the overlay; initial rendering creates only one copy button.

#### General

- Side drawer, dialog and bottom-sheet headers/footers share a white background and use compact 12px vertical and 16px horizontal padding.
  - Body content also uses `12px 16px` padding on desktop and mobile, including its own top spacing below the separate header surface; mobile safe-area spacing and touch targets remain supported.

### Consumer upgrade

#### Enterprise Console

- After `20.2.9` is published and verified, update Core and the lockfile, then remove only the temporary patch that suppresses duplicate initial table reads/paging.
  - Remove POST dedupe only where it was added solely to mask this duplication; explicit refresh/retry must still send a new request. Rebase remaining Core patches independently and verify loader/request counts after a clean install.

## [2.8] - 2026-09-11

Packages `19.2.8` · `20.2.8` · `21.2.8` · `22.2.8`.

> [!IMPORTANT]
> **Before upgrading:** the expanded dropzone and the `appearance` input of `sd-upload-file` are removed.

### Changed (BREAKING for consumers)

#### Upload file

- Restore the compact `sd-upload-file` tile (default 50x50px) for table cells. Remove the expanded dropzone and `appearance` input; file drag/drop, keyboard access, preview and sorting remain supported.

  ```diff
  - <sd-upload-file appearance="compact" ...></sd-upload-file>
  + <sd-upload-file ...></sd-upload-file>
  ```

  Remove `appearance="dropzone"` or `[appearance]` bindings in the same way. `previewWidth` and `previewHeight` size the tile and thumbnails.

### Changed

#### Sidebar V3

- Match V1 navigation density and compact search, show menu icons only at the first level, and use text, ancestor rails and a current-route marker for deeper levels.
  - Flat search/Pinned/Recent shortcuts are text-only; preserve collapse, route, pin, storage and mobile behavior.

#### Table

- Table now contains quick search, rows and pagination in one white surface with 6px outer corners and 8px quick-search padding.
  - Consumers no longer need an extra presentation wrapper; scrolling and sticky headers stay on the existing table scroll area.

### Fixed

#### Forms

- Small form controls center their resting floating labels consistently with the focused placeholder and value, including select, input, date/time and textarea controls.

#### Loading

- Loading service overlay CSS now requires `.sd-loading[data-sd-loading-overlay]`; its spinner rules are scoped to the overlay's direct child.
  - Loading `SdButton` hosts keep their header position and size, Material spinner and click protection. Existing classes, API, reference ownership, stylesheet sharing and synchronous cleanup remain unchanged. Chrome rendering regressions cover page/drawer headers, close-button hit testing, unrelated class names and overlapping refs/services.

#### Table

- Table settings use compact rows with centered checkboxes and share the modal footer gutters, removing the extra content inset.

### Consumer upgrade

#### Enterprise Console

- After `20.2.8` is published and verified, pin `@sdcorejs/angular` to `20.2.8`, update the lockfile and rebase `patch-package`.
  - Remove only the `fesm2022/sdcorejs-angular-services-loading.mjs` diff block introduced by Console commit `4a36177`. Retain the configuration/layout token and tab-router hunks, rename the patch to `@sdcorejs+angular+20.2.8.patch`, and update the exact-version guard in `scripts/apply-core-ui-patches.mjs` to describe the remaining layout/tab-router patches. Verify clean install, Console loading-layout/shell regressions and the production bundle budget before deploying.

## [2.7] - 2026-09-09

Packages `19.2.7` · `20.2.7` · `21.2.7` · `22.2.7`.

### Added

#### Table

- Table supports an optional `filter.quickSearch` row: Enter commits the keyword, `containFields` and `equalFields` generate an OR group, and `values`/`lazy-values` dropdowns apply immediately.
  - Dropdowns support signal defaults, reactive visibility/disabled state, required values and user-only `onChange`. The applied `{ term, filters }` is available in `filterReq.quickSearch` even without search fields. `sdTableQuickSearchRightDef` lets consumers project optional UI on the right.

### Changed

#### Section

- Section header icons use a 32px circular soft background with a centered 20px glyph, matching `iconColor` across all six color tokens. Custom header slots and collapse behavior are preserved.

#### Sidebar V1

- Sidebar V1 dùng nền sáng, tổng chiều rộng 304px với thanh module 56px, tiêu đề đậm, khoảng cách gọn và Material Icons Outlined.
  - Menu 1–3 cấp phân biệt nhánh cha với mục đang chọn; avatar và nút thu gọn nhỏ nằm ở cuối thanh module. Giữ nguyên API, dữ liệu menu, routing, phân quyền, tìm kiếm và expand/collapse; không thêm vùng trống cho description.

#### Table

- Table external filters use small controls with inline errors hidden and a padded section body. Desktop tables use subtle 6px outer corners while retaining their existing scroll and sticky behavior.

#### General

- Confirm, Notify, Inform and Data-state now use circular status icon backgrounds, including compact Data-state. Existing icon sizes, semantic colors, layouts and interactions are preserved.

### Fixed

#### Badge

- Badge `type="icon"` giữ đúng kích thước icon, căn giữa với phần chữ và không co icon khi nội dung dài.

#### Confirm

- Confirm `withRadio` loại bỏ scroll dọc dư do baseline và vùng bấm M3 tràn khỏi hàng radio; giữ vùng bấm 48px, khả năng cuộn danh sách dài và wrap lựa chọn trên mobile.

#### Select, Autocomplete

- Error state của select/autocomplete căn giữa, nằm dưới dữ liệu đang giữ lại; panel hẹp giảm khoảng đệm, icon và cho phép xuống dòng.

#### Sidebar V1

- Sidebar V1 search uses a compact light native input with a leading icon and a single thin focus border. Keep existing search matching and IME buffering; make clear accessible by keyboard and restore input focus after clearing.

#### Table

- Chỉ báo selection của table dùng màu success, gồm icon desktop và số lượng đã chọn trên mobile.
- Disabled table row-command icons use the button's muted disabled color instead of retaining the active icon color.
- Table desktop command touch targets stay within each button, preventing adjacent commands from intercepting clicks.

#### General

- Local release staging selects the previous package from the same Angular major; the Angular 21 baseline fallback is limited to the Angular 22 inception release `22.2.5`.

## [2.6] - 2026-09-08

Packages `19.2.6` · `20.2.6` · `21.2.6` · `22.2.6`.

### Added

#### Select, Autocomplete, Table

- Select, autocomplete và server table có `readState`, `sdReadStateChange`, `retryRead()`, `hideReadError` và template `sdDataStateTemplate`.
  - VALUE/SEARCH độc lập; retry dùng snapshot request đã lỗi, giữ model và dữ liệu thành công, bỏ qua response cũ. Public entry point `utilities/read-state` tách biệt với `utilities/data-state`.

### Changed

#### Button

- Button cải thiện màu outline/disabled theo theme, khoảng cách icon và focus bàn phím; giữ bo tròn M3 và các kích thước 32/40/48px.
  - Table gom thao tác chọn hàng trong QuickAction; Import Excel cải thiện bước chọn file, lọc và hiển thị lỗi, kể cả trên mobile.

#### Confirm

- Confirm dùng layout gọn với icon nền nhẹ luôn hiển thị, tiêu đề 18px và nút SdButton nhỏ.
  - Các phương thức hỗ trợ icon tùy chỉnh hoặc mặc định theo context; withInput thêm label/placeholder. Giữ các biến thể và kết quả Promise hiện có, cải thiện focus và bố cục mobile.

#### Data state

- Data-state dùng icon nền nhẹ, loading primary, empty warning, compact căn ngang và nút retry/action `SdButton size="sm"`. Loading ưu tiên hiển thị so với lỗi khi VALUE/SEARCH đọc xen kẽ; giảm chuyển động tiếp tục tắt animation.

#### Inform, Stepper, Upload file

- Inform dùng icon nền nhẹ và SdButton nhỏ; Upload thêm appearance dropzone/compact và thao tác bàn phím; Stepper dùng icon trong chỉ báo và phân biệt bước hoàn tất.
  - Modal/Drawer thống nhất khoảng cách, bo góc và mobile; Drawer giữ và khôi phục focus bằng CDK.

#### Notify

- Notify dùng icon SVG nét trong ô nền nhạt theo màu trạng thái, đồng nhất với data-state; giữ timing/grouping/action và cơ chế sanitize HTML.

### Fixed

#### Button, Side drawer

- Button chỉ hiển thị một icon khi dùng suffix mà không truyền icon đầu. SideDrawer nhận focus ngay khi mở, giữ hiệu ứng đóng và thiết lập giảm chuyển động.

#### Date range, Datetime

- Date-range áp dụng đúng `clearable`, required và disabled cho nút xóa; datetime dùng icon picker đồng nhất.
  - Multiple-select hiển thị số lượng đã chọn và tooltip với mỗi lựa chọn trên một dòng. Sidebar dùng hết chiều cao khả dụng để cuộn menu dài.

#### Showcase

- **Showcase release pages resolve library styles from the installed package.**
  - Global Core UI SCSS now loads from `showcase/node_modules/@sdcorejs/angular`, so Angular Material resolves from Showcase's own dependencies when postpublish materializes a tarball without installing the v19 workspace.

#### General

- Release verification refreshes npm pack metadata and retries only transient `ETARGET`/`E404` visibility failures after publication (up to 12 attempts, 5 seconds apart).
  - Recovery and sequential publication await the downloaded tarball's exact SHA-256; access, integrity, provenance and immutable-version checks remain fail-closed.
- Postpublish clears only the three generated Showcase input files after retaining the page, so the artifact commit can rebase onto current `main`; unexpected tracked changes still stop the release.
- Manual recovery accepts an original artifact run ID and revalidates those exact tarballs instead of repacking: Angular's generated export ordering can otherwise change package bytes between builds of the same source.
  - Source, hash, package-contract, consumer and provenance checks remain mandatory.
- Release `2.6` dùng bản đối chiếu `22.2.5` cho Angular 22; pipeline pin đúng tag, artifact và quy tắc giữ năm trang release gần nhất.

## [2.5] - 2026-09-07

Packages `19.2.5` · `20.2.5` · `21.2.5` · `22.2.5`.

### Added

#### Card

- **`<sd-card>` and `<sd-card-group>`** are available from `@sdcorejs/angular/components/card`.
  - The standalone, generic-content card supports accessible pointer/keyboard toggle behavior, read-only `selected()` state, semantic Core UI colors, stable `autoId` selectors, disabled states, and the same 300 ms leading click throttle as `SdButton`. Groups provide single or immutable multiple selection through `[(model)]`, user-only `(sdChange)`, object-aware `compareWith`, direct nearest-group injection, and no imposed application layout.

#### Package

- **Angular 22 is now a first-class package line.**
  - `22.2.5` is the inception release for that line; no earlier Angular 22 package history is implied. It is built from the same canonical v19 source as the generated v20 and v21 workspaces and is published as the stable `latest` target only after the three maintained recovery lines have been verified.

#### Table

- **`sd-table` mobile row cards** via `SdTableRowMobileDefDirective<T>` and `SdTableRowMobileDefContext<T>`, with optional `mobile.rowLabel`, typed template binding, shared selection/filter/sort/page/expand state, row and bulk commands in one contained `SdQuickAction`, grouped More sheets, and independent interactive card content.
  - Canonical docs, consumer compilation fixtures and showcase cover local/server data, selection preservation, group/tree and responsive controls. `SdQuickAction.contained` enables an action bar inside an owning scroll container. Mobile tools and row commands use clearly titled SdModal bottom sheets. Selection uses one compact QuickAction row with a highlighted count, fitting actions and clear; selector messages/page checkboxes are omitted. A small circular selector straddles the top-right card border, and command-header content is centered above the cards. Modal overlays are named from their live headings.

### Changed

#### Package

- **Release compatibility remains dependency-first and public-API compatible.**
  - The Angular 22 line consumes `@sdcorejs/angular-material-datetime@1.0.4`, which is released and verified first for Angular 22 peer compatibility. The four `@sdcorejs/angular` packages keep the existing public API, entry points, selectors and consumer syntax; this release adds framework compatibility rather than a consumer migration.

### Fixed

#### Input number

- **`sd-input-number` accepts pasted table amounts across both supported number formats.**
  - Clipboard whitespace, including newlines, NBSP (`U+00A0`) and narrow NBSP (`U+202F`), is removed before parsing. Excess fractional digits are truncated toward zero to the configured `precision`; for example, `1.234.567,89` becomes 1234567 at precision 0. Ambiguous single-separator values prefer the configured format. Paste replaces the selected text and updates the model and `sdChange` through the normal input pipeline, retaining min/max validation without clamping. Invalid input remains blocked. Thousands groups require three digits, Cmd+V works like Ctrl+V, and ordinary typing keeps its precision checks.

#### Table

- **`sd-table` local sorting keeps empty values last in both directions.**
  - Null, undefined and empty strings, plus invalid numeric and date/time values for their corresponding column types, no longer produce inconsistent comparisons or change position unpredictably when switching ASC/DESC. Equal values keep their relative order, zero remains valid, and sorting runs before pagination. This applies to local `number`, `date`, `datetime`, `time` and `string` columns.

#### General

- **OIDC publication avoids setup-node's placeholder token.**
  - The publisher configures the public npm registry through `NPM_CONFIG_REGISTRY`, leaving setup-node token authentication disabled so the token-free release guard can reach trusted publishing.
- **Release package validation recognizes the reviewed 2.5 changes.**
  - Per-line snapshots pin both the 2.4 baseline and the exact 2.5 exports, packed paths, declarations and authored sources, allowing the card/mobile-table additions and runtime fixes while still rejecting unreviewed drift. Artifact integrity, source-commit binding and strict consumer compilation remain required.

## [2.4] - 2026-09-01

Packages `19.2.4` · `20.2.4` · `21.2.4`.

### Fixed

#### Date range

- **`<sd-date-range>` now emits valid autocomplete metadata for both endpoints.** The end-date input no longer derives its `autocomplete` value from a generated component id; both start and end inputs use the valid HTML token `off`.

#### Table

- **`<sd-table>` keeps sort state on semantic column headers without duplicating the design-system icon.**
  - `aria-sort` now belongs only to the native `<th>`. A title-only internal sort control keeps inline filters and resize handles outside the sort activation target, delegates state and events to the existing `MatSort`, and renders exactly one custom indicator with no Angular Material arrow. When `option.sort.enable` is false or omitted, or a leaf column is not sortable, no sort control, `aria-sort`, sort focus target, or sort icon is created. Mouse, Enter/Space, custom titles, multi-row headers, server request ordering, filters and resize behavior remain compatible; enabled and disabled fixtures pass unsuppressed Axe WCAG 2.1 A/AA scans.

## [2.3] - 2026-08-31

Packages `19.2.3` · `20.2.3` · `21.2.3`.

### Fixed

#### Tree

- **Projected `<sd-tree>` item templates compile again with `strictTemplates` and the documented syntax.**
  - Angular cannot infer the generic parameter of `SdTreeItemDefDirective` from `SdTreeComponentOption<T>` on the parent component because the projected directive has no generic input of its own. Its narrowly scoped compatibility default is restored from `unknown` to `any`, so `<ng-template sdTreeItemDef let-item>{{ item.name }}</ng-template>` no longer requires `$any()`, a cast pipe, or a consumer-local context guard. Every Tree model and option keeps its existing `unknown` default; this does not roll back the broader type-safety improvements.

## [2.2] - 2026-08-30

Packages `19.2.2` · `20.2.2` · `21.2.2`.

### Fixed

#### Sidebar

- **The sidebar highlighted an ancestor menu together with the child the route actually belongs to.**
  - A menu counted as active whenever the current route matched the front of its `path`, so declaring both `/appointment` and `/appointment/cs` lit up both rows while standing on `/appointment/cs`. When several menus match, only the longest — most exact — path is active now; the ancestor goes dark and `aria-current="page"` lands on a single row. The new `resolveActiveMenuPath(menus, routePath)` in the layout `utils` is the single decision point, used by V1 for node focus, menu-group binding and branch expansion, and by the shared `sd-layout-menu-tree` behind V2/V3 and their mobile variants. Matching stays segment-based (`/appointment` still never matches `/appointments`), and a route with no menu of its own (`/appointment/cs/123`) still activates its closest declared ancestor. `MenuFocusPipe` accepts the resolved path as an optional third argument and keeps its previous prefix matching when called with two.

## [2.1] - 2026-08-30

Packages `19.2.1` · `20.2.1` · `21.2.1`.

### Added

#### API contract builder

- **`<sd-api-contract-builder>`** (`@sdcorejs/angular/components/api-contract-builder`) — a design-time builder for an **API contract**: one JSON document describing the data the frontend hands in (`input.schema`), the HTTP request that is sent (`req`), the HTTP response that comes back (`res`), and the data the frontend finally receives (`output.schema`).
  - It exists so an integrator can declare an endpoint once and a future `form-builder` / `form-render` can drive a dropdown, a table or a create/update/delete action from it without anyone hand-writing mapping code.

  The component **never performs a request and never holds a secret** — executing a contract is a separate concern that is deliberately out of scope for this version, along with OpenAPI import/export, GraphQL/SOAP/WebSocket, multipart upload, and any per-element array transformation.
  - **Canonical JSON.** `input` / `output` are frontend contracts and keep their `.schema`; `req` / `res` describe HTTP and expose REST structure directly, with no `.schema` wrapper. There are no `requestMappings: []` / `responseMappings: []` arrays — a mapping lives directly in `req.path` / `req.query` / `req.headers` / `req.body` and in `output.schema`.
  - **`required` next to `type`**, not a `required: string[]` array on the parent; property names stay a `Record<string, Node>`. The model is tri-state (`undefined` / `true` / `false`) so a hand-authored `"required": false` round-trips untouched, while the editor offers just **Có / Không** — an absent key and an explicit `false` mean the same thing to a consumer, so _Có_ writes `true` and _Không_ removes the key.
  - **Expressions are parsed, never evaluated.** `${input.…}` / `${env.…}` / `${res.…}` are read by a pure string scanner that accepts a dotted path of identifiers and nothing else. No `eval`, no `new Function`, no method calls, no arithmetic, no indexing; `__proto__` / `prototype` / `constructor` are rejected at the parser, and every dynamic key read goes through `hasOwnProperty`. An exact expression keeps the source's type; interpolation always yields a string and is therefore only valid for a `string` target or inside `req.url`.
  - **Environment variables by injection, definitions only.** `provideSdApiContract({ env: { token: { type: 'string', sensitive: true } } })` registers a catalog of _declarations_; no value ever enters the component or the contract, which stores only the reference `${env.token}`. Globals must carry the `env.` prefix — `${token}` is rejected — and an undeclared one reports `mapping.env.unknown`.
  - **`validateSdApiContract(contract, config?)`** returns stable `{ code, severity, path, message }` diagnostics in a deterministic traversal order, covering contract metadata, schema structure, mapping/type compatibility, REST rules (url placeholders vs `req.path`, per-location types, status codes) and output rules. It is pure and **never repairs** an invalid contract.
  - **`serializeSdApiContract()`** emits deterministic 2-space JSON: system keys ordered, author-declared key order preserved, `undefined` omitted, declared `false` / `0` / `null` / `""` kept, and everything outside the contract vocabulary dropped so builder UI state cannot leak into the file.
  - **Output → dropdown/table groundwork.** A "use a response field as the output" action deep-copies a response subtree into `output.schema` (sharing no reference with `res`, so later edits cannot reach back), and `listSdApiContractSchemaFields()` flattens a root array into its item fields — exactly the metadata needed to pick `valueField` / `displayField` or generate columns later.
  - Also exported: the model and diagnostic types, `parseSdApiContractTemplate`, `extractSdApiContractReferences`, `listSdApiContractResponseFields`, `resolveSdApiContractSchemaPath`, `resolveSdApiContractResponsePath`, `parseSdApiContractUrlPlaceholders`, the immutable node/record editing helpers, and three reference contracts (`sdApiContractSearchSample()`, `sdApiContractCreateSample()`, `sdApiContractInvalidSample()`) shared by the docs, the showcase and the test-suite so the canonical example cannot drift. Internal editors stay internal.
  - `date` / `datetime` nodes in `input.schema` / `output.schema` reuse the existing public `SdTemporalValueTransform` (`'ISOString' | 'UTCString'`) rather than duplicating a union, so `form-render` can pass it straight into `<sd-date>` / `<sd-datetime>`.
  - **One control per intent in the value row.** The mapping row used to show three controls at once — a mode select, a raw `${…}` expression box, and an "insert reference" select that only appended text to the box — so the most common job (point a field at a declared source) required knowing the expression syntax. `Lấy từ nguồn` is now a **single dropdown** of the available `input` / `env` / `res` references, and the insert-reference picker is gone. A third mode, `Nâng cao`, keeps a raw expression field for what a dropdown cannot express, e.g. `Bearer ${env.token}`; a contract carrying such a template opens there with the text verbatim. The mode is **derived** from `source` / `value` and never persisted, so a hand-authored contract still round-trips byte for byte. A clean reference pointing at a field that no longer exists stays in the dropdown showing its stored path — the editor never rewrites or drops it, and `mapping.reference.missing` still reports it.
  - **Static values match the declared type.** `string` → `<sd-input>`, `number` → `<sd-input-number>`, `boolean` → `<sd-select>`, `date` → `<sd-date>`, `datetime` → `<sd-datetime>`, and `object` / `array` → `<sd-code-editor language="json">`; a composite literal is now editable in the visual editor. A temporal literal is stored as an **ISO string**, never a locale-formatted one, so the contract stays portable. The JSON editor only writes when the text parses — a half-typed fragment is ignored, so one keystroke cannot turn a literal object into a garbage string.
  - **Copy and paste the whole contract.** The review step's JSON view is editable: its copy button lifts the contract out, and pasting one in replaces the contract and re-renders it through `serializeSdApiContract()`, which is what gives the pasted text its canonical key order and 2-space indentation. Text that is not valid JSON leaves the contract untouched and adds a `contract.invalid` diagnostic — nothing is silently repaired, and a pasted contract is adopted verbatim rather than filled in. `mode="view"` and `disabled` keep the editor read-only. No clipboard permission is ever requested.
  - **A list you read, a drawer you edit in.** Every collection of nodes — the four schema layers and the four keyed records — is a list of collapsed read-only rows plus an add button. A row shows the field name, its type, a `Bắt buộc` badge and a one-line summary of how the value is produced (`← input.keyword`, `← Bearer ${env.token}`, `= "v2"`, `4 trường`, or `chưa gán`). Clicking a row, or the add button, opens **one side drawer** — the only place a node is edited. The drawer stages a draft and writes it back on `Lưu`, so the contract changes **once per Save** rather than once per keystroke, and the public "one emit per user action" guarantee is unchanged: only the timing moved. Clicking add and then changing your mind no longer leaves a half-declared field in the contract, and a discarded close asks first. This replaces the inline seven-column node row: the row had to carry name, type, required, label, description, an optional temporal transform and a delete slot inside whatever width the host gave it — roughly 650px in a docs shell with a sidebar, 1100px full-width — so it needed measured column minimums, a container query to fold, and a 36px gutter on the mapping row just to keep one right edge. None of that survives; the drawer has room for real labels.
  - **Nested objects are edited by drilling in, not by nesting the UI.** The outer list is flat: an `object` field is one row showing its child count, and its children are reached inside the same drawer, which grows a breadcrumb (`customer › address`) instead of opening a drawer inside a drawer. Children are added and removed there too. An `array` layer — typically `output.schema` after adopting `${res.body.items}` — lists the element's fields, because that is where the fields live. Changing a type to one that cannot hold children discards them with no separate confirmation prompt: the change lives in the draft, so `Huỷ` puts them back, and the drawer _is_ the confirmation step. Removing a field, by contrast, is applied straight from its row — there is nothing to stage about a delete.
  - **The value-source picker is required, with no "unset" option.** `Chưa gán` is gone: a node carrying neither `source` nor `value` has not been mapped _yet_, so the picker renders empty and marks itself required rather than displaying an absence as if it were a choice. This lines the control up with the `mapping.node.unmapped` warning validation already reported for such a node. An `object` still defaults to `Map từng trường`, because mapping field by field is itself a mapping. The now-unused `mapping.mode.none` key was dropped from all five catalogs.
  - **`required` reads Có / Không** in the picker instead of `Bắt buộc` / `Không bắt buộc`, which is what the documentation already described and what fits the column without truncating. The "required" flag shown beside an output field in `mode="view"` keeps its own wording through a new `field.required` key, since a bare _Có_ means nothing there.
  - 78 new i18n keys across all five locales, docs in `components/api-contract-builder/sd-api-contract-builder.md`, and a ten-section showcase page at `/components/api-contract-builder`.

### Changed

#### Operator

- **`<sd-operator>` menu rows are two-line: label first, operator code underneath.**
  - The row used to lay the translated label and the raw code side by side, so inside an `<sd-table>` inline column filter — where the panel is only as wide as the column — a long label such as `Lớn hơn, hoặc bằng` wrapped onto a second line and the rows ended up at different heights. The label now owns the first line (weight 400, `nowrap`) and the code the second, still muted grey 11px monospace; `mat-menu-item`'s single-line box is released (`min-height: 0`, `height: auto`, `line-height: normal`) so the second line is not cropped. Measured on the number-operator set: the panel narrows from 304px to 235px and rows go from 48px to 46px, because the label no longer shares its line with the code.

### Fixed

#### Table

- **`<sd-table>` with `type: 'local'` dropped every row once an inline column filter on a `MULTIPLE` `values` / `lazy-values` column had two or more values selected.**
  - Client-side matching picked its branch from the array-ness of the **row** value instead of the filter value, so a scalar cell (`status: 'ACTIVE'`) fell through to a strict `===` against `['ACTIVE','PENDING'].toString()` → `'active,pending'` and could never match. Selecting exactly one value happened to work (`['ACTIVE'].toString() === 'ACTIVE'`), which is why the defect read as intermittent rather than broken. Matching now branches on the shape of the actual values: several selected values are OR-ed — mirroring the `IN` operator `SdConvertToPagingReq` sends in `type: 'server'`, so local and server tables agree — and an array-valued cell matches when the intersection is non-empty. A scalar filter value on a `MULTIPLE` column (e.g. `filter.default: 'ACTIVE'`) no longer throws `TypeError: …map is not a function`.

#### General

- `SdSection`, Sidebar v1 and `SdBadge` now expose named native controls and links, isolate collapsed focus, use valid tree/group markup, and use contrast-safe badge tokens without changing their public inputs, outputs or selectors.

## [2.0] - 2026-08-15

Packages `19.2.0` · `20.2.0` · `21.2.0`, as a stable release across the maintained Angular lines.

> [!IMPORTANT]
> **Before upgrading:** `SdLicenseService`, `SdBaseSecureComponent` and `ISdCoreConfiguration.licenseKey` are gone, the `@sdcorejs/angular/services/docx` and `@sdcorejs/angular/components/document-builder` entry points and every re-export from `@sdcorejs/utils` are removed, and renamed public APIs keep no `@deprecated` alias.
>
> **Read the breaking-change entry below before upgrading.** The suffix jumps from `1.6` to `2.0` deliberately: the major digit of an npm version is locked to the Angular line, so it can never signal a break. The leading digit of the release suffix is the only signal this changelog has, and this release removes three exported surfaces. `npm install @sdcorejs/angular@^19.0.0` does not protect you here — the compiler will.

### Changed (BREAKING for consumers)

Đợt đổi tên public API có chủ đích, **xoá hẳn tên cũ, không giữ alias `@deprecated`**. Lý do gộp một lần: tag format `^\d+\.\d+$` khoá major theo Angular line, nên semver KHÔNG thể phát tín hiệu breaking — mỗi lần hoãn thì chi phí migration về sau lại tăng.

#### Entity picker, Tree select

- **`sdLoadError` → `loadError` trên `<sd-tree-select>` và `<sd-entity-picker>`** — hai component này là chỗ duy nhất dùng tiền tố `sd` cho sự kiện load-error, trong khi `<sd-tree>` và `<sd-preview-pdf>` (cùng sự kiện, cùng `SdTreeLoadErrorEvent` ở nhóm tree) đã publish tên `loadError` từ trước.
  - Gộp về `loadError`. Migration: find/replace `(sdLoadError)` → `(loadError)` trên hai element đó.

#### Form generic

- **Helper PascalCase của `form-generic` chuyển sang `sd` + camelCase** — `GenerateId` / `GenerateKey` / `GetAttributes` / `GetComponentAttributes` / `GetDatetimeValue` / `GetVariableAttributes` / `EvaluateExpression` / `ExpressionToJavascriptExpression` / `TemplateToCondition` / `SdFormatComponent` → `sdGenerateId` / `sdGenerateKey` / `sdGetAttributes` / … Chúng là hàm thuần nhưng đọc như class (`new GenerateId()` nhìn vẫn hợp lệ).
  - Const đi kèm: `DayInfoTypes` / `DayInfoPreviouses` / `AttributeOperators` / `TableColumnTypes` / `FormBuilderComponents` / `COMPONENT_ICONS` → `SD_DAY_INFO_TYPES` / `SD_DAY_INFO_PREVIOUSES` / `SD_ATTRIBUTE_OPERATORS` / `SD_TABLE_COLUMN_TYPES` / `SD_FORM_BUILDER_COMPONENTS` / `SD_COMPONENT_ICONS`.

#### i18n

- **Pipe `translate` → `sdTranslate`** (class `TranslatePipe` → `SdTranslatePipe`).
  - Tên cũ đụng trực diện pipe cùng tên của `@ngx-translate/core`; cả hai đều standalone nên app dùng song song KHÔNG import chung vào một component được. Migration: find/replace `| translate` → `| sdTranslate` và `TranslatePipe` → `SdTranslatePipe`.

#### License

- **`SdLicenseService`, `SdBaseSecureComponent` and `ISdCoreConfiguration.licenseKey` are gone.**
  - The package is MIT and public; no component has enforced a license since the gate was made dormant, so the three surfaces were carrying a promise the library does not keep. Removed outright rather than left deprecated: an exported base class whose constructor could still `throw` on a mis-configured host is a production hazard for anyone who inherits it.

  Migration — delete `licenseKey` from the object you provide for `SD_CORE_CONFIGURATION` (the field no longer exists, so TypeScript will point at it):

  ```diff
   const sdCoreConfig: ISdCoreConfiguration = {
  -  licenseKey: environment.sdLicenseKeys,
     language: 'vi',
     format: { number: '1.234.567,89' },
   };
  ```

  If you `extends SdBaseSecureComponent` anywhere, drop the `extends` clause and the `super()` call — the class did nothing except call `enforceLicense()`. The entry points `@sdcorejs/angular/services/license` and `@sdcorejs/angular/components/base` no longer resolve, and `services/license/sd-license.md` is no longer published. Consumers gating features by permission should keep using `*sdPermission`, which is unrelated and unchanged. `ISdCoreConfiguration.language` — always supported, never documented — is now in the configuration doc.

#### Query builder

- **Namespace `qb*` / `QB_*` / `Qb*` của `query-builder` → `sdQb*` / `SD_QB_*` / `SdQb*`** — ví dụ `qbNewRule` → `sdQbNewRule`, `isQbGroup` → `sdIsQbGroup`, `QB_OPERATORS_BY_TYPE` → `SD_QB_OPERATORS_BY_TYPE`, `QbGroup` / `QbRule` / `QbToken` → `SdQbGroup` / `SdQbRule` / `SdQbToken`.
  - Các type đã đúng tiền tố (`SdQbRelativeUnit`, …) giữ nguyên.

#### Sidebar

- **Sidebar bỏ tên không tiền tố** — `SidebarV2Component` → `SdSidebarV2` (`sidebar-v2` → `sd-sidebar-v2`), tương tự `V3`, `MobileV1/V2/V3`; `SidebarMobileOverlayComponent` → `SdSidebarMobileOverlay`.
  - Nội bộ: `SidebarV1Component` → `SdSidebarV1`, `SidebarComponent` (selector `sidebar` — tên element toàn cục cực dễ đụng) → `SdSidebarV1Panel` (`sd-sidebar-v1-panel`).

#### Table

- **`MatPaginatorIntlCro` → `SdTablePaginatorIntl`** (`@sdcorejs/angular/components/table`). Tên cũ là vết copy-paste từ ví dụ locale Croatia, lại mang tiền tố `Mat` gây hiểu nhầm là API của Angular Material.

#### Utilities

- **Xoá toàn bộ alias `@deprecated` dưới `utilities/**`** — `SdColor`, `SdSize`, `SdNestedKeyOf`, `SdOrder`, `SdFilter\*`, `SdQueryReq`/`SdPagingReq`/`SdPagingRes`, `SdMaybeAsync`/`SdResolveMaybeAsync`/`SdNormalizeAsync`, `SD_EMPTY_STR`, `hslToHex`/`rgbToHex`, `SdPatternType`/`SdPatternCommon`/`SdPatternCommons`, và các member lỗi thời trên `StringUtilities` (`REGEX_PHONE_VN`, `REGEX_IDVN`, `REGEX_IDVN_OR_PASSPORT`, `isValidEmail`, `isValidPhone`, `isValidCode`).
  - Bảng ánh xạ đầy đủ ở `utilities/models/models.md`. ⚠️ Riêng nhóm pattern KHÔNG phải đổi tên thuần: field `regex`nay là`pattern`, và 3 member đổi tên kèm i18n key (`PHONE_VN`→`VN_PHONE`, `IDVN`→`VN_ID`, `IDVN_OR_PASSPORT`→`VN_ID_OR_PASSPORT`). `<sd-input [pattern]>` vẫn nhận 3 chuỗi cũ qua bảng alias nội bộ nên template không vỡ.

### Removed (BREAKING for consumers)

#### Document builder

- **Xoá hẳn entry point `@sdcorejs/angular/components/document-builder`** (`<sd-document-builder>` — trình dựng tài liệu CKEditor cho mẫu hợp đồng, legacy từ hệ cũ).
  - Không có thay thế; soạn thảo rich-text vẫn còn `<sd-editor>` / `<sd-mini-editor>`. 6 key i18n `core.component.document-builder.*` đi theo. `<sd-ckeditor-styles>` giữ nguyên (editor/mini-editor vẫn nhúng).

#### Docx

- **Xoá hẳn entry point `@sdcorejs/angular/services/docx`** (`SdDocxService` — chuyển DOCX sang HTML qua pandoc).
  - Đây là entry point duy nhất chứa code vendored GPL-2.0-or-later (bản copy pandoc-wasm core) trong một package khai MIT; xoá nó loại bỏ xung đột giấy phép thay vì phải relicense hay tách package. Không có thay thế trong thư viện — consumer cần chức năng này tự tích hợp [pandoc-wasm](https://github.com/pandoc/pandoc-wasm) (GPL) ở tầng app của mình. Dependency `@bjorn3/browser_wasi_shim` (chỉ docx dùng) và 3 key i18n `core.docx.*` đi theo. File `NOTICE` (thêm trong chính chu kỳ Unreleased này) cũng gỡ vì không còn code vendored nào để ghi nhận.

#### Utilities

- **Bỏ TOÀN BỘ re-export từ `@sdcorejs/utils`** — nguyên tắc: cái gì `@sdcorejs/utils` sở hữu thì import và đọc doc ở `@sdcorejs/utils`, thư viện này không làm mặt tiền trung gian nữa.
  - Package đó đã là dependency runtime của thư viện nên có sẵn trong tree; thêm nó vào `package.json` của app khi import trực tiếp. Cụ thể:
  - `utilities/extensions` bỏ re-export `ArrayUtilities` / `ColorUtilities` / `DateUtilities` / `NumberUtilities` / `StringUtilities` / `ValidationUtilities` / `Utilities` / `BrowserUtilities` → import từ `@sdcorejs/utils/fns`. Entry point còn lại `ObjectUtilities`, `SdUtilities` (14 hàm cài đặt cục bộ) và nhóm url-safety (`sdParseUrl`, `sdOpenExternal`, …) — code local.
  - `utilities/models` bỏ re-export `Color`, `Size`, `Order`, `NestedKeyOf`, `Filter*`, `Operator*`, `QueryReq` / `PagingReq` / `PagingRes`, `MaybeAsync` / `resolveMaybeAsync` / `normalizeAsync`, `ValidationPatternType` / `ValidationPattern` → `@sdcorejs/utils/models`; `VALIDATION_PATTERNS`, `EMPTY_STR` → `@sdcorejs/utils/constants`. Entry point còn lại `icon.model` + `unwrap-signal.model` (local). Bảng "ở đâu bây giờ" đầy đủ trong `utilities/models/models.md`.
  - **Xoá hẳn entry point `@sdcorejs/angular/models`** — nó chỉ re-export `Language` + `SUPPORTED_LANGUAGES`; import từ `@sdcorejs/utils/models` / `@sdcorejs/utils/constants`. `@sdcorejs/angular/i18n` cũng thôi re-export hai tên này.
  - Spec của các file re-export thuần (array/color/date/number/string extension, pattern.model) xoá theo — chúng test hành vi của `@sdcorejs/utils`, thuộc repo đó.

### Added

#### Date forms

- **`<sd-date>`, `<sd-datetime>` and `<sd-date-range>` accept a `transform` input** that names how a committed value leaves the component: `'ISOString'` (`toISOString()` — UTC, `Z` suffix, milliseconds) or `'UTCString'` (`toUTCString()` — UTC RFC-1123, `GMT` suffix, no milliseconds).
  - It changes `model` / `modelChange` / `sdChange` **and the registered `FormGroup` field**; it does not touch what the field displays, which stays `dd/MM/yyyy`, `dd/MM/yyyy HH:mm[:ss]` per `showSeconds`, and `dd/MM/yyyy → dd/MM/yyyy`. Leaving it unset keeps every existing behaviour, including the canonical output strings and the `Date` / display-string values the form currently receives. New public type `SdTemporalValueTransform`, exported from `@sdcorejs/angular/forms/models`.

  Date and date-range serialize **local start-of-day** — the calendar day the user picked, at midnight in their timezone. Date-range applies the strategy to each endpoint separately (`{ from, to }`), never to the range object as a whole. Datetime keeps the precision `showSeconds` already governs and always zeroes milliseconds. Because the output is UTC, its calendar day can differ from the local one; that is the same instant, but a server comparing date strings will see the neighbouring date.

  Reading stays wider than writing: the active strategy decides the output shape only, and every input previously accepted still is — plus ISO and UTC strings, which the components could not read back before (`DateUtilities.isDate` rejects the RFC-1123 shape). An incoming value is never rewritten just because a transform is set, and changing `transform` at runtime rewrites nothing and emits nothing — only the next commit uses the new strategy.

  Adding a strategy later means adding one literal to the union and one entry to the strategy map; the components hold no per-strategy branching. Note that `transform` here is a value-serialization strategy, not an Angular input-coercion `transform`.

#### Docs

- **Docs for three previously undocumented entry points** — `components/form-generic` (form builder, form renderer, `sd-feel-expression`, the schema model and the configuration token), `components/ckeditor-styles`, and `forms/directives` (`sdSuffixDef` / `sdLabelDef` / `sdViewDef` / `sdItemDef`, with a table of which control reads which).

#### Excel

- **Ô số trong file Excel xuất ra giờ THẬT SỰ có number format** — `SdExcelService.export` từng set `numFmt = '#'` rồi gán đè cả object `style` ngay sau (exceljs thay thế toàn bộ style khi gán), nên format chưa từng được áp.
  - Nay numFmt nằm trong cùng object style: số nguyên mang `'0'`, số thập phân giữ General (format '#' cũ nếu được áp sẽ hiển thị 0 thành ô trống và làm tròn phần hiển thị của số lẻ — nên không giữ). Diện mạo file xuất đổi nhẹ: ô số nguyên hiển thị theo format '0'.

#### Form generic

- **`SdFormGenericValidation` + 3 symbol liên quan import được bằng tên** — `form-generic-validation.model` giờ nằm trong models barrel của `components/form-generic`; trước đây `SdFormGeneric.validations` dùng các type này nhưng consumer không annotate được biến bằng chúng.

#### i18n

- **64 new i18n keys across all five locales** (vi, en, ja, ko, zh; 525 → 589, parity verified) covering `query-bar`, `query-builder`, `tree`, `sd-hover-copy` and `modules/layout`, which previously shipped hardcoded Vietnamese and English.
- **32 i18n key mới (mỗi key × 5 locale, parity 599)** — nhóm `query-bar` (popover: swap-field, placeholder chọn/nhập giá trị, loading lazy-values; field-picker empty; toàn bộ menu saved-filters), nhóm `modules/layout/sidebar` (v2 rail + mobile v2: brand, nhóm menu, đóng menu, placeholder tìm kiếm, primary-nav, "Thêm"), và `core.component.form-builder.select-item`.
  - Đây là các chuỗi tiếng Việt hardcode nằm DƯỚI ngưỡng budget nên checker cũ không báo.
- **`npm run check:i18n` xanh lần đầu và đáng tin** — stripper hiểu regex literal (một regex chứa quote/backtick từng đẩy máy trạng thái vào string vĩnh viễn, đếm nhầm comment là code — `excel.service.ts` bị đếm 22 chỗ toàn comment); checker giờ đọc marker `// @i18n-ignore` (dòng đó hoặc dòng ngay dưới) đúng như i18n.md đã hứa; budget per-file tính lại theo số thực.
  - +9 test (`npm run test:check-i18n`, gộp vào `test:scripts`).

#### Notify

- **`SdToastData` + `SdToastType` are now exported** from `@sdcorejs/angular/services/notify`.
  - Both already sat on the public surface of `SdNotifyService` (`toasts: WritableSignal<ToastData[]>`, `clearByType(type: ToastType)`) but were not exported, so a consumer could not annotate either. Aliased with the `Sd` prefix like the existing `NotifyOption as SdNotifyOption`. The toast container/toast components stay internal — they are not exported and `…/services/notify/components` is not an entry point, contrary to what `sd-notify.md` used to claim.

#### Query bar

- **Đặt tên bộ lọc đã lưu dùng dialog thật** — `SdQuerySavedFiltersMenu.promptSave()` chuyển từ `window.prompt` sang `SdConfirmService.withInput` (nay là `async`).
  - `window.prompt` chặn UI thread, không style/dịch được và bị vô hiệu trong một số ngữ cảnh nhúng.

#### Select

- **`<sd-select multiple>` can offer a "Tất cả" row** — new opt-in input `showSelectAll` (default `false`) renders a checkbox row at the top of the panel, but only when `items` is a static array or `Signal` (it stays hidden for `SdSearch` lazy items, where the full dataset is unknown so "all" has no meaning).
  - Ticking selects every enabled item matching the current search text and **adds** to the existing selection, so entries selected outside the active filter survive; unticking removes only that scope. The scope is computed from the source array rather than the rendered list, so `limit` paging cannot silently leave items out, and items disabled through `disabledField` are never touched in either direction. The checkbox carries the usual checked/indeterminate/unchecked states. `sdChange`/`sdSelection` still fire only on panel close. New public method `toggleSelectAll()`, new i18n key `core.form.select.selectAll` across all five locales, and the row exposes `data-autoid="<autoId>-select-all"`. The row reuses the option's own `<mat-pseudo-checkbox>` markup so it inherits option sizing, spacing and theme colour instead of restyling a real `mat-checkbox`; because that element is `aria-hidden`, the row itself carries `role="checkbox"`, `aria-checked`, `tabindex` and Enter/Space.

#### Showcase

- **Live demos for the six directives and seven pipes** that shipped as reference text only: `*sdDesktop`, `*sdMobile`, `[sdHoverCopy]`, `a[sdHref]`, `[sdScroll]`, `[sdTooltip]`, and `sdEmpty`, `sdFormatDate`, `sdFormatDatetime`, `sdFormatNumber`, `sdSafeHtml`, `sdTimeDifferent`, `sdView`.
  - 28 new showcase sections; each page moves from a published-doc entry to a full demo page, so the Examples tab and the deep-linkable section anchors work there like they do for components.

#### Table

- **`<sd-table>` can render content in the command column's header** through a new `sdTableCommandHeaderDef` template (exported as `SdTableCommandHeaderDefDirective`).
  - That header cell has always been empty — it only reserves width for the per-row command buttons — so it is the natural home for a table-level action. It takes no field argument, unlike `sdTableCellDef`/`sdTableTitleDef`, because there is only one command column, and it renders no wrapper at all when no template is projected. `form-generic`'s table field now puts its "add row" button there instead of below the table, which removes a full strip of vertical space and places "add" directly above the edit/delete buttons it belongs with.

#### General

- **CI actually runs the tests.**
  - A `test` job now gates every npm publish, and a new `ci.yml` runs `check:sync`, lint, build, the unit suite and the repo script tests on every push and pull request. Previously nothing ran the ~4,600 specs at all, and `npm run lint:release` — a documented pre-release step — was red on a clean `main`.
- **Coverage đo trên mẫu số đầy đủ, và threshold siết lại đúng số đo** — `coverage-includes.spec.ts` dùng `import.meta.webpackContext` kéo mọi file source vào test bundle, nên file không spec nào import vẫn được instrument (trước đó nó không nằm ở cả tử số lẫn mẫu số, khiến việc thêm test đầu tiên vào một vùng chưa có test có thể làm % TỤT).
  - `tsconfig.spec.json` mở `include` sang `**/*.ts` — hệ quả phụ đáng giá: `ng test` giờ type-check cả source dưới path mapping source (không phải `dist`). Threshold 72/62/71/72 → **78/67/75/78**, sát số đo thật 79.01/68.00/76.48/79.83 (trước đây gate thấp hơn thực tế ~7pp nên gần như không chặn gì).
- **Karma không còn báo xanh cho một run RỖNG** — bundle nặng hơn làm Chrome bị coi là chết trước khi chạy spec đầu tiên (`Disconnected … ping timeout`), 0 spec chạy mà exit code vẫn 0.
  - `browserNoActivityTimeout` / `browserDisconnectTimeout` / `captureTimeout` / `pingTimeout` được nâng để chờ đúng page load nặng (không phải để che spec chậm).

### Changed

#### Date forms

- **With a `transform` active, the registered form field now carries the model rather than the editor's own value.**
  - These three controls bind their Angular control straight to the Material editor, so `form.get(name).value` has always held a `Date` (date, date-range) or the display string (datetime) while `model` held something else. That mismatch is invisible until a transform promises the two agree. The components now register a second, model-facing control while a transform is set — mirroring validity, disabled and touched/dirty from the editor control so the parent form still sees min/max, parse and required errors. Without `transform` the registration is untouched and the form keeps receiving exactly what it received before.

#### Form builder

- **A `checkbox` field built in form-builder rendered nothing at runtime.**
  - `item.component.html` is form-render's only type dispatcher and its two `@if / @else if` chains had no `checkbox` branch and no fallback, so the field silently disappeared — the palette, the attribute panel and the schema type had all shipped without the renderer half. New `lib-checkbox` control, built on the same shape as the other simple controls (same inputs, `defaultValue` applied only while the value is still `undefined` so unticking is not undone on the next render, and `setVariables` honoured). Note that `sd-checkbox` has no `required` input, so a checkbox field's `validate.required` is not enforced; the binding is deliberately absent rather than written and silently ignored.
- **The expression pill lost all of its styling inside the validation dialog.**
  - `.fb-expr` was styled from `form-builder.component.scss` under `:host ::ng-deep`, which only reaches `expression-builder` while it sits inside the builder's DOM; the validation dialog renders through an overlay on `document.body`, so the rules never applied and the control collapsed into bare text ("FEEL / Thiết lập biểu thức / functions"). The styles moved to the component that owns the markup, so they hold in any host.
- **Deleting a nested condition removed the wrong row.**
  - The level-2 delete button passed `idxLv1` — the index of the _parent group_ — into the child condition list, so removing the second child deleted the first, and removing anything from a group positioned beyond the child count did nothing at all.
- **The form-builder's JSON, variable and validation dialogs were reworked.**
  - JSON moves from a bare `sd-textarea` to `sd-code-editor` with `language="json"` and is pretty-printed on open — it used to be a single unreadable line that could not realistically be hand-edited. The variable rows become bordered cards on a fixed `key / label / delete` grid (they were a flex row where both inputs stretched and the delete button rendered as large as a primary action), the add control changes from `<a href="javascript:;">` to a real button, and both dialogs gain an empty state. In the validation dialog the delete control was an `<sd-icon (click)>` — not a button, so it could not be reached or activated from the keyboard — and each rule was a `mat-elevation-z2` block with inline styles; rules are bordered cards now and the `function` branch finally labels its select. The toolbar buttons for variables and validations carry a count badge, so the form's configuration is visible without opening either dialog. Three new i18n keys across all five locales.

#### Form generic

- **`form-generic`'s table field used slots that do not exist.**
  - Its side-drawer projected `<div sdTitle>` and `<div sdBody>`, but `sd-side-drawer` only accepts `sdHeaderLeft` / `sdHeaderRight` / `sdFooterLeft` / `sdFooterRight` plus a default `ng-content` — so both blocks fell into the drawer body, putting "Tạo mới/cập nhật" inside the content while the header stayed stuck on "Chi tiết". The drawer title is now driven by the actual task (add row / update row / detail, two new i18n keys), and the content sits in the default slot.
- **The same drawer was indented and scrolled sideways.**
  - Its content carried `margin: -16px`, which existed to cancel padding the drawer no longer applies (`.sd-side-drawer-content` is deliberately `padding: 0` so each consumer decides). The negative margin therefore dragged the content past the edge. Dropped, along with a `height: calc(100vh - 97px)` whose magic number no longer matched the header/footer. Fields stack with a declared `gap` instead of a hard `mt-16` on every one of them, including the first.
- **Fields in a `group` sat flush against the section frame** — `.sd-section-body` is also `padding: 0` by design, and the fields only carried their own `px-8`, so the group now declares its own inset.
- **The Save button in the table field's drawer sat at double the standard inset.**
  - `.sd-side-drawer-footer` already pads 16px — every other `sdFooterRight` consumer in the library relies on that alone — but the projected wrapper also carried `pr-16`, for 32px total. The extra padding was a leftover from when this markup targeted a non-existent `sdFooter` slot and fell into the unpadded drawer body; the later rename to the real slot made it redundant. The sibling `text-right` was inert too (the slot is already a right-aligned flex container).

#### Table

- **The `<sd-table>` column-setup dialog was rebuilt around its own density.**
  - Every row is a list of on/off values, so the three `sd-switch` controls became `sd-checkbox` — a switch reads as a heavyweight, standalone setting and seven stacked pairs of them dominated the dialog. The title and width fields drop to `size="sm"` and every cell gains vertical padding, so text no longer sits flush against the row edge. The grid lines move from Material's default (`on-surface` at ~12%) to `outline-variant`, keep only horizontal rules, and sit inside a single rounded border, so the eye follows rows instead of a heavy lattice. The width and toggle columns are width-capped to give the header-title field the remaining space, the drag handle became a real `<button>` (keyboard/AT reachable, `grab` cursor, no button chrome) and rows highlight on hover. **New:** a localized hint above the table (`core.component.table.config.drag-hint`) advertises drag-to-reorder, which had no affordance beyond an unlabelled handle; turning **Hiển thị** off now dims the row and disables its title/width/fixed/truncate editors — those settings do nothing for a hidden column — while leaving the display checkbox itself enabled so the column can be restored. Footer buttons lose their `mr-8`; the modal footer already lays them out with `gap: 8px`, so the margin only widened the gaps unevenly. Two new i18n keys across all five locales; first specs for the dialog (6).
- **The `<sd-table>` paginator is more compact.**
  - Its row kept Material's default `--mat-paginator-container-size` (56px min-height) and the previous/next buttons their 40px hover state layer, which is a lot of footer for a table whose rows are 36px. Both come down through Material's own tokens (40px row, 32px state layer, 20px icon) instead of overriding sizes on the elements.

#### Table, Tree

- **The selection quick-action bar stays closed when the selection has no actions**, in both `<sd-table>` and `<sd-tree>`.
  - It used to open on any selection, so a table or tree that declares `selector.visible` without `selector.actions` floated a bar over the content whose entire payload was a count the checkboxes already showed and a `×` to undo the click that opened it. The gate is the _resolved_ action list, so a selection mixing rows with different permitted actions can resolve to zero and keep the bar closed too; deselect through the checkboxes. `<sd-tree>` exposes the decision as `selectionQuickActionOpened()`. This is what removes the bar from `<sd-tree-select>`'s picker modal, where the tree declares no actions and Apply/Cancel already live in the footer.

#### Time

- **`<sd-time>`'s picker trigger is sized like every other suffix affordance.**
  - It was the last control still using `mat-icon-button`, whose 40px box and 48px touch target pushed the clock away from the right edge and gave it a visibly larger hit area than the icons in `<sd-date>` / `<sd-datetime>` / `<sd-date-range>`. It is now the same plain `<button class="sd-suffix-icon sd-suffix-btn">` those three already use, so the four controls finally line up. `<sd-time-range>` inherits the fix through its two endpoints.

#### Time range

- **`<sd-time-range>` clears one endpoint at a time.**
  - The single group-level `×` sat after the "to" field, aligned with neither input, and could only empty both ends at once — so narrowing a range meant clearing it and retyping. `clearable` is forwarded to both `<sd-time>` endpoints instead, giving each field the same in-suffix clear `<sd-input>` has. The `→` separator is sized to the input row height (`--sd-time-range-row-height`, resolved per `size`) rather than a hard-coded 56px, so it is centred against the fields instead of against the taller error-subscript box. `clear()` still empties both endpoints regardless of `clearable`. Removed: the `showClear` signal and the `.sd-time-range-clear` element.

#### Tree

- **A single-selection `<sd-tree>` renders radios instead of checkboxes.**
  - `selector.single` already limited the selection to one node, but the control still looked like a checkbox — so the limit only announced itself after the user ticked a second node and watched the first one clear. `<sd-tree-select>` without `multiple` picks this up for free. The radios are deliberately not wrapped in a `<mat-radio-group>`: a group binds Arrow Up/Down to moving the selection, and tree rows already use those keys to navigate. Clicking the selected radio still clears it, exactly as the checkbox did. New public signal `selectionSingle()`.
- **`sd-tree` rows were misaligned wherever checkboxes are shown** — which is every `<sd-tree-select>`, since it turns the selector on by default.
  - `--sd-tree-control-size` is 28px and the chevron fills that slot exactly, but the checkbox only had its `height` clamped while Material's `.mdc-checkbox` is a content-box sized by `--mdc-checkbox-state-layer-size` (40px), so the real box overflowed the slot and the column drifted; the `transform: scale(0.85)` that tried to compensate could not, because it scales around the centre of the already-clamped box. Forcing the state-layer token to the slot size makes the checkbox fill it like the chevron does, and the scale hack is gone (the tick is now a full 18px, matching the 20px chevron and item icon). Rows also aligned their controls to the middle of the whole text block, so a label wrapping to two lines dragged the chevron and checkbox down with it; controls now align to the first line. Single-line rows are pixel-identical — the row padding moves 6px → 8px precisely so that `flex-start` and `center` coincide against the 44px `min-height`.

#### Tree select

- **`<sd-tree-select>`'s trigger is now the same shell as `<sd-select>`.**
  - It used to draw its own bordered `<button>`, which meant a form mixing the two showed two different field heights, corner radii, label positions and error placements, and the `label` input was accepted but never rendered at all. The trigger is a readonly `<input matInput>` inside a `<mat-form-field>`, so it inherits the floating label, the error subscript, the suffix slot and the size/appearance tokens from the same place every other control does. The only intentional difference is the suffix icon — `account_tree` instead of the select caret — signalling that this control opens a tree dialog rather than a dropdown; the clear `×` replaces that icon while a value is present, exactly as in `<sd-select>`. New inputs `size`, `appearance`, `helperText` and `hideInlineError` come with the shell. Inside the modal, the search box is an `<sd-input>` and Cancel/Apply are `<sd-button>`s (`outline`/`secondary` and `fill`/`primary`); the body now sets its own `16px` padding, since `.sd-modal-body` is deliberately padding-free and the search field had been sitting flush against the modal edge. **Behaviour note:** `aria-invalid` now follows Material's convention — unset while the field is both `required` and empty, `true` for every other error — because the field is a Material control now. The message element is a `<mat-error>` (still tagged `data-tree-select-error`) instead of a bare `<div>`.

#### Utilities

- **`SdUtilities` KHÔNG bị xoá** — marker `@deprecated` cũ mô tả sai: đây không phải alias mà là 14 hàm cài đặt cục bộ. Marker đã được gỡ, implementation giữ nguyên.

#### General

- **Siết default generic `any` → `unknown` trên 19 file model** (82 khai báo), gồm `components/tree/src/tree.model.ts` (toàn bộ type export), `components/table/src/services/table-filter/table-filter.model.ts`, `components/table/src/models/table-column.model.ts`, `components/query-bar/src/query-bar.model.ts`, `forms/models/**`, … Consumer viết `SdTableColumn<User>` hay `SdTreeOption<User>` từ nay được suy luận kiểu thật và báo lỗi khi dùng sai, thay vì im lặng như với `any`.
  - Thêm `SdTableColumnAnyRow` cho vài vị trí tham số nội bộ row-agnostic (giải thích trong `table-column.model.ts`).

### Fixed

#### Chip, Chip calendar

- **`<sd-chip>` / `<sd-chip-calendar>` mutated the caller's array in place** and re-set the same reference, so `[(model)]` never emitted.

#### Date range

- **`<sd-date-range>` `[required]` could never fail** — `Validators.required` was applied to a control whose value is always an object.

#### Date range, Time range

- **`<sd-date-range>` and `<sd-time-range>` no longer inject their internal endpoint controls into the consumer's FormGroup under random UUID keys**, which broke the value shape and `form.reset(obj)`.

#### Forms

- **Chế độ `hideInlineError` giờ có tiếng cho screen reader.**
  - Ở chế độ này thông báo lỗi chỉ sống trong tooltip của icon — không có text node nào để `aria-describedby` trỏ tới, nên trình đọc màn hình không đọc gì cả. Nay message được render thêm vào một phần tử chỉ-dành-cho-screen-reader (`span.sd-visually-hidden`, class utility mới trong `assets/scss`) và `aria-describedby` trỏ vào đó. Áp cho 12 control: input, input-number, textarea, select, autocomplete, date, date-range, datetime, chip, chip-calendar, time, editor.
- **Form error messages that never rendered.**
  - Writing to the validation control with `setValue(v, { emitEvent: false })` suppresses the async validator's completion, so the state signal never ticks and OnPush shows a red outline with no message. Fixed in `clear()` on input / input-number / autocomplete, in every write in date-range, and in `<sd-select>`'s primary selection path.
- **Validators a consumer attached to the public `formControl` were silently wiped** by destructive `clearValidators()`/`setValidators()` blocks in select, autocomplete, textarea, chip, chip-calendar and date-range.
- **The shared form connector silently dropped the control** when the parent FormGroup already declared one at the same `name`: the user typed, `form.value` never changed, the form submitted empty, and nothing warned.

#### Loading

- **`SdLoadingService` leaked its overlay and stylesheet into the document permanently** under `provideAnimations()`: `Renderer2` from `AnimationRendererFactory` defers `removeChild` to the animation engine's next flush, which never happens on teardown.

#### Package

- **The published package was not consumable.**
  - The primary entry point exported **nothing** — `src/public-api.ts` was ten bare `import` statements, so `import { SdButton } from '@sdcorejs/angular'` resolved to nothing in every published version. `@angular/router` and `@angular/animations` were used but declared as neither dependency nor peer. `"sideEffects": false` was factually wrong (`Chart.register(...)` at module scope, five bare `prismjs` grammar imports), letting bundlers legally drop them with a silent production-only failure. `@omer-go/docx-parser-converter-ts` was a hard runtime dependency with zero imports.

#### Pipes

- **A pure pipe mutated its own input** (`selection-visible`), appending duplicates without bound; a sibling pipe slept 500 ms inside an `async` pure pipe to paper over a change-detection ordering problem.

#### Query builder

- **A live OOM reproduction** in `query-builder` — `[items]="field.values || []"` allocated a fresh array every change-detection pass and `sd-select`'s `toObservable(items)` loop froze the page.
  - Fixed, along with the same allocation shape in query-bar, table, org-chart and tab-router.

#### Table

- **The `<sd-table>` footer showed two different backgrounds.**
  - Material paints the paginator itself with `--mat-paginator-container-background-color`, whose default is `--mat-sys-surface` — not white — so the pager half of the footer sat on a different colour than the action half. The paginator is part of the footer rather than a surface of its own, so it is transparent now and takes the footer background.
- **Table row identity was a content hash**, so `flattenTree`'s `visited` Set **silently dropped the second of two content-equal rows from the rendered output**.
  - Identity now comes from the new `option.rowKey`, falling back to per-object identity. **BREAKING** for tables using `preserveSelection` across a server re-fetch, or asserting on `data-autoid="…-tree-toggle-<id>"` in E2E.

#### Time

- **`<sd-time>`'s clear button never appeared.**
  - `showClear` is a `computed` reading `formControl.value` — a plain property that emits no signal — so it settled on `false` at first paint, while the field was empty, and never recomputed. The bug had been dormant because `clearable` defaults to `false`; `<sd-time-range>` turning it on is what surfaced it. It now tracks the control's event stream _and_ `valueModel`, the latter because the shared form connector writes programmatic values with `{ emitEvent: false }` and so never ticks the event stream at all.

#### General

- **Accessibility.**
  - Four a11y lint rules were switched **off**, and `aria-hidden="true"` had been used to silence tooling rather than fix markup — including on 10 real `<input>` elements and on wrappers containing an entire `mat-form-field`, an entire `<mat-calendar>`, the whole form-builder canvas, a whole sidebar menu branch, and three `mat-sort-header` divs, which made table sorting unusable with assistive tech. The rules are back on as `error`. Click-only controls are keyboard-operable, async states carry `role="status"`/`aria-live`, the `role="tablist"`/`treeitem` patterns are complete, and every `outline: none` has a `:focus-visible` replacement — notably `sd-button`, and `sd-modal`, which leaked a global focus-ring reset through `ViewEncapsulation.None`.
- **Hai wrapper `role="button"` bọc phần tử tương tác đã được tái cấu trúc** — AT gộp cả cụm thành MỘT nút và bỏ phần tử bên trong khỏi accessibility tree.
  - (a) Hàng menu sidebar v1: `role` / `tabindex` / `aria-current` / Enter-Space chuyển xuống phần tiêu đề, nút ghim thành sibling độc lập, row giữ `(click)` cho chuột. (b) Card trên canvas của form-builder (group / break / component — bọc cả nút hành động lẫn preview control có `<input>` thật): card bỏ hẳn `role="button"`, affordance bàn phím/AT thành một `<button>` thật ở đầu thanh action (`aria-pressed` + `aria-label`), và thanh action hiện cả khi `:focus-within` để focus không rơi vào nút vô hình.
- **Promises that never settled on the cancel path.**
  - All six `SdConfirmService` methods, `SdDocxService.open()` and `SdUtilities.upload()` left the caller's `await` pending forever when the user backed out. `upload()` additionally resolved inside its loop, so validation failures after the first file were swallowed.
- **Resources outliving their owner.**
  - `<sd-modal>` had no destroy hook at all and orphaned its overlay; `sd-upload-file` left four drag listeners on a consumer-supplied element; `SdNotifyService` never destroyed the `<body>` node it created; `<sd-side-drawer>`'s scroll lock could leave the page permanently unscrollable with two stacked drawers; `<sd-modal-resizable>` rewrote inline styles on every `.modal-resizable` element in the document; and 13 `setTimeout` sites across `forms/**` stored no handle, two of which called `detectChanges()` after destroy. `SdCacheService` kept every cached URL forever — now a bounded LRU via `maxMemoryEntries` (default 500).
- SSR-unsafe global `document`/`window` access in `preview-image`, `SdLicenseService`, `global-error.handler` and a sidebar.

### Security

#### API

- **Lookalike hosts inherited auth hooks.** `SdApiService` and its interceptor selected a handler with `url.startsWith(host)`, so `https://api.example.com.attacker.tld/x` matched a handler configured for `https://api.example.com`.
- API cache and in-flight dedupe keys came from a 32-bit rolling hash collapsed to 31 bits; a collision made two unrelated requests share one response body. Now SHA-256.

#### Auth

- **Every optional config degraded to permissive.**
  - `SdAuthGuard`/`SdPortalGuard` returned `true` when their callback was unset; `hasPermission('')` returned `true` while the permission guard fed it route data unchecked, so a misspelled `data` key was granted; `*sdPermission` rendered on an empty binding without consulting the service; `SdLayoutService` fell back to a mock `demo@example.com` signed-in user; `SdLicenseService` approved any hostname merely _containing_ `localhost`. All now fail closed, with "no restriction" declared explicitly via the new `SD_PERMISSION_PUBLIC`.
- **Root singletons cached identity with no way to clear it**, so state survived signout into the next user in the same tab.
  - `SdPermissionService` gains `reset()`/`invalidate()`, the 401 latch became a time window instead of a permanent boolean, and `SdLayoutStorageService` gains a namespace resolver plus `clear()`. Permission codes are no longer mirrored into `sessionStorage` under a fixed UUID — readable _and writable_ by any script on the origin; persistence is opt-in via `persistCache` and documented as not an authorization boundary.
- `decodeToken` renamed **`readUnverifiedTokenClaims`**: it performs no signature or `exp` check and must never drive an authorization decision.

#### Keycloak

- **Bearer token could be sent to any host.**
  - `SdKeycloakInterceptor` gated the `Authorization` header on `config.secureRoutes?.some(route => req.url.includes(route))` — an unanchored substring test with no host check. With the documented example `secureRoutes: ['/api/v1']`, a request to `https://analytics.thirdparty.com/api/v1/collect` received the access token. It now matches on parsed origin plus a segment-aware path prefix.

#### Pipes

- **`sdSafeHtml` was an unconditional sanitizer bypass.**
  - It called `bypassSecurityTrustHtml()` on every value with no sanitize step, and `<sd-table>` pipes server-supplied cell data through it — a stored-XSS sink inside the library. It now **sanitizes by default**; the bypass is an explicit `| sdSafeHtml: true`. **BREAKING** for call sites relying on markup the sanitizer strips (inline `<svg>`, custom elements): add `: true` there.

#### Sidebar

- **`javascript:` URLs could execute in the app origin.**
  - Six sidebars gated `window.open` on `path.includes('http')`, which `javascript:fetch(...)//http` satisfies. One passed no `noopener`, leaving the opened page with `window.opener`. All now parse the URL and always pass `noopener,noreferrer`.

#### General

- **Third-party network calls removed.**
  - The offline interceptor pinged `jsonplaceholder.typicode.com` every 3 s through the app's full interceptor chain, leaking any unconditionally-attached auth header off-origin; it is now a same-origin probe behind `SD_NO_INTERNET_PROBE_URL`, issued via `HttpBackend`. `SdUtilities.getClientPublicIp()` called `api.ipify.org`; the endpoint is now a **required argument**.

### Không đổi (có chủ đích)

#### Button

- `click` của `<sd-button>` giữ nguyên tên.
  - Đổi sang `sdClick` sẽ khiến mọi `(click)` sẵn có của consumer im lặng rơi về DOM event gốc — vẫn chạy nhưng đổi payload và bỏ qua gate `disabled`. Đây là kiểu breaking "âm thầm" nguy hiểm nhất, cần một đợt riêng kèm codemod.

#### General

- **Tên output KHÔNG đổi hàng loạt.**
  - Đợt này từng thêm tiền tố `sd` cho ~73 output (`close` → `sdClose`, `search` → `sdSearch`, …) nhưng đã đảo lại trước khi release: tên không tiền tố là tên đã publish tới 1.6, quen thuộc, và khớp thông lệ Angular Material (output không mang prefix). Hệ quả chấp nhận: surface output vẫn **mixed** — 16 tên `sd*` đã publish từ 1.4/1.6 (`sdChanges`, `sdBlur`, `sdFocus`, `sdClosed`, `sdCloseError` trên modal/side-drawer/inform/import-excel, `sdCancel` trên job-progress, `sdAction`, `sdKeydown`, …) giữ nguyên vì đổi chúng mới là breaking. Muốn thống nhất toàn bộ thì cần một đợt riêng kèm codemod.
- Một số vùng vẫn giữ default generic `any` vì `unknown` gây lan quá rộng (`import-excel`, `services/excel`, phần lớn `components/table/src/models/**`, `form-generic-component.model.ts`) — chi tiết trong ghi chú review của đợt này.

## [1.6] - 2026-08-07

Packages `19.1.6` · `20.1.6` · `21.1.6`, as a stable release across the maintained Angular lines.

> [!IMPORTANT]
> **Before upgrading:** `TableExportService.exportTitle` is no longer a `WritableSignal`; drive progress through `setExportProgress(percent | null)`.

### Changed (BREAKING for consumers)

#### Table

- **`TableExportService.exportTitle` is no longer a `WritableSignal`** - it became a `computed()` over the current language plus export progress.
  - Drive progress through the new `setExportProgress(percent | null)` instead of assigning to `exportTitle`. Nothing in the library assigned to it; only consumers that did need to migrate.

### Added

#### Date

- **`sd-date` auto-formats a typed date** - separators appear while you type (`22081991` becomes `22/08/1991`); non-digits are dropped and the input is capped at eight digits. Deleting never re-adds the separator you just removed.

#### Sidebar

- **Sidebar menu search matches routes and initials** - the menu filter now also matches a menu's route path (`product`) and the ordered initials of its label (`sp` finds `San pham`), on top of the existing accent-insensitive title match.
  - `HighlightSearchPipe` marks each matched initial when there is no contiguous substring to highlight.

#### Tab router

- **Tabs for the built-in `forbidden` and `not-found` pages** - both register a `@SdTabComponent` (icons `block` and `search_off`), so opening them in a tabbed shell shows a real icon and a translated label instead of an empty tab.
  - New i18n keys `core.module.layout.{forbidden,not-found}.tab-name` in all five locales, plus a shared `resolveTabName()` helper that `home` now uses as well.

### Fixed

#### Date, Date range

- **`sd-date` and `sd-date-range` accepted a half-typed date as a value** - typing `11/12/2` produced year 0002, `11/12/20` produced year 0020, and deleting back to `11` produced year 1100, with the error flag cleared so the field looked valid.
  - Both inputs are bound to Angular Material date inputs, which re-parse the text after every keystroke; the stock date-fns adapter accepts a short year and falls back to `parseISO`, which reads `11` as a century. The new `SdStrictDateFnsAdapter` skips that fallback and requires the text to round-trip through the configured format, so a control only ever receives a date the user finished typing. `sd-datetime` is unaffected - its input is not `[matDatepicker]`-bound.

#### Preview PDF

- **PDFs failed to open in production builds** - `<sd-preview-pdf>` pointed pdf.js at a worker file that esbuild never emitted, so every document ended in the "Setting up fake worker failed" network-error state after an AOT deploy while `ng serve` was fine.
  - The worker bundle is now inlined and handed to pdf.js as a `blob:` URL, so consumer apps need no `angular.json` assets entry and no manual file copy. Requires a deployment CSP that allows `worker-src blob:`; `sd-preview.md` documents the manual `workerSrc` escape hatch.

#### Table

- **`sd-table` export button label was hard-coded English** - the main Export button now goes through `I18nService` like the export-excel and export-csv menu items already did, so a Vietnamese user sees "Xuat du lieu".
  - New keys `core.component.table.export` and `core.component.table.exporting` in all five locales.

## [1.5] - 2026-07-28

Packages `19.1.5` · `20.1.5` · `21.1.5`, as a stable release across the maintained Angular lines.

### Changed

#### Layout

- **Layout V2/V3 navigation polish** - centered compact account and drawer controls, removed the collapsed V3 fallback brand icon, and unified desktop/mobile menu search behind an internal Soft-pill presentation without changing public APIs or filtering behavior.
- **Layout account menu** - added optional profile, settings and notification actions plus role metadata to the shared V1/V2/V3 account presentation; consumers continue to own navigation, authorization and notification data.

### Fixed

#### Layout

- **Layout mobile containment** - render the Layout, Mobile V2 and Mobile V3 custom-element hosts as blocks so full-height shells and the V3 topbar start inside consumer and Showcase containers instead of aligning below an inline baseline.

#### Showcase

- **Showcase published-doc versions** - derive every supported `1.2+` documentation release from `published-docs/versions.json`, so the version selector exposes the existing 1.3/1.4 archives and automatically accepts the 1.5 archives after publishing instead of canonicalizing every route to 1.2.

## [1.4] - 2026-07-23

Packages `19.1.4` · `20.1.4` · `21.1.4`, as a stable release across the maintained Angular lines.

> [!IMPORTANT]
> **Before upgrading:** direct class consumers and tests must read migrated inputs as signals (for example `component.value()`) and set them through Angular's `ComponentRef.setInput(...)`.

### Changed (BREAKING for consumers)

#### General

- **Angular signal input/output contracts** - migrated compatible component inputs and outputs to `input()` and `output()` across Angular 19/20/21 while preserving template binding names and behavior.
  - Direct class consumers and tests must read migrated inputs as signals (for example `component.value()`), set them through Angular's `ComponentRef.setInput(...)`, and use the output `emit()`/`subscribe()` contract instead of RxJS-only `EventEmitter` APIs.

### Added

#### Entity picker, Tree select

- **Typed business selection** - added generic server-backed `SdEntityPicker` and static/lazy `SdTreeSelect` controls with stable-key selection, hydration, templates, responsive layout, keyboard behavior and form integration.

#### Graph

- **Graph persistence foundation** - added the public `SdGraphSerializer` plus identity/envelope/storage-adapter entrypoint used by cache and storage to preserve `Date`, `Map`, `Set`, shared references and cycles with bounded validation.

#### Preview PDF

- **Complete PDF workflows** - added continuous scroll, printing adapters, outline navigation, bounded thumbnails/search, browser capability tokens and consumer-facing PDF state/event types.

#### Time, Input mask

- **Time controls and input masks** - added timezone-free `SdTime` / `SdTimeRange`, reusable raw/display input-mask adapters and common business presets, all integrated with the shared form lifecycle contract.

#### General

- **Responsive navigation and state UI** - added the signal-based `SdViewportService`, router/manual `SdBreadcrumb`, and accessible loading/empty/error/forbidden/success `SdDataState` presentation.
- **Safe workflow and operations primitives** - added scoped `SdUnsavedChangesService` guards/adapters, shared poll/SSE `SdTaskService`, `SdJobProgress`, and normalized/redacted `SdAuditDiff`.

### Changed

#### API

- **API request safety** - GET requests deduplicate by default; mutations deduplicate/retry only through explicit opt-in.
  - Added typed PATCH, per-caller `AbortSignal`, bounded backoff and deterministic in-flight cleanup; response generics now default to `unknown`.

#### Cache, Storage

- **Cache and storage persistence** - activated `SD_CACHE_CONFIG`, added namespace/version/custom serializers, exact cached-absence snapshots, load coalescing, typed handle teardown, legacy JSON migration and SSR/quota/corruption containment.

#### Docs

- **Release documentation rollout** - the multi-version sync now treats the canonical npm README and i18n quality scripts as managed release inputs, while the sync guard fails closed on README, package-version, script or generated-workspace drift.

#### Forms

- **Form lifecycle foundation** - consolidated registration, dynamic parent/name changes, model/control synchronization, validation state and destroy cleanup behind `ɵsdFormControlConnector` while retaining existing template bindings.

#### Layout

- **Responsive layout behavior** - layout responds live to viewport signals while legacy responsive services/tokens remain supported as adapters.

#### Loading

- **Loading ownership** - `start()` now returns an idempotent ref, overlapping owners are reference-counted, `run()` scopes async work, and browser DOM/style state is shared and cleaned up safely.

#### General

- **Angular dependency injection internals** - migrated compatible constructor-injected dependencies to field-level `inject()` with compatibility constructors where public inheritance may depend on the existing class shape.
  - Runtime constructor arguments and classes instantiated directly outside Angular injection context remain constructor-based.
- **Signal migration safety** - retained setter/aliased inputs and outputs whose listener/type semantics cannot be migrated safely yet, including outputs that rely on `EventEmitter.observed`; these exceptions preserve current runtime behavior.

### Deprecated

#### API

- **API compatibility aliases** - deprecated `SdApiOption.autoCache` in favor of `dedupe` and `SD_API_CONFIGURATION` in favor of `SD_API_CONFIG`.

#### Cache

- **Generic cache callback providers** - deprecated directly typed legacy callbacks; migrate to globally safe `unknown` callbacks or use `adaptLegacySdCacheCallbacks()` temporarily with a runtime guard.

### Fixed

#### Form generic

- **Form expression evaluation** - corrected `NextDay` handling so relative expressions remove the `NextDay` token instead of the unrelated `LastDay` token before evaluation.

#### Showcase

- **Showcase loading documentation manifest** - aligned the generated loading-service example count with the current showcase source so documentation generation no longer reports a stale manifest expectation. (#15)
- **Showcase release and layout demos** - preserved repeated populated changelog groups such as breaking and non-breaking `Changed` sections, and made the Layout Desktop/Mobile controls switch the actual rendered sidebar through the scoped viewport adapter.

#### Table

- **`sd-table` empty-result reload** - kept a configured reload action enabled when the current items or total are zero, allowing users to retry without changing export or paginator behavior.

#### General

- **Published no-op and lifecycle paths** - implemented the previously inert PDF print/outline/continuous APIs and hardened modal/drawer/tab close hooks, task cancellation, picker races and tree cascade/error behavior.
- **Accessibility and resource cleanup** - added semantic breadcrumb/data-state/progress/audit markup, focus/keyboard handling, bounded PDF work, SSR guards and deterministic listeners/timers/subscriptions/EventSource teardown across the new surfaces.

## [1.3] - 2026-07-18

Packages `19.1.3` · `20.1.3` · `21.1.3`, as a stable release across the maintained Angular lines.

> [!IMPORTANT]
> **Before upgrading:** the AuthOM integration (`@sdcorejs/angular/modules/authom`) is removed with no compatibility stub.

### Changed (BREAKING for consumers)

#### AuthOM

- **Removed the AuthOM integration** - deleted `@sdcorejs/angular/modules/authom` and all related Showcase and published-document references, with no compatibility stub.
  - **Migration:** remove AuthOM imports and migrate each use case to the supported `auth`, `keycloak`, `permission`, `layout`, or `icon` entry point as appropriate. (dfced07)

### Added

#### Datetime

- **Shared datetime picker integration** - replaced the remaining vendored datetime picker implementation with `@sdcorejs/angular-material-datetime@1.0.3`, synchronized the integration across Angular 19/20/21, and preserved model refresh behavior with focused regression coverage. (f66de9c)

#### Forms

- **Opt-in clearable controls** - added `clearable` support to text, number, color, date, and datetime controls, and enabled clear actions for inline-column and external table filters.
  - Existing behavior remains unchanged unless the option is enabled. (1176664)

#### Showcase

- **Showcase release discovery** - added SDCoreJS branding, social metadata, indexable GitHub Pages route shells, and a version-aware documentation experience across the maintained workspaces. (#8, 8f334f6)

### Changed

#### Package

- **Type-only barrel exports** - marked 46 type-only wildcard re-exports explicitly with `export type *` while preserving all public type names and runtime value exports across Angular 19/20/21. (#12)

#### Showcase

- **Showcase documentation navigation** - refreshed maintainer attribution and navigation while preserving legacy routes and stable fragment IDs. (#9)

### Fixed

#### Form builder

- **Form-builder drag/drop feedback** - stabilized palette previews and live placeholder movement so only one preview is rendered and drops follow the active CDK position. (2b7d644, 7b774f5, 2468118)

#### Loading

- **Loading overlays on duplicate hosts** - loading start, stop, and state checks now update every matching host, including duplicated router-tab hosts. (#11)

#### Table, Tab router

- **Table selection and tab reload behavior** - select-all skips disabled rows and keeps header state synchronized; forced tab reload recreates existing tabs even for same-URL navigation. (43dfed1)

## [1.2] - 2026-07-11

Packages `19.1.2` · `20.1.2` · `21.1.2`, as a stable patch across the maintained Angular lines.

### Fixed

#### Table

- **`sd-table` hidden-paginator height** - contained Material's 48px footer-action touch targets without forcing extra height when no action is rendered, preventing the table host from gaining a redundant outer vertical scrollbar for short data sets.
  - The fix is synchronized across Angular 19/20/21 and avoids relational selectors for compatibility with the supported browser baseline. (#6)

## [1.1] - 2026-07-10

Packages `19.1.1` · `20.1.1` · `21.1.1`, as a hotfix across the maintained Angular lines.

### Added

#### General

- **Release sync guard** - added `npm run check:sync` and wired it into the publish workflow plus local deploy script so release fails before npm publish if `v20` or `v21` drifts from the `v19` source workspace.

### Fixed

#### Section

- **Footer right projection alignment** - restored the v19 `margin-left: auto` behavior in v20/v21 for `sd-section`, `sd-side-drawer`, and `sd-modal` right-only footers, with matching regression assertions.

## [1.0] - 2026-07-10

Packages `19.1.0` · `20.1.0` · `21.1.0`, with the same Core UI surface across the maintained Angular lines.

### Added

#### Confirm, Section

- **Core UI confirm/section controls** - expanded dialog and confirmation flows with section-level controls, then rolled the same surface through v20 and v21.

### Changed

#### Docs

- **Release docs** - documented the shared `v1.0` release suffix flow for publishing `19.1.0`, `20.1.0`, and `21.1.0`.

#### Theme

- **Material M3 theme alignment** - aligned Core UI theme tokens with Angular Material M3 system variables across v19/v20/v21.

### Fixed

#### Confirm

- **`sd-confirm` docs encoding** - repaired mojibake in the confirm service default button label examples before release docs collection.

#### Form builder

- **`form-generic` builder stability** - stabilized builder drop handling and modal footer behavior.

## [0.10] - 2026-06-30

Packages `19.0.10` · `20.0.10` · `21.0.10`.

### Added

#### Pipes

- **Shared display pipes** — added `sdFormatDate`, `sdFormatDatetime`, and `sdView` display pipes with tests and npm-facing docs.

#### Table

- **`sd-table` column filter callback** — column filters can notify committed value changes through `onChange`, with regression coverage and showcase wiring.

#### General

- **Phased lint workflow** — added release-oriented lint entry points and a phase runner for targeted Angular workspace cleanup.

### Changed

#### Docs

- **Core UI docs and API docs** — expanded standalone import, table-cell control, shared pipe, and AI-facing usage guidance, then regenerated docs for the maintained Angular lines.

#### Form builder

- **`form-generic` builder UX** — refined drag/drop, resize, preview, row feedback, palette placement, row-level resize state, and Material-style mode controls while keeping render behavior covered by regression tests.

#### Table, View

- **Table and view display rendering** — reused shared display pipes in table/view flows and aligned command icon rendering for more consistent UI output.

#### General

- **Release hardening across v19/v20/v21** — modernized safe Angular metadata and dependency injection usage, reduced runtime/Sass warnings, and strengthened fragile test assertions.

### Fixed

#### Form builder

- **`form-generic` drop feedback** — made drag previews text-free, centered drop rails, and row enter predicates match the actual form layout placement.

#### Form generic

- **`form-generic` preview render safety** — only registered controls are patched before dynamic form fields finish registering, preventing preview render instability.

#### Notify

- **`notify` toast formatting** — applied toast formatting fixes and kept preview regressions covered across maintained Angular lines.

#### Styles

- **Sass grid utilities** — replaced deprecated Sass percentage calls in grid utilities to reduce build warnings.

#### Tab router

- **`tab-router` lifecycle handling** — ported `beforeClose` handling and `SD_TAB` injection fixes across all maintained versions.

#### Table

- **`sd-table` selection and filter stability** — added table filter `onChange` support, selector disabled fixes, preserved selected-row behavior, docs, and showcase updates.

## [0.9] - 2026-06-22

Packages `19.0.9` · `20.0.9` · `21.0.9`.

### Changed

#### Table

- **`sd-table` internals** — extracted paging/filter mapping, local filtering, row reorder, tree render state, and selection preservation helpers behind focused unit coverage. Public table APIs remain unchanged.

### Fixed

#### Date range, Operator

- **Date-range and operator autoId stability** — cleaned up generated selectors for `sd-date-range` and table column operators so automation targets remain deterministic.

#### Table

- **`sd-table` inline column filter defaults** — table option replacement now recreates the table/filter state so default inline filter values are applied on first load and stale state is not carried across option instances.

## [0.8] - 2026-06-16

Packages `19.0.8` · `20.0.8` · `21.0.8`.

### Added

#### Autoid inspector

- **Forge E2E export** — inspector export tab can call a configured backend host to generate Playwright / Robot Framework E2E ZIPs from the current autoid scan payload, while API keys stay server-side.

#### Docs

- **Core UI source-of-truth docs for AI rendering** — expanded component/form/service/module/pipe markdown so downstream agents can choose existing Core UI primitives before writing local CSS or custom markup.
  - Notable docs cover `sd-operator`, `sd-tree`, `sd-query-bar`, `sd-query-builder`, `sd-inline-text`, `sd-input-color`, module `When NOT to use` guidance, pipe misuse guidance, and concrete copyable examples.
- **`STYLE-GUIDE.md` AI rendering guardrails** — added rules for 4px-based spacing, Core UI utilities/components first, `sd-view` for label/value display, `sd-badge` for status rendering, and `size="sm"` for dense/table form controls.

### Changed

#### Docs

- **`sd-table` and form docs** — table docs now call out `useBadge` / `sd-badge` for status columns and `size="sm"` for filters or inline editors in dense table contexts; form docs mirror the same compact-size convention.
- **`sd-query-bar` docs** — clarified that `SdQuery.filters` is already the canonical `Filter[]` payload and must not be copied into `sd-table.filter.externalFilters`, which describes built-in toolbar controls.

#### Modal, Side drawer

- **`sd-modal` and `sd-side-drawer` close buttons** — close affordances now render as accessible icon buttons with a stable hit area, neutral hover/active states, focus-visible ring, and theme CSS variables.

### Fixed

#### Docs

- **Docs copy-paste safety** — replaced placeholder snippets in public examples with concrete column definitions so AI-generated code does not inherit non-compiling skeletons.

## [0.7] - 2026-06-11

Packages `19.0.7` · `20.0.7` · `21.0.7`.

### Added

#### Inform

- **Export từ barrel** — `<sd-inform>` giờ được re-export từ `@sdcorejs/angular/components` (trước đây thiếu trong index, phải import sâu).

#### Keycloak

- **`silentRenewUrl` + `authErrorUrl`** — `SdKeycloakTenantConfig` nhận thêm 2 tùy chọn (mặc định `'silent-renew'` / `'auth-keycloak-error'`), là basename của 2 file tĩnh consumer đặt trong `public/`.
  - Khi `keycloak.init()` ném lỗi, app tự redirect full-page tới trang lỗi tĩnh (`${origin}/<authErrorUrl>.html`) — render được kể cả khi bundle chưa boot — kèm guard chống vòng lặp. Package ship sẵn template tại `modules/keycloak/htmls/` (`silent-renew.html` cố định; `auth-keycloak-error.html` bản tổng quát dùng-được-ngay, không logo/email/phụ-thuộc-ngoài, chỉ placeholder). Log dev đổi sang tiếng Anh (thư viện global).

### Changed

#### Upload file

- **Ưu tiên hàm `download`** — khi consumer cấu hình `download` handler (input `[download]` hoặc `SD_UPLOAD_FILE_CONFIGURATION`), click vào file đã lưu (có `idOrKey`) LUÔN gọi handler thay vì mở URL `src` lấy từ `details()` — phục vụ tải file qua endpoint có xác thực/proxy.
  - File local chưa upload (chưa có `idOrKey`) vẫn tải trực tiếp từ blob.

### Fixed

#### Org chart

- **Tài liệu** — sửa mojibake (UTF-8 bị double-encode kiểu CP1252) trong `sd-org-chart.md`; toàn bộ chuỗi tiếng Việt bị hỏng nay hiển thị đúng.

## [0.6] - 2026-06-10

Packages `19.0.6` · `20.0.6` · `21.0.6`.

### Added

#### Select

- **Footer actions** — hỗ trợ project custom action vào sticky footer của panel qua `ng-template[sdSelectFooterAction]`.
  - Template nhận context `{ searchText }`, giữ đúng thứ tự khai báo, và event binding của consumer như `(click)="addNew(searchText)"` hoạt động bình thường.
- **Footer visibility modes** — thêm `when="always" | "empty" | "has-result"`: luôn hiện, chỉ hiện khi có search text nhưng không có option khớp, hoặc chỉ hiện khi filter còn kết quả.

#### Showcase

- **Showcase `/forms/select`** — bổ sung ví dụ đầy đủ cho footer actions: add button theo search text, nhiều action cùng lúc, consumer tự thêm padding, và ví dụ dùng `div role="button"` + custom CSS để action nhìn như một dropdown item không viền button.

### Changed

#### Select

- **Footer shell** — `.sd-select-footer-actions` chỉ giữ sticky positioning, border, background và `gap: 4px`; không áp padding mặc định để consumer tự can thiệp theo nhu cầu.
  - Container và đường gạch ngang chỉ render khi thật sự có footer action đang visible, tránh khoảng trắng/border thừa khi footer chưa hiện.

## [0.5] - 2026-06-10

Packages `19.0.5` · `20.0.5` · `21.0.5`.

### Added

#### Org chart

- New `<sd-org-chart>` organization tree component with default item cards, collapse/expand support, projected `sdOrgChartItemDef`, `[itemTemplate]` customization, and stable autoId selectors for node parts.
  - Includes secondary entry points and showcase wiring for Angular 19/20/21.

#### Query builder

- **So sánh field-to-field** — operator một toán hạng giờ chọn được **một field khác** làm vế phải thay vì literal (emit operand `dataType: 'field'`).
  - Field ứng viên lọc theo đúng `type`, loại field trái, tôn trọng `allowFieldCompare: false` + guard `compareGroup`. `BETWEEN` / `IN` / `NOT_IN` / `NULL` / `NOT_NULL` vẫn literal/no-value.

#### Select

- **Template `#sdSelected`** — custom render giá trị đã chọn ngay trong trigger edit-mode (`<mat-select-trigger>`), tách biệt với `#sdValue` / `sdViewDef` (chỉ tác động face read-only `viewed`/`inline`).
  - Context `{ $implicit, item, items, display, multiple }`; fallback về `display` text khi không project nên usage cũ không đổi.

#### Tree

- Component `<sd-tree>` mới (secondary entry point `@sdcorejs/angular/components/tree`, class `SdTree`, standalone): cây phân cấp cho folder / category / đơn vị tổ chức / dữ liệu cha-con.
  - Bind theo style `sd-table` qua `[option]` (`SdTreeComponentOption`); hỗ trợ static/lazy loading + loading state, multi-select, row command, custom item template, reload thủ công, và **lọc không dấu tiếng Việt** (accent-insensitive).

### Changed

#### Query builder

- **Relative date dùng model chuẩn `@sdcorejs/utils`** — bỏ model local, reuse `DateRelative` từ `@sdcorejs/utils` (≥ 1.1.3); `Filter` emit kèm discriminator `dataType`. Types/helpers re-export từ `@sdcorejs/angular/components/query-builder`.

### Fixed

#### Select

- **`forms/select` (multiple)** — khi số lượng đã chọn chạm `[limit]`, panel giờ vẫn hiển thị các option mới/đang chọn thay vì cắt mất.

## [0.4] - 2026-06-05

Packages `19.0.4` · `20.0.4` · `21.0.4`.

### Changed

#### General

- **Bỏ license-gate `SdBaseSecureComponent` khỏi mọi component** — 9 component không còn `extends SdBaseSecureComponent` (không enforce license khi khởi tạo).
  - Class base + `SdLicenseService` **vẫn giữ lại** (dormant) để gắn lại license sau khi cần. Cho phép dùng/publish thư viện công khai mà không bị chặn license.

### Security

#### Notify

- **Toast XSS hardening** (`notify`) — toast `message` giờ render dạng **TEXT** (auto-escape) mặc định thay vì `[innerHTML]` (bỏ DOM-XSS sink ở path thường).
  - Thêm opt-in `html?: boolean` trên `SdNotifyOption`; khi `true` mới render HTML qua `DomSanitizer.sanitize(SecurityContext.HTML)` tường minh (strip `<script>`/`on*`/`javascript:`) — chỉ dùng cho markup tin cậy. `onAction` là callback app-authored (không phải input không tin cậy).

## [0.3] - 2026-06-04

Packages `19.0.3` · `20.0.3` · `21.0.3`.

> [!IMPORTANT]
> **Before upgrading:** `SdTableOptionTree` giờ là discriminated union theo `loadType` — `loadType: 'static' | 'lazy'` là **bắt buộc**; E2E: không còn cột `sdTreeToggle`.

> [!NOTE]
> **Đổi scheme version:** bỏ hậu tố `-beta`. Từ bản này version dùng dạng `<angular-major>.0.<release>` — release này = `.3`.

### Changed (BREAKING for consumers)

#### Table

- **`SdTableOptionTree` giờ là discriminated union theo `loadType`** — `loadType: 'static' | 'lazy'` là **bắt buộc**.

  **Migration:** thêm `loadType` vào mọi cấu hình `tree`:

  ```diff
  // Static (children embedded sẵn trong row)
   tree: {
  +  loadType: 'static',
     childrenKey: 'children',
     defaultExpanded: 1,
   }

  // Lazy (nạp theo yêu cầu)
   tree: {
  +  loadType: 'lazy',
     onExpandChildren: row => api.getChildren(row.id),
   }
  ```

  Lazy **không còn** `childrenKey` / `defaultExpanded`; `onExpandChildren` phải trả `Promise<T[]>` (trước nhận cả `T[]`).

- **Bỏ cột tree-toggle riêng (`sdTreeToggle`)** — icon expand (đổi sang `chevron_right` / `expand_more`, hover nền tròn nhỏ) giờ nhúng vào **cột đầu**: cột STT khi bật `index`, ngược lại cột data đầu tiên — thụt lề theo cấp.
  - Không cần đổi cấu hình; chỉ là thay đổi layout/DOM. **E2E:** không còn cột `sdTreeToggle`; nút toggle giữ `data-autoid="<base>-tree-toggle-<rowId>"` (giờ là `<button>` trong cột đầu).

### Added

#### Table

- **Tree lazy — `hasChildren`** — lazy tree (`loadType: 'lazy'`) nạp con theo yêu cầu qua `onExpandChildren(row) => Promise<T[]>`; thêm tuỳ chọn `hasChildren?: (row) => boolean` để chỉ hiện icon expand ở dòng thực sự có con (không truyền = mọi lazy node đều hiện icon).
  - Spinner loading hiện trong ô chevron khi đang nạp.
- **Tree — search ở cấp con** (table `type: 'local'` + `loadType: 'static'`): khi lọc inline, một nhánh được giữ nếu chính nó HOẶC bất kỳ hậu duệ nào khớp từ khoá; sibling không khớp bị ẩn (prune) + nhánh khớp **tự bung** để lộ node khớp.
  - Clear filter khôi phục cây về trạng thái mặc định.

### Internal

#### General

- 212 table specs xanh; lib + showcase build sạch. Showcase `/components/table` có 3 demo tree: static + child-search, lazy + loading + `hasChildren`, và no-index (toggle trong cột data đầu).

## [0.1] - 2026-06-01

Packages `19.0.1` · `20.0.1` · `21.0.1`.

Bản metadata/docs — không thay đổi API hay code runtime so với `0.0`.

### Fixed

#### Docs

- **README npm-facing** — giờ là bản public do repo sinh ra (`docs/npm-README.md`): bỏ wording "internal use only", thêm link **Showcase** (`https://sdcorejs.github.io/sdcorejs-angular`) + **Storybook** (`https://sdcorejs.github.io/portal-template`), bỏ import `SdSearch` không tồn tại, sửa ví dụ form `[(ngModel)]` → `[(model)]`, bỏ version badge cũ.

#### Package

- **`license`** — thêm field `"license": "MIT"` vào `package.json` (bản `0.0` publish thiếu → npm hiển thị UNLICENSED).

## [0.0] - 2026-06-01

Packages `19.0.0` · `20.0.0` · `21.0.0`.

> [!IMPORTANT]
> **Before upgrading:** CKEditor global CSS no longer required — xoá dòng `@sdcorejs/angular/assets/scss/ckeditor5.scss` khỏi `angular.json` `styles[]` ở mọi consumer app.

### Changed (BREAKING for consumers)

#### Editor

- **CKEditor global CSS no longer required** — `<sd-editor>`, `<sd-mini-editor>`, `<sd-document-builder>` giờ nhúng `<sd-ckeditor-styles>` nội bộ. CSS nằm trong lazy chunk của từng editor thay vì initial bundle của consumer.

  **Migration:** xoá dòng sau khỏi `angular.json` `styles[]` ở mọi consumer app:

  ```diff
   "styles": [
     "src/styles.scss",
  -  "@sdcorejs/angular/assets/scss/ckeditor5.scss",
     "@sdcorejs/angular/assets/scss/sd-core.scss"
   ],
  ```

  Không cần thao tác khác. Verify:
  1. `<sd-editor>` / `<sd-mini-editor>` / `<sd-document-builder>` vẫn render đúng (toolbar, dialog, balloon đều có style).
  2. Initial bundle giảm ~100 KB khi CSS không còn bundle global.
  3. Editor lazy chunk (khi route tới) tăng ~100 KB chứa cùng CSS dạng JS-injected styles.

  Asset `@sdcorejs/angular/assets/scss/ckeditor5.scss` vẫn ship trong package — chỉ bỏ yêu cầu import global. App cũ giữ global import vẫn chạy (`ViewEncapsulation.None` dedupe `<style>` theo component identity).

### Added

#### CKEditor styles

- `<sd-ckeditor-styles>` empty-render component sở hữu global CKEditor 5 CSS qua `ViewEncapsulation.None`. Nhúng tự động trong `<sd-editor>`, `<sd-mini-editor>`, `<sd-document-builder>`; consumer không cần load CSS thủ công nữa.

#### Input color

- `<sd-input-color>` hex color field gồm `<sd-input>` + suffix swatch + native `<input type="color">` ẩn. Hex pattern validator built-in; export `SD_INPUT_COLOR_HEX_PATTERN`. Nút Clear (X) khi có giá trị + editable + không required. 30 specs.

#### Stepper

- `<sd-stepper>` + `<sd-step>` wrapping `mat-stepper` / `CdkStepper`.
  - Inputs: `selectedIndex` (model), `linear`, `orientation`, `labelPosition`, `headerPosition`, `animationDuration`, `disableRipple`, `color`, `autoId`. Per-step: `label` (required), `icon`, `optional`, `editable`, `stepControl`, `state`, `errorMessage`. Methods `next` / `previous` / `reset` / `goTo`. Doc tại `projects/sdcorejs-angular/components/stepper/sd-stepper.md`. 26 specs.

#### Tab group

- `<sd-tab-group>` + `<sd-tab>` declarative tabs wrapping `mat-tab-group`.
  - Inputs: `selectedIndex` (model), `variant` (`'line' | 'pills' | 'segmented'`), `color` (SdColor), `stretchTabs`, `alignTabs`, `headerPosition`, `animationDuration`, `disableRipple`, `dynamicHeight`, `autoId`. Per-tab: `label` (required), `icon`, `badge`, `disabled`, `closable`. Lazy content via `matTabContent` + viewChild template ref. 58 specs.

### Internal

#### Showcase

- Showcase project tại `projects/showcase/` — catalog trực quan mọi component trong `@sdcorejs/angular`, 47 lazy demo page (Components / Forms / Services). Deploy lên GitHub Pages qua `.github/workflows/deploy-pages.yml`.

---

[Unreleased]: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.15...HEAD
[3.15]: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.14...v3.15
[3.14]: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.13...v3.14
[3.13]: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.12...v3.13
[3.12]: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.11...v3.12
[3.11]: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.10...v3.11
[3.10]: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.9...v3.10
[3.9]: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.8...v3.9
[3.8]: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.7...v3.8
[3.7]: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.6...v3.7
[3.6]: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.5...v3.6
[3.5]: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.4...v3.5
[3.4]: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.3...v3.4
[3.3]: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.2...v3.3
[3.2]: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.1...v3.2
[3.1]: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.0...v3.1
[3.0]: https://github.com/sdcorejs/sdcorejs-angular/compare/v2.15...v3.0
[2.15]: https://github.com/sdcorejs/sdcorejs-angular/compare/v2.14...v2.15
[2.14]: https://github.com/sdcorejs/sdcorejs-angular/compare/v2.13...v2.14
[2.13]: https://github.com/sdcorejs/sdcorejs-angular/compare/v2.12...v2.13
[2.12]: https://github.com/sdcorejs/sdcorejs-angular/compare/v2.11...v2.12
[2.11]: https://github.com/sdcorejs/sdcorejs-angular/compare/v2.10...v2.11
[2.10]: https://github.com/sdcorejs/sdcorejs-angular/compare/v2.9...v2.10
[2.9]: https://github.com/sdcorejs/sdcorejs-angular/compare/v2.8...v2.9
[2.8]: https://github.com/sdcorejs/sdcorejs-angular/compare/v2.7...v2.8
[2.7]: https://github.com/sdcorejs/sdcorejs-angular/compare/v2.6...v2.7
[2.6]: https://github.com/sdcorejs/sdcorejs-angular/compare/v2.5...v2.6
[2.5]: https://github.com/sdcorejs/sdcorejs-angular/compare/v2.4...v2.5
[2.4]: https://github.com/sdcorejs/sdcorejs-angular/compare/v2.3...v2.4
[2.3]: https://github.com/sdcorejs/sdcorejs-angular/compare/v2.2...v2.3
[2.2]: https://github.com/sdcorejs/sdcorejs-angular/compare/v2.1...v2.2
[2.1]: https://github.com/sdcorejs/sdcorejs-angular/compare/v2.0...v2.1
[2.0]: https://github.com/sdcorejs/sdcorejs-angular/compare/v1.6...v2.0
[1.6]: https://github.com/sdcorejs/sdcorejs-angular/compare/v1.5...v1.6
[1.5]: https://github.com/sdcorejs/sdcorejs-angular/compare/v1.4...v1.5
[1.4]: https://github.com/sdcorejs/sdcorejs-angular/compare/v1.3...v1.4
[1.3]: https://github.com/sdcorejs/sdcorejs-angular/compare/v1.2...v1.3
[1.2]: https://github.com/sdcorejs/sdcorejs-angular/compare/v1.1...v1.2
[1.1]: https://github.com/sdcorejs/sdcorejs-angular/compare/v1.0...v1.1
[1.0]: https://github.com/sdcorejs/sdcorejs-angular/compare/v0.10...v1.0
[0.10]: https://github.com/sdcorejs/sdcorejs-angular/compare/v0.9...v0.10
[0.9]: https://github.com/sdcorejs/sdcorejs-angular/compare/v0.8...v0.9
[0.8]: https://github.com/sdcorejs/sdcorejs-angular/compare/v0.7...v0.8
[0.7]: https://github.com/sdcorejs/sdcorejs-angular/compare/v0.6...v0.7
[0.6]: https://github.com/sdcorejs/sdcorejs-angular/compare/v0.5...v0.6
[0.5]: https://github.com/sdcorejs/sdcorejs-angular/compare/v0.4...v0.5
[0.4]: https://github.com/sdcorejs/sdcorejs-angular/compare/v0.3...v0.4
[0.3]: https://github.com/sdcorejs/sdcorejs-angular/compare/v0.1...v0.3
[0.1]: https://github.com/sdcorejs/sdcorejs-angular/compare/v0.0...v0.1
[0.0]: https://github.com/sdcorejs/sdcorejs-angular/releases/tag/v0.0
