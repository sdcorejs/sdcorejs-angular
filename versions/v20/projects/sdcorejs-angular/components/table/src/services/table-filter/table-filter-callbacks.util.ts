import { Operator } from '@sdcorejs/utils/models';
import type { SdDateTimeService } from '@sdcorejs/angular/services/date-time';
import { SdTableColumn } from '../../models/table-column.model';
import { readTableFilterField, type TableFilterField, type TableFilterState } from './table-filter-place.util';
import { sameTableFilterValue } from './table-filter-value.util';

const safely = (callback: () => void): void => {
  try {
    callback();
  } catch (error) {
    // why: callback của app lỗi không được chặn các callback còn lại hay việc áp dụng bộ lọc.
    console.error(error);
  }
};

/**
 * Chạy callback của những bộ lọc vừa đổi giữa `previous` và `next`:
 * - ô của `filter.search`: `onChange(value)`, trừ loại `custom` (template của ứng dụng tự lo sự kiện);
 * - cột: `filter.operatorChange(column, operator)` khi operator đổi, rồi `filter.onChange(value, column, columnFilter)`.
 *
 * `next` là giá trị đang nhập của bảng, không phải bản sao: callback nhận đúng object mà template đang giữ. Bộ lọc nào đã đổi
 * thì xét xong trước khi gọi callback đầu tiên: giá trị do một callback đặt (`setFilter()`) không phải người dùng đổi.
 */
export const runTableFilterCallbacks = (args: {
  fields: readonly TableFilterField[];
  previous: TableFilterState;
  next: TableFilterState;
  operatorChange?: (column?: SdTableColumn, operator?: Operator) => void;
  dates?: Pick<SdDateTimeService, 'toFormat' | 'parse'>;
}): void => {
  const { previous, next, dates } = args;
  const entries = args.fields.map(field => ({
    field,
    changed: !sameTableFilterValue(readTableFilterField(field, previous), readTableFilterField(field, next), { type: field.type, dates }),
    operatorChanged: field.kind === 'column' && next.columnOperator[field.field] !== previous.columnOperator[field.field],
  }));
  for (const { field, changed, operatorChanged } of entries) {
    if (field.kind === 'search') {
      if (changed && field.item.type !== 'custom') safely(() => field.item.onChange?.(readTableFilterField(field, next)));
      continue;
    }
    const column = field.column as unknown as SdTableColumn;
    const operator = next.columnOperator[field.field];
    if (operatorChanged && operator) safely(() => args.operatorChange?.(column, operator));
    if (changed) safely(() => column.filter?.onChange?.(readTableFilterField(field, next) as never, column, next.columnFilter));
  }
};
