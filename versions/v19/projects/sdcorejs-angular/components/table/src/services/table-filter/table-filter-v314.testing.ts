// Spec-only fixture: nothing in the library imports this file.
//
// What `sd-table` 3.14 sent, kept and wrote for a set of filters. The cases below were run through the code of tag
// `v3.14`; the `V314_*_RESULTS` constants hold its output, so specs compare with the released behaviour instead of a
// guess. Old option names appear here on purpose: this is how an application wrote its table for 3.14.
// Do not edit the results by hand.

import type { SdTableColumn } from '../../models/table-column.model';
import type { TableFilterValue } from './table-filter.model';
import type { SdTableOptionSearch, SdTableSearchFilter } from './table-search.model';

/** A table option of 3.14, reduced to the parts that filter. */
export interface V314Table {
  columns: Record<string, unknown>[];
  externalFilters?: Record<string, unknown>[];
  quickSearch?: {
    containFields?: string[];
    equalFields?: string[];
    placeholder?: string;
    filters?: Record<string, unknown>[];
  };
}

/** Raw filter values of 3.14 (`TableFilterValue`). */
export interface V314Value {
  quickSearch?: { term: string; filters: Record<string, unknown> };
  columnFilter?: Record<string, unknown>;
  columnOperator?: Record<string, string>;
  externalFilter?: Record<string, unknown>;
}

export interface V314PagingCase {
  name: string;
  /** `ISdCoreConfiguration.timeZone`; every case that filters a date has one, so no result depends on the machine. */
  timeZone?: string;
  table: V314Table;
  value: V314Value;
  fieldMapping?: Record<string, string>;
}

const STATUSES = [
  { id: 'new', name: 'New' },
  { id: 'paid', name: 'Paid' },
  { id: 'done', name: 'Done' },
];
const STATUS_OPTION = { items: STATUSES, valueField: 'id', displayField: 'name' };
const lazy = { items: () => Promise.resolve(STATUSES), valueField: 'id', displayField: 'name' };
const NO_COLUMNS: Record<string, unknown>[] = [];

const external = (item: Record<string, unknown>, value: unknown, extra: Partial<V314PagingCase> = {}): Omit<V314PagingCase, 'name'> => ({
  table: { columns: NO_COLUMNS, externalFilters: [{ title: String(item['field']), ...item }] },
  value: { externalFilter: { [String(item['field'])]: value } },
  ...extra,
});

const quick = (item: Record<string, unknown>, value: unknown): Omit<V314PagingCase, 'name'> => ({
  table: { columns: NO_COLUMNS, quickSearch: { filters: [{ title: String(item['field']), ...item }] } },
  value: { quickSearch: { term: '', filters: { [String(item['field'])]: value } } },
});

const HCM = { timeZone: 'Asia/Ho_Chi_Minh' };
const NEW_YORK = { timeZone: 'America/New_York' };
const DAY = new Date('2026-12-10T03:00:00.000Z');
const NEXT_DAY = new Date('2026-12-12T03:00:00.000Z');

/** `SdConvertToPagingReq` of 3.14, one case per kind of filter and value. */
export const V314_PAGING_CASES: V314PagingCase[] = [
  { name: 'external string', ...external({ field: 'note', type: 'string' }, 'an phat') },
  { name: 'external string EQUAL', ...external({ field: 'code', type: 'string', defaultOperator: 'EQUAL' }, 'A01') },
  { name: 'external string EQUAL with commas', ...external({ field: 'code', type: 'string', defaultOperator: 'EQUAL' }, 'A01, A02 ,A03') },
  { name: 'external string with commas', ...external({ field: 'note', type: 'string' }, 'a, b') },
  { name: 'external string START_WITH', ...external({ field: 'code', type: 'string', defaultOperator: 'START_WITH' }, 'DH') },
  { name: 'external string empty', ...external({ field: 'note', type: 'string' }, '') },
  { name: 'external number', ...external({ field: 'total', type: 'number' }, 5) },
  { name: 'external number zero', ...external({ field: 'total', type: 'number' }, 0) },
  {
    name: 'external number GREATER_OR_EQUAL',
    ...external({ field: 'total', type: 'number', defaultOperator: 'GREATER_OR_EQUAL' }, 100),
  },
  { name: 'external number null', ...external({ field: 'total', type: 'number' }, null) },
  { name: 'external boolean true', ...external({ field: 'active', type: 'boolean' }, true) },
  { name: 'external boolean false', ...external({ field: 'active', type: 'boolean' }, false) },
  { name: 'external boolean "1"', ...external({ field: 'active', type: 'boolean' }, '1') },
  { name: 'external boolean "0"', ...external({ field: 'active', type: 'boolean' }, '0') },
  { name: 'external date from', ...external({ field: 'day', type: 'date', defaultOperator: 'GREATER_OR_EQUAL' }, DAY, HCM) },
  { name: 'external date to', ...external({ field: 'day', type: 'date', defaultOperator: 'LESS_OR_EQUAL' }, DAY, HCM) },
  {
    name: 'external date as text, New York',
    ...external({ field: 'day', type: 'date', defaultOperator: 'LESS_OR_EQUAL' }, '2026/12/10', NEW_YORK),
  },
  { name: 'external date without operator', ...external({ field: 'day', type: 'date' }, DAY, HCM) },
  { name: 'external date given as a range', ...external({ field: 'day', type: 'date' }, { from: DAY, to: NEXT_DAY }, HCM) },
  {
    name: 'external datetime from',
    ...external({ field: 'at', type: 'datetime', defaultOperator: 'GREATER_OR_EQUAL' }, new Date('2026-12-10T01:30:00.000Z'), HCM),
  },
  {
    name: 'external datetime to as text',
    ...external({ field: 'at', type: 'datetime', defaultOperator: 'LESS_OR_EQUAL' }, '2026/12/10 08:30:00', HCM),
  },
  { name: 'external daterange', ...external({ field: 'createdAt', type: 'daterange' }, { from: DAY, to: NEXT_DAY }, HCM) },
  {
    name: 'external daterange, New York',
    ...external({ field: 'createdAt', type: 'daterange' }, { from: '2026/12/10', to: '2026/12/12' }, NEW_YORK),
  },
  { name: 'external daterange from only', ...external({ field: 'createdAt', type: 'daterange' }, { from: DAY, to: null }, HCM) },
  { name: 'external daterange to only', ...external({ field: 'createdAt', type: 'daterange' }, { from: null, to: DAY }, HCM) },
  { name: 'external daterange empty', ...external({ field: 'createdAt', type: 'daterange' }, { from: null, to: null }, HCM) },
  { name: 'external values', ...external({ field: 'status', type: 'values', option: STATUS_OPTION }, 'new') },
  {
    name: 'external values NOT_EQUAL',
    ...external({ field: 'status', type: 'values', option: STATUS_OPTION, defaultOperator: 'NOT_EQUAL' }, 'new'),
  },
  {
    name: 'external values MULTIPLE',
    ...external({ field: 'status', type: 'values', option: { ...STATUS_OPTION, selection: 'MULTIPLE' } }, ['new', 'paid']),
  },
  {
    name: 'external values MULTIPLE empty',
    ...external({ field: 'status', type: 'values', option: { ...STATUS_OPTION, selection: 'MULTIPLE' } }, []),
  },
  { name: 'external lazy-values', ...external({ field: 'customerId', type: 'lazy-values', option: lazy }, 12) },
  {
    name: 'external lazy-values MULTIPLE',
    ...external({ field: 'customerId', type: 'lazy-values', option: { ...lazy, selection: 'MULTIPLE' } }, [12, 13]),
  },
  { name: 'external custom value', ...external({ field: 'custom', type: 'custom' }, 'x') },
  { name: 'external custom value with operator', ...external({ field: 'custom', type: 'custom', defaultOperator: 'CONTAIN' }, 'x') },
  { name: 'external custom list', ...external({ field: 'custom', type: 'custom' }, ['x', 'y']) },
  { name: 'external custom range', ...external({ field: 'custom', type: 'custom' }, { from: DAY, to: NEXT_DAY }, HCM) },
  { name: 'quick values', ...quick({ field: 'warehouseId', type: 'values', option: STATUS_OPTION }, 'paid') },
  {
    name: 'quick values NOT_EQUAL',
    ...quick({ field: 'warehouseId', type: 'values', option: STATUS_OPTION, defaultOperator: 'NOT_EQUAL' }, 'paid'),
  },
  {
    name: 'quick values MULTIPLE',
    ...quick({ field: 'warehouseId', type: 'values', option: { ...STATUS_OPTION, selection: 'MULTIPLE' } }, ['paid', 'done']),
  },
  {
    name: 'quick values MULTIPLE empty',
    ...quick({ field: 'warehouseId', type: 'values', option: { ...STATUS_OPTION, selection: 'MULTIPLE' } }, []),
  },
  { name: 'quick values null', ...quick({ field: 'warehouseId', type: 'values', option: STATUS_OPTION }, null) },
  { name: 'quick lazy-values', ...quick({ field: 'warehouseId', type: 'lazy-values', option: lazy }, 7) },
  {
    name: 'quick keyword',
    table: { columns: NO_COLUMNS, quickSearch: { containFields: ['code', 'customer.name', 'code'], equalFields: ['phone'] } },
    value: { quickSearch: { term: '  DH 01 ', filters: {} } },
  },
  {
    name: 'quick keyword without fields',
    table: { columns: NO_COLUMNS, quickSearch: {} },
    value: { quickSearch: { term: 'DH', filters: {} } },
  },
  {
    name: 'every source, mapped fields',
    ...HCM,
    table: {
      columns: [
        { field: 'code', title: 'Code', type: 'string', filter: { operator: { enable: true, default: 'CONTAIN' } } },
        { field: 'total', title: 'Total', type: 'number', filter: { type: 'split-number' } },
        { field: 'paid', title: 'Paid', type: 'boolean' },
        { field: 'updatedAt', title: 'Updated', type: 'date' },
        {
          field: 'state',
          title: 'State',
          type: 'values',
          option: { ...STATUS_OPTION, selection: 'MULTIPLE' },
          filter: { operator: { enable: true } },
        },
        { title: 'Group', field: 'group', type: 'children', children: [{ field: 'city', title: 'City', type: 'string' }] },
      ],
      externalFilters: [
        { field: 'note', title: 'Note', type: 'string' },
        { field: 'createdAt', title: 'Created', type: 'daterange' },
      ],
      quickSearch: {
        containFields: ['code'],
        filters: [{ field: 'warehouseId', title: 'Warehouse', type: 'values', option: STATUS_OPTION }],
      },
    },
    value: {
      externalFilter: { note: 'urgent', createdAt: { from: DAY, to: NEXT_DAY } },
      quickSearch: { term: 'DH', filters: { warehouseId: 'paid' } },
      columnFilter: { code: 'A', total: { from: 10, to: 20 }, paid: '1', updatedAt: { from: DAY, to: NEXT_DAY }, state: null, city: 'hn' },
      columnOperator: { code: 'START_WITH', state: 'NOT_NULL' },
    },
    fieldMapping: { warehouseId: 'warehouse.id', note: 'remark', city: 'address.city' },
  },
];

