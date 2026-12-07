import { Directive, TemplateRef, inject, input } from '@angular/core';

/** Context of `ng-template[sdPrintLabel]`, rendered once per label cell. */
export interface SdPrintLabelContext<T = unknown> {
  /** The item. */
  readonly $implicit: T;
  /** Index of the item in `items`. */
  readonly index: number;
  /** Copy of the item, from `0` to `copies - 1`. */
  readonly copy: number;
  /**
   * Leaves this cell out of the print: the cell gets an error frame in the preview, the warning counts it and
   * `sdError` emits once for it. Later calls for the same cell are ignored.
   */
  readonly fail: (message: string) => void;
}

/**
 * Template of one label. The sheet switches to label mode and repeats it for every item × copy:
 * `<ng-template sdPrintLabel let-item let-fail="fail">`. Bind the items (`[sdPrintLabel]="items"`) for a typed
 * `let-item` under strict templates.
 */
@Directive({ selector: 'ng-template[sdPrintLabel]', standalone: true })
export class SdPrintLabelDirective<T = unknown> {
  /** Only used to infer `T`; the sheet reads its own `items` input. */
  readonly items = input<readonly T[] | null | undefined | ''>('', { alias: 'sdPrintLabel' });
  readonly template = inject<TemplateRef<SdPrintLabelContext<T>>>(TemplateRef);

  static ngTemplateContextGuard<T>(_directive: SdPrintLabelDirective<T>, _context: unknown): _context is SdPrintLabelContext<T> {
    return true;
  }
}
