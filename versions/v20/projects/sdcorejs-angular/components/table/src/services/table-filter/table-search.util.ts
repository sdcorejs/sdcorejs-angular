import { isSignal, type Signal } from '@angular/core';
import { ɵSD_LOCAL_DATE_TIME, type SdDateTimeService } from '@sdcorejs/angular/services/date-time';
import { DateUtilities, FilterUtilities } from '@sdcorejs/utils/fns';
import type { Filter } from '@sdcorejs/utils/models';
import { resolveFieldValue } from '../field-value.util';
import { cloneTableFilterValue, isEmptyTableFilterValue } from './table-filter-value.util';
import type { SdTableOptionSearch, SdTableSearchFilter, SdTableSearchValue } from './table-search.model';

// Đường duy nhất đổi `filter.search` thành điều kiện: `SdConvertToPagingReq` gửi chúng cho server, bảng `type: 'local'`
// lọc dòng bằng chính chúng. Nội bộ.

export type TableFilterDates = Pick<SdDateTimeService, 'begin' | 'end' | 'beginOfNextDay' | 'parse'>;
export type TableFilterDateTime = TableFilterDates & Pick<SdDateTimeService, 'timeZone'>;

/**
 * Machine-zone date math, exactly the payload sent before time zones: the local bounds of
 * `SdDateTimeService`, and a datetime still read by `new Date(value)`.
 */
const LOCAL_FILTER_DATES: TableFilterDates = { ...ɵSD_LOCAL_DATE_TIME, parse: value => new Date(value as string | number | Date) };

export const tableFilterDates = (dateTime?: TableFilterDateTime): TableFilterDates =>
  dateTime && dateTime.timeZone !== 'local' ? dateTime : LOCAL_FILTER_DATES;

const unwrap = <T>(value: T | Signal<T>): T => (isSignal(value) ? (value as Signal<T>)() : value);

/** `hidden` / `disabled` là boolean hoặc Signal; đọc trong computed thì tự tính lại. */
export const isSearchFilterHidden = (item: SdTableSearchFilter): boolean => !!unwrap(item.hidden);
export const isSearchFilterDisabled = (item: SdTableSearchFilter): boolean => !!unwrap(item.disabled);

const toRange = (value: unknown): { from: unknown; to: unknown } => {
  const range = value as { from?: unknown; to?: unknown } | null | undefined;
  return { from: range?.from, to: range?.to };
};

/** `daterange` luôn là object để template và ô nhập đọc thẳng `.from`, `.to`. Trả về bản sao: ô nhập có thể sửa tại chỗ. */
const ownValue = (item: SdTableSearchFilter, value: unknown): unknown =>
  item.type === 'daterange' ? toRange(value) : cloneTableFilterValue({ value }).value;

export const searchFilterDefault = (item: SdTableSearchFilter): unknown => ownValue(item, unwrap(item.default as unknown));

/** Giá trị lúc mở bảng, và giá trị mặc định khi không truyền `cached`. Ô không còn khai báo thì bỏ. */
export const initialSearchValue = (option: SdTableOptionSearch, cached?: SdTableSearchValue): SdTableSearchValue => {
  const filters: SdTableSearchValue['filters'] = {};
  for (const item of option.filters ?? []) {
    // why: tenant dùng chung phải thắng cache riêng của màn; null là clear có chủ đích, chỉ thiếu khoá mới về mặc định.
    const restored = !isSignal(item.default) && !!cached && Object.prototype.hasOwnProperty.call(cached.filters ?? {}, item.field);
    filters[item.field] = restored ? ownValue(item, cached.filters[item.field]) : searchFilterDefault(item);
  }
  return { term: option.hideKeyword ? '' : (cached?.term?.trim() ?? ''), filters };
};

/** Mọi ô `required`, kể cả ô `hidden`, đã có giá trị. */
export const isSearchValueComplete = (option: SdTableOptionSearch | undefined, value: SdTableSearchValue | undefined): boolean =>
  (option?.filters ?? []).every(item => !item.required || !isEmptyTableFilterValue(value?.filters?.[item.field]));

const isBoundPair = (value: unknown): value is { from: unknown; to: unknown } =>
  !!value && typeof value === 'object' && 'from' in value && 'to' in value;

const dayBounds = (field: string, value: { from: unknown; to: unknown }, dates: TableFilterDates): Filter[] => [
  ...(value.from ? [{ field, operator: 'GREATER_OR_EQUAL', data: dates.begin(value.from)!.toISOString() } as Filter] : []),
  ...(value.to ? [{ field, operator: 'LESS_THAN', data: dates.beginOfNextDay(value.to)!.toISOString() } as Filter] : []),
];

