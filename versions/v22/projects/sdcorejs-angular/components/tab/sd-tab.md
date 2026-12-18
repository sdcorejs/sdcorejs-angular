# `<sd-tab-group>` & `<sd-tab>`

**Type**: Component (two related components, documented together — used as a pair)
**Selectors**: `sd-tab-group`, `sd-tab`
**Import path**: `@sdcorejs/angular/components/tab`
**Classes**: `SdTabGroup`, `SdTab`
**Standalone**: yes
**Change detection**: `OnPush` on both

---

## `<sd-tab-group>`

### One-line purpose

Declarative tab container that wraps Angular Material's `mat-tab-group` with a signals-first API. Renders projected `<sd-tab>` children as `<mat-tab>` entries with icon + badge + closable + lazy-load support.

### When to use

- Switch between several views within the same route (no URL change)
- Group a long detail page into sections that don't all need to be visible at once
- Editor-like surfaces where the user opens / closes tabs (use `[closable]`)
- Any place where you'd reach for `<mat-tab-group>` but want a consistent `sd-*` API

### When NOT to use

- Tabs that should change the URL — use `<sd-tab-router>` instead (each tab is a route)
- Wizard / stepper flows — use a stepper component
- A small number of mutually exclusive options on a form — use `<sd-radio>` or a segmented control
- Vertical-rail navigation (sidebar of links) — use `<sd-anchor>` or a custom sidebar layout

### Inputs

Per-instance region customization:

| Name | Type | Default | Target |
| --- | --- | --- | --- |
| `headerClass` | `string \| null \| undefined` | `undefined` | Space-separated classes on this group's tab header. |
| `headerStyle` | `SdTabRegionStyle \| null \| undefined` | `undefined` | Inline styles on this group's tab header. |
| `bodyClass` | `string \| null \| undefined` | `undefined` | Space-separated classes on this group's shared body wrapper. |
| `bodyStyle` | `SdTabRegionStyle \| null \| undefined` | `undefined` | Inline styles on this group's shared body wrapper. |

`SdTabRegionStyle` is a readonly map of CSS property names to `string | number | null | undefined`. Camel-case names, kebab-case names and CSS custom properties are supported. Include units in dimensional values (`padding: '16px'`); numbers are suitable for unitless properties (`opacity: 0.9`). Null/undefined values omit a property. Replace the object to update styles. Replacing/clearing inputs removes previous customizations while preserving existing Material classes and inline styles.

```html
<sd-tab-group
  headerClass="bg-white"
  bodyClass="p-16"
  [headerStyle]="{ paddingInline: '8px' }"
  [bodyStyle]="{ backgroundColor: 'var(--sd-surface)' }">
  <sd-tab label="Thông tin">Nội dung</sd-tab>
  <sd-tab label="Lịch sử">Lịch sử</sd-tab>
</sd-tab-group>
```

These inputs target only the owning group's regions, across all variants and both header positions. They do not assign classes/styles to nested or sibling groups; inheritable CSS properties still follow normal CSS inheritance. `bodyClass`/`bodyStyle` affect the shared body wrapper, not each tab panel. Classes must be global utilities or declared in global `styles.scss`; consumer component-scoped styles do not cross Material's view encapsulation. Styles apply after browser rendering; they are not included in server-rendered HTML. Avoid overriding layout/animation properties such as `display`, `transform` or `height` unless intentionally changing Material layout.

