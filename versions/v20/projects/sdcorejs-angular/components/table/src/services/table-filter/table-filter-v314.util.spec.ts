import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SD_CORE_CONFIGURATION } from '@sdcorejs/angular/configurations';
import { SdStorageService } from '@sdcorejs/angular/services';
import { SdDateTimeService } from '@sdcorejs/angular/services/date-time';
import { parseTableQueryState, sdTableQueryParams, serializeTableQueryState } from '../table-query-params/table-query-params.util';
import { tableFilterFields, tableFilterState, type TableFilterState } from './table-filter-place.util';
import {
  fromV314Table,
  fromV314Value,
  sortedConditions,
  V314_SAVED_KEY,
  V314_SAVED_RESULTS,
  V314_STORAGE_CASES,
  V314_STORAGE_RESULTS,
  V314_URL_RESULTS,
  V314_URL_VALUES,
  type V314StorageCase,
} from './table-filter-v314.testing';
import { readV314SavedFilters, v314SavedFiltersStorageKey } from './table-filter-v314.util';
import { SdConvertToPagingReq, TableFilterValue } from './table-filter.model';
import { SdTableFilterService } from './table-filter.service';
import { sdTableQueryFields } from './table-query-bar.util';
import { SdTableSearchFilter } from './table-search.model';

// What a user had in the browser when the application moved from 3.14: filter values, filter settings, links and saved
// filters. The fixture holds what the released 3.14 wrote and what it read back.

const ORDERS = fromV314Table(V314_STORAGE_CASES[0].table);

