# `<sd-view-tabs>`

**Type**: Standalone component
**Selector**: `sd-view-tabs`
**Import path**: `@sdcorejs/angular/components/view-tabs`
**Class**: `SdViewTabs<T>`
**Change detection**: `OnPush`

## Purpose

A strip of saved views above a list: "Chờ xử lý (18) · Đang giao (6) · Hoàn tất (41)". Each tab is a view — a named
`SdQuery` — with the number of records it selects. System views come from code; the user's personal and shared views
come from a store (`SdViewTabStore`), IndexedDB by default. When the table no longer matches the open view, the
strip says "Đã sửa bộ lọc" and offers to save.

The component never filters. Opening a view emits `sdChange`; the application applies `view.query` to its table with
the table's public API (`setFilter` + `reloadFirstPage()` for `sd-table`).

Use it for queues and operational lists of an admin application (a warehouse or delivery operations screen). For tabs
with their own content panels use `sd-tab-group`; for open pages use `sd-tab-router`.

## Import

```ts
import { SdViewTabs, sdLocalViewStore, sdViewsFromSavedFilters, type SdViewTab } from '@sdcorejs/angular/components/view-tabs';
```

## Quick start

Put it in the `[sdSubheader]` slot of `sd-page-list`, above the table it filters. There it lines up with the header row on its own (16px from both edges). The `role="tabpanel"` wrapper takes `sdPageListMain`, so the table still fills the height left under the header. Neither needs CSS of the application.

```ts
import { SdViewTabs, type SdViewTab } from '@sdcorejs/angular/components/view-tabs';
import type { SdQuery } from '@sdcorejs/angular/components/query-bar';
import { SdTable, type SdTableOption } from '@sdcorejs/angular/components/table';
import { SdPageList } from '@sdcorejs/angular/modules/layout';

@Component({
  imports: [SdPageList, SdViewTabs, SdTable],
  template: `
    <sd-page-list title="Orders">
      <sd-view-tabs
        sdSubheader
        ariaLabel="Order views"
        storeKey="orders"
        controls="orders-table"
        [views]="views"
        [current]="current()"
        [count]="countOrders"
        [(selectedId)]="viewId"
        (sdChange)="apply($event)" />
      <div sdPageListMain id="orders-table" role="tabpanel" [attr.aria-labelledby]="viewTabs().selectedTabElementId()">
        <sd-table [option]="option" />
      </div>
    </sd-page-list>
  `,
})
export class OrdersPage {
  readonly viewTabs = viewChild.required(SdViewTabs);
  readonly table = viewChild.required(SdTable);
  readonly viewId = signal<string | null>(null);
  readonly current = signal<SdQuery<Order> | null>(null);
  readonly views: readonly SdViewTab<Order>[] = [
    { id: 'pending', label: 'Chờ xử lý', scope: 'system', default: true, query: { filters: [{ field: 'status', operator: 'EQUAL', data: 'pending' }] } },
    { id: 'shipping', label: 'Đang giao', scope: 'system', query: { filters: [{ field: 'status', operator: 'EQUAL', data: 'shipping' }] } },
  ];
  readonly countOrders = (view: SdViewTab<Order>, signal: AbortSignal) => this.api.count(view.query, signal);

  apply(view: SdViewTab<Order>): void {
    // Your own mapping from the view's filters to the table's filters.
    this.table().setFilter({ columnFilter: toColumnFilter(view.query) });
    this.table().reloadFirstPage();
    this.current.set(view.query);
  }
}
```

Update `current` whenever the user changes a filter of the table (a column `filter.onChange`, the search bar…), so the
strip can tell that the table differs from the view. There is no shared helper from `SdQuery` to `sd-table` filters in
this release: map the fields of your table yourself.

`sdViewsFromSavedFilters('sd-table:<key>')` reads the list that the query bar of `sd-table` kept up to 3.14. The table now
saves under its own key (`filter.savedFilters`), so filters saved after the upgrade are not in that list.

## Inputs

