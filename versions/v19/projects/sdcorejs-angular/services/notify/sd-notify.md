# SdNotifyService

**Type**: Service (Angular `@Injectable`)
**Class**: `SdNotifyService`
**Provided in**: `'root'`
**Import path**: `@sdcorejs/angular/services/notify`

## One-line purpose
Toast notification service that auto-mounts an internal toast container on `body` and exposes immediate (`success`, `info`) and debounced/buffered (`warning`, `error`) APIs backed by an Angular `signal<SdToastData[]>`.

## Exported symbols

`@sdcorejs/angular/services/notify` exports exactly these:

| Symbol | Kind | Notes |
| --- | --- | --- |
| `SdNotifyService` | class | The service. `providedIn: 'root'`. |
| `SdNotifyOption` | type (interface `NotifyOption`) | Option bag for every emit method. |
| `SdToastData` | type (interface `ToastData`) | Shape of one toast — the element type of `toasts()`. |
| `SdToastType` | type (union `ToastType`) | `'success' \| 'info' \| 'warning' \| 'error'` — the `clearByType()` argument. |
| `SD_NOTIFY_CONFIGURATION` | `InjectionToken<ISdNotifyConfiguration>` | Optional, app-wide: where the toasts appear. |
| `ISdNotifyConfiguration` | interface | `{ position?, offset?, mobile? }`. |
| `SdNotifyPosition` | type | `'top-right' \| 'top-left' \| 'top-center' \| 'bottom-right' \| 'bottom-left' \| 'bottom-center'`. |

The container and toast components (`ToastContainerComponent`, selector `toast-container`; `ToastComponent`, selector `toast`) are **internal** — they are not exported from the entry point and there is no `…/services/notify/components` entry point. Do not import the classes. Set the place of the toasts with `SD_NOTIFY_CONFIGURATION`, not with global CSS.

## When to use
- Standard user feedback after an action: success ("Saved"), info ("Email sent"), warning, error.
- High-frequency error/warning sources (validation, network failures) — `error()` and `warning()` debounce by 500 ms and group repeats into a single toast with a count, preventing toast spam.
- When you want a single visual surface for messages across the entire app — the container is created once at service construction.

## When NOT to use
- For modal/blocking confirmations — use `SdConfirmService` instead.
- For inline form validation messages — bind directly to the form state.
- For long-running progress — toasts auto-dismiss; render a dedicated progress UI.

## Public API

### `success(message, option?): void`
Immediate toast. Default duration 3000 ms.

```typescript
success(message: string, option?: SdNotifyOption): void;
```

### `info(message, option?): void`
Immediate toast. Default duration 3000 ms.

```typescript
info(message: string, option?: SdNotifyOption): void;
```

### `warning(message, option?): void`
Buffered toast. Multiple calls within 500 ms are deduped (Set) and flushed as one toast titled `"Warning (N)"` when N > 1. Default duration 5000 ms.

```typescript
warning(message: string | string[], option?: SdNotifyOption): void;
```

### `error(message, option?): void`
Buffered toast. Same buffering as `warning`; title `"Error (N)"`. Default duration 5000 ms.

```typescript
error(message: string | string[], option?: SdNotifyOption): void;
```

### `remove(id: string): void`
Removes a single toast by its generated id.

```typescript
remove(id: string): void;
```

### `clearAll(): void`
Clears the toast list, pending buffer timers and the warning and error messages still being collected. A cleared message does not come back with the next one.

```typescript
clearAll(): void;
```

### `clearByType(type: SdToastType): void`
Removes all toasts of one type and drops the messages of that type still being collected.

```typescript
clearByType(type: SdToastType): void;   // 'success' | 'info' | 'warning' | 'error'
```

### `toasts: WritableSignal<SdToastData[]>`
Signal of currently visible toasts (newest first). Declared `readonly` on the class, so the reference cannot be reassigned — but it is a `WritableSignal`, not a `Signal`. Treat it as read-only: mutate through `success()` / `error()` / `remove()` / `clearAll()` / `clearByType()`, never `toasts.set(...)`, or the container and the service's buffers fall out of sync.

## Configuration / DI tokens

### `SD_NOTIFY_CONFIGURATION`

Optional. Without it the toasts stay 20px from the top right corner, as before.

