import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { SdButton } from '@sdcorejs/angular/components/button';
import { SdModal } from '@sdcorejs/angular/components/modal';
import { ɵSdQueryChipLabels } from '@sdcorejs/angular/components/query-bar';
import { I18nService } from '@sdcorejs/angular/i18n';
import {
  sdTableMobileFilterActive,
  sdTableMobileFilterClear,
  sdTableMobileFilterText,
  type SdTableMobileFilterItem,
} from '../../../services/table-filter/table-mobile-filter.util';
import { copyTableFilterField, copyTableFilterState, type TableFilterState } from '../../../services/table-filter/table-filter-place.util';
import type { SdTableFilterSession } from '../../../services/table-filter/table-filter-session';
import type { SdTableQueryContext } from '../../../services/table-filter/table-query-bar.util';
import { cloneTableFilterValue } from '../../../services/table-filter/table-filter-value.util';
import { SdTableSheetHistory, sdTableSheetSwipe } from '../../mobile-sheet/mobile-sheet';
import { SdTableMobileFilterFieldComponent } from './mobile-filter-field.component';

/**
 * Sheet of one filter, opened from its chip (handoff table-mobile 4). Works on a copy: Apply writes that filter and
 * reads once; Cancel, the scrim, a swipe down, Escape and Back drop the copy.
 */
@Component({
  selector: 'sd-table-mobile-field-sheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdModal, SdButton, SdTableMobileFilterFieldComponent],
  templateUrl: './mobile-field-sheet.component.html',
  styleUrl: './mobile-field-sheet.component.scss',
})
export class SdTableMobileFieldSheetComponent {
  readonly session = input.required<SdTableFilterSession>();
  readonly autoIdInput = input<string | null | undefined>(undefined, { alias: 'autoId' });
  readonly cacheValues = input<Record<string, any[]> | undefined>(undefined);
  readonly labels = input<ɵSdQueryChipLabels>(new ɵSdQueryChipLabels());
  readonly sheet = viewChild.required<SdModal>('sheet');
  protected readonly head = viewChild<ElementRef<HTMLElement>>('head');
  readonly item = signal<SdTableMobileFilterItem | undefined>(undefined);
  readonly working = signal<TableFilterState | undefined>(undefined);
  readonly revision = signal(0);
  readonly #i18n = inject(I18nService);
  protected readonly text = (key: Parameters<typeof sdTableMobileFilterText>[1]) => sdTableMobileFilterText(this.#i18n, key);
  readonly #changes = inject(ChangeDetectorRef);
  readonly #history = new SdTableSheetHistory(inject(DOCUMENT).defaultView, inject(ElementRef).nativeElement);
  readonly ctx = input<SdTableQueryContext>();
  readonly autoId = computed(() => {
    const base = this.autoIdInput();
    const field = this.item()?.name;
    return base && field ? `${base}-mobile-filter-${field}` : undefined;
  });
  /** The filter has something to clear. */
  readonly canClear = computed(() => {
    this.revision();
    const item = this.item();
    const working = this.working();
    return !!item && !!working && sdTableMobileFilterActive(item, working);
  });
  constructor() {
    effect(onCleanup => {
      const head = this.head()?.nativeElement;
      if (head) onCleanup(sdTableSheetSwipe(head, () => this.cancel()));
    });
    inject(DestroyRef).onDestroy(() => this.#history.dispose());
  }

  open(item: SdTableMobileFilterItem): void {
    this.item.set(item);
    this.working.set(cloneTableFilterValue(this.session().values));
    this.revision.update(value => value + 1);
    // why: render the title first; Material puts the focus on the title (cdkFocusInitial) as soon as the sheet attaches.
    this.#changes.detectChanges();
    this.sheet().open();
    // why: Back closes the sheet (drops the copy) instead of leaving the page.
    this.#history.push(() => this.sheet().forceClose());
  }

  cancel(): void {
    this.sheet().close();
  }

  /** "Clear": empties this filter in the copy; Apply still writes it. */
  clear(): void {
    const item = this.item();
    const working = this.working();
    const ctx = this.ctx();
    if (!item || !working || !ctx) return;
    this.working.set(sdTableMobileFilterClear(item, working, ctx));
    this.revision.update(value => value + 1);
    // why: the Clear button leaves with the value it cleared; the title takes its focus.
    this.head()?.nativeElement.querySelector<HTMLElement>('.sd-mobile-sheet-title')?.focus();
  }

  apply(): void {
    const filter = this.item()?.filter;
    const working = this.working();
    if (!filter || !working) return;
    const next = copyTableFilterState(this.session().values);
    copyTableFilterField(filter, next, working);
    this.sheet().close();
    this.session().applySheet(next);
  }

  /** Every close path ends here: drop the history entry the sheet pushed and the copy. */
  onClosed(): void {
    this.#history.release();
    this.item.set(undefined);
    this.working.set(undefined);
  }

  onChanged(): void {
    this.revision.update(value => value + 1);
  }
}