| Name                | Type                                                                                  | Default     | Notes                                                                                                                                                                                                                                                                                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `selectedIndex`     | `number` (model — two-way)                                                            | `0`         | Index of the active tab. Two-way bindable via `[(selectedIndex)]`. Auto-clamped to `[0, tabs.length-1]` when the tab count shrinks. Follows the selected tab when a tab before it is added or removed.                                                                                                                                                                                                                           |
| `variant`           | `'line' \| 'pills' \| 'segmented'`                                                    | `'line'`    | Visual skin. `'line'` is Material's default underline ink-bar. `'pills'` renders each tab as a rounded pill with a filled active state (no underline) — useful for nested tab groups and filter bars where the default underline competes with the parent's. `'segmented'` renders a shared container with a 4px gap between tabs (iOS segmented-control style). Hover/ripple layers follow each tab's rounded shape; active pills retain their filled color on hover. |
| `color`             | `Color` (`'primary' \| 'secondary' \| 'info' \| 'success' \| 'warning' \| 'error'`) | `'primary'` | Drives the active-tab + indicator + badge colors via the Core CSS vars (`--sd-<color>`, `--sd-<color>-light`). Same palette as `<sd-button>`, `<sd-badge>` — pick `'warning'` for filter bars surfacing pending items, `'success'` for confirmed flows, etc.                                                                                                  |
| `headerPosition`    | `'above' \| 'below'`                                                                  | `'above'`   | Forwarded to `mat-tab-group.headerPosition`.                                                                                                                                                                                                                                                                                                                  |
| `alignTabs`         | `'start' \| 'center' \| 'end'`                                                        | `'start'`   | Forwarded to `mat-tab-group`'s `[mat-align-tabs]` input. **Only takes effect when `stretchTabs` is `false`** — otherwise tabs fill the row evenly and there's nothing to align.                                                                                                                                                                               |
| `stretchTabs`       | `boolean`                                                                             | `true`      | `booleanAttribute` transform. Forwarded to `mat-tab-group.stretchTabs`. When `true` (default, Material default behavior), labels fill the available width evenly. Set to `false` to make labels size to their content; pair with `alignTabs` to push them to the left, center, or right.                                                                      |
| `animationDuration` | `string`                                                                              | `'500ms'`   | Forwarded to `mat-tab-group.animationDuration` (CSS time, e.g. `'200ms'`, `'0ms'`).                                                                                                                                                                                                                                                                           |
| `disableRipple`     | `boolean`                                                                             | `false`     | `booleanAttribute` transform. Forwarded to `mat-tab-group.disableRipple`.                                                                                                                                                                                                                                                                                     |
| `dynamicHeight`     | `boolean`                                                                             | `false`     | `booleanAttribute` transform. Forwarded to `mat-tab-group.dynamicHeight`.                                                                                                                                                                                                                                                                                     |
| `preserveContent` | `boolean` | `false` | Keep visited tab bodies in the DOM while inactive; useful for stateful form content. |
| `syncQueryParams` | `boolean` | `false` | `booleanAttribute` transform. Writes the selected tab to the query param `tab-<autoId>` and selects it again when the link is opened, so a copied link keeps the tab. Needs `autoId` (without it nothing is synced and a warning is logged once). See [URL state](#url-state-syncqueryparams). |
| `autoId`            | `string \| undefined`                                                                 | `undefined` | Emitted as `data-autoId` on the host element for e2e selectors.                                                                                                                                                                                                                                                                                               |

### Outputs

| Name                  | Type                                                 | Notes                                                                                                                               |
| --------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `selectedIndexChange` | `number`                                             | Emitted by the `selectedIndex` model when the active tab changes (programmatic or user).                                            |
| `tabClosed`           | `SdTabClosedEvent` (`{ index: number; tab: SdTab }`) | Emitted when the user clicks the close icon on a `[closable]` tab. Parent is responsible for removing the tab from its data source. |

### Public API

| Method                     | Signature          | Notes                                                                                                                                             |
| -------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `selectTab(index: number)` | `(number) => void` | Programmatically activate a tab. Clamps `index` to `[0, tabs.length-1]`; safe to call with out-of-range values.                                   |
| `realignInkBar()`          | `() => void`       | Forwards to `mat-tab-group.realignInkBar()`. Call when the container size changes externally (e.g. after a layout swap) and the indicator drifts. |

### Content projection

| Slot      | Purpose                                                                                                                      |
| --------- | ---------------------------------------------------------------------------------------------------------------------------- |
| (default) | One or more `<sd-tab>` children. The group discovers them via a `contentChildren` signal and re-renders if the list changes. |

### Visual cues

- Material's standard tab bar (underline indicator on the active tab) with a primary-themed indicator color overridden via CSS vars
- Tabs render label + optional leading icon + optional trailing badge + optional trailing close icon, inline-flex aligned with `gap: 4px`
- Badge: small rounded pill (`min-width: 18px`, height `18px`, font-size `11px`) with primary-light background
- Close icon: 16px Material `close` icon, 60% opacity → 100% on hover, hover color from `--sd-tab-close-hover-color`

### Behaviors / quirks

- **Lazy content**: each tab body uses `matTabContent` + `ngTemplateOutlet` against a `viewChild` template ref on the child `<sd-tab>`. Body DOM is created only when that tab is first activated.
- **Closable tab is parent-driven**: clicking the close icon emits `(tabClosed)` and the child `<sd-tab>`'s `(close)`. The component does NOT remove the tab from the DOM. The parent must splice its data source.
- **Bounds clamping**: when the parent removes the active tab, the tab at the same place is shown; past the end, an internal effect clamps `selectedIndex` to the last valid index so MatTabGroup doesn't render with a stale selection.
- **The selected tab stays selected**: when the parent adds or removes a tab before it, the same tab stays shown and `selectedIndexChange` reports its new place. Before, MatTabGroup kept the tab but `selectedIndex` still named the old place, i.e. another tab.
- **Focus after closing**: when the close button's tab is removed, the focus moves to the selected tab of the group instead of falling back to the page.
- **Links and disabled tabs**: with `syncQueryParams`, a link is applied once the tabs have rendered, so a link to a disabled tab from an `@for` never opens it.
- **`badge=0` renders**: zero is treated as a meaningful value. Pass `null` / `undefined` to hide the badge.
- **Close click doesn't select**: the close icon calls `stopPropagation()`, so clicking X on a non-active tab does NOT switch to that tab.
- **Close on disabled is no-op**: the close handler short-circuits when the tab is `[disabled]`.

### URL state (`syncQueryParams`)

```html
<!-- /customers/12?tab-customer-detail=2 opens on the third tab -->
<sd-tab-group autoId="customer-detail" syncQueryParams>
  <sd-tab label="Thông tin">…</sd-tab>
  <sd-tab label="Đơn hàng">…</sd-tab>
  <sd-tab label="Lịch sử">…</sd-tab>
</sd-tab-group>
```

- Param name: `tab-<autoId>`, using the `autoId` you pass. Value: the 0-based index of the selected tab.
- The param is removed while the tab that was selected when the group opened is selected, so a page with default state keeps a clean URL.
- The URL is updated with `replaceUrl` (no history entry per tab change). Writes from several components in the same turn go out as one navigation; other query params and the fragment are kept.
- Opening the link, or a later navigation with another value, selects that tab. An index on a disabled tab or a malformed value is ignored and the URL is rewritten with the current tab. An index past the last tab is kept: the tab is selected when it appears (tabs rendered later by `@if` / `@for`), unless the user picks another tab first.
- When the param disappears (for example a menu link to the same page without a query), the group keeps its tab and writes the param again.
- Inside `sd-tab-router-outlet` the same path with another query is the same tab, so writing the param never opens a new router tab. A group in a background router tab does not write over the URL of the open one.
- No effect without Angular routes (`provideRouter`).

### Examples

#### 1. Basic text-only tabs

```html
<sd-tab-group [(selectedIndex)]="activeIdx">
  <sd-tab label="Thông tin">
    <p>Form fields here</p>
  </sd-tab>
  <sd-tab label="Lịch sử">
    <sd-table [data]="auditRows" [columns]="auditCols"></sd-table>
  </sd-tab>
  <sd-tab label="Quyền truy cập">
    <p>Permission settings</p>
  </sd-tab>
</sd-tab-group>
```

#### 2. Icon + badge + disabled

```html
<sd-tab-group>
  <sd-tab label="Hồ sơ" icon="person"> … </sd-tab>
  <sd-tab label="Thông báo" icon="notifications" [badge]="unreadCount()"> … </sd-tab>
  <sd-tab label="Đang khoá" icon="lock" [disabled]="true"> … </sd-tab>
</sd-tab-group>
```

#### 3. Closable tabs (parent removes from array)

```ts
@Component({
  selector: 'editor-tabs',
  standalone: true,
  imports: [SdTabGroup, SdTab],
  template: `
    <sd-tab-group (tabClosed)="onClose($event)">
      @for (file of files(); track file.id) {
        <sd-tab [label]="file.name" [closable]="true">
          <code-editor [file]="file"></code-editor>
        </sd-tab>
      }
    </sd-tab-group>
  `,
})
export class EditorTabs {
  files = signal<File[]>([…]);

  onClose(ev: SdTabClosedEvent) {
    this.files.update(arr => arr.filter((_, i) => i !== ev.index));
  }
}
```

#### 4. Lazy content (heavy child only mounts when active)

```html
<sd-tab-group>
  <sd-tab label="Tổng quan">
    <overview-panel></overview-panel>
  </sd-tab>
  <sd-tab label="Biểu đồ">
    <!-- chart-panel runs ngOnInit only when this tab is first opened -->
    <chart-panel></chart-panel>
  </sd-tab>
</sd-tab-group>
```

#### 5. Two-way `[(selectedIndex)]` with external buttons

```html
<button (click)="idx.set(idx() - 1)">Prev</button>
<button (click)="idx.set(idx() + 1)">Next</button>
<span>Đang xem tab #{{ idx() }}</span>

<sd-tab-group [(selectedIndex)]="idxValue">
  <sd-tab label="A">…</sd-tab>
  <sd-tab label="B">…</sd-tab>
  <sd-tab label="C">…</sd-tab>
</sd-tab-group>
```

```ts
idx = signal(0);
get idxValue() { return this.idx(); }
set idxValue(v: number) { this.idx.set(v); }
```

#### 6. Layout knobs — header below, centered, no animation

```html
<sd-tab-group headerPosition="below" alignTabs="center" animationDuration="0ms">
  <sd-tab label="A">…</sd-tab>
  <sd-tab label="B">…</sd-tab>
</sd-tab-group>
```

### Anti-patterns

- ❌ Using `<sd-tab-group>` for navigation that should change the URL — that's `<sd-tab-router>`
- ❌ Forgetting `track` on a dynamic `@for` over tabs — `contentChildren` will churn when the array reference changes between renders
- ❌ Expecting `(tabClosed)` to remove the tab automatically — it doesn't; the parent must update its data
- ❌ Passing `0` as `[badge]` thinking it will hide — it renders "0"; pass `null` to hide
- ❌ Heavy DOM in every tab without relying on lazy-load — `matTabContent` already lazy-loads via this component; don't pre-render via `[hidden]` tricks

---

## `<sd-tab>`

### One-line purpose

A child of `<sd-tab-group>` that declares one tab — its label, icon, badge, disabled / closable state, and projected body. The body is captured into a `viewChild` template ref so `<sd-tab-group>` can render it lazily inside `matTabContent`.

### When to use

- Always inside `<sd-tab-group>`. Has no standalone visual output.

### When NOT to use

- Outside `<sd-tab-group>` — the component renders no UI on its own; placing it elsewhere is a no-op
- For navigation (route-driven) — use `<sd-tab-router-item>` if that fits the router pattern

### Inputs

| Name          | Type                                    | Default     | Notes                                                                                                                                   |
| ------------- | --------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `label`       | `string` (REQUIRED, signal input)       | —           | Tab label text. Caller is responsible for i18n — pass `i18n.t('core.tab.info')` directly.                                               |
| `icon`        | `string \| null \| undefined`           | `undefined` | Material icon name shown left of the label.                                                                                             |
| `badge`       | `string \| number \| null \| undefined` | `undefined` | Badge text shown right of the label. `0` renders (treated as meaningful); `null` / `undefined` hides.                                   |
| `badgeColor` | `Color \| null \| undefined` | `undefined` | Color of this tab's badge in any variant. Omit to use the group color. |
| `ariaLabel` | `string \| null \| undefined` | `undefined` | Accessible name for the tab when the visible label and badge need context, e.g. `ariaLabel="Debt, 2 overdue invoices"`. |
| `disabled`    | `boolean`                               | `false`     | `booleanAttribute` transform. Disables the tab — `mat-mdc-tab-disabled` class + `aria-disabled="true"`, no click / keyboard activation. |
| `closable`    | `boolean`                               | `false`     | `booleanAttribute` transform. Renders a close icon next to the label. Click emits `(close)` on the tab and `(tabClosed)` on the group.  |
| `beforeClose` | `SdTabBeforeClose \| undefined`         | `undefined` | Optional sync/async close guard. Only `true` allows close; errors fail closed.                                                          |

### Outputs

| Name         | Type      | Notes                                                                                                |
| ------------ | --------- | ---------------------------------------------------------------------------------------------------- |
| `close`      | `void`    | Emitted when the user clicks the close icon on this tab. Only emitted while the tab is not disabled. |
| `closeError` | `unknown` | Emitted when `beforeClose` throws or rejects.                                                        |

### Public API

| Method           | Notes                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------- |
| `requestClose()` | Runs/coalesces `beforeClose`, emits `close` when allowed, and resolves to the result. |
| `forceClose()`   | Bypasses `beforeClose` and emits `close`.                                             |

### Content projection

| Slot      | Purpose                                                                                                             |
| --------- | ------------------------------------------------------------------------------------------------------------------- |
| (default) | The tab body. Captured into a `viewChild('body')` `TemplateRef` and rendered lazily by the parent `<sd-tab-group>`. |

### Behaviors / quirks

- The component's own template is just `<ng-template #body><ng-content></ng-content></ng-template>` — the host element renders nothing.
- `label` is a required signal input — reading `label()` without a value throws at runtime.
- `disabled` / `closable` accept the standard Angular `booleanAttribute` coerce: bare attribute, `"true"`, `"false"`, empty string, real boolean.
- Without `beforeClose`, close outputs remain synchronous. Guard errors and rejections keep the tab open.

### Anti-patterns

- ❌ Omitting `[label]` — required input, throws on first read
- ❌ Trying to add behavior on the `<sd-tab>` host element (click handlers, classes) — it renders nothing; put DOM in the projected body instead
- ❌ Using `<sd-tab>` outside `<sd-tab-group>` — it works structurally but produces no UI

---

## Accessibility

- The close affordance on a `closable` tab is a real `<button type="button">` with an i18n `aria-label` (`core.common.close`) and a `:focus-visible` ring. It was previously `<sd-icon role="button" aria-label="Close tab">` — a custom element, so it was **not** focusable and had **no** keyboard handler: the tab could not be closed without a mouse. The label was also a hard-coded English string in an otherwise i18n'd library.
- `mat-tab-group` owns the rest of the tablist wiring (`role="tab"`, `aria-selected`, `aria-controls`, roving tabindex); nothing is overridden.

## Related

- `<sd-tab-router>` — route-driven tabs (each tab is an Angular route)
- `<sd-section>` — when you need a single bordered card, not switchable views
- `<sd-anchor>` — when you need a vertical jump-to-section nav instead of horizontal tabs

Pills dùng nền light theo color, chữ/icon theo màu chủ đạo. Active, hover và focus giữ cùng màu chữ; hover tăng nhẹ nền và keyboard focus có viền rõ. Không thay đổi selectedIndex, disabled, badge, đóng tab hay các variant line/segmented.
