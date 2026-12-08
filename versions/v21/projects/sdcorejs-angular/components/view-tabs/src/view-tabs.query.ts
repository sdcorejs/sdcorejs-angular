import type { SdQuery } from '@sdcorejs/angular/components/query-bar';

// why: viết lại luật "filter rỗng" của query-bar (`ɵsdQueryFilterActive`, nội bộ, không export) — entry point này chỉ
// được import type công khai của query-bar (ticket #184, quy tắc 10).
const NO_DATA_OPERATORS = new Set(['NULL', 'NOT_NULL']);
const GROUP_OPERATORS = new Set(['AND', 'OR']);
const SET_OPERATORS = new Set(['IN', 'NOT_IN']);

const hasValue = (value: unknown): boolean => value !== null && value !== undefined && value !== '';

/** Stable JSON: keys sorted, `undefined` dropped, dates as ISO strings. */
function stable(value: unknown): unknown {
  if (value instanceof Date) return { $date: Number.isNaN(value.getTime()) ? null : value.toISOString() };
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) {
      const item = (value as Record<string, unknown>)[key];
      if (item !== undefined) out[key] = stable(item);
    }
    return out;
  }
  return value;
}

interface NormalFilter {
  readonly field: string;
  readonly json: string;
}

function normalizeFilter(filter: unknown): NormalFilter | null {
  if (!filter || typeof filter !== 'object') return null;
  const { field, operator, data } = filter as { field?: unknown; operator?: unknown; data?: unknown };
  const op = typeof operator === 'string' ? operator : '';
  if (GROUP_OPERATORS.has(op) && field === undefined) {
    const children = normalizeFilters(Array.isArray(data) ? data : []);
    if (!children.length) return null;
    return { field: '', json: JSON.stringify({ operator: op, data: children.map(child => JSON.parse(child.json)) }) };
  }
  if (!NO_DATA_OPERATORS.has(op)) {
    if (!hasValue(data)) return null;
    if (Array.isArray(data) && !data.length) return null;
    if (op === 'BETWEEN' && typeof data === 'object') {
      const range = data as { from?: unknown; to?: unknown };
      if (!hasValue(range.from) && !hasValue(range.to)) return null;
    }
  }
  const rest = stable({ ...(filter as object) }) as Record<string, unknown>;
  // IN / NOT_IN test membership: the order of the values does not change the result.
  if (SET_OPERATORS.has(op) && Array.isArray(rest['data'])) {
    rest['data'] = [...(rest['data'] as unknown[])].sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
  }
  if (NO_DATA_OPERATORS.has(op)) delete rest['data'];
  return { field: typeof field === 'string' ? field : '', json: JSON.stringify(rest) };
}

function normalizeFilters(filters: readonly unknown[]): NormalFilter[] {
  return filters
    .map(normalizeFilter)
    .filter((filter): filter is NormalFilter => filter !== null)
    .sort((a, b) => (a.field === b.field ? (a.json < b.json ? -1 : a.json > b.json ? 1 : 0) : a.field < b.field ? -1 : 1));
}

/** Canonical text of a query; two queries with the same text select the same records. */
export function ɵsdViewQueryKey<T>(query: SdQuery<T> | null | undefined): string {
  const filters = normalizeFilters(query?.filters ?? []);
  // One filter or none: AND and OR select the same records.
  const logic = filters.length > 1 ? (query?.logic ?? 'AND') : 'AND';
  const search = typeof query?.search === 'string' ? query.search.trim() : '';
  return JSON.stringify({ filters: filters.map(filter => filter.json), logic, search });
}

/**
 * Whether two queries select the same records: empty filters are dropped, filters are sorted by `field`, `logic`
 * defaults to `'AND'`, `search` is trimmed, values compare as stable JSON (dates by instant, `IN` / `NOT_IN` values as a
 * set). `null` equals an empty query. Used for the "Filters changed" mark.
 */
export function sdViewQueryEquals<T>(a: SdQuery<T> | null, b: SdQuery<T> | null): boolean {
  return a === b || ɵsdViewQueryKey(a) === ɵsdViewQueryKey(b);
}
