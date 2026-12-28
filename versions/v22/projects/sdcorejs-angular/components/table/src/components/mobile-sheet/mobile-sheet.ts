import { DOCUMENT } from '@angular/common';
import { ElementRef, inject } from '@angular/core';
import { NavigationSkipped, NavigationStart, Router, ROUTES, Scroll } from '@angular/router';
import { filter, Subscription, take } from 'rxjs';

/** Drag distance after which a released handle closes the sheet. */
export const SD_TABLE_SHEET_DISMISS_DISTANCE = 80;

/**
 * Browser Back for the phone sheets (handoff table-mobile 15.6). Each level pushes one history entry with the same URL
 * and state, so the router sees no navigation; Back pops the entry and runs the level's handler instead of leaving the
 * page. When the UI closes levels itself, `release` takes their entries back off the history.
 *
 * The sheets open `sd-modal` with `closeOnNavigation: false`, otherwise Material would close them on that popstate.
 *
 * Off while the table sits in an overlay (a dialog, a bottom sheet): every popstate, the ones `release` causes
 * included, makes Material close that overlay (`closeOnNavigation`). Back then closes the overlay, as before.
 */
export class SdTableSheetHistory {
  readonly #window: Window | null;
  readonly #owner: Element | null;
  readonly #router: Pick<Router, 'events'> | null;
  #scrollEvent?: Subscription;
  readonly #levels: (() => void)[] = [];
  /** URL when the first level opened; `release` leaves the history alone once the page moved on. */
  #href?: string;
  /** `popstate` events caused by `release` (history.go), not by the user. */
  #ignore = 0;
  /** Tasks that wait for those events. */
  readonly #tasks: (() => void)[] = [];
  #listening = false;
  readonly #onPopState = (): void => {
    this.#keepScroll();
    if (this.#ignore > 0) {
      this.#ignore--;
      this.#sync();
      if (!this.#ignore) this.#tasks.splice(0).forEach(task => task());
      return;
    }
    const back = this.#levels.pop();
    this.#sync();
    back?.();
  };

  /** `owner`: an element of the table, to tell whether it sits in an overlay. `router`: the router of the app, if any. */
  constructor(window: Window | null, owner?: Element | null, router?: Pick<Router, 'events'> | null) {
    this.#window = window;
    this.#owner = owner ?? null;
    this.#router = router ?? null;
  }

  get depth(): number {
    return this.#levels.length;
  }

