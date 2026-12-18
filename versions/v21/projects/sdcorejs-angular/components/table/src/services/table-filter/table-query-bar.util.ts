import { isSignal } from '@angular/core';
import {
  SD_QUERY_NO_DATA_OPERATORS,
  sdQueryAllowedOperators,
  sdQueryDefaultOperator,
  type SdQuery,
  type SdQueryField,
} from '@sdcorejs/angular/components/query-bar';
import { Utilities } from '@sdcorejs/utils/fns';
import { Filter, Operator } from '@sdcorejs/utils/models';
import { isDefaultControlFilter, isNoDataColumnOperator } from './table-filter-operator.util';
import { readTableFilterField, type TableFilterField, type TableFilterState } from './table-filter-place.util';
import { isEmptyTableFilterValue } from './table-filter-value.util';
import type { SdTableOptionFilterQueryBar, SdTableSearchFilter } from './table-filter.model';
import type { SdTableOptionSearch } from './table-search.model';
import { isSearchFilterDisabled } from './table-search.util';

// Query bar trong bảng (`filter.mode: 'query-bar'`) chỉ là một cách hiện giá trị lọc. Các hàm thuần ở đây đổi qua lại giữa
// giá trị đó và chip của `sd-query-bar`, nên `items()`, cache và `SdConvertToPagingReq` nhận đúng thứ mà ô lọc của Search
// bar và ô lọc dưới cột ghi ra.

/**
 * Cách một chip được ghi vào giá trị lọc.
 * - `scalar`: một giá trị; `multi`: mảng (chip `IN`); `range`: `{ from, to }` (chip `BETWEEN`);
 * - `boolean`: `true` / `false` (ô boolean của `search.filters`); `flag`: `'1'` / `'0'` (cột boolean).
 */
export type SdTableQueryShape = 'scalar' | 'multi' | 'range' | 'boolean' | 'flag';

/** Field của thanh và bộ lọc mà nó sửa. */
export interface SdTableQuerySource {
  /** Khoá chip (`search:<field>`, `column:<field>`). Không bao giờ vào filterReq, pagingReq hay cache. */
  key: string;
  filter: TableFilterField;
  shape: SdTableQueryShape;
  /** Operator của chip có giá trị khi giá trị lọc không ghi operator nào cho nó. */
  operator: Operator;
  /**
   * Phần được ghi vào `columnOperator`: không gì cả (`none`), operator của chip (`chip`, cột cho người dùng chọn operator),
   * hoặc chỉ `NULL` / `NOT_NULL` (`no-data`, cột mà operator `IN` / `BETWEEN` / `EQUAL` suy ra từ dạng giá trị).
   */
  operatorMode: 'none' | 'chip' | 'no-data';
  /** Không có trong danh sách điều kiện, chỉ có chip khi đang có giá trị. */
  onlyWithValue: boolean;
}

export interface SdTableQueryContext {
  /** Field của thanh, theo thứ tự: ô của `search.filters`, rồi cột. */
  fields: SdQueryField[];
  sources: Map<string, SdTableQuerySource>;
  /** Bộ lọc thanh không sửa được. Giá trị của chúng giữ nguyên. */
  excluded: { field: string; reason: string }[];
  /** Field của cột và khoá chip mà icon trên tiêu đề cột đó mở. */
  columnKeys: Map<string, string>;
  /** Thanh nhận từ khoá (gắn với `search.term`). */
  search: boolean;
  /** Operator mặc định của cột: trả về khi chip `NULL` / `NOT_NULL` mất đi. */
  defaultColumnOperator?: Record<string, Operator>;
}

const NO_DATA: readonly Operator[] = ['NULL', 'NOT_NULL'];
/** Column operators the raw record cannot hold for one value. */
const NOT_SCALAR: readonly Operator[] = ['BETWEEN', 'IN', 'NOT_IN'];
const SINGLE_VALUE: readonly Operator[] = ['EQUAL', 'NOT_EQUAL', 'NULL', 'NOT_NULL'];

const hasValue = (value: unknown): boolean => value !== undefined && value !== null && value !== '';
const isNoData = (operator: Operator | undefined): operator is 'NULL' | 'NOT_NULL' => !!operator && NO_DATA.includes(operator);
/** `selection: 'MULTIPLE' | 'MULTIPLEAUTOCOMPLETE'` — the controls that store an array. */
const isMultiple = (selection: string | undefined): boolean => !!selection && selection.includes('MULTIPLE');

