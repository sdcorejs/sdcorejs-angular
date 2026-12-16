import { isSignal, type Signal } from '@angular/core';
import type { Operator } from '@sdcorejs/utils/models';
import type { SdDateTimeService } from '@sdcorejs/angular/services/date-time';
import type { SdTableColumn, SdTableColumnNormal } from '../../models/table-column.model';
import { leafColumns } from '../column-leaf.util';
import { isNoDataColumnOperator } from '../table-filter/table-filter-operator.util';
import { isEmptyTableFilterValue, sameTableFilterValue } from '../table-filter/table-filter-value.util';
import type { SdTableExternalFilter, SdTableOptionFilter } from '../table-filter/table-filter.model';
import type { SdTableQuickSearchFilter, SdTableQuickSearchFilterValue } from '../table-filter/table-quick-search.model';
import {
  canonicalTableQueryValue,
  isTableQueryValue,
  parseTableQueryState,
  type SdTableUrlState,
} from '../table-query-params/table-query-params.util';

/**
 * Trạng thái lọc của hàng external filter trên desktop và bộ lọc đã lưu của nó (`filter.savedFilters`). Nội bộ.
 *
 * Bộ lọc đã lưu là chuỗi JSON cùng dạng với state trên URL (`table-query-params.util.ts`), nhưng ghi mọi field của hàng kể
 * cả field đang bằng mặc định: ứng dụng đổi mặc định về sau không làm đổi nghĩa bộ lọc đã lưu.
 */
export const tableSavedFiltersStorageKey = (key: string): string => `sd-table:savedFilters:${key}`;

export interface TableSavedFilter {
  id: string;
  name: string;
  value: string;
}

export const isTableSavedFilter = (record: Record<string, unknown>): boolean => typeof record['value'] === 'string';

/** Giá trị lọc của bảng: quick search, lọc dưới cột, operator, external filter. */
export type TableFilterRowState = Pick<SdTableUrlState, 'quickSearch' | 'columnFilter' | 'columnOperator' | 'externalFilter'>;

/** Các filter người dùng đổi được trên màn hình desktop; mọi thứ khác không được lưu, so sánh hay ghi đè. */
export interface TableFilterRowFields {
  /** Có ô từ khoá của quick search. */
  term: boolean;
  quick: ReadonlyMap<string, SdTableQuickSearchFilter>;
  columns: ReadonlyMap<string, SdTableColumnNormal>;
  external: ReadonlyMap<string, SdTableExternalFilter>;
}

type FilterDates = Pick<SdDateTimeService, 'toFormat' | 'parse'>;

const unwrap = <T>(value: T | Signal<T>): T => (isSignal(value) ? (value as Signal<T>)() : value);

/** Đọc cả signal `hidden` / `disabled` của quick filter, nên gọi trong computed thì tự tính lại. */
export const tableFilterRowFields = <T>(option: {
  filter?: SdTableOptionFilter;
  columns?: readonly SdTableColumn<T>[] | null;
}): TableFilterRowFields => {
  const { filter } = option;
  // why: như state trên URL (bỏ cột tắt filter), và bỏ thêm những gì hàng này không cho đổi: quick filter đang khoá hoặc ẩn
  // (tenant dùng chung), cột `hidden`, mọi cột khi bảng không có hàng lọc dưới cột.
  const columns =
    filter?.hideInlineFilter === true ? [] : leafColumns(option.columns).filter(item => !item.hidden && !item.filter?.disabled);
  const quick = (filter?.quickSearch?.filters ?? []).filter(item => !unwrap(item.hidden) && !unwrap(item.disabled));
  return {
    term: !!filter?.quickSearch,
    quick: new Map(quick.map(item => [item.field, item])),
    columns: new Map(columns.map(item => [item.field, item as unknown as SdTableColumnNormal])),
    external: new Map((filter?.externalFilters ?? []).map(item => [item.field, item])),
  };
};

/** Ô lọc ngày dưới cột (kể cả cột `datetime`, `time`) chọn theo ngày, nên so theo ngày. */
const columnValueType = (column: SdTableColumnNormal): string =>
  column.type === 'datetime' || column.type === 'time' ? 'date' : column.type;

