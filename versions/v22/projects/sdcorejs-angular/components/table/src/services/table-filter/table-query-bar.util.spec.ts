import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SD_CORE_CONFIGURATION } from '@sdcorejs/angular/configurations';
import { SdQuery, SdQueryField } from '@sdcorejs/angular/components/query-bar';
import { SdDateTimeService } from '@sdcorejs/angular/services/date-time';
import { Filter } from '@sdcorejs/utils/models';
import { SdTableColumn, SdTableColumnAnyRow } from '../../models/table-column.model';
import { tableFilterFields, type TableFilterState } from './table-filter-place.util';
import { SdConvertToPagingReq, SdTableOptionFilter } from './table-filter.model';
import { SdTableOptionSearch, SdTableSearchFilter } from './table-search.model';
import {
  SdTableQueryContext,
  editTableFilterByQuery,
  queryToTableFilter,
  sdTableActiveQueryKeys,
  sdTableQueryFields,
  sdTableQueryTriggerPopup,
  sdTableShownQueryFields,
  tableFilterToQuery,
} from './table-query-bar.util';

// The query bar of sd-table is a view: the same edit must produce the same pagingReq as the fields of the search bar and
// of the filter row.

const LABELS = { filters: 'Bộ lọc', columns: 'Cột' };

const filters = [
  {
    field: 'warehouseId',
    title: 'Kho xuất',
    type: 'values',
    required: true,
    option: { valueField: 'id', displayField: 'name', items: [{ id: 'hn', name: 'Hà Nội' }] },
  },
  {
    field: 'tags',
    title: 'Nhãn',
    type: 'values',
    option: { valueField: 'id', displayField: 'name', items: [], selection: 'MULTIPLE' },
  },
  {
    field: 'status',
    title: 'Trạng thái',
    type: 'values',
    option: { valueField: 'id', displayField: 'name', items: [], selection: 'MULTIPLE' },
  },
  { field: 'createdAt', title: 'Ngày tạo', type: 'daterange', default: { from: '2026/10/01', to: '2026/10/31' } },
  {
    field: 'channel',
    title: 'Kênh bán',
    type: 'lazy-values',
    option: { valueField: 'id', displayField: 'name', items: () => Promise.resolve([]) },
  },
  { field: 'note', title: 'Ghi chú', type: 'string' },
  { field: 'codes', title: 'Mã', type: 'string', defaultOperator: 'EQUAL' },
  { field: 'qty', title: 'Số lượng', type: 'number' },
  { field: 'paid', title: 'Đã trả', type: 'boolean', option: { displayOnTrue: 'Rồi', displayOnFalse: 'Chưa' } },
  { field: 'from', title: 'Từ ngày', type: 'date', defaultOperator: 'GREATER_OR_EQUAL', minDate: '2020/01/01' },
  { field: 'until', title: 'Đến lúc', type: 'datetime', defaultOperator: 'LESS_OR_EQUAL' },
  { field: 'kind', title: 'Loại', type: 'values', option: { valueField: 'id', displayField: 'name', items: [] } },
] as SdTableSearchFilter[];

const search: SdTableOptionSearch = { containFields: ['code', 'customer.name'], equalFields: ['phone'], filters };

const columns = [
  {
    field: 'code',
    title: 'Mã đơn',
    type: 'string',
    filter: { operator: { enable: true, default: 'CONTAIN', list: ['CONTAIN', 'EQUAL', 'BETWEEN', 'NULL'] } },
  },
  { field: 'customer.name', title: { title: 'Khách hàng' }, type: 'string' },
  {
    field: 'total',
    title: 'Tổng tiền',
    type: 'number',
    align: 'right',
    filter: { operator: { enable: true, default: 'EQUAL', list: ['EQUAL', 'GREATER_THAN'] } },
  },
  { field: 'weight', title: 'Cân nặng', type: 'number', filter: { type: 'split-number' } },
  { field: 'active', title: 'Hoạt động', type: 'boolean', option: { displayOnTrue: 'Bật' } },
  {
    field: 'payment',
    title: 'Thanh toán',
    type: 'values',
    option: { valueField: 'id', displayField: 'name', items: [], selection: 'MULTIPLE' },
    filter: { operator: { enable: true, list: ['EQUAL', 'NULL', 'NOT_NULL'] } },
  },
  {
    field: 'shipper',
    title: 'Giao hàng',
    type: 'values',
    option: { valueField: 'id', displayField: 'name', items: [] },
    filter: { operator: { enable: true, default: 'EQUAL', list: ['EQUAL', 'NOT_EQUAL', 'IN'] } },
  },
  { field: 'deliveredOn', title: 'Ngày giao', type: 'date', filter: { type: 'date' } },
  { field: 'updatedAt', title: 'Cập nhật', type: 'datetime' },
  { field: 'createdAt', title: 'Ngày tạo (cột)', type: 'date' },
  {
    field: 'group',
    title: 'Nhóm',
    type: 'children',
    children: [
      {
        field: 'owner',
        title: 'Người phụ trách',
        type: 'lazy-values',
        option: { valueField: 'id', displayField: 'name', items: () => Promise.resolve([]) },
      },
    ],
  },
] as SdTableColumnAnyRow[];