/** Rows of a `type: 'local'` table. */
export const V314_LOCAL_ROWS: Record<string, unknown>[] = [
  { id: 1, code: 'DH-001', total: 100, active: true, status: 'new', day: '2026-12-10T03:00:00.000Z', customer: { name: 'An Phat' } },
  { id: 2, code: 'DH-002', total: 0, active: false, status: 'paid', day: '2026-12-11T03:00:00.000Z', customer: { name: 'Binh Minh' } },
  { id: 3, code: 'HD-003', total: 250, active: '1', status: 'done', day: null, customer: { name: 'an khang' } },
  { id: 4, code: 'DH-004', total: null, active: null, status: null, day: '2026-12-12T20:00:00.000Z', customer: null },
  { id: 5, code: '', total: 100, active: 0, status: ['new', 'paid'], day: '2026-12-09T18:30:00.000Z', customer: { name: '' } },
];

const LOCAL_TABLE: V314Table = {
  columns: [
    { field: 'code', title: 'Code', type: 'string', filter: { operator: { enable: true } } },
    { field: 'total', title: 'Total', type: 'number' },
    { field: 'active', title: 'Active', type: 'boolean' },
    { field: 'status', title: 'Status', type: 'values', option: { ...STATUS_OPTION, selection: 'MULTIPLE' } },
    { field: 'day', title: 'Day', type: 'date' },
  ],
  quickSearch: {
    containFields: ['code', 'customer.name'],
    equalFields: ['id'],
    filters: [{ field: 'status', title: 'Status', type: 'values', option: { ...STATUS_OPTION, selection: 'MULTIPLE' } }],
  },
};

const local = (name: string, value: V314Value): V314PagingCase => ({ name, ...HCM, table: LOCAL_TABLE, value });

/** `filterLocalItems` of 3.14: keyword, quick dropdown and column filters. Its external filters never filtered rows. */
export const V314_LOCAL_CASES: V314PagingCase[] = [
  local('no filter', {}),
  local('keyword contained', { quickSearch: { term: 'dh', filters: {} } }),
  local('keyword in a nested field', { quickSearch: { term: 'AN ', filters: {} } }),
  local('keyword equal', { quickSearch: { term: '3', filters: {} } }),
  local('keyword without a match', { quickSearch: { term: 'zzz', filters: {} } }),
  local('dropdown one value', { quickSearch: { term: '', filters: { status: ['new'] } } }),
  local('dropdown two values', { quickSearch: { term: '', filters: { status: ['paid', 'done'] } } }),
  local('dropdown empty', { quickSearch: { term: '', filters: { status: [] } } }),
  local('dropdown and keyword', { quickSearch: { term: 'dh', filters: { status: ['new', 'paid'] } } }),
  local('column string', { columnFilter: { code: 'dh' } }),
  local('column string NOT_CONTAIN', { columnFilter: { code: 'dh' }, columnOperator: { code: 'NOT_CONTAIN' } }),
  local('column string NULL', { columnOperator: { code: 'NULL' } }),
  local('column number', { columnFilter: { total: 100 } }),
  local('column number zero', { columnFilter: { total: 0 } }),
  local('column number prefix', { columnFilter: { total: '>=100' } }),
  local('column boolean', { columnFilter: { active: '1' } }),
  local('column values', { columnFilter: { status: ['new', 'done'] } }),
  local('column date range', { columnFilter: { day: { from: DAY, to: new Date('2026-12-11T03:00:00.000Z') } } }),
  local('column, dropdown and keyword', {
    columnFilter: { total: '>=0' },
    quickSearch: { term: 'dh', filters: { status: ['new', 'paid'] } },
  }),
];

/**
 * A table opened in 3.14 by a user who set filters, moved to another page and came back. `local` in
 * `V314_STORAGE_RESULTS` is the whole localStorage it left.
 */
export interface V314StorageCase {
  name: string;
  filterKey?: string;
  cacheable?: boolean;
  table: V314Table;
  /** Fields of `quickSearch.filters` whose `default` is a Signal in the application; the fixture holds its value. */
  signalDefaults?: string[];
  /** What the user set; `undefined`: only opened the table. */
  set?: V314Value;
  configuration?: { inlineExternal?: Record<string, boolean>; mode?: 'default' | 'query-bar' };
  /** Record written by a release before 1.4, found in storage before 3.14 opened the table. */
  before14?: V314Value;
}

const text = (field: string, extra: Record<string, unknown> = {}): Record<string, unknown> => ({
  field,
  title: field,
  type: 'string',
  ...extra,
});
const values = (field: string, extra: Record<string, unknown> = {}): Record<string, unknown> => ({
  field,
  title: field,
  type: 'values',
  option: STATUS_OPTION,
  ...extra,
});
const multi = (field: string, extra: Record<string, unknown> = {}): Record<string, unknown> =>
  values(field, { option: { ...STATUS_OPTION, selection: 'MULTIPLE' }, ...extra });

const ORDER_COLUMNS: Record<string, unknown>[] = [
  text('code', { filter: { operator: { enable: true, default: 'CONTAIN', list: ['CONTAIN', 'EQUAL', 'NULL'] } } }),
  { field: 'total', title: 'total', type: 'number', filter: { default: 10 } },
  text('city', { hidden: true }),
  { field: 'group', title: 'group', type: 'children', children: [text('phone')] },
];

const tenantTable = (tenant: string): V314Table => ({
  columns: ORDER_COLUMNS,
  externalFilters: [text('note')],
  quickSearch: { filters: [values('tenant', { default: tenant, required: true })] },
});

