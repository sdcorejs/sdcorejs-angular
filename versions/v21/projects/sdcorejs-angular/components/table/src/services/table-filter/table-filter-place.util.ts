import type { SdDateTimeService } from '@sdcorejs/angular/services/date-time';
import type { Operator } from '@sdcorejs/utils/models';
import type { SdTableColumnAnyRow, SdTableColumnNormal } from '../../models/table-column.model';
import { isNoDataColumnOperator } from './table-filter-operator.util';
import { isEmptyTableFilterValue, sameTableFilterValue } from './table-filter-value.util';
import type { SdTableOptionFilter, TableFilterValue } from './table-filter.model';
import type { SdTableSearchFilter, SdTableSearchValue } from './table-search.model';
import { isSearchFilterDisabled, isSearchFilterHidden } from './table-search.util';

// Một danh sách cho mọi bộ lọc của bảng: ô của `filter.search` và cột. Trả lời từng bộ lọc có chỗ hiện ở giao diện đang
// dùng hay không, và có phải do ứng dụng giữ hay không. Nội bộ.

/** Giao diện lọc đang hiện. Điện thoại có giao diện riêng, bất kể `filter.mode`. */
export type TableFilterView = 'search-bar' | 'query-bar' | 'mobile';

/** Giá trị lọc với đủ các phần. */
export interface TableFilterState {
  search: SdTableSearchValue;
  columnFilter: Record<string, any>;
  columnOperator: Record<string, Operator>;
}

export const tableFilterState = (value: TableFilterValue | undefined): TableFilterState => ({
  search: { term: value?.search?.term ?? '', filters: value?.search?.filters ?? {} },
  columnFilter: value?.columnFilter ?? {},
  columnOperator: value?.columnOperator ?? {},
});

/** Bản sao nông: đổi field nào ở bản sao thì bản gốc không đổi. */
export const copyTableFilterState = (state: TableFilterState): TableFilterState => ({
  search: { term: state.search.term, filters: { ...state.search.filters } },
  columnFilter: { ...state.columnFilter },
  columnOperator: { ...state.columnOperator },
});

export interface TableFilterFieldBase {
  /** `search:<field>` hoặc `column:<field>`; cũng là khoá chip trên Query bar. */
  key: string;
  field: string;
  title: string;
  /** Loại dùng khi so giá trị (`sameTableFilterValue`). */
  type: string;
  required: boolean;
  /**
   * Do ứng dụng giữ: ô `hidden` / `disabled`, cột `hidden` trong option, cột `filter.disabled`. Người dùng không đổi được,
   * nên không tính là đang lọc, không lưu, Bỏ lọc và bộ lọc đã lưu không đụng tới.
   */
  appOwned: boolean;
  /** Người dùng đang thấy, hoặc tự mở ra được. Bộ lọc của người dùng mà không có chỗ thì không được giữ giá trị. */
  placed: boolean;
  /** Lý do Query bar không hiện được bộ lọc này, bất kể giao diện đang dùng; `undefined` là hiện được. */
  offBar?: string;
  /** Vẽ bằng template của ứng dụng: giá trị có thể đổi tại chỗ mà bảng không được báo. */
  template: boolean;
}

export type TableFilterField =
  | (TableFilterFieldBase & { kind: 'search'; item: SdTableSearchFilter })
  | (TableFilterFieldBase & { kind: 'column'; column: SdTableColumnNormal<any> });

export const tableColumnTitle = (column: SdTableColumnAnyRow): string =>
  (typeof column.title === 'string' ? column.title : column.title?.title) || column.field;

interface BarLimits {
  /** `filter.queryBar.exclude`. */
  exclude: ReadonlySet<string>;
  /** Field có template `sdTableFilterDef`. */
  filterDefs: ReadonlySet<string>;
}

const searchFilterOffBar = (item: SdTableSearchFilter, limits: BarLimits): string | undefined => {
  if (isSearchFilterHidden(item)) return 'hidden filter (its value and required check still apply)';
  if (item.type === 'custom') return 'custom filter';
  if (limits.filterDefs.has(item.field)) return 'sdTableFilterDef template';
  if (limits.exclude.has(item.field)) return 'listed in filter.queryBar.exclude';
  if (
    (item.type === 'date' || item.type === 'datetime') &&
    item.defaultOperator !== 'GREATER_OR_EQUAL' &&
    item.defaultOperator !== 'LESS_OR_EQUAL'
  ) {
    return 'date filter without defaultOperator GREATER_OR_EQUAL or LESS_OR_EQUAL (sends no condition)';
  }
  return undefined;
};

const columnOffBar = (column: SdTableColumnAnyRow, hidden: boolean, limits: BarLimits): string | undefined => {
  if (hidden) return 'hidden column';
  if (column.type === 'time') return 'time column';
  if (column.filter?.disabled) return 'filter.disabled';
  if (column.filter?.filterDef || limits.filterDefs.has(column.field)) return 'filterDef template';
  if (limits.exclude.has(column.field)) return 'listed in filter.queryBar.exclude';
  return undefined;
};

