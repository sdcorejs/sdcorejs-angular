import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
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
import { I18nService, SdTranslatePipe } from '@sdcorejs/angular/i18n';
import { SdIcon } from '@sdcorejs/angular/modules/icon';
import type { TableFilterState } from '../../../services/table-filter/table-filter-place.util';
import type { SdTableFilterSession } from '../../../services/table-filter/table-filter-session';
import { cloneTableFilterValue } from '../../../services/table-filter/table-filter-value.util';
import {
  sdTableMobileFilterActive,
  sdTableMobileFilterClear,
  sdTableMobileFilterClearable,
  sdTableMobileFilterText,
  type SdTableMobileFilterItem,
  type SdTableMobileFilterModel,
} from '../../../services/table-filter/table-mobile-filter.util';
import { SdTableSheetHistory, sdTableSheetSwipe } from '../../mobile-sheet/mobile-sheet';
import { SdTableMobileFilterFieldComponent } from './mobile-filter-field.component';
import { sdTableMobileFilterSummary } from './mobile-filter-summary';

/**
 * Filter sheet of the phone (handoff table-mobile 5): one `sd-modal` bottom sheet with two levels — the list of
 * filters with their summary, and the page of one filter. Works on a copy of the filter values: Back keeps the page's
 * edits in the copy, Apply writes every filter and reads once, from the list or from a page. Cancel, a swipe down and the
 * scrim drop the copy.
 */
@Component({
  selector: 'mobile-filter',
  templateUrl: './mobile-filter.component.html',
  styleUrl: './mobile-filter.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [SdModal, SdButton, SdIcon, SdTranslatePipe, SdTableMobileFilterFieldComponent],
})
export class MobileFilterComponent {
  // ==========================================
  // 1. SIGNAL INPUTS
  // ==========================================
  autoIdInput = input<string | null | undefined>(undefined, { alias: 'autoId' });
  session = input.required<SdTableFilterSession>();
  cacheValues = input<Record<string, any[]> | undefined>(undefined);
  /** Filters and the query model, from the table. */
  model = input<SdTableMobileFilterModel | undefined>(undefined);

  // ==========================================
  // 2. VIEW QUERY
  // ==========================================
  readonly sheet = viewChild.required<SdModal>('sheet');
  protected readonly head = viewChild<ElementRef<HTMLElement>>('head');
  protected readonly body = viewChild<ElementRef<HTMLElement>>('body');
  protected readonly foot = viewChild<ElementRef<HTMLElement>>('foot');