| Field | Type | Default | Notes |
| --- | --- | --- | --- |
| `position` | `SdNotifyPosition` | `'top-right'` | `top-right`, `top-left`, `top-center`, `bottom-right`, `bottom-left` or `bottom-center`. |
| `offset.block` | `string` | `'20px'` | Distance to the top or bottom edge, a CSS length. At the bottom it is never smaller than the safe area of the phone. |
| `offset.inline` | `string` | `'20px'` | Distance to the left or right edge, a CSS length. Not used by the `*-center` positions. On a narrow screen it shrinks to at most 20px, so the toast keeps its width. |
| `mobile` | `{ position?, offset? }` | the values above | The place on a phone, by the `mobile` breakpoint of `SdViewportService` (below 768px by default). Every value it leaves out comes from the common ones. |

The top right corner is also where `sd-page` puts its buttons. To keep a toast from covering the button that was just pressed, move it under the header, or to another edge:

```ts
import { ISdNotifyConfiguration, SD_NOTIFY_CONFIGURATION } from '@sdcorejs/angular/services/notify';

// Under a 64px header, same corner
{ provide: SD_NOTIFY_CONFIGURATION, useValue: { offset: { block: '72px' } } satisfies ISdNotifyConfiguration }

// Bottom right corner
{ provide: SD_NOTIFY_CONFIGURATION, useValue: { position: 'bottom-right' } satisfies ISdNotifyConfiguration }

// Under the page header on a desktop, close to the top edge on a phone
{
  provide: SD_NOTIFY_CONFIGURATION,
  useValue: {
    offset: { block: '120px' },
    mobile: { offset: { block: '4px', inline: '8px' } },
  } satisfies ISdNotifyConfiguration,
}
```

Provide it in the root injector, next to `provideSdCore()`: the service is `providedIn: 'root'` and reads it once. It applies to every type of toast. At the bottom the newest toast is nearest the edge.

### Container

The container is created automatically via `createComponent(ToastContainerComponent, ...)` and appended to the injected `DOCUMENT` body in the constructor, and torn down through `DestroyRef.onDestroy` when the owning injector is destroyed.

### `SdNotifyOption`
```typescript
export interface SdNotifyOption {
  duration?: number;          // ms; defaults: 3000 (success/info), 5000 (warning/error)
  title?: string;             // toast title (warning/error get auto-suffix " (N)" if buffered)
  actionLabel?: string;       // optional CTA button text
  onAction?: () => void;      // CTA click handler (app-authored — NOT untrusted input)
  html?: boolean;             // render message as sanitized HTML (default false = safe text)
  iconShape?: SdIconShape;    // 'square' | 'circle' | 'none'; default: provideSdIcon({ defaultShape }) → 'square'
}

export type SdToastType = 'success' | 'info' | 'warning' | 'error';

export interface SdToastData {
  id: string;                 // generated UUID
  type: SdToastType;
  title?: string;
  message: string | string[]; // array when buffer flushed > 1 unique message
  duration: number;
  actionLabel?: string;
  onAction?: () => void;
  html?: boolean;
  iconShape?: SdIconShape;
}
```

