import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SD_CORE_CONFIGURATION } from '@sdcorejs/angular/configurations';
import { SdDateTimeService } from '@sdcorejs/angular/services/date-time';
import { Filter, PagingReq } from '@sdcorejs/utils/models';
import { SdConvertToPagingReq, SdTableSearchFilter, SdTableFilterRequest } from './table-filter.model';
import { SdTableColumn } from '../../models/table-column.model';
import { fromV314Table, fromV314Value, sortedConditions, V314_PAGING_CASES, V314_PAGING_RESULTS } from './table-filter-v314.testing';
import { SdTableOptionSearch } from './table-search.model';
import { initialSearchValue, isSearchValueComplete } from './table-search.util';

// ─────────────────────────────────────────────────────────────────────────────
// Unit tests for the pure mapper SdConvertToPagingReq(filterRequest, args) -> PagingReq.
// Covers: search filter + column branches per field type, fieldMapping, orders, and the
// empty-value skip. Date branches assert operator + field + that `data` is the
// expected shape (ISO string / { from, to }) without pinning the exact timestamp,
// since DateUtilities.begin/end resolve to local-midnight → UTC (timezone-dependent).
// ─────────────────────────────────────────────────────────────────────────────

/** Build a filter request with sensible empty defaults. */
function makeReq(partial: Partial<SdTableFilterRequest> = {}): SdTableFilterRequest {
  return {
    columnOperator: {} as any,
    rawColumnFilter: {} as any,
    search: { term: '', filters: {} },
    pageNumber: 0,
    pageSize: 20,
    ...partial,
  } as SdTableFilterRequest;
}

/** Pull the first filter for `field` out of the result (filters are flat single-level). */
function byField(req: PagingReq, field: string): any[] {
  return (req.filters || []).filter((f: any) => f.field === field);
}