export const V314_STORAGE_CASES: V314StorageCase[] = [
  {
    name: 'quick search and external filters',
    filterKey: 'orders',
    cacheable: true,
    table: {
      columns: ORDER_COLUMNS,
      externalFilters: [
        multi('status', { defaultShowing: true }),
        text('note'),
        { field: 'createdAt', title: 'createdAt', type: 'daterange', defaultShowing: true },
      ],
      quickSearch: { containFields: ['code'], filters: [values('warehouse')] },
    },
    set: {
      quickSearch: { term: 'DH', filters: { warehouse: 'new' } },
      externalFilter: { status: ['new', 'paid'], note: 'urgent', createdAt: { from: DAY, to: NEXT_DAY } },
      columnFilter: { code: 'A', total: null, city: 'hn', phone: '09' },
      columnOperator: { code: 'EQUAL' },
    },
    configuration: { inlineExternal: { status: false, note: true, createdAt: true }, mode: 'query-bar' },
  },
  {
    name: 'external filters only',
    filterKey: 'external-only',
    cacheable: true,
    table: { columns: ORDER_COLUMNS, externalFilters: [text('note', { default: 'x' }), values('status')] },
    set: {
      externalFilter: { note: null, status: 'paid' },
      columnFilter: { code: null, total: 5, city: null, phone: null },
    },
  },
  {
    name: 'quick search only',
    filterKey: 'quick-only',
    cacheable: true,
    table: { columns: ORDER_COLUMNS, quickSearch: { containFields: ['code'], filters: [values('warehouse'), multi('status')] } },
    set: { quickSearch: { term: 'kho', filters: { warehouse: null, status: ['done'] } } },
  },
  {
    name: 'four values filters in both lists',
    filterKey: 'four-values',
    cacheable: true,
    table: {
      columns: ORDER_COLUMNS,
      externalFilters: [values('e1'), multi('e2', { defaultShowing: true })],
      quickSearch: { filters: [values('q1'), multi('q2')] },
    },
    set: { quickSearch: { term: '', filters: { q1: 'new', q2: ['paid'] } }, externalFilter: { e1: 'done', e2: ['new'] } },
    configuration: { inlineExternal: { e1: true, e2: true } },
  },
  {
    name: 'six values filters, all external',
    filterKey: 'six-external',
    cacheable: true,
    table: { columns: ORDER_COLUMNS, externalFilters: ['a', 'b', 'c', 'd', 'e', 'f'].map(field => values(field)) },
    set: { externalFilter: { a: 'new', b: null, c: null, d: null, e: null, f: 'paid' } },
  },
  {
    name: 'six values filters in both lists',
    filterKey: 'six-mixed',
    cacheable: true,
    table: {
      columns: ORDER_COLUMNS,
      externalFilters: ['a', 'b', 'c'].map(field => values(field)),
      quickSearch: { filters: ['d', 'e', 'f'].map(field => values(field)) },
    },
    set: { externalFilter: { a: 'new', b: null, c: null }, quickSearch: { term: '', filters: { d: 'paid', e: null, f: null } } },
  },
  {
    name: 'tenant hn',
    filterKey: 'tenant',
    cacheable: true,
    table: tenantTable('hn'),
    signalDefaults: ['tenant'],
    set: { externalFilter: { note: 'from hn' } },
  },
  {
    name: 'tenant hcm',
    filterKey: 'tenant',
    cacheable: true,
    table: tenantTable('hcm'),
    signalDefaults: ['tenant'],
    set: { externalFilter: { note: 'from hcm' } },
  },
  {
    name: 'not cacheable',
    filterKey: 'not-cacheable',
    table: { columns: ORDER_COLUMNS, externalFilters: [text('note'), text('reason', { defaultShowing: true })] },
    set: { externalFilter: { note: 'session only', reason: null } },
    configuration: { inlineExternal: { note: true, reason: false }, mode: 'default' },
  },
  {
    name: 'record of a release before 1.4',
    filterKey: 'before-14',
    cacheable: true,
    table: { columns: ORDER_COLUMNS, externalFilters: [text('note'), values('status')], quickSearch: { containFields: ['code'] } },
    before14: { externalFilter: { note: 'old' }, columnFilter: { code: 'old', total: 1 } },
  },
  {
    name: 'record of a release before 1.4 next to one of 3.14',
    filterKey: 'before-14-both',
    cacheable: true,
    table: {
      columns: ORDER_COLUMNS,
      externalFilters: [text('note'), values('status')],
      quickSearch: { containFields: ['code'], filters: [values('warehouse')] },
    },
    before14: { externalFilter: { note: 'old' }, columnFilter: { code: 'old', total: 1 } },
    set: { externalFilter: { note: 'new', status: 'paid' }, quickSearch: { term: 'DH', filters: { warehouse: null } } },
  },
];

/** A list saved from the query bar of 3.14 (`filter.queryBar.savedFilters`), on the table of the first storage case. */
export const V314_SAVED_KEY = 'orders';
export const V314_SAVED_VALUES: { id: string; name: string; value: V314Value }[] = [
  {
    id: 'saved-1',
    name: 'Everything',
    value: {
      quickSearch: { term: 'DH', filters: { warehouse: 'new' } },
      externalFilter: { status: ['new', 'paid'], note: 'urgent', createdAt: { from: DAY, to: NEXT_DAY } },
      columnFilter: { code: 'A', total: 5, city: null, phone: '09' },
      columnOperator: { code: 'EQUAL' },
    },
  },
  {
    id: 'saved-2',
    name: 'No code',
    value: {
      quickSearch: { term: '', filters: { warehouse: null } },
      externalFilter: { status: [], note: null, createdAt: { from: DAY, to: null } },
      columnFilter: { code: null, total: null, city: null, phone: null },
      columnOperator: { code: 'NULL' },
    },
  },
];

/** Links of `syncQueryParams`, on the table of the first storage case with `autoId="orders"`. */
export const V314_URL_VALUES: {
  name: string;
  value: V314Value;
  sort?: ['code' | 'total', 'asc' | 'desc'];
  page?: number;
  size?: number;
}[] = [
  { name: 'everything', value: V314_STORAGE_CASES[0].set!, sort: ['total', 'desc'], page: 2, size: 100 },
  { name: 'external filters only', value: { externalFilter: { status: ['done'], note: 'urgent' } } },
  { name: 'cleared default', value: { columnFilter: { total: null } } },
];

export interface V314StorageResult {
  /** localStorage after the visit. */
  local: Record<string, string>;
  /** Filter values and filter settings the next visit of 3.14 started with. */
  value: V314Value;
  configuration: { inlineExternal: Record<string, boolean>; mode?: string };
  /** `pagingReq.filters` of that next visit, with `Asia/Ho_Chi_Minh`. */
  filters: unknown[];
}

export interface V314UrlResult {
  /** Value of `?table-orders=` written by the table. */
  param: string;
  /** Value of `?table-orders=` built by `sdTableQueryParams`; `undefined` when it has nothing to write. */
  link?: string;
  /** What 3.14 read back from `param`. */
  value: V314Value;
  sort: { active: string; direction: string };
  pageIndex: number;
  pageSize: number;
  filters: unknown[];
}

