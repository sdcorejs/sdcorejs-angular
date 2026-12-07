import { Directive, afterRenderEffect, effect, inject, input, output, untracked } from '@angular/core';
import { SdButton } from '@sdcorejs/angular/components/button';

/**
 * @internal Drives the "Assign to…" Action Popover of one job card through the public members of `SdButton`
 * (`popover`, `trigger()`, `menuTemplate()`, `hasActions()`). Not part of the public API.
 *
 * - The trigger leaves the Tab order: the queue is one Tab stop, the menu opens with `Shift+F10` or the Menu key.
 * - The hooks are written on the native trigger, since `sd-button` prefixes its own `autoId`.
 */
@Directive({ selector: 'sd-button[sdDispatchJobMenu]', standalone: true, exportAs: 'sdDispatchJobMenu' })
export class SdDispatchJobMenuDirective {
  readonly #button = inject(SdButton);
  /** Token of the job: `data-dispatch-menu` of the trigger. */
  readonly token = input.required<string>({ alias: 'sdDispatchJobMenu' });
  /** `data-autoid` of the trigger. */
  readonly triggerAutoId = input<string | null>(null, { alias: 'sdDispatchJobMenuAutoId' });
  /** `aria-describedby` of the trigger (the card title). */
  readonly describedBy = input<string | null>(null, { alias: 'sdDispatchJobMenuDescribedBy' });
  /** The menu opened (`true`) or closed (`false`). */
  readonly sdOpenedChange = output<boolean>();

  constructor() {
    let last = false;
    effect(() => {
      const opened = this.#button.popover.opened();
      untracked(() => {
        if (opened === last) return;
        last = opened;
        this.sdOpenedChange.emit(opened);
      });
    });
    afterRenderEffect(() => {
      const trigger = this.#button.trigger()?.nativeElement;
      const attributes: Record<string, string | null> = {
        'data-dispatch-menu': this.token(),
        'data-autoid': this.triggerAutoId(),
        'aria-describedby': this.describedBy(),
      };
      if (!trigger) return;
      trigger.tabIndex = -1;
      for (const [name, value] of Object.entries(attributes)) {
        if (value === null) trigger.removeAttribute(name);
        else if (trigger.getAttribute(name) !== value) trigger.setAttribute(name, value);
      }
    });
  }

  /** The native trigger, once rendered. */
  get trigger(): HTMLButtonElement | null {
    return this.#button.trigger()?.nativeElement ?? null;
  }

  get opened(): boolean {
    return this.#button.popover.opened();
  }

  /** Opens the menu and focuses its first enabled item; on an open menu only moves the focus to that item. */
  open(): void {
    const trigger = this.trigger;
    if (!trigger || this.#button.disabled() || !this.#button.hasActions()) return;
    this.#button.popover.open(this.#button.menuTemplate(), trigger);
  }

  /** On an open menu, moves the focus to its first enabled item (after its items changed). */
  refocus(): void {
    if (this.opened) this.open();
  }
}