/** Ô lọc ngày dưới cột (kể cả cột `datetime`, `time`) chọn theo ngày, nên so theo ngày. */
const columnValueType = (column: SdTableColumnAnyRow): string =>
  column.type === 'datetime' || column.type === 'time' ? 'date' : column.type;

/**
 * Mọi bộ lọc của bảng: các ô của `filter.search`, rồi các cột lá. Rỗng khi `filter.disabled`. Đọc cả Signal `hidden` /
 * `disabled` của từng ô, nên gọi trong computed thì tự tính lại.
 */
export const tableFilterFields = (args: {
  filter: SdTableOptionFilter | undefined;
  columns: readonly SdTableColumnAnyRow[] | null | undefined;
  view: TableFilterView;
  /** Cột lá đang hiện trên bảng: `false` là người dùng đã ẩn. */
  shownColumn: (field: string) => boolean;
  /** Field có template `sdTableFilterDef`. */
  filterDefs: ReadonlySet<string>;
}): TableFilterField[] => {
  const { filter, view, filterDefs } = args;
  if (filter?.disabled) return [];
  const limits: BarLimits = { exclude: new Set(filter?.queryBar?.exclude ?? []), filterDefs };
  // why: bottom sheet của điện thoại hiện được mọi ô và mọi cột, kể cả ô `custom`, template và cột khi `hideInlineFilter`.
  const searchFields = (filter?.search?.filters ?? []).map<TableFilterField>(item => {
    const offBar = searchFilterOffBar(item, limits);
    return {
      kind: 'search',
      key: `search:${item.field}`,
      field: item.field,
      title: item.title,
      type: item.type,
      item,
      required: !!item.required,
      appOwned: isSearchFilterHidden(item) || isSearchFilterDisabled(item),
      placed: view !== 'query-bar' || !offBar,
      offBar,
      template: item.type === 'custom' || filterDefs.has(item.field),
    };
  });
  const columnField = (column: SdTableColumnNormal<any>, hidden: boolean): TableFilterField => {
    const offBar = columnOffBar(column, hidden, limits);
    const onScreen = filter?.hideInlineFilter !== true && args.shownColumn(column.field);
    return {
      kind: 'column',
      key: `column:${column.field}`,
      field: column.field,
      title: tableColumnTitle(column),
      type: columnValueType(column),
      column,
      required: false,
      appOwned: hidden || !!column.filter?.disabled,
      placed: view === 'mobile' || (view === 'query-bar' ? !offBar : onScreen),
      offBar,
      template: !!column.filter?.filterDef || filterDefs.has(column.field),
    };
  };
  const columnFields = (args.columns ?? []).flatMap(column =>
    column.type === 'children'
      ? column.children.map(child => columnField(child, !!column.hidden || !!child.hidden))
      : [columnField(column, !!column.hidden)]
  );
  return [...searchFields, ...columnFields];
};

export const readTableFilterField = (field: TableFilterField, state: TableFilterState): unknown =>
  (field.kind === 'search' ? state.search.filters : state.columnFilter)[field.field];

/** Operator đang có tác dụng: cột có giá trị, hoặc operator lọc không cần giá trị (NULL / NOT_NULL). */
const activeOperator = (field: TableFilterField, state: TableFilterState): Operator | undefined => {
  if (field.kind !== 'column') return undefined;
  const operator = state.columnOperator[field.field];
  return !isEmptyTableFilterValue(state.columnFilter[field.field]) || isNoDataColumnOperator(field.column, operator) ? operator : undefined;
};

/** Hai bên lọc giống nhau ở bộ lọc này: cùng giá trị, và cùng operator khi operator có tác dụng. */
export const sameTableFilterField = (
  field: TableFilterField,
  left: TableFilterState,
  right: TableFilterState,
  dates?: Pick<SdDateTimeService, 'toFormat' | 'parse'>
): boolean =>
  sameTableFilterValue(readTableFilterField(field, left), readTableFilterField(field, right), { type: field.type, dates }) &&
  activeOperator(field, left) === activeOperator(field, right);

/** Bộ lọc này có lọc gì không: có giá trị, hoặc operator NULL / NOT_NULL. */
export const isTableFilterFieldActive = (field: TableFilterField, state: TableFilterState): boolean =>
  !isEmptyTableFilterValue(readTableFilterField(field, state)) || activeOperator(field, state) !== undefined;

/** Chép giá trị (và operator của cột) của một bộ lọc từ `source` sang `target`, sửa `target` tại chỗ. */
export const copyTableFilterField = (field: TableFilterField, target: TableFilterState, source: TableFilterState): void => {
  if (field.kind === 'search') {
    target.search.filters[field.field] = source.search.filters[field.field];
    return;
  }
  target.columnFilter[field.field] = source.columnFilter[field.field];
  const operator = source.columnOperator[field.field];
  if (operator) target.columnOperator[field.field] = operator;
  else delete target.columnOperator[field.field];
};
