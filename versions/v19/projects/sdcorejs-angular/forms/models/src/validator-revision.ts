import { WritableSignal, signal } from '@angular/core';
import { AbstractControl } from '@angular/forms';

const revisions = new WeakMap<AbstractControl, WritableSignal<number>>();

function revisionOf(control: AbstractControl): WritableSignal<number> {
  let revision = revisions.get(control);
  if (!revision) revisions.set(control, (revision = signal(0)));
  return revision;
}

/** Reactive read: the caller recomputes when `markValidatorsChanged` runs for the same control. */
export function trackValidators(control: AbstractControl): void {
  revisionOf(control)();
}

/**
 * The connector applies validators with `emitEvent: false`, so the consumer's `statusChanges` stays quiet and
 * `control.events` reports nothing. This tells `sdFormControlState` that `errors` and `invalid` may have changed.
 */
export function markValidatorsChanged(control: AbstractControl): void {
  revisionOf(control).update(value => value + 1);
}
