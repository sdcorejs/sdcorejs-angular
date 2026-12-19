import { ɵSD_LOCAL_DATE_TIME, type SdDateTimeService } from '@sdcorejs/angular/services/date-time';

/**
 * So sánh giá trị lọc: nơi duy nhất quyết định hai giá trị có phải là một hay không. Nội bộ.
 *
 * `date` / `daterange`: so ngày lịch mà control hiển thị; `datetime`: so thời điểm; kiểu khác so theo giá trị.
 */
export interface TableFilterValueComparison {
  /** `type` của filter. Filter ngày dưới cột (kể cả cột `datetime`, `time`) chọn theo ngày nên truyền `'date'`. */
  type?: string;
  /** `inject(SdDateTimeService)` để theo `ISdCoreConfiguration.timeZone`; bỏ trống thì theo múi giờ của máy. */
  dates?: Pick<SdDateTimeService, 'toFormat' | 'parse'>;
}

/** Dạng trống: null, undefined, '', mảng rỗng, object (khoảng ngày, khoảng số) không có giá trị nào. */
export const isEmptyTableFilterValue = (value: unknown): boolean => isEmpty(value, new Set());

const isEmpty = (value: unknown, seen: Set<unknown>): boolean => {
  if (value === undefined || value === null || value === '') return true;
  if (Array.isArray(value)) return value.length === 0;
  if (value instanceof Date) return false;
  if (typeof value !== 'object') return false;
  if (seen.has(value)) return true;
  seen.add(value);
  const items = Object.values(value);
  // why: File và các object tương tự không có khoá nào để đọc nhưng vẫn là một giá trị.
  return items.length ? items.every(item => isEmpty(item, seen)) : Object.getPrototypeOf(value) === Object.prototype;
};

/**
 * Bản sao sâu của giá trị lọc. `Date` vẫn là `Date`, khoá `undefined` được giữ, object trỏ vòng (node cây có `parent`)
 * được sao chép đúng hình. Object của một class (File…) giữ tham chiếu.
 */
export const cloneTableFilterValue = <T extends object>(value: T | null | undefined): T => {
  if (value === null || value === undefined) return {} as T;
  return copy(value, new Map()) as T;
};

const copy = (value: unknown, copies: Map<unknown, unknown>): unknown => {
  if (value instanceof Date) return new Date(value.getTime());
  if (!value || typeof value !== 'object') return value;
  const existing = copies.get(value);
  if (existing) return existing;
  if (Array.isArray(value)) {
    const result: unknown[] = [];
    copies.set(value, result);
    for (const item of value) result.push(copy(item, copies));
    return result;
  }
  if (Object.getPrototypeOf(value) !== Object.prototype) return value;
  const result: Record<string, unknown> = {};
  copies.set(value, result);
  for (const key of Object.keys(value)) result[key] = copy((value as Record<string, unknown>)[key], copies);
  return result;
};

const toTime = (value: unknown): number => {
  if (value instanceof Date) return value.getTime();
  return typeof value === 'string' ? Date.parse(value) : Number.NaN;
};

const DATE_ONLY = /^\d{4}[-/]\d{2}[-/]\d{2}$/;

/**
 * `2026-01-02` và `2026/01/02` là cùng một ngày: default thường viết bằng `-`, còn sd-date và sd-date-range ghi lại bằng
 * `/`. Chỉ đổi dấu phân cách, không parse thành Date: JS hiểu dạng `-` là nửa đêm UTC, dạng `/` là nửa đêm địa phương.
 */
const normalizeDateOnly = (value: unknown): unknown =>
  typeof value === 'string' && DATE_ONLY.test(value) ? value.replaceAll('-', '/') : value;

/** Giá trị đơn của filter ngày theo `type`; `undefined` khi `type` không phải ngày hoặc giá trị không đọc được thành ngày. */
const dateKey = (value: unknown, { type, dates = ɵSD_LOCAL_DATE_TIME }: TableFilterValueComparison): string | number | undefined => {
  if (type === 'date' || type === 'daterange') return dates.toFormat(value, 'yyyy/MM/dd') || undefined;
  if (type === 'datetime') return dates.parse(value)?.getTime();
  return undefined;
};

/** Bằng nhau theo nghĩa lọc: mọi dạng trống bằng nhau, mảng so theo thứ tự, object so theo từng khoá. */
export const sameTableFilterValue = (a: unknown, b: unknown, comparison: TableFilterValueComparison = {}): boolean =>
  same(a, b, comparison, new Map());

/** `pairs`: các cặp object đang so dở. Gặp lại một cặp là giá trị trỏ vòng, coi như bằng và để phần còn lại quyết định. */
const same = (a: unknown, b: unknown, comparison: TableFilterValueComparison, pairs: Map<unknown, Set<unknown>>): boolean => {
  if (a === b) return true;
  const aEmpty = isEmptyTableFilterValue(a);
  const bEmpty = isEmptyTableFilterValue(b);
  if (aEmpty || bEmpty) return aEmpty && bEmpty;
  if (typeof a === 'object' && typeof b === 'object' && !(a instanceof Date) && !(b instanceof Date)) {
    if (pairs.get(a)?.has(b)) return true;
    pairs.set(a, (pairs.get(a) ?? new Set()).add(b));
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a) && a.length !== (b as unknown[]).length) return false;
    const left = a as Record<string, unknown>;
    const right = b as Record<string, unknown>;
    const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
    return keys.size > 0 && [...keys].every(key => same(left[key], right[key], comparison, pairs));
  }
  const aKey = dateKey(a, comparison);
  const bKey = dateKey(b, comparison);
  if (aKey !== undefined && bKey !== undefined) return aKey === bKey;
  if (a instanceof Date || b instanceof Date) {
    const time = toTime(a);
    return !Number.isNaN(time) && time === toTime(b);
  }
  return normalizeDateOnly(a) === normalizeDateOnly(b);
};

/** Mọi field của hai bản ghi bằng nhau, mỗi field so theo `typeOf(field)`; field chỉ có ở một bên thì phải trống. */
export const sameTableFilterValues = (
  left: Record<string, unknown> | null | undefined,
  right: Record<string, unknown> | null | undefined,
  comparison: { typeOf?: (field: string) => string | undefined } & Pick<TableFilterValueComparison, 'dates'> = {}
): boolean => {
  const fields = new Set([...Object.keys(left ?? {}), ...Object.keys(right ?? {})]);
  return [...fields].every(field =>
    sameTableFilterValue(left?.[field], right?.[field], { type: comparison.typeOf?.(field), dates: comparison.dates })
  );
};
