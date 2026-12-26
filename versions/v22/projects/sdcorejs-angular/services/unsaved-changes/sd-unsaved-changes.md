# Unsaved Changes

Scoped registry for dirty state, confirmation, browser unload protection, Angular route guards, FormGroup snapshots, and additive close hooks.

## Import

```ts
import {
  SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER,
  type SdUnsavedChangesPromptContext,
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

`canSave` (optional) says whether `save` stores the changes. It defaults to `true` when `save` is set; set `canSave: false` when `save` only takes the current value as saved (the page saves through its own button). The prompt offers "Lưu và rời" only when every changed watcher can save, because `registration.save()` of a watcher without a real save only marks it saved. `canSave: true` without `save` is ignored, and a custom adapter that still answers `'save'` when `context.canSave` is `false` stays on the page: nothing is saved or marked saved.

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

The built-in guard checks the destination. It skips background tabs that will stay open and includes them when leaving the shell. A custom guard calling `confirmLeave({ scope, reason: 'navigation' })` cannot see the destination. Use `confirmLeave({ reason: 'manual' })` on the shell route before removing all tabs. See [Browser and SSR behavior](#browser-and-ssr-behavior).

## FormGroup adapter

```ts
readonly formRef = registerSdUnsavedChangesForm(this.unsaved, this.form, {
  id: 'customer-form',
  scope: this.customerId,
  save: value => this.api.save(value),
});
```

Without a `save` option the registration has `canSave: false`: its `save()` only takes the current value as the new snapshot, so the prompt does not offer "Lưu và rời" for it.

The adapter snapshots `getRawValue()`. `reset()` and `discard()` restore that snapshot unless custom callbacks are supplied. A successful `save()` promotes the saved value (the one passed to the `save` option) to the new snapshot. An edit made while `save` runs is not part of it: the form keeps that change and `save()` resolves `false`, so "Lưu và rời" stays on the page. When the `save` option writes the stored record back into the form, have it mark the form pristine (`form.markAsPristine()`, or `markPristine()` of the registration in `'value'` mode) so the written value counts as saved. Destroying the registration unsubscribes from `form.events`.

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
      confirm: (context: SdUnsavedChangesPromptContext) => openSaveDiscardCancelDialog(context),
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

- A single `beforeunload` listener protects the page while any watcher is dirty or its `isDirty` check throws. A failed check keeps protection in place even if it is the only watcher. Both `dirty()` and `hasChanges(scope)` report possible changes when a matching watcher fails. A signal change or removing the watcher lets the service evaluate the page again.
- The listener is removed as soon as the registry becomes clean and during service teardown.
- `SD_UNSAVED_CHANGES_WINDOW` may be overridden for tests or SSR; `null` is supported.
- Confirmation and watcher callback exceptions fail closed, as does a watcher whose `isDirty`, `canSave` or `save` throws when read. A navigation prompt reads only the watchers it covers, so a broken watcher of a background tab does not keep the open page.
- `save` reports a failure by returning `false` or throwing; a `save` that returns nothing counts as saved, so await the request inside it. `saveAll()` and "Lưu và rời" stop at the first failure, and the prompt then stays on the page without a message: show the error from `save` itself.
- A navigation prompt (`reason: 'navigation'`, used by `sdUnsavedChangesGuard` and `sdPageFormLeaveGuard`) leaves out the watchers of pages that `sd-tab-router-outlet` keeps alive in a background tab: leaving the open tab neither asks about, saves nor discards their changes, which are still there when their tab is opened again. A navigation that leaves the route rendering the outlet (logging out of the shell, for example) removes those tabs too, so the built-in guards then ask about every tab. An outlet removed another way (an `@if` in the layout, `[disabled]`) is not detected: ask first with `confirmLeave({ reason: 'manual' })`, which covers every tab. A custom guard that calls `confirmLeave({ reason: 'navigation' })` does not know the target and always leaves background tabs out. This holds for watchers registered while the page is created (a field initializer or the constructor, as `registerSdUnsavedChangesForm` is usually called); a watcher registered later belongs to every prompt, and registering the same id once at creation and once later gives two registrations.
- `confirmLeave` with reason `'close'` or `'manual'`, `hasChanges()`, `dirty`, `saveAll()` / `discardAll()` and the `beforeunload` prompt cover every watcher of the scope. A close guard created inside a tab page covers that tab only (see [Modal, drawer, and tab close hooks](#modal-drawer-and-tab-close-hooks)).
- A request made synchronously inside `adapter.confirm` shares the pending prompt for the same scope. Each registration runs its chosen action once per answer. A thrown adapter error cancels the request, and the next request can ask again. Different scopes have independent prompts. A prompt that needs watchers an open prompt did not ask about (a tab close while the navigation prompt of the open tab is showing) asks again once the first prompt allows leaving; when the first one stays, so does the second.
- A prompt acts only on the watchers it listed. A new dirty watcher, or a previously saved form edited again while a later form saves, gets one follow-up prompt. Further unconfirmed changes keep the user on the page. A callback that leaves its dirty source set does not run twice for the same answer.
- While the save or discard chosen in a prompt is still running, another prompt of the same scope that would leave those watchers stays on the page, whether they are still dirty or not: the save can still fail. It does not wait for them, since a `save` that starts a navigation and awaits it would then never finish. A `save` used by "Lưu và rời" should not navigate: that navigation is cancelled, and the one the user asked for continues once the save succeeds.