export const V314_PAGING_RESULTS: Record<string, unknown[]> = {
  'external string': [{ field: 'note', operator: 'CONTAIN', data: 'an phat' }],
  'external string EQUAL': [{ field: 'code', operator: 'EQUAL', data: 'A01' }],
  'external string EQUAL with commas': [{ field: 'code', operator: 'IN', data: ['A01', 'A02', 'A03'] }],
  'external string with commas': [{ field: 'note', operator: 'CONTAIN', data: 'a, b' }],
  'external string START_WITH': [{ field: 'code', operator: 'START_WITH', data: 'DH' }],
  'external string empty': [],
  'external number': [{ field: 'total', operator: 'EQUAL', data: 5 }],
  'external number zero': [{ field: 'total', operator: 'EQUAL', data: 0 }],
  'external number GREATER_OR_EQUAL': [{ field: 'total', operator: 'GREATER_OR_EQUAL', data: 100 }],
  'external number null': [],
  'external boolean true': [{ field: 'active', operator: 'EQUAL', data: true }],
  'external boolean false': [{ field: 'active', operator: 'EQUAL', data: false }],
  'external boolean "1"': [{ field: 'active', operator: 'EQUAL', data: true }],
  'external boolean "0"': [{ field: 'active', operator: 'EQUAL', data: false }],
  'external date from': [{ field: 'day', operator: 'GREATER_OR_EQUAL', data: '2026-12-09T17:00:00.000Z' }],
  'external date to': [{ field: 'day', operator: 'LESS_THAN', data: '2026-12-10T17:00:00.000Z' }],
  'external date as text, New York': [{ field: 'day', operator: 'LESS_THAN', data: '2026-12-11T05:00:00.000Z' }],
  'external date without operator': [],
  'external date given as a range': [
    { field: 'day', operator: 'GREATER_OR_EQUAL', data: '2026-12-09T17:00:00.000Z' },
    { field: 'day', operator: 'LESS_THAN', data: '2026-12-12T17:00:00.000Z' },
  ],
  'external datetime from': [{ field: 'at', operator: 'GREATER_OR_EQUAL', data: '2026-12-10T01:30:00.000Z' }],
  'external datetime to as text': [{ field: 'at', operator: 'LESS_OR_EQUAL', data: '2026-12-10T01:30:00.000Z' }],
  'external daterange': [
    { field: 'createdAt', operator: 'GREATER_OR_EQUAL', data: '2026-12-09T17:00:00.000Z' },
    { field: 'createdAt', operator: 'LESS_THAN', data: '2026-12-12T17:00:00.000Z' },
  ],
  'external daterange, New York': [
    { field: 'createdAt', operator: 'GREATER_OR_EQUAL', data: '2026-12-10T05:00:00.000Z' },
    { field: 'createdAt', operator: 'LESS_THAN', data: '2026-12-13T05:00:00.000Z' },
  ],
  'external daterange from only': [{ field: 'createdAt', operator: 'GREATER_OR_EQUAL', data: '2026-12-09T17:00:00.000Z' }],
  'external daterange to only': [{ field: 'createdAt', operator: 'LESS_THAN', data: '2026-12-10T17:00:00.000Z' }],
  'external daterange empty': [],
  'external values': [{ field: 'status', operator: 'EQUAL', data: 'new' }],
  'external values NOT_EQUAL': [{ field: 'status', operator: 'NOT_EQUAL', data: 'new' }],
  'external values MULTIPLE': [{ field: 'status', operator: 'IN', data: ['new', 'paid'] }],
  'external values MULTIPLE empty': [],
  'external lazy-values': [{ field: 'customerId', operator: 'EQUAL', data: 12 }],
  'external lazy-values MULTIPLE': [{ field: 'customerId', operator: 'IN', data: [12, 13] }],
  'external custom value': [{ field: 'custom', operator: 'EQUAL', data: 'x' }],
  'external custom value with operator': [{ field: 'custom', operator: 'CONTAIN', data: 'x' }],
  'external custom list': [{ field: 'custom', operator: 'IN', data: ['x', 'y'] }],
  'external custom range': [
    { field: 'custom', operator: 'GREATER_OR_EQUAL', data: '2026-12-09T17:00:00.000Z' },
    { field: 'custom', operator: 'LESS_THAN', data: '2026-12-12T17:00:00.000Z' },
  ],
  'quick values': [{ field: 'warehouseId', operator: 'EQUAL', data: 'paid' }],
  'quick values NOT_EQUAL': [{ field: 'warehouseId', operator: 'NOT_EQUAL', data: 'paid' }],
  'quick values MULTIPLE': [{ field: 'warehouseId', operator: 'IN', data: ['paid', 'done'] }],
  'quick values MULTIPLE empty': [],
  'quick values null': [],
  'quick lazy-values': [{ field: 'warehouseId', operator: 'EQUAL', data: 7 }],
  'quick keyword': [
    {
      operator: 'OR',
      data: [
        { field: 'code', operator: 'CONTAIN', data: 'DH 01' },
        { field: 'customer.name', operator: 'CONTAIN', data: 'DH 01' },
        { field: 'phone', operator: 'EQUAL', data: 'DH 01' },
      ],
    },
  ],
  'quick keyword without fields': [],
  'every source, mapped fields': [
    { field: 'remark', operator: 'CONTAIN', data: 'urgent' },
    { field: 'createdAt', operator: 'GREATER_OR_EQUAL', data: '2026-12-09T17:00:00.000Z' },
    { field: 'createdAt', operator: 'LESS_THAN', data: '2026-12-12T17:00:00.000Z' },
    { field: 'code', operator: 'START_WITH', data: 'A' },
    { field: 'total', operator: 'BETWEEN', data: { from: 10, to: 20 } },
    { field: 'paid', operator: 'EQUAL', data: true },
    { field: 'updatedAt', operator: 'BETWEEN', data: { from: '2026-12-09T17:00:00.000Z', to: '2026-12-12T16:59:59.999Z' } },
    { field: 'state', operator: 'NOT_NULL' },
    { field: 'address.city', operator: 'CONTAIN', data: 'hn' },
    { field: 'warehouse.id', operator: 'EQUAL', data: 'paid' },
    { operator: 'OR', data: [{ field: 'code', operator: 'CONTAIN', data: 'DH' }] },
  ],
};

export const V314_LOCAL_RESULTS: Record<string, number[]> = {
  'no filter': [1, 2, 3, 4, 5],
  'keyword contained': [1, 2, 4],
  'keyword in a nested field': [1, 3],
  'keyword equal': [3],
  'keyword without a match': [],
  'dropdown one value': [1],
  'dropdown two values': [2, 3],
  'dropdown empty': [1, 2, 3, 4, 5],
  'dropdown and keyword': [1, 2],
  'column string': [1, 2, 4],
  'column string NOT_CONTAIN': [3],
  'column string NULL': [],
  'column number': [1, 5],
  'column number zero': [2],
  'column number prefix': [1, 3, 5],
  'column boolean': [1, 3],
  'column values': [1, 3],
  'column date range': [1, 2, 5],
  'column, dropdown and keyword': [1, 2],
};