describe('table-filter.model › SdConvertToPagingReq', () => {
  it('passes paging through and yields no filters when nothing is set', () => {
    const req = SdConvertToPagingReq(makeReq({ pageNumber: 2, pageSize: 50 }), {});
    expect(req.pageNumber).toBe(2);
    expect(req.pageSize).toBe(50);
    expect(req.filters).toEqual([]);
    expect(req.orders).toEqual([]);
  });

  it('forwards supplied orders and appends orderBy/orderDirection', () => {
    const req = SdConvertToPagingReq(makeReq({ orderBy: 'name', orderDirection: 'ASC' as any }), {
      orders: [{ field: 'createdAt', direction: 'DESC' } as any],
    });
    expect(req.orders).toEqual([
      { field: 'createdAt', direction: 'DESC' },
      { field: 'name', direction: 'ASC' },
    ] as any);
  });

  it('does NOT append an order when only orderBy or only direction is present', () => {
    const a = SdConvertToPagingReq(makeReq({ orderBy: 'name' }), {});
    const b = SdConvertToPagingReq(makeReq({ orderDirection: 'ASC' as any }), {});
    expect(a.orders).toEqual([]);
    expect(b.orders).toEqual([]);
  });

  describe('search filters', () => {
    const ext = (f: Partial<SdTableSearchFilter>): SdTableSearchFilter => ({ title: '', ...(f as any) });

    it('string → CONTAIN by default, defaultOperator overrides', () => {
      const r1 = SdConvertToPagingReq(makeReq({ search: { term: '', filters: { name: 'abc' } } }), {
        search: { filters: [ext({ field: 'name', type: 'string' })] },
      });
      expect(byField(r1, 'name')[0]).toEqual({ field: 'name', operator: 'CONTAIN', data: 'abc' });

      const r2 = SdConvertToPagingReq(makeReq({ search: { term: '', filters: { code: 'X1' } } }), {
        search: { filters: [ext({ field: 'code', type: 'string', defaultOperator: 'EQUAL' })] },
      });
      expect(byField(r2, 'code')[0]).toEqual({ field: 'code', operator: 'EQUAL', data: 'X1' });
    });

    it('string EQUAL with comma-separated value → IN list, matching the table component mapper', () => {
      const req = SdConvertToPagingReq(makeReq({ search: { term: '', filters: { code: 'A, B,C' } } }), {
        search: { filters: [ext({ field: 'code', type: 'string', defaultOperator: 'EQUAL' })] },
      });

      expect(byField(req, 'code')[0]).toEqual({ field: 'code', operator: 'IN', data: ['A', 'B', 'C'] });
    });

    it('boolean → EQUAL with a real boolean (coerces 1 / "true" / "1")', () => {
      for (const v of [true, 1, 'true', '1']) {
        const r = SdConvertToPagingReq(makeReq({ search: { term: '', filters: { active: v } } }), {
          search: { filters: [ext({ field: 'active', type: 'boolean' })] },
        });
        expect(byField(r, 'active')[0]).toEqual({ field: 'active', operator: 'EQUAL', data: true });
      }
      const rf = SdConvertToPagingReq(makeReq({ search: { term: '', filters: { active: 'false' } } }), {
        search: { filters: [ext({ field: 'active', type: 'boolean' })] },
      });
      expect(byField(rf, 'active')[0].data).toBe(false);
    });

    it('date range { from, to } → GREATER_OR_EQUAL + LESS_THAN, ISO data', () => {
      const r = SdConvertToPagingReq(makeReq({ search: { term: '', filters: { createdAt: { from: '2025-01-01', to: '2025-01-31' } } } }), {
        search: { filters: [ext({ field: 'createdAt', type: 'date' })] },
      });
      const fs = byField(r, 'createdAt');
      expect(fs.map(f => f.operator).sort()).toEqual(['GREATER_OR_EQUAL', 'LESS_THAN']);
      fs.forEach(f => expect(typeof f.data).toBe('string'));
    });

    it('daterange → GREATER_OR_EQUAL + LESS_THAN, ISO data', () => {
      const req = SdConvertToPagingReq(makeReq({ search: { term: '', filters: { period: { from: '2025-01-01', to: '2025-01-31' } } } }), {
        search: { filters: [ext({ field: 'period', type: 'daterange' })] },
      });

      const filters = byField(req, 'period');
      expect(filters.map(f => f.operator).sort()).toEqual(['GREATER_OR_EQUAL', 'LESS_THAN']);
      filters.forEach(f => expect(typeof f.data).toBe('string'));
    });

    it('single date honours defaultOperator GREATER_OR_EQUAL / LESS_OR_EQUAL', () => {
      const ge = SdConvertToPagingReq(makeReq({ search: { term: '', filters: { d: '2025-06-15' } } }), {
        search: { filters: [ext({ field: 'd', type: 'date', defaultOperator: 'GREATER_OR_EQUAL' })] },
      });
      expect(byField(ge, 'd')[0].operator).toBe('GREATER_OR_EQUAL');

      const le = SdConvertToPagingReq(makeReq({ search: { term: '', filters: { d: '2025-06-15' } } }), {
        search: { filters: [ext({ field: 'd', type: 'date', defaultOperator: 'LESS_OR_EQUAL' })] },
      });
      // LESS_OR_EQUAL is emitted as LESS_THAN of (date + 1 day)
      expect(byField(le, 'd')[0].operator).toBe('LESS_THAN');
    });

    it('single datetime honours GREATER_OR_EQUAL / LESS_OR_EQUAL without day-boundary conversion', () => {
      const value = '2025-06-15T08:30:00.000Z';
      const ge = SdConvertToPagingReq(makeReq({ search: { term: '', filters: { at: value } } }), {
        search: { filters: [ext({ field: 'at', type: 'datetime', defaultOperator: 'GREATER_OR_EQUAL' })] },
      });
      const le = SdConvertToPagingReq(makeReq({ search: { term: '', filters: { at: value } } }), {
        search: { filters: [ext({ field: 'at', type: 'datetime', defaultOperator: 'LESS_OR_EQUAL' })] },
      });

      expect(byField(ge, 'at')[0]).toEqual({ field: 'at', operator: 'GREATER_OR_EQUAL', data: value });
      expect(byField(le, 'at')[0]).toEqual({ field: 'at', operator: 'LESS_OR_EQUAL', data: value });
    });

    it('values: array → IN, scalar → EQUAL (override via defaultOperator)', () => {
      const arr = SdConvertToPagingReq(makeReq({ search: { term: '', filters: { status: ['A', 'B'] } } }), {
        search: { filters: [ext({ field: 'status', type: 'values' } as any)] },
      });
      expect(byField(arr, 'status')[0]).toEqual({ field: 'status', operator: 'IN', data: ['A', 'B'] });

      const scalar = SdConvertToPagingReq(makeReq({ search: { term: '', filters: { status: 'A' } } }), {
        search: { filters: [ext({ field: 'status', type: 'values' } as any)] },
      });
      expect(byField(scalar, 'status')[0]).toEqual({ field: 'status', operator: 'EQUAL', data: 'A' });
    });

    it('empty array IN is dropped', () => {
      const r = SdConvertToPagingReq(makeReq({ search: { term: '', filters: { status: [] } } }), {
        search: { filters: [ext({ field: 'status', type: 'values' } as any)] },
      });
      expect(byField(r, 'status')).toEqual([]);
    });

    it('skips undefined / null / empty-string values', () => {
      const r = SdConvertToPagingReq(makeReq({ search: { term: '', filters: { a: undefined, b: null, c: '' } } }), {
        search: {
          filters: [ext({ field: 'a', type: 'string' }), ext({ field: 'b', type: 'string' }), ext({ field: 'c', type: 'string' })],
        },
      });
      expect(req_filters(r)).toEqual([]);
    });

    it('applies fieldMapping to the emitted filter field', () => {
      const r = SdConvertToPagingReq(makeReq({ search: { term: '', filters: { name: 'abc' } } }), {
        search: { filters: [ext({ field: 'name', type: 'string' })] },
        fieldMapping: { name: 'fullName' },
      });
      expect(byField(r, 'fullName')[0]).toEqual({ field: 'fullName', operator: 'CONTAIN', data: 'abc' });
    });
  });

  // ── column filters ───────────────────────────────────────────────────────

  describe('column filters', () => {
    const col = (f: Partial<SdTableColumn>): SdTableColumn => ({ ...(f as any) });

    // Wave 2 · G: NULL / NOT_NULL lock the default control and leave it empty, so the filter carries no data.
    it('NULL / NOT_NULL on a default control → { field, operator } without data, with or without a value', () => {
      const r = SdConvertToPagingReq(
        makeReq({ rawColumnFilter: { note: 'stale' } as any, columnOperator: { name: 'NULL', note: 'NOT_NULL' } as any }),
        {
          columns: [col({ field: 'name', type: 'string' }), col({ field: 'note', type: 'string' })],
        }
      );
      expect(byField(r, 'name')).toEqual([{ field: 'name', operator: 'NULL' }]);
      expect(byField(r, 'note')).toEqual([{ field: 'note', operator: 'NOT_NULL' }]);
    });

    it('NULL from the default operator also applies; filterDef and split filters keep needing a value', () => {
      const r = SdConvertToPagingReq(makeReq({ rawColumnFilter: { amount: { from: 1, to: 2 } } as any }), {
        columns: [
          col({ field: 'name', type: 'string', filter: { operator: { enable: true, default: 'NULL' } } } as any),
          col({ field: 'custom', type: 'string', filter: { filterDef: {} as any } } as any),
          col({ field: 'amount', type: 'number', filter: { type: 'split-number' } } as any),
        ],
      });
      const withOperators = SdConvertToPagingReq(
        makeReq({ rawColumnFilter: { amount: { from: 1, to: 2 } } as any, columnOperator: { custom: 'NULL', amount: 'NULL' } as any }),
        {
          columns: [
            col({ field: 'custom', type: 'string', filter: { filterDef: {} as any } } as any),
            col({ field: 'amount', type: 'number', filter: { type: 'split-number' } } as any),
          ],
        }
      );
      expect(byField(r, 'name')).toEqual([{ field: 'name', operator: 'NULL' }]);
      expect(byField(withOperators, 'custom')).toEqual([]);
      expect(byField(withOperators, 'amount')).toEqual([{ field: 'amount', operator: 'BETWEEN', data: { from: 1, to: 2 } }]);
    });

    it('string → CONTAIN by default, columnOperator overrides', () => {
      const r1 = SdConvertToPagingReq(makeReq({ rawColumnFilter: { name: 'abc' } as any }), {
        columns: [col({ field: 'name', type: 'string' })],
      });
      expect(byField(r1, 'name')[0]).toEqual({ field: 'name', operator: 'CONTAIN', data: 'abc' });

      const r2 = SdConvertToPagingReq(makeReq({ rawColumnFilter: { name: 'abc' } as any, columnOperator: { name: 'EQUAL' } as any }), {
        columns: [col({ field: 'name', type: 'string' })],
      });
      expect(byField(r2, 'name')[0].operator).toBe('EQUAL');
    });

    it('boolean → EQUAL boolean', () => {
      const r = SdConvertToPagingReq(makeReq({ rawColumnFilter: { active: '1' } as any }), {
        columns: [col({ field: 'active', type: 'boolean' })],
      });
      expect(byField(r, 'active')[0]).toEqual({ field: 'active', operator: 'EQUAL', data: true });
    });

    it('date { from, to } → BETWEEN with { from, to } ISO payload', () => {
      const r = SdConvertToPagingReq(makeReq({ rawColumnFilter: { d: { from: '2025-01-01', to: '2025-01-31' } } as any }), {
        columns: [col({ field: 'd', type: 'date' })],
      });
      const f = byField(r, 'd')[0];
      expect(f.operator).toBe('BETWEEN');
      expect(typeof f.data.from).toBe('string');
      expect(typeof f.data.to).toBe('string');
    });

    it('date from-only → GREATER_OR_EQUAL, to-only → LESS_THAN', () => {
      const from = SdConvertToPagingReq(makeReq({ rawColumnFilter: { d: { from: '2025-01-01', to: null } } as any }), {
        columns: [col({ field: 'd', type: 'date' })],
      });
      expect(byField(from, 'd')[0].operator).toBe('GREATER_OR_EQUAL');

      const to = SdConvertToPagingReq(makeReq({ rawColumnFilter: { d: { from: null, to: '2025-01-31' } } as any }), {
        columns: [col({ field: 'd', type: 'date' })],
      });
      expect(byField(to, 'd')[0].operator).toBe('LESS_THAN');
    });

    it('single date value → BETWEEN (whole day)', () => {
      const r = SdConvertToPagingReq(makeReq({ rawColumnFilter: { d: '2025-06-15' } as any }), {
        columns: [col({ field: 'd', type: 'datetime' })],
      });
      const f = byField(r, 'd')[0];
      expect(f.operator).toBe('BETWEEN');
      expect(f.data.from).toBeTruthy();
      expect(f.data.to).toBeTruthy();
    });

    it('values: array → IN, scalar → EQUAL', () => {
      const arr = SdConvertToPagingReq(makeReq({ rawColumnFilter: { status: ['A', 'B'] } as any }), {
        columns: [col({ field: 'status', type: 'values' } as any)],
      });
      expect(byField(arr, 'status')[0]).toEqual({ field: 'status', operator: 'IN', data: ['A', 'B'] });

      const scalar = SdConvertToPagingReq(makeReq({ rawColumnFilter: { n: 5 } as any }), {
        columns: [col({ field: 'n', type: 'number' } as any)],
      });
      expect(byField(scalar, 'n')[0]).toEqual({ field: 'n', operator: 'EQUAL', data: 5 });
    });

    describe('number split-number { from, to }', () => {
      const amount = col({ field: 'amount', type: 'number', filter: { type: 'split-number' } } as any);
      const convert = (value: any, columnOperator: any = {}) =>
        SdConvertToPagingReq(makeReq({ rawColumnFilter: { amount: value } as any, columnOperator }), { columns: [amount] });

      it('both ends → BETWEEN with the inclusive { from, to } range, whatever operator is picked', () => {
        expect(byField(convert({ from: 10, to: 20 }), 'amount')).toEqual([
          { field: 'amount', operator: 'BETWEEN', data: { from: 10, to: 20 } },
        ]);
        expect(byField(convert({ from: 10, to: 20 }, { amount: 'EQUAL' }), 'amount')).toEqual([
          { field: 'amount', operator: 'BETWEEN', data: { from: 10, to: 20 } },
        ]);
      });

      it('only from → GREATER_OR_EQUAL, only to → LESS_OR_EQUAL', () => {
        expect(byField(convert({ from: 10, to: null }), 'amount')).toEqual([{ field: 'amount', operator: 'GREATER_OR_EQUAL', data: 10 }]);
        expect(byField(convert({ from: undefined, to: 20 }), 'amount')).toEqual([{ field: 'amount', operator: 'LESS_OR_EQUAL', data: 20 }]);
      });

      it('no end → no filter', () => {
        expect(req_filters(convert({ from: null, to: null }))).toEqual([]);
        expect(req_filters(convert({ from: '', to: undefined }))).toEqual([]);
        expect(req_filters(convert({ to: null }))).toEqual([]);
      });

      it('an object without from/to keeps the generic path', () => {
        const date = new Date(0);
        expect(byField(convert(date), 'amount')).toEqual([{ field: 'amount', operator: 'EQUAL', data: date }]);
      });

      it('0 is a bound, not an empty end', () => {
        expect(byField(convert({ from: 0, to: 0 }), 'amount')).toEqual([
          { field: 'amount', operator: 'BETWEEN', data: { from: 0, to: 0 } },
        ]);
        expect(byField(convert({ from: 0, to: null }), 'amount')).toEqual([{ field: 'amount', operator: 'GREATER_OR_EQUAL', data: 0 }]);
        expect(byField(convert({ from: null, to: 0 }), 'amount')).toEqual([{ field: 'amount', operator: 'LESS_OR_EQUAL', data: 0 }]);
      });

      it('applies fieldMapping to the range filter', () => {
        const r = SdConvertToPagingReq(makeReq({ rawColumnFilter: { amount: { from: 1, to: 2 } } as any }), {
          columns: [amount],
          fieldMapping: { amount: 'totalAmount' },
        });
        expect(byField(r, 'totalAmount')).toEqual([{ field: 'totalAmount', operator: 'BETWEEN', data: { from: 1, to: 2 } }]);
      });
    });

    it('uses column.filter.operator.default when columnOperator has no entry', () => {
      const r = SdConvertToPagingReq(makeReq({ rawColumnFilter: { name: 'abc' } as any }), {
        columns: [col({ field: 'name', type: 'string', filter: { operator: { default: 'EQUAL' } } } as any)],
      });
      expect(byField(r, 'name')[0].operator).toBe('EQUAL');
    });

    it('applies fieldMapping to column filters too', () => {
      const r = SdConvertToPagingReq(makeReq({ rawColumnFilter: { name: 'abc' } as any }), {
        columns: [col({ field: 'name', type: 'string' })],
        fieldMapping: { name: 'fullName' },
      });
      expect(byField(r, 'fullName')[0].field).toBe('fullName');
    });
  });

  it('combines search and column filters in one request', () => {
    const r = SdConvertToPagingReq(makeReq({ search: { term: '', filters: { q: 'hello' } }, rawColumnFilter: { status: ['A'] } as any }), {
      search: { filters: [{ field: 'q', title: '', type: 'string' } as any] },
      columns: [{ field: 'status', type: 'values' } as any],
    });
    expect((r.filters as Filter[]).length).toBe(2);
    expect(byField(r, 'q')[0].operator).toBe('CONTAIN');
    expect(byField(r, 'status')[0].operator).toBe('IN');
  });
});

