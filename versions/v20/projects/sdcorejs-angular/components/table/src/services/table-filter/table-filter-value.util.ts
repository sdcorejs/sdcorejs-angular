import { ɵSD_LOCAL_DATE_TIME, type SdDateTimeService } from '@sdcorejs/angular/services/date-time';

/**
 * So sánh giá trị lọc, dùng chung cho chấm "có thay đổi chưa áp dụng" của nút Tìm kiếm và cho Bỏ lọc. Nội bộ.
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
export const isEmptyTableFilterValue = (value: unknown): boolean => {
  if (value === undefined || value === null || value === '') return true;
  if (Array.isArray(value)) return value.length === 0;
  if (value instanceof Date) return false;
  if (typeof value === 'object') return Object.values(value).every(isEmptyTableFilterValue);
  return false;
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
export const sameTableFilterValue = (a: unknown, b: unknown, comparison: TableFilterValueComparison = {}): boolean => {
  // why: ngoài việc nhanh hơn, cùng một object thì không đi sâu: giá trị `custom` có thể trỏ vòng (node cây có `parent`).
  if (a === b) return true;
  const aEmpty = isEmptyTableFilterValue(a);
  const bEmpty = isEmptyTableFilterValue(b);
  if (aEmpty || bEmpty) return aEmpty && bEmpty;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((item, index) => sameTableFilterValue(item, b[index], comparison));
  }
  if (typeof a === 'object' && typeof b === 'object' && !(a instanceof Date) && !(b instanceof Date)) {
    return sameTableFilterValues(a as Record<string, unknown>, b as Record<string, unknown>, {
      typeOf: () => comparison.type,
      dates: comparison.dates,
    });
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
