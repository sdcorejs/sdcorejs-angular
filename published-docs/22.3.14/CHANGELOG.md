# @sdcorejs/angular 22.3.14

Release tag `v3.14`, published 2026-12-09.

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

## Compare with the previous release

- Previous documented release: [22.3.13](https://sdcorejs.github.io/sdcorejs-angular/docs/22.3.13/index.json)
- Source diff: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.13...v3.14