/** Operator đang có tác dụng: cột có giá trị, hoặc operator lọc không cần giá trị (NULL / NOT_NULL). */
const activeOperator = (state: TableFilterRowState, column: SdTableColumnNormal): Operator | undefined => {
  const operator = state.columnOperator[column.field];
  return !isEmptyTableFilterValue(state.columnFilter[column.field]) || isNoDataColumnOperator(column, operator) ? operator : undefined;
};

const termOf = (state: TableFilterRowState): string => state.quickSearch?.term?.trim() ?? '';

/** Có filter nào của hàng khác giá trị mặc định: có gì để Bỏ lọc. */
export const isTableFilterRowChanged = (
  state: TableFilterRowState,
  defaults: TableFilterRowState,
  fields: TableFilterRowFields,
  dates?: FilterDates
): boolean =>
  (fields.term && termOf(state) !== termOf(defaults)) ||
  [...fields.quick.keys()].some(
    field => !sameTableFilterValue(state.quickSearch?.filters[field], defaults.quickSearch?.filters[field], { dates })
  ) ||
  [...fields.external].some(
    ([field, { type }]) => !sameTableFilterValue(state.externalFilter[field], defaults.externalFilter[field], { type, dates })
  ) ||
  [...fields.columns].some(
    ([field, column]) =>
      !sameTableFilterValue(state.columnFilter[field], defaults.columnFilter[field], { type: columnValueType(column), dates }) ||
      activeOperator(state, column) !== activeOperator(defaults, column)
  );

/** Có ít nhất một giá trị lọc: có gì để lưu. */
export const isTableFilterRowFilled = (state: TableFilterRowState, fields: TableFilterRowFields): boolean =>
  (fields.term && !!termOf(state)) ||
  [...fields.quick.keys()].some(field => !isEmptyTableFilterValue(state.quickSearch?.filters[field])) ||
  [...fields.external.keys()].some(field => !isEmptyTableFilterValue(state.externalFilter[field])) ||
  [...fields.columns].some(
    ([field, column]) => !isEmptyTableFilterValue(state.columnFilter[field]) || isNoDataColumnOperator(column, state.columnOperator[field])
  );

/** Field trống ghi `null`; giá trị không đọc lại được (object lạ của ô custom) thì không ghi. */
const encodeValues = (values: Record<string, unknown>, fields: Iterable<string>): Record<string, unknown> => {
  const encoded: Record<string, unknown> = {};
  for (const field of fields) {
    try {
      const value = canonicalTableQueryValue(values[field]);
      if (isTableQueryValue(value)) encoded[field] = value;
    } catch {
      // why: giá trị `custom` trỏ vòng (node cây có `parent`) không ghi được; các field khác vẫn phải lưu được.
    }
  }
  return encoded;
};

export const serializeTableSavedFilter = (state: TableFilterRowState, fields: TableFilterRowFields): string =>
  JSON.stringify({
    // why: từ khoá trống ghi chuỗi rỗng, vì hàm đọc chỉ nhận chuỗi.
    ...(fields.term ? { q: { t: termOf(state), f: encodeValues(state.quickSearch?.filters ?? {}, fields.quick.keys()) } } : {}),
    c: encodeValues(state.columnFilter, fields.columns.keys()),
    o: encodeValues(
      state.columnOperator,
      [...fields.columns.values()].filter(column => column.filter?.operator?.enable).map(column => column.field)
    ),
    e: encodeValues(state.externalFilter, fields.external.keys()),
  });

const section = (value: unknown): Record<string, unknown> => (value && typeof value === 'object' ? (value as Record<string, unknown>) : {});

const isRange = (value: unknown): boolean => !!value && typeof value === 'object' && ('from' in value || 'to' in value);

/**
 * Giá trị lọc sau khi chọn một bộ lọc đã lưu; `undefined` khi `raw` không phải bộ lọc đã lưu. Filter của hàng lấy theo bộ
 * lọc, không có trong đó thì về mặc định; filter ngoài hàng giữ nguyên như `current`.
 */