const fieldsOf = (
  overrides: {
    filter?: SdTableOptionFilter;
    columns?: SdTableColumnAnyRow[];
    /** Columns the user switched off. */
    hidden?: string[];
    filterDefs?: string[];
    cacheValues?: Record<string, unknown[]>;
  } = {}
): SdTableQueryContext => {
  const filter: SdTableOptionFilter = { search, ...overrides.filter };
  const shownColumn = (field: string) => !overrides.hidden?.includes(field);
  return sdTableQueryFields({
    filters: tableFilterFields({
      filter,
      columns: overrides.columns ?? columns,
      view: 'query-bar',
      shownColumn,
      filterDefs: new Set(overrides.filterDefs ?? []),
    }),
    search: filter.search,
    queryBar: filter.queryBar,
    shownColumn,
    labels: LABELS,
    cacheValues: overrides.cacheValues,
    defaultColumnOperator: { code: 'CONTAIN', total: 'EQUAL' },
  });
};

/** What the table holds before any edit. */
const defaults = (): TableFilterState => ({
  search: {
    term: '',
    filters: {
      warehouseId: undefined,
      tags: undefined,
      status: undefined,
      createdAt: { from: '2026/10/01', to: '2026/10/31' },
      channel: undefined,
      note: undefined,
      codes: undefined,
      qty: undefined,
      paid: undefined,
      from: undefined,
      until: undefined,
      kind: undefined,
    },
  },
  columnFilter: {},
  columnOperator: { code: 'CONTAIN', total: 'EQUAL' },
});

/** The defaults with some search filters changed. */
const withFilters = (values: Record<string, unknown>, term = ''): TableFilterState => {
  const value = defaults();
  return { ...value, search: { term, filters: { ...value.search.filters, ...values } } };
};

const context = (): SdTableQueryContext => fieldsOf();

const paging = (value: TableFilterState, dateTime?: SdDateTimeService) =>
  SdConvertToPagingReq(
    { search: value.search, columnOperator: value.columnOperator, rawColumnFilter: value.columnFilter, pageNumber: 0, pageSize: 20 },
    { columns: columns as SdTableColumn[], search, dateTime }
  ).filters;

const zoned = (): SdDateTimeService => {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [{ provide: SD_CORE_CONFIGURATION, useValue: { timeZone: 'Asia/Ho_Chi_Minh' } }] });
  return TestBed.inject(SdDateTimeService);
};

const keysOf = (query: SdQuery): string[] => query.filters.map(filter => (filter as { field: string }).field);
const chip = (field: string, operator: Filter['operator'], data?: unknown): Filter => ({ field, operator, data }) as Filter;

