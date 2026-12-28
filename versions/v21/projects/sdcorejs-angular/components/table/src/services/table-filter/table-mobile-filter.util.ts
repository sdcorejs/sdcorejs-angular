import type { SdQueryField } from '@sdcorejs/angular/components/query-bar';
import type { I18nKey, I18nService } from '@sdcorejs/angular/i18n';
import type { Operator } from '@sdcorejs/utils/models';
import type { SdTableFilterDefDirective } from '../../directives/sd-table-filter-def.directive';
import type { SdTableColumnAnyRow } from '../../models/table-column.model';
import {
  copyTableFilterState,
  isTableFilterFieldActive,
  tableFilterFields,
  type TableFilterField,
  type TableFilterState,
} from './table-filter-place.util';
import type { SdTableOptionFilter } from './table-filter.model';
import {
  type SdTableQueryContext,
  type SdTableQuerySource,
  sdTableQueryChipOf,
  sdTableQueryFields,
  sdTableShownQueryFields,
} from './table-query-bar.util';
import { isSearchFilterHidden } from './table-search.util';

/**
 * Một bộ lọc trên giao diện điện thoại (hàng chip và bottom sheet).
 * - có `source`: Query bar đọc được, nên có chip, có tóm tắt và dùng control có sẵn;
 * - không có `source`: chỉ control riêng của nó sửa được (cột giờ, ô `custom`, template `sdTableFilterDef`). Có một dòng
 *   trong bottom sheet, không có chip và tóm tắt.
 */
export interface SdTableMobileFilterItem {
  /** `search:<field>`, `column:<field>` như trên Query bar; `def:<field>` cho template `sdTableFilterDef`. */
  key: string;
  name: string;
  label: string;
  /** Bộ lọc mà mục này sửa; không có ở `def`, vì bảng không biết template ghi vào khoá nào. */
  filter?: TableFilterField;
  source?: SdTableQuerySource;
  /** Field của Query bar, đi cùng `source`. */
  field?: SdQueryField;
  def?: SdTableFilterDefDirective;
  /** Do ứng dụng giữ: chỉ để xem. */
  disabled: boolean;
}

export interface SdTableMobileFilterModel {
  ctx: SdTableQueryContext;
  items: SdTableMobileFilterItem[];
}

/** Title and button names of the filter openers and sheets until the lazy catalog arrives. */
const SD_TABLE_MOBILE_FILTER_TEXTS = {
  'core.common.back': 'Back',
  'core.common.cancel': 'Cancel',
  'core.component.query-bar.clear': 'Clear all',
  'core.component.table.apply': 'Apply',
  'core.component.table.filter': 'Filter',
  'core.component.table.mobile.clear-field': 'Clear',
  'core.component.table.mobile.done': 'Done',
} satisfies Partial<Record<I18nKey, string>>;

/**
 * Translated text, or its English name while the catalog is pending. An empty title would also drop the header of the
 * sheet, with its Clear button and the title that takes the focus.
 */
export function sdTableMobileFilterText(i18n: I18nService, key: keyof typeof SD_TABLE_MOBILE_FILTER_TEXTS): string {
  const text = i18n.t(key);
  return text.trim() && text !== key ? text : SD_TABLE_MOBILE_FILTER_TEXTS[key];
}

/** Keep the opener named before the lazy catalog arrives, including the chip with zero active filters. */
export function sdTableMobileFilterLabel(i18n: I18nService, count?: number): string {
  if (count !== undefined) {
    const key = 'core.component.table.mobile.filter-open';
    const label = i18n.t(key, { count });
    if (label.trim() && label !== key) return label;
  }
  return sdTableMobileFilterText(i18n, 'core.component.table.filter');
}

/**
 * Các bộ lọc của giao diện điện thoại, theo thứ tự cố định: ô của `filter.search`, template `sdTableFilterDef`, rồi cột.
 * `queryBar` của option không áp dụng ở đây.
 */