| Input | Type | Default | Notes |
| --- | --- | --- | --- |
| `views` | `readonly SdViewTab<T>[]` | required | System views, shown first and in this order. |
| `selectedId` | `string \| null` | `null` | Two-way (`[(selectedId)]`), the same name and type as `selectedId` of `sd-kanban` and `sd-scheduler`. When it matches no view, the default view opens (see `sdChange`). |
| `current` | `SdQuery<T> \| null` | `null` | Query the table shows now. Different from the open view (by `sdViewQueryEquals`) → "Đã sửa bộ lọc". `null`: never modified. |
| `counts` | `Readonly<Record<string, number \| 'loading' \| 'error'>> \| undefined` | `undefined` | Counts you load yourself, by view id. Wins over `count`. A view without an entry has no count chip. |
| `count` | `(view, signal: AbortSignal) => Promise<number>` | `undefined` | The component counts every view, at most 3 calls at a time. A rejected promise shows the error state. |
| `store` | `SdViewTabStore<T> \| undefined` | `sdLocalViewStore()` | Where personal and shared views live. |
| `storeKey` | `string \| undefined` | `undefined` | Key of the user's views in the store. Without it there are no personal views, no "Lưu", no "Lưu thành mới…". |
| `shareScopes` | `readonly { id: string; label: string }[]` | `[]` | Audiences of "Ai thấy" in the save dialog. Empty: the group is hidden and a new view is personal. |
| `maxVisible` | `number` | `6` | Tabs before "Thêm (n)". At least 1. |
| `appearance` | `'underline' \| 'pill'` | `'underline'` | `pill` for drawers and narrow sections. |
| `density` | `'default' \| 'compact'` | `'default'` | See [Sizes](#sizes). |
| `controls` | `string \| undefined` | `undefined` | `id` of the content the views filter, set as `aria-controls` of the open tab only. |
| `ariaLabel` | `string \| null` | `null` | Accessible name of the tablist. |
| `autoId` | `string \| null` | `null` | E2E scope, see [E2E hooks](#e2e-hooks). |
| `syncQueryParams` | `boolean` | `false` | `booleanAttribute` transform. Writes the open view's id to the query param `view-<autoId>` and opens that view again when the link is opened. Needs `autoId`. See [URL state](#url-state-syncqueryparams). |

## Outputs

| Output | Payload | When |
| --- | --- | --- |
| `sdChange` | `SdViewTab<T>` | A click, `Enter` or `Space` on a tab, or a pick in "Thêm (n)", opened another view — once per opening; opening the open view emits nothing. Also when `selectedId` matches no view and the default view opens (first render, the open view was deleted or removed from `views`), so your table always follows the open view. Not when you set a valid `selectedId` yourself, and not after "Lưu thành mới…" (the table already shows that query; the new tab is selected through `selectedId`). |
| `sdSaved` | `SdViewTab<T>` | The store saved a view: "Lưu", "Lưu thành mới…", a rename, or "Hoàn tác" after a delete. |
| `sdRemoved` | `string` | Id of a deleted view. |
| `sdStoreError` | `{ action: 'list' \| 'save' \| 'remove'; error: unknown }` | A store call failed. A taken name in the save dialog (`SdViewTabStoreError('name-taken')`) is shown at the field and not emitted. |

## Methods and read-only state

| Member | Notes |
| --- | --- |
| `refreshCounts()` | Calls `count()` for every view again. Numbers stay on screen until the new ones arrive. Does nothing while `counts` is set. |
| `openSaveDialog()` | Opens "Lưu thành mới…" for the current query (or the open view's query when `current` is `null`). Does nothing without `storeKey`. |
| `reloadViews()` | Lists the user's views from the store again (after a failed list, or when another screen changed them). |
| `selectedTabElementId` | `Signal<string \| null>`: DOM id of the open tab, for `aria-labelledby` of your `role="tabpanel"`. |

## Model

```ts
interface SdViewTab<T = unknown> {
  id: string;
  label: string;
  query: SdQuery<T>;                     // from @sdcorejs/angular/components/query-bar
  scope: 'system' | 'personal' | 'shared';
  shareScopeId?: string;
  default?: boolean;
  disabled?: boolean;
  disabledReason?: string;
  meta?: Record<string, unknown>;        // yours; kept as is
}

interface SdViewTabStore<T = unknown> {
  list(key: string, signal?: AbortSignal): Promise<readonly SdViewTab<T>[]>;
  save(key: string, view: SdViewTab<T>): Promise<SdViewTab<T>>;   // create or replace by id; may return another id
  remove(key: string, id: string): Promise<void>;
}

class SdViewTabStoreError extends Error {
  constructor(readonly code: 'name-taken' | 'unknown', message?: string);
}

function sdLocalViewStore<T>(option?: { storage?: () => SdViewTabStorage | null | undefined }): SdViewTabStore<T>;
function sdViewsFromSavedFilters<T>(key: string): SdViewTab<T>[];
function sdViewQueryEquals<T>(a: SdQuery<T> | null, b: SdQuery<T> | null): boolean;
```

Other exported types: `SdViewTabScope`, `SdViewTabCount`, `SdViewTabCountFn`, `SdViewTabShareScope`,
`SdViewTabStoreErrorCode`, `SdViewTabStoreErrorEvent`, `SdViewTabsAppearance`, `SdViewTabsDensity`,
`SdViewTabLocalStoreOption`, `SdViewTabStorage`.

**Default view.** When `selectedId` matches no view: the user's `default` view (personal or shared), then a system
`default` view, then the first enabled view. While the store is still listing, the strip waits instead of opening a
system view it would have to leave a moment later.

**`sdLocalViewStore`.** The default store keeps each key in IndexedDB. A single transaction reads the latest views, checks
for a taken name (trimmed, any case), and commits the write. If two tabs save the same name for the same key, one save
commits and the other receives `SdViewTabStoreError('name-taken')`. Saving a view with `default: true` clears `default`
on the other views of that key.

Existing views under `sd-view-tabs:views:<key>` in `localStorage` are visible before the first write and are carried into
IndexedDB by that write. Call `store.list(key)` to read persisted views. When IndexedDB is unavailable, browser writes
reject. During server rendering, `list` returns an empty list. An explicit `storage` adapter still reads and writes
its own data and needs to coordinate writes if it is shared across tabs.

**A store of your own.** Validate and authorise on the server; reject a duplicate name with
`new SdViewTabStoreError('name-taken')`. The component checks names in use before calling `save` (trimmed, any case),
but two users can still race. `save` receives an id the component made (`view-<uuid>`) for a new view; return the stored
view, with your own id if you assign one. Clear `default` on the user's other views when a new default arrives.

**Saved filters of `sd-query-bar`.** `sdViewsFromSavedFilters(key)` reads `sd-query-bar:savedFilters:<key>` (the
`savedFiltersKey` of a query bar, `sd-table:<key>` for the bar of a table) as personal views with ids prefixed `qb:`.
It only reads: the old key is neither written nor removed. Broken JSON gives `[]`. To show them, merge them into the list
of your store:

```ts
const local = sdLocalViewStore<Order>();
readonly store: SdViewTabStore<Order> = {
  list: async (key, signal) => [...sdViewsFromSavedFilters<Order>(key), ...(await local.list(key, signal))],
  save: (key, view) => local.save(key, view),
  remove: (key, id) => local.remove(key, id),
};
```

Renaming such a view saves it into the local store; deleting it removes nothing from the old key, so it comes back on
the next list. Copy them once into your store if users must manage them.

**`sdViewQueryEquals`.** Drops empty filters (no value, empty array, a `BETWEEN` with both ends empty; `NULL` /
`NOT_NULL` are never empty), sorts filters by `field`, defaults `logic` to `'AND'` (and ignores it with one filter or
none), trims `search`, and compares values as stable JSON: object keys in any order, dates by instant, `IN` / `NOT_IN`
values as a set. `null` equals the empty query. Nested `AND` / `OR` groups are normalised the same way.

## URL state (`syncQueryParams`)

```html
<!-- /orders?view-orders=shipping opens on "Đang giao" -->
<sd-view-tabs autoId="orders" syncQueryParams [views]="views" [(selectedId)]="viewId" (sdChange)="apply($event)" />
```

Same rules as `syncQueryParams` of `sd-table`, `sd-tab-group` and `sd-anchor`:

- Param name: `view-<autoId>`, using the `autoId` you pass. Value: the id of the open view.
- The param is removed while the default view is open, so a page in its default state keeps a clean URL.
- The URL is updated with `replaceUrl` (no history entry per view). Other query params and the fragment are kept.
- Opening the link, or a later navigation with another id, opens that view like a click: `selectedId` changes and
  `sdChange` is emitted once, so the table applies the view's query. When `selectedId` matches no view yet, the view
  in the link is opened directly instead of the default view. A personal or shared view opens once the store has
  listed it; set `store` and `storeKey` from the first render, since a strip without a key has no personal views and
  drops an id it does not know. An unknown or disabled id is ignored and the URL is rewritten with the open view.
- When the param disappears (a link to a child page or a menu item without the query), the strip keeps its view and
  writes the param again.
- Inside `sd-tab-router-outlet` the same path with another query is the same tab. A strip in a background router tab
  neither reads nor writes the URL, even when its tab shares the route of the open one (`/orders/1/edit` and
  `/orders/2/edit`): it keeps its view, emits no `sdChange`, and goes back to its own URL when its tab opens again. No
  effect without Angular routes (`provideRouter`).

## Sizes

| Density | Tab | Count |
| --- | --- | --- |
| `default` | 48px high, 13px / 500, padding `0 16px` (the tab height of `sd-tab-group` in `sd-page-list`) | 18px high, radius 10, 11px / 500 tabular figures |
| `compact` | 36px high, 13px / 500, padding `0 12px`; 44px under a coarse pointer | 18px |

`pill`: 36px (`compact` 30px; 44px under a coarse pointer), fully rounded, 4px apart, no bottom line; the open pill has a
`--sd-primary-light` background.

**Overflow.** The tools ("Đã sửa bộ lọc", the save buttons, a short note) sit right of the strip when both fit, else on a
second row. Tabs past `maxVisible`, and tabs that do not fit the width of the strip, go into "Thêm (n) ▾"
(`sd-button` with `sd-button-item`, an Action Popover), outside the tablist. The open tab is never hidden: when it would
be, it takes the place of the last visible tab, so picking a view in the menu brings its tab out. One `ResizeObserver`
watches the strip; a hidden copy of the tabs is measured in one read pass per frame.

**Narrow host (under 600px).** The strip scrolls sideways instead of measuring, and the open tab is scrolled into view.
"Lưu", "Lưu thành mới…", "Đổi tên" and "Xoá chế độ xem" fold into one "⋮" button; "Đã sửa bộ lọc" moves under the strip.

## Keyboard

| Key | On | Effect |
| --- | --- | --- |
| `←` `→` | tablist | Move focus to the previous / next tab, wrapping at the ends; reversed in a right-to-left page. The view does not change (manual activation). |
| `Home` `End` | tablist | First / last tab. |
| `Enter` `Space` | tab | Open the view: `aria-selected="true"`, `selectedId`, `sdChange` once. Nothing on the open tab or a disabled one. |
| `F2` | personal tab | Rename in place. `Enter` saves and returns focus to the tab, `Esc` cancels, and leaving the field saves while keeping focus on its destination. |
| `Delete` | personal tab | Asks (`SdConfirmService`), deletes, then a toast offers "Hoàn tác". Nothing on system and shared views. |
| `↑` `↓` `Home` `End` `Esc` | "Thêm (n)" / "⋯" menu | Action Popover keys; `Esc` returns focus to the button. |

The tablist is one tab stop (roving `tabindex`): the tab the arrows moved to, else the open tab. Disabled tabs can be
focused, not opened.

## States

| State | Look |
| --- | --- |
| Default / hover / focus | Text `--sd-text-secondary`; hover background `--sd-surface-muted`; focus ring `--sd-focus-ring-color` inside the tab. |
| Open | Text `--sd-primary`, 2px underline `--sd-view-tabs-indicator`, count on `--sd-view-tabs-count-active-bg`. |
| Disabled (`view.disabled`) | Faded, cannot be opened; `disabledReason` is its tooltip and description (`aria-describedby`). |
| Count loading | "···" in the chip; the tab still opens. Name `core.component.view-tabs.count.loading`. |
| Count error | "!" on `--sd-status-error-bg` / `-fg`; name `count.error` ("…, không tải được số lượng"); the view still opens. |
| No saved view | After the strip: "Chưa có chế độ xem riêng. Lọc bảng rồi bấm "Lưu thành mới…"." (store listed, none, nothing changed). |
| Filters changed | A dot (`--sd-status-warning-fg`) and "Đã sửa bộ lọc", then "Lưu" (personal view only) and "Lưu thành mới…". |
| Save failed | In the dialog: a taken name at the name field; any other failure an error `sd-inform` (`role="alert"`) "Không lưu được "{name}"."; the dialog stays open. "Lưu" and rename failures show an error toast. |
| List failed | A short error after the strip ("Không tải được chế độ xem đã lưu."); system views keep working; `sdStoreError`. |

**Save as new.** `sd-modal` with "Tên chế độ xem" (`sd-input`, required, not a name in use), "Ai thấy" (`sd-radio`:
"Chỉ mình tôi" and each `shareScopes` entry, only with `shareScopes`), "Mở chế độ xem này mặc định" (`sd-checkbox`) and
Huỷ / Lưu. On success the new tab is selected, `sdSaved` fires and a toast says "Đã lưu "{name}"". A view saved for a
share scope gets `scope: 'shared'` and `shareScopeId`.

**Delete and undo.** The confirm uses `core.component.view-tabs.delete-confirm`. After `store.remove`, a toast "Đã xoá
chế độ xem "{name}"" offers "Hoàn tác" for 8 seconds, which saves the old view back in its place (and opens it again if it
was open). Deleting the open view opens the default view (`sdChange`).

## Accessibility

- The tablist holds only `role="tab"` buttons. "Thêm (n)" (`aria-haspopup="menu"`), "Lưu", "Lưu thành mới…", the "⋯" /
  "⋮" menu and the rename field are outside it.
- Tab name: `core.component.view-tabs.count.label` ("Chờ xử lý, 18", the full number), or the loading / error variant;
  personal and shared views add their scope ("…, Chế độ xem của tôi"). The person / group icon and the chip are hidden
  from assistive technology.
- Only the open tab has `aria-controls`. Give your content `role="tabpanel"` and `aria-labelledby` =
  `selectedTabElementId()`.
- Count changes are read through one `aria-live="polite"` region, gathered at most once a second ("Chờ xử lý, 19").
  The first load of the counts is not announced.
- "Đã sửa bộ lọc" is text in a `role="status"` region, not only a coloured dot.
- The rename field has the name `core.component.view-tabs.rename`; a name in use sets `aria-invalid` and shows an error
  toast.
- Focus: picking a view in "Thêm (n)" moves focus to its tab; after a delete, to the tab stop; after a rename, back to the
  tab.

## Theming

| Token | Role |
| --- | --- |
| `--sd-view-tabs-indicator` | Underline of the open tab. |
| `--sd-view-tabs-count-bg` | Count chip. |
| `--sd-view-tabs-count-active-bg` | Count chip of the open tab. |

Shared tokens: `--sd-primary`, `--sd-primary-light`, `--sd-text`, `--sd-text-secondary`, `--sd-surface`,
`--sd-surface-muted`, `--sd-border`, `--sd-status-error-{bg,fg}`, `--sd-status-warning-fg`, `--sd-focus-ring-color`,
`--sd-disabled-text`. Light and dark values are in `assets/THEME.md` ("Operations component tokens").

## i18n

Keys under `core.component.view-tabs.*`: `more`, `modified`, `save`, `save-as`, `count.label`, `count.loading`,
`count.error`, `empty`, `dialog.title`, `dialog.name`, `dialog.name-required`, `dialog.name-taken`, `dialog.scope`,
`dialog.scope-private`, `dialog.default`, `rename`, `delete`, `delete-confirm`, `undo`, `save-error`, `saved`, `deleted`,
`delete-error`, `scope.system`, `scope.personal`, `scope.shared`, `load-error`, `actions`. Cancel uses
`core.common.cancel`. Counts follow `I18nService.locale()`: `Intl.NumberFormat(locale, { notation: 'compact' })` in the
chip ("1,2 N" in `vi`, "1.2K" in `en`), the full number in names.

## E2E hooks

With `autoId="orders"`:

| Element | `data-autoid` |
| --- | --- |
| Root | `components-view-tabs-orders` |
| Tab | `components-view-tabs-orders-tab-{token}`, `token = encodeURIComponent(view.id)`; also `data-view-id`, `data-scope` |
| "Thêm (n)" (`sd-button` host) | `components-view-tabs-orders-more`; its menu items `…-more-{token}` |
| "Lưu" / "Lưu thành mới…" (`sd-button` host, or the "⋮" menu item when narrow) | `…-save` / `…-save-as` |
| "⋯" / "⋮" (`sd-button` host) | `…-actions`; items `…-rename-action`, `…-delete-action` |
| Rename field | `…-rename` |
| "Đã sửa bộ lọc" | `…-modified` |
| Empty / list error text | `…-empty` / `…-load-error` |
| Save dialog body | `…-dialog`; its buttons `…-dialog-cancel`, `…-dialog-submit` (`sd-button` hosts); the store error `…-dialog-error` |

The count chip is `.sd-view-tabs__count` with `data-state="number" | "loading" | "error"`.

## Limits (this release)

- Up to about 50 views; the strip measures all of them in one pass.
- A view stores filters, logic and search only. Columns, sort and column widths need a new `sd-table` API.
- No shared mapping from `SdQuery` to the filters of `sd-table`; the application maps its own fields.
- Shared views are read-only in the strip (no "Lưu", rename or delete); permissions stay on the backend.
- `sdLocalViewStore` keeps views in one browser; write a `SdViewTabStore` for a backend.
- The rename field and the save dialog check names among the views on screen only; the store decides in the end.
