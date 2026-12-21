import { signal } from '@angular/core';
import { FormGroup, PristineChangeEvent, type AbstractControl, type ControlEvent } from '@angular/forms';
import { CanDeactivateFn } from '@angular/router';
import { SdUnsavedChangesConfirmOptions, SdUnsavedChangesMaybeAsync, SdUnsavedChangesRegistration } from './unsaved-changes.model';
import { ɵcaptureSdUnsavedChangesOwner } from './unsaved-changes.owner';
import { SdUnsavedChangesService } from './unsaved-changes.service';
import { inject } from '@angular/core';

export interface SdUnsavedChangesFormOptions<TValue> {
  readonly id: string;
  readonly scope?: unknown;
  readonly message?: string;
  readonly save?: (value: TValue) => SdUnsavedChangesMaybeAsync<void | boolean>;
  readonly reset?: (form: FormGroup) => SdUnsavedChangesMaybeAsync<void | boolean>;
  readonly discard?: (form: FormGroup) => SdUnsavedChangesMaybeAsync<void | boolean>;
  /**
   * `'control'` (default): the form's own `dirty` flag. `'value'`: dirty only while the value differs from the
   * saved one, so a value typed back to what it was is no change, whether or not the field marks its control dirty.
   * In `'value'` mode each control's saved value is the one it holds once it has joined the form (an `<sd-*>`
   * field registers and writes its model after this call), and it is taken again when the form or the control is
   * marked pristine, on `save()`, `reset()`, `discard()` and on `markPristine()` of the registration. A page that
   * loads another record into the same form calls `markPristine()` once the record is in.
   */
  readonly dirty?: 'control' | 'value';
}

