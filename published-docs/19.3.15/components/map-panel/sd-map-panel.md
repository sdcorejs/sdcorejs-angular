# `<sd-map-panel>`

**Type**: standalone component
**Selector**: `sd-map-panel`
**Import path**: `@sdcorejs/angular/components/map-panel`
**Class**: `SdMapPanel<T>`
**Change detection**: `OnPush`

## Purpose

A list kept in sync with a map slot, for operation screens (vehicles on the road, pick-up and drop-off points) and admin screens with a list of places. Core UI draws the list, the layer legend with counts, the stale-position mark, the detail card and the states (loading, map off, error, empty). The application plugs its map engine in through an `SdMapPanelAdapter`.

Core UI ships **no map engine**, makes **no network request** and has **no API key** input, token or setting. The list is the accessible equivalent of the map: every marker has an option, with its status and update time in words.

## Import

```ts
import {
  SdMapPanel,
  SdMapPanelDetailTemplateDirective,
  SdMapPanelItemTemplateDirective,
  SD_MAP_PANEL_ADAPTER,
  type SdMapPanelItem,
} from '@sdcorejs/angular/components/map-panel';
```

```html
<sd-map-panel
  ariaLabel="Vehicles"
  [items]="vehicles"
  [layers]="layers"
  [staleAfter]="10 * 60_000"
  [(selectedId)]="selectedId"
  [(visibleLayers)]="shownLayers"
  (sdSelect)="onSelect($event)"
  (sdMapError)="logMapError($event)">
  <app-vehicle-filter sdMapPanelToolbar />
  <ng-template [sdMapPanelDetailTemplate]="vehicles" let-item let-close="close">
    <p>{{ item.data.driver }}</p>
    <sd-button type="fill" color="primary" title="Open trip" (click)="openTrip(item.data); close()" />
  </ng-template>
</sd-map-panel>
```

Give the host a height (a sized box, a flex or grid cell). The panel takes 100% of it and never sets `100vh`; its minimum height is 320px. In `sd-page-list`, put `sdPageListMain` on the panel instead: it takes the height left under the header, without CSS. The panel is its own stacking context: the z-indexes of the map engine stay inside the map slot, and its cards never cover the header or the drawers of the page.

## Inputs

| Name            | Type                                     | Default                                    | Notes                                                                                                                                |
| --------------- | ---------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `items`         | `readonly SdMapPanelItem<T>[]`           | required                                   | Duplicate ids: the first item is kept (dev-mode warning).                                                                            |
| `selectedId`    | `model<string \| null>`                  | `null`                                     | Two-way. Back to `null` when the item is no longer in `items`, like `sd-kanban`.                                                   |
| `adapter`       | `SdMapPanelAdapter \| null \| undefined` | `SD_MAP_PANEL_ADAPTER` (optional)          | The input wins over the token; `null` / `undefined` fall back to the token.                                                         |
| `mapState`      | `'auto' \| 'disabled'`                   | `'auto'`                                   | `'disabled'` never mounts: banner + full-width list. `'auto'` without any adapter behaves the same, with a dev-mode warning.        |
| `layers`        | `readonly SdMapPanelLayer[]`             | `[]`                                       | Shows the "Layers" card with one checkbox and a marker count per layer.                                                             |
| `visibleLayers` | `model<readonly string[] \| null>`       | `null` (every layer)                       | Two-way. Filters the list **and** the map. An item without `layer`, or with a layer that is not in `layers`, is always shown.        |
| `staleAfter`    | `number \| null \| undefined`            | —                                          | Milliseconds. `now - updatedAt > staleAfter` is stale (equal is not). Unset: nothing is stale and the 30s check does not run.       |
| `listWidth`     | `number`                                 | `340`                                      | List column width in px (wide layout).                                                                                               |
| `density`       | `'default' \| 'compact'`                 | `'default'`                                | Minimum option height 56px / 44px.                                                                                                   |
| `ariaLabel`     | `string \| null \| undefined`            | "List" (localized)                         | Name of the listbox.                                                                                                                 |
| `autoId`        | `string \| null \| undefined`            | —                                          | `data-autoid="components-map-panel-<autoId>"` on the panel, only when set.                                                         |

`SdMapPanelItem<T>`: `id`, `title`, `subtitle?`, `position: { lat, lng } | null`, `layer?`, `color?` (`Color` of `@sdcorejs/utils/models`), `label?` (abbreviation or number on the chip and the marker; without it the chip shows the initials of `title`), `updatedAt?` (`Date` or ISO string), `data: T` (never read, same reference). A position with `lat` outside [-90, 90], `lng` outside [-180, 180] or a non-finite number is treated as no position (dev-mode warning).

## Outputs

| Name         | Payload                    | When                                                                                         |
| ------------ | -------------------------- | -------------------------------------------------------------------------------------------- |
| `sdSelect`   | `SdMapPanelSelectEvent<T>` | `{ item, source: 'list' }` on click, `Enter`, `Space`; `{ item, source: 'map' }` from `context.select`. |
| `sdMapError` | `unknown`                  | The original error: `mount` rejected or threw, `context.reportError`, or a handle method threw. |