`SdIconShape` comes from `@sdcorejs/angular/modules/icon` — see [icon tile shape](../../modules/icon/sd-icon.md#icon-tile-shape). `warning`/`error` are buffered, so the toast uses the `iconShape` of the last call in the debounce window, like `title` and `duration`.

## Behavior notes
- **Auto-mount**: the constructor creates the internal `ToastContainerComponent` once and appends its host node (`<toast-container>`) to `document.body`. Injecting the service anywhere triggers this — the container is global.
- **Auto-teardown**: `DestroyRef.onDestroy` cancels every pending debounce timer, clears the buffer, detaches the container view from `ApplicationRef` and removes the container node from `<body>`. `providedIn: 'root'` is not "forever" — the root injector is destroyed on `TestBed` reset, per SSR request and on micro-frontend unmount; without this hook each bootstrap left a live `ComponentRef` plus an orphan `<toast-container>` node behind, and a pending flush could still write into the destroyed service's signal. Detach is skipped when `ApplicationRef` is already destroyed (it tears down its own views first), so teardown never logs `NG0406`.
- **Max visible**: 5 toasts (`#MAX_TOASTS`). Newer toasts push older ones out (slice(0, 5) after unshift).
- **Order**: newest first (prepended to the array).
- **Debounce window**: 500 ms (`#DEBOUNCE_TIME`) for `warning` / `error`. Each new call resets the timer.
- **Dedup in buffer**: messages are deduplicated via `Set` per type before flushing. Two identical errors fired within 500 ms collapse to one.
- **Multi-message body**: when the buffer flushes more than one unique message, `SdToastData.message` is the `string[]` array (the container component renders them as a list).
- **Title behavior**:
  - Immediate (`success`/`info`): uses `option.title` verbatim if provided.
  - Buffered (`warning`/`error`): default title is `'Warning'` / `'Error'`; if N > 1, suffix `" (N)"` is appended.
- **Position**: rendered by the internal `ToastContainerComponent` (fixed, 20px from the top right corner). Change it with `SD_NOTIFY_CONFIGURATION`; the enter and leave animations follow the side.
- **`actionLabel` + `onAction`**: passed through to the toast; the container calls `onAction()` on click and then closes the toast, so an action such as Undo cannot run twice. `onAction` is an **app-authored callback** (the consuming app writes it) — it is not untrusted/attacker input. Don't build it from untrusted data.
- **Message rendering (XSS-safe by default)**: `message` is rendered as **plain text** (auto-escaped via Angular interpolation) by default — safe for any string, including user-derived content. Pass `html: true` only for **trusted, developer-authored markup**; in that mode the message is rendered via `[innerHTML]` after an explicit `DomSanitizer.sanitize(SecurityContext.HTML, …)` pass (strips `<script>`, `on*` handlers, `javascript:` URLs — no JS execution). **Never** put user-supplied content in an `html: true` toast.
  ```typescript
  notify.success('Đã lưu <b>hồ sơ #123</b>', { html: true });   // trusted markup → bold renders
  notify.error(userInput);                                        // default text → safe, escaped
  ```

## Accessibility

- **Live regions** — the container keeps two visually hidden regions in the DOM for its whole life:
  `role="status" aria-live="polite"` (`data-autoid="services-notify-live-polite"`) and
  `role="alert" aria-live="assertive"` (`data-autoid="services-notify-live-assertive"`). `success` / `info`
  are announced politely, `warning` / `error` assertively, as `"<title>: <message>"` (the title
  defaults to the translated type label; multi-message toasts join their messages). Regions that are
  present before the text changes are announced reliably; a toast that appears with `aria-live` on
  itself often is not. The region is cleared and rewritten, so the same message twice is read twice.
  HTML toasts announce their text content only.
- **Toasts carry no `aria-live`** — announcements go through the container only, so a message is never
  read twice.
- **Timing (WCAG 2.2.1)** — the auto-dismiss timer pauses while the pointer is over a toast **or focus
  is inside it**, and resumes only when both have left.
- **Buttons** — close and action buttons are `<button type="button">` (they never submit a surrounding
  form); the close button's accessible name is the translated `core.notify.close`.

## E2E hooks (data-* attributes)

Each rendered toast (`ToastComponent`, selector `toast`) exposes attributes on its host so `<sd-autoid-inspector>` and E2E suites can read the toast kind + content without scraping inner markup:

| Attribute | Value | Source |
|---|---|---|
| `data-autoid` | `services-notify-toast-<type>` (e.g. `services-notify-toast-success`) | `type` |
| `data-type` | `success` / `info` / `warning` / `error` | `type` |
| `data-title` | the custom title, or absent when none | `title` |
| `data-message` | the message; array messages joined with `" | "` | `message` |

The inspector surfaces these as `state.type` / `state.title` / `state.message` in its JSON export. Select a toast by kind:

```ts
// Playwright — assert a success toast appeared
await expect(page.locator('[data-autoid="services-notify-toast-success"]')).toBeVisible();
```

> Multiple toasts of the same type share the same `data-autoid` (flagged `duplicate` by the inspector) — scope by `data-message` / order if you need a specific one.

## Examples

### 1. Success after save
```typescript
import { SdNotifyService } from '@sdcorejs/angular/services/notify';
import { inject } from '@angular/core';

class EditorPage {
  private notify = inject(SdNotifyService);
  async save() {
    await this.api.post('/api/save', this.form.value);
    this.notify.success('Saved successfully');
  }
}
```

### 2. Buffered errors during bulk validation
```typescript
for (const row of invalidRows) {
  this.notify.error(`Row ${row.id}: ${row.reason}`);
}
// 500 ms later: a single toast titled "Error (N)" with all unique messages.
```

### 3. Toast with action button
```typescript
this.notify.info('File uploaded', {
  duration: 8000,
  actionLabel: 'Open',
  onAction: () => this.router.navigate(['/files', id]),
});
```

### 4. Programmatic dismissal
```typescript
this.notify.clearByType('warning');   // clear all warning toasts
// or
this.notify.clearAll();               // wipe all + cancel pending buffers
```

## Testing

### In unit / integration tests

`SdNotifyService` calls `createComponent(ToastContainerComponent, ...)` in its constructor and appends the resulting DOM node to `document.body`. This side effect must be neutralised before `TestBed.inject()` so that:
- No real Angular view is registered with `ApplicationRef`, and
- No extra DOM node is attached to the test document's `<body>`.

The recommended pattern is to spy on `document.body.appendChild` and on `ApplicationRef.attachView` **before** the service is constructed:

```typescript
import { ApplicationRef } from '@angular/core';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { SdNotifyService } from './notify.service';

describe('SdNotifyService', () => {
  let service: SdNotifyService;

  beforeEach(() => {
    spyOn(document.body, 'appendChild').and.stub();

    TestBed.configureTestingModule({
      providers: [SdNotifyService],
    });

    spyOn(TestBed.inject(ApplicationRef), 'attachView').and.stub();
    service = TestBed.inject(SdNotifyService);
  });

  afterEach(() => service.clearAll()); // cancel pending debounce timers
});
```

Key points:
- **Do NOT provide a fake `DOCUMENT`** — Angular's renderer reads `DOCUMENT` for `createElement`. Replacing it entirely breaks the DI hierarchy.
- **`fakeAsync` + `tick(500)`** is required to test buffered (`warning` / `error`) behavior.
- `service.clearAll()` in `afterEach` cancels any pending `setTimeout` so debounce timers do not bleed into subsequent tests.

### Testing teardown

To assert teardown deterministically without tearing down the whole `TestBed`, run the service inside a child `EnvironmentInjector` and destroy that:

```typescript
import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core';

const injector = createEnvironmentInjector([SdNotifyService], TestBed.inject(EnvironmentInjector));
const service = injector.get(SdNotifyService);

injector.destroy();
expect(document.body.querySelector('toast-container')).toBeNull();
```

Note this path must NOT stub `ApplicationRef.attachView` — the real attach/detach pair is what the teardown assertion exercises.

### Spec file
`projects/sdcorejs-angular/services/notify/src/notify.service.spec.ts`

Covers:
- Instantiation: created, `body.appendChild` called, initial empty signal
- `success()`: immediate add, default 3000 ms duration, custom duration, title passthrough
- `info()`: immediate add, default 3000 ms duration
- `error()` (buffered): single flush after 500 ms, default 5000 ms duration, grouping with count title, dedup of identical messages, debounce timer reset
- `warning()` (buffered): single flush after 500 ms, array input with all messages
- `remove()`: by id, unknown id no-op
- `clearAll()`: empties array, cancels pending timers
- `clearByType()`: removes only target type
- MAX_TOASTS cap: capped at 5, newest first
- `actionLabel` + `onAction` passthrough
- Signal reactivity

## Anti-patterns
- Do NOT call `error()` in tight render loops — even with debouncing, the buffer grows until flush. Filter at the source.
- Do NOT pass an array to `success()` / `info()` — only `warning` and `error` accept `string | string[]`.
- Do NOT try to mount the toast container yourself — the service already does, and the component is not exported. A second container would produce duplicate toasts.
- Do NOT depend on toast id format (`Utilities.generateUuid()`) — treat it as opaque and only use `remove(id)`.
- Do NOT use this for blocking confirmations (`Are you sure?`) — toasts dismiss themselves; use `SdConfirmService`.

## Related
- `SdConfirmService` (`@sdcorejs/angular/services/confirm`) — modal alternative for blocking interactions.
- `ToastContainerComponent` / `ToastComponent` — internal, not exported. Their position comes from `SD_NOTIFY_CONFIGURATION`.
- `Utilities.generateUuid` (`@sdcorejs/utils/fns`) — used internally for toast ids.

## Status icon presentation

The status icon uses an outlined SVG (22px) centered in a 32px circular background, matching the compact data-state presentation. Success, info, warning and error use their existing semantic `--sd-<type>-dark` / `--sd-<type>-light` tokens. The decorative icon is hidden from assistive technology; the visible title and message convey the status. Long messages wrap beside the fixed-size tile.

Notification timing, grouping, actions and sanitized HTML behavior are unchanged. A toast is 350px wide but never wider than the viewport minus 40px (20px on each side), so it fits a 320px phone screen. Enter/leave animations continue to respect `prefers-reduced-motion: reduce`.
