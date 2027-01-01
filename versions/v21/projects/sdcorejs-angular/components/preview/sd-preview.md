# `<sd-preview-image>`

**Type**: Component
**Selector**: `sd-preview-image`
**Import path**: `@sdcorejs/angular/components/preview` (or barrel: `@sdcorejs/angular/components`)
**Class**: `SdPreviewImage`
**Standalone**: yes (default)
**Change detection**: `OnPush` (signal-driven)

---

## One-line purpose

Dark-themed, fullscreen-capable image gallery viewer — a self-contained surface that **sizes to its container** (`width: 100%; height: 100%;`, like `<sd-table>`). The consumer decides whether to embed it inline, wrap it in `<sd-modal>`, `<sd-side-drawer>`, or hand it a full page. The component itself has zero knowledge of the chrome around it.

## When to use

- "Xem ảnh" preview launched from a list / table / attachment row (consumer wraps in `<sd-modal>`)
- Inline image gallery in a CRUD detail panel (just drop into a sized container)
- Inside an `<sd-side-drawer>` for compare-view workflows
- Full-page lightbox route (`/preview/:id`) — pass the whole `<router-outlet>` area
- Previewing image `File` objects the user just selected (before upload)
- Single-image lightbox (use `thumbnailPosition="none"`)
- Carousel with dots indicator for ≤ 8 images (use `thumbnailPosition="dots"`)

## When NOT to use

- For PDFs, Word, Excel, or other non-image documents → not supported (non-image `File`s are silently dropped)
- When you need annotation / cropping → this is a passive viewer
- When you need to show > 200 images at once → component loads each in parallel; consider lazy pagination upstream
- For inline embeds where you only need ONE image with no chrome → just use a plain `<img>`

## Sizing — the most important rule

The component renders `display: block; width: 100%; height: 100%; min-height: 320px;`. **Its parent must give it a height** (explicit `height`, flexbox `flex: 1`, grid row, or `<sd-modal>` body which already provides one). If the parent has no height and no flex constraint, the component falls back to its `min-height: 320px` floor — usable but cramped.

In fullscreen mode (`toggleFullscreen()` or `f` key) the component requests the browser Fullscreen API on **its own host element** and grows to `100vw × 100vh` with square corners.

## Inputs

| Name                | Type                                                         | Default     | Notes                                                                                                                                                                                                                                                                                   |
| ------------------- | ------------------------------------------------------------ | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `autoId`            | `string \| null \| undefined`                                | `undefined` | E2E test hook. Computed prefix `components-preview-image-{autoId}`. Derived child autoIds: `-prev`, `-next`, `-zoom-in`, `-zoom-out`, `-fit`, `-rotate`, `-download`, `-fullscreen`, `-retry`, `-thumb-{i}`, `-dot-{i}`.                                                                |
| `items`             | `PreviewItem[]`                                              | `[]`        | **Signal input — declarative.** Each change normalizes the list (fetches strings → blob, filters non-image `File`s, builds internal `NormalizedImage[]`). Re-entrant: old blob URLs are revoked before re-loading.                                                                      |
| `startIndex`        | `number`                                                     | `0`         | Which slot to focus first on a fresh `items` push. Clamped to `[0, items.length-1]`.                                                                                                                                                                                                    |
| `title`             | `string \| undefined`                                        | `undefined` | Optional override shown only in the simplified header on empty state. The normal header always shows the active image's filename.                                                                                                                                                       |
| `thumbnailPosition` | `'bottom' \| 'right' \| 'left' \| 'top' \| 'dots' \| 'none'` | `'bottom'`  | Where the navigator sits. `dots` swaps the strip for compact dot indicators (≤ 8 images). `none` removes the navigator entirely.                                                                                                                                                        |
| `showToolbar`       | `boolean`                                                    | `true`      | Bottom floating toolbar (zoom %, rotate, fit, download, fullscreen).                                                                                                                                                                                                                    |
| `downloadable`      | `boolean`                                                    | `true`      | Show the download button + bind `d` key.                                                                                                                                                                                                                                                |
| `zoomable`          | `boolean`                                                    | `true`      | Enable wheel-zoom, pinch-zoom, `+` / `-` / `0` keys, and the zoom buttons.                                                                                                                                                                                                              |
| `loop`              | `boolean`                                                    | `true`      | Whether ←/→ wraps at the ends.                                                                                                                                                                                                                                                          |
| `theme`             | `'dark' \| 'light'`                                          | `'dark'`    | Color scheme. Drives `[data-theme]` on the host element; SCSS swaps token values via `:host([data-theme="light"])`. The light variant inherits `--sd-primary`, `--sd-error`, `--sd-success` from consumer theme tokens (falls back to sensible defaults when those vars are undefined). |

> All inputs use signal inputs (`input(...)`); read them as `myComponent.thumbnailPosition()` from outside.
> Theme switching is purely declarative — toggling `theme()` re-paints via CSS variables; no runtime style mutation. Per-instance overrides still work by writing the same `--sd-preview-*` custom properties on a wrapping element.

## Outputs

| Name                | Type                                       | Notes                                                                                                                                                                                                                                                                                                                                                         |
| ------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `close`             | `void`                                     | Emitted when the consumer programmatically calls `requestClose()` (e.g. from their own dismiss button). The component does NOT bind `Esc` to this output — when wrapped in `<sd-modal>` the modal already handles Esc; for standalone embeds the consumer wires their own dismiss control. **The component never closes itself** — it just emits this intent. |
| `activeIndexChange` | `number`                                   | Emitted whenever the active slide changes (nav arrow, thumbnail, swipe, ← / →).                                                                                                                                                                                                                                                                               |
| `download`          | `{ index: number; item: NormalizedImage }` | Emitted after `downloadCurrent()` triggers the download anchor click.                                                                                                                                                                                                                                                                                         |
| `imageError`        | `{ index: number; reason: string }`        | Emitted when an image renders broken (404, CORS, malformed blob). The stage automatically switches to the error artboard.                                                                                                                                                                                                                                     |

