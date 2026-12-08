import { Directive, TemplateRef, inject, input } from '@angular/core';
import type {
  SdMapPanelDetailTemplateContext,
  SdMapPanelEmptyTemplateContext,
  SdMapPanelItem,
  SdMapPanelItemTemplateContext,
} from './map-panel.model';

/** Content of a list option, next to the chip and above the position badges. Must not hold focusable controls. */
@Directive({ selector: 'ng-template[sdMapPanelItemTemplate]', standalone: true })
export class SdMapPanelItemTemplateDirective<T = unknown> {
  /** Bind the items for strict generic template inference, or use the bare attribute. */
  readonly items = input<readonly SdMapPanelItem<T>[] | ''>('', { alias: 'sdMapPanelItemTemplate' });
  readonly template = inject<TemplateRef<SdMapPanelItemTemplateContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(
    _directive: SdMapPanelItemTemplateDirective<T>,
    _context: unknown
  ): _context is SdMapPanelItemTemplateContext<T> {
    return true;
  }
}

/** Body of the detail card of the selected item; actions go here. */
@Directive({ selector: 'ng-template[sdMapPanelDetailTemplate]', standalone: true })
export class SdMapPanelDetailTemplateDirective<T = unknown> {
  readonly items = input<readonly SdMapPanelItem<T>[] | ''>('', { alias: 'sdMapPanelDetailTemplate' });
  readonly template = inject<TemplateRef<SdMapPanelDetailTemplateContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(
    _directive: SdMapPanelDetailTemplateDirective<T>,
    _context: unknown
  ): _context is SdMapPanelDetailTemplateContext<T> {
    return true;
  }
}

/** Replaces the default empty state of the list column. */
@Directive({ selector: 'ng-template[sdMapPanelEmptyTemplate]', standalone: true })
export class SdMapPanelEmptyTemplateDirective {
  readonly template = inject<TemplateRef<SdMapPanelEmptyTemplateContext>>(TemplateRef);
  static ngTemplateContextGuard(
    _directive: SdMapPanelEmptyTemplateDirective,
    _context: unknown
  ): _context is SdMapPanelEmptyTemplateContext {
    return true;
  }
}
