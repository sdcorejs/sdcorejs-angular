# `<sd-button>`

**Type**: Component
**Selector**: `sd-button`
**Import path**: `@sdcorejs/angular/components/button` (or barrel: `@sdcorejs/angular/components`)
**Class**: `SdButton` (implements `OnInit`, `OnDestroy`)
**Standalone**: yes
**Change detection**: `OnPush`

## One-line purpose
Standard action button — used everywhere a user triggers an action (save, cancel, approve, navigate, ...). Wraps Angular Material with SDCoreJS variants, sizing, and built-in icon/loading/permission support.

## When to use
- Submit forms, trigger CRUD actions, confirm dialogs, toolbar actions
- Go to another screen: set [`link`](#link), and the button is a real link
- Open a modal, drawer, or panel
- Bulk action on selected list rows
- Header `headerLeft` / `headerRight` slot of `<sd-page>`

## When NOT to use
- For a link inside text → use a plain `<a routerLink>`
- For icon-only "menu launchers" inside complex toolbars → use `<sd-quick-action>` instead (it adds a popover)
- For tab switchers → use `<sd-tab>` instead
- For status badges → use `<sd-badge>`

## Inputs
| Name | Type | Default | Notes |
| --- | --- | --- | --- |
| `autoId` | `string \| null \| undefined` | `undefined` | Optional. Generates `data-autoId="components-button-<value>"` for E2E selectors. |
| `type` | `'fill' \| 'light' \| 'outline' \| 'text'` | `'light'` | Visual variant. `fill`=primary action, `light`=default, `outline`=secondary, `text`=Material text button style. |
| `color` | `SdButtonColor` = `Color \| 'black'` | `'secondary'` | `Color` (from `@sdcorejs/utils/models`) is exactly `'primary' \| 'secondary' \| 'info' \| 'success' \| 'warning' \| 'error'`. `'black'` is a button-only extra. There is no `accent` or `warn` — those are Angular Material's palette names, not SDCoreJS tokens. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'sm'` | Height: sm = 32px, md = 40px, lg = 48px. Typography follows the underlying Angular Material button. |
| `htmlType` | `'button' \| 'submit' \| 'reset'` | `'button'` | Sets the underlying `<button type="...">`. Use `'submit'` only when the button is INSIDE a `<form>`. No effect with `link`. |
| `title` | `string` | `undefined` | Visible label. Required unless icon-only. |
| `width` | `string` | `undefined` | Optional CSS width override (e.g. `'160px'`, `'100%'`). |
| `tooltip` | `string` | `undefined` | Hover tooltip (Material tooltip, position above). |
| `link` | `SdButtonLink` = `string \| readonly unknown[] \| UrlTree`, or `null` | `undefined` | Where the button goes, in the forms `routerLink` accepts. The button renders an `<a>`. See [Link](#link). |
| `queryParams` | `Params \| null` | `undefined` | Query params of `link`. Not with a `UrlTree`, which carries its own. |
| `fragment` | `string \| null` | `undefined` | The part after `#`, with `link`. Not with a `UrlTree`. |
| `target` | `string \| null` | `undefined` | Where `link` opens, such as `_blank`. |
| `prefixIcon` | `string` | `undefined` | Icon name (Material font set). Renders left of title. |
| `suffixIcon` | `string` | `undefined` | Icon name. Renders right of title. |
| `fontSet` | `SdIconSet` | `undefined` | Optional icon set override passed to `<sd-icon>`. Leave unset to inherit `provideSdIcon({ defaultFontSet })`. |
| `disabled` | `boolean` | `false` | Disables clicks AND adds `.sd-disabled` host class. |
| `loading` | `boolean` | `false` | Shows spinner instead of prefix icon; clicks suppressed. |
| `block` | `boolean` | `false` | Stretches to 100% width of parent (`.sd-block` host class). |
| `openOnHover` | `boolean` | `false` | Opens the menu when a mouse enters the button. No effect without a menu. See [Action Popover](#action-popover). |
| `indicator` | `boolean \| number \| null` | `null` | Dot or count at the top-end corner. `true`: dot. A number > 0: that number, floored. `0`, negative, `NaN`, `false`, `null`: hidden. See [Indicator](#indicator). |
| `indicatorColor` | `Color` | `'error'` | Background `--sd-{color}`, text `--sd-{color}-contrast`. |
| `indicatorMax` | `number` | `99` | A larger count shows `{max}+`. |
| `indicatorLabel` | `string` | — | Text for screen readers, linked to the button through `aria-describedby`. |

> **Coerce note**: `disabled`, `loading`, `block`, `openOnHover` use `booleanAttribute` transform — bare attribute presence (e.g. `<sd-button disabled>`) is treated as `true`.

## Outputs
| Name | Type | Notes |
| --- | --- | --- |
| `click` | `Event` | Throttled to 300ms (leading edge) and suppressed when `disabled` or `loading` is true. Click events are also intercepted in capture phase to prevent re-emission to parents. On a button with a menu, listening to it decides how the menu opens: see [Action Popover](#action-popover). |

## Content projection (slots)
`title` has priority; otherwise projected non-interactive content supplies the trigger label. `sd-button-item` and `sd-button-item-divider` define actions rendered in the Action Popover, outside the native button.

## Visual cues (helps agent map screenshots → component)
- A rectangular pill button with rounded corners; height varies by `size`
- `fill` variant: solid background in `color`, white text
- `light` variant: tinted background (10% alpha of `color`), `color` text — DEFAULT, what most buttons look like
- `outline` variant: transparent background, 1px neutral border from the theme, `color` text. Hover uses the Material state layer; border width stays 1px.
- `text` variant: no background, no border, just text in `color`
- A single `prefixIcon` or `suffixIcon` without `title` renders one centered icon in a square footprint (`.c-square`); the corner shape still follows the Material theme.
- Spinner mode (loading): replaces prefix icon with a small Material spinner

## Theme and compact layout

- Keeps Material 3 corner shape and label typography. No pill-radius override is applied.
- Icon/text spacing is local to the button: 6px for `sm`, 8px for `md`/`lg`. Prefix, suffix and loading layouts do not depend on global margin utilities.
- Outline uses `--sd-button-outline-border` when supplied; otherwise it mixes 86% `--sd-border-strong` (falling back to `#74777f`) with the surface. Disabled text/background use `--sd-disabled-text` / `--sd-disabled-bg` with existing-theme fallbacks. Outlined and text-style disabled actions stay transparent. The button itself is not faded with opacity. For secondary icon-only text buttons, disabled icons render at 50% opacity on top of the disabled color so their neutral gray is visibly distinct from enabled icons; the background stays transparent. This applies to prefix/suffix icons and Material/Lucide sets, without changing loading spinners or buttons with titles.
- Keyboard focus shows a 2px primary outline with a 2px offset. Hover preserves the native Material state layer and does not change button dimensions.
- Loading keeps the existing click suppression and semantic color. Spinner animation respects `prefers-reduced-motion`.
- Use `fill` + `primary` for the principal action, `outline` + `secondary` for secondary toolbar actions, and `text` for less prominent actions. Existing defaults stay unchanged.
- Desktop `sm` stays 32px; mobile hosts should keep enough space between controls and allow toolbar wrapping. There is no new `xs` size.

## Link

With `link` the button is an `<a>` in the same look and size. Use it for every button that only opens another screen.

```html
<sd-button title="Tạo khách hàng" type="fill" color="primary" prefixIcon="add" link="/customer/create" />
<sd-button title="Cập nhật" [link]="['/customer', customer().id, 'update']" [queryParams]="{ from: 'detail' }" />
<sd-button type="text" prefixIcon="open_in_new" tooltip="Mở báo cáo" link="/report" target="_blank" />
```

- It is one Tab stop with the role `link`, named by `title` (or `tooltip` when it only has an icon). Enter opens it. Ctrl/Cmd + click, the middle button and the browser's own menu open a new tab with the full address, query params included.
- `(click)` still fires on a plain or Ctrl/Cmd click, for example to log it. Do not navigate there again.
- `disabled` and `loading` take the address away, so nothing opens it. The element keeps the role `link` and gets `aria-disabled="true"`. As with a normal button, a disabled one leaves the Tab order and a loading one keeps the focus.
- With `sd-button-item` the link keeps its own click and the menu opens from the arrow, as with `(click)`. Menu items take `link`, `queryParams`, `fragment` and `target` too.
- `link` is for routes of the app. For a file or another site, use a plain `<a href>`.
- `[routerLink]` on `<sd-button>` keeps navigating on a click, but it is not a link: no new tab, and screen readers announce a button. The button removes the empty Tab stop that `routerLink` adds and warns in development mode.

  ```diff
  -<sd-button title="Tạo mới" routerLink="/customer/create" [queryParams]="params" />
  +<sd-button title="Tạo mới" link="/customer/create" [queryParams]="params" />
  ```

## Permission gating
The button itself does NOT enforce permission — wrap with the `*sdPermission` directive:

```html
<sd-button
  *sdPermission="'<MODULE>_C_<ENTITY>_CREATE'; sdPermissionKey: '<module>'"
  title="Tạo mới" type="fill" color="primary" prefixIcon="add"
  (click)="onCreate()">
</sd-button>
```

## Indicator

A dot or a count on the top-end corner, for unread items, pending work or a status. It never changes the size or the layout of the button.

```html
<sd-button prefixIcon="notifications" tooltip="Thông báo" [indicator]="unread" indicatorLabel="{{ unread }} thông báo mới" />
<sd-button type="outline" title="Bộ lọc" [indicator]="hasFilters" indicatorColor="primary" />
```

- **Geometry**: the anchor is 0.146 × the button height (`--sd-control-height-sm/md/lg`), the 45° point of the top-end corner arc: 4.7 / 5.9 / 7px. The dot (8 / 8 / 10px) is centred on the anchor. The count (16 / 18 / 20px high, 4 / 5 / 6px side padding, 11 / 11 / 12px semibold tabular figures, pill corner) is centred vertically on the anchor and starts half its height before it, so a longer count grows to the right. The same rule applies to icon-only round buttons, pill buttons and all four types.
- **Ring**: a 2px `--sd-button-indicator-ring` (`var(--sd-surface)`) box-shadow separates it from the button.
- **States**: a disabled button greys it (`--sd-disabled-text` background, `--sd-surface` text); loading keeps it.
- **Forced colors**: system colours replace author backgrounds, so the indicator draws itself (`forced-color-adjust: none`) in `CanvasText` with `Canvas` text and a 2px `Canvas` ring, `GrayText` on a disabled button. Without it the dot, a coloured block only, would vanish.
- **DOM**: `span.sd-button__indicator` is a sibling of the native button inside the host, so the ripple and the button overflow never clip it. It is `aria-hidden` and has no pointer events. Automation can read `.sd-button__indicator` (`--dot` / `--count`, `data-size`, `data-color`).
- **Accessibility**: `indicatorLabel` renders as a visually hidden span whose id is added to the button's `aria-describedby`; the button keeps its accessible name (`title`, or `tooltip` when icon-only). Without a label the indicator is decorative. A changing count is not announced (no live region).

## Accessibility
- Always set `title` OR `tooltip` for icon-only buttons: an icon-only button exposes its `tooltip` as `aria-label` on the inner `<button>` or `<a>` (the icon itself is `aria-hidden`). Buttons with a visible `title` keep that text as their accessible name.
- `disabled` correctly sets `aria-disabled` via Material under the hood
- A button that opens another screen uses `link`, so it is announced as a link and can open in a new tab
- Throttling avoids accidental double-submit on rapid clicks
- **Focus ring**: the component clears the default outline (`&:focus { outline: none }`) so mouse users see no border, but restores a visible ring on `:focus-visible` (`2px solid var(--sd-primary)`, `outline-offset: 2px`). Keyboard users always see where focus is. Do not add a blanket `outline: none` in consumer styles without a `:focus-visible` replacement.

## Examples

### 1. Primary submit button in a form
```html
<sd-button
  htmlType="submit"
  type="fill" color="primary" size="sm"
  title="Lưu"
  prefixIcon="save"
  [disabled]="!form.valid || saving()"
  (click)="onSave()">
</sd-button>
```

### 2. Icon-only quick action in a list row
```html
<sd-button
  type="text" color="primary" size="sm"
  prefixIcon="edit"
  tooltip="Chỉnh sửa"
  (click)="onEdit(row)">
</sd-button>
```

### 3. Block-level cancel button at the bottom of a side-drawer
```html
<sd-button
  type="text" color="secondary"
  title="Hủy" [block]="true"
  (click)="onCancel()">
</sd-button>
```

### 4. Loading state during async submit
```html
<sd-button
  type="fill" color="primary"
  title="Gửi duyệt" prefixIcon="send"
  [loading]="submitting()"
  (click)="onSubmitForApproval()">
</sd-button>
```

## Outline theme roles

`type="outline"` keeps a real 1px border and the existing Material shape. The
default border mixes `--sd-border-strong` (86%) with `--sd-surface` (14%), so
consumer theme changes still propagate without changing the global border role.
Only outline uses these scoped, inherited CSS overrides:

| Token | Default / purpose |
|---|---|
| `--sd-button-outline-border` | Derived neutral border; use this for an exact consumer border color |
| `--sd-button-outline-primary`, `--sd-button-outline-error` | Existing semantic foreground |
| `--sd-button-outline-info` | Existing info in light; 60% info + 40% white in dark |
| `--sd-button-outline-success`, `--sd-button-outline-warning` | 92% semantic + 8% black in light; 60% semantic + 40% white in dark |
| `--sd-button-outline-focus` | Existing primary focus ring, 2px with 2px offset |
| `--sd-button-outline-hover-opacity` | 0.02 for Material hover/focus state layer |
| `--sd-button-outline-pressed-opacity` | 0.04 for Material ripple |

Semantic roles use the consumer's `color-scheme` through `light-dark()`; a dark
Material/token theme must also set `color-scheme: dark` on its theme container.
Consumers with already adjusted semantic foregrounds can supply the exact
outline foreground tokens above. Check contrast on the actual consumer surface,
including hover/ripple; arbitrary custom palettes are not automatically certified.

Outline loading keeps full opacity so warning text and border retain contrast;
activation blocking, spinner replacement and suffix behavior remain unchanged.
Other variants retain their loading opacity. Disabled outline keeps the existing
neutral disabled tokens and a transparent background. Forced colors uses system
ButtonText/GrayText borders and Highlight focus. No input/output or radius change.

Loading content can still change intrinsic width when a spinner replaces an icon
or a suffix disappears; this existing layout behavior is separate from the stable
1px border. Consumers that require fixed async action width should use the existing
`width` input. Reduced-motion spinner behavior remains supported.

## E2E test attributes

Rendered on the inner `<button mat-*-button class="c-button">` element, or the `<a>` in its place with `link` (same anchor as `data-autoid`, one per the 4 button-type branches):

| Attribute | Value | Source |
|---|---|---|
| `data-autoid` | `components-button-<autoId>` | input `autoId` |
| `data-disabled` | `"true"` / `"false"` | input `disabled` |
| `data-loading` | `"true"` / `"false"` | input `loading` |

Selector example:

```ts
const btn = page.locator('[data-autoid="components-button-save"]');
await expect(btn).toHaveAttribute('data-loading', 'false');
```

## Anti-patterns
- ❌ `<sd-button (click)="navigate()">` for navigation — use `link` so "open in new tab" works
- ❌ `[routerLink]` on the `<sd-button>` host — use `link`, `queryParams` and `fragment`
- ❌ Wrapping `<sd-button>` in an `<a>` — a button inside a link is invalid HTML and has two Tab stops; use `link`
- ❌ Manually toggling visibility based on permission inside the parent component — use `*sdPermission` directive instead
- ❌ Using `disabled` to hide a button — use `*sdPermission` for permission gating, `*ngIf` for conditional rendering, `disabled` ONLY for transient states (form invalid, loading)
- ❌ Stacking multiple `<sd-button type="fill">` next to each other — only ONE primary action per region; the rest should be `text`, `light`, or `outline`
- ❌ `htmlType="submit"` outside of a `<form>` — clicks won't behave specially, but it confuses readers

## Related
- `<sd-anchor>` — table of contents that jumps between the sections of one page (not for routes)
- `<sd-card>` — takes `link`, `queryParams` and `target` in the same way
- `<sd-quick-action>` — icon-only button with popover menu
- `<sd-badge>` — status indicator (not clickable)
- `<sd-tab>` — tab-bar selector
- `*sdPermission` directive — for permission gating


## Action Popover

Import `SdButton`, `SdButtonItem`, `SdButtonItemDivider` từ `@sdcorejs/angular/components/button` vào standalone imports.

Có ít nhất một `sd-button-item` thì button có menu, mở bằng CDK Overlay, không cần menu/trigger/template ref riêng. Chỉ divider không tạo menu. `title` ưu tiên; khi không có title, projected content là label trigger. Label chỉ chứa nội dung trình bày, không chứa button/link/input tương tác.

```html
<sd-button color="primary" prefixIcon="edit">
  Chỉnh sửa
  <sd-button-item prefixIcon="check" color="success" (click)="approve()">Duyệt</sd-button-item>
  <sd-button-item prefixIcon="close" color="error" (click)="reject()">Từ chối</sd-button-item>
  <sd-button-item-divider />
  <sd-button-item prefixIcon="open_in_new" suffixIcon="chevron_right" (click)="openDetails()">Chi tiết</sd-button-item>
  @if (canDelete()) {
    <sd-button-item prefixIcon="delete" color="error" [disabled]="busy()" (click)="remove()">Xóa</sd-button-item>
  }
</sd-button>
```

| Item API | Type / mặc định | Ý nghĩa |
|---|---|---|
| color | SdButtonColor, không truyền = neutral | Cùng type/vocabulary với SdButton; destructive dùng error |
| prefixIcon / suffixIcon | string nullable | SdIcon renderer hiện có, icon trái/phải |
| fontSet | SdIconSet, default provider | Hỗ trợ provider/registry hiện có, gồm Material và Lucide |
| disabled | boolean, false | Không chạy và bỏ qua khi điều hướng bàn phím |
| checked | boolean nullable, undefined | `true`/`false`: mục bật/tắt (`menuitemcheckbox`, `aria-checked`, ô chọn ở đầu mục), kích hoạt không đóng menu. `null`/`undefined`: mục lệnh thường |
| tooltip | string nullable | Tooltip Material hiện có |
| link / queryParams / fragment / target | như input cùng tên của `sd-button` | Mục là thẻ `<a>` nên mở được thẻ mới; Enter và Space đều đi tới. Không có tác dụng trên mục có `checked` |
| autoId | string nullable | Giá trị data-autoid trên native menuitem, giữ nguyên chuỗi |
| click | Event output | Phát một lần sau khi popover đóng; mục có `checked` phát khi menu vẫn mở |
| projected content | nội dung trình bày | Label menuitem |

### Mục bật/tắt (`checked`)

Menu chọn nhiều giá trị (ẩn/hiện cột, bật/tắt field) dùng `checked`. Mục thành `menuitemcheckbox` có `aria-checked`, ô chọn đứng trước `prefixIcon`: màu muted khi tắt, primary khi bật (`color` của mục thắng nếu có). Chuột, Enter và Space đều phát `click` mà không đóng menu; focus ở lại mục. Consumer tự đổi giá trị trong `click`, như mọi input khác. Escape, Tab hay bấm ra ngoài đóng menu. Không lồng `sd-checkbox` hay input khác trong label.

```html
<sd-button type="text" prefixIcon="settings" tooltip="Tuỳ chỉnh">
  @for (field of fields(); track field.key) {
    <sd-button-item [checked]="visible()[field.key]" [disabled]="field.required" (click)="toggle(field)">{{ field.title }}</sd-button-item>
  }
</sd-button>
```

Divider có `title` tùy chọn để đặt heading cho nhóm; không focus/click. Item và divider là definitions, các native menuitem chỉ xuất hiện trong overlay. Các khối @if/@for cập nhật tự động; khi không còn item thì đóng popover và trở về button thường. Không thêm API visible/permission/loading; dùng điều kiện Angular và disabled.

### Nút vừa chạy lệnh vừa có menu

Có gắn `(click)` hay không, cùng với `openOnHover`, quyết định menu mở bằng cách nào. Nút có `link` tính như có gắn `(click)`: bấm thì đi tới đích.

| | Không gắn `(click)` | Có gắn `(click)` |
|---|---|---|
| `openOnHover` tắt (mặc định) | Bấm cả nút là mở menu. Không có mũi tên riêng | Bấm nút thì chạy `(click)`. Nút mũi tên `keyboard_arrow_down` ghép bên phải mở menu |
| `openOnHover` bật | Rê chuột vào là mở ngay; bấm cũng mở. Không có mũi tên riêng | Rê chuột 0,2 giây thì mở menu, bấm thì chạy `(click)`. Không có mũi tên |
| `openOnHover` bật, thiết bị không rê chuột được (`hover: none`) | Bấm cả nút là mở menu | Có mũi tên, như khi `openOnHover` tắt |

```html
<!-- Bấm: lưu. Mũi tên: các cách lưu khác. -->
<sd-button title="Lưu" type="fill" color="primary" autoId="save" (click)="save()">
  <sd-button-item (click)="saveAndClose()">Lưu và đóng</sd-button-item>
  <sd-button-item (click)="saveAsDraft()">Lưu nháp</sd-button-item>
</sd-button>

<!-- Bấm: tìm. Rê chuột: các tác vụ khác, không có mũi tên. -->
<sd-button prefixIcon="search" tooltip="Tìm kiếm" openOnHover (click)="search()">
  <sd-button-item prefixIcon="cleaning_services" color="error" (click)="clear()">Bỏ lọc</sd-button-item>
</sd-button>
```

- "Có gắn `(click)`" tính mọi cách nghe output: `(click)` trong template, `subscribe()`, `outputToObservable()`. Nghe hay thôi nghe lúc đang chạy thì nút đổi theo.
- Nút có `(click)` giữ nguyên `htmlType`, nên `htmlType="submit"` vẫn gửi form. Nút chỉ để mở menu luôn là `type="button"`. Mũi tên luôn là `type="button"`, không phát `click` và không nổi bọt ra ngoài.
- `disabled` và `loading` khoá cả nút lẫn mũi tên, và đóng menu đang mở.
- `autoId="save"` đặt `components-button-save` cho nút và `components-button-save-menu` cho mũi tên.
- Nút chỉ để mở menu, có label mà không có `suffixIcon`, hiện chevron `expand_more` sau label; nút chỉ có icon giữ hình vuông và không có chevron.

**Rê chuột.** Rê không chuyển tiêu điểm. Rời cả nút lẫn menu thì menu đóng sau 150 ms; đi từ nút sang menu thì không đóng. Menu đang mở do rê mà bấm vào nút không có `(click)` thì menu ở lại, bấm lần nữa mới đóng. Bấm nút có `(click)` thì menu đóng và không mở lại bằng rê cho tới khi con trỏ rời nút. Tiêu điểm đã vào menu thì menu thôi tự đóng. Chạm luôn dùng bấm.

**Bàn phím và trình đọc màn hình.**

- Enter và Space chạy `(click)` nếu có, không thì mở menu. ↓ mở menu ở mục đầu, ↑ ở mục cuối, cả trên nút lẫn trên mũi tên.
- Trong menu: ↑ ↓ Home End để đi, Enter hoặc Space để chọn, Esc đóng và trả tiêu điểm về phần đã mở menu, Tab đóng và đi tiếp.
- Phần mở menu mang `aria-haspopup`, `aria-expanded`, `aria-controls`. Không có mũi tên thì nút có thêm mô tả ẩn cho biết ↓ mở menu (`core.component.button.menu-hint`). Mũi tên có tên "Mở menu của {label}" (`core.component.button.menu-of`), hoặc "Mở menu" khi nút không có tên.
- Nút chỉ có icon nên có `tooltip` để làm tên. Tooltip không hiện khi menu đang mở.

Bấm ra ngoài thì đóng menu và giữ tiêu điểm ở chỗ vừa bấm; menu không giữ tiêu điểm bên trong. Menu đặt lại vị trí khi cuộn hoặc đổi kích thước, lật lên khi thiếu chỗ, và bị huỷ cùng nút. `click` của mục chạy sau khi menu đóng, nên mở dialog từ đó không tranh tiêu điểm.

`type` vẫn là fill/light/outline/text, không phải HTML type. Đổi qua lại giữa `light` và `fill` giữ nguyên thẻ `<button>`, nên nút đang có tiêu điểm không mất tiêu điểm.

> Trước đây `(click)` của nút có `sd-button-item` không bao giờ chạy. Nếu nút của bạn có menu mà `(click)` là code thừa thì xoá nó đi: để lại thì nút chạy lệnh đó và có thêm mũi tên.