const toArray = (value: unknown): unknown[] => (Array.isArray(value) ? [...value] : hasValue(value) ? [value] : []);
const toRange = (value: unknown): { from: unknown; to: unknown } => {
  if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
    const range = value as { from?: unknown; to?: unknown };
    return { from: hasValue(range.from) ? range.from : null, to: hasValue(range.to) ? range.to : null };
  }
  // why: một ngày đơn trên cột khoảng ngày — converter lọc cả ngày đó, đúng như khoảng [v, v].
  return hasValue(value) ? { from: value, to: value } : { from: null, to: null };
};
/** Same truthiness as `SdConvertToPagingReq` for boolean filters. */
const toBoolean = (value: unknown): boolean | null => {
  if (value === true || value === 1 || value === 'true' || value === '1') return true;
  if (value === false || value === 0 || value === 'false' || value === '0') return false;
  return null;
};

const stringify = (value: unknown): string => {
  try {
    return Utilities.canonicalStringify(value);
  } catch {
    return String(value);
  }
};

/** The value in the comparable form of its shape: equivalent raw values compare equal. */
const normalize = (shape: SdTableQueryShape, value: unknown): unknown => {
  switch (shape) {
    case 'multi':
      return toArray(value);
    case 'range':
      return toRange(value);
    case 'boolean':
    case 'flag':
      return toBoolean(value);
    default:
      return hasValue(value) ? value : null;
  }
};

const sameRaw = (shape: SdTableQueryShape, left: unknown, right: unknown): boolean =>
  stringify(normalize(shape, left)) === stringify(normalize(shape, right));

/** `values` / `lazy-values` field options; lazy `items` (an `SdSearch`) becomes the bar's `option.search`. */
const valuesField = (
  type: 'values' | 'lazy-values',
  option: { items: unknown; valueField: string; displayField: string; views?: unknown },
  items: unknown = option.items
): Pick<SdQueryField, 'type'> & { option: Record<string, unknown> } =>
  type === 'lazy-values'
    ? {
        type,
        option: {
          search: option.items,
          valueField: option.valueField,
          displayField: option.displayField,
          ...(option.views ? { views: option.views } : {}),
        },
      }
    : { type, option: { items, valueField: option.valueField, displayField: option.displayField } };

/**
 * `aria-haspopup` of the header filter icon: what `SdQueryBar.openField` shows for `field` (same steps as `beginBuild`).
 * The popover editor opens the chip popover (a dialog panel). The inline editor only focuses an existing chip; for a field without a chip it
 * builds one, which opens the operator menu, or the value picker of a values / date field (a date skips the operator
 * step when its default operator is allowed).
 */
export const sdTableQueryTriggerPopup = (
  field: SdQueryField,
  editor: 'popover' | 'inline',
  hasChip: boolean
): 'menu' | 'listbox' | 'dialog' | null => {
  if (editor === 'popover') return 'dialog';
  if (hasChip) return null;
  const allowed = sdQueryAllowedOperators(field);
  const date = field.type === 'date' || field.type === 'datetime';
  if (date && allowed.includes(sdQueryDefaultOperator(field))) return 'dialog';
  if (allowed.length > 1) return 'menu';
  if (SD_QUERY_NO_DATA_OPERATORS.includes(allowed[0] ?? sdQueryDefaultOperator(field))) return null;
  if (field.type === 'values' || field.type === 'lazy-values') return 'listbox';
  return date ? 'dialog' : null;
};

/** Hình dạng của một field trên thanh: phần riêng của từng loại, chưa có nhãn và nhóm. */
interface BarShape {
  shape: SdTableQueryShape;
  operator: Operator;
  operatorMode?: SdTableQuerySource['operatorMode'];
  field: Record<string, unknown>;
}

