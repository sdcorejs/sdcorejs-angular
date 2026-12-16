import { signal } from '@angular/core';
import { Operator } from '@sdcorejs/utils/models';

import { SdTableColumn } from '../../models/table-column.model';
import { SdTableOptionFilter } from '../table-filter/table-filter.model';
import {
  isTableFilterRowChanged,
  isTableFilterRowFilled,
  isTableSavedFilter,
  readTableSavedFilter,
  serializeTableSavedFilter,
  tableFilterRowFields,
  TableFilterRowState,
  tableSavedFiltersStorageKey,
  withUnchangedFrom,
} from './table-saved-filters.util';

describe('table-saved-filters.util', () => {
  const column = (value: Partial<SdTableColumn> & { field: string }): SdTableColumn =>
    ({ type: 'string', title: value.field, ...value }) as SdTableColumn;
  const COLUMNS: SdTableColumn[] = [
    column({ field: 'name', filter: { operator: { enable: true, list: ['CONTAIN', 'NOT_CONTAIN', 'NULL'] } } } as never),
    column({ field: 'qty', type: 'number' } as never),
    column({ field: 'day', type: 'datetime' } as never),
  ];
  const FILTER: SdTableOptionFilter = {
    quickSearch: {
      containFields: ['name'],
      filters: [{ type: 'values', field: 'kind', title: 'Kind', option: { valueField: 'id', displayField: 'name', items: [] } }],
    },
    externalFilters: [
      { type: 'string', field: 'code', title: 'Code' },
      { type: 'daterange', field: 'created', title: 'Created' },
      { type: 'values', field: 'status', title: 'Status', option: { valueField: 'id', displayField: 'name', items: [] } },
      { type: 'datetime', field: 'at', title: 'At' },
      { type: 'custom', field: 'extra', title: 'Extra' },
    ],
  };
  const fields = (filter: SdTableOptionFilter = FILTER, columns = COLUMNS) => tableFilterRowFields({ filter, columns });
  const state = (value: Partial<TableFilterRowState> = {}): TableFilterRowState => ({
    quickSearch: { term: '', filters: {} },
    columnFilter: {},
    columnOperator: {},
    externalFilter: {},
    ...value,
  });
  const read = (raw: string, over: Partial<Parameters<typeof readTableSavedFilter>[1]> = {}): TableFilterRowState => {
    const result = readTableSavedFilter(raw, { fields: fields(), defaults: state(), current: state(), ...over });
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

  describe('tableFilterRowFields', () => {
    it('takes every filter the user can change on the desktop table', () => {
      const row = fields();
      expect([...row.external.keys()]).toEqual(['code', 'created', 'status', 'at', 'extra']);
      expect([...row.columns.keys()]).toEqual(['name', 'qty', 'day']);
      expect([...row.quick.keys()]).toEqual(['kind']);
      expect(row.term).toBeTrue();
    });

    it('leaves out locked quick filters, hidden or filterless columns, and all columns without a filter row', () => {
      const locked = signal(true);
      const quick = FILTER.quickSearch!.filters![0];
      const filter: SdTableOptionFilter = {
        quickSearch: {
          filters: [
            { ...quick, field: 'tenant', disabled: locked },
            { ...quick, field: 'secret', hidden: true },
            { ...quick, field: 'open' },
          ],
        },
      };
      const columns = [
        column({ field: 'a' }),
        column({ field: 'b', hidden: true }),
        column({ field: 'c', filter: { disabled: true } } as never),
        { type: 'children', title: 'Group', field: 'group', children: [column({ field: 'child' })] } as never,
      ];
      const row = tableFilterRowFields({ filter, columns });
      expect([...row.quick.keys()]).toEqual(['open']);
      expect([...row.columns.keys()]).toEqual(['a', 'child']);
      expect([...tableFilterRowFields({ filter: { ...filter, hideInlineFilter: true }, columns }).columns.keys()]).toEqual([]);
      expect([...tableFilterRowFields({ filter: { ...filter, hideInlineFilter: 'auto' }, columns }).columns.keys()]).toEqual([
        'a',
        'child',
      ]);
      locked.set(false);
      expect([...tableFilterRowFields({ filter, columns }).quick.keys()]).toEqual(['tenant', 'open']);
    });

    it('has no keyword and no columns for a table with external filters only', () => {
      const row = tableFilterRowFields({ filter: { externalFilters: FILTER.externalFilters }, columns: [] });
      expect(row.term).toBeFalse();
      expect(row.columns.size).toBe(0);
    });
  });

  describe('isTableFilterRowChanged / isTableFilterRowFilled', () => {
    const day = new Date(2026, 0, 2, 15);
    const defaults = state({
      externalFilter: { created: { from: day, to: undefined }, status: ['new'] },
      columnFilter: { day: { from: day, to: day } },
      columnOperator: { name: 'CONTAIN' },
    });

    it('is not changed by how a control writes the default back', () => {
      const same = state({
        quickSearch: { term: '  ', filters: { kind: null } },
        externalFilter: { created: { from: '2026/01/02', to: null }, status: ['new'], code: '' },
        columnFilter: { day: { from: '2026/01/02', to: '2026/01/02' }, name: null },
        columnOperator: { name: 'CONTAIN' },
      });
      expect(isTableFilterRowChanged(same, defaults, fields())).toBeFalse();
      expect(isTableFilterRowFilled(same, fields())).toBeTrue();
    });

    it('sees each of the four parts', () => {
      const changes: [string, TableFilterRowState][] = [
        ['external', { ...defaults, externalFilter: { ...defaults.externalFilter, code: 'A1' } }],
        ['external cleared', { ...defaults, externalFilter: { ...defaults.externalFilter, status: null } }],
        ['keyword', { ...defaults, quickSearch: { term: 'abc', filters: {} } }],
        ['quick filter', { ...defaults, quickSearch: { term: '', filters: { kind: 'x' } } }],
        ['column', { ...defaults, columnFilter: { ...defaults.columnFilter, qty: 0 } }],
        ['operator without a value', { ...defaults, columnOperator: { name: 'NULL' } }],
      ];
      for (const [name, value] of changes) {
        expect(isTableFilterRowChanged(value, defaults, fields()))
          .withContext(name)
          .toBeTrue();
      }
    });

    it('ignores the operator of an empty column, and fields the user cannot change', () => {
      const value = state({ columnOperator: { name: 'NOT_CONTAIN' }, externalFilter: { gone: 'x' }, columnFilter: { gone: 'x' } });
      const none = state({ columnOperator: { name: 'CONTAIN' } });
      expect(isTableFilterRowChanged(value, none, fields())).toBeFalse();
      expect(isTableFilterRowFilled(value, fields())).toBeFalse();
      const typed = { ...value, columnFilter: { name: 'x' } };
      expect(isTableFilterRowChanged(typed, { ...none, columnFilter: { name: 'x' } }, fields())).toBeTrue();
      expect(isTableFilterRowFilled({ ...none, columnOperator: { name: 'NULL' } }, fields())).toBeTrue();
    });
  });

  describe('serializeTableSavedFilter', () => {
    it('writes every field of the row, the empty ones as null, and nothing else', () => {
      const raw = serializeTableSavedFilter(
        state({
          quickSearch: { term: ' abc ', filters: { kind: ['x'], tenant: 't' } },
          externalFilter: { code: 'A', created: { from: new Date('2026-01-02T03:00:00.000Z'), to: undefined }, status: [], other: 'x' },
          columnFilter: { name: 'n', qty: 0, other: 1 },
          columnOperator: { name: 'NOT_CONTAIN', other: 'EQUAL' },
        }),
        fields()
      );
      expect(JSON.parse(raw)).toEqual({
        q: { t: 'abc', f: { kind: ['x'] } },
        c: { name: 'n', qty: 0, day: null },
        o: { name: 'NOT_CONTAIN' },
        e: { code: 'A', created: { from: '2026-01-02T03:00:00.000Z', to: null }, status: null, at: null, extra: null },
      });
    });

    it('leaves out a value that points back to itself and still writes the others', () => {
      const node: Record<string, unknown> = { id: 'leaf' };
      node['parent'] = { id: 'root', children: [node] };
      const fields = tableFilterRowFields({
        filter: {
          externalFilters: [
            { field: 'node', title: 'Node', type: 'custom' },
            { field: 'note', title: 'Note', type: 'string' },
          ],
        },
      });
      const state = { columnFilter: {}, columnOperator: {}, externalFilter: { node, note: 'An' } };
      expect(JSON.parse(serializeTableSavedFilter(state, fields)).e).toEqual({ note: 'An' });
    });

    it('drops values of a shape it cannot read back', () => {
      for (const extra of [{ foo: 1 }, [{ id: 1 }], new Blob(['x']), { from: { deep: 1 } }]) {
        const { e } = JSON.parse(serializeTableSavedFilter(state({ externalFilter: { extra } }), fields()));
        expect('extra' in e).toBeFalse();
      }
      const { e } = JSON.parse(serializeTableSavedFilter(state({ externalFilter: { extra: { from: 1, to: 2 } } }), fields()));
      expect(e.extra).toEqual({ from: 1, to: 2 });
    });
  });

  describe('readTableSavedFilter', () => {
    const saved = state({
      quickSearch: { term: 'abc', filters: { kind: 'x' } },
      externalFilter: { code: 'A', created: { from: new Date('2026-01-02T03:00:00.000Z'), to: '2026/01/05' }, status: ['a', 'b'] },
      columnFilter: { name: 'n', qty: 3 },
      columnOperator: { name: 'NOT_CONTAIN' },
    });

    it('gives back what was saved, dates as they were', () => {
      const result = read(serializeTableSavedFilter(saved, fields()));
      expect(result.quickSearch).toEqual({ term: 'abc', filters: { kind: 'x' } });
      expect(result.externalFilter['code']).toBe('A');
      expect(result.externalFilter['created']).toEqual({ from: new Date('2026-01-02T03:00:00.000Z'), to: '2026/01/05' });
      expect(result.externalFilter['status']).toEqual(['a', 'b']);
      expect(result.columnFilter).toEqual({ name: 'n', qty: 3, day: null });
      expect(result.columnOperator).toEqual({ name: 'NOT_CONTAIN' });
    });

    it('means the same after the application changed its defaults', () => {
      const raw = serializeTableSavedFilter(state({ externalFilter: { code: 'A' } }), fields());
      const defaults = state({
        quickSearch: { term: '', filters: { kind: 'new-default' } },
        externalFilter: { code: 'Z', status: ['new-default'], created: { from: '2030/01/01', to: undefined } },
        columnFilter: { qty: 9 },
      });
      const result = read(raw, { defaults });
      expect(result.externalFilter['code']).toBe('A');
      expect(result.externalFilter['status']).toBeNull();
      expect(result.columnFilter['qty']).toBeNull();
      expect(result.quickSearch!.filters['kind']).toBeNull();
      // why: ứng dụng đọc thẳng `rawExternalFilter.created.from` — khoảng trống vẫn là object như mặc định của bảng.
      expect(result.externalFilter['created']).toEqual({ from: null, to: null });
    });

    it('falls back to the default for a field the record does not know', () => {
      const raw = serializeTableSavedFilter(saved, fields({ externalFilters: [FILTER.externalFilters![0]] }, []));
      const defaults = state({
        externalFilter: { status: ['new'] },
        columnFilter: { qty: 1 },
        quickSearch: { term: '', filters: { kind: 'k' } },
      });
      const result = read(raw, { defaults, current: saved });
      expect(result.externalFilter['code']).toBe('A');
      expect(result.externalFilter['status']).toEqual(['new']);
      expect(result.columnFilter['qty']).toBe(1);
      expect(result.quickSearch).toEqual({ term: '', filters: { kind: 'k' } });
    });

    it('drops fields the table no longer has and leaves the ones outside the row alone', () => {
      const raw = JSON.stringify({ e: { gone: 'x', code: 'A' }, c: { gone: 'x' }, q: { t: '', f: { tenant: 'stolen' } } });
      const current = state({ quickSearch: { term: 'old', filters: { tenant: 'mine' } }, columnFilter: { appOnly: 1 } });
      const result = read(raw, { current });
      expect('gone' in result.externalFilter).toBeFalse();
      expect('gone' in result.columnFilter).toBeFalse();
      expect(result.columnFilter['appOnly']).toBe(1);
      expect(result.quickSearch!.filters['tenant']).toBe('mine');
      expect(result.quickSearch!.term).toBe('');
    });

    it('keeps the current value of a required filter the record has no value for, even over a default', () => {
      const required: SdTableOptionFilter = {
        quickSearch: { filters: [{ ...FILTER.quickSearch!.filters![0], required: true }] },
        externalFilters: FILTER.externalFilters!.map(item => ({ ...item, required: true })),
      };
      const row = fields(required);
      const current = state({ quickSearch: { term: '', filters: { kind: 'now' } }, externalFilter: { code: 'now', status: ['now'] } });
      const defaults = state({ quickSearch: { term: '', filters: { kind: 'd' } }, externalFilter: { code: 'd', status: ['d'] } });
      const missing = read(JSON.stringify({ e: { code: null }, q: {} }), { fields: row, defaults, current });
      expect(missing.externalFilter['code']).toBe('now');
      expect(missing.externalFilter['status']).toEqual(['now']);
      expect(missing.quickSearch!.filters['kind']).toBe('now');
      const present = read(JSON.stringify({ e: { code: 'A' }, q: { f: { kind: 'x' } } }), { fields: row, defaults, current });
      expect(present.externalFilter['code']).toBe('A');
      expect(present.quickSearch!.filters['kind']).toBe('x');
    });

    it('drops the value of a column that no longer takes the saved operator', () => {
      const raw = JSON.stringify({ c: { name: 'n', qty: 3 }, o: { name: 'START_WITH', qty: 'GREATER_THAN' } });
      const defaults = state({ columnOperator: { name: 'CONTAIN' } });
      const result = read(raw, { defaults, current: state({ columnFilter: { name: 'typed', qty: 1 } }) });
      expect(result.columnFilter['name']).toBeUndefined();
      expect(result.columnOperator['name']).toBe('CONTAIN');
      expect(result.columnFilter['qty']).toBeUndefined();
    });

    it('gives nothing for text that is not a saved filter', () => {
      for (const raw of ['', '{', '[]', '1', 'null']) {
        expect(readTableSavedFilter(raw, { fields: fields(), defaults: state(), current: state() }))
          .withContext(raw)
          .toBeUndefined();
      }
    });

    it('has no quick search for a table without one', () => {
      const raw = serializeTableSavedFilter(saved, fields());
      const result = read(raw, {
        fields: fields({ externalFilters: FILTER.externalFilters }),
        defaults: state({ quickSearch: undefined }),
        current: state({ quickSearch: undefined }),
      });
      expect(result.quickSearch).toBeUndefined();
    });
  });

  it('withUnchangedFrom takes the new form of values that mean the same, so only real changes are reported', () => {
    const previous = state({
      externalFilter: { code: undefined, created: { from: '2026/01/02', to: undefined }, status: ['a'] },
      columnFilter: { name: undefined },
      columnOperator: { name: 'CONTAIN' as Operator },
      quickSearch: { term: '', filters: { kind: undefined } },
    });
    const next = state({
      externalFilter: { code: null, created: { from: new Date(2026, 0, 2, 8), to: null }, status: ['b'] },
      columnFilter: { name: null },
      columnOperator: { name: 'NOT_CONTAIN' as Operator },
      quickSearch: { term: '', filters: { kind: null } },
    });
    const aligned = withUnchangedFrom(previous, next, fields());
    expect(aligned.externalFilter['code']).toBeNull();
    expect(aligned.externalFilter['created']).toBe(next.externalFilter['created']);
    expect(aligned.externalFilter['status']).toEqual(['a']);
    expect(aligned.columnFilter['name']).toBeNull();
    expect(aligned.columnOperator['name']).toBe('CONTAIN');
    expect(aligned.quickSearch!.filters['kind']).toBeNull();
    expect(previous.externalFilter['code']).toBeUndefined();
  });
});
