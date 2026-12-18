import { copyTableFilterField, type TableFilterField, type TableFilterState } from '../table-filter/table-filter-place.util';
import { isEmptyTableFilterValue } from '../table-filter/table-filter-value.util';
import { canonicalTableQueryValue, isTableQueryValue, parseTableQueryState } from '../table-query-params/table-query-params.util';

/**
 * Nội dung một bộ lọc đã lưu của bảng (`filter.savedFilters`), dùng chung cho Search bar và Query bar. Nội bộ.
 *
 * Là chuỗi JSON cùng dạng với state trên URL (`table-query-params.util.ts`), nhưng ghi mọi field người dùng đổi được kể cả
 * field đang bằng mặc định: ứng dụng đổi mặc định về sau không làm đổi nghĩa bộ lọc đã lưu.
 */
export const tableSavedFiltersStorageKey = (key: string): string => `sd-table:savedFilters:${key}`;

export interface TableSavedFilter {
  id: string;
  name: string;
  value: string;
}

export const isTableSavedFilter = (record: Record<string, unknown>): boolean => typeof record['value'] === 'string';

/** Phần của bảng mà bộ lọc đã lưu đọc và ghi. */
export interface TableSavedFilterScope {
  /** Mọi bộ lọc của bảng; bộ lọc do ứng dụng giữ thì bỏ qua. */
  fields: readonly TableFilterField[];
  /** Bảng có ô từ khoá. */
  term: boolean;
}

const isOperatorChosen = (field: TableFilterField): boolean => field.kind === 'column' && !!field.column.filter?.operator?.enable;

/** Field trống ghi `null`; giá trị không đọc lại được (object lạ của ô custom) thì không ghi. */
const encodeValues = (values: Record<string, unknown>, fields: readonly TableFilterField[]): Record<string, unknown> => {
  const encoded: Record<string, unknown> = {};
  for (const { field } of fields) {
    try {
      const value = canonicalTableQueryValue(values[field]);
      if (isTableQueryValue(value)) encoded[field] = value;
    } catch {
      // why: giá trị `custom` trỏ vòng (node cây có `parent`) không ghi được; các field khác vẫn phải lưu được.
    }
  }
  return encoded;
};

const ownFields = (scope: TableSavedFilterScope) => {
  const own = scope.fields.filter(field => !field.appOwned);
  return { search: own.filter(field => field.kind === 'search'), columns: own.filter(field => field.kind === 'column') };
};

export const serializeTableSavedFilter = (state: TableFilterState, scope: TableSavedFilterScope): string => {
  const { search, columns } = ownFields(scope);
  return JSON.stringify({
    // why: từ khoá trống ghi chuỗi rỗng, vì hàm đọc chỉ nhận chuỗi.
    ...(scope.term || search.length
      ? { q: { ...(scope.term ? { t: state.search.term.trim() } : {}), f: encodeValues(state.search.filters, search) } }
      : {}),
    c: encodeValues(state.columnFilter, columns),
    o: encodeValues(state.columnOperator, columns.filter(isOperatorChosen)),
  });
};

const section = (value: unknown): Record<string, unknown> => (value && typeof value === 'object' ? (value as Record<string, unknown>) : {});

const isRange = (value: unknown): boolean => !!value && typeof value === 'object' && ('from' in value || 'to' in value);

/**
 * Giá trị lọc sau khi chọn một bộ lọc đã lưu; `undefined` khi `raw` không phải bộ lọc đã lưu. Bộ lọc người dùng đổi được lấy
 * theo bản ghi, không có trong đó thì về mặc định; field required mà bản ghi để trống, và mọi thứ ứng dụng giữ, giữ nguyên
 * như `current`.
 */
export const readTableSavedFilter = (
  raw: string,
  scope: TableSavedFilterScope,
  values: { defaults: TableFilterState; current: TableFilterState }
): TableFilterState | undefined => {
  const { defaults, current } = values;
  const { search, columns } = ownFields(scope);
  const operators = new Map<string, ReadonlySet<string>>();
  for (const field of columns) {
    if (field.kind === 'column' && isOperatorChosen(field)) operators.set(field.field, new Set(field.column.filter?.operator?.list ?? []));
  }
  const parsed = parseTableQueryState(raw, {
    defaults: { ...defaults, pageSize: 0 },
    fields: {
      search: new Set(search.map(field => field.field)),
      column: new Set(columns.map(field => field.field)),
      operator: operators,
      sort: new Set(),
    },
    pageSizes: [],
    pageIndex: false,
  });
  if (!parsed) return undefined;
  const record = section(JSON.parse(raw));
  const saved = section(section(record['q'])['f']);

  const read: TableFilterState = {
    search: parsed.search ?? { term: '', filters: {} },
    columnFilter: parsed.columnFilter,
    columnOperator: parsed.columnOperator,
  };
  const next: TableFilterState = {
    search: { term: scope.term ? read.search.term : current.search.term, filters: { ...current.search.filters } },
    columnFilter: { ...current.columnFilter },
    columnOperator: { ...current.columnOperator },
  };
  for (const field of search) {
    // why: ô bắt buộc mà bộ lọc để trống thì bảng không đọc được dữ liệu — giữ giá trị đang có.
    if (field.required && isEmptyTableFilterValue(saved[field.field])) continue;
    copyTableFilterField(field, next, read);
    // why: ứng dụng đọc thẳng `filterReq.search.filters.<field>.from` — khoảng trống giữ dạng object như mặc định của bảng.
    if (next.search.filters[field.field] === null && isRange(defaults.search.filters[field.field])) {
      next.search.filters[field.field] = { from: null, to: null };
    }
  }
  for (const field of columns) {
    const operator = section(record['o'])[field.field];
    copyTableFilterField(field, next, read);
    // why: cột không còn nhận operator đã lưu (hàm đọc đã bỏ nó) thì bỏ luôn giá trị: lọc bằng operator khác là sai nghĩa.
    if (typeof operator === 'string' && operator !== read.columnOperator[field.field]) {
      next.columnFilter[field.field] = defaults.columnFilter[field.field];
    }
  }
  return next;
};