const searchShape = (item: SdTableSearchFilter): BarShape | undefined => {
  switch (item.type) {
    case 'string': {
      const operator: Operator = item.defaultOperator || 'CONTAIN';
      return { shape: 'scalar', operator, field: { type: 'string', operators: [operator] } };
    }
    case 'number': {
      const operator: Operator = item.defaultOperator || 'EQUAL';
      return { shape: 'scalar', operator, field: { type: 'number', operators: [operator] } };
    }
    case 'boolean':
      return {
        shape: 'boolean',
        operator: 'EQUAL',
        field: {
          type: 'boolean',
          operators: ['EQUAL'],
          trueLabel: item.option?.displayOnTrue,
          falseLabel: item.option?.displayOnFalse,
        },
      };
    case 'date':
    case 'datetime':
      return {
        shape: 'scalar',
        operator: item.defaultOperator!,
        field: { type: item.type, operators: [item.defaultOperator!], min: item.minDate, max: item.maxDate },
      };
    case 'daterange':
      // why: ô của Search bar (sd-date-range) chỉ chọn ngày và converter cắt về đầu/cuối ngày, kể cả với `enableTime`.
      return {
        shape: 'range',
        operator: 'BETWEEN',
        field: { type: 'date', operators: ['BETWEEN'], min: item.minDate, max: item.maxDate },
      };
    case 'values':
    case 'lazy-values': {
      const multi = isMultiple(item.option.selection);
      const operator: Operator = multi ? 'IN' : item.defaultOperator || 'EQUAL';
      return { shape: multi ? 'multi' : 'scalar', operator, field: { ...valuesField(item.type, item.option), operators: [operator] } };
    }
    default:
      return undefined;
  }
};

const columnShape = (
  column: Extract<TableFilterField, { kind: 'column' }>['column'],
  cacheValues: Record<string, unknown[]> | undefined
): BarShape | undefined => {
  const operator = column.filter?.operator;
  const enabled = !!operator?.enable;
  const list = enabled ? (operator?.list ?? []) : [];
  // why: NULL / NOT_NULL chỉ có nghĩa trên control mặc định (converter: isNoDataColumnOperator).
  const noData = enabled && isDefaultControlFilter(column) ? list.filter(op => NO_DATA.includes(op)) : [];
  const implied = enabled ? ('no-data' as const) : ('none' as const);
  switch (column.type) {
    case 'string':
    case 'number': {
      if (column.type === 'number' && column.filter?.type === 'split-number') {
        return { shape: 'range', operator: 'BETWEEN', field: { type: 'number', operators: ['BETWEEN'] } };
      }
      const fallback: Operator = operator?.default ?? (column.type === 'string' ? 'CONTAIN' : 'EQUAL');
      const choices = list.filter(op => !NOT_SCALAR.includes(op));
      return {
        shape: 'scalar',
        operator: fallback,
        operatorMode: enabled ? 'chip' : 'none',
        field: { type: column.type, operators: choices.length ? choices : [fallback] },
      };
    }
    case 'boolean':
      return {
        shape: 'flag',
        operator: 'EQUAL',
        operatorMode: implied,
        field: {
          type: 'boolean',
          operators: ['EQUAL', ...noData],
          trueLabel: column.option?.displayOnTrue,
          falseLabel: column.option?.displayOnFalse,
        },
      };
    case 'values':
    case 'lazy-values': {
      const option = column.option as { items: unknown; valueField: string; displayField: string; views?: unknown; selection?: string };
      const items =
        column.type === 'values' && typeof option.items === 'function' && !isSignal(option.items)
          ? (cacheValues?.[column.field] ?? option.items)
          : option.items;
      const field = valuesField(column.type, option, items);
      if (isMultiple(option.selection)) {
        return { shape: 'multi', operator: 'IN', operatorMode: implied, field: { ...field, operators: ['IN', ...noData] } };
      }
      const fallback: Operator = operator?.default ?? 'EQUAL';
      const choices = list.filter(op => SINGLE_VALUE.includes(op));
      return {
        shape: 'scalar',
        operator: fallback,
        operatorMode: enabled ? 'chip' : 'none',
        field: { ...field, operators: choices.length ? choices : [fallback] },
      };
    }
    case 'date':
    case 'datetime': {
      // why: ô lọc dưới cột chỉ chọn ngày (sd-date / sd-date-range) và converter lọc theo cả ngày, nên field là `date`.
      const single = column.filter?.type === 'date';
      const main: Operator = single ? 'EQUAL' : 'BETWEEN';
      return {
        shape: single ? 'scalar' : 'range',
        operator: main,
        operatorMode: implied,
        field: { type: 'date', operators: [main, ...noData] },
      };
    }
    default:
      return undefined;
  }
};

