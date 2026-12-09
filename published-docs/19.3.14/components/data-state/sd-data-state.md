# `<sd-data-state>`

**Type**: standalone component
**Selector**: `sd-data-state`
**Import path**: `@sdcorejs/angular/components/data-state`
**Class**: `SdDataState`
**Change detection**: `OnPush`

## Purpose

Provide a consistent presentation for `loading`, `empty`, `error`, `forbidden`, `offline` (no network connection) and `not-found` (the requested content does not exist) states while allowing successful content to pass through without a presentation wrapper.

## Types

```ts
/** Read states shared with sd-table, sd-select, sd-autocomplete and the sdDataStateTemplate context. */
type SdDataStateKind = 'loading' | 'empty' | 'error' | 'forbidden' | 'success';

/** Every state sd-data-state can present. */
type SdDataStatePresentationKind = SdDataStateKind | 'offline' | 'not-found';
```

`offline` and `not-found` exist only on this presentation component. Read-state controls (`sd-table`, `sd-select`, `sd-autocomplete`) and `SdReadState` never emit them, so `SdDataStateKind` and `SdDataStateTemplateContext` keep their five members: an exhaustive `switch` or a `Record<SdDataStateKind, …>` in application code keeps compiling. Any `SdDataStateKind` value is also a valid `SdDataStatePresentationKind`.

### Reading the component instance

Existing template bindings still accept every `SdDataStateKind` value. If application code reads `SdDataState.state()` directly (for example, from a view query), the result is now `SdDataStatePresentationKind`. Widen explicit return types and handle `offline` and `not-found` before passing the value to code that accepts only `SdDataStateKind`.

## Inputs

