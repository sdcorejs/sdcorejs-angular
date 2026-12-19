import { CommonModule } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  isSignal,
  model,
  output,
  Signal,
} from '@angular/core';
import { SdBadge } from '@sdcorejs/angular/components/badge';
import { SdOperator, ɵsdOperatorHasValue } from '@sdcorejs/angular/components/operator';
import { SdDate } from '@sdcorejs/angular/forms/date';
import { SdInput } from '@sdcorejs/angular/forms/input';
import { SdInputNumber } from '@sdcorejs/angular/forms/input-number';
import type { SdSearch } from '@sdcorejs/angular/forms/models';
import { SdSelect } from '@sdcorejs/angular/forms/select';
import { SdDateRange } from '@sdcorejs/angular/forms/date-range';
import { OPERATORS } from '@sdcorejs/utils/constants';
import { Operator } from '@sdcorejs/utils/models';
import { SdTableColumn } from '../../../models/table-column.model';
import { isDefaultControlFilter } from '../../../services/table-filter/table-filter-operator.util';
import type { TableFilterEdit } from '../../../services/table-filter/table-filter-session';

const NO_OPERATORS: readonly Operator[] = [];

@Component({
  selector: 'column-filter',
  templateUrl: './column-filter.component.html',
  styleUrl: './column-filter.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [CommonModule, SdOperator, SdInput, SdInputNumber, SdSelect, SdDate, SdDateRange, SdBadge],
})
export class ColumnFilterComponent {
  // ==========================================
  // 1. SIGNAL INPUTS
  // ==========================================
  autoIdInput = input<string | null | undefined>(undefined, { alias: 'autoId' });
  column = input.required<SdTableColumn>();
  columnFilter = input<Record<string, any>>({});
  cacheValues = input<Record<string, any[]> | undefined>(undefined);
  // 2-way bind từ parent: parent đọc/ghi operator hiện tại của column.
  operator = model<Operator | undefined>(undefined);
  // Khi true (mobile context): gán column.title vào [label] của các control con
  // để parent không phải render <label> riêng. Default false (desktop inline).
  isMobile = input(false, { transform: booleanAttribute });
  /** Đổi sau mỗi lần giá trị trong `columnFilter` bị thay từ ngoài (Bỏ lọc, chọn bộ lọc đã lưu, `setFilter()`). */
  syncRevision = input(0);

  // ==========================================
  // 2. SIGNAL OUTPUTS
  // ==========================================
  /** Giá trị trong ô vừa đổi, kể cả khi người dùng đang gõ. */
  filterInput = output<void>();
  /** Người dùng đổi xong: chọn giá trị hoặc xoá ô, bấm Enter, hay rời ô. */
  filterChange = output<TableFilterEdit>();

  // ==========================================
  // 3. COMPUTED
  // ==========================================
  // autoId final = `${base}-inline-${column.field}`
  autoId = computed(() => {
    const base = this.autoIdInput();
    const field = this.column()?.field ?? '';
    return base ? `${base}-inline-${field}` : '';
  });

  // Cho phép parent custom filter qua templateRef (column.filter.filterDef).
  templateRef = computed(() => this.column()?.filter?.filterDef);

  // Label cho control con khi isMobile=true. column.title có thể là string hoặc { title, templateRef }.
  // Trả undefined khi không phải mobile → control không hiển thị label (giữ behavior desktop cũ).
  label = computed<string | undefined>(() => {
    if (!this.isMobile()) return undefined;
    const col = this.column();
    const title = col?.title;
    if (!title) return col?.field;
    return typeof title === 'string' ? title : title.title || col?.field;
  });