  /** Opens a level: Back now runs `onBack` (which must not call `release`). */
  push(onBack: () => void): void {
    const window = this.#window;
    if (!window || this.#owner?.closest('.cdk-overlay-pane')) return;
    if (!this.#levels.length) this.#href = window.location.href;
    this.#levels.push(onBack);
    this.#sync();
    window.history.pushState(window.history.state, '');
  }

  /**
   * The UI closed `count` levels itself (all by default): drop their entries from the history. When the URL changed
   * since the first level opened (the router navigated, the app wrote query params), the entries are only forgotten:
   * going back would undo that navigation.
   */
  release(count = this.#levels.length): void {
    const window = this.#window;
    const levels = Math.min(count, this.#levels.length);
    if (!window || !levels) return;
    this.#levels.splice(this.#levels.length - levels, levels);
    if (window.location.href !== this.#href) {
      this.#sync();
      return;
    }
    // why: history.go() is asynchronous; the popstate it causes must not run another level's handler.
    this.#ignore++;
    this.#sync();
    window.history.go(-levels);
  }

  /**
   * Runs `task` at once, or after the popstate of a pending `release`. For a task that opens a dialog: Material closes
   * every open dialog on that popstate, so one opened right after `release` would vanish.
   */
  whenSettled(task: () => void): void {
    if (this.#ignore) this.#tasks.push(task);
    else task();
  }

  /** Destroy: stop listening. A sheet that was open has already released its levels when its modal closed. */
  dispose(): void {
    this.#levels.length = 0;
    this.#tasks.length = 0;
    this.#ignore = 0;
    this.#scrollEvent?.unsubscribe();
    this.#sync();
  }

  /**
   * The router skips the navigation of our popstate (same URL), but with `scrollPositionRestoration` it still scrolls the
   * page to the top, or to the anchor of the URL. Puts the page back in the same task, before anything is painted.
   */
  #keepScroll(): void {
    const window = this.#window;
    if (!window || !this.#router) return;
    this.#scrollEvent?.unsubscribe();
    this.#scrollEvent = this.#router.events
      .pipe(
        filter(event => event instanceof Scroll || event instanceof NavigationStart),
        take(1)
      )
      .subscribe(event => {
        // A real navigation came first: its scrolling is wanted.
        if (!(event instanceof Scroll) || !(event.routerEvent instanceof NavigationSkipped)) return;
        const { scrollX: left, scrollY: top } = window;
        // why: the router scrolls right after this event. 'instant' also stops the animation of `scroll-behavior: smooth`.
        queueMicrotask(() => window.scrollTo({ left, top, behavior: 'instant' }));
      });
  }

  /** One listener while a level is open or a release is pending. */
  #sync(): void {
    const needed = this.#levels.length > 0 || this.#ignore > 0;
    if (needed === this.#listening || !this.#window) return;
    this.#listening = needed;
    if (needed) this.#window.addEventListener('popstate', this.#onPopState);
    else this.#window.removeEventListener('popstate', this.#onPopState);
  }
}

/** History of one phone sheet of a table, for the component that owns the sheet. Call it in an injection context. */
export function injectSdTableSheetHistory(): SdTableSheetHistory {
  // why: Router is provided in root; asking for it in an app without routes would create one.
  const router = inject(ROUTES, { optional: true }) ? inject(Router) : null;
  return new SdTableSheetHistory(inject(DOCUMENT).defaultView, inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, router);
}

/**
 * Swipe down on the handle and header of a bottom sheet (`element` inside the Material container) to close it. The
 * container follows the finger; a release past `SD_TABLE_SHEET_DISMISS_DISTANCE` calls `onDismiss`, a shorter one puts
 * it back. Listeners are passive (they never cancel scrolling); the dragged area has `touch-action: none` in CSS.
 * Returns the cleanup.
 */
export const sdTableSheetSwipe = (element: HTMLElement, onDismiss: () => void): (() => void) => {
  let start: number | undefined;
  let distance = 0;
  const container = (): HTMLElement | null => element.closest<HTMLElement>('.mat-bottom-sheet-container, .mat-mdc-bottom-sheet-container');
  const reset = (): void => {
    const panel = container();
    if (panel) {
      panel.style.transition = '';
      panel.style.transform = '';
    }
    start = undefined;
    distance = 0;
  };
  const down = (event: PointerEvent): void => {
    if (event.button !== 0 || (event.target as Element | null)?.closest('button, a, input')) return;
    start = event.clientY;
    distance = 0;
    // why: keep receiving moves when the finger leaves the header while the sheet follows it. Throws for a pointer
    // that is no longer active; the drag then works without capture.
    try {
      element.setPointerCapture?.(event.pointerId);
    } catch {
      /* not capturable */
    }
    const panel = container();
    if (panel) panel.style.transition = 'none';
  };
  const move = (event: PointerEvent): void => {
    if (start === undefined) return;
    distance = Math.max(0, event.clientY - start);
    const panel = container();
    if (panel) panel.style.transform = distance ? `translateY(${distance}px)` : '';
  };
  const up = (): void => {
    if (start === undefined) return;
    const dismiss = distance > SD_TABLE_SHEET_DISMISS_DISTANCE;
    reset();
    if (dismiss) onDismiss();
  };
  const options: AddEventListenerOptions = { passive: true };
  element.addEventListener('pointerdown', down, options);
  element.addEventListener('pointermove', move, options);
  element.addEventListener('pointerup', up, options);
  element.addEventListener('pointercancel', reset, options);
  return () => {
    element.removeEventListener('pointerdown', down);
    element.removeEventListener('pointermove', move);
    element.removeEventListener('pointerup', up);
    element.removeEventListener('pointercancel', reset);
  };
};
