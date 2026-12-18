import type { SdTableOption } from '../../models/table-option.model';
import type { ISdTableConfiguration } from '../../configurations/table.configuration';
import type { SdTableLayout } from '../../configurations/table-layout';
import {
  SdConvertToPagingReq,
  type SdTableFilterRequest,
  type SdTableOptionFilter,
  type SdTableOptionFilterQueryBar,
  type TableFilterConfiguration,
  type TableFilterValue,
} from './table-filter.model';
import type { SdTableSearchFilter } from './table-search.model';

// Options and fields of 3.14 without an alias: an application that still uses one gets a compile error on that line.
// A name that comes back makes its `@ts-expect-error` unused, which breaks the compilation of this file.

describe('filter names removed after 3.14', () => {
  it('filter options', () => {
    const removed: SdTableOptionFilter[] = [
      // @ts-expect-error use search.filters, with hideKeyword when the table has no keyword
      { externalFilters: [] },
      // @ts-expect-error use search
      { quickSearch: {} },
      // @ts-expect-error use applyOn: 'search'
      { manualFilter: true },
      // @ts-expect-error the row has no toolbar
      { hideExternalFilterToolbar: true },
      // @ts-expect-error every field is 220px wide
      { externalFilterPerRow: 3 },
      // @ts-expect-error the row does not collapse
      { collapsible: true },
      // @ts-expect-error the row does not collapse
      { externalFilterCollapsed: true },
      // @ts-expect-error use mode: 'search-bar', the default
      { mode: 'default' },
    ];
    // @ts-expect-error use filter.savedFilters, one list for both modes
    const queryBar: SdTableOptionFilterQueryBar = { savedFilters: { key: 'orders' } };
    expect(removed.length + Object.keys(queryBar).length).toBe(9);
  });

  it('SD_TABLE_CONFIGURATION.filter and SdTableLayout', () => {
    const removed: ISdTableConfiguration[] = [
      // @ts-expect-error use applyOn: 'search'
      { filter: { manualFilter: true } },
      // @ts-expect-error the row has no toolbar
      { filter: { hideExternalFilterToolbar: true } },
      // @ts-expect-error every field is 220px wide
      { filter: { externalFilterPerRow: 3 } },
      // @ts-expect-error the row does not collapse
      { filter: { collapsible: true } },
      // @ts-expect-error the row does not collapse
      { filter: { externalFilterCollapsed: true } },
    ];
    // @ts-expect-error the row does not collapse
    const layout: Partial<SdTableLayout> = { externalFilterCollapsed: undefined };
    expect(removed.length + Object.keys(layout).length).toBe(6);
  });

  it('a filter of search.filters', () => {
    // @ts-expect-error a filter shows unless it has invisible: true
    const filter: SdTableSearchFilter = { field: 'note', title: 'Note', type: 'string', defaultShowing: true };
    expect(filter.field).toBe('note');
  });

  it('values, requests and SdConvertToPagingReq', () => {
    const values: TableFilterValue[] = [
      // @ts-expect-error use search.filters
      { externalFilter: {} },
      // @ts-expect-error use search
      { quickSearch: { term: '', filters: {} } },
    ];
    // @ts-expect-error use visible
    const configuration: TableFilterConfiguration = { visible: {}, inlineExternal: {} };
    const request: SdTableFilterRequest = { columnOperator: {}, rawColumnFilter: {}, pageNumber: 0, pageSize: 10 };
    // @ts-expect-error use search?.filters
    const external: unknown = request.rawExternalFilter;
    // @ts-expect-error use search
    const quick: unknown = request.quickSearch;
    // @ts-expect-error use search
    const byExternal = SdConvertToPagingReq(request, { externalFilters: [] });
    // @ts-expect-error use search
    const byQuick = SdConvertToPagingReq(request, { quickSearch: {} });
    expect(values.length).toBe(2);
    expect(configuration.visible).toEqual({});
    expect([external, quick]).toEqual([undefined, undefined]);
    expect([byExternal.filters, byQuick.filters]).toEqual([[], []]);
  });

  it('the second argument of onFilter', () => {
    const option: Pick<Extract<SdTableOption, { type: 'server' }>, 'onFilter'> = {
      onFilter: (_, args) => {
        // @ts-expect-error use searchValid
        const external: unknown = args.externalFilterValid;
        // @ts-expect-error use searchValid
        const quick: unknown = args.quickSearchValid;
        seen.push(args.searchValid, external, quick);
      },
    };
    const seen: unknown[] = [];
    option.onFilter!({ columnOperator: {}, rawColumnFilter: {}, pageNumber: 0, pageSize: 10 }, { searchValid: true });
    expect(seen).toEqual([true, undefined, undefined]);
  });
});