  // Danh sách operator hiển thị theo đúng thứ tự `filter.operator.list` của cột (handoff sd-operator B3); mục không có
  // trong OPERATORS bị bỏ.
  operators = computed(() => {
    const col = this.column();
    if (!col?.filter?.disabled && col?.filter?.operator?.enable) {
      const out: (typeof OPERATORS)[number][] = [];
      for (const value of col.filter.operator.list ?? []) {
        const entry = OPERATORS.find(e => e.value === value);
        if (entry) out.push(entry);
      }
      return out;
    }
    return [];
  });

  // Chỉ các Operator value cho phép — truyền vào <sd-operator [operators]>.
  operatorValues = computed(() => this.operators().map(o => o.value));

  // Operator nằm trong control mặc định dưới dạng chip tiền tố (thiết kế đợt 2 · G). Template custom (filterDef)
  // và filter split (split-number / split-date, hai control) giữ sd-operator rời vì không chèn chip vào được.
  // why: danh sách đúng một operator cũng giữ sd-operator rời — control sẽ tự đặt operator đó, tức phát
  // operatorChange lúc khởi tạo, mà hợp đồng của column-filter giữ nguyên thời điểm emit.
  operatorInControl = computed(() => {
    const col = this.column();
    return !!col && this.operatorValues().length > 1 && isDefaultControlFilter(col);
  });

  /**
   * Cột đang có giá trị filter: sd-operator rời đổi sang tông primary. why: method chứ không computed — `columnFilter`
   * là object cha sửa tại chỗ, computed không thấy thay đổi.
   */
  hasFilterValue(): boolean {
    const field = this.column()?.field;
    return !!field && ɵsdOperatorHasValue(this.columnFilter()?.[field]);
  }

  // Operator truyền xuống control mặc định; mảng rỗng cố định khi operator nằm ngoài để input không đổi mỗi lượt CD.
  controlOperators = computed<readonly Operator[]>(() => (this.operatorInControl() ? this.operatorValues() : NO_OPERATORS));

  // Items cho sd-select khi column type = values / lazy-values
  items = computed<any[] | Signal<any[]> | SdSearch>(() => {
    const col = this.column();
    const cache = this.cacheValues();
    if (col?.type === 'values') {
      const optItems = col.option?.items;
      if (Array.isArray(optItems)) return optItems;
      if (isSignal(optItems)) return optItems as Signal<any[]>;
      return cache?.[col.field] || [];
    }
    if (col?.type === 'lazy-values') {
      return col.option.items;
    }
    return [];
  });

  constructor() {
    // Khởi tạo default { from: null, to: null } cho split-date / split-number / daterange.
    // Chạy trước lần render đầu nên template thấy giá trị đã init — không cần markForCheck.
    effect(() => {
      const col = this.column();
      const filter = this.columnFilter();
      // why: `columnFilter` là object bảng sửa tại chỗ, effect không tự thấy giá trị mới.
      this.syncRevision();
      if (!col || !filter) return;
      if (col.type === 'date' || col.type === 'time' || col.type === 'datetime') {
        if (col.filter?.type !== 'date') {
          filter[col.field] = filter[col.field] || { from: null, to: null };
        }
      }
      if (col.type === 'number' && col.filter?.type === 'split-number') {
        filter[col.field] = filter[col.field] || { from: null, to: null };
      }
    });
  }

  // ==========================================
  // 4. HANDLERS
  // ==========================================
  edit(value: unknown): void {
    this.columnFilter()[this.column().field] = value;
    this.filterInput.emit();
  }

  /**
   * Ghi một đầu của filter tách đôi (split-number / split-date) vào columnFilter dùng chung. Ghi tại chỗ vào object
   * { from, to } đang có; nếu bảng đã đặt lại columnFilter (xoá lọc, setFilter) làm mất object đó thì tạo lại.
   */
  setRangeEnd(field: string, end: 'from' | 'to', value: unknown): void {
    const filter = this.columnFilter();
    const range = filter[field];
    if (range && typeof range === 'object') range[end] = value;
    else filter[field] = { from: null, to: null, [end]: value };
    this.filterInput.emit();
  }
}