const REGION: SdTableSearchFilter = {
  field: 'region',
  title: 'Region',
  type: 'values',
  option: { items: [], valueField: 'id', displayField: 'name' },
};

describe('SdConvertToPagingReq › keyword', () => {
  const filtersOf = (
    search: SdTableOptionSearch,
    term: string,
    filters: Record<string, unknown> = {},
    fieldMapping?: Record<string, string>
  ) => SdConvertToPagingReq(makeReq({ search: { term, filters } }), { search, fieldMapping }).filters as unknown[];

  it('sends the search filters, then the columns, then the keyword as one OR group', () => {
    const r = SdConvertToPagingReq(
      makeReq({ search: { term: ' Alice ', filters: { region: 0 } }, rawColumnFilter: { city: 'hn' } as any }),
      {
        search: { containFields: ['name'], equalFields: ['phone'], filters: [REGION] },
        columns: [{ field: 'city', type: 'string' } as any],
      }
    );
    expect(r.filters as unknown[]).toEqual([
      { field: 'region', operator: 'EQUAL', data: 0 },
      { field: 'city', operator: 'CONTAIN', data: 'hn' },
      {
        operator: 'OR',
        data: [
          { field: 'name', operator: 'CONTAIN', data: 'Alice' },
          { field: 'phone', operator: 'EQUAL', data: 'Alice' },
        ],
      },
    ]);
  });

  it('maps the fields of the keyword and of the filters', () => {
    expect(
      filtersOf({ containFields: ['name'], filters: [REGION] }, 'a', { region: [0, 1] }, { name: 'fullName', region: 'region.id' })
    ).toEqual([
      { field: 'region.id', operator: 'IN', data: [0, 1] },
      { operator: 'OR', data: [{ field: 'fullName', operator: 'CONTAIN', data: 'a' }] },
    ]);
  });

  it('sends no condition for a blank keyword, or one without fields to look in', () => {
    expect(filtersOf({ containFields: ['name'] }, '  ')).toEqual([]);
    for (const search of [{}, { containFields: [], equalFields: [] }]) expect(filtersOf(search, 'custom')).toEqual([]);
  });

  it('ignores filter values the table does not declare', () => {
    expect(filtersOf({ filters: [REGION] }, '', { undeclared: 1 })).toEqual([]);
  });
});