| Name          | Type                          | Default        | Notes                                                                                                                                                                                                                                |
| ------------- | ----------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `state`       | `SdDataStatePresentationKind` | `success`      | Current state: `loading \| empty \| error \| forbidden \| offline \| not-found \| success`.                                                                                                                                          |
| `title`       | `string \| null`              | locale default | Empty string intentionally hides the default title.                                                                                                                                                                                  |
| `message`     | `string \| null`              | locale default | Empty string intentionally hides the default message.                                                                                                                                                                                |
| `icon`        | `string \| null`              | state default  | Pass an empty string to hide the icon; null/undefined use the state default.                                                                                                                                                         |
| `fontSet`     | `SdIconSet`                   | inherited      | Icon font set.                                                                                                                                                                                                                       |
| `iconShape`   | `SdIconShape \| null`         | inherited      | Icon tile shape: `'square'` (8px radius), `'circle'` or `'none'` (no background). Leave unset to inherit `provideSdIcon({ defaultShape })` (default `square`). See [icon tile shape](../../modules/icon/sd-icon.md#icon-tile-shape). |
| `retryable`   | `boolean`                     | `false`        | Shows the retry button. With `state="offline"` it also enables the [offline auto-retry](#offline-auto-retry).                                                                                                                        |
| `retryLabel`  | `string \| null`              | locale default | Retry button label.                                                                                                                                                                                                                  |
| `actionLabel` | `string \| null`              | `undefined`    | Shows a secondary action when non-empty.                                                                                                                                                                                             |
| `compact`     | `boolean`                     | `false`        | Reduces minimum height and spacing.                                                                                                                                                                                                  |
| `fullPage`    | `boolean`                     | `false`        | Uses viewport-height presentation.                                                                                                                                                                                                   |

## Outputs

| Name       | Type   | Notes                                                                                                |
| ---------- | ------ | ---------------------------------------------------------------------------------------------------- |
| `sdRetry`  | `void` | Emitted by the native retry button, the custom template callback, or once by the offline auto-retry. |
| `sdAction` | `void` | Emitted by the native action button or custom template callback.                                     |

## Default and success usage

```html
<sd-data-state state="loading" compact></sd-data-state>
<sd-data-state state="error" retryable actionLabel="Open logs" (sdRetry)="reload()" (sdAction)="openLogs()"></sd-data-state>

<sd-data-state state="success">
  <app-orders-table></app-orders-table>
</sd-data-state>
```

The success branch projects content directly; it does not add `.sd-data-state` around the application content.

## Offline and not found

```html
<!-- The list could not load because the browser has no network connection. -->
<sd-data-state state="offline" compact retryable (sdRetry)="reload()"></sd-data-state>

<!-- A detail screen opened a deleted record or a wrong URL. -->
<sd-data-state state="not-found" fullPage actionLabel="Back to list" (sdAction)="backToList()"></sd-data-state>
```

The component does **not** detect a lost connection and never changes `state` by itself. The application decides when to show `offline`, for example after an HTTP error with status `0` or while `navigator.onLine` is `false`. The global snackbar of [`SdNoInternetInterceptor`](../../interceptors/no-internet/no-internet.interceptor.md) is unchanged; `offline` gives the data area its own state. Use `not-found` for content that does not exist (deleted record, wrong id in the URL) instead of `empty` or `error` with hand-written text; it is not a router 404 page.

Both states accept every presentation input of the other states: `compact`, `fullPage`, `iconShape`, `title` / `message` (an empty string hides them), `icon`, `fontSet`, `retryable`, `retryLabel` and `actionLabel`.

### Offline auto-retry

With `state="offline"` and `retryable`, the component listens to the `online` event of `window` and emits `sdRetry` **once** when the browser reports that the network is back. Further `online` events are ignored until `state` leaves `offline` and comes back (or `retryable` is turned off and on again).

- At most one listener per instance, only while `offline` + `retryable`; no timer, no polling, and `navigator.onLine` is not read when the state is entered.
- The listener is removed when `state` or `retryable` changes and when the component is destroyed. Nothing is registered during server-side rendering.
- The Retry button stays visible and keeps working; pressing it does not consume the automatic retry.
- To show offline without an automatic retry, leave `retryable` off and offer the action through `actionLabel` / `sdAction`.

## Custom template

Import `SdDataStateTemplateDirective` and use the `state`, `retry`, and `action` context members:

```html
<sd-data-state state="empty" (sdAction)="createOrder()">
  <ng-template sdDataStateTemplate let-state let-action="action">
    <p>No matching orders ({{ state }}).</p>
    <button type="button" (click)="action()">Create order</button>
  </ng-template>
</sd-data-state>
```

The template context carries `SdDataStateKind`, so the custom template is used only for `loading`, `empty`, `error`, `forbidden` and `success`. `offline` and `not-found` always render the default presentation, even when an `ng-template[sdDataStateTemplate]` is present; customize them through `title`, `message`, `icon`, `iconShape`, `retryLabel` and `actionLabel`.

## Accessibility

Error, forbidden, offline and not-found defaults use `role="alert"` with assertive live announcements: the requested content cannot be shown. Loading and empty defaults use `role="status"`; loading also exposes `aria-busy="true"`. Actions are native buttons with visible labels. Loading animation is removed when the user prefers reduced motion; the new states add no animation.

This UI component is separate from `@sdcorejs/angular/utilities/data-state`, which contains data-state utilities rather than presentation.

## Presentation and motion

Icons use a soft background tile (shape from `iconShape`, square with an 8px radius by default): 56px background / 32px icon in regular layout, 32px background / 22px icon in compact layout. Compact presentation places the icon beside left-aligned title, message and actions; regular remains centered. Loading uses primary colors; empty and not-found use a neutral icon (`--sd-text-secondary`) on a muted background (`--sd-surface-muted`); error/forbidden use error colors; offline uses `--sd-warning-dark` on `color-mix(in srgb, var(--sd-warning-light) 40%, transparent)`. Colors resolve through the current theme.

| State       | Default `icon` (→ Lucide alias)  |
| ----------- | -------------------------------- |
| `loading`   | `autorenew`                      |
| `empty`     | `inbox`                          |
| `error`     | `error_outline` → `circle-alert` |
| `forbidden` | `lock` → `lock-keyhole`          |
| `offline`   | `wifi_off` → `wifi-off`          |
| `not-found` | `search_off` → `search-x`        |

Loading uses `autorenew` with a 1s linear rotation; the tile stays still. Reduced motion disables rotation. Rendering continues through `SdIcon`, preserving configured Material/Lucide icon sets. Retry uses `SdButton` with `size="sm"`, `type="light"`, `color="primary"`; the secondary action uses `type="fill"`. Both use `htmlType="button"` and emit one void event.

Select, autocomplete and server tables expose read state/retry via their own public APIs. See [read-state](../../utilities/read-state/sd-read-state.md); this component remains presentation-only.
