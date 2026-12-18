import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  untracked,
} from '@angular/core';
import { SdButton } from '@sdcorejs/angular/components/button';
import { I18nService } from '@sdcorejs/angular/i18n';

import { ɵSdQueryPanelButtonDirective } from '../panel/query-panel-button.directive';
import { ɵSdSavedFiltersLead, ɵSdSavedFiltersPanel } from '../saved-filters-menu/saved-filters-panel.component';
import { ɵSdSavedFilterRecord } from '../saved-filters-menu/saved-filters-storage';
import type { ɵSdFilterActionsHost } from './filter-actions.model';

/**
 * Khối nút ở cuối hàng lọc, chung cho Search bar và Query bar của `sd-table` và cho `sd-query-bar` đứng riêng: Tìm kiếm, Bỏ
 * lọc và menu bộ lọc đã lưu. Mọi luật về icon, chấm đỏ, nền đậm, khoá và có menu hay không chỉ viết ở đây.
 *
 * |                   | có bộ lọc đã lưu                       | không có                                             |
 * | ----------------- | -------------------------------------- | ---------------------------------------------------- |
 * | `applyOn: search` | Tìm kiếm, kiêm nút mở menu             | Tìm kiếm, Bỏ lọc ghép bên trái khi bỏ được           |
 * | `applyOn: commit` | nút mở menu                            | Bỏ lọc; `clearInBox` thì không có nút nào            |
 *
 * Nội bộ (`ɵ`): không thuộc SemVer.
 */
@Component({
  selector: 'sd-filter-actions',
  templateUrl: './filter-actions.component.html',
  styleUrl: './filter-actions.component.scss',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdButton, ɵSdQueryPanelButtonDirective, ɵSdSavedFiltersPanel],
  host: { '[class.c-empty]': 'empty()' },
})
export class ɵSdFilterActions {
  readonly #i18n = inject(I18nService);
  readonly #injector = inject(Injector);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly actions = input.required<ɵSdFilterActionsHost>();
  /** Nơi dùng tự vẽ Bỏ lọc khi khối không có nút nào khác (Query bar: trong ô nhập). */
  readonly clearInBox = input(false, { transform: booleanAttribute });
  /** Trả về `false`: rê chuột không mở menu, vì nơi dùng đang mở chỗ nhập giá trị. Hỏi lúc rê chuột. */
  readonly menuOnHover = input<() => boolean>(() => true);
  /** Tiền tố `data-autoid`. */
  readonly autoId = input<string | undefined>(undefined);
  /** Phần sau tiền tố của nút chỉ mở menu. `sd-query-bar` đứng riêng giữ tên đã phát hành là `saved-filters`. */
  readonly menuRole = input('options');

  /** Nút Bỏ lọc vừa ẩn lúc đang giữ tiêu điểm, và khối không có nút nào nhận thay. */
  readonly focusLost = output<void>();

  readonly searchable = computed(() => this.actions().applyOn() === 'search');
  readonly saved = computed(() => this.actions().saved());
  /** Có nút Bỏ lọc riêng. Bỏ lọc trong menu thì không. */
  readonly ownClear = computed(() => this.actions().clearable() && !this.saved() && (this.searchable() || !this.clearInBox()));
  readonly empty = computed(() => !this.searchable() && !this.saved() && !this.ownClear());

  readonly clearLabel = computed(() => this.#i18n.t('core.component.query-bar.clear-all'));
  readonly pendingLabel = computed(() => this.#i18n.t('core.component.query-bar.pending'));
  readonly searchLabel = computed(() => {
    const label = this.#i18n.t('core.component.query-bar.search');
    // why: chỉ đổi giá trị của field bắt buộc thì có thay đổi mà không "đang lọc": không có chấm, nên cũng không có nhãn ẩn.
    return this.actions().pending() && !this.actions().active() ? `${label}. ${this.pendingLabel()}` : label;
  });
  readonly menuLabel = computed(() => this.#i18n.t('core.component.query-bar.saved-filters.tooltip'));
  readonly searchType = computed(() => (this.actions().pending() ? 'fill' : 'light'));
  /** Nhãn ẩn đi cùng chấm đỏ và nền đậm. */
  readonly stateLabel = computed(() => {
    const actions = this.actions();
    const states = [
      actions.active() && this.#i18n.t('core.component.query-bar.active'),
      this.searchable() && actions.pending() && this.pendingLabel(),
    ];
    return states.filter(Boolean).join('. ') || undefined;
  });
  readonly clearItem = computed<ɵSdSavedFiltersLead | undefined>(() =>
    this.actions().clearable()
      ? { label: this.clearLabel(), icon: 'cleaning_services', disabled: !this.actions().canClear(), autoId: this.autoIdOf('clear') }
      : undefined
  );

  readonly isRecord = (record: ɵSdSavedFilterRecord & Record<string, unknown>): boolean => !!this.saved()?.isRecord(record);
  readonly content = (): object => this.saved()?.content() ?? {};

  constructor() {
    // why: nút ẩn đi là mất tiêu điểm. Theo dõi chính lúc đó vì Bỏ lọc có thể xong muộn (hỏi xác nhận, gọi API).
    effect(() => {
      if (this.ownClear() && !this.actions().canClear()) untracked(() => this.#passClearFocusOn());
    });
  }

  autoIdOf(role: string): string | null {
    const base = this.autoId();
    return base ? `${base}-${role}` : null;
  }

  #passClearFocusOn(): void {
    if (!this.#host.querySelector('.c-clear')?.contains(this.#host.ownerDocument.activeElement)) return;
    afterNextRender(
      () => {
        const search = this.#host.querySelector<HTMLElement>('.c-search button:not(:disabled)');
        if (search) search.focus();
        else this.focusLost.emit();
      },
      { injector: this.#injector }
    );
  }
}
