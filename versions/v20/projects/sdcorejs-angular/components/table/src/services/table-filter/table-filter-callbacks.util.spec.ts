import type { SdTableColumn, SdTableColumnAnyRow } from '../../models/table-column.model';
import { runTableFilterCallbacks } from './table-filter-callbacks.util';
import { tableFilterFields, tableFilterState } from './table-filter-place.util';
import { cloneTableFilterValue } from './table-filter-value.util';
import type { SdTableSearchFilter, TableFilterValue } from './table-filter.model';

describe('runTableFilterCallbacks', () => {
  const item = (field: string, onChange: (value: any) => void, type: 'string' | 'date' | 'daterange' | 'custom' = 'string') =>
    ({ field, title: field, type, onChange }) as SdTableSearchFilter;

  const run = (args: {
    filters?: SdTableSearchFilter[];
    columns?: SdTableColumnAnyRow[];
    previous: TableFilterValue;
    next: TableFilterValue;
    operatorChange?: jasmine.Spy;
  }) =>
    runTableFilterCallbacks({
      fields: tableFilterFields({
        filter: { search: { filters: args.filters } },
        columns: args.columns,
        view: 'search-bar',
        shownColumn: () => true,
        filterDefs: new Set(),
      }),
      previous: tableFilterState(args.previous),
      next: tableFilterState(args.next),
      operatorChange: args.operatorChange,
    });

  const search = (filters: Record<string, unknown>): TableFilterValue => ({ search: { term: '', filters } });

  it('calls onChange of every search filter whose value changed, with the new value', () => {
    const project = jasmine.createSpy('project');
    const status = jasmine.createSpy('status');
    run({
      filters: [item('project', project), item('status', status)],
      previous: search({ project: 'P1', status: 'A' }),
      next: search({ project: 'P2', status: 'A' }),
    });
    expect(project).toHaveBeenCalledOnceWith('P2');
    expect(status).not.toHaveBeenCalled();
  });

  it('treats a value written in another form as unchanged (a Date and the day a date control writes)', () => {
    const onChange = jasmine.createSpy('onChange');
    const previous = search({ createdDate: new Date(2026, 10, 16) });
    run({ filters: [item('createdDate', onChange, 'date')], previous, next: cloneTableFilterValue(previous) });
    run({ filters: [item('createdDate', onChange, 'date')], previous, next: search({ createdDate: '2026/11/16' }) });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('fires when a default value is cleared or a date range end changes', () => {
    const cleared = jasmine.createSpy('cleared');
    const range = jasmine.createSpy('range');
    run({
      filters: [item('status', cleared), item('period', range, 'daterange')],
      previous: search({ status: 'A', period: { from: new Date(2026, 0, 1), to: null } }),
      next: search({ status: null, period: { from: new Date(2026, 0, 1), to: new Date(2026, 0, 31) } }),
    });
    expect(cleared).toHaveBeenCalledOnceWith(null);
    expect(range).toHaveBeenCalledTimes(1);
  });

  it('decides which callbacks run before the first one, so a value a callback writes is not reported', () => {
    const next = search({ city: 'dn', ward: 'w1' });
    const ward = jasmine.createSpy('ward');
    const city = jasmine.createSpy('city').and.callFake(() => (next.search!.filters['ward'] = null));
    const fields = tableFilterFields({
      filter: { search: { filters: [item('city', city), item('ward', ward)] } },
      columns: [],
      view: 'search-bar',
      shownColumn: () => true,
      filterDefs: new Set(),
    });
    runTableFilterCallbacks({
      fields,
      previous: tableFilterState(search({ city: 'hn', ward: 'w1' })),
      next: { search: next.search!, columnFilter: {}, columnOperator: {} },
    });
    expect(city).toHaveBeenCalledOnceWith('dn');
    expect(ward).not.toHaveBeenCalled();
  });

  it('skips custom filters (their template owns the events)', () => {
    const onChange = jasmine.createSpy('onChange');
    run({ filters: [item('code', onChange, 'custom')], previous: search({ code: 'a' }), next: search({ code: 'b' }) });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('calls operatorChange for a column whose operator changed', () => {
    const operatorChange = jasmine.createSpy('operatorChange');
    const name = { field: 'name', title: 'Name', type: 'string' } as SdTableColumn;
    const age = { field: 'age', title: 'Age', type: 'number' } as SdTableColumn;
    run({
      columns: [name, age],
      previous: { columnOperator: { name: 'CONTAIN', age: 'EQUAL' } },
      next: { columnOperator: { name: 'EQUAL', age: 'EQUAL' } },
      operatorChange,
    });
    expect(operatorChange).toHaveBeenCalledOnceWith(name, 'EQUAL');
  });

  it('calls filter.onChange of a changed column with the live column filter, children of a grouped header included', () => {
    const onChange = jasmine.createSpy('onChange');
    const name = { field: 'name', title: 'Name', type: 'string', filter: { onChange } } as SdTableColumn;
    const next = { columnFilter: { name: 'b' } };
    run({ columns: [{ field: 'group', title: 'Group', type: 'children', children: [name] } as SdTableColumn], previous: {}, next });
    expect(onChange).toHaveBeenCalledOnceWith('b', name, next.columnFilter);
    expect(onChange.calls.mostRecent().args[2]).toBe(next.columnFilter);
  });

  it('keeps calling the next callbacks when one throws', () => {
    const second = jasmine.createSpy('second');
    const consoleError = spyOn(console, 'error');
    const broken = () => {
      throw new Error('boom');
    };
    run({ filters: [item('a', broken), item('b', second)], previous: search({ a: 1, b: 1 }), next: search({ a: 2, b: 2 }) });
    expect(second).toHaveBeenCalledOnceWith(2);
    expect(consoleError).toHaveBeenCalled();
  });
});
