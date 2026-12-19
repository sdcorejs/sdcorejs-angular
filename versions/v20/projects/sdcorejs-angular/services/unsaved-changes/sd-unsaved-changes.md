# Unsaved Changes

Scoped registry for dirty state, confirmation, browser unload protection, Angular route guards, FormGroup snapshots, and additive close hooks.

## Import

```ts
import {
  SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER,
  SdUnsavedChangesService,
  createSdUnsavedChangesCloseGuard,
  registerSdUnsavedChangesForm,
  sdUnsavedChangesGuard,
} from '@sdcorejs/angular/services/unsaved-changes';
```

## Register a watcher

```ts
readonly dirty = signal(false);
readonly unsaved = inject(SdUnsavedChangesService);
readonly registration = this.unsaved.register({
  id: 'customer-editor',
  scope: this.customerId,
  isDirty: this.dirty,
  message: 'Customer has unsaved changes.',
  save: async () => {
    await this.api.save();
    this.dirty.set(false);
  },
  discard: () => this.dirty.set(false),
});
```

`canSave` (optional) says whether `save` stores the changes. It defaults to `true` when `save` is set; set `canSave: false` when `save` only takes the current value as saved (the page saves through its own button). The prompt offers "Lưu và rời" only when every changed watcher can save, because `registration.save()` of a watcher without a real save only marks it saved.

`id` is idempotent inside one `scope`. The same id may be reused in a different scope. Always call `registration.destroy()` when a feature-scoped registration is no longer valid.

## Router guard

```ts
export const routes: Routes = [
  {
    path: 'customers/:id',
    component: CustomerEditorComponent,
    canDeactivate: [sdUnsavedChangesGuard],
  },
];
```