describe('table-query-bar.util', () => {
  afterEach(() => TestBed.resetTestingModule());

  describe('sdTableQueryFields', () => {
    it('keys every field by its kind: the search filters as declared, then the leaf columns', () => {
      const keys = fieldsOf().fields.map(field => field.key);
      expect(keys).toEqual([
        ...filters.map(filter => `search:${filter.field}`),
        'column:code',
        'column:customer.name',
        'column:total',
        'column:weight',
        'column:active',
        'column:payment',
        'column:shipper',
        'column:deliveredOn',
        'column:updatedAt',
        'column:createdAt',
        'column:owner',
      ]);
    });

    it('maps every key back to its filter', () => {
      const { sources } = fieldsOf();
      expect(sources.get('search:tags')?.filter).toEqual(jasmine.objectContaining({ kind: 'search', field: 'tags' }));
      expect(sources.get('column:owner')?.filter).toEqual(jasmine.objectContaining({ kind: 'column', field: 'owner' }));
    });

    it('groups search filters under "filters" and columns under "columns"', () => {
      const { fields } = fieldsOf();
      const group = (key: string) => fields.find(field => field.key === key)?.group;
      expect(group('search:note')).toBe('Bộ lọc');
      expect(group('column:code')).toBe('Cột');
    });

    const pinned = (ctx: SdTableQueryContext) => ctx.fields.filter(field => field.pinned).map(field => field.key as string);

    it('keeps a chip ready for required filters only, and for the fields of queryBar.pinned', () => {
      expect(pinned(fieldsOf())).toEqual(['search:warehouseId']);
      expect(pinned(fieldsOf({ filter: { queryBar: { pinned: ['note', 'total'] } } }))).toEqual([
        'search:warehouseId',
        'search:note',
        'column:total',
      ]);
    });

    it('marks required filters required', () => {
      const result = fieldsOf({ filter: { search: { filters: [filters[0], { ...filters[5], required: true }, filters[6]] } } });
      expect(result.fields.filter(field => field.required).map(field => field.key)).toEqual(['search:warehouseId', 'search:note']);
    });

    it('lists every column that can filter, whatever hideInlineFilter says', () => {
      for (const hideInlineFilter of [true, false, 'auto'] as const) {
        expect(fieldsOf({ filter: { hideInlineFilter } }).fields.map(field => field.key)).toContain('column:code');
      }
    });

    it('takes a keyword when the table has a search without hideKeyword', () => {
      expect(fieldsOf().search).toBe(true);
      expect(fieldsOf({ filter: { search: { filters } } }).search).toBe(true);
      expect(fieldsOf({ filter: { search: { ...search, hideKeyword: true } } }).search).toBe(false);
      expect(fieldsOf({ filter: { search: undefined } }).search).toBe(false);
    });

    describe('fields that only show while they filter', () => {
      const shown = (ctx: SdTableQueryContext, value: TableFilterState) => sdTableShownQueryFields(ctx, value).map(field => field.key);

      it('leaves a column covered by a search filter of the same field out of the condition list, and opens that filter', () => {
        const ctx = fieldsOf();
        expect(ctx.columnKeys.get('createdAt')).toBe('search:createdAt');
        expect(ctx.columnKeys.get('code')).toBe('column:code');
        expect(shown(ctx, defaults())).not.toContain('column:createdAt');
        const value = { ...defaults(), columnFilter: { createdAt: { from: '2026/01/01', to: null } } };
        expect(shown(ctx, value)).toContain('column:createdAt');
        expect(keysOf(tableFilterToQuery(value, ctx))).toContain('column:createdAt');
      });

      it('does not cover a column by a filter the bar cannot show', () => {
        const ctx = fieldsOf({ filter: { search: { filters: [{ field: 'code', title: 'Code', type: 'custom' }] } } });
        expect(ctx.columnKeys.get('code')).toBe('column:code');
        expect(shown(ctx, defaults())).toContain('column:code');
      });

      it('keeps a column the user switched off as a chip while it filters, NULL included', () => {
        const ctx = fieldsOf({ hidden: ['code'], filter: { queryBar: { pinned: ['code'] } } });
        expect(pinned(ctx)).not.toContain('column:code');
        expect(shown(ctx, defaults())).not.toContain('column:code');
        expect(shown(ctx, { ...defaults(), columnFilter: { code: 'DH' } })).toContain('column:code');
        expect(shown(ctx, { ...defaults(), columnOperator: { code: 'NULL' } })).toContain('column:code');
      });

      it('shows a disabled filter only with a value, as a chip that cannot be changed', () => {
        const locked = signal(true);
        const option = { search: { filters: [{ ...filters[5], disabled: locked } as SdTableSearchFilter] } };
        expect(shown(fieldsOf({ filter: option }), defaults())).not.toContain('search:note');
        const ctx = fieldsOf({ filter: option });
        expect(shown(ctx, withFilters({ note: 'x' }))).toContain('search:note');
        expect(ctx.fields.find(field => field.key === 'search:note')?.disabled).toBeTrue();
        locked.set(false);
        expect(shown(fieldsOf({ filter: option }), defaults())).toContain('search:note');
      });
    });

    it('excludes what the bar cannot edit, with a reason', () => {
      const result = fieldsOf({
        columns: [
          { field: 'tpl', title: 'Tpl', type: 'string', filter: { filterDef: {} as never } },
          { field: 'at', title: 'At', type: 'time' },
          { field: 'secret', title: 'Secret', type: 'string', hidden: true },
          { field: 'locked', title: 'Locked', type: 'string', filter: { disabled: true } },
          { field: 'def', title: 'Def', type: 'string' },
          { field: 'skip', title: 'Skip', type: 'string' },
        ] as SdTableColumnAnyRow[],
        filter: {
          search: {
            filters: [
              { ...filters[1], hidden: true },
              { field: 'custom', title: 'Custom', type: 'custom' },
              { field: 'day', title: 'Day', type: 'date' },
            ] as SdTableSearchFilter[],
          },
          queryBar: { exclude: ['skip'] },
        },
        filterDefs: ['def'],
      });
      expect(result.fields).toEqual([]);
      expect(result.excluded.map(entry => entry.field)).toEqual([
        'search:tags',
        'search:custom',
        'search:day',
        'column:tpl',
        'column:at',
        'column:secret',
        'column:locked',
        'column:def',
        'column:skip',
      ]);
      expect(result.excluded.every(entry => !!entry.reason)).toBe(true);
    });

    it('maps operators the raw record can express', () => {
      const ops = (key: string) => fieldsOf().fields.find(field => field.key === key)?.operators;
      expect(ops('search:warehouseId')).toEqual(['EQUAL']);
      expect(ops('search:tags')).toEqual(['IN']);
      expect(ops('search:note')).toEqual(['CONTAIN']);
      expect(ops('search:codes')).toEqual(['EQUAL']);
      expect(ops('search:qty')).toEqual(['EQUAL']);
      expect(ops('search:paid')).toEqual(['EQUAL']);
      expect(ops('search:from')).toEqual(['GREATER_OR_EQUAL']);
      expect(ops('search:until')).toEqual(['LESS_OR_EQUAL']);
      expect(ops('search:createdAt')).toEqual(['BETWEEN']);
      expect(ops('search:status')).toEqual(['IN']);
      expect(ops('search:kind')).toEqual(['EQUAL']);
      expect(ops('column:code')).toEqual(['CONTAIN', 'EQUAL', 'NULL']);
      expect(ops('column:customer.name')).toEqual(['CONTAIN']);
      expect(ops('column:total')).toEqual(['EQUAL', 'GREATER_THAN']);
      expect(ops('column:weight')).toEqual(['BETWEEN']);
      expect(ops('column:active')).toEqual(['EQUAL']);
      expect(ops('column:payment')).toEqual(['IN', 'NULL', 'NOT_NULL']);
      expect(ops('column:shipper')).toEqual(['EQUAL', 'NOT_EQUAL']);
      expect(ops('column:deliveredOn')).toEqual(['EQUAL']);
      expect(ops('column:updatedAt')).toEqual(['BETWEEN']);
    });

    it('maps types, labels and options', () => {
      const field = (key: string) => fieldsOf().fields.find(item => item.key === key) as SdQueryField & Record<string, any>;
      expect(field('search:createdAt').type).toBe('date');
      expect(field('column:updatedAt').type).toBe('date');
      expect(field('search:until').type).toBe('datetime');
      expect(field('search:from').min).toBe('2020/01/01');
      expect(field('search:paid').trueLabel).toBe('Rồi');
      expect(field('column:active').trueLabel).toBe('Bật');
      expect(field('column:customer.name').label).toBe('Khách hàng');
      expect(field('search:channel').type).toBe('lazy-values');
      expect(typeof field('search:channel').option.search).toBe('function');
      expect(field('column:owner').option.search).toBe((columns[10] as any).children[0].option.items);
    });

    it('feeds a column values field from the loaded cache when its items are a function', () => {
      const loader = () => Promise.resolve([]);
      const result = fieldsOf({
        filter: { search: undefined },
        columns: [
          { field: 'st', title: 'St', type: 'values', option: { valueField: 'id', displayField: 'name', items: loader } },
        ] as SdTableColumnAnyRow[],
        cacheValues: { st: [{ id: 1, name: 'One' }] },
      });
      expect((result.fields[0] as any).option.items).toEqual([{ id: 1, name: 'One' }]);
    });
  });

  describe('tableFilterToQuery', () => {
    it('shows every pinned field plus the unpinned ones that hold a value', () => {
      const value = defaults();
      value.columnFilter = { total: 5, payment: [] };
      value.columnOperator = { ...value.columnOperator, code: 'NULL' };
      const query = tableFilterToQuery(value, context());
      expect(keysOf(query)).toEqual(['search:warehouseId', 'search:createdAt', 'column:code', 'column:total']);
      expect(query.filters[2]).toEqual(chip('column:code', 'NULL', null));
      expect(query.filters[3]).toEqual(chip('column:total', 'EQUAL', 5));
      expect(query.search).toBe('');
    });

    it('converts raw shapes into chip data', () => {
      const value = withFilters({ warehouseId: 'hn', tags: ['a'] }, 'KH-1');
      value.columnFilter = { active: '0', weight: { from: 0, to: null }, payment: 'p1', updatedAt: { from: null, to: null } };
      const query = tableFilterToQuery(value, context());
      const byKey = new Map(query.filters.map(filter => [(filter as any).field, filter]));
      expect(query.search).toBe('KH-1');
      expect(byKey.get('search:warehouseId')).toEqual(chip('search:warehouseId', 'EQUAL', 'hn'));
      expect(byKey.get('search:tags')).toEqual(chip('search:tags', 'IN', ['a']));
      expect(byKey.has('search:status')).toBe(false);
      expect(byKey.get('search:createdAt')).toEqual(chip('search:createdAt', 'BETWEEN', { from: '2026/10/01', to: '2026/10/31' }));
      expect(byKey.get('column:active')).toEqual(chip('column:active', 'EQUAL', false));
      expect(byKey.get('column:weight')).toEqual(chip('column:weight', 'BETWEEN', { from: 0, to: null }));
      expect(byKey.get('column:payment')).toEqual(chip('column:payment', 'IN', ['p1']));
      expect(byKey.has('column:updatedAt')).toBe(false);
    });

    it('returns the previous object for an unchanged chip', () => {
      const value = defaults();
      value.columnFilter = { total: 5 };
      const first = tableFilterToQuery(value, context());
      const second = tableFilterToQuery({ ...value, columnFilter: { total: 5, code: 'x' } }, context(), first.filters);
      for (const filter of first.filters) expect(second.filters).toContain(filter);
      const code = second.filters.find(filter => (filter as any).field === 'column:code');
      expect(first.filters).not.toContain(code!);
    });

    it('returns the previous object for a one-ended range the popover committed without the other end', () => {
      const value = defaults();
      value.columnFilter = { weight: { from: 3, to: null } };
      // The popover commits only the end that was typed: `{ from: 3 }`.
      const previous = [chip('column:weight', 'BETWEEN', { from: 3 })];
      const query = tableFilterToQuery(value, context(), previous);
      expect(query.filters).toContain(previous[0]);
    });

    it('keeps the order of unpinned chips from the previous list and appends new ones in declaration order', () => {
      const value = defaults();
      value.columnFilter = { total: 5, code: 'x', active: '1' };
      const previous = [chip('column:active', 'EQUAL', true), chip('column:total', 'EQUAL', 5)];
      const query = tableFilterToQuery(value, context(), previous);
      // Pinned first, then the previous order, then new chips (createdAt has a default value) in declaration order.
      expect(keysOf(query).slice(1)).toEqual(['column:active', 'column:total', 'search:createdAt', 'column:code']);
    });
  });

  describe('queryToTableFilter', () => {
    const apply = (chips: Filter[], current = defaults(), term?: string) => {
      const base = tableFilterToQuery(current, context());
      const keys = new Set(chips.map(filter => (filter as any).field));
      return queryToTableFilter(
        {
          ...base,
          search: term ?? base.search,
          filters: [...base.filters.filter(filter => !keys.has((filter as any).field)), ...chips],
        },
        context(),
        current
      );
    };

    it('round-trips the filter values without changes, also for a column a search filter covers', () => {
      const value = withFilters(
        { warehouseId: 'hn', tags: ['a', 'b'], status: ['new'], note: 'abc', paid: false, from: '2026/10/01' },
        'KH'
      );
      value.columnFilter = {
        code: 'x',
        total: 5,
        weight: { from: 1, to: 2 },
        active: '1',
        payment: ['p'],
        deliveredOn: '2026/10/05',
        createdAt: { from: '2026/01/01', to: null },
      };
      value.columnOperator = { code: 'EQUAL', total: 'GREATER_THAN' };
      expect(queryToTableFilter(tableFilterToQuery(value, context()), context(), value)).toEqual(value);
    });

    it('writes columnOperator only for columns with operator.enable', () => {
      const next = apply([chip('column:customer.name', 'CONTAIN', 'An'), chip('column:code', 'EQUAL', 'DH')]);
      expect(next.columnOperator).toEqual({ code: 'EQUAL', total: 'EQUAL' });
      expect(next.columnFilter['customer.name']).toBe('An');
    });

    it('empties fields whose chip is gone and resets their column operator', () => {
      const current = withFilters({ note: 'abc' });
      current.columnFilter = { code: null };
      current.columnOperator = { code: 'NULL', total: 'EQUAL' };
      const base = tableFilterToQuery(current, context());
      const rest = base.filters.filter(filter => !['column:code', 'search:note'].includes((filter as any).field));
      const next = queryToTableFilter({ ...base, filters: rest }, context(), current);
      expect(next.columnOperator['code']).toBe('CONTAIN');
      expect(next.search.filters['note']).toBeNull();
    });

    it('writes a removed range chip as an empty range', () => {
      const current = defaults();
      const base = tableFilterToQuery(current, context());
      const rest = base.filters.filter(filter => (filter as any).field !== 'search:createdAt');
      expect(queryToTableFilter({ ...base, filters: rest }, context(), current).search.filters['createdAt']).toEqual({
        from: null,
        to: null,
      });
    });

    it('leaves alone what the bar does not show, and what the application owns', () => {
      const locked = filters.map(filter => (filter.field === 'qty' ? { ...filter, disabled: true } : filter));
      const ctx = fieldsOf({ filter: { search: { ...search, filters: locked }, queryBar: { exclude: ['note'] } } });
      const current = withFilters({ note: 'kept', qty: 3, channel: 7, undeclared: 'kept' });
      const next = queryToTableFilter({ filters: [], logic: 'AND', search: '' }, ctx, current);
      expect(next.search.filters).toEqual(jasmine.objectContaining({ note: 'kept', qty: 3, channel: null, undeclared: 'kept' }));
    });

    it('keeps the stored representation of an equivalent value', () => {
      const current = withFilters({ tags: null });
      current.columnFilter = { payment: 'p1', active: true };
      const next = apply([], current);
      expect(next.search.filters['tags']).toBeNull();
      expect(next.columnFilter['payment']).toBe('p1');
      expect(next.columnFilter['active']).toBe(true);
    });

    it('does not change the value it was given', () => {
      const current = defaults();
      apply([chip('column:total', 'GREATER_THAN', 7), chip('search:qty', 'EQUAL', 3)], current);
      expect(current).toEqual(defaults());
    });

    it('trims the keyword, and keeps it when the table has none to type', () => {
      expect(apply([], defaults(), '  DH-1  ').search.term).toBe('DH-1');
      const ctx = fieldsOf({ filter: { search: { ...search, hideKeyword: true } } });
      const current = withFilters({}, 'set by the app');
      expect(tableFilterToQuery(current, ctx).search).toBeUndefined();
      expect(queryToTableFilter(tableFilterToQuery(current, ctx), ctx, current).search.term).toBe('set by the app');
    });
  });

  describe('editTableFilterByQuery', () => {
    const chipsOf = (value: TableFilterState): Filter[] => tableFilterToQuery(value, context()).filters;
    const without = (chips: Filter[], field: string): Filter[] => chips.filter(filter => (filter as { field?: string }).field !== field);

    it('writes only the fields whose chip changed', () => {
      const before = withFilters({ note: 'abc', qty: 3 });
      const chips = chipsOf(before);
      // `onChange` của ứng dụng vừa đặt lại `qty`; chip của nó chưa kịp dựng lại.
      const current = withFilters({ note: 'abc', qty: 9 });
      const next = editTableFilterByQuery(
        chips,
        chips.map(filter => ((filter as { field?: string }).field === 'search:note' ? chip('search:note', 'CONTAIN', 'xyz') : filter)),
        context(),
        current
      );
      expect(next.search.filters).toEqual(jasmine.objectContaining({ note: 'xyz', qty: 9 }));
    });

    it('an empty chip that was just added changes nothing', () => {
      const current = withFilters({ qty: 3 });
      current.columnOperator = { code: 'EQUAL', total: 'EQUAL' };
      const chips = chipsOf(current);
      expect(
        editTableFilterByQuery(chips, [...chips, chip('column:code', 'CONTAIN'), chip('search:note', 'CONTAIN', '')], context(), current)
      ).toEqual(current);
    });

    it('a chip that filters without data is written', () => {
      const current = defaults();
      const chips = chipsOf(current);
      const next = editTableFilterByQuery(chips, [...chips, chip('column:code', 'NULL')], context(), current);
      expect(next.columnOperator['code']).toBe('NULL');
    });

    it('a removed chip empties its field; the operator of the column stays for the next value', () => {
      const current = withFilters({ qty: 3 });
      current.columnFilter = { code: 'DH' };
      current.columnOperator = { code: 'EQUAL', total: 'EQUAL' };
      const chips = chipsOf(current);
      const next = editTableFilterByQuery(chips, without(without(chips, 'column:code'), 'search:qty'), context(), current);
      expect(next.search.filters['qty']).toBeNull();
      expect(next.columnFilter['code']).toBeNull();
      expect(next.columnOperator['code']).toBe('EQUAL');
    });

    it('keeps the keyword, which the box applies on its own', () => {
      const current = withFilters({ qty: 3 }, 'DH-1');
      const chips = chipsOf(current);
      expect(editTableFilterByQuery(chips, without(chips, 'search:qty'), context(), current).search.term).toBe('DH-1');
    });
  });

  describe('sdTableActiveQueryKeys', () => {
    it('lists the fields whose applied value filters something, NULL operators included', () => {
      const value = withFilters({ warehouseId: 'hn', tags: [] });
      value.columnFilter = { total: 0, weight: { from: null, to: null }, code: null };
      value.columnOperator = { ...value.columnOperator, code: 'NULL' };
      expect([...sdTableActiveQueryKeys(value, context())]).toEqual([
        'search:warehouseId',
        'search:createdAt',
        'column:code',
        'column:total',
      ]);
    });
  });

  // What the header filter icon opens (its aria-haspopup): the same steps as SdQueryBar.openField / beginBuild.
  describe('sdTableQueryTriggerPopup', () => {
    const field = (patch: Partial<SdQueryField>) => ({ key: 'column:x', label: 'X', type: 'string', ...patch }) as SdQueryField;

    // QB-P-07: the chip popover is a dialog panel now (handoff section 2.3).
    it('is the chip popover dialog with the popover editor', () => {
      expect(sdTableQueryTriggerPopup(field({ operators: ['CONTAIN'] }), 'popover', true)).toBe('dialog');
      expect(sdTableQueryTriggerPopup(field({ operators: ['CONTAIN'] }), 'popover', false)).toBe('dialog');
    });

    it('is nothing with the inline editor when the field has a chip, which only gets focus', () => {
      expect(sdTableQueryTriggerPopup(field({ operators: ['CONTAIN', 'EQUAL'] }), 'inline', true)).toBeNull();
    });

    it('is what building a chip opens with the inline editor', () => {
      expect(sdTableQueryTriggerPopup(field({ operators: ['CONTAIN', 'EQUAL'] }), 'inline', false))
        .withContext('operator menu')
        .toBe('menu');
      expect(sdTableQueryTriggerPopup(field({ operators: ['CONTAIN'] }), 'inline', false))
        .withContext('typed straight into the chip')
        .toBeNull();
      expect(sdTableQueryTriggerPopup(field({ type: 'number', operators: ['EQUAL'] }), 'inline', false)).toBeNull();
      const values = { type: 'values', items: [], valueField: 'id', displayField: 'name' } as Partial<SdQueryField>;
      expect(sdTableQueryTriggerPopup(field({ ...values, operators: ['IN'] }), 'inline', false))
        .withContext('value picker')
        .toBe('listbox');
      expect(sdTableQueryTriggerPopup(field({ type: 'date', operators: ['BETWEEN', 'EQUAL'] }), 'inline', false))
        .withContext('a date skips the operator step')
        .toBe('dialog');
      expect(sdTableQueryTriggerPopup(field({ operators: ['NULL'] }), 'inline', false))
        .withContext('a no-data operator adds the chip at once')
        .toBeNull();
    });
  });

  describe('parity with the search bar and the filter row', () => {
    /** Value the search bar or the filter row would store for the same edit, on top of the defaults. */
    type RawEdit = Partial<Record<'filters' | 'column' | 'operator', Record<string, unknown>>> & { term?: string };

    const byHand = (edit: RawEdit): TableFilterState => {
      const value = withFilters(edit.filters ?? {}, edit.term);
      value.columnFilter = { ...value.columnFilter, ...edit.column };
      value.columnOperator = { ...value.columnOperator, ...(edit.operator as any) };
      return value;
    };

    const viaBar = (chips: Filter[], term = ''): TableFilterState => {
      const current = defaults();
      const base = tableFilterToQuery(current, context());
      const keys = new Set(chips.map(filter => (filter as any).field));
      const query = { ...base, search: term, filters: [...base.filters.filter(filter => !keys.has((filter as any).field)), ...chips] };
      return queryToTableFilter(query, context(), current);
    };

    const cases: { name: string; bar: Filter[]; search?: string; raw: RawEdit }[] = [
      { name: 'nothing edited', bar: [], raw: {} },
      { name: 'keyword', bar: [], search: 'KH-001', raw: { term: 'KH-001' } },
      { name: 'search filter single value', bar: [chip('search:warehouseId', 'EQUAL', 'hn')], raw: { filters: { warehouseId: 'hn' } } },
      { name: 'search filter multiple values', bar: [chip('search:tags', 'IN', ['a', 'b'])], raw: { filters: { tags: ['a', 'b'] } } },
      { name: 'search filter multiple, empty', bar: [chip('search:tags', 'IN', [])], raw: { filters: { tags: [] } } },
      { name: 'search filter string', bar: [chip('search:note', 'CONTAIN', 'abc')], raw: { filters: { note: 'abc' } } },
      {
        name: 'search filter string EQUAL with commas',
        bar: [chip('search:codes', 'EQUAL', 'A1, B2')],
        raw: { filters: { codes: 'A1, B2' } },
      },
      { name: 'search filter number', bar: [chip('search:qty', 'EQUAL', 0)], raw: { filters: { qty: 0 } } },
      { name: 'search filter boolean', bar: [chip('search:paid', 'EQUAL', false)], raw: { filters: { paid: false } } },
      {
        name: 'search filter date >=',
        bar: [chip('search:from', 'GREATER_OR_EQUAL', '2026/10/05')],
        raw: { filters: { from: '2026/10/05' } },
      },
      {
        name: 'search filter datetime <=',
        bar: [chip('search:until', 'LESS_OR_EQUAL', '2026/10/05 08:30:00')],
        raw: { filters: { until: '2026/10/05 08:30:00' } },
      },
      {
        name: 'search filter daterange, full',
        bar: [chip('search:createdAt', 'BETWEEN', { from: '2026/09/01', to: '2026/09/30' })],
        raw: { filters: { createdAt: { from: '2026/09/01', to: '2026/09/30' } } },
      },
      {
        name: 'search filter daterange, from only (popover leaves out `to`)',
        bar: [chip('search:createdAt', 'BETWEEN', { from: '2026/09/01' })],
        raw: { filters: { createdAt: { from: '2026/09/01', to: null } } },
      },
      {
        name: 'search filter daterange, cleared',
        bar: [chip('search:createdAt', 'BETWEEN', { from: null, to: null })],
        raw: { filters: { createdAt: { from: null, to: null } } },
      },
      {
        name: 'search filter values multiple',
        bar: [chip('search:status', 'IN', ['new', 'paid'])],
        raw: { filters: { status: ['new', 'paid'] } },
      },
      { name: 'search filter values single', bar: [chip('search:kind', 'EQUAL', 'retail')], raw: { filters: { kind: 'retail' } } },
      { name: 'search filter lazy single', bar: [chip('search:channel', 'EQUAL', 7)], raw: { filters: { channel: 7 } } },
      { name: 'column string, default operator', bar: [chip('column:code', 'CONTAIN', 'DH')], raw: { column: { code: 'DH' } } },
      {
        name: 'column string, EQUAL',
        bar: [chip('column:code', 'EQUAL', 'DH')],
        raw: { column: { code: 'DH' }, operator: { code: 'EQUAL' } },
      },
      {
        name: 'column string, NULL',
        bar: [chip('column:code', 'NULL', null)],
        raw: { column: { code: null }, operator: { code: 'NULL' } },
      },
      {
        name: 'column string without operator',
        bar: [chip('column:customer.name', 'CONTAIN', 'An')],
        raw: { column: { 'customer.name': 'An' } },
      },
      {
        name: 'column number >',
        bar: [chip('column:total', 'GREATER_THAN', 5000000)],
        raw: { column: { total: 5000000 }, operator: { total: 'GREATER_THAN' } },
      },
      {
        name: 'column split-number, full',
        bar: [chip('column:weight', 'BETWEEN', { from: 10, to: 20 })],
        raw: { column: { weight: { from: 10, to: 20 } } },
      },
      {
        name: 'column split-number, from 0',
        bar: [chip('column:weight', 'BETWEEN', { from: 0, to: null })],
        raw: { column: { weight: { from: 0, to: null } } },
      },
      {
        name: 'column split-number, to only',
        bar: [chip('column:weight', 'BETWEEN', { to: 5 })],
        raw: { column: { weight: { from: null, to: 5 } } },
      },
      { name: 'column boolean true', bar: [chip('column:active', 'EQUAL', true)], raw: { column: { active: '1' } } },
      { name: 'column boolean false', bar: [chip('column:active', 'EQUAL', false)], raw: { column: { active: '0' } } },
      { name: 'column values multiple', bar: [chip('column:payment', 'IN', ['p1', 'p2'])], raw: { column: { payment: ['p1', 'p2'] } } },
      {
        name: 'column values NOT_NULL',
        bar: [chip('column:payment', 'NOT_NULL', null)],
        raw: { column: { payment: null }, operator: { payment: 'NOT_NULL' } },
      },
      {
        name: 'column values single NOT_EQUAL',
        bar: [chip('column:shipper', 'NOT_EQUAL', 's1')],
        raw: { column: { shipper: 's1' }, operator: { shipper: 'NOT_EQUAL' } },
      },
      {
        name: 'column date, whole day',
        bar: [chip('column:deliveredOn', 'EQUAL', '2026/10/05')],
        raw: { column: { deliveredOn: '2026/10/05' } },
      },
      {
        name: 'column date range, full',
        bar: [chip('column:updatedAt', 'BETWEEN', { from: '2026/10/01', to: '2026/10/31' })],
        raw: { column: { updatedAt: { from: '2026/10/01', to: '2026/10/31' } } },
      },
      {
        name: 'column date range, to only',
        bar: [chip('column:updatedAt', 'BETWEEN', { from: null, to: '2026/10/31' })],
        raw: { column: { updatedAt: { from: null, to: '2026/10/31' } } },
      },
      { name: 'column lazy-values (children)', bar: [chip('column:owner', 'EQUAL', 'u1')], raw: { column: { owner: 'u1' } } },
    ];

    for (const zone of ['machine', 'Asia/Ho_Chi_Minh'] as const) {
      describe(`in the ${zone} zone`, () => {
        for (const item of cases) {
          it(item.name, () => {
            const dateTime = zone === 'machine' ? undefined : zoned();
            const expected = paging(byHand(item.raw), dateTime);
            expect(paging(viaBar(item.bar, item.search), dateTime)).toEqual(expected);
          });
        }
      });
    }

    it('removing every chip gives the same request as clearing every control', () => {
      const current = withFilters({ warehouseId: 'hn', tags: ['a'], status: ['new'], note: 'abc' }, 'x');
      current.columnFilter = { code: 'DH', weight: { from: 1, to: 2 } };
      const next = queryToTableFilter({ filters: [], logic: 'AND', search: '' }, context(), current);
      expect(paging(next)).toEqual(paging(byHand({ filters: { createdAt: { from: null, to: null } } })));
    });
  });
});
