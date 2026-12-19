import type { Signal } from '@angular/core';

import type { ɵSdSavedFilterRecord } from '../saved-filters-menu/saved-filters-storage';

/**
 * Nơi giữ giá trị lọc mà khối nút đọc và gọi: phiên lọc của `sd-table`, hoặc `sd-query-bar` đứng riêng. Khối nút không giữ
 * giá trị nào.
 *
 * Nội bộ (`ɵ`): không thuộc SemVer.
 */
export interface ɵSdFilterActionsHost {
  /** Giá trị hiệu lực. `search`: có nút Tìm kiếm; `commit`: mỗi thay đổi áp dụng ngay. */
  readonly applyOn: Signal<'commit' | 'search'>;
  /** Đang lọc: có chấm đỏ và lưu được bộ lọc. */
  readonly active: Signal<boolean>;
  /** Bỏ lọc bấm được. */
  readonly canClear: Signal<boolean>;
  /** Phần đang nhập khác phần đã áp dụng: nút Tìm kiếm nền đậm. */
  readonly pending: Signal<boolean>;
  /** `false`: còn field bắt buộc trống, khoá Tìm kiếm. */
  readonly valid: Signal<boolean>;
  /** `false`: không có Bỏ lọc. */
  readonly clearable: Signal<boolean>;
  /** `undefined`: không có menu. */
  readonly saved: Signal<ɵSdSavedFiltersSource | undefined>;
  submit(): void;
  clear(): void;
}

/** Bộ lọc đã lưu của nơi dùng: lưu ở đâu, mỗi bản ghi chứa gì, chọn một bản ghi thì làm gì. */
export interface ɵSdSavedFiltersSource<T extends ɵSdSavedFilterRecord = any> {
  /** Cả khoá localStorage. */
  readonly storageKey: string;
  isRecord(value: ɵSdSavedFilterRecord & Record<string, unknown>): boolean;
  /** Phần đang nhập, đọc sau khi người dùng đặt tên. */
  content(): Omit<T, 'id' | 'name'>;
  apply(record: T): void;
}