export const V314_STORAGE_RESULTS: Record<string, V314StorageResult> = {
  'quick search and external filters': {
    local: {
      'sdcorejs.storage@1:6815c0668ee8b36f6110ef9baf4eaae398b7cea7dbc14b643e1fa646a5555a53':
        '{"format":"sdcorejs.persistence-envelope","version":1,"kind":"value","identity":"6815c0668ee8b36f6110ef9baf4eaae398b7cea7dbc14b643e1fa646a5555a53","serializer":"sdcorejs.graph@1","payload":"{\\"format\\":\\"sdcorejs.graph\\",\\"version\\":1,\\"root\\":{\\"$ref\\":0},\\"nodes\\":[{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdOn\\",{\\"$ref\\":1}],[\\"data\\",{\\"$ref\\":2}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-17T09:41:28.715Z\\"},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"columnFilter\\",{\\"$ref\\":3}],[\\"columnOperator\\",{\\"$ref\\":4}],[\\"externalFilter\\",{\\"$ref\\":5}],[\\"quickSearch\\",{\\"$ref\\":10}]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"city\\",\\"hn\\"],[\\"code\\",\\"A\\"],[\\"phone\\",\\"09\\"],[\\"total\\",null]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"code\\",\\"CONTAIN\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdAt\\",{\\"$ref\\":6}],[\\"note\\",\\"urgent\\"],[\\"status\\",{\\"$ref\\":9}]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"from\\",{\\"$ref\\":7}],[\\"to\\",{\\"$ref\\":8}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-10T03:00:00.000Z\\"},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-12T03:00:00.000Z\\"},{\\"type\\":\\"array\\",\\"values\\":[\\"new\\",\\"paid\\"]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"filters\\",{\\"$ref\\":11}],[\\"term\\",\\"DH\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"warehouse\\",\\"new\\"]]}]}"}',
      'sdcorejs.storage@1:c1856e28c5ed724bec766d56ac94e5dccd14d831151b89543a00896cc25e7028':
        '{"format":"sdcorejs.persistence-envelope","version":1,"kind":"value","identity":"c1856e28c5ed724bec766d56ac94e5dccd14d831151b89543a00896cc25e7028","serializer":"sdcorejs.graph@1","payload":"{\\"format\\":\\"sdcorejs.graph\\",\\"version\\":1,\\"root\\":{\\"$ref\\":0},\\"nodes\\":[{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdOn\\",{\\"$ref\\":1}],[\\"data\\",{\\"$ref\\":2}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-17T09:41:28.715Z\\"},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"inlineExternal\\",{\\"$ref\\":3}],[\\"mode\\",\\"query-bar\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdAt\\",true],[\\"note\\",true],[\\"status\\",false]]}]}"}',
    },
    value: {
      quickSearch: { filters: { warehouse: 'new' }, term: 'DH' },
      externalFilter: {
        createdAt: { from: new Date('2026-12-10T03:00:00.000Z'), to: new Date('2026-12-12T03:00:00.000Z') },
        note: 'urgent',
        status: ['new', 'paid'],
      },
      columnFilter: { city: 'hn', code: 'A', phone: '09', total: null },
      columnOperator: { code: 'CONTAIN' },
    },
    configuration: { inlineExternal: { createdAt: true, note: true, status: false }, mode: 'query-bar' },
    filters: [
      { field: 'status', operator: 'IN', data: ['new', 'paid'] },
      { field: 'note', operator: 'CONTAIN', data: 'urgent' },
      { field: 'createdAt', operator: 'GREATER_OR_EQUAL', data: '2026-12-09T17:00:00.000Z' },
      { field: 'createdAt', operator: 'LESS_THAN', data: '2026-12-12T17:00:00.000Z' },
      { field: 'code', operator: 'CONTAIN', data: 'A' },
      { field: 'city', operator: 'CONTAIN', data: 'hn' },
      { field: 'phone', operator: 'CONTAIN', data: '09' },
      { field: 'warehouse', operator: 'EQUAL', data: 'new' },
      { operator: 'OR', data: [{ field: 'code', operator: 'CONTAIN', data: 'DH' }] },
    ],
  },
  'external filters only': {
    local: {
      'sdcorejs.storage@1:f2020979434f53e4bf204527b6d9c6651790489308ab0cc4f1ca3ff079d41bef':
        '{"format":"sdcorejs.persistence-envelope","version":1,"kind":"value","identity":"f2020979434f53e4bf204527b6d9c6651790489308ab0cc4f1ca3ff079d41bef","serializer":"sdcorejs.graph@1","payload":"{\\"format\\":\\"sdcorejs.graph\\",\\"version\\":1,\\"root\\":{\\"$ref\\":0},\\"nodes\\":[{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdOn\\",{\\"$ref\\":1}],[\\"data\\",{\\"$ref\\":2}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-17T09:45:29.615Z\\"},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"inlineExternal\\",{\\"$ref\\":3}]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"note\\",false],[\\"status\\",false]]}]}"}',
      'sdcorejs.storage@1:c4500926f925c246926cea91cf9eb796a622d83c8689fe55a8b5937aa88248dd':
        '{"format":"sdcorejs.persistence-envelope","version":1,"kind":"value","identity":"c4500926f925c246926cea91cf9eb796a622d83c8689fe55a8b5937aa88248dd","serializer":"sdcorejs.graph@1","payload":"{\\"format\\":\\"sdcorejs.graph\\",\\"version\\":1,\\"root\\":{\\"$ref\\":0},\\"nodes\\":[{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdOn\\",{\\"$ref\\":1}],[\\"data\\",{\\"$ref\\":2}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-17T09:45:29.615Z\\"},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"columnFilter\\",{\\"$ref\\":3}],[\\"columnOperator\\",{\\"$ref\\":4}],[\\"externalFilter\\",{\\"$ref\\":5}]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"city\\",null],[\\"code\\",null],[\\"phone\\",null],[\\"total\\",5]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"code\\",\\"CONTAIN\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"note\\",null],[\\"status\\",\\"paid\\"]]}]}"}',
    },
    value: {
      externalFilter: { note: null, status: 'paid' },
      columnFilter: { city: null, code: null, phone: null, total: 5 },
      columnOperator: { code: 'CONTAIN' },
    },
    configuration: { inlineExternal: { note: false, status: false } },
    filters: [
      { field: 'status', operator: 'EQUAL', data: 'paid' },
      { field: 'total', operator: 'EQUAL', data: 5 },
    ],
  },
  'quick search only': {
    local: {
      'sdcorejs.storage@1:7ad3cc09c80a90a6f5bf9684b0abed8121d65c6957345c59b8413a494c895e60':
        '{"format":"sdcorejs.persistence-envelope","version":1,"kind":"value","identity":"7ad3cc09c80a90a6f5bf9684b0abed8121d65c6957345c59b8413a494c895e60","serializer":"sdcorejs.graph@1","payload":"{\\"format\\":\\"sdcorejs.graph\\",\\"version\\":1,\\"root\\":{\\"$ref\\":0},\\"nodes\\":[{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdOn\\",{\\"$ref\\":1}],[\\"data\\",{\\"$ref\\":2}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-17T09:49:30.515Z\\"},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"columnFilter\\",{\\"$ref\\":3}],[\\"columnOperator\\",{\\"$ref\\":4}],[\\"externalFilter\\",{\\"$ref\\":5}],[\\"quickSearch\\",{\\"$ref\\":6}]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"city\\",{\\"$type\\":\\"undefined\\"}],[\\"code\\",{\\"$type\\":\\"undefined\\"}],[\\"phone\\",{\\"$type\\":\\"undefined\\"}],[\\"total\\",10]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"code\\",\\"CONTAIN\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"filters\\",{\\"$ref\\":7}],[\\"term\\",\\"kho\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"status\\",{\\"$ref\\":8}],[\\"warehouse\\",null]]},{\\"type\\":\\"array\\",\\"values\\":[\\"done\\"]}]}"}',
      'sdcorejs.storage@1:009218fce2dd9e8cf66718fb70cce94bd898f3db5db324d8b2bdb65042a1aa4c':
        '{"format":"sdcorejs.persistence-envelope","version":1,"kind":"value","identity":"009218fce2dd9e8cf66718fb70cce94bd898f3db5db324d8b2bdb65042a1aa4c","serializer":"sdcorejs.graph@1","payload":"{\\"format\\":\\"sdcorejs.graph\\",\\"version\\":1,\\"root\\":{\\"$ref\\":0},\\"nodes\\":[{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdOn\\",{\\"$ref\\":1}],[\\"data\\",{\\"$ref\\":2}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-17T09:49:30.515Z\\"},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"inlineExternal\\",{\\"$ref\\":3}]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[]}]}"}',
    },
    value: {
      quickSearch: { filters: { status: ['done'], warehouse: null }, term: 'kho' },
      externalFilter: {},
      columnFilter: { total: 10 },
      columnOperator: { code: 'CONTAIN' },
    },
    configuration: { inlineExternal: {} },
    filters: [
      { field: 'total', operator: 'EQUAL', data: 10 },
      { field: 'status', operator: 'IN', data: ['done'] },
      { operator: 'OR', data: [{ field: 'code', operator: 'CONTAIN', data: 'kho' }] },
    ],
  },
  'four values filters in both lists': {
    local: {
      'sdcorejs.storage@1:2011b953c98705ebc823e82c1cacb416b87f629420d59547277015a0f6a27f21':
        '{"format":"sdcorejs.persistence-envelope","version":1,"kind":"value","identity":"2011b953c98705ebc823e82c1cacb416b87f629420d59547277015a0f6a27f21","serializer":"sdcorejs.graph@1","payload":"{\\"format\\":\\"sdcorejs.graph\\",\\"version\\":1,\\"root\\":{\\"$ref\\":0},\\"nodes\\":[{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdOn\\",{\\"$ref\\":1}],[\\"data\\",{\\"$ref\\":2}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-17T09:53:31.415Z\\"},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"inlineExternal\\",{\\"$ref\\":3}]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"e1\\",true],[\\"e2\\",true]]}]}"}',
      'sdcorejs.storage@1:1d6e991af6d2f35032564cfd55acd13d0d0db90ba9b07c7cebfc3d2c0dd63761':
        '{"format":"sdcorejs.persistence-envelope","version":1,"kind":"value","identity":"1d6e991af6d2f35032564cfd55acd13d0d0db90ba9b07c7cebfc3d2c0dd63761","serializer":"sdcorejs.graph@1","payload":"{\\"format\\":\\"sdcorejs.graph\\",\\"version\\":1,\\"root\\":{\\"$ref\\":0},\\"nodes\\":[{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdOn\\",{\\"$ref\\":1}],[\\"data\\",{\\"$ref\\":2}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-17T09:53:31.415Z\\"},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"columnFilter\\",{\\"$ref\\":3}],[\\"columnOperator\\",{\\"$ref\\":4}],[\\"externalFilter\\",{\\"$ref\\":5}],[\\"quickSearch\\",{\\"$ref\\":7}]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"city\\",{\\"$type\\":\\"undefined\\"}],[\\"code\\",{\\"$type\\":\\"undefined\\"}],[\\"phone\\",{\\"$type\\":\\"undefined\\"}],[\\"total\\",10]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"code\\",\\"CONTAIN\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"e1\\",\\"done\\"],[\\"e2\\",{\\"$ref\\":6}]]},{\\"type\\":\\"array\\",\\"values\\":[\\"new\\"]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"filters\\",{\\"$ref\\":8}],[\\"term\\",\\"\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"q1\\",\\"new\\"],[\\"q2\\",{\\"$ref\\":9}]]},{\\"type\\":\\"array\\",\\"values\\":[\\"paid\\"]}]}"}',
    },
    value: {
      quickSearch: { filters: { q1: 'new', q2: ['paid'] }, term: '' },
      externalFilter: { e1: 'done', e2: ['new'] },
      columnFilter: { total: 10 },
      columnOperator: { code: 'CONTAIN' },
    },
    configuration: { inlineExternal: { e1: true, e2: true } },
    filters: [
      { field: 'e1', operator: 'EQUAL', data: 'done' },
      { field: 'e2', operator: 'IN', data: ['new'] },
      { field: 'total', operator: 'EQUAL', data: 10 },
      { field: 'q1', operator: 'EQUAL', data: 'new' },
      { field: 'q2', operator: 'IN', data: ['paid'] },
    ],
  },
  'six values filters, all external': {
    local: {
      'sdcorejs.storage@1:9d9dcb5bd795cead826c188a63d0d0d678a425e5e398d25a8233cefe7485255c':
        '{"format":"sdcorejs.persistence-envelope","version":1,"kind":"value","identity":"9d9dcb5bd795cead826c188a63d0d0d678a425e5e398d25a8233cefe7485255c","serializer":"sdcorejs.graph@1","payload":"{\\"format\\":\\"sdcorejs.graph\\",\\"version\\":1,\\"root\\":{\\"$ref\\":0},\\"nodes\\":[{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdOn\\",{\\"$ref\\":1}],[\\"data\\",{\\"$ref\\":2}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-17T09:57:32.315Z\\"},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"inlineExternal\\",{\\"$ref\\":3}]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"a\\",false],[\\"b\\",false],[\\"c\\",false],[\\"d\\",false],[\\"e\\",false],[\\"f\\",false]]}]}"}',
      'sdcorejs.storage@1:0375ecd723f600048ec32128bb12b372311b3d3188bb7e2222c5b8a21e6d1278':
        '{"format":"sdcorejs.persistence-envelope","version":1,"kind":"value","identity":"0375ecd723f600048ec32128bb12b372311b3d3188bb7e2222c5b8a21e6d1278","serializer":"sdcorejs.graph@1","payload":"{\\"format\\":\\"sdcorejs.graph\\",\\"version\\":1,\\"root\\":{\\"$ref\\":0},\\"nodes\\":[{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdOn\\",{\\"$ref\\":1}],[\\"data\\",{\\"$ref\\":2}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-17T09:57:32.315Z\\"},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"columnFilter\\",{\\"$ref\\":3}],[\\"columnOperator\\",{\\"$ref\\":4}],[\\"externalFilter\\",{\\"$ref\\":5}]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"city\\",{\\"$type\\":\\"undefined\\"}],[\\"code\\",{\\"$type\\":\\"undefined\\"}],[\\"phone\\",{\\"$type\\":\\"undefined\\"}],[\\"total\\",10]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"code\\",\\"CONTAIN\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"a\\",\\"new\\"],[\\"b\\",null],[\\"c\\",null],[\\"d\\",null],[\\"e\\",null],[\\"f\\",\\"paid\\"]]}]}"}',
    },
    value: {
      externalFilter: { a: 'new', b: null, c: null, d: null, e: null, f: 'paid' },
      columnFilter: { total: 10 },
      columnOperator: { code: 'CONTAIN' },
    },
    configuration: { inlineExternal: { a: false, b: false, c: false, d: false, e: false, f: false } },
    filters: [
      { field: 'a', operator: 'EQUAL', data: 'new' },
      { field: 'f', operator: 'EQUAL', data: 'paid' },
      { field: 'total', operator: 'EQUAL', data: 10 },
    ],
  },
  'six values filters in both lists': {
    local: {
      'sdcorejs.storage@1:9a1d7f55a0c4537ba115ab293eb7d79d05ba1ba574573062f62f06db358318ec':
        '{"format":"sdcorejs.persistence-envelope","version":1,"kind":"value","identity":"9a1d7f55a0c4537ba115ab293eb7d79d05ba1ba574573062f62f06db358318ec","serializer":"sdcorejs.graph@1","payload":"{\\"format\\":\\"sdcorejs.graph\\",\\"version\\":1,\\"root\\":{\\"$ref\\":0},\\"nodes\\":[{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdOn\\",{\\"$ref\\":1}],[\\"data\\",{\\"$ref\\":2}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-17T10:01:33.215Z\\"},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"inlineExternal\\",{\\"$ref\\":3}]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"a\\",false],[\\"b\\",false],[\\"c\\",false]]}]}"}',
      'sdcorejs.storage@1:ddc679d693402f7567dbea77d7cb49187e49c5742945e9328e4ca3f476d1e337':
        '{"format":"sdcorejs.persistence-envelope","version":1,"kind":"value","identity":"ddc679d693402f7567dbea77d7cb49187e49c5742945e9328e4ca3f476d1e337","serializer":"sdcorejs.graph@1","payload":"{\\"format\\":\\"sdcorejs.graph\\",\\"version\\":1,\\"root\\":{\\"$ref\\":0},\\"nodes\\":[{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdOn\\",{\\"$ref\\":1}],[\\"data\\",{\\"$ref\\":2}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-17T10:01:33.215Z\\"},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"columnFilter\\",{\\"$ref\\":3}],[\\"columnOperator\\",{\\"$ref\\":4}],[\\"externalFilter\\",{\\"$ref\\":5}],[\\"quickSearch\\",{\\"$ref\\":6}]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"city\\",{\\"$type\\":\\"undefined\\"}],[\\"code\\",{\\"$type\\":\\"undefined\\"}],[\\"phone\\",{\\"$type\\":\\"undefined\\"}],[\\"total\\",10]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"code\\",\\"CONTAIN\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"a\\",\\"new\\"],[\\"b\\",null],[\\"c\\",null]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"filters\\",{\\"$ref\\":7}],[\\"term\\",\\"\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"d\\",\\"paid\\"],[\\"e\\",null],[\\"f\\",null]]}]}"}',
    },
    value: {
      quickSearch: { filters: { d: 'paid', e: null, f: null }, term: '' },
      externalFilter: { a: 'new', b: null, c: null },
      columnFilter: { total: 10 },
      columnOperator: { code: 'CONTAIN' },
    },
    configuration: { inlineExternal: { a: false, b: false, c: false } },
    filters: [
      { field: 'a', operator: 'EQUAL', data: 'new' },
      { field: 'total', operator: 'EQUAL', data: 10 },
      { field: 'd', operator: 'EQUAL', data: 'paid' },
    ],
  },
  'tenant hn': {
    local: {
      'sdcorejs.storage@1:8c0b18224f35b4677e1a133ac43698130dab851d1335df0ba3c9ba5ec48a89fa':
        '{"format":"sdcorejs.persistence-envelope","version":1,"kind":"value","identity":"8c0b18224f35b4677e1a133ac43698130dab851d1335df0ba3c9ba5ec48a89fa","serializer":"sdcorejs.graph@1","payload":"{\\"format\\":\\"sdcorejs.graph\\",\\"version\\":1,\\"root\\":{\\"$ref\\":0},\\"nodes\\":[{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdOn\\",{\\"$ref\\":1}],[\\"data\\",{\\"$ref\\":2}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-17T10:05:34.115Z\\"},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"inlineExternal\\",{\\"$ref\\":3}]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"note\\",false]]}]}"}',
      'sdcorejs.storage@1:28373cae628de0ca2d0fa0fc53ec5c35cdb51851a15110db6c56eeb97968062d':
        '{"format":"sdcorejs.persistence-envelope","version":1,"kind":"value","identity":"28373cae628de0ca2d0fa0fc53ec5c35cdb51851a15110db6c56eeb97968062d","serializer":"sdcorejs.graph@1","payload":"{\\"format\\":\\"sdcorejs.graph\\",\\"version\\":1,\\"root\\":{\\"$ref\\":0},\\"nodes\\":[{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdOn\\",{\\"$ref\\":1}],[\\"data\\",{\\"$ref\\":2}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-17T10:05:34.115Z\\"},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"columnFilter\\",{\\"$ref\\":3}],[\\"columnOperator\\",{\\"$ref\\":4}],[\\"externalFilter\\",{\\"$ref\\":5}],[\\"quickSearch\\",{\\"$ref\\":6}]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"city\\",{\\"$type\\":\\"undefined\\"}],[\\"code\\",{\\"$type\\":\\"undefined\\"}],[\\"phone\\",{\\"$type\\":\\"undefined\\"}],[\\"total\\",10]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"code\\",\\"CONTAIN\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"note\\",\\"from hn\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"filters\\",{\\"$ref\\":7}],[\\"term\\",\\"\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"tenant\\",\\"hn\\"]]}]}"}',
    },
    value: {
      quickSearch: { filters: { tenant: 'hn' }, term: '' },
      externalFilter: { note: 'from hn' },
      columnFilter: { total: 10 },
      columnOperator: { code: 'CONTAIN' },
    },
    configuration: { inlineExternal: { note: false } },
    filters: [
      { field: 'note', operator: 'CONTAIN', data: 'from hn' },
      { field: 'total', operator: 'EQUAL', data: 10 },
      { field: 'tenant', operator: 'EQUAL', data: 'hn' },
    ],
  },
  'tenant hcm': {
    local: {
      'sdcorejs.storage@1:1695190abe01c5348d143a31409871721577e588903075b227a80145381be126':
        '{"format":"sdcorejs.persistence-envelope","version":1,"kind":"value","identity":"1695190abe01c5348d143a31409871721577e588903075b227a80145381be126","serializer":"sdcorejs.graph@1","payload":"{\\"format\\":\\"sdcorejs.graph\\",\\"version\\":1,\\"root\\":{\\"$ref\\":0},\\"nodes\\":[{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdOn\\",{\\"$ref\\":1}],[\\"data\\",{\\"$ref\\":2}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-17T10:09:35.015Z\\"},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"columnFilter\\",{\\"$ref\\":3}],[\\"columnOperator\\",{\\"$ref\\":4}],[\\"externalFilter\\",{\\"$ref\\":5}],[\\"quickSearch\\",{\\"$ref\\":6}]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"city\\",{\\"$type\\":\\"undefined\\"}],[\\"code\\",{\\"$type\\":\\"undefined\\"}],[\\"phone\\",{\\"$type\\":\\"undefined\\"}],[\\"total\\",10]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"code\\",\\"CONTAIN\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"note\\",\\"from hcm\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"filters\\",{\\"$ref\\":7}],[\\"term\\",\\"\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"tenant\\",\\"hcm\\"]]}]}"}',
      'sdcorejs.storage@1:8c0b18224f35b4677e1a133ac43698130dab851d1335df0ba3c9ba5ec48a89fa':
        '{"format":"sdcorejs.persistence-envelope","version":1,"kind":"value","identity":"8c0b18224f35b4677e1a133ac43698130dab851d1335df0ba3c9ba5ec48a89fa","serializer":"sdcorejs.graph@1","payload":"{\\"format\\":\\"sdcorejs.graph\\",\\"version\\":1,\\"root\\":{\\"$ref\\":0},\\"nodes\\":[{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdOn\\",{\\"$ref\\":1}],[\\"data\\",{\\"$ref\\":2}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-17T10:09:35.015Z\\"},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"inlineExternal\\",{\\"$ref\\":3}]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"note\\",false]]}]}"}',
    },
    value: {
      quickSearch: { filters: { tenant: 'hcm' }, term: '' },
      externalFilter: { note: 'from hcm' },
      columnFilter: { total: 10 },
      columnOperator: { code: 'CONTAIN' },
    },
    configuration: { inlineExternal: { note: false } },
    filters: [
      { field: 'note', operator: 'CONTAIN', data: 'from hcm' },
      { field: 'total', operator: 'EQUAL', data: 10 },
      { field: 'tenant', operator: 'EQUAL', data: 'hcm' },
    ],
  },
  'not cacheable': {
    local: {
      'sdcorejs.storage@1:bb89981a07eedf0b6aa544f3b3db5248b8d120061147eb780c35cb460a5298fc':
        '{"format":"sdcorejs.persistence-envelope","version":1,"kind":"value","identity":"bb89981a07eedf0b6aa544f3b3db5248b8d120061147eb780c35cb460a5298fc","serializer":"sdcorejs.graph@1","payload":"{\\"format\\":\\"sdcorejs.graph\\",\\"version\\":1,\\"root\\":{\\"$ref\\":0},\\"nodes\\":[{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdOn\\",{\\"$ref\\":1}],[\\"data\\",{\\"$ref\\":2}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-17T10:13:35.915Z\\"},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"inlineExternal\\",{\\"$ref\\":3}],[\\"mode\\",\\"default\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"note\\",true],[\\"reason\\",false]]}]}"}',
    },
    value: { externalFilter: {}, columnFilter: { total: 10 }, columnOperator: { code: 'CONTAIN' } },
    configuration: { inlineExternal: { note: true, reason: false }, mode: 'default' },
    filters: [{ field: 'total', operator: 'EQUAL', data: 10 }],
  },
  'record of a release before 1.4': {
    local: {
      'sdcorejs.storage@1:8f77e996c1e0e82bf19091ddef4ac5006f91d571b5b15b20a27c6de31bd2df8f':
        '{"format":"sdcorejs.persistence-envelope","version":1,"kind":"value","identity":"8f77e996c1e0e82bf19091ddef4ac5006f91d571b5b15b20a27c6de31bd2df8f","serializer":"sdcorejs.graph@1","payload":"{\\"format\\":\\"sdcorejs.graph\\",\\"version\\":1,\\"root\\":{\\"$ref\\":0},\\"nodes\\":[{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdOn\\",{\\"$ref\\":1}],[\\"data\\",{\\"$ref\\":2}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-17T10:15:35.915Z\\"},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"columnFilter\\",{\\"$ref\\":3}],[\\"columnOperator\\",{\\"$ref\\":4}],[\\"externalFilter\\",{\\"$ref\\":5}],[\\"quickSearch\\",{\\"$ref\\":6}]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"city\\",{\\"$type\\":\\"undefined\\"}],[\\"code\\",\\"old\\"],[\\"phone\\",{\\"$type\\":\\"undefined\\"}],[\\"total\\",1]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"code\\",\\"CONTAIN\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"note\\",\\"old\\"],[\\"status\\",{\\"$type\\":\\"undefined\\"}]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"filters\\",{\\"$ref\\":7}],[\\"term\\",\\"\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[]}]}"}',
      h1483780959:
        '{"data":{"externalFilter":{"note":"old"},"columnFilter":{"code":"old","total":1}},"createdOn":"2026-01-05T00:00:00.000Z"}',
      'sdcorejs.storage@1:f4312f7d64bc1fc8b0675e3e12e8f0b67d9c05c5e44e8be8591690d419f1143d':
        '{"format":"sdcorejs.persistence-envelope","version":1,"kind":"value","identity":"f4312f7d64bc1fc8b0675e3e12e8f0b67d9c05c5e44e8be8591690d419f1143d","serializer":"sdcorejs.graph@1","payload":"{\\"format\\":\\"sdcorejs.graph\\",\\"version\\":1,\\"root\\":{\\"$ref\\":0},\\"nodes\\":[{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdOn\\",{\\"$ref\\":1}],[\\"data\\",{\\"$ref\\":2}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-17T10:15:35.915Z\\"},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"inlineExternal\\",{\\"$ref\\":3}]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"note\\",false],[\\"status\\",false]]}]}"}',
    },
    value: {
      quickSearch: { filters: {}, term: '' },
      externalFilter: { note: 'old' },
      columnFilter: { code: 'old', total: 1 },
      columnOperator: { code: 'CONTAIN' },
    },
    configuration: { inlineExternal: { note: false, status: false } },
    filters: [
      { field: 'note', operator: 'CONTAIN', data: 'old' },
      { field: 'code', operator: 'CONTAIN', data: 'old' },
      { field: 'total', operator: 'EQUAL', data: 1 },
    ],
  },
  'record of a release before 1.4 next to one of 3.14': {
    local: {
      h884171791:
        '{"data":{"externalFilter":{"note":"old"},"columnFilter":{"code":"old","total":1}},"createdOn":"2026-01-05T00:00:00.000Z"}',
      'sdcorejs.storage@1:6933421af1c10282c027645368df7f6da151ba013c40642f52b464283afebad9':
        '{"format":"sdcorejs.persistence-envelope","version":1,"kind":"value","identity":"6933421af1c10282c027645368df7f6da151ba013c40642f52b464283afebad9","serializer":"sdcorejs.graph@1","payload":"{\\"format\\":\\"sdcorejs.graph\\",\\"version\\":1,\\"root\\":{\\"$ref\\":0},\\"nodes\\":[{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdOn\\",{\\"$ref\\":1}],[\\"data\\",{\\"$ref\\":2}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-17T10:19:36.815Z\\"},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"columnFilter\\",{\\"$ref\\":3}],[\\"columnOperator\\",{\\"$ref\\":4}],[\\"externalFilter\\",{\\"$ref\\":5}],[\\"quickSearch\\",{\\"$ref\\":6}]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"city\\",{\\"$type\\":\\"undefined\\"}],[\\"code\\",\\"old\\"],[\\"phone\\",{\\"$type\\":\\"undefined\\"}],[\\"total\\",1]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"code\\",\\"CONTAIN\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"note\\",\\"new\\"],[\\"status\\",\\"paid\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"filters\\",{\\"$ref\\":7}],[\\"term\\",\\"DH\\"]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"warehouse\\",null]]}]}"}',
      'sdcorejs.storage@1:230b93461f55b69caecde45aaf5ef7b5d2953c22c1f576ef75feeeadef566357':
        '{"format":"sdcorejs.persistence-envelope","version":1,"kind":"value","identity":"230b93461f55b69caecde45aaf5ef7b5d2953c22c1f576ef75feeeadef566357","serializer":"sdcorejs.graph@1","payload":"{\\"format\\":\\"sdcorejs.graph\\",\\"version\\":1,\\"root\\":{\\"$ref\\":0},\\"nodes\\":[{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"createdOn\\",{\\"$ref\\":1}],[\\"data\\",{\\"$ref\\":2}]]},{\\"type\\":\\"date\\",\\"value\\":\\"2026-12-17T10:19:36.815Z\\"},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"inlineExternal\\",{\\"$ref\\":3}]]},{\\"type\\":\\"object\\",\\"prototype\\":\\"object\\",\\"entries\\":[[\\"note\\",false],[\\"status\\",false]]}]}"}',
    },
    value: {
      quickSearch: { filters: { warehouse: null }, term: 'DH' },
      externalFilter: { note: 'new', status: 'paid' },
      columnFilter: { code: 'old', total: 1 },
      columnOperator: { code: 'CONTAIN' },
    },
    configuration: { inlineExternal: { note: false, status: false } },
    filters: [
      { field: 'note', operator: 'CONTAIN', data: 'new' },
      { field: 'status', operator: 'EQUAL', data: 'paid' },
      { field: 'code', operator: 'CONTAIN', data: 'old' },
      { field: 'total', operator: 'EQUAL', data: 1 },
      { operator: 'OR', data: [{ field: 'code', operator: 'CONTAIN', data: 'DH' }] },
    ],
  },
};