describe('sd-table data of 3.14', () => {
  const setUp = () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [SdTableFilterService, { provide: SD_CORE_CONFIGURATION, useValue: { timeZone: 'Asia/Ho_Chi_Minh' } }],
    });
  };
  const clearStorage = () => {
    localStorage.clear();
    sessionStorage.clear();
  };

  beforeEach(() => {
    clearStorage();
    setUp();
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    clearStorage();
  });

  const paging = (value: TableFilterState, table: ReturnType<typeof fromV314Table>) =>
    sortedConditions(
      SdConvertToPagingReq(
        { search: value.search, columnOperator: value.columnOperator, rawColumnFilter: value.columnFilter, pageNumber: 0, pageSize: 20 },
        { ...table, dateTime: TestBed.inject(SdDateTimeService) }
      ).filters
    );

  /** Opens the table as a page load does. `change` edits the option of the new version. */
  const open = (item: V314StorageCase, change: (filters: SdTableSearchFilter[]) => SdTableSearchFilter[] = filters => filters) => {
    const table = fromV314Table(item.table);
    const filters = (table.search.filters ?? []).map(filter =>
      item.signalDefaults?.includes(filter.field)
        ? ({ ...filter, default: signal(filter.default) } as unknown as SdTableSearchFilter)
        : filter
    );
    table.search.filters = change(filters);
    setUp();
    const register = TestBed.inject(SdTableFilterService).register(
      { key: item.filterKey, cacheable: item.cacheable, search: table.search },
      { id: 'table', columns: table.columns }
    );
    return { table, register, conditions: () => paging(tableFilterState(register.value.get()), table) };
  };

  const caseOf = (name: string): V314StorageCase => V314_STORAGE_CASES.find(item => item.name === name)!;
  const restore = (name: string) => {
    for (const [key, value] of Object.entries(V314_STORAGE_RESULTS[name].local)) localStorage.setItem(key, value);
  };

  /** `visible` as the settings of 3.14 showed it: its dropdowns were always on. */
  const visibleOf = (item: V314StorageCase): Record<string, boolean> => ({
    ...Object.fromEntries((item.table.quickSearch?.filters ?? []).map(filter => [filter['field'], true])),
    ...V314_STORAGE_RESULTS[item.name].configuration.inlineExternal,
  });

  describe('filters and settings kept by filter.key', () => {
    for (const item of V314_STORAGE_CASES.filter(({ name }) => name !== 'six values filters in both lists')) {
      it(`${item.name}: sends the same conditions and shows the same filters`, () => {
        restore(item.name);
        const { register, conditions } = open(item);
        const expected = V314_STORAGE_RESULTS[item.name];
        expect(conditions()).toEqual(sortedConditions(expected.filters));
        expect(register.configuration.get().visible).toEqual(visibleOf(item));
        const { mode } = expected.configuration;
        expect(register.configuration.get().mode).toBe((mode === 'default' ? 'search-bar' : mode) as never);
      });
    }

    it('gives up on more than four values filters split over both lists, and starts from the defaults', () => {
      restore('six values filters in both lists');
      const { conditions } = open(caseOf('six values filters in both lists'));
      expect(conditions()).toEqual(sortedConditions([{ field: 'total', operator: 'EQUAL', data: 10 }]));
    });

    it('keeps the records of two tenants apart', () => {
      restore('tenant hn');
      restore('tenant hcm');
      expect(open(caseOf('tenant hn')).register.value.get().search!.filters).toEqual({ note: 'from hn', tenant: 'hn' });
      expect(open(caseOf('tenant hcm')).register.value.get().search!.filters).toEqual({ note: 'from hcm', tenant: 'hcm' });
    });

    it('reads 3.14 once: what the user changes afterwards survives a reload', () => {
      const item = caseOf('quick search and external filters');
      restore(item.name);
      const first = open(item).register;
      first.value.set({ search: { term: '', filters: { ...first.value.get().search!.filters, note: 'changed' } } });
      first.configuration.set({ visible: { status: true, note: false, createdAt: true, warehouse: true } });
      const second = open(item).register;
      expect(second.value.get().search).toEqual({
        term: '',
        filters: jasmine.objectContaining({ note: 'changed', warehouse: 'new' }) as never,
      });
      expect(second.configuration.get()).toEqual({
        visible: { status: true, note: false, createdAt: true, warehouse: true },
        mode: 'query-bar',
      });
    });

    it('writes its own record on the first visit: 3.14 is not looked up again, and the settings outlive a change of the option', () => {
      const item = caseOf('quick search and external filters');
      restore(item.name);
      open(item);
      const peek = spyOn(SdStorageService.prototype, 'ɵpeek').and.callThrough();
      open(item);
      expect(peek).not.toHaveBeenCalled();
      const added = { field: 'area', title: 'area', type: 'string' } as SdTableSearchFilter;
      const { register } = open(item, filters => [...filters.filter(filter => filter.field !== 'note'), added]);
      expect(register.configuration.get()).toEqual({
        visible: { status: false, createdAt: true, warehouse: true, area: true },
        mode: 'query-bar',
      });
    });

    it('leaves the records of 3.14 as they are, for an application that goes back', () => {
      const item = caseOf('quick search and external filters');
      restore(item.name);
      open(item).register.configuration.remove();
      for (const [key, value] of Object.entries(V314_STORAGE_RESULTS[item.name].local)) expect(localStorage.getItem(key)).toBe(value);
    });

    it('tries every way the values filters may have been split, at most sixteen plus one for a table without a keyword', () => {
      const item = caseOf('four values filters in both lists');
      const peek = spyOn(SdStorageService.prototype, 'ɵpeek').and.callThrough();
      open(item);
      const lookups = (prefix: string) => peek.calls.allArgs().filter(([key]) => (key as { prefix: string }).prefix === prefix).length;
      expect(lookups('GRID-FILTER-VALUE')).toBe(17);
      expect(lookups('GRID-FILTER-CONFIGURATION')).toBe(16);
    });

    it('does not look for old records without filter.key, nor for values without cacheable', () => {
      const peek = spyOn(SdStorageService.prototype, 'ɵpeek').and.callThrough();
      const item = caseOf('quick search and external filters');
      open({ ...item, filterKey: undefined });
      expect(peek).not.toHaveBeenCalled();
      open({ ...item, cacheable: false });
      expect(peek.calls.allArgs().every(([key]) => (key as { prefix: string }).prefix === 'GRID-FILTER-CONFIGURATION')).toBeTrue();
    });
  });

  describe('links', () => {
    const defaults = { columnFilter: { total: 10 }, columnOperator: { code: 'CONTAIN' as const }, pageSize: 50 };
    const context = {
      defaults: { ...defaults, search: { term: '', filters: { createdAt: { from: undefined, to: undefined } } } },
      fields: {
        search: new Set((ORDERS.search.filters ?? []).map(filter => filter.field)),
        column: new Set(['code', 'total', 'city', 'phone']),
        operator: new Map([['code', new Set(['CONTAIN', 'EQUAL', 'NULL'])]]),
        sort: new Set(['code', 'total']),
      },
      pageSizes: [50, 100],
      pageIndex: true,
    };

    for (const { name, value, sort, size } of V314_URL_VALUES) {
      it(`${name}: reads the link of 3.14, then writes one that reads the same`, () => {
        const expected = V314_URL_RESULTS[name];
        for (const link of [expected.param, expected.link].filter(text => text !== undefined)) {
          const parsed = parseTableQueryState(link, context)!;
          const rewritten = serializeTableQueryState(parsed, context)!;
          expect(JSON.parse(rewritten).e).toBeUndefined();
          expect(parseTableQueryState(rewritten, context)).toEqual(parsed);
        }
        const parsed = parseTableQueryState(expected.param, context)!;
        expect(paging(tableFilterState(parsed as TableFilterValue), ORDERS)).toEqual(sortedConditions(expected.filters));
        expect([parsed.sort, parsed.pageIndex, parsed.pageSize] as unknown[]).toEqual([
          expected.sort,
          expected.pageIndex,
          expected.pageSize,
        ]);

        const current = fromV314Value(value);
        const built = sdTableQueryParams('orders', {
          search: current.search,
          columnFilter: current.columnFilter,
          columnOperator: current.columnOperator,
          sort: sort && { field: sort[0], direction: sort[1] },
          pageSize: size,
        })['table-orders'];
        expect(built === undefined).toBe(expected.link === undefined);
      });
    }
  });

  describe('filters saved from the query bar', () => {
    const context = (search = ORDERS.search) =>
      sdTableQueryFields({
        filters: tableFilterFields({
          filter: { search },
          columns: ORDERS.columns,
          view: 'search-bar',
          shownColumn: () => true,
          filterDefs: new Set(),
        }),
        search,
        shownColumn: () => true,
        labels: { filters: 'Filters', columns: 'Columns' },
      });

    it('finds the list under the key 3.14 used', () => {
      expect(v314SavedFiltersStorageKey(V314_SAVED_KEY)).toBe(V314_SAVED_RESULTS.key);
    });

    it('turns every saved filter into values that send the same conditions', () => {
      const list = readV314SavedFilters(V314_SAVED_RESULTS.raw, context());
      expect(list.map(({ id, name }) => [id, name])).toEqual([
        ['saved-1', 'Everything'],
        ['saved-2', 'No code'],
      ]);
      for (const { id, state } of list) {
        expect(paging(state, ORDERS)).withContext(id).toEqual(sortedConditions(V314_SAVED_RESULTS.applied[id].filters));
      }
    });

    it('drops the conditions of filters the table no longer has', () => {
      const search = { ...ORDERS.search, filters: ORDERS.search.filters!.filter(filter => filter.field !== 'status') };
      const [first] = readV314SavedFilters(V314_SAVED_RESULTS.raw, context(search));
      expect('status' in first.state.search.filters).toBeFalse();
      expect(first.state.search.filters['note']).toBe('urgent');
    });

    it('reads nothing from a missing or broken list', () => {
      for (const raw of [null, '', '{', '{}', '[1]']) {
        expect(readV314SavedFilters(raw, context())).withContext(String(raw)).toEqual([]);
      }
    });
  });
});