export const readTableSavedFilter = (
  raw: string,
  context: { fields: TableFilterRowFields; defaults: TableFilterRowState; current: TableFilterRowState }
): TableFilterRowState | undefined => {
  const { fields, defaults, current } = context;
  const parsed = parseTableQueryState(raw, {
    defaults: { ...defaults, pageSize: 0 },
    fields: {
      column: new Set(fields.columns.keys()),
      operator: new Map(
        [...fields.columns]
          .filter(([, column]) => column.filter?.operator?.enable)
          .map(([field, column]) => [field, new Set<string>(column.filter?.operator?.list ?? [])])
      ),
      external: new Set(fields.external.keys()),
      quickSearch: new Set(fields.quick.keys()),
      sort: new Set(),
    },
    pageSizes: [],
    pageIndex: false,
  });
  if (!parsed) return undefined;
  const record = section(JSON.parse(raw));
  const quickRecord = section(record['q']);

  const next: TableFilterRowState = {
    columnFilter: { ...current.columnFilter },
    columnOperator: { ...current.columnOperator },
    externalFilter: { ...current.externalFilter },
    ...(current.quickSearch ? { quickSearch: { term: current.quickSearch.term, filters: { ...current.quickSearch.filters } } } : {}),
  };
  for (const [field, filter] of fields.external) {
    // why: ô bắt buộc mà bộ lọc để trống thì bảng không đọc được dữ liệu — giữ giá trị đang có.
    if (filter.required && isEmptyTableFilterValue(section(record['e'])[field])) continue;
    const value = parsed.externalFilter[field];
    // why: ứng dụng đọc thẳng `rawExternalFilter.<field>.from` — khoảng trống giữ dạng object như mặc định của bảng.
    next.externalFilter[field] = value === null && isRange(defaults.externalFilter[field]) ? { from: null, to: null } : value;
  }
  for (const [field] of fields.columns) {
    const operator = section(record['o'])[field];
    // why: cột không còn nhận operator đã lưu (hàm đọc đã bỏ nó) thì bỏ luôn giá trị: lọc bằng operator khác là sai nghĩa.
    const dropped = typeof operator === 'string' && operator !== parsed.columnOperator[field];
    next.columnFilter[field] = dropped ? defaults.columnFilter[field] : parsed.columnFilter[field];
    if (parsed.columnOperator[field]) next.columnOperator[field] = parsed.columnOperator[field];
    else delete next.columnOperator[field];
  }
  if (next.quickSearch && parsed.quickSearch) {
    if (fields.term) next.quickSearch.term = parsed.quickSearch.term;
    for (const [field, filter] of fields.quick) {
      if (filter.required && isEmptyTableFilterValue(section(quickRecord['f'])[field])) continue;
      next.quickSearch.filters[field] = parsed.quickSearch.filters[field] as SdTableQuickSearchFilterValue;
    }
  }
  return next;
};

/**
 * `previous` với mọi filter không đổi nghĩa lấy đúng giá trị của `next`, để nơi gọi callback so theo giá trị không báo đổi
 * vì khác dạng (`undefined` và `null`, `Date` và chuỗi ngày).
 */
export const withUnchangedFrom = (
  previous: TableFilterRowState,
  next: TableFilterRowState,
  fields: TableFilterRowFields,
  dates?: FilterDates
): TableFilterRowState => {
  const align = (from: Record<string, unknown>, to: Record<string, unknown>, types: Iterable<[string, string | undefined]>) => {
    const aligned = { ...from };
    for (const [field, type] of types) if (sameTableFilterValue(from[field], to[field], { type, dates })) aligned[field] = to[field];
    return aligned;
  };
  const { quickSearch } = previous;
  return {
    ...(quickSearch
      ? {
          quickSearch: {
            term: quickSearch.term,
            filters: align(
              quickSearch.filters,
              next.quickSearch?.filters ?? {},
              [...fields.quick.keys()].map(field => [field, undefined])
            ) as typeof quickSearch.filters,
          },
        }
      : {}),
    columnOperator: previous.columnOperator,
    columnFilter: align(
      previous.columnFilter,
      next.columnFilter,
      [...fields.columns].map(([field, column]) => [field, columnValueType(column)])
    ),
    externalFilter: align(
      previous.externalFilter,
      next.externalFilter,
      [...fields.external].map(([field, { type }]) => [field, type])
    ),
  };
};