/**
 * Field của Query bar cho một bảng: khoá, nhóm, chip có sẵn, operator, và những bộ lọc không lên thanh được.
 *
 * Danh sách điều kiện gồm mọi ô và mọi cột lọc được, bất kể `hideInlineFilter`. Ba thứ chỉ có chip khi đang có giá trị
 * (`onlyWithValue`): cột người dùng đang ẩn, cột trùng field với một ô đã lên thanh, và ô `disabled`.
 */
export const sdTableQueryFields = (args: {
  /** Từ `tableFilterFields`, theo thứ tự sẽ hiện trong danh sách. */
  filters: readonly TableFilterField[];
  search?: SdTableOptionSearch;
  /** Cột lá đang hiện trên bảng: `false` là người dùng đã ẩn. */
  shownColumn: (field: string) => boolean;
  queryBar?: SdTableOptionFilterQueryBar;
  labels: { filters: string; columns: string };
  /** Danh sách mà bảng đã tải cho cột `values` có `items` là hàm. */
  cacheValues?: Record<string, unknown[]>;
  defaultColumnOperator?: Record<string, Operator>;
}): SdTableQueryContext => {
  const { labels } = args;
  const pinned = new Set(args.queryBar?.pinned ?? []);
  const result: SdTableQueryContext = {
    fields: [],
    sources: new Map(),
    excluded: [],
    columnKeys: new Map(),
    search: !!args.search && !args.search.hideKeyword,
    defaultColumnOperator: args.defaultColumnOperator,
  };
  const searchKeys = new Map<string, string>();
  for (const filter of args.filters) {
    const { key, field } = filter;
    const bar = filter.offBar
      ? undefined
      : filter.kind === 'search'
        ? searchShape(filter.item)
        : columnShape(filter.column, args.cacheValues);
    if (!bar) {
      result.excluded.push({ field: key, reason: filter.offBar ?? 'unsupported type' });
      continue;
    }
    const covering = filter.kind === 'column' ? searchKeys.get(field) : undefined;
    const disabled = filter.kind === 'search' && isSearchFilterDisabled(filter.item);
    const onlyWithValue = disabled || (filter.kind === 'column' && (!!covering || !args.shownColumn(field)));
    result.sources.set(key, {
      key,
      filter,
      shape: bar.shape,
      operator: bar.operator,
      operatorMode: bar.operatorMode ?? 'none',
      onlyWithValue,
    });
    result.fields.push({
      ...bar.field,
      key,
      label: filter.title,
      group: filter.kind === 'search' ? labels.filters : labels.columns,
      pinned: filter.required || (!onlyWithValue && pinned.has(field)),
      required: filter.required,
      disabled,
      defaultOperator: bar.operator,
    } as SdQueryField);
    if (filter.kind === 'search') searchKeys.set(field, key);
    else result.columnKeys.set(field, covering ?? key);
  }
  return result;
};

/** Field có mặt trên thanh với giá trị này: bỏ những field chỉ có chip khi có giá trị mà đang trống. */
export const sdTableShownQueryFields = (ctx: SdTableQueryContext, state: TableFilterState): SdQueryField[] =>
  ctx.fields.filter(field => {
    const source = ctx.sources.get(field.key as string)!;
    return !source.onlyWithValue || !!field.pinned || chipOf(source, state).active;
  });

/** Chip của một bộ lọc theo giá trị lọc: operator, dữ liệu, và có lọc gì không. */
const chipOf = (source: SdTableQuerySource, state: TableFilterState): { operator: Operator; data: unknown; active: boolean } => {
  const { filter } = source;
  const columnOperator = filter.kind === 'column' ? state.columnOperator[filter.field] : undefined;
  if (filter.kind === 'column' && source.operatorMode !== 'none' && isNoData(columnOperator)) {
    if (isNoDataColumnOperator(filter.column, columnOperator)) return { operator: columnOperator, data: null, active: true };
  }
  const raw = readTableFilterField(filter, state);
  const operator = source.operatorMode === 'chip' ? (columnOperator ?? source.operator) : source.operator;
  switch (source.shape) {
    case 'multi': {
      const data = toArray(raw);
      return { operator, data, active: data.length > 0 };
    }
    case 'range': {
      const data = toRange(raw);
      return { operator, data, active: hasValue(data.from) || hasValue(data.to) };
    }
    case 'boolean':
    case 'flag': {
      const data = toBoolean(raw);
      return { operator, data, active: data !== null };
    }
    default: {
      const data = hasValue(raw) ? raw : null;
      return { operator, data, active: data !== null };
    }
  }
};