`selectedIdChange` and `visibleLayersChange` come with the two models.

## Methods

| Method       | Effect                                                                                 |
| ------------ | -------------------------------------------------------------------------------------- |
| `fitBounds()` | Calls `handle.fitBounds(ids)` with the ids of the markers on the map. Same as the round "Fit to view" button. |
| `retryMap()`  | Destroys the current handle, if any, and mounts the adapter again. Same as "Try again". |

## Templates and slot

| Template / slot                          | Context                                              | Notes                                                                                                                       |
| ---------------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `ng-template[sdMapPanelItemTemplate]`    | `{ $implicit: item, item, selected, stale, hasPosition }` | Replaces title and subtitle of an option. Core keeps the chip and the "No position" / "Old position" badges. **No focusable control** (dev-mode warning): actions go in the detail card. |
| `ng-template[sdMapPanelDetailTemplate]`  | `{ $implicit: item, item, close }`                   | Body of the detail card under its 56px header (title + round close button). Put actions at the end, right-aligned.          |
| `ng-template[sdMapPanelEmptyTemplate]`   | none                                                 | Replaces the default `sd-data-state state="empty" compact` of the list column.                                              |
| `[sdMapPanelToolbar]`                    | —                                                    | Projected at the top of the list column (the application's filters).                                                        |

Bind the items (`[sdMapPanelItemTemplate]="items"`) for a typed `item.data`, or use the bare attribute. Every directive has an `ngTemplateContextGuard`.

## Adapter contract

```ts
interface SdMapPanelAdapter {
  mount<T>(host: HTMLElement, context: SdMapPanelContext): Promise<SdMapPanelHandle<T>>;
}
interface SdMapPanelContext {
  select(id: string): void;         // the user picked a marker
  reportError(error: unknown): void; // the engine failed after mount
}
interface SdMapPanelHandle<T> {
  setItems(markers: readonly SdMapPanelMarker<T>[]): void; // items with a position, in a shown layer, with `stale`
  highlight(id: string | null): void;                     // hover / focus in the list
  focus(id: string): void;                                 // pan to the marker chosen in the list
  fitBounds(ids?: readonly string[]): void;
  resize?(): void;                                         // the slot changed size or is shown again
  destroy(): void;
}
```

Provide it once (`{ provide: SD_MAP_PANEL_ADAPTER, useValue: myAdapter }`) or bind `[adapter]` per panel. A skeleton around an engine the **application** installs (the names of `MapEngine` are placeholders):

```ts
import type { SdMapPanelAdapter, SdMapPanelHandle, SdMapPanelMarker } from '@sdcorejs/angular/components/map-panel';

export const appMapAdapter: SdMapPanelAdapter = {
  async mount<T>(host, context): Promise<SdMapPanelHandle<T>> {
    const { MapEngine } = await import('./map-engine'); // lazy: the engine is in the app bundle only when used
    const map = new MapEngine(host, { animate: !matchMedia('(prefers-reduced-motion: reduce)').matches });
    map.onMarkerClick(id => context.select(id));
    map.onFatalError(error => context.reportError(error));
    const staleColor = getComputedStyle(host).getPropertyValue('--sd-map-panel-marker-stale').trim();
    return {
      setItems: (markers: readonly SdMapPanelMarker<T>[]) =>
        map.setMarkers(markers.map(m => ({ id: m.id, at: m.position, text: m.label ?? m.title, color: m.stale ? staleColor : m.color }))),
      highlight: id => map.highlight(id),
      focus: id => map.panTo(id),
      fitBounds: ids => map.fit(ids),
      resize: () => map.invalidateSize(),
      destroy: () => map.remove(),
    };
  },
};
```

Rules for adapters:

- Every marker shows its `label` (abbreviation or number) as well as its colour: colour alone is not enough.
- Draw stale markers with `--sd-map-panel-marker-stale`, read from the host with `getComputedStyle`.
- Clusters, tiles and marker styles belong to the adapter; Core computes no cluster, route or geocode.
- Turn panning animations off under `prefers-reduced-motion: reduce`.
- Do not move the focus: `context.select` keeps the focus where it is.

## Lifecycle

1. `mount` runs after the first render in the browser (`afterNextRender`), outside the Angular zone, only with `mapState="auto"`, an adapter, and the map slot shown (narrow layout: the first switch to "Map"). Each adapter is mounted once.
2. Right after mount: `setItems(markers)`. Again only when `items`, `visibleLayers` or a stale flag change; never on hover or focus.
3. `context.select(id)` runs back in the zone: `selectedId`, `sdSelect` `source: 'map'`, the detail card opens, the live region reads "Selected {title}", the focus does not move, and the map is not panned.
4. `mount` rejects or `context.reportError(e)`: error state, `sdMapError` with `e`, `destroy()` of the handle if there is one. "Try again" calls `retryMap()`.
5. A new `adapter`: `destroy()` of the old handle, then mount of the new one. `mapState` to `'disabled'`: `destroy()`. Panel destroyed: `destroy()` exactly once. A `mount` still pending when the panel is destroyed (or the adapter replaced): its handle is destroyed as soon as it arrives.
6. The slot changes size, or is shown again: `resize?.()`, at most once per animation frame.
7. Every handle call runs outside the zone. A handle method that throws is a map error (step 4).

## States

| State | Display |
| --- | --- |
| Default | List + mounted map |
| Hover an option | Light background; `highlight(id)` (at most once per frame); leaving: `highlight(null)` |
| Focus an option | Focus ring `--sd-focus-ring-color`; `highlight(id)`; no pan |
| Selected | `aria-selected="true"`, background `--sd-primary-light`; `focus(id)` (pan) for a list selection; the detail card opens |
| Map off (`mapState="disabled"` or no adapter) | `sd-inform` info "The map is not enabled for this environment. The list still works fully."; the list takes the panel; the "Layers" card moves above the list |
| Map loading | Overlay `sd-data-state state="loading" compact` "Loading map…" over the slot; the list works at once |
| Map error | Overlay `sd-data-state state="error" compact retryable` "Could not load the map. The list is still available." + "Try again" |
| Empty | `sdMapPanelEmptyTemplate` or `sd-data-state state="empty" compact` in the list column; the map gets `setItems([])` |
| Narrow (host < 900px, measured with `ResizeObserver`, not the viewport) | `sd-segmented` "List \| Map" (48px), one area at a time; the detail card is a bottom sheet inside the host (full width, at most 60% high) |

Items without a position stay in the list with a "No position" badge; the head of the list reads "{count} without a position" (shown items only). The map region is named "Map, {count} items with a position". The layer counts are the markers (items with a position) of each layer.

Stale: "Old position · updated {ago}", `{ago}` from `Intl.RelativeTimeFormat` in the current language of `I18nService` ("18 minutes ago"). The flags are checked every 30 seconds by a timer outside the zone; the list and the adapter only hear of a change of flag. While an item is stale its "{ago}" text is also refreshed when it would read differently (at most once a minute), without `setItems`.

## Keyboard

| Key | Behaviour |
| --- | --- |
| `↑` `↓` `Home` `End` | Move in the list (roving tabindex, one tab stop, no wrap); the marker is highlighted |
| `Enter` / `Space` | Select, pan to the marker, open the detail card; the focus stays in the list |
| `Esc` | First closes the detail card (the item stays selected), then clears the selection (`selectedId = null`). From within the card, closing returns focus to the visible list option or the active view switch on a narrow screen. |
| `Tab` | Toolbar → list → "Layers" card → "Fit to view" → detail card. Markers do not need to take the focus |

## Accessibility

- `role="listbox"` named by `ariaLabel`; options are `role="option"` with `aria-selected`. Status and update time are written in the option, so the list is a full equivalent of the map.
- The map slot is a `role="region"` named "Map, {count} items with a position".
- A selection made on the map is read by a polite live region: "Selected {title}".
- The detail card is a non-modal region named by its title; it does not trap the focus and does not block the page.
- Touch: the close button of the card is 44px under `pointer: coarse`; the "List | Map" switch is 48px.
- Core draws no animation. Adapters should turn panning animations off under `prefers-reduced-motion`.

## Security

- Core UI has **no** input, injection token or configuration for an API key, and never reads or writes one.
- Core makes no network request and never logs the adapter's data.
- The adapter (application code) loads its engine. A provider key, if the engine needs one, belongs to the application or its backend, under the provider's policy (domain / referrer restriction, quotas, server-side proxy). Do not put a secret key in front-end code.

## Theming

| Token | Use |
| --- | --- |
| `--sd-map-panel-overlay-bg` | Status overlay over the map slot (`--sd-surface` at 88%) |
| `--sd-map-panel-marker-stale` | Stale marker colour; a plain `var()` so adapters can read it with `getComputedStyle(host)` |

The panel also uses `--sd-surface`, `--sd-surface-muted`, `--sd-border`, `--sd-primary-light` (selected option), `--sd-focus-ring-color`, `--sd-shadow-md`, `--sd-z-floating` and the palette tokens (`--sd-<color>` / `--sd-<color>-contrast`) for the chips.

## Limits

- No real engine adapter ships with Core (Google Maps, MapLibre, Leaflet…): applications write their own.
- No geocoding, routing, route drawing or clustering by Core; no position picking by dragging a marker.
- The list is not virtualized. 500 items render in a few hundred milliseconds on a desktop; for larger sets filter on the server (by area, layer or status).
- The 900px breakpoint, the 56 / 44px options and the 340px list are design values, not measured on every product screen.
