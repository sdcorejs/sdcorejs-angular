import { signal, type TemplateRef } from '@angular/core';
import type { SdTableColumnAnyRow } from '../../models/table-column.model';
import {
  copyTableFilterField,
  isTableFilterFieldActive,
  sameTableFilterField,
  tableFilterFields,
  tableFilterState,
  type TableFilterView,
} from './table-filter-place.util';
import type { SdTableOptionFilter, SdTableSearchFilter } from './table-filter.model';

const TEMPLATE = {} as TemplateRef<unknown>;
const VIEWS: TableFilterView[] = ['search-bar', 'query-bar', 'mobile'];

const column = (field: string, extra: Record<string, unknown> = {}) =>
  ({ field, title: field, type: 'string', ...extra }) as unknown as SdTableColumnAnyRow;
const item = (field: string, extra: Record<string, unknown> = {}) =>
  ({ field, title: field, type: 'string', ...extra }) as unknown as SdTableSearchFilter;

describe('table-filter-place.util', () => {
  const fields = (
    args: {
      filter?: SdTableOptionFilter;
      filters?: SdTableSearchFilter[];
      columns?: SdTableColumnAnyRow[];
      hidden?: string[];
      filterDefs?: string[];
    },
    view: TableFilterView = 'search-bar'
  ) =>
    tableFilterFields({
      filter: { ...args.filter, ...(args.filters ? { search: { filters: args.filters } } : {}) },
      columns: args.columns,
      view,
      shownColumn: field => !args.hidden?.includes(field),
      filterDefs: new Set(args.filterDefs ?? []),
    });

  /** Field có chỗ hiện ở từng giao diện: `[search-bar, query-bar, mobile]`. */
  const places = (args: Parameters<typeof fields>[0]) => VIEWS.map(view => fields(args, view)[0].placed);

  describe('place of a search filter', () => {
    const option = { items: [], valueField: 'id', displayField: 'name' };
    const cases: [string, SdTableSearchFilter, boolean[]][] = [
      ['string', item('a'), [true, true, true]],
      ['number', item('a', { type: 'number' }), [true, true, true]],
      ['boolean', item('a', { type: 'boolean' }), [true, true, true]],
      ['date without a bound operator', item('a', { type: 'date' }), [true, false, true]],
      ['date >=', item('a', { type: 'date', defaultOperator: 'GREATER_OR_EQUAL' }), [true, true, true]],
      ['datetime without a bound operator', item('a', { type: 'datetime' }), [true, false, true]],
      ['datetime <=', item('a', { type: 'datetime', defaultOperator: 'LESS_OR_EQUAL' }), [true, true, true]],
      ['daterange', item('a', { type: 'daterange' }), [true, true, true]],
      ['values', item('a', { type: 'values', option }), [true, true, true]],
      ['lazy-values', item('a', { type: 'lazy-values', option }), [true, true, true]],
      ['custom', item('a', { type: 'custom', filterDef: TEMPLATE }), [true, false, true]],
      ['invisible', item('a', { invisible: true }), [true, true, true]],
    ];
    for (const [name, filter, expected] of cases) {
      it(`${name}: ${expected.join(' / ')} on the search bar, the query bar and the phone`, () => {
        expect(places({ filters: [filter] })).toEqual(expected);
      });
    }

    it('is off the query bar when listed in queryBar.exclude or drawn by sdTableFilterDef', () => {
      expect(places({ filters: [item('a')], filter: { queryBar: { exclude: ['a'] } } })).toEqual([true, false, true]);
      expect(places({ filters: [item('a')], filterDefs: ['a'] })).toEqual([true, false, true]);
    });
  });

  describe('place of a column', () => {
    const cases: [string, SdTableColumnAnyRow, boolean[]][] = [
      ['string', column('a'), [true, true, true]],
      ['number', column('a', { type: 'number' }), [true, true, true]],
      ['boolean', column('a', { type: 'boolean' }), [true, true, true]],
      ['date', column('a', { type: 'date' }), [true, true, true]],
      ['datetime', column('a', { type: 'datetime' }), [true, true, true]],
      ['time', column('a', { type: 'time' }), [true, false, true]],
      ['values', column('a', { type: 'values', option: { items: [] } }), [true, true, true]],
      ['lazy-values', column('a', { type: 'lazy-values', option: {} }), [true, true, true]],
      ['template', column('a', { filter: { filterDef: TEMPLATE } }), [true, false, true]],
    ];
    for (const [name, candidate, expected] of cases) {
      it(`${name}: ${expected.join(' / ')} on the search bar, the query bar and the phone`, () => {
        expect(places({ columns: [candidate] })).toEqual(expected);
      });
    }

    it('needs the filter row on the search bar only: hideInlineFilter true removes it, "auto" does not', () => {
      expect(places({ columns: [column('a')], filter: { hideInlineFilter: true } })).toEqual([false, true, true]);
      expect(places({ columns: [column('a')], filter: { hideInlineFilter: 'auto' } })).toEqual([true, true, true]);
    });

    it('has no place on the search bar once the user hides it; the other two keep a chip or a row while it filters', () => {
      expect(places({ columns: [column('a')], hidden: ['a'] })).toEqual([false, true, true]);
    });

    it('is off the query bar when listed in queryBar.exclude or drawn by sdTableFilterDef', () => {
      expect(places({ columns: [column('a')], filter: { queryBar: { exclude: ['a'] } } })).toEqual([true, false, true]);
      expect(places({ columns: [column('a')], filterDefs: ['a'] })).toEqual([true, false, true]);
    });
  });

  it('marks what the application owns: hidden or disabled filters, hidden columns and filter.disabled', () => {
    const owned = fields({
      filters: [item('a'), item('b', { hidden: true }), item('c', { disabled: true }), item('d', { invisible: true })],
      columns: [column('e'), column('f', { hidden: true }), column('g', { filter: { disabled: true } }), column('h', { invisible: true })],
    });
    expect(owned.filter(field => field.appOwned).map(field => field.key)).toEqual(['search:b', 'search:c', 'column:f', 'column:g']);
  });

  it('says why the query bar leaves a filter out, whichever view is on', () => {
    for (const view of VIEWS) {
      const off = fields(
        { filters: [item('a'), item('b', { hidden: true })], columns: [column('c'), column('d', { type: 'time' })] },
        view
      );
      expect(off.map(field => !!field.offBar))
        .withContext(view)
        .toEqual([false, true, false, true]);
    }
  });

  it('follows hidden and disabled given as signals', () => {
    const hidden = signal(false);
    const filters = [item('a', { hidden })];
    expect(fields({ filters })[0].appOwned).toBeFalse();
    hidden.set(true);
    expect(fields({ filters })[0].appOwned).toBeTrue();
  });

  it('lists the children of a grouped header; a hidden header owns all of them', () => {
    const group = (hidden: boolean) => ({ field: 'g', title: 'G', type: 'children', hidden, children: [column('a'), column('b')] });
    expect(fields({ columns: [group(false) as unknown as SdTableColumnAnyRow] }).map(field => [field.key, field.appOwned])).toEqual([
      ['column:a', false],
      ['column:b', false],
    ]);
    expect(fields({ columns: [group(true) as unknown as SdTableColumnAnyRow] }).every(field => field.appOwned)).toBeTrue();
  });

  it('has no filters at all with filter.disabled', () => {
    expect(fields({ filter: { disabled: true }, filters: [item('a')], columns: [column('a')] })).toEqual([]);
  });

  it('names a field by its title, the text of a title template, or its field', () => {
    const titles = fields({
      filters: [item('a', { title: 'Trạng thái' })],
      columns: [column('b', { title: { title: 'Ngày tạo' } }), column('c', { title: {} })],
    }).map(field => field.title);
    expect(titles).toEqual(['Trạng thái', 'Ngày tạo', 'c']);
  });

  describe('values of a field', () => {
    const [search, name, created] = fields({
      filters: [item('day', { type: 'daterange' })],
      columns: [column('name'), column('created', { type: 'datetime' })],
    });
    const state = (value: Parameters<typeof tableFilterState>[0]) => tableFilterState(value);

    it('compares dates by day, for search filters and for date columns of any type', () => {
      const day = new Date(2026, 0, 2, 9);
      const left = state({
        search: { term: '', filters: { day: { from: day, to: null } } },
        columnFilter: { created: { from: day, to: day } },
      });
      const right = state({
        search: { term: '', filters: { day: { from: '2026/01/02', to: null } } },
        columnFilter: { created: { from: '2026/01/02', to: '2026-01-02' } },
      });
      expect(sameTableFilterField(search, left, right)).toBeTrue();
      expect(sameTableFilterField(created, left, right)).toBeTrue();
    });

    it('counts the operator of a column only while it filters', () => {
      const empty = (operator: 'CONTAIN' | 'EQUAL' | 'NULL') => state({ columnOperator: { name: operator } });
      const filled = (operator: 'CONTAIN' | 'EQUAL') => state({ columnFilter: { name: 'a' }, columnOperator: { name: operator } });
      expect(sameTableFilterField(name, empty('CONTAIN'), empty('EQUAL'))).toBeTrue();
      expect(sameTableFilterField(name, empty('CONTAIN'), empty('NULL'))).toBeFalse();
      expect(sameTableFilterField(name, filled('CONTAIN'), filled('EQUAL'))).toBeFalse();
      expect(isTableFilterFieldActive(name, empty('EQUAL'))).toBeFalse();
      expect(isTableFilterFieldActive(name, empty('NULL'))).toBeTrue();
      expect(isTableFilterFieldActive(name, filled('EQUAL'))).toBeTrue();
    });

    it('copies the value and the operator, and removes an operator the source does not have', () => {
      const target = state({ columnFilter: { name: 'a' }, columnOperator: { name: 'EQUAL' } });
      copyTableFilterField(name, target, state({ columnFilter: { name: 'b' } }));
      copyTableFilterField(search, target, state({ search: { term: 'x', filters: { day: 1 } } }));
      expect(target).toEqual({ search: { term: '', filters: { day: 1 } }, columnFilter: { name: 'b' }, columnOperator: {} });
    });
  });
});
