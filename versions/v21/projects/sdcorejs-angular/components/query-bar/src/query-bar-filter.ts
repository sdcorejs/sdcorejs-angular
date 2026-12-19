import { Utilities } from '@sdcorejs/utils/fns';
import { Filter, Operator } from '@sdcorejs/utils/models';

import { SD_QUERY_MULTI_OPERATORS, SD_QUERY_NO_DATA_OPERATORS, SdQuery } from './query-bar.model';

const hasValue = (value: unknown): boolean => value !== null && value !== undefined && value !== '';

/**
 * A chip is "active" when it has a non-empty value OR a no-data operator (NULL / NOT_NULL). A BETWEEN range is active
 * when either end is set; `{ from: null, to: null }` is empty. Shared by the bar and the chip popover.
 *
 * Internal (`ɵ`): not exported from the entry point.
 */
export function ɵsdQueryFilterActive(filter: Filter): boolean {
  if (SD_QUERY_NO_DATA_OPERATORS.includes(filter.operator as Operator)) return true;
  const data = (filter as { data?: unknown }).data;
  if (data === null || data === undefined || data === '') return false;
  if (Array.isArray(data)) return data.length > 0;
  if (filter.operator === 'BETWEEN' && typeof data === 'object') {
    const range = data as { from?: unknown; to?: unknown };
    return hasValue(range.from) || hasValue(range.to);
  }
  return true;
}

/**
 * What a query asks for, part by part: one entry per filtered field, plus `logic` and `search`. Empty chips, the order of
 * the chips and spaces around the search text are left out: they do not change the result.
 *
 * Internal (`ɵ`): not exported from the entry point.
 */
export type ɵSdQueryParts = ReadonlyMap<string, string>;

export function ɵsdQueryParts(query: SdQuery): ɵSdQueryParts {
  const parts = new Map<string, string>();
  const active = query.filters.filter(filter => ɵsdQueryFilterActive(filter));
  for (const filter of active) {
    const part = `field:${'field' in filter ? (filter.field as string) : ''}`;
    parts.set(part, `${parts.get(part) ?? ''}${conditionText(filter)};`);
  }
  // why: một điều kiện thì AND hay OR cho cùng kết quả.
  if (active.length > 1 && query.logic === 'OR') parts.set('logic', query.logic);
  const search = query.search?.trim();
  if (search) parts.set('search', search);
  return parts;
}

export function ɵsdSameQueryParts(a: ɵSdQueryParts, b: ɵSdQueryParts): boolean {
  return a.size === b.size && [...a].every(([part, text]) => b.get(part) === text);
}

function conditionText(filter: Filter): string {
  const operator = filter.operator as Operator;
  if (SD_QUERY_NO_DATA_OPERATORS.includes(operator)) return operator;
  let data = (filter as { data?: unknown }).data;
  if (operator === 'BETWEEN' && data && typeof data === 'object' && !Array.isArray(data)) {
    // why: `{ from }` và `{ from, to: null }` là cùng một khoảng; ô nhập và host mỗi bên viết một kiểu.
    const { from, to } = data as { from?: unknown; to?: unknown };
    data = { from: hasValue(from) ? from : null, to: hasValue(to) ? to : null };
  }
  try {
    // why: IN / NOT_IN xét phần tử có trong danh sách hay không, nên thứ tự chọn không đổi kết quả.
    const text =
      SD_QUERY_MULTI_OPERATORS.includes(operator) && Array.isArray(data)
        ? data
            .map(item => Utilities.canonicalStringify(item))
            .sort()
            .join()
        : Utilities.canonicalStringify(data);
    return `${operator} ${text}`;
  } catch {
    // why: giá trị trỏ vòng không so được; coi như không đổi còn hơn báo "chưa áp dụng" mãi.
    return operator;
  }
}