export function registerSdUnsavedChangesForm<TValue extends Record<string, unknown>>(
  service: SdUnsavedChangesService,
  form: FormGroup,
  options: SdUnsavedChangesFormOptions<TValue>
): SdUnsavedChangesRegistration {
  let snapshot = cloneValue(form.getRawValue()) as TValue;
  const valueMode = options.dirty === 'value';
  // why: `<sd-*>` fields join the form in an effect after this call and write their model with `emitEvent: false`;
  // some of them write a user edit without marking the control dirty, or mark it only after the value. The saved
  // value of a control is therefore not tied to its dirty flag: it is read once the task that added the control
  // ends (its model is in by then), and again whenever the form or the control is marked pristine.
  const pending = new Set<string>();
  let settleQueued = false;
  const keyOf = (control: AbstractControl): string | undefined => {
    let current: AbstractControl | null = control;
    while (current && current.parent !== form) current = current.parent;
    return current ? Object.entries(form.controls).find(([, child]) => child === current)?.[0] : undefined;
  };
  const takeBaseline = (keys: Iterable<string>): void => {
    if (!valueMode) return;
    const value = form.getRawValue() as Record<string, unknown>;
    const baseline = snapshot as Record<string, unknown>;
    for (const key of keys) {
      if (key in form.controls) baseline[key] = cloneValue(value[key]);
      pending.delete(key);
    }
  };
  const readFormDirty = (): boolean => {
    if (!valueMode) return form.dirty;
    const value = form.getRawValue() as Record<string, unknown>;
    const baseline = snapshot as Record<string, unknown>;
    return Object.keys(form.controls).some(key => !pending.has(key) && !sameValue(value[key], baseline[key]));
  };
  const dirty = signal(readFormDirty());
  // Times the whole form was taken as saved (marked pristine, `markPristine()`): a `save` that sees one while it runs
  // leaves the saved state to it.
  let takenAsSaved = 0;
  const settle = (): void => {
    settleQueued = false;
    takeBaseline([...pending]);
    dirty.set(readFormDirty());
  };
  const trackControls = (event?: ControlEvent): void => {
    const baseline = snapshot as Record<string, unknown>;
    for (const key of Object.keys(baseline)) {
      if (!(key in form.controls)) delete baseline[key];
    }
    for (const key of Object.keys(form.controls)) {
      if (!(key in baseline) && !pending.has(key)) pending.add(key);
    }
    // `form.events` reports the form's own pristine state, with the control that changed it as source.
    if (event instanceof PristineChangeEvent) {
      const key = event.source === form ? undefined : keyOf(event.source);
      if (event.pristine) takeBaseline(event.source === form ? Object.keys(form.controls) : key === undefined ? [] : [key]);
      // A field that marks dirty before writing (as Angular's value accessors do) still holds the value before
      // the edit: a control that joined in this very task gets that value as its saved value.
      else if (key !== undefined && pending.has(key)) takeBaseline([key]);
    }
    if (pending.size && !settleQueued) {
      settleQueued = true;
      queueMicrotask(settle);
    }
  };
  if (valueMode) trackControls();
  const subscription = form.events.subscribe(event => {
    if (event instanceof PristineChangeEvent && event.pristine && event.source === form) {
      takenAsSaved++;
      if (!valueMode) snapshot = cloneValue(form.getRawValue()) as TValue;
    }
    if (valueMode) trackControls(event);
    dirty.set(readFormDirty());
  });
  const resetToSnapshot = (): void => {
    form.reset(cloneValue(snapshot));
    form.markAsPristine();
    takeBaseline(Object.keys(form.controls));
    dirty.set(false);
  };
  const registration = service.register({
    id: options.id,
    scope: options.scope,
    message: options.message,
    isDirty: dirty,
    // Without `options.save`, save() only takes the current value as the new baseline: nothing is stored.
    canSave: !!options.save,
    save: async () => {
      // why: what is stored is the value `save` was given. An edit made while it runs (the "Save and leave" dialog is
      // closed by then) is not in it: the form keeps that change and `save()` resolves `false`, so the prompt stays.
      const value = form.getRawValue() as TValue;
      const saved = cloneValue(value) as Record<string, unknown>;
      const marks = takenAsSaved;
      const result = options.save ? await Promise.resolve(options.save(value)) : undefined;
      if (result === false) return false;
      // The callback may have applied the server response and marked it pristine, followed by another user edit.
      if (marks !== takenAsSaved) return !readFormDirty();
      const current = form.getRawValue() as Record<string, unknown>;
      if (Object.keys(saved).some(key => key in form.controls && !sameValue(current[key], saved[key]))) {
        // The saved value is what discard and reset restore, and what 'value' mode compares the edit with.
        snapshot = { ...snapshot, ...saved } as TValue;
        for (const key of Object.keys(saved)) pending.delete(key);
        dirty.set(readFormDirty());
        return !dirty();
      }
      snapshot = cloneValue(form.getRawValue()) as TValue;
      pending.clear();
      form.markAsPristine();
      dirty.set(false);
      return true;
    },
    reset: async () => {
      const result = options.reset ? await Promise.resolve(options.reset(form)) : undefined;
      if (result === false) return false;
      if (!options.reset) resetToSnapshot();
      else {
        form.markAsPristine();
        takeBaseline(Object.keys(form.controls));
        dirty.set(false);
      }
      return true;
    },
    discard: async () => {
      const result = options.discard ? await Promise.resolve(options.discard(form)) : undefined;
      if (result === false) return false;
      if (!options.discard) resetToSnapshot();
      else {
        form.markAsPristine();
        takeBaseline(Object.keys(form.controls));
        dirty.set(false);
      }
      return true;
    },
    cleanup: () => subscription.unsubscribe(),
  });
  if (!valueMode) return registration;
  // why: in value mode `markPristine()` means "the current value is saved": the form keeps reporting later edits.
  // The registry's own `markPristine()` pins the registration clean until a prompt resets it.
  return {
    ...registration,
    markPristine: () => {
      takenAsSaved++;
      snapshot = cloneValue(form.getRawValue()) as TValue;
      pending.clear();
      form.markAsPristine();
      dirty.set(false);
    },
  };
}

export function createSdUnsavedChangesCloseGuard(
  service: SdUnsavedChangesService,
  options: Omit<SdUnsavedChangesConfirmOptions, 'reason'> = {}
): () => Promise<boolean> {
  // why: guard tạo trong trang của một tab (field initializer) chỉ hỏi về tab đó; đóng tab nền không được bỏ hay lưu thay
  // đổi của tab đang mở. Tạo ngoài injection context thì hỏi mọi watcher như trước.
  const owner = ɵcaptureSdUnsavedChangesOwner();
  return () => service.ɵconfirmClose(owner, options);
}

export const sdUnsavedChangesGuard: CanDeactivateFn<unknown> = (_component, _route, _state, next) =>
  inject(SdUnsavedChangesService).ɵconfirmNavigation(next);

function cloneValue<T>(value: T): T {
  if (value instanceof Date) return new Date(value.getTime()) as T;
  if (Array.isArray(value)) return value.map(item => cloneValue(item)) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, cloneValue(item)])) as T;
  }
  return value;
}

function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((item, index) => sameValue(item, b[index]));
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const aKeys = Object.keys(a);
    const bKeys = Object.keys(b);
    return (
      aKeys.length === bKeys.length &&
      aKeys.every(key => sameValue((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]))
    );
  }
  return false;
}