/** Một ngày hoặc một thời điểm: chỉ có nghĩa khi ô khai operator ≥ hoặc ≤. */
const singleDate = (item: SdTableSearchFilter, field: string, value: unknown, dates: TableFilterDates): Filter[] => {
  const from = item.defaultOperator === 'GREATER_OR_EQUAL';
  if (!DateUtilities.isDate(value) || (!from && item.defaultOperator !== 'LESS_OR_EQUAL')) return [];
  if (item.type === 'date') return dayBounds(field, from ? { from: value, to: null } : { from: null, to: value }, dates);
  return [{ field, operator: item.defaultOperator, data: dates.parse(value)!.toISOString() } as Filter];
};

/** Điều kiện của một ô; mảng rỗng khi ô không có giá trị. */
const filterConditions = (item: SdTableSearchFilter, field: string, value: unknown, dates: TableFilterDates): Filter[] => {
  if (value === undefined || value === null || value === '') return [];
  switch (item.type) {
    case 'string':
      return item.defaultOperator === 'EQUAL' && typeof value === 'string' && value.includes(',')
        ? [{ field, operator: 'IN', data: value.split(',').map(text => text.trim()) }]
        : [{ field, operator: item.defaultOperator || 'CONTAIN', data: value } as Filter];
    case 'boolean':
      return [{ field, operator: 'EQUAL', data: value === true || value === 1 || value === 'true' || value === '1' }];
    case 'daterange':
      return isBoundPair(value) ? dayBounds(field, value, dates) : [];
    case 'date':
    case 'datetime':
      return isBoundPair(value) ? dayBounds(field, value, dates) : singleDate(item, field, value, dates);
    default:
      if (Array.isArray(value)) return value.length ? [{ field, operator: 'IN', data: value }] : [];
      if (isBoundPair(value)) return dayBounds(field, value, dates);
      return [{ field, operator: item.defaultOperator || 'EQUAL', data: value } as Filter];
  }
};

/** Điều kiện của các ô lọc, theo thứ tự khai báo. Không gồm từ khoá. */
export const searchFilterConditions = (
  option: SdTableOptionSearch | undefined,
  value: SdTableSearchValue | undefined,
  args: { dates: TableFilterDates; fieldMapping?: Record<string, string> }
): Filter[] =>
  (option?.filters ?? []).flatMap(item =>
    filterConditions(item, args.fieldMapping?.[item.field] || item.field, value?.filters?.[item.field], args.dates)
  );

const keywordFields = (option: SdTableOptionSearch): { field: string; operator: 'CONTAIN' | 'EQUAL' }[] => [
  ...[...new Set(option.containFields ?? [])].filter(Boolean).map(field => ({ field, operator: 'CONTAIN' as const })),
  ...[...new Set(option.equalFields ?? [])].filter(Boolean).map(field => ({ field, operator: 'EQUAL' as const })),
];

/** Điều kiện của từ khoá: một nhóm OR, hoặc không có gì. */
export const searchTermConditions = (
  option: SdTableOptionSearch | undefined,
  value: SdTableSearchValue | undefined,
  fieldMapping: Record<string, string> = {}
): Filter[] => {
  const term = value?.term?.trim();
  const fields = option ? keywordFields(option) : [];
  if (!term || !fields.length) return [];
  return [{ operator: 'OR', data: fields.map(({ field, operator }) => ({ field: fieldMapping[field] || field, operator, data: term })) }];
};

/**
 * Hàm lọc dòng của bảng `type: 'local'`; `undefined` khi `filter.search` không có điều kiện nào. Mọi loại ô trừ `custom`
 * lọc dòng bằng đúng điều kiện mà bảng server gửi đi.
 */
export const createSearchMatcher = (
  option: SdTableOptionSearch | undefined,
  value: SdTableSearchValue | undefined,
  dateTime?: TableFilterDateTime
): ((data: unknown) => boolean) | undefined => {
  if (!option || !value) return undefined;
  const conditions = searchFilterConditions({ ...option, filters: option.filters?.filter(item => item.type !== 'custom') }, value, {
    dates: tableFilterDates(dateTime),
  });
  const term = value.term?.trim().toLowerCase();
  const fields = term ? keywordFields(option) : [];
  if (!conditions.length && !fields.length) return undefined;

  const matchOption = dateTime && dateTime.timeZone !== 'local' ? { timeZone: dateTime.timeZone } : undefined;
  return data =>
    conditions.every(condition => {
      const raw = resolveFieldValue(data, (condition as { field: string }).field);
      // why: đọc giá trị bằng `resolveFieldValue` rồi so trên một field cố định: `match` ném lỗi với tên field có dấu cách.
      return raw !== undefined && FilterUtilities.match([{ ...condition, field: 'value' } as Filter], { value: raw }, matchOption);
    }) &&
    (!fields.length ||
      fields.some(({ field, operator }) => {
        const raw = resolveFieldValue(data, field);
        if (raw === null || raw === undefined) return false;
        const text = String(raw).toLowerCase();
        return operator === 'EQUAL' ? text === term : text.includes(term!);
      }));
};
