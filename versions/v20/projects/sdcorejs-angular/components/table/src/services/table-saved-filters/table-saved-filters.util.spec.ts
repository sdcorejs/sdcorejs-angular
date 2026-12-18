import { SdTableColumn } from '../../models/table-column.model';
import { tableFilterFields, tableFilterState, type TableFilterState } from '../table-filter/table-filter-place.util';
import { SdTableOptionFilter, SdTableSearchFilter, TableFilterValue } from '../table-filter/table-filter.model';
import {
  isTableSavedFilter,
  readTableSavedFilter,
  serializeTableSavedFilter,
  TableSavedFilterScope,
  tableSavedFiltersStorageKey,
} from './table-saved-filters.util';

describe('table-saved-filters.util', () => {
  const column = (value: Record<string, unknown>): SdTableColumn => ({ type: 'string', title: value['field'], ...value }) as never;
  const COLUMNS: SdTableColumn[] = [
    column({ field: 'name', filter: { operator: { enable: true, list: ['CONTAIN', 'NOT_CONTAIN', 'NULL'] } } }),
    column({ field: 'qty', type: 'number' }),
    column({ field: 'day', type: 'datetime' }),
  ];
  const option = { valueField: 'id', displayField: 'name', items: [] };
  const FILTERS: SdTableSearchFilter[] = [
    { type: 'values', field: 'kind', title: 'Kind', option },
    { type: 'string', field: 'code', title: 'Code' },
    { type: 'daterange', field: 'created', title: 'Created' },
    { type: 'values', field: 'status', title: 'Status', option },
    { type: 'datetime', field: 'at', title: 'At' },
    { type: 'custom', field: 'extra', title: 'Extra' },
  ];
  const scope = (filter: SdTableOptionFilter = { search: { filters: FILTERS } }, columns = COLUMNS): TableSavedFilterScope => ({
    fields: tableFilterFields({ filter, columns, view: 'search-bar', shownColumn: () => true, filterDefs: new Set() }),
    term: !!filter.search && !filter.search.hideKeyword,
  });
  const state = (value: TableFilterValue = {}): TableFilterState => tableFilterState(value);
  const filters = (values: Record<string, unknown>, term = ''): TableFilterState => state({ search: { term, filters: values } });
  const read = (
    raw: string,
    values: Partial<Parameters<typeof readTableSavedFilter>[2]> = {},
    on: TableSavedFilterScope = scope()
  ): TableFilterState => {
    const result = readTableSavedFilter(raw, on, { defaults: state(), current: state(), ...values });
    expect(result).toBeDefined();
    return result!;
  };

  it('keeps its own localStorage key, apart from the query bar', () => {
    expect(tableSavedFiltersStorageKey('orders')).toBe('sd-table:savedFilters:orders');
  });

  it('accepts records with a text value only', () => {
    expect(isTableSavedFilter({ value: '{}' })).toBeTrue();
    for (const value of [undefined, null, 1, {}]) expect(isTableSavedFilter({ value })).toBeFalse();
  });

  describe('serializeTableSavedFilter', () => {
    it('writes every filter the user can change, the empty ones as null, and nothing else', () => {
      const raw = serializeTableSavedFilter(
        state({
          search: {
            term: ' abc ',
            filters: {
              kind: ['x'],
              code: 'A',
              created: { from: new Date('2026-01-02T03:00:00.000Z'), to: undefined },
              status: [],
              other: 'x',
            },
          },
          columnFilter: { name: 'n', qty: 0, other: 1 },
          columnOperator: { name: 'NOT_CONTAIN', other: 'EQUAL' },
        }),
        scope()
      );
      expect(JSON.parse(raw)).toEqual({
        q: {
          t: 'abc',
          f: { kind: ['x'], code: 'A', created: { from: '2026-01-02T03:00:00.000Z', to: null }, status: null, at: null, extra: null },
        },
        c: { name: 'n', qty: 0, day: null },
        o: { name: 'NOT_CONTAIN' },
      });
    });

    it('leaves out what the application owns', () => {
      const raw = serializeTableSavedFilter(
        state({
          search: { term: '', filters: { tenant: 'a', locked: 'b', open: 'c' } },
          columnFilter: { name: 'n', secret: 's', fixed: 'f' },
        }),
        scope(
          {
            search: {
              filters: [
                { type: 'string', field: 'tenant', title: 'Tenant', hidden: true },
                { type: 'string', field: 'locked', title: 'Locked', disabled: true },
                { type: 'string', field: 'open', title: 'Open', invisible: true },
              ],
            },
          },
          [COLUMNS[0], column({ field: 'secret', hidden: true }), column({ field: 'fixed', filter: { disabled: true } })]
        )
      );
      expect(JSON.parse(raw)).toEqual({ q: { t: '', f: { open: 'c' } }, c: { name: 'n' }, o: { name: null } });
    });

    it('has no keyword for a table that hides it, and no search part for a table without one', () => {
      const value = filters({ code: 'A' }, 'set by the app');
      expect(JSON.parse(serializeTableSavedFilter(value, scope({ search: { hideKeyword: true, filters: [FILTERS[1]] } }))).q).toEqual({
        f: { code: 'A' },
      });
      expect('q' in JSON.parse(serializeTableSavedFilter(value, scope({})))).toBeFalse();
    });

    it('leaves out a value that points back to itself and still writes the others', () => {
      const node: Record<string, unknown> = { id: 'leaf' };
      node['parent'] = { id: 'root', children: [node] };
      const raw = serializeTableSavedFilter(filters({ extra: node, code: 'An' }), scope());
      const saved = JSON.parse(raw).q.f;
      expect('extra' in saved).toBeFalse();
      expect(saved.code).toBe('An');
    });

    it('drops values of a shape it cannot read back', () => {
      const saved = (extra: unknown) => JSON.parse(serializeTableSavedFilter(filters({ extra }), scope())).q.f;
      for (const extra of [{ foo: 1 }, [{ id: 1 }], new Blob(['x']), { from: { deep: 1 } }]) expect('extra' in saved(extra)).toBeFalse();
      expect(saved({ from: 1, to: 2 }).extra).toEqual({ from: 1, to: 2 });
    });
  });

  describe('readTableSavedFilter', () => {
    const saved = state({
      search: {
        term: 'abc',
        filters: { kind: 'x', code: 'A', created: { from: new Date('2026-01-02T03:00:00.000Z'), to: '2026/01/05' }, status: ['a', 'b'] },
      },
      columnFilter: { name: 'n', qty: 3 },
      columnOperator: { name: 'NOT_CONTAIN' },
    });

    it('gives back what was saved, dates as they were', () => {
      const result = read(serializeTableSavedFilter(saved, scope()));
      expect(result.search).toEqual({
        term: 'abc',
        filters: {
          kind: 'x',
          code: 'A',
          created: { from: new Date('2026-01-02T03:00:00.000Z'), to: '2026/01/05' },
          status: ['a', 'b'],
          at: null,
          extra: null,
        },
      });
      expect(result.columnFilter).toEqual({ name: 'n', qty: 3, day: null });
      expect(result.columnOperator).toEqual({ name: 'NOT_CONTAIN' });
    });

    it('means the same after the application changed its defaults', () => {
      const raw = serializeTableSavedFilter(filters({ code: 'A' }), scope());
      const defaults = state({
        search: {
          term: '',
          filters: { kind: 'new-default', code: 'Z', status: ['new-default'], created: { from: '2030/01/01', to: undefined } },
        },
        columnFilter: { qty: 9 },
      });
      const result = read(raw, { defaults });
      expect(result.search.filters['code']).toBe('A');
      expect(result.search.filters['status']).toBeNull();
      expect(result.search.filters['kind']).toBeNull();
      expect(result.columnFilter['qty']).toBeNull();
      // why: ứng dụng đọc thẳng `filterReq.search.filters.created.from` — khoảng trống vẫn là object như mặc định của bảng.
      expect(result.search.filters['created']).toEqual({ from: null, to: null });
    });

    it('falls back to the default for a field the record does not know', () => {
      const raw = serializeTableSavedFilter(saved, scope({ search: { filters: [FILTERS[1]] } }, []));
      const defaults = state({ search: { term: '', filters: { status: ['new'], kind: 'k' } }, columnFilter: { qty: 1 } });
      const result = read(raw, { defaults, current: saved });
      expect(result.search.term).toBe('abc');
      expect(result.search.filters).toEqual(jasmine.objectContaining({ code: 'A', status: ['new'], kind: 'k' }));
      expect(result.columnFilter['qty']).toBe(1);
    });

    it('drops fields the table no longer has and leaves what the application owns alone', () => {
      const raw = JSON.stringify({ q: { t: '', f: { gone: 'x', code: 'A', tenant: 'stolen' } }, c: { gone: 'x' } });
      const current = state({ search: { term: 'old', filters: { tenant: 'mine' } }, columnFilter: { appOnly: 1 } });
      const on = scope({ search: { filters: [...FILTERS, { type: 'string', field: 'tenant', title: 'Tenant', disabled: true }] } });
      const result = read(raw, { current }, on);
      expect('gone' in result.search.filters).toBeFalse();
      expect('gone' in result.columnFilter).toBeFalse();
      expect(result.columnFilter['appOnly']).toBe(1);
      expect(result.search.filters['tenant']).toBe('mine');
      expect(result.search.term).toBe('');
    });

    it('keeps the current value of a required filter the record has no value for, even over a default', () => {
      const on = scope({ search: { filters: FILTERS.map(item => ({ ...item, required: true }) as SdTableSearchFilter) } });
      const current = filters({ kind: 'now', code: 'now', status: ['now'] });
      const defaults = filters({ kind: 'd', code: 'd', status: ['d'] });
      const missing = read(JSON.stringify({ q: { f: { code: null } } }), { defaults, current }, on);
      expect(missing.search.filters).toEqual(jasmine.objectContaining({ kind: 'now', code: 'now', status: ['now'] }));
      const present = read(JSON.stringify({ q: { f: { code: 'A', kind: 'x' } } }), { defaults, current }, on);
      expect(present.search.filters).toEqual(jasmine.objectContaining({ kind: 'x', code: 'A', status: ['now'] }));
    });

    it('drops the value of a column that no longer takes the saved operator', () => {
      const raw = JSON.stringify({ c: { name: 'n', qty: 3 }, o: { name: 'START_WITH', qty: 'GREATER_THAN' } });
      const defaults = state({ columnOperator: { name: 'CONTAIN' } });
      const result = read(raw, { defaults, current: state({ columnFilter: { name: 'typed', qty: 1 } }) });
      expect(result.columnFilter['name']).toBeUndefined();
      expect(result.columnOperator['name']).toBe('CONTAIN');
      expect(result.columnFilter['qty']).toBeUndefined();
    });

    it('keeps the keyword the application set on a table that hides it', () => {
      const on = scope({ search: { hideKeyword: true, filters: FILTERS } });
      const result = read(JSON.stringify({ q: { t: 'abc', f: { code: 'A' } } }), { current: filters({}, 'set by the app') }, on);
      expect(result.search.term).toBe('set by the app');
      expect(result.search.filters['code']).toBe('A');
    });

    it('does not change the values it was given', () => {
      const current = filters({ code: 'now' });
      read(serializeTableSavedFilter(saved, scope()), { current });
      expect(current).toEqual(filters({ code: 'now' }));
    });

    it('gives nothing for text that is not a saved filter', () => {
      for (const raw of ['', '{', '[]', '1', 'null']) {
        expect(readTableSavedFilter(raw, scope(), { defaults: state(), current: state() }))
          .withContext(raw)
          .toBeUndefined();
      }
    });
  });
});
