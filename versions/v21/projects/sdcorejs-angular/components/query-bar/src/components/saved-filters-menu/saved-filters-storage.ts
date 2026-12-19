/** localStorage key of the saved filters of `key` — unchanged since the first release, so old lists still load. */
export const ɵsdSavedFiltersStorageKey = (key: string): string => `sd-query-bar:savedFilters:${key}`;

/** Nhiều nhất bao nhiêu bộ lọc trong một danh sách. Danh sách cũ dài hơn vẫn đọc và chọn được, chỉ không lưu thêm. */
export const ɵSD_SAVED_FILTERS_MAX = 10;

// why: chép từ `components/table/src/services/table-query-params/table-query-params.util.ts` (ISO_DATE + reviver).
// query-bar không được import components/table (sai chiều phụ thuộc) và @sdcorejs/utils chưa có helper tương đương.
// Chỉ đúng định dạng `Date#toJSON` mới đọc lại thành `Date`; chuỗi ngày người dùng gõ (`2026-11-09`) giữ là chuỗi.
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const reviveDate = (_: string, value: unknown): unknown => (typeof value === 'string' && ISO_DATE.test(value) ? new Date(value) : value);

/** What every saved filter has, whoever owns the list. */
export interface ɵSdSavedFilterRecord {
  id: string;
  name: string;
}

/** A list read back from storage. `error`: the stored text is not a JSON array (or storage cannot be read). */
export interface ɵSdSavedFiltersRead<T extends ɵSdSavedFilterRecord> {
  filters: T[];
  error: boolean;
}

/** Whether a stored entry of `sd-query-bar` holds a query. */
export const ɵsdIsSavedQuery = (record: Record<string, unknown>): boolean => {
  const query = record['query'];
  if (!query || typeof query !== 'object') return false;
  const { filters } = query as { filters?: unknown };
  return filters === undefined || Array.isArray(filters);
};

/**
 * Parses the stored list. Dates written by `JSON.stringify` come back as `Date`. Entries without `id` or `name`, and the
 * ones `isRecord` refuses, are dropped one by one instead of losing the whole list.
 */
export function ɵsdReadSavedFilters<T extends ɵSdSavedFilterRecord>(
  raw: string | null,
  isRecord: (record: ɵSdSavedFilterRecord & Record<string, unknown>) => boolean
): ɵSdSavedFiltersRead<T> {
  if (raw === null || raw === '') return { filters: [], error: false };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw, reviveDate);
  } catch {
    return { filters: [], error: true };
  }
  if (!Array.isArray(parsed)) return { filters: [], error: true };
  const filters = parsed.filter((value: unknown) => {
    if (!value || typeof value !== 'object') return false;
    const record = value as ɵSdSavedFilterRecord & Record<string, unknown>;
    return typeof record.id === 'string' && !!record.id && typeof record.name === 'string' && isRecord(record);
  });
  return { filters: filters as T[], error: false };
}
