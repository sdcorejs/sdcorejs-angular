import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input, model } from '@angular/core';
import { Operator } from '@sdcorejs/utils/models';
import { SdTranslatePipe } from '@sdcorejs/angular/i18n';
import { ɵSdOperatorItem, ɵsdOperatorResolver } from './operator-items';

let nextOperatorGroupId = 0;

/**
 * Mọi operator cho phép bày sẵn thành chip có icon và nhãn, chọn bằng một lần chạm — cho chỗ rộng như bộ lọc trên điện
 * thoại. Chỗ hẹp dùng `sd-operator` (một icon mở menu). Hai component dùng chung `OPERATORS`, i18n và icon.
 *
 * - từ hai operator: nhóm radio;
 * - đúng một operator, hoặc `readonly`: một chip chỉ để đọc, tô màu primary;
 * - không có operator nào: không render gì và host không chiếm chỗ.
 */
@Component({
  selector: 'sd-operator-group',
  templateUrl: './operator-group.component.html',
  styleUrl: './operator-group.component.scss',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdTranslatePipe],
  host: {
    class: 'sd-operator-group',
    '[class.sd-operator-group--empty]': '!items().length && !single()',
  },
})
export class SdOperatorGroup {
  readonly #operators = ɵsdOperatorResolver();
  readonly #id = `sd-operator-group-${++nextOperatorGroupId}`;

  /** Operator hiện tại — binding hai chiều [(model)]. */
  model = model<Operator | undefined>();

  /** Danh sách operator cho phép, giữ nguyên thứ tự truyền vào. */
  operators = input<readonly Operator[]>([]);

  /** Nhãn hiện phía trên, cũng là tên của nhóm. Không truyền thì nhóm chỉ có tên cho trình đọc màn hình. */
  label = input<string | null | undefined>();

  /** Khoá mọi lựa chọn. */
  disabled = input(false, { transform: booleanAttribute });

  /** Chỉ hiện operator hiện tại, không cho đổi. */
  readonly = input(false, { transform: booleanAttribute });

  /** data-autoId của nhóm hoặc chip chỉ đọc; mỗi lựa chọn là `<autoId>-<OPERATOR>`. */
  autoId = input<string>();

  readonly #allowed = computed(() => this.#operators.items(this.operators()));

  /** Các lựa chọn của nhóm; rỗng khi không có gì để chọn. */
  protected readonly items = computed<ɵSdOperatorItem[]>(() => (this.readonly() || this.#allowed().length < 2 ? [] : this.#allowed()));

  /** Operator duy nhất để hiện khi không có gì để chọn. */
  protected readonly single = computed<ɵSdOperatorItem | undefined>(() => {
    if (this.items().length) return undefined;
    const model = this.model();
    if (model) return this.#operators.items([model])[0];
    const allowed = this.#allowed();
    return allowed.length === 1 ? allowed[0] : undefined;
  });

  protected readonly labelId = `${this.#id}-label`;
  protected readonly radioName = `${this.#id}-radio`;

  protected select(value: Operator): void {
    this.model.set(value);
  }
}