describe('table-search.util', () => {
  const option = (item: Record<string, unknown>, extra: SdTableOptionSearch = {}): SdTableOptionSearch => ({
    filters: [{ ...REGION, ...item } as SdTableSearchFilter],
    ...extra,
  });

  it('starts from the defaults, and lets a cached value win, a cleared one included', () => {
    expect(initialSearchValue(option({ default: 'n' }))).toEqual({ term: '', filters: { region: 'n' } });
    expect(initialSearchValue(option({ default: 'n' }), { term: ' a ', filters: { region: 's', gone: 1 } })).toEqual({
      term: 'a',
      filters: { region: 's' },
    });
    expect(initialSearchValue(option({ default: 'n' }), { term: '', filters: { region: null } }).filters['region']).toBeNull();
    expect(initialSearchValue(option({ default: 'n' }), { term: '', filters: {} }).filters['region']).toBe('n');
  });

  it('lets a shared signal default win over the cache, null included', () => {
    const tenant = signal<number | null>(1);
    const cached = { term: '', filters: { region: 2 } };
    expect(initialSearchValue(option({ default: tenant }), cached).filters['region']).toBe(1);
    tenant.set(null);
    expect(initialSearchValue(option({ default: tenant }), cached).filters['region']).toBeNull();
  });

  it('drops a cached keyword when the table hides the keyword', () => {
    expect(initialSearchValue(option({}, { hideKeyword: true }), { term: 'abc', filters: {} }).term).toBe('');
  });

  it('always gives a range as an object, and never the object of the option', () => {
    const range = { from: '2026/01/01' };
    const value = initialSearchValue(option({ type: 'daterange', default: range })).filters['region'];
    expect(value).toEqual({ from: '2026/01/01', to: undefined });
    expect(initialSearchValue(option({ type: 'daterange' })).filters['region']).toEqual({ from: undefined, to: undefined });
    const list = ['a'];
    expect(initialSearchValue(option({ default: list })).filters['region']).not.toBe(list);
  });

  it('is complete once every required filter has a value, hidden ones too', () => {
    const search = option({ required: true, hidden: true });
    expect(isSearchValueComplete(undefined, undefined)).toBeTrue();
    expect(isSearchValueComplete(option({}), { term: '', filters: {} })).toBeTrue();
    for (const region of [undefined, null, '', []]) expect(isSearchValueComplete(search, { term: '', filters: { region } })).toBeFalse();
    for (const region of [0, false, 'n', ['n']]) expect(isSearchValueComplete(search, { term: '', filters: { region } })).toBeTrue();
  });
});

describe('SdConvertToPagingReq › same conditions as 3.14', () => {
  afterEach(() => TestBed.resetTestingModule());

  for (const item of V314_PAGING_CASES) {
    it(item.name, () => {
      TestBed.configureTestingModule({
        providers: item.timeZone ? [{ provide: SD_CORE_CONFIGURATION, useValue: { timeZone: item.timeZone } }] : [],
      });
      const { search, columnFilter, columnOperator } = fromV314Value(item.value);
      const r = SdConvertToPagingReq(makeReq({ search, rawColumnFilter: columnFilter as any, columnOperator: columnOperator as any }), {
        ...fromV314Table(item.table),
        fieldMapping: item.fieldMapping,
        dateTime: item.timeZone ? TestBed.inject(SdDateTimeService) : undefined,
      });
      expect(sortedConditions(r.filters)).toEqual(sortedConditions(V314_PAGING_RESULTS[item.name]));
    });
  }
});

/** Helper used above — total emitted filters. */
function req_filters(req: PagingReq): any[] {
  return req.filters || [];
}