/** Chip mà thanh sẽ vẽ cho một bộ lọc, đang lọc hay không; bottom sheet của điện thoại dùng chung. */
export const sdTableQueryChipOf = (source: SdTableQuerySource, state: TableFilterState): { filter: Filter; active: boolean } => {
  const chip = chipOf(source, state);
  return { filter: { field: source.key, operator: chip.operator, data: chip.data } as Filter, active: chip.active };
};

/** Giá trị mà một chip ghi ra; không có chip thì ghi dạng trống của nó. */
const rawOf = (source: SdTableQuerySource, chip: Filter | undefined): unknown => {
  if (!chip) return source.shape === 'range' ? { from: null, to: null } : null;
  if (isNoData(chip.operator as Operator)) return null;
  const data = (chip as { data?: unknown }).data;
  switch (source.shape) {
    case 'multi':
      return toArray(data);
    case 'range':
      // why: popover BETWEEN chỉ điền một đầu thì data thiếu hẳn khoá kia (`{ from }`); converter của daterange cần đủ
      // cả `from` lẫn `to`.
      return toRange(data);
    case 'boolean':
      return toBoolean(data);
    case 'flag': {
      const flag = toBoolean(data);
      return flag === null ? null : flag ? '1' : '0';
    }
    default:
      return hasValue(data) ? data : null;
  }
};

/** Operator của cột sau khi sửa chip; `undefined` là bỏ khoá. */
const operatorOf = (
  source: SdTableQuerySource,
  chip: Filter | undefined,
  current: Operator | undefined,
  ctx: SdTableQueryContext
): Operator | undefined => {
  const { filter } = source;
  const operator = chip?.operator as Operator | undefined;
  if (isNoData(operator)) return operator;
  // why: chip trống mà cột chưa lưu toán tử thì toán tử dự phòng là của thanh, không phải người dùng chọn.
  if (chip && current === undefined && operator === source.operator && isEmptyTableFilterValue(rawOf(source, chip))) return undefined;
  if (chip && source.operatorMode === 'chip') return operator;
  // why: không còn chip, hoặc toán tử của chip suy từ dạng giá trị (IN / BETWEEN): chỉ rời khỏi NULL / NOT_NULL mới
  // đổi columnOperator, về toán tử mặc định của cột.
  const fallback =
    ctx.defaultColumnOperator?.[filter.field] ?? (filter.kind === 'column' ? filter.column.filter?.operator?.default : undefined);
  return isNoData(current) ? fallback : current;
};

/**
 * Giá trị lọc → chip của thanh: mọi field ghim, rồi các field đang lọc theo thứ tự của `prev`, cuối cùng theo thứ tự khai
 * báo. Chip có operator và dữ liệu bằng chip trong `prev` thì là chính object đó — sd-query-bar nhận chip theo tham chiếu.
 */
export const tableFilterToQuery = (state: TableFilterState, ctx: SdTableQueryContext, prev: readonly Filter[] = []): SdQuery => {
  const previous = new Map<string, Filter>();
  const order = new Map<string, number>();
  prev.forEach((filter, index) => {
    const key = (filter as { field?: string }).field;
    if (key === undefined || previous.has(key)) return;
    previous.set(key, filter);
    order.set(key, index);
  });
  const pinned: Filter[] = [];
  const rest: Filter[] = [];
  for (const field of ctx.fields) {
    const key = field.key as string;
    const source = ctx.sources.get(key);
    if (!source) continue;
    const chip = chipOf(source, state);
    if (!field.pinned && !chip.active) continue;
    const before = previous.get(key);
    const next =
      // why: so theo dạng chuẩn — popover gửi khoảng một đầu là `{ from }`, raw dựng lại là `{ from, to: null }`; coi là một
      // chip để không dựng lại DOM (và mất focus) ngay sau khi menu trả focus về chip.
      before && before.operator === chip.operator && sameRaw(source.shape, (before as { data?: unknown }).data, chip.data)
        ? before
        : ({ field: key, operator: chip.operator, data: chip.data } as Filter);
    (field.pinned ? pinned : rest).push(next);
  }
  const rank = (filter: Filter): number => order.get((filter as { field: string }).field) ?? Number.MAX_SAFE_INTEGER;
  // why: chip thêm giữ thứ tự người dùng thêm trong phiên (thứ tự trên thanh); chip mới đến từ raw xếp sau.
  const ordered = rest
    .map((filter, index) => ({ filter, index }))
    .sort((a, b) => rank(a.filter) - rank(b.filter) || a.index - b.index)
    .map(entry => entry.filter);
  return {
    filters: [...pinned, ...ordered],
    logic: 'AND',
    ...(ctx.search ? { search: state.search.term } : {}),
  };
};

