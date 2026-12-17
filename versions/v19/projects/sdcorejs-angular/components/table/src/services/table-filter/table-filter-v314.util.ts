import { isSignal, type Signal } from '@angular/core';
import {
  ɵsdIsSavedQuery,
  ɵsdReadSavedFilters,
  ɵsdSavedFiltersStorageKey,
  type SdSavedFilter,
} from '@sdcorejs/angular/components/query-bar';
import type { SdStorageService } from '@sdcorejs/angular/services';
import type { Filter, Operator } from '@sdcorejs/utils/models';
import type { SdTableColumnAnyRow } from '../../models/table-column.model';
import { leafColumns } from '../column-leaf.util';
import type { TableFilterState } from './table-filter-place.util';
import type { TableFilterConfiguration, TableFilterValue } from './table-filter.model';
import { queryToTableFilter, type SdTableQueryContext } from './table-query-bar.util';
import type { SdTableOptionSearch, SdTableSearchFilter } from './table-search.model';

// Dữ liệu người dùng đã lưu bằng sd-table 3.14, nơi các ô lọc phía trên bảng nằm ở hai danh sách: external filter và
// dropdown của quick search. Chỉ module này biết định dạng và tên cũ; mọi nơi khác nhận giá trị ở dạng hiện tại. Nội bộ.

interface V314Value {
  quickSearch?: { term?: string; filters?: Record<string, unknown> };
  externalFilter?: Record<string, unknown>;
  columnFilter?: Record<string, unknown>;
  columnOperator?: Record<string, Operator>;
}

interface V314Configuration {
  inlineExternal?: Record<string, boolean>;
  mode?: string;
}

interface Lists {
  external: readonly SdTableSearchFilter[];
  quick: readonly SdTableSearchFilter[];
}

/** Nhiều hơn thế này thì chỉ thử hai cách chia trọn vẹn: 2^n lần đọc storage là quá nhiều. */
const MAX_SPLIT = 4;

/**
 * Mọi cách mà các ô của `search.filters` có thể từng được chia vào hai danh sách cũ. Chỉ external filter mới có ô chữ, số,
 * ngày…; ô `values` / `lazy-values` thì có thể thuộc một trong hai.
 */
const splitLists = (filters: readonly SdTableSearchFilter[]): Lists[] => {
  const ambiguous = filters.filter(item => item.type === 'values' || item.type === 'lazy-values');
  const masks = ambiguous.length > MAX_SPLIT ? [0, -1] : Array.from({ length: 2 ** ambiguous.length }, (_, mask) => mask);
  return masks.map(mask => {
    const quick = new Set<SdTableSearchFilter>(ambiguous.filter((_, index) => mask < 0 || mask & (1 << index)));
    return { external: filters.filter(item => !quick.has(item)), quick: filters.filter(item => quick.has(item)) };
  });
};

const defaultOf = (item: SdTableSearchFilter): unknown => {
  const value = isSignal(item.default) ? (item.default as Signal<unknown>)() : item.default;
  if (item.type !== 'daterange') return value;
  const range = value as { from?: unknown; to?: unknown } | null | undefined;
  return { from: range?.from, to: range?.to };
};

const valuesOf = <T, V>(items: readonly T[], entry: (item: T) => [string, V]): Record<string, V> => Object.fromEntries(items.map(entry));

const VALUE_PREFIX = 'GRID-FILTER-VALUE';
const CONFIGURATION_PREFIX = 'GRID-FILTER-CONFIGURATION';

/**
 * Đọc bản ghi mà `default` của nó là một trong `candidates` (`default` nằm trong khoá lưu trữ). Không có thì đọc bản ghi của
 * các bản trước 1.4, như 3.14 đã làm; đọc nó trước thì một cách chia sai sẽ lấy nhầm bộ lọc từ nhiều tháng trước.
 */
const findRecord = <T, C>(
  storage: SdStorageService,
  key: { prefix: string; key: string },
  candidates: readonly C[],
  defaultValue: (candidate: C) => unknown
): { record: T; candidate: C } | undefined => {
  for (const candidate of candidates) {
    const record = storage.ɵpeek<T>(key, { default: defaultValue(candidate) as T });
    if (record && typeof record === 'object') return { record, candidate };
  }
  const handle = storage.create<T>(key);
  try {
    const record = handle.get();
    return record && typeof record === 'object' ? { record, candidate: candidates[0] } : undefined;
  } finally {
    handle.destroy();
  }
};