## Public methods (called via template ref / `viewChild`)

| Method                  | Signature                                | Notes                                                                                                                                                                            |
| ----------------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onClickThumbnailImage` | `(index: number) => void`                | Jump to a specific slide.                                                                                                                                                        |
| `updateCurrentImage`    | `(direction: 1 \| -1) => void`           | Step forward / backward (wraps when `loop` is true).                                                                                                                             |
| `zoomIn` / `zoomOut`    | `() => void`                             | ±10% per call, clamped to [25%, 400%].                                                                                                                                           |
| `fitToScreen`           | `() => void`                             | Reset zoom + rotation + pan.                                                                                                                                                     |
| `rotate`                | `(direction: 'left' \| 'right') => void` | ±90° per call.                                                                                                                                                                   |
| `downloadCurrent`       | `() => void`                             | Download the active image via an `<a download>` anchor. Refused — no click, no `download` event — when the URL fails `sdIsSafeResourceUrl` (`javascript:`, `data:text/html`, …). |
| `toggleFullscreen`      | `() => void`                             | Browser Fullscreen API **on the component host element**.                                                                                                                        |
| `retryActive`           | `() => Promise<void>`                    | Re-fetch the active image from its CDN URL (Artboard G's "Thử lại" button).                                                                                                      |
| `requestClose`          | `() => void`                             | Programmatic equivalent of clicking the X — just emits the `close` output.                                                                                                       |

> The old imperative `open(items, options?)` method **has been removed**. Push items via the `[items]` signal input instead.

## `PreviewItem` shape

```ts
type PreviewItem =
  | string // CDN / HTTP URL
  | File // image/* only — non-image files are dropped silently
  | {
      url?: string;
      file?: File;
      name?: string; // override filename shown in header
      caption?: string; // optional caption below image
      alt?: string; // a11y override
      mime?: string; // hint for filtering / icon
    };
```

## Visual cues (helps agent map screenshots → component)

The component has **8 distinct visual states** (Artboards A–H from the design handoff):

| Artboard | State                                                       | Visual signature                                                                                                                                                                                                                                                                                                                                                                                            |
| -------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A**    | Default (`thumbnailPosition: 'bottom'`)                     | Dark `#0d0e10` shell. 68px header with `image` icon + filename + counter pill (centered). Stage with checkerboard pattern, 48px round nav arrows, floating bottom toolbar. 116px horizontal thumb strip on `#17191c`.                                                                                                                                                                                       |
| **B**    | Zoomed (`zoom > 100%`)                                      | Same as A but image has `transform: scale(...)`, cursor changes to `grab` / `grabbing`. Zoom readout in toolbar shows current %.                                                                                                                                                                                                                                                                            |
| **C**    | Right vertical strip (`thumbnailPosition: 'right'`)         | Two-column layout, stage left, 152px-wide column of thumbs on the right. Each thumb shows filename overlay in a bottom gradient.                                                                                                                                                                                                                                                                            |
| **D**    | Dots indicator (`thumbnailPosition: 'dots'`)                | No thumb strip. Stage is full-height. Dot row absolute at `bottom: 24px`. Active dot grows to a 24×8 pill.                                                                                                                                                                                                                                                                                                  |
| **E**    | Minimal (`thumbnailPosition: 'none'`, `showToolbar: false`) | Single-image lightbox. No thumb strip, no bottom toolbar. Just header + stage.                                                                                                                                                                                                                                                                                                                              |
| **F**    | Loading (`stage = 'loading'`)                               | 56×56 circular spinner + "Đang tải ảnh..." label.                                                                                                                                                                                                                                                                                                                                                           |
| **G**    | Broken image (per-image error)                              | **Inline placeholder INSIDE the image area** — 96×96 rounded-24 danger tile with `broken_image` icon + "Không tải được ảnh" + retry button (`refresh` icon, accent background). Nav arrows, dots, thumbnails, and the floating toolbar **stay visible and interactive** so the user can navigate to another image. Thumbs of broken items show a small `broken_image` icon on a translucent red background. |
| **H**    | Empty (`images.length === 0`)                               | 96×96 rounded-24 muted tile with `image_not_supported` icon + "Không có thông tin ảnh". Header simplified.                                                                                                                                                                                                                                                                                                  |

### Recurring elements