The default functional guard checks the whole registry, except pages kept alive in a background tab of `sd-tab-router-outlet` (see [Browser and SSR behavior](#browser-and-ssr-behavior)). For a feature scope, call `confirmLeave({ scope, reason: 'navigation' })` from a small application guard.

## FormGroup adapter

```ts
readonly formRef = registerSdUnsavedChangesForm(this.unsaved, this.form, {
  id: 'customer-form',
  scope: this.customerId,
  save: value => this.api.save(value),
});
```

Without a `save` option the registration has `canSave: false`: its `save()` only takes the current value as the new snapshot, so the prompt does not offer "Lưu và rời" for it.

The adapter snapshots `getRawValue()`. `reset()` and `discard()` restore that snapshot unless custom callbacks are supplied. A successful `save()` promotes the saved value to the new snapshot. Destroying the registration unsubscribes from `form.events`.

`dirty` picks what counts as a change:

- `'control'` (default): the form's own `dirty` flag. Typing a value back to what it was still counts.
- `'value'`: dirty only while `getRawValue()` differs from the snapshot (dates by time, arrays and objects by content). `sd-page-form` pages use it with `sdPageFormLeaveGuard` (see `modules/layout/components/page/sd-page.md`).

```ts
registerSdUnsavedChangesForm(this.unsaved, this.form, { id: 'product-form', dirty: 'value' });
```

## Modal, drawer, and tab close hooks

```ts
readonly beforeClose = createSdUnsavedChangesCloseGuard(this.unsaved, {
  scope: this.customerId,
});
```

```html
<sd-modal [beforeClose]="beforeClose" (sdCloseError)="report($event)">...</sd-modal>
<sd-side-drawer [beforeClose]="beforeClose" (sdCloseError)="report($event)">...</sd-side-drawer>
<sd-tab [beforeClose]="beforeClose" (closeError)="report($event)">...</sd-tab>
```

> The error event is `sdCloseError` on `<sd-modal>` / `<sd-side-drawer>` but `closeError` on `<sd-tab>` — the two prefixed names shipped that way in earlier releases and renaming them would break consumers.

The hooks are additive. Without `beforeClose`, close remains synchronous and backward-compatible. With a hook, concurrent close requests share one promise. `false`, a thrown error, or a rejected promise keeps the surface open.

For tab-router pages, inject `SD_TAB` and assign the same guard to `tab.beforeClose`. TabRouter also fails closed when the callback throws or rejects. A guard created inside a tab page (a field initializer or the constructor) asks only about that tab and about watchers registered outside any tab; one created elsewhere asks about every watcher of its scope. Closing a tab, even the open one, does not run the route guard, so `beforeClose` is the only protection then.

## Custom confirmation adapter

```ts
providers: [
  {
    provide: SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER,
    useValue: {
      confirm: async context => openSaveDiscardCancelDialog(context),
    },
  },
];
```

An adapter returns `'save'`, `'discard'`, `'cancel'`, or a boolean (`true` means discard). The built-in adapter opens the themed Core confirm dialog with the watcher message (or `core.service.unsaved-changes.message`) under the title `core.service.unsaved-changes.title`:

- When the context can save (`context.canSave`: every changed watcher has `canSave`), three buttons through `SdConfirmService.withActions`: **Ở lại** (i18n `.stay`, focused) → `'cancel'`, **Bỏ thay đổi** (`.discard`) → `'discard'`, **Lưu và rời** (`.save`) → `'save'`, which saves the watchers the prompt asked about that still have changes when the user answers, and leaves only when every save succeeds. The buttons carry `data-confirm-action="cancel" | "discard" | "save"`.
- Otherwise two buttons through `SdConfirmService.confirm`: **Ở lại** → `'cancel'`, **Bỏ thay đổi** → `'discard'`.
- Closing the dialog without a choice stays (`'cancel'`).

Earlier releases used `window.confirm`; provide your own adapter to keep that. `SdUnsavedChangesPromptContext` carries `reason`, `scope`, `message`, `watchers` and `canSave`.

To ask differently for one prompt only, pass `adapter` to `confirmLeave`; the provided adapter stays the default for every other call:

```ts
service.confirmLeave({ reason: 'navigation', adapter: { confirm: context => openMyDialog(context) } });
```

## Service API

| Member                   | Purpose                                                    |
| ------------------------ | ---------------------------------------------------------- |
| `registrations`          | Read-only signal of active registration refs.              |
| `dirty`                  | `true` when any active watcher is dirty.                   |
| `register(watcher)`      | Register or return the existing ref for the same scope/id on the same page (each tab of `sd-tab-router-outlet` is a page, known when `register` runs while the page is created). |
| `hasChanges(scope?)`     | Check the whole registry or one scope.                     |
| `confirmLeave(options?)` | Prompt once per scope; `adapter` overrides the default.    |
| `saveAll(scope?)`        | Save dirty watchers sequentially; stop on failure.         |
| `resetAll(scope?)`       | Reset dirty watchers sequentially; stop on failure.        |
| `discardAll(scope?)`     | Discard dirty watchers sequentially; stop on failure.      |

## Browser and SSR behavior

- A `beforeunload` listener exists only while at least one watcher is dirty.
- The listener is removed as soon as the registry becomes clean and during service teardown.
- `SD_UNSAVED_CHANGES_WINDOW` may be overridden for tests or SSR; `null` is supported.
- Confirmation and watcher callback exceptions fail closed.
- `save` reports a failure by returning `false` or throwing; a `save` that returns nothing counts as saved, so await the request inside it. `saveAll()` and "Lưu và rời" stop at the first failure, and the prompt then stays on the page without a message: show the error from `save` itself.
- A navigation prompt (`reason: 'navigation'`, used by `sdUnsavedChangesGuard` and `sdPageFormLeaveGuard`) leaves out the watchers of pages that `sd-tab-router-outlet` keeps alive in a background tab: leaving the open tab neither asks about, saves nor discards their changes, which are still there when their tab is opened again. A navigation that leaves the route rendering the outlet (logging out of the shell, for example) removes those tabs too, so the built-in guards then ask about every tab. An outlet removed another way (an `@if` in the layout, `[disabled]`) is not detected: ask first with `confirmLeave({ reason: 'manual' })`, which covers every tab. A custom guard that calls `confirmLeave({ reason: 'navigation' })` does not know the target and always leaves background tabs out. This holds for watchers registered while the page is created (a field initializer or the constructor, as `registerSdUnsavedChangesForm` is usually called); a watcher registered later belongs to every prompt, and registering the same id once at creation and once later gives two registrations.
- `confirmLeave` with reason `'close'` or `'manual'`, `hasChanges()`, `dirty`, `saveAll()` / `discardAll()` and the `beforeunload` prompt cover every watcher of the scope. A close guard created inside a tab page covers that tab only (see [Modal, drawer, and tab close hooks](#modal-drawer-and-tab-close-hooks)).
- Prompt coalescing is scope-aware, so one scope cannot reuse another scope's decision. A prompt that needs watchers an open prompt did not ask about (a tab close while the navigation prompt of the open tab is showing) asks again once the first prompt allows leaving; when the first one stays, so does the second.
- An answer applies to the watchers the prompt asked about. A watcher that changes while the dialog is open is neither saved nor discarded by that answer: when the answer allows leaving, one more prompt asks about it (once; watchers already answered are not asked again).
