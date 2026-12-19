import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdIcon } from '@sdcorejs/angular/modules/icon';

/**
 * Chip từ khoá của `sd-query-bar`: luôn đứng sau các chip điều kiện. Bấm vào chữ thì thanh đưa chữ về ô nhập để sửa.
 *
 * Nội bộ: không export khỏi entry point.
 */
@Component({
  selector: 'sd-query-term-chip',
  templateUrl: './term-chip.component.html',
  styleUrl: './term-chip.component.scss',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdIcon],
})
export class SdQueryTermChip {
  readonly #i18n = inject(I18nService);

  readonly term = input.required<string>();
  /** Đang được chọn bằng Backspace từ ô nhập. */
  readonly selected = input(false);
  /** `data-autoid` của nút sửa; nút xoá thêm `-clear`. */
  readonly autoId = input<string | null>(null);

  readonly edit = output<void>();
  readonly remove = output<void>();

  readonly editLabel = computed(() => this.#i18n.t('core.component.query-bar.edit-term', { term: this.term() }));
  readonly removeLabel = computed(() => this.#i18n.t('core.component.query-bar.search-clear'));
}