/** Giá trị lọc đã lưu theo `filter.key` + `cacheable`, đổi sang dạng hiện tại; `undefined` khi không có. */
export const findV314FilterValue = (
  storage: SdStorageService,
  args: {
    key: string;
    columns: readonly SdTableColumnAnyRow[] | null | undefined;
    search: SdTableOptionSearch | undefined;
    /** Operator mặc định của các cột. */
    columnOperator: Record<string, Operator>;
  }
): TableFilterValue | undefined => {
  const columnFilter = valuesOf(leafColumns(args.columns), column => [column.field, column.filter?.default]);
  // why: bảng chỉ có external filter thì 3.14 không ghi phần quick search, và không còn gì cho biết bảng từng có nó hay không.
  const candidates = splitLists(args.search?.filters ?? []).flatMap(lists => {
    const withQuick = { ...lists, hasQuick: true };
    if (lists.quick.length) return [withQuick];
    const without = { ...lists, hasQuick: false };
    return args.search?.hideKeyword ? [without, withQuick] : [withQuick, without];
  });
  const found = findRecord<V314Value, (typeof candidates)[number]>(
    storage,
    { prefix: VALUE_PREFIX, key: args.key },
    candidates,
    ({ external, quick, hasQuick }) => ({
      columnFilter,
      externalFilter: valuesOf(external, item => [item.field, defaultOf(item)]),
      columnOperator: args.columnOperator,
      ...(hasQuick ? { quickSearch: { term: '', filters: valuesOf(quick, item => [item.field, defaultOf(item)]) } } : {}),
    })
  );
  if (!found) return undefined;
  const { quickSearch, externalFilter } = found.record;
  return {
    search: { term: quickSearch?.term ?? '', filters: { ...externalFilter, ...quickSearch?.filters } },
    columnFilter: found.record.columnFilter,
    columnOperator: found.record.columnOperator,
  };
};

/** Ô người dùng đã bật, tắt và dạng lọc đã chọn, lưu theo `filter.key`; chỉ gồm những gì khác mặc định. */
export const findV314FilterConfiguration = (
  storage: SdStorageService,
  args: { key: string; search: SdTableOptionSearch | undefined }
): TableFilterConfiguration | undefined => {
  const shown = (item: SdTableSearchFilter): boolean => !item.invisible;
  const found = findRecord<V314Configuration, Lists>(
    storage,
    { prefix: CONFIGURATION_PREFIX, key: args.key },
    splitLists(args.search?.filters ?? []),
    ({ external }) => ({ inlineExternal: valuesOf(external, item => [item.field, shown(item)]) })
  );
  if (!found) return undefined;
  const stored = found.record.inlineExternal ?? {};
  const changed = (args.search?.filters ?? []).filter(
    item => typeof stored[item.field] === 'boolean' && stored[item.field] !== shown(item)
  );
  const mode = readV314FilterMode(found.record.mode);
  return { visible: valuesOf(changed, item => [item.field, stored[item.field]]), ...(mode ? { mode } : {}) };
};

/** `'default'` là tên cũ của Search bar. */
const readV314FilterMode = (mode: unknown): TableFilterConfiguration['mode'] =>
  mode === 'default' ? 'search-bar' : mode === 'query-bar' ? 'query-bar' : undefined;

/** Liên kết của 3.14 ghi external filter ở phần `e`; trùng field thì phần hiện tại (`q.f`) thắng. */
export const withV314UrlFilters = (encoded: Record<string, unknown>, filters: unknown): Record<string, unknown> => {
  const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
  return { ...(isRecord(encoded['e']) ? encoded['e'] : {}), ...(isRecord(filters) ? filters : {}) };
};

export const v314SavedFiltersStorageKey = (key: string): string => ɵsdSavedFiltersStorageKey(`sd-table:${key}`);

/**
 * Danh sách bộ lọc lưu từ Query bar của 3.14, mỗi bộ đã đổi thành giá trị lọc. `context` gồm mọi ô và mọi cột Query bar hiện
 * được, bất kể bảng đang ở dạng nào; điều kiện của field không còn thì bỏ.
 */
export const readV314SavedFilters = (
  raw: string | null,
  context: SdTableQueryContext
): { id: string; name: string; state: TableFilterState }[] =>
  ɵsdReadSavedFilters<SdSavedFilter>(raw, ɵsdIsSavedQuery).filters.map(({ id, name, query }) => {
    const filters = (query.filters ?? []).map(filter => {
      const { field } = filter as { field?: unknown };
      return (typeof field === 'string' ? { ...filter, field: field.replace(/^(?:quick|external):/, 'search:') } : filter) as Filter;
    });
    const blank: TableFilterState = { search: { term: '', filters: {} }, columnFilter: {}, columnOperator: {} };
    return { id, name, state: queryToTableFilter({ filters, search: query.search }, context, blank) };
  });