  // ==========================================
  // 3. STATE — bản sao đang sửa; chỉ ghi khi Áp dụng.
  // ==========================================
  /** The copy; edited in place by the field pages. */
  readonly working = signal<TableFilterState>({ search: { term: '', filters: {} }, columnFilter: {}, columnOperator: {} });
  /** Filter whose page is open; `undefined` on the list. */
  readonly page = signal<SdTableMobileFilterItem | undefined>(undefined);
  /** Bumped when the copy changes in place, so summaries and counts follow. */
  readonly revision = signal(0);
  readonly labels = new ɵSdQueryChipLabels();
  readonly #summary = sdTableMobileFilterSummary();
  readonly #i18n = inject(I18nService);
  protected readonly text = (key: Parameters<typeof sdTableMobileFilterText>[1]) => sdTableMobileFilterText(this.#i18n, key);
  readonly #injector = inject(Injector);
  readonly #history = new SdTableSheetHistory(inject(DOCUMENT).defaultView, inject(ElementRef).nativeElement);

  // ==========================================
  // 4. COMPUTED
  // ==========================================
  autoId = computed(() => {
    const base = this.autoIdInput();
    return base ? `${base}-mobile-filter-` : '';
  });

  readonly rows = computed(() => {
    this.revision();
    const value = this.working();
    const all = this.#i18n.t('core.component.query-bar.all');
    return (this.model()?.items ?? []).map(item => {
      const summary = item.source ? this.#summary(item, value, this.labels) : '';
      return { item, summary: summary || (item.source ? all : ''), active: !!summary };
    });
  });
  readonly #active = computed(() => {
    this.revision();
    const value = this.working();
    return (this.model()?.items ?? []).filter(item => sdTableMobileFilterActive(item, value));
  });
  readonly activeCount = computed(() => this.#active().length);
  readonly canClearAll = computed(() => this.#active().some(sdTableMobileFilterClearable));
  /** The open page has something to clear. */
  readonly canClearPage = computed(() => {
    const page = this.page();
    return !!page && this.#active().some(item => item.key === page.key);
  });

  constructor() {
    effect(onCleanup => {
      const head = this.head()?.nativeElement;
      if (head) onCleanup(sdTableSheetSwipe(head, () => this.close()));
    });
    // Escape on a page goes back to the list. Focus is on the page title or Clear in the header, a control in the body, or
    // a button in the footer, so all three listen (none is focusable itself; a template listener fails the a11y lint).
    effect(onCleanup => {
      const parts = [this.head(), this.body(), this.foot()].map(part => part?.nativeElement).filter((part): part is HTMLElement => !!part);
      const listener = (event: KeyboardEvent) => this.onKeydown(event);
      for (const part of parts) part.addEventListener('keydown', listener);
      onCleanup(() => parts.forEach(part => part.removeEventListener('keydown', listener)));
    });
    inject(DestroyRef).onDestroy(() => this.#history.dispose());
  }

  // ==========================================
  // 5. PUBLIC API
  // ==========================================
  open = () => {
    this.working.set(cloneTableFilterValue(this.session().values));
    this.page.set(undefined);
    this.revision.update(value => value + 1);
    this.sheet().open();
    // why: Back closes the sheet (drops the copy) instead of leaving the page.
    this.#history.push(() => this.sheet().forceClose());
  };

  close = () => this.sheet().close();

  // ==========================================
  // 6. HANDLERS
  // ==========================================
  /** Opens the page of a filter; Back returns to the list. */
  enter(item: SdTableMobileFilterItem): void {
    if (item.disabled) return;
    this.page.set(item);
    this.#history.push(() => this.#leave(item));
    this.#focus('.sd-mobile-sheet-title');
  }

  /** Back / Escape on a page: back to the list, the edits stay in the copy. */
  back(): void {
    const item = this.page();
    if (!item) return;
    this.#history.release(1);
    this.#leave(item);
  }

  onApply = () => {
    this.sheet().close();
    this.session().applySheet(this.working());
  };

  onCancel = () => {
    // Local working state — không ghi gì khi cancel, chỉ đóng sheet.
    this.sheet().close();
  };

  /** "Clear all": empties every filter of the copy that is not required; Apply still writes it. */
  clearAll(): void {
    this.#clear((this.model()?.items ?? []).filter(sdTableMobileFilterClearable));
    this.#focusTitle();
  }

  /** "Clear" on a page: that filter only. */
  clearPage(): void {
    const item = this.page();
    if (item) this.#clear([item]);
    this.#focusTitle();
  }

  onChanged(): void {
    this.revision.update(value => value + 1);
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || !this.page()) return;
    // why: Escape on a page goes back to the list; the sheet must not see it and close.
    event.stopPropagation();
    event.preventDefault();
    this.back();
  }

  /** Every close path ends here: drop the history entries the sheet pushed. */
  onClosed(): void {
    this.#history.release();
    this.page.set(undefined);
  }

  #clear(items: readonly SdTableMobileFilterItem[]): void {
    const ctx = this.model()?.ctx;
    if (!ctx) return;
    this.working.set(items.reduce((value, item) => sdTableMobileFilterClear(item, value, ctx), this.working()));
    this.revision.update(revision => revision + 1);
  }

  #leave(item: SdTableMobileFilterItem): void {
    this.page.set(undefined);
    this.#focus(`[data-filter-key="${CSS.escape(item.key)}"]`);
  }

  /** The Clear button leaves with the last value it cleared; the title takes its focus. */
  #focusTitle(): void {
    this.#focus('.sd-mobile-sheet-title');
  }

  #focus(selector: string): void {
    afterNextRender(
      () => {
        // why: the page title sits in the sheet header, the rows in its body; both are under the modal root.
        const root = this.head()?.nativeElement.closest('.sd-modal-root') ?? this.body()?.nativeElement;
        root?.querySelector<HTMLElement>(selector)?.focus();
      },
      { injector: this.#injector }
    );
  }
}