export const V314_SAVED_RESULTS: { key: string; raw: string; applied: Record<string, { value: V314Value; filters: unknown[] }> } = {
  key: 'sd-query-bar:savedFilters:sd-table:orders',
  raw: '[{"id":"saved-1","name":"Everything","query":{"filters":[{"field":"quick:warehouse","operator":"EQUAL","data":"new"},{"field":"external:status","operator":"IN","data":["new","paid"]},{"field":"external:note","operator":"CONTAIN","data":"urgent"},{"field":"external:createdAt","operator":"BETWEEN","data":{"from":"2026-12-10T03:00:00.000Z","to":"2026-12-12T03:00:00.000Z"}},{"field":"column:code","operator":"EQUAL","data":"A"},{"field":"column:total","operator":"EQUAL","data":5},{"field":"column:phone","operator":"CONTAIN","data":"09"}],"logic":"AND","search":"DH"}},{"id":"saved-2","name":"No code","query":{"filters":[{"field":"quick:warehouse","operator":"EQUAL","data":null},{"field":"external:createdAt","operator":"BETWEEN","data":{"from":"2026-12-10T03:00:00.000Z","to":null}},{"field":"column:code","operator":"NULL","data":null}],"logic":"AND","search":""}}]',
  applied: {
    'saved-1': {
      value: {
        quickSearch: { term: 'DH', filters: { warehouse: 'new' } },
        externalFilter: {
          status: ['new', 'paid'],
          note: 'urgent',
          createdAt: { from: new Date('2026-12-10T03:00:00.000Z'), to: new Date('2026-12-12T03:00:00.000Z') },
        },
        columnFilter: { code: 'A', total: 5, phone: '09' },
        columnOperator: { code: 'EQUAL' },
      },
      filters: [
        { field: 'status', operator: 'IN', data: ['new', 'paid'] },
        { field: 'note', operator: 'CONTAIN', data: 'urgent' },
        { field: 'createdAt', operator: 'GREATER_OR_EQUAL', data: '2026-12-09T17:00:00.000Z' },
        { field: 'createdAt', operator: 'LESS_THAN', data: '2026-12-12T17:00:00.000Z' },
        { field: 'code', operator: 'EQUAL', data: 'A' },
        { field: 'total', operator: 'EQUAL', data: 5 },
        { field: 'phone', operator: 'CONTAIN', data: '09' },
        { field: 'warehouse', operator: 'EQUAL', data: 'new' },
        { operator: 'OR', data: [{ field: 'code', operator: 'CONTAIN', data: 'DH' }] },
      ],
    },
    'saved-2': {
      value: {
        quickSearch: { term: '', filters: {} },
        externalFilter: { createdAt: { from: new Date('2026-12-10T03:00:00.000Z'), to: null } },
        columnFilter: { total: null },
        columnOperator: { code: 'NULL' },
      },
      filters: [
        { field: 'createdAt', operator: 'GREATER_OR_EQUAL', data: '2026-12-09T17:00:00.000Z' },
        { field: 'code', operator: 'NULL' },
      ],
    },
  },
};

