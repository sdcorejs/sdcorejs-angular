import type { Signal, TemplateRef } from '@angular/core';
import type { SdSearch } from '@sdcorejs/angular/forms/models';
import type { Operator } from '@sdcorejs/utils/models';

/** Giá trị của một ô `values` / `lazy-values`. */
type SearchSelection = string | number | boolean | (string | number)[];

interface BaseSearchFilter<TData, TValue> {
  /** Tên field: khoá của `filterReq.search.filters` và field của `pagingReq.filters`. */
  field: string;
  title: string;
  /**
   * Giá trị ban đầu, cũng là giá trị sau khi Bỏ lọc. Signal: giá trị dùng chung của ứng dụng (ví dụ tenant đang chọn) —
   * thắng giá trị đã lưu, và đổi lúc nào thì bảng nhận lúc đó.
   */
  default?: TValue | null | Signal<TValue | null | undefined>;
  /** Chưa có giá trị thì bảng không đọc dữ liệu. Ô luôn hiện, kể cả với `invisible`; chỉ `hidden` mới ẩn được nó. */
  required?: boolean;
  /**
   * Ẩn lúc đầu; người dùng bật lại ở Thiết lập › Bộ lọc (`config.visible: true`). Chỉ có tác dụng với Search bar: ở
   * Query bar mọi ô đều nằm trong danh sách điều kiện. Cùng nghĩa với `columns[].invisible`.
   */
  invisible?: boolean;
  /**
   * Ẩn hẳn ô: người dùng không thấy và không bật lại được. Giá trị vẫn có tác dụng và vẫn phải có nếu `required`. Bỏ lọc
   * và bộ lọc đã lưu không đổi giá trị này. Cùng nghĩa với `columns[].hidden`.
   */
  hidden?: boolean | Signal<boolean>;
  /** Hiện nhưng không sửa được. Bỏ lọc và bộ lọc đã lưu không đổi giá trị này. */
  disabled?: boolean | Signal<boolean>;
  /** Operator gửi đi thay cho operator mặc định của loại ô, ví dụ tìm chính xác: `'EQUAL'`. */
  defaultOperator?: Operator;
  /** Dữ liệu riêng của ứng dụng. */
  data?: TData;
  /** Chạy khi người dùng đổi giá trị, không chờ nút Tìm kiếm. Giá trị do ứng dụng, cache hay liên kết đặt thì không gọi. */
  onChange?: (value: any) => void;
}

interface TextSearchFilter<TData> extends BaseSearchFilter<TData, string> {
  type: 'string';
}

interface NumberSearchFilter<TData> extends BaseSearchFilter<TData, number> {
  type: 'number';
}

interface BooleanSearchFilter<TData> extends BaseSearchFilter<TData, boolean> {
  type: 'boolean';
  option?: {
    displayOnTrue?: string;
    displayOnFalse?: string;
  };
}

/** Cần `defaultOperator: 'GREATER_OR_EQUAL'` hoặc `'LESS_OR_EQUAL'`; không có thì ô không tạo điều kiện nào. */
interface DateSearchFilter<TData> extends BaseSearchFilter<TData, Date | string> {
  type: 'date';
  minDate?: string | number | Date;
  maxDate?: string | number | Date;
}

/** Như `date`, so theo thời điểm thay vì theo ngày. */
interface DateTimeSearchFilter<TData> extends BaseSearchFilter<TData, Date | string> {
  type: 'datetime';
  minDate?: string | number | Date;
  maxDate?: string | number | Date;
}

interface DateRangeSearchFilter<TData> extends BaseSearchFilter<TData, { from?: Date | string | null; to?: Date | string | null }> {
  type: 'daterange';
  enableTime?: boolean;
  minDate?: string | number | Date;
  maxDate?: string | number | Date;
}

interface ValuesSearchFilter<TData> extends BaseSearchFilter<TData, SearchSelection> {
  type: 'values';
  option: {
    valueField: string;
    displayField: string;
    items: any[] | (() => Promise<any[]>);
    selection?: 'AUTOCOMPLETE' | 'MULTIPLE' | 'MULTIPLEAUTOCOMPLETE';
  };
}

interface LazyValuesSearchFilter<TData> extends BaseSearchFilter<TData, SearchSelection> {
  type: 'lazy-values';
  option: {
    valueField: string;
    displayField: string;
    items: SdSearch;
    selection?: 'MULTIPLE';
  };
}

/** Ô do ứng dụng vẽ. Query bar không hiện loại này, và bảng `type: 'local'` không lọc dòng theo nó. */
interface CustomSearchFilter<TData> extends BaseSearchFilter<TData, any> {
  type: 'custom';
  /** Nhận `{ form, filters, autoId }`; ghi giá trị vào `filters[field]`. */
  filterDef?: TemplateRef<any>;
}

/** Một ô lọc của `filter.search.filters`. */
export type SdTableSearchFilter<TData = unknown> =
  | TextSearchFilter<TData>
  | NumberSearchFilter<TData>
  | BooleanSearchFilter<TData>
  | DateSearchFilter<TData>
  | DateTimeSearchFilter<TData>
  | DateRangeSearchFilter<TData>
  | ValuesSearchFilter<TData>
  | LazyValuesSearchFilter<TData>
  | CustomSearchFilter<TData>;

/** Phần lọc phía trên bảng: ô từ khoá và các ô lọc. Dùng cho cả Search bar lẫn Query bar (`filter.mode`). */
export interface SdTableOptionSearch {
  /** Field tìm gần đúng theo từ khoá (CONTAIN), nối với `equalFields` bằng OR. Không cần có trong `columns`. */
  containFields?: string[];
  /** Field tìm chính xác theo từ khoá (EQUAL), nối với `containFields` bằng OR. */
  equalFields?: string[];
  placeholder?: string;
  /** Các ô lọc, nối với nhau bằng AND. */
  filters?: SdTableSearchFilter[];
  /**
   * Không có ô từ khoá: bảng chỉ có các ô lọc.
   * @defaultValue false
   */
  hideKeyword?: boolean;
}

/** Từ khoá và giá trị các ô của `filter.search`, theo `field`. */
export interface SdTableSearchValue {
  term: string;
  filters: Record<string, unknown>;
}