/** Khoá của các field đang lọc: icon trên tiêu đề cột của chúng hiện trạng thái đang lọc. */
export const sdTableActiveQueryKeys = (state: TableFilterState, ctx: SdTableQueryContext): Set<string> => {
  const keys = new Set<string>();
  for (const [key, source] of ctx.sources) if (chipOf(source, state).active) keys.add(key);
  return keys;
};

const chipsByKey = (filters: readonly Filter[]): Map<string, Filter> => {
  const chips = new Map<string, Filter>();
  for (const filter of filters) {
    const key = (filter as { field?: string }).field;
    if (key !== undefined && !chips.has(key)) chips.set(key, filter);
  }
  return chips;
};

/**
 * Chip của thanh → giá trị lọc. Mỗi field trong `ctx.fields` được ghi theo chip của nó, không có chip thì về trống; những
 * field khác giữ nguyên. Chip trùng nghĩa với giá trị đang có (`[]` và `null`, `'1'` và `true`…) thì giữ đúng giá trị đang
 * có, nên đổi qua rồi đổi lại không làm thay đổi gì.
 */
export const queryToTableFilter = (query: SdQuery, ctx: SdTableQueryContext, current: TableFilterState): TableFilterState => {
  const chips = chipsByKey(query.filters);
  const next: TableFilterState = {
    search: { term: ctx.search ? (query.search ?? '').trim() : current.search.term, filters: { ...current.search.filters } },
    columnFilter: { ...current.columnFilter },
    columnOperator: { ...current.columnOperator },
  };
  for (const { key } of ctx.fields) {
    const source = ctx.sources.get(key as string)!;
    const { filter } = source;
    // why: chip của ô `disabled` chỉ để xem; ứng dụng giữ giá trị của nó, kể cả khi thanh gỡ hết chip.
    if (filter.appOwned) continue;
    const chip = chips.get(source.key);
    const before = readTableFilterField(filter, current);
    const value = rawOf(source, chip);
    if (!sameRaw(source.shape, before, value)) (filter.kind === 'search' ? next.search.filters : next.columnFilter)[filter.field] = value;
    if (filter.kind === 'search' || source.operatorMode === 'none') continue;
    const operator = operatorOf(source, chip, current.columnOperator[filter.field], ctx);
    if (operator) next.columnOperator[filter.field] = operator;
    else delete next.columnOperator[filter.field];
  }
  return next;
};

/**
 * Người dùng vừa sửa chip trên thanh → giá trị lọc. Chỉ ghi những field có chip khác trước: field khác có thể vừa được
 * `onChange` của ứng dụng đặt lại mà thanh chưa kịp dựng lại chip. Thêm một chip trống thì chưa đổi giá trị nào.
 */
export const editTableFilterByQuery = (
  previous: readonly Filter[],
  next: readonly Filter[],
  ctx: SdTableQueryContext,
  current: TableFilterState
): TableFilterState => {
  const before = chipsByKey(previous);
  const after = chipsByKey(next);
  const fields = ctx.fields.filter(({ key }) => {
    const old = before.get(key as string);
    const chip = after.get(key as string);
    if (old === chip) return false;
    return !!old || !chip || isNoData(chip.operator as Operator) || !isEmptyTableFilterValue(rawOf(ctx.sources.get(key as string)!, chip));
  });
  return queryToTableFilter({ filters: [...next], logic: 'AND', search: current.search.term }, { ...ctx, fields }, current);
};