export const V314_URL_RESULTS: Record<string, V314UrlResult> = {
  everything: {
    param:
      '{"q":{"t":"DH","f":{"warehouse":"new"}},"c":{"city":"hn","code":"A","phone":"09","total":null},"o":{"code":"EQUAL"},"e":{"createdAt":{"from":"2026-12-10T03:00:00.000Z","to":"2026-12-12T03:00:00.000Z"},"note":"urgent","status":["new","paid"]},"s":["total","desc"],"p":2,"z":100}',
    link: '{"q":{"t":"DH"},"c":{"city":"hn","code":"A","phone":"09"},"o":{"code":"EQUAL"},"e":{"createdAt":{"from":"2026-12-10T03:00:00.000Z","to":"2026-12-12T03:00:00.000Z"},"note":"urgent","status":["new","paid"]},"s":["total","desc"],"z":100}',
    value: {
      quickSearch: { term: 'DH', filters: { warehouse: 'new' } },
      columnFilter: { code: 'A', total: null, city: 'hn', phone: '09' },
      columnOperator: { code: 'EQUAL' },
      externalFilter: {
        status: ['new', 'paid'],
        note: 'urgent',
        createdAt: { from: new Date('2026-12-10T03:00:00.000Z'), to: new Date('2026-12-12T03:00:00.000Z') },
      },
    },
    sort: { active: 'total', direction: 'desc' },
    pageIndex: 1,
    pageSize: 100,
    filters: [
      { field: 'status', operator: 'IN', data: ['new', 'paid'] },
      { field: 'note', operator: 'CONTAIN', data: 'urgent' },
      { field: 'createdAt', operator: 'GREATER_OR_EQUAL', data: '2026-12-09T17:00:00.000Z' },
      { field: 'createdAt', operator: 'LESS_THAN', data: '2026-12-12T17:00:00.000Z' },
      { field: 'code', operator: 'EQUAL', data: 'A' },
      { field: 'city', operator: 'CONTAIN', data: 'hn' },
      { field: 'phone', operator: 'CONTAIN', data: '09' },
      { field: 'warehouse', operator: 'EQUAL', data: 'new' },
      { operator: 'OR', data: [{ field: 'code', operator: 'CONTAIN', data: 'DH' }] },
    ],
  },
  'external filters only': {
    param: '{"e":{"note":"urgent","status":["done"]}}',
    link: '{"e":{"note":"urgent","status":["done"]}}',
    value: {
      quickSearch: { term: '', filters: {} },
      columnFilter: { total: 10 },
      columnOperator: { code: 'CONTAIN' },
      externalFilter: { status: ['done'], note: 'urgent', createdAt: {} },
    },
    sort: { active: '', direction: '' },
    pageIndex: 0,
    pageSize: 50,
    filters: [
      { field: 'status', operator: 'IN', data: ['done'] },
      { field: 'note', operator: 'CONTAIN', data: 'urgent' },
      { field: 'total', operator: 'EQUAL', data: 10 },
    ],
  },
  'cleared default': {
    param: '{"c":{"total":null}}',
    value: {
      quickSearch: { term: '', filters: {} },
      columnFilter: { total: null },
      columnOperator: { code: 'CONTAIN' },
      externalFilter: { createdAt: {} },
    },
    sort: { active: '', direction: '' },
    pageIndex: 0,
    pageSize: 50,
    filters: [],
  },
};