export const sdTableMobileFilterModel = (args: {
  filter: SdTableOptionFilter | undefined;
  columns: readonly SdTableColumnAnyRow[] | null | undefined;
  /** Cột lá đang hiện trên bảng: `false` là người dùng đã ẩn. */
  shownColumn: (field: string) => boolean;
  /** Field của các cột lá theo thứ tự đang hiện; bỏ trống là thứ tự khai báo. */
  columnOrder?: readonly string[];
  filterDefs: readonly SdTableFilterDefDirective[];
  value: TableFilterState;
  /** Khoá của những ô đã nằm ở hàng đầu, không lặp lại ở đây. */
  onRow: ReadonlySet<string>;
  labels: { filters: string; columns: string };
  cacheValues?: Record<string, unknown[]>;
  defaultColumnOperator?: Record<string, Operator>;
}): SdTableMobileFilterModel => {
  const { value, shownColumn } = args;
  const defFields = new Set(args.filterDefs.map(def => def.sdTableFilterDef()));
  const order = new Map((args.columnOrder ?? []).map((field, index) => [field, index]));
  const rank = ({ kind, field }: TableFilterField): number => (kind === 'search' ? -1 : (order.get(field) ?? order.size));
  const filters = tableFilterFields({
    filter: args.filter && { ...args.filter, queryBar: undefined },
    columns: args.columns,
    view: 'mobile',
    shownColumn,
    filterDefs: defFields,
  }).sort((a, b) => rank(a) - rank(b));
  const ctx = sdTableQueryFields({
    filters,
    search: args.filter?.search,
    shownColumn,
    labels: args.labels,
    cacheValues: args.cacheValues,
    defaultColumnOperator: args.defaultColumnOperator,
  });
  const shown = new Map(sdTableShownQueryFields(ctx, value).map(field => [field.key as string, field]));

  const toItem = (filter: TableFilterField): SdTableMobileFilterItem[] => {
    const { key, field: name, title: label, appOwned: disabled } = filter;
    if (args.onRow.has(key)) return [];
    const item: SdTableMobileFilterItem = { key, name, label, filter, disabled };
    const source = ctx.sources.get(key);
    if (source) return shown.has(key) ? [{ ...item, source, field: shown.get(key) }] : [];
    if (disabled || defFields.has(name)) return [];
    // why: ô `custom` không khai template thì không có gì để mở.
    if (filter.kind === 'search') return filter.item.type === 'custom' && !filter.item.filterDef ? [] : [item];
    const onlyWithValue = !shownColumn(name) || ctx.sources.has(`search:${name}`);
    return onlyWithValue && !isTableFilterFieldActive(filter, value) ? [] : [item];
  };
  const toDefItem = (def: SdTableFilterDefDirective): SdTableMobileFilterItem[] => {
    const name = def.sdTableFilterDef();
    const own = filters.filter(filter => filter.field === name);
    if (own.some(filter => filter.kind === 'search' && isSearchFilterHidden(filter.item))) return [];
    const label = (own.find(filter => filter.kind === 'column') ?? own[0])?.title ?? name;
    return [{ key: `def:${name}`, name, label, def, disabled: false }];
  };

  return {
    ctx,
    items: [
      ...filters.filter(filter => filter.kind === 'search').flatMap(toItem),
      ...args.filterDefs.flatMap(toDefItem),
      ...filters.filter(filter => filter.kind === 'column').flatMap(toItem),
    ],
  };
};

/** Mục này có đang lọc theo lựa chọn của người dùng không. Template ghi những khoá bảng không biết nên không bao giờ tính. */
export const sdTableMobileFilterActive = (item: SdTableMobileFilterItem, value: TableFilterState): boolean => {
  if (item.disabled) return false;
  if (item.source) return sdTableQueryChipOf(item.source, value).active;
  return !!item.filter && isTableFilterFieldActive(item.filter, value);
};

/** "Xoá tất cả" trong bottom sheet xoá được mục này. Field bắt buộc giữ giá trị, như nút Bỏ lọc trên máy tính. */
export const sdTableMobileFilterClearable = (item: SdTableMobileFilterItem): boolean =>
  !!item.filter && !item.disabled && !item.filter.required;

const NO_DATA: readonly Operator[] = ['NULL', 'NOT_NULL'];

/** Bản sao của `value` với một mục đã trống; operator `NULL` / `NOT_NULL` của cột về mặc định. */
export const sdTableMobileFilterClear = (
  item: SdTableMobileFilterItem,
  value: TableFilterState,
  ctx: SdTableQueryContext
): TableFilterState => {
  const next = copyTableFilterState(value);
  const { filter, source } = item;
  if (!filter || item.disabled) return next;
  const empty = source?.shape === 'range' ? { from: null, to: null } : source?.shape === 'multi' ? [] : source ? null : undefined;
  if (filter.kind === 'search') {
    next.search.filters[filter.field] = empty;
    return next;
  }
  next.columnFilter[filter.field] = empty;
  const operator = next.columnOperator[filter.field];
  if (operator && NO_DATA.includes(operator)) {
    const fallback = ctx.defaultColumnOperator?.[filter.field] ?? filter.column.filter?.operator?.default;
    if (fallback) next.columnOperator[filter.field] = fallback;
    else delete next.columnOperator[filter.field];
  }
  return next;
};