- **Header counter pill**: rounded, `tabular-nums`, absolutely centered between left meta and right close
- **Nav arrows**: 48×48 round, `rgba(20,20,22,0.6)` + `backdrop-filter: blur(10px)`, disabled state at 35% opacity
- **Floating toolbar**: pill-shaped container, 6×8 padding, divider lines between zoom group / fit / rotate / download+fullscreen group
- **Active thumbnail**: `outline: 2px solid var(--sd-preview-primary)` + inset shadow (uses outline so the thumb doesn't resize on activate)
- **Keyboard hint**: top-left of stage, `<kbd>`-style chips for ← →
- **Caption**: when `PreviewItem.caption` is set, a rounded pill `rgba(15,17,20,0.7)` above the bottom toolbar

## Interactions

### Keyboard (host-scoped, not document)

The component host has `tabindex="0"` and listens to `keydown` via `@HostListener`. Shortcuts only fire when the component (or any descendant) has focus — they will **not** "leak" into the rest of the app when the viewer is offscreen.

| Key           | Action                         |
| ------------- | ------------------------------ |
| `←`           | Previous image                 |
| `→`           | Next image                     |
| `+` / `=`     | Zoom in (when `zoomable`)      |
| `-`           | Zoom out (when `zoomable`)     |
| `0`           | Fit to screen                  |
| `r`           | Rotate right                   |
| `R` (Shift+r) | Rotate left                    |
| `f`           | Toggle fullscreen              |
| `d`           | Download (when `downloadable`) |

The host auto-focuses itself on first render (`afterNextRender`) so keyboard shortcuts work immediately when the component appears, even when **not** wrapped in a modal.

### ARIA (dots indicator, live regions)

- `thumbnailPosition="dots"` renders a **complete** tab pattern. The `role="tablist"` container previously held plain `<button>`s with no `role="tab"`, no `aria-selected` and no panel to point at — screen readers announced "tab list, 0 tabs". Each dot is now `role="tab"` with `aria-selected`, a roving `tabindex` (`0` on the active dot, `-1` on the rest) and `aria-controls` pointing at the stage, which is `role="tabpanel"` with a per-instance id.
- Dot labels come from each image's `alt`/`name`. Every dot previously reused the `preview-image.next` label ("Ảnh tiếp theo"), so all of them announced identically and wrongly.
- The `empty` and `loading` stage states are `role="status" aria-live="polite"`, so an async load or an empty gallery is announced instead of silently changing.

### Mouse / Pointer

- **Wheel** on stage: zoom in / out (anchored on cursor, ±10% per tick).
- **Click + drag** when zoomed > 100%: pan via `transform: translate(...)`.
- **Click + drag** when zoom ≤ 100%: horizontal swipe ≥ 40 px → next / previous slide.
- **Double-click** on stage: toggle between 100% and 200%.
- **Two-finger pinch**: pinch-zoom (touch + trackpad).
- **Click thumbnail**: jump to slide; the strip auto-scrolls to keep the active thumb in view.

### Memory

Every blob URL created by the component is tracked in an internal `Set<string>` and revoked on:

1. `items()` input change (before populating new entries)
2. `ngOnDestroy` / `DestroyRef.onDestroy`

CDN strings passed in by the caller are NOT revoked — the component owns only the blobs it itself created via `URL.createObjectURL`.

### SSR / document access

`<sd-preview-image>` reaches the DOM only through the injected `DOCUMENT` token (fullscreen listener, fullscreen state, download anchor) — it never touches the global `document`, so the constructor is safe to run during server rendering. The `fullscreenchange` listener is registered in the constructor and removed in `DestroyRef.onDestroy`.

## Examples

### 1. Inline gallery inside a page section (consumer provides a height)

```html
<div class="image-gallery-section" style="height: 600px;">
  <sd-preview-image [items]="myImages()" thumbnailPosition="bottom" (close)="onClose()"> </sd-preview-image>
</div>
```

### 2. Wrapped in a modal — consumer drives open/close

```html
<sd-modal #modal [title]="'Xem ảnh'" width="92vw" height="86vh">
  <sd-preview-image [items]="modalImages()" (close)="modal.close()"> </sd-preview-image>
</sd-modal>

<sd-button (click)="modalImages.set(row.attachments); modal.open()"> Xem ảnh </sd-button>
```

```ts
readonly modalImages = signal<PreviewItem[]>([]);
```

### 3. Single-image lightbox inline (no chrome)

```html
<sd-preview-image [items]="[singleImageUrl]" thumbnailPosition="none" [showToolbar]="false"> </sd-preview-image>
```

### 4. From an upload input — preview before submit

```html
<input type="file" multiple accept="image/*" (change)="onFiles($event)" />

<div style="height: 480px;">
  <sd-preview-image [items]="selectedFiles()"></sd-preview-image>
</div>
```

```ts
readonly selectedFiles = signal<PreviewItem[]>([]);

onFiles(e: Event) {
  const input = e.target as HTMLInputElement;
  this.selectedFiles.set(input.files ? Array.from(input.files) : []);
}
```

### 5. Full-page route — `/preview` takes the whole viewport

```html
<!-- preview.page.html -->
<sd-preview-image [items]="route.images()" [thumbnailPosition]="'bottom'" (close)="router.navigate(['../'], { relativeTo: route })">
</sd-preview-image>
```

```scss
:host {
  display: block;
  height: 100vh;
}
```

### 6. React to navigation / error / download events

```html
<sd-preview-image
  [items]="gallery()"
  (activeIndexChange)="onSlideChanged($event)"
  (imageError)="logBrokenImage($event)"
  (download)="trackDownload($event)">
</sd-preview-image>
```

## Anti-patterns

- DON'T forget to give the parent container a height — without it the component collapses to `min-height: 320px`.
- DON'T pass PDF / non-image URLs — fetched as `<img>` they show as broken; non-image `File`s are dropped silently.
- DON'T try to call an `open()` method — it no longer exists. Set `[items]` to a non-empty array instead.
- DON'T `close.emit()` and expect the component to hide itself — the component never owns its own visibility. Consumer must react to the `close` output (set a signal, call `modal.close()`, navigate away).
- DON'T mix `thumbnailPosition="dots"` with > 20 images — dots become illegible. Switch to `bottom`.
- DON'T mount one `<sd-preview-image>` per row in a list — declare ONE in the page and swap `[items]`.

## Related

- `<sd-modal>` — optional chrome host when you want overlay + focus trap
- `<sd-side-drawer>` — alternative chrome host for compare-style workflows
- `<sd-preview-pdf>` — sibling component for PDF documents (see below)
- `<sd-preview-video>` — sibling component for video (see below)
- `<sd-button>` — typically used by callers to update `items()`

---

# `<sd-preview-pdf>`

The viewer works like the PDF viewer of a browser: one toolbar on top, pages below it that scroll vertically, and text that can be selected, copied and searched. It opens at the available width and fits the document again when the container changes size. A viewer that is hidden and shown again (a background tab, a minimised window) keeps the page and the reading position.

Every toolbar button is an icon with a tooltip that names the action and its shortcut. What does not fit moves into the **More options** menu. The width of the viewer decides, not the width of the window:

| Viewer width | In the toolbar                                                                                    | In the menu                                    |
| ------------ | ------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| From 960px   | Sidebar, file name, page, zoom, fit, rotate, search, print, open in new tab, download, fullscreen | Reading mode, first page, last page            |
| 560–959px    | Sidebar, file name, page, zoom, search, open in new tab, download                                 | The above, plus fit, rotate, print, fullscreen |
| Below 560px  | Sidebar, page, search, open in new tab, download                                                  | The above, plus zoom                           |

Previous and next page buttons appear only with `scrollMode="page"`. In that mode, open in new tab and download move into the menu below 560px.

To restore the previous single-page view, set `initialZoom="page-fit" scrollMode="page"`. Both inputs work independently.

**Type**: Component
**Selector**: `sd-preview-pdf`
**Import path**: `@sdcorejs/angular/components/preview` (or barrel: `@sdcorejs/angular/components`)
**Class**: `SdPreviewPdf`
**Standalone**: yes
**Change detection**: `OnPush` (signal-driven)

## One-line purpose

Dark-themed PDF document viewer — same self-contained surface contract as `<sd-preview-image>`: sizes to its container, the consumer decides whether to wrap it in a modal, drawer, or page section. Loads via the `[source]` signal input (URL / `File` / `Blob` / `ArrayBuffer` / `Uint8Array` / options-object) and renders pages to a `<canvas>` using `pdfjs-dist` 4.x.

## When to use

- Preview a contract / invoice / report from a list, table, or attachment row
- Inline document viewer in a CRUD detail panel
- Inside an `<sd-side-drawer>` for compare-view workflows
- Full-page lightbox route (`/preview-pdf/:id`)
- Previewing a user-selected `File` before upload

## When NOT to use

- For images → use `<sd-preview-image>`
- For Word / Excel → not supported
- For password-protected PDFs that need an inline password prompt — this commit emits `loadError({ reason: 'password' })` only; consumer must render their own password dialog

## Sizing

Same as `<sd-preview-image>` — `display: block; width: 100%; height: 100%; min-height: 320px`. Parent must give it a height (explicit `height`, flex `flex: 1`, grid row, or `<sd-modal>` body). Falls back to 320px floor otherwise.

## Inputs

| Name           | Type                                  | Default        | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| -------------- | ------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `autoId`       | `string \| null \| undefined`         | `undefined`    | E2E test hook. Computed prefix `components-preview-pdf-{autoId}`. Derived child autoIds: `-first`, `-prev`, `-next`, `-last`, `-page-input`, `-zoom-in`, `-zoom-out`, `-zoom-readout`, `-fit-page`, `-fit-width`, `-rotate`, `-scroll-mode`, `-search`, `-print`, `-open-new-tab`, `-download`, `-more`, `-fullscreen`, `-sidebar-toggle`, `-tab-{thumbnails\|outline\|search}`, `-search-{input\|next\|prev\|case\|whole\|close}`, `-retry`, `-thumb-{i}`, `-result-{i}`. `-fit-page` and `-fit-width` belong to one button that switches between the two. Controls in the menu exist only while the menu is open. |
| `source`       | `PdfSourceInput \| null`              | `null`         | Signal, resolver, URL string, `File`, `Blob`, `ArrayBuffer`, `Uint8Array`, `{url, httpHeaders?, withCredentials?}`, or `{data}`. Setting a new source destroys the previous document and revokes viewer-created object URLs; caller-owned source URLs are never revoked.                                                                                                                                                                                                                                                                                                                                            |
| `title`        | `string \| undefined`                 | `undefined`    | File name in the toolbar (otherwise inferred from URL / `File.name`). Also names the saved file when the URL carries no `.pdf` name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `startPage`    | `number`                              | `1`            | Initial page on load. Clamped to `[1, numPages]`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `initialZoom`  | `PdfZoomMode`                         | `'page-width'` | Number (1 = 100%), `'page-fit'`, `'page-width'`, `'page-actual'`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `sidebar`      | `PdfSidebarMode`                      | `'thumbnails'` | `'thumbnails'`, recursive document `'outline'`, full-document `'search'`, or `'none'` (collapse).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `sidebarOpen`  | `boolean`                             | `true`         | Open the sidebar initially on viewers from 960px wide. Narrower viewers start with it closed. Below 560px it opens over the document.                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `scrollMode`   | `PdfScrollMode`                       | `'continuous'` | `'page'` or virtualized `'continuous'`. Continuous mode renders the visible pages plus a one-page buffer.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `showToolbar`  | `boolean`                             | `true`         | Show the page, zoom and view controls. The toolbar itself stays, with the sidebar, search and file actions.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `downloadable` | `boolean`                             | `true`         | Show the download and open-in-new-tab actions when supported. Both hand over the file, so `false` hides both. `downloadFile()` is the void UI wrapper; `downloadFileAsync()` is awaitable.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `password`     | `string \| undefined`                 | `undefined`    | Forwarded to pdfjs when set. If still wrong, fires `loadError({ reason: 'password' })`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `httpHeaders`  | `Record<string, string> \| undefined` | `undefined`    | Auth headers for URL sources. Object-form source's `httpHeaders` wins.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `theme`        | `'dark' \| 'light'`                   | `'dark'`       | Color scheme. Drives `[data-theme]` on the host element; SCSS swaps token values via `:host([data-theme="light"])`. The light variant inherits `--sd-primary`, `--sd-error`, `--sd-success` from consumer theme tokens (falls back to sensible defaults when those vars are undefined). Search-highlight tokens stay yellow across both themes to remain readable on the white PDF page.                                                                                                                                                                                                                            |

## Outputs

| Name           | Type                                  | Notes                                                                                                                                                                                                                       |
| -------------- | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `close`        | `void`                                | Fires only when the consumer calls `requestClose()` programmatically. **The component has no built-in close button and does NOT auto-close on Esc** — wrap it in a modal or page section that owns its own dismiss control. |
| `loaded`       | `{ totalPages, meta }`                | Fires once per successful load.                                                                                                                                                                                             |
| `pageChange`   | `number`                              | New active page number.                                                                                                                                                                                                     |
| `zoomChange`   | `number`                              | New numeric zoom after a render.                                                                                                                                                                                            |
| `download`     | `{ filename }`                        | After `downloadFile()` starts saving the file. Opening a new tab does not emit it.                                                                                                                                          |
| `loadError`    | `{ reason, message? }`                | `reason` is one of `'invalid' \| 'password' \| 'network' \| 'unknown'`.                                                                                                                                                     |
| `searchChange` | `{ term, total, current, truncated }` | Fires whenever search state changes. `current` is 1-based and `0` when no result is focused; `truncated` reports the bounded-result cap.                                                                                    |

## Public methods (called via template ref / `viewChild`)

| Method                                                                     | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `goToPage(n)` / `nextPage()` / `prevPage()` / `firstPage()` / `lastPage()` | Page navigation. Clamped to `[1, numPages]`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `zoomIn()` / `zoomOut()`                                                   | ±10% per call, clamped to `[25%, 400%]`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `setZoom(mode)`                                                            | Accepts a number or `'page-fit'` / `'page-width'` / `'page-actual'`.                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `rotate('left' \| 'right')`                                                | ±90° per call, wraps at 360.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `toggleSidebar()` / `setSidebarMode(mode)`                                 | Sidebar UI.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `setScrollMode(mode)`                                                      | Switch between single-page and virtualized continuous rendering.                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `downloadFile()` / `downloadFileAsync()`                                   | Save the active source. The bytes of the loaded document are used, so a URL on another origin is saved too instead of being shown by the browser. When the document did not load, a plain URL is passed to the browser, which may open it in a tab if it is on another origin. File name: the name sent by the server, else the `.pdf` name in the URL, else `title`. Repeated requests are latest-wins. A URL source must pass `sdIsSafeResourceUrl`, otherwise the method resolves `false` and nothing is saved. |
| `openInNewTab()`                                                           | Open the file in a new browser tab and return whether that was possible. Call it from a click handler, otherwise the browser may block the tab. A link on another origin opens as it is; if its server sends `Content-Disposition: attachment`, the browser saves the file instead of showing it. Every other source opens from its bytes as `application/pdf`: see [Open in a new tab](#open-in-a-new-tab). Requires `downloadable`.                                                                              |
| `activateSearchResult(index)`                                              | Activate and navigate to a sidebar search result, update its counter/style, and emit `searchChange`.                                                                                                                                                                                                                                                                                                                                                                                                               |
| `toggleFullscreen()`                                                       | Browser Fullscreen API on the host element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `requestClose()`                                                           | Programmatic dismiss — emits `close`. There is no built-in UI button bound to this; consumer owns its own dismiss control.                                                                                                                                                                                                                                                                                                                                                                                         |
| `retryLoad()`                                                              | Re-reads the current source and calls the resolver again when provided.                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `search(term, { caseSensitive?, wholeWord? })`                             | NFC-normalized, Unicode-aware full-document search. Resolves to the bounded count and exposes `searchTruncated()`; superseded calls are serialized and coalesced to the latest pending query.                                                                                                                                                                                                                                                                                                                      |
| `searchNext()` / `searchPrev()`                                            | Cycle through results; wrap at boundaries. A result outside the visible part is scrolled to the middle of the viewer.                                                                                                                                                                                                                                                                                                                                                                                              |
| `clearSearch()`                                                            | Reset search state. Re-emits `searchChange` with `total: 0`.                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `openSearch()` / `closeSearch()`                                           | Toggle the search bar; `closeSearch()` also clears results.                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `toggleSearchCaseSensitive()` / `toggleSearchWholeWord()`                  | Flip the matching options. Re-runs the active term automatically.                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `printFile()` / `print()`                                                  | Prepare every page as an image, then open the browser's print dialog: see [Printing](#printing). A replacement source, repeated print, or component destruction cancels the active job.                                                                                                                                                                                                                                                                                                                            |

## Keyboard (host-scoped via `@HostListener`)

| Key                                               | Action                                                                                                                          |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `←` / `PageUp`                                    | `prevPage()`                                                                                                                    |
| `→` / `PageDown`                                  | `nextPage()`                                                                                                                    |
| `Home` / `End`                                    | `firstPage()` / `lastPage()`                                                                                                    |
| `+` / `=`                                         | `zoomIn()`                                                                                                                      |
| `-`                                               | `zoomOut()`                                                                                                                     |
| `0`                                               | `setZoom('page-fit')`                                                                                                           |
| `r` / `R`                                         | `rotate('right' / 'left')`                                                                                                      |
| `f`                                               | `toggleFullscreen()`                                                                                                            |
| `Ctrl/Cmd + F`                                    | `openSearch()` — focuses the search bar input                                                                                   |
| `Ctrl/Cmd + P`                                    | Prints when a document is ready. Ignored while pages are being prepared.                                                        |
| `Enter` / `F3` (search input focused)             | `searchNext()`                                                                                                                  |
| `Shift+Enter` / `Shift+F3` (search input focused) | `searchPrev()`                                                                                                                  |
| `Esc`                                             | Closes the search bar when open (and clears results). Otherwise **no-op** — the component never emits `close` from a keystroke. |
| `↑` / `↓` / `Home` / `End` (menu open)            | Move between the menu items. `Esc` closes the menu and returns focus to its button.                                             |

Other combinations with `Ctrl`, `Cmd` or `Alt` stay with the browser, for example `Ctrl+R` and `Ctrl` with `+`, `-` or `0`.

The host has `tabindex="0"` and auto-focuses on first render so keyboard works immediately.

## Mouse / wheel

- **Ctrl/Cmd + wheel** on stage: zoom in/out anchored at cursor.
- **Plain wheel**: native scroll (the stage scrolls when zoomed in).
- **Page input** in the toolbar: type a number + Enter to jump. Invalid / out-of-range values snap back to the current page on blur.

## Text selection and search highlights

- PDF.js measures fonts with a helper canvas under `document.body`. While a viewer is present, the component hides that helper so a full-height page keeps its original height. The host app can keep its normal scrolling behavior.
- PDF.js places the page text, transparent, over each rendered page. Users select and copy it with the mouse, double click and `Ctrl/Cmd + C`, in both reading modes, also after zooming and rotating.
- The find field preserves spaces and accents as you type. Matching ignores leading and trailing whitespace and treats composed and decomposed accents alike. During text composition, Enter and Escape stay with the input method.
- The first page leaves room for the find bar while there are matches. Clearing the search restores the usual spacing.
- Search highlights sit on the words themselves. The current result has a stronger colour and an outline. A term also matches across a line break, and a word that the file stores in several pieces still matches.
- Pages are rendered only near the visible part, so a selection can span up to 10 pages.
- A scanned PDF contains images only. It has no text to select or find unless it went through OCR.
- The file can always be read by the user once it is displayed. `downloadable="false"` hides the actions; it is not a protection.

## Browser integration and lifecycle

All browser capabilities live behind injectable adapters. `SD_PDF_BROWSER_ADAPTER` owns DOM, fullscreen, resize/intersection observation, object URLs, and animation frames. `SD_PDF_PRINT_ADAPTER` draws the pages for print and owns the hidden print page and its `afterprint`, error, timeout, and cancellation cleanup. Printing requires object-URL creation and revocation and `HTMLCanvasElement.toBlob`; cleanup steps are isolated so a host exception cannot prevent the print job from settling. Override either token in tests or a non-standard host without changing viewer logic. `openInNewTab()` and `devicePixelRatio` are optional in `SD_PDF_BROWSER_ADAPTER`: without the first, the open-in-new-tab action is hidden; without the second, pages are drawn at a density of 1. A custom `SD_PDFJS_LIB` without `TextLayer` shows pages without selectable text and without highlights.

Every source change invalidates active load, metadata, outline, search, download, thumbnail, page-render, continuous-render, and print work. Typed-array inputs and print/download bytes are cloned before crossing an async boundary. Server-side rendering returns the empty state without resolving PDF.js or touching browser globals. Unsupported print, download, and fullscreen actions are omitted and their public methods remain inert. URL-download and Blob/object-URL capabilities are detected independently so a plain public URL can remain downloadable on a platform that cannot synthesize a Blob URL.

Continuous mode keeps estimated heights in a Fenwick index: point measurements, prefix offsets, and offset-to-page lookups remain logarithmic instead of rebuilding every page offset. Only the visible range plus one page on either side is mounted. Measured heights replace estimates without losing the viewport anchor. The viewport midpoint determines `activePage`, and page-change output is de-duplicated.

Thumbnail rendering is virtualized to a 48-row window, so even a 10,000-page document has bounded sidebar DOM. Its PNG LRU retains at most 96 entries, while a four-slot scheduler bounds unresolved page acquisition and rendering across rapid window changes; queued work is pruned to mounted pages (`thumbnailWorkCount()` exposes the current diagnostic size). Search stores at most 1,000 matches and keeps at most 128 page-text entries in its LRU (`pageTextCacheSize()` exposes the current diagnostic size). Only one page-text scan may extract at a time, and repeated live-search calls coalesce to the newest pending query. Each scan uses bounded snapshot/staging maps and commits only after successful completion, avoiding sequential eviction cascades without retaining every page. Search reports `truncated` in the signal, state snapshot, event, counter, and localized status. The sidebar and search disclosure buttons expose `aria-expanded` plus stable `aria-controls` targets. Pages are drawn at the pixel density of the screen. Canvas backing stores are capped at 8,192 pixels per dimension and 16,777,216 pixels total while CSS preserves the logical page size.

Outline destinations support direct page indices, named destinations, and PDF reference objects. Traversal detects cycles against the current ancestor path, allowing a shared DAG node to appear beneath each parent, while globally capping depth at 64 and rendered nodes at 10,000. It preserves safe partial rows when destinations are invalid. The exported `PdfOutlineItem` remains recursive; the UI exposes ARIA tree semantics and standard arrow-key expand/collapse navigation. Only `http`, `https`, and `mailto` external URLs are rendered as links. Each outline row (`role="treeitem"` — an `<a>` for external links, a `<button>` otherwise) declares the **required** `aria-selected`, true for the entry pointing at the current page; the role mandates the attribute, and without it screen readers drop the tree semantics and never convey which entry is current. It mirrors the same condition as the existing `aria-current="page"`.

## Current limitations

| Feature                                             | Status       | Notes                                                                                 |
| --------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------- |
| Inline password prompt                              | Not present  | Component emits `loadError({ reason: 'password' })`; consumer renders its own dialog. |
| Pinch zoom                                          | Not present  | Desktop wheel-zoom only for now.                                                      |
| Annotation layer (clickable links inside PDF pages) | Not rendered | Document-outline links are available; page annotation widgets are not.                |

## Open in a new tab

What `openInNewTab()` gives the tab depends on the source:

| Source                                                                         | What the tab gets                                                                     |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| A link on another origin                                                       | The link itself, with `noopener,noreferrer`.                                          |
| `File`, `Blob`, bytes, `blob:`, `data:`, a relative link or one on your origin | The bytes, in an object URL that Core creates with the type `application/pdf`.        |
| A URL with `httpHeaders` or `withCredentials`                                  | The bytes of the loaded document, also as `application/pdf`. Needs a loaded document. |

- The viewer uses the bytes it already loaded. If the document did not load, for example because it has a password, it requests the link again. The tab closes if that request fails.
- A link on your origin that redirects to another origin needs CORS headers there, as it does for viewing.
- A custom `SD_PDF_BROWSER_ADAPTER` receives a promise from `openInNewTab()` for these sources, and a string only for a link on another origin or an object URL that already exists.

## Printing

The Print button, `Ctrl/Cmd+P`, `printFile()` and `print()` draw every page with PDF.js and print the images from a hidden page made by Core. The printed pages look like the viewer in every browser, because the browser's own PDF viewer takes no part.

- **Density:** 300 DPI. A page larger than about A3 is drawn at a lower density, because a canvas holds at most 16,777,216 pixels.
- **Paper:** each sheet takes the size and orientation of its page, without margins. The rotation chosen in the viewer does not apply. A browser without CSS named pages uses the size of the first page for all sheets and shrinks the other pages to fit.
- **Text:** the printed pages are images. A PDF saved from the print dialog has no selectable text and is larger than the original. Users who need those get them from **Open in new tab** or **Download**.
- **Time:** the viewer shows which page it is preparing. In Chrome, a 50-page A4 text document took about 16 seconds before the dialog opened. Closing the viewer or changing the source stops the work.
- **Content Security Policy:** allow `img-src blob:`. The print page has one `<style>` element, which carries Angular's nonce (`ngCspNonce` or `CSP_NONCE`) when you set one. `frame-src` is not needed.

To print another way, such as through a kiosk shell, provide `SD_PDF_PRINT_ADAPTER`. `start()` receives the bytes, the file name and these options:

| Option       | Type                                     | Use                                                                                                                            |
| ------------ | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `document`   | `SdPdfDocumentProxy`                     | The document the viewer has open, so a password is not asked again. Do not destroy it.                                         |
| `onProgress` | `(ready: number, total: number) => void` | Call it with `0` first, then after each page. The viewer shows the progress until `ready` reaches `total`. Calls are optional. |

## PDF.js worker setup

No setup is needed. The package contains the PDF.js worker as source text and gives it to PDF.js as a `blob:` URL when the first viewer is created, so there is no worker file to deploy and no `assets` entry in `angular.json`.

With a Content Security Policy, allow that worker and the addresses the viewer reads PDFs from:

```text
Content-Security-Policy: default-src 'self'; worker-src 'self' blob:; connect-src 'self' https://files.example.com; img-src 'self' blob: data:
```

- `worker-src` must allow `blob:`. Without it no PDF opens: `loadError` fires and the browser console reports the blocked worker.
- `connect-src` lists the origins of the PDFs, plus `blob:` or `data:` if you pass such URLs as `source`.
- `img-src blob:` is for [printing](#printing). `img-src data:` is for thumbnails that scroll back into view.

If your policy cannot allow `blob:` workers, serve the worker yourself and set its address **before the first viewer is created**. Core keeps an address that is already set. Copy `node_modules/pdfjs-dist/build/pdf.worker.min.mjs` from the installed `pdfjs-dist`, because PDF.js refuses a worker of another version, and allow `worker-src 'self'`:

```ts
import { GlobalWorkerOptions } from 'pdfjs-dist';

GlobalWorkerOptions.workerSrc = '/assets/pdf.worker.min.mjs';
```

Unit tests replace the whole PDF.js library through the `SD_PDFJS_LIB` token. See the `*.spec.ts` files for the mock pattern.

### Signed URLs and changing sources

Pass a stable **function reference** when the viewer needs to renew a signed URL. The viewer calls the function for the first load and again on retry. Calling the function in the template would bind its result instead.

```html
<sd-preview-pdf [source]="loadContract" />
```

```ts
// Inside the consumer component. Choose one provider for the binding.
readonly loadContract = () => this.http.get<{ url: string }>('/api/contracts/42/link').pipe(map(file => file.url));
readonly loadAsync = async () => (await this.files.sign(this.fileId)).url;
readonly loadSync = () => this.files.currentUrl(this.fileId);
readonly currentFile = signal<PdfSource | null>(null);
```

- A `PdfSourceResolver` returns one `PdfSource`, a `Promise<PdfSource>` or an `Observable<PdfSource>`. The first emission wins. An empty selection can be represented by binding `null`. If a service returns a list, select the expected file by stable ID in the consumer. Arrays are rejected.
- Use `[source]="currentFile"` for a signal. Updating the signal switches documents. A signal holding an expired string needs a new value from its owner. For a different document, replace the callback reference or update the signal. Keep each resolver tied to the same document while it is active.
- For a resolver failure or a network error loading the PDF or a visible page, the viewer can call the resolver **two more times**. It preserves the page, zoom and rotation during recovery. A password error or invalid PDF goes straight to the error view. Static values and signals have no automatic renewals.
- `loadError` reports the final failure. The retry button starts a new attempt. Replacing the input or destroying the viewer unsubscribes from pending observables and ignores stale promises. The service that issues links owns permissions and URL expiry.
- When a wrapper fetches the file before mounting the viewer, move that request into the resolver to let the viewer recover it. Returning an already resolved promise or a cached expired URL will reuse the old link.

## Examples

### 1. Simple URL preview inline

```html
<div style="height: 600px;">
  <sd-preview-pdf [source]="row.contractUrl" (close)="onClose()" (loaded)="trackOpen($event)"> </sd-preview-pdf>
</div>
```

### 2. From a file picker

```html
<input type="file" accept="application/pdf" (change)="onPick($event)" />

<div style="height: 600px;">
  <sd-preview-pdf [source]="picked()"></sd-preview-pdf>
</div>
```

```ts
readonly picked = signal<PdfSource | null>(null);
onPick(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0] ?? null;
  this.picked.set(f);
}
```

### 3. Auth-gated URL with custom headers

```html
<sd-preview-pdf [source]="secureSrc()"></sd-preview-pdf>
```

```ts
readonly secureSrc = signal<PdfSource | null>(null);

open(id: string) {
  this.secureSrc.set({
    url: `/api/documents/${id}/download`,
    httpHeaders: { Authorization: `Bearer ${this.token}` },
    withCredentials: true,
  });
}
```

### 4. Wrapped in a modal

```html
<sd-modal #modal title="Xem hợp đồng" width="92vw" height="86vh">
  <sd-preview-pdf [source]="modalSrc()" (close)="modal.close()"> </sd-preview-pdf>
</sd-modal>
```

### 5. Listen to events

```html
<sd-preview-pdf
  [source]="src()"
  (loaded)="onLoaded($event)"
  (pageChange)="trackPage($event)"
  (download)="logDownload($event)"
  (loadError)="onErr($event)">
</sd-preview-pdf>
```

## Anti-patterns

- DON'T forget to give the parent a height — the component will fall back to `min-height: 320px` (cramped).
- DON'T expect `Esc` to close — bind your own dismiss if you embed without a modal.
- DON'T pass non-PDF sources — they'll resolve to a `loadError({ reason: 'invalid' })`.
- DON'T mount one viewer per row in a list — declare ONE per page and swap `[source]`.
- DON'T intercept `Ctrl/Cmd+P` globally while the focused viewer is ready — the component owns that shortcut and cancels its managed print job on replacement or teardown.

## Related

- `<sd-preview-image>` — sibling component for images
- `<sd-preview-video>` — sibling component for video (see below)
- `<sd-modal>` / `<sd-side-drawer>` — optional chrome hosts

---

# `<sd-preview-video>`

**Type**: Component
**Selector**: `sd-preview-video`
**Import path**: `@sdcorejs/angular/components/preview` (or barrel: `@sdcorejs/angular/components`)
**Class**: `SdPreviewVideo`
**Standalone**: yes
**Change detection**: `OnPush`

## One-line purpose

Video preview on the browser's native `<video>` player (controls, fullscreen, seek, volume) with a safe
source guard, an i18n error state with retry, and an optional download button.

## When to use

- Previewing an uploaded or stored video (`.mp4`, `.webm`, `.mov` the browser can play) inline, in a
  modal or in a drawer.
- Previewing a `File` / `Blob` straight from a file input, before upload.

## When NOT to use

- Streaming (HLS/DASH manifests) — use a streaming player; the native element plays files only.
- Audio-only files — use a native `<audio>` element.
- Autoplaying background video — this component never autoplays.

## Inputs

| Name           | Type                                  | Default     | Notes                                                                                                                                                                                                                                                                            |
| -------------- | ------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source`       | `string \| Blob \| null \| undefined` | `null`      | URL (`http(s)`, relative, `blob:`) or a `Blob`/`File`. A `Blob` is played through an object URL that is revoked when the source changes or the component is destroyed. A URL that fails `sdIsSafeResourceUrl` is never attached to the player; the error state is shown instead. |
| `poster`       | `string \| null \| undefined`         | `null`      | Poster image shown before playback. Unsafe URLs are ignored.                                                                                                                                                                                                                     |
| `fileName`     | `string \| null \| undefined`         | `null`      | File name used by the download button (default `video`) and the player's `aria-label`.                                                                                                                                                                                           |
| `downloadable` | `boolean`                             | `true`      | Show the download button when a source is loaded.                                                                                                                                                                                                                                |
| `autoId`       | `string \| null \| undefined`         | `undefined` | E2E hook. Host `data-autoid` = `components-preview-video-{autoId}`; children `-video`, `-error`, `-retry`, `-download`.                                                                                                                                                          |

## Outputs

| Name        | Payload                | Notes                                                                                       |
| ----------- | ---------------------- | ------------------------------------------------------------------------------------------- |
| `download`  | `{ fileName: string }` | After the download button (or `downloadFile()`) hands a safe URL to `SdUtilities.download`. |
| `loadError` | `MediaError \| null`   | The player reported an error, or the source URL was refused by the guard (`null`).          |

## Public API

| Member           | Type                                                 | Notes                                                                                                                                                                                                                                                                                                                  |
| ---------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `status`         | `Signal<'empty' \| 'loading' \| 'ready' \| 'error'>` | Also reflected on the host as `data-status`.                                                                                                                                                                                                                                                                           |
| `src`            | `Signal<string \| null>`                             | URL currently attached to the player (object URL for a `Blob`).                                                                                                                                                                                                                                                        |
| `retry()`        | `() => void`                                         | Reload the player after an error (same as the retry button).                                                                                                                                                                                                                                                           |
| `downloadFile()` | `() => void`                                         | Download through `SdUtilities.download`: a link on another origin opens in a new tab with `noopener`. Other URLs are saved as `fileName`. An absolute link on your own origin is read first and [may open in a tab](../../utilities/extensions/extensions.md#sdutilitiesdownload--links-on-your-own-origin-are-saved). |

## Behavior

- **No autoplay**, `preload="metadata"` and `playsinline`: opening a preview does not download the
  whole file or start sound.
- **Errors**: a media error shows `core.component.preview-video.error`, or
  `core.component.preview-video.unsupported` when the browser cannot play the format/codec
  (`MEDIA_ERR_SRC_NOT_SUPPORTED`), with a retry button (`core.component.preview-video.retry`) that calls
  `load()` on the same `<video>` element.
- **Source guard**: `data:` URLs other than images/PDF, `javascript:`, `file:` and other schemes are
  refused (D-033). Pass a `Blob` instead of a `data:video/...` URL.
- **Memory**: exactly one object URL is alive per `Blob` source; it is revoked on source change and on
  destroy.

## Examples

### 1. URL with poster

```html
<div style="height: 420px">
  <sd-preview-video
    source="https://cdn.example.com/lessons/intro.mp4"
    poster="https://cdn.example.com/lessons/intro.jpg"
    fileName="intro.mp4"
    autoId="lesson-intro">
  </sd-preview-video>
</div>
```

### 2. Preview a picked file before upload

```html
<input type="file" accept="video/*" (change)="picked.set($any($event.target).files?.[0] ?? null)" />
<sd-preview-video [source]="picked()" [fileName]="picked()?.name"></sd-preview-video>
```

### 3. React to errors and downloads

```html
<sd-preview-video [source]="url()" (loadError)="reportBroken($event)" (download)="track($event)"></sd-preview-video>
```

## Accessibility

- The native controls are keyboard-operable (Space/Enter play, arrows seek/volume in most browsers).
- The error message uses `role="alert"`, so it is announced when playback fails.
- Buttons are `<button type="button">` with i18n text.

## Theming / CSS surface

| Selector                    | Purpose                                           |
| --------------------------- | ------------------------------------------------- |
| `.sd-preview-video` (host)  | Column layout; `data-status` reflects `status()`. |
| `.sd-preview-video-stage`   | Player area (`--sd-surface-muted` background).    |
| `.sd-preview-video-error`   | Error message + retry.                            |
| `.sd-preview-video-actions` | Download button row.                              |

## Related

- `<sd-preview-image>`, `<sd-preview-pdf>` — sibling previews in the same entry point.
- `sdIsSafeResourceUrl`, `SdUtilities.download` — `@sdcorejs/angular/utilities/extensions`.