/**
 * The same table written for the current version, by the conversion table of the changelog: both lists become
 * `search.filters`, `defaultShowing` becomes the opposite of `invisible`, and a table without `quickSearch` has no keyword.
 */
export const fromV314Table = (table: V314Table): { columns: SdTableColumn[]; search: SdTableOptionSearch } => {
  const { filters, ...keyword } = table.quickSearch ?? { hideKeyword: true };
  const shown = (table.externalFilters ?? []).map(({ defaultShowing, hidden: _hidden, ...item }) =>
    defaultShowing ? item : { ...item, invisible: true }
  );
  return {
    columns: table.columns as unknown as SdTableColumn[],
    search: { ...keyword, filters: [...shown, ...(filters ?? [])] as unknown as SdTableSearchFilter[] },
  };
};

/** Filter values of 3.14 in the current shape. */
export const fromV314Value = (value: V314Value): TableFilterValue => ({
  search: { term: value.quickSearch?.term ?? '', filters: { ...value.externalFilter, ...value.quickSearch?.filters } },
  columnFilter: value.columnFilter ?? {},
  columnOperator: (value.columnOperator ?? {}) as TableFilterValue['columnOperator'],
});

/** Conditions in one order: the current version sends the same set as 3.14, the keyword last. */
export const sortedConditions = (filters: readonly unknown[] | undefined): string[] =>
  (filters ?? []).map(item => JSON.stringify(item)).sort();
