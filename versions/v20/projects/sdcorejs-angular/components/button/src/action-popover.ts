import { ConnectedPosition, Overlay, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { DestroyRef, InjectionToken, TemplateRef, ViewContainerRef, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import type { SdButtonItem } from './button-item.component';
import type { SdButtonItemDivider } from './button-item-divider.component';

export const SD_BUTTON_ENTRY = new InjectionToken<SdButtonItem | SdButtonItemDivider>('SD_BUTTON_ENTRY');

const POSITIONS: ConnectedPosition[] = [
  { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 4 },
  { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -4 },
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
];

/**
 * Overlay of the `sd-button-item` menu; deliberately independent of action data and callbacks. When it opens and closes
 * (press, hover, keys of the trigger) is decided by `SdButton`.
 */
export class SdActionPopover {
  static #nextId = 0;
  readonly id = `sd-action-popover-${SdActionPopover.#nextId++}`;
  readonly opened = signal(false);
  readonly #overlay = inject(Overlay);
  readonly #views = inject(ViewContainerRef);
  #ref?: OverlayRef;
  #trigger?: HTMLElement;
  #subscriptions = new Subscription();
  #focused?: HTMLElement;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.close());
  }

  /** Opens next to `trigger` and focuses the first (`last`: the last) enabled item; on an open menu only moves the focus. */
  open(template: TemplateRef<unknown>, trigger: HTMLElement, last = false, focus = true): void {
    if (this.opened()) {
      if (focus) this.focus(last ? -1 : 0);
      return;
    }
    this.#trigger = trigger;
    const position = this.#overlay
      .position()
      .flexibleConnectedTo(trigger)
      .withPositions(POSITIONS)
      .withViewportMargin(8)
      .withPush(true)
      .withFlexibleDimensions(true);
    const ref = this.#overlay.create({
      positionStrategy: position,
      scrollStrategy: this.#overlay.scrollStrategies.reposition(),
      maxWidth: 'calc(100vw - 16px)',
      maxHeight: 'calc(100dvh - 16px)',
    });
    this.#ref = ref;
    this.opened.set(true);
    ref.attach(new TemplatePortal(template, this.#views)).detectChanges();
    // why: bấm phần kia của cùng một nút không phải bấm ra ngoài; nút tự quyết định đóng hay mở.
    const owner = trigger.closest('sd-button') ?? trigger;
    this.#subscriptions.add(
      ref.outsidePointerEvents().subscribe(event => {
        if (!owner.contains(event.target as Node)) this.close();
      })
    );
    if (focus) this.focus(last ? -1 : 0);
  }

  close(restore = false): void {
    const trigger = this.#trigger;
    this.#subscriptions.unsubscribe();
    this.#subscriptions = new Subscription();
    this.#ref?.dispose();
    this.#ref = undefined;
    this.#focused = undefined;
    this.opened.set(false);
    if (restore && trigger?.isConnected && !trigger.matches(':disabled')) trigger.focus();
  }

  private items(): HTMLElement[] {
    return Array.from(this.#ref?.overlayElement.querySelectorAll<HTMLElement>('.sd-action-item:not([aria-disabled="true"])') ?? []);
  }

  focus(index: number): void {
    const items = this.items();
    const target = items.length
      ? items[(index + items.length) % items.length]
      : this.#ref?.overlayElement.querySelector<HTMLElement>('[role="menu"]');
    target?.focus();
    this.#focused = target ?? undefined;
  }

  /** Run after rendering so removed/disabled definitions cannot leave focus on a stale item. */
  reconcile(): void {
    if (!this.opened()) return;
    if (!this.#trigger?.isConnected) {
      this.close();
      return;
    }
    if (this.#focused && (!this.#focused.isConnected || this.#focused.matches('[aria-disabled="true"]'))) this.focus(0);
    this.#ref?.updatePosition();
  }

  keydown(event: KeyboardEvent): void {
    const items = this.items();
    const index = items.indexOf(event.target as HTMLElement);
    switch (event.key) {
      case 'ArrowDown':
        this.focus(index + 1);
        break;
      case 'ArrowUp':
        this.focus(index < 0 ? -1 : index - 1);
        break;
      case 'Home':
        this.focus(0);
        break;
      case 'End':
        this.focus(-1);
        break;
      case 'Escape':
        this.close(true);
        break;
      case ' ':
        // why: Space kích hoạt mọi menuitem; `<button>` tự làm, `<a>` thì trình duyệt chỉ cuộn trang.
        if (!(event.target instanceof HTMLAnchorElement)) return;
        event.target.click();
        break;
      case 'Tab':
        this.close(true);
        event.stopPropagation();
        return;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
  }
}
