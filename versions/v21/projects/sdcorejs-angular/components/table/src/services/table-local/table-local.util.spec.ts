import { TestBed } from '@angular/core/testing';
import { SD_CORE_CONFIGURATION } from '@sdcorejs/angular/configurations';
import { SdDateTimeService } from '@sdcorejs/angular/services/date-time';
import { MapToSdTableItem } from '../../models/table-item.model';
import { SdTableOption } from '../../models/table-option.model';
import {
  fromV314Table,
  fromV314Value,
  V314_LOCAL_CASES,
  V314_LOCAL_RESULTS,
  V314_LOCAL_ROWS,
} from '../table-filter/table-filter-v314.testing';
import { SdTableFilterRequest, SdTableOptionFilter } from '../table-filter/table-filter.model';
import { SdTableOptionSearch, SdTableSearchFilter } from '../table-filter/table-search.model';
import { filterLocalItems, hasActiveColumnFilter, matchesColumnFilter } from './table-local.util';

interface TableLocalTestRow {
  id: number;
  user: {
    name: string;
  };
  amount: number;
  createdAt: string;
  status?: string;
  statuses?: { id: string; name: string }[];
  children?: TableLocalTestRow[];
}

const columns: SdTableOption<TableLocalTestRow>['columns'] = [
  { field: 'user.name', title: 'Name', type: 'string' },
  { field: 'amount', title: 'Amount', type: 'number' },
  { field: 'createdAt', title: 'Created At', type: 'date' },
  {
    field: 'statuses',
    title: 'Statuses',
    type: 'values',
    option: {
      items: [],
      valueField: 'id',
      displayField: 'name',
      selection: 'MULTIPLE',
    },
  },
  {
    field: 'status',
    title: 'Status',
    type: 'values',
    option: {
      items: [],
      valueField: 'id',
      displayField: 'name',
      selection: 'MULTIPLE',
    },
  },
];

const request = (
  rawColumnFilter: Partial<SdTableFilterRequest<TableLocalTestRow>['rawColumnFilter']> = {},
  overrides: Partial<SdTableFilterRequest<TableLocalTestRow>> = {}
): SdTableFilterRequest<TableLocalTestRow> => ({
  columnOperator: {} as SdTableFilterRequest<TableLocalTestRow>['columnOperator'],
  rawColumnFilter: rawColumnFilter as SdTableFilterRequest<TableLocalTestRow>['rawColumnFilter'],
  search: { term: '', filters: {} },
  pageNumber: 0,
  pageSize: 20,
  ...overrides,
});

describe('table-local.util', () => {
  it('detects active column filters across scalar, range and array values', () => {
    expect(hasActiveColumnFilter({}, columns)).toBeFalse();
    expect(hasActiveColumnFilter({ 'user.name': '' }, columns)).toBeFalse();
    expect(hasActiveColumnFilter({ statuses: [] }, columns)).toBeFalse();
    expect(hasActiveColumnFilter({ createdAt: { from: undefined, to: undefined } }, columns)).toBeFalse();

    expect(hasActiveColumnFilter({ 'user.name': 'ali' }, columns)).toBeTrue();
    expect(hasActiveColumnFilter({ statuses: ['active'] }, columns)).toBeTrue();
    expect(hasActiveColumnFilter({ createdAt: { from: '2026-01-01' } }, columns)).toBeTrue();
  });

  it('matches nested fields, multiple values and date ranges', () => {
    const row: TableLocalTestRow = {
      id: 1,
      user: { name: 'Alice' },
      amount: 10,
      createdAt: '2026-01-05T10:00:00.000Z',
      statuses: [
        { id: 'active', name: 'Active' },
        { id: 'vip', name: 'VIP' },
      ],
    };

    expect(
      matchesColumnFilter(row, columns, {
        'user.name': 'ali',
        statuses: ['vip'],
        createdAt: { from: '2026-01-01', to: '2026-01-31' },
      })
    ).toBeTrue();
    expect(matchesColumnFilter(row, columns, { statuses: ['inactive'] })).toBeFalse();
    expect(matchesColumnFilter(row, columns, { createdAt: { from: '2026-02-01' } })).toBeFalse();
  });

  it('matches a scalar row value against a MULTIPLE dropdown filter (IN semantics)', () => {
    const row: TableLocalTestRow = { id: 1, user: { name: 'Alice' }, amount: 10, createdAt: '2026-01-05', status: 'ACTIVE' };

    expect(matchesColumnFilter(row, columns, { status: ['ACTIVE'] })).toBeTrue();
    // regression: từ 2 giá trị trở lên, scalar row từng bị so với `['ACTIVE','PENDING'].toString()` nên rụng hết dòng
    expect(matchesColumnFilter(row, columns, { status: ['ACTIVE', 'PENDING'] })).toBeTrue();
    expect(matchesColumnFilter(row, columns, { status: ['PENDING', 'ACTIVE'] })).toBeTrue();
    expect(matchesColumnFilter(row, columns, { status: ['DRAFT', 'PENDING'] })).toBeFalse();
    expect(matchesColumnFilter(row, columns, { status: [] })).toBeTrue();
  });

  it('accepts a scalar filter value on a MULTIPLE column', () => {
    const row: TableLocalTestRow = {
      id: 1,
      user: { name: 'Alice' },
      amount: 10,
      createdAt: '2026-01-05',
      status: 'ACTIVE',
      statuses: [{ id: 'active', name: 'Active' }],
    };

    expect(matchesColumnFilter(row, columns, { status: 'ACTIVE' })).toBeTrue();
    expect(matchesColumnFilter(row, columns, { status: 'DRAFT' })).toBeFalse();
    // regression: `filter.default` dạng string trên cột MULTIPLE từng ném TypeError (`.map is not a function`)
    expect(matchesColumnFilter(row, columns, { statuses: 'active' })).toBeTrue();
    expect(matchesColumnFilter(row, columns, { statuses: 'vip' })).toBeFalse();
  });

  it('keeps OR semantics when both the row value and the filter are arrays', () => {
    const row: TableLocalTestRow = {
      id: 1,
      user: { name: 'Alice' },
      amount: 10,
      createdAt: '2026-01-05',
      statuses: [
        { id: 'active', name: 'Active' },
        { id: 'vip', name: 'VIP' },
      ],
    };

    expect(matchesColumnFilter(row, columns, { statuses: ['vip', 'archived'] })).toBeTrue();
    expect(matchesColumnFilter(row, columns, { statuses: ['archived', 'banned'] })).toBeFalse();
  });

  it('filters local items by a MULTIPLE dropdown column filter', () => {
    const rows = [
      MapToSdTableItem<TableLocalTestRow>({ id: 1, user: { name: 'Alice' }, amount: 10, createdAt: '2026-01-01', status: 'ACTIVE' }),
      MapToSdTableItem<TableLocalTestRow>({ id: 2, user: { name: 'Bob' }, amount: 20, createdAt: '2026-01-02', status: 'PENDING' }),
      MapToSdTableItem<TableLocalTestRow>({ id: 3, user: { name: 'Carol' }, amount: 30, createdAt: '2026-01-03', status: 'DRAFT' }),
    ];

    const result = filterLocalItems(rows, { type: 'local', columns }, request({ status: ['ACTIVE', 'PENDING'] }));

    expect(result.total).toBe(2);
    expect(result.items.map(item => item.data.id)).toEqual([1, 2]);
  });

  it('filters local table items, sorts by nested fields and returns the requested page', () => {
    const rows = [
      MapToSdTableItem<TableLocalTestRow>({ id: 1, user: { name: 'Alice' }, amount: 30, createdAt: '2026-01-01' }),
      MapToSdTableItem<TableLocalTestRow>({ id: 2, user: { name: 'Bob' }, amount: 10, createdAt: '2026-01-02' }),
      MapToSdTableItem<TableLocalTestRow>({ id: 3, user: { name: 'Alicia' }, amount: 20, createdAt: '2026-01-03' }),
    ];

    const result = filterLocalItems(
      rows,
      { type: 'local', columns },
      request(
        { 'user.name': 'ali' },
        {
          orderBy: 'amount',
          orderDirection: 'ASC',
          pageNumber: 1,
          pageSize: 1,
        }
      )
    );

    expect(result.total).toBe(2);
    expect(result.items).toEqual([rows[0]]);
  });

  it('keeps a static tree root when a descendant matches the column filter', () => {
    const child: TableLocalTestRow = { id: 2, user: { name: 'Needle Child' }, amount: 20, createdAt: '2026-01-02' };
    const root = MapToSdTableItem<TableLocalTestRow>({
      id: 1,
      user: { name: 'Parent' },
      amount: 10,
      createdAt: '2026-01-01',
      children: [child],
    });
    const other = MapToSdTableItem<TableLocalTestRow>({ id: 3, user: { name: 'Other' }, amount: 30, createdAt: '2026-01-03' });

    const result = filterLocalItems(
      [root, other],
      { type: 'local', columns, tree: { loadType: 'static', childrenKey: 'children' } },
      request({ 'user.name': 'needle' })
    );

    expect(result.items).toEqual([root]);
    expect(result.treeSearchPredicate?.(root.data)).toBeFalse();
    expect(result.treeSearchPredicate?.(child)).toBeTrue();
  });

  it('filters and sorts by fields that are not valid @sdcorejs/utils paths (NSP-5745)', () => {
    type ImportRow = Record<string, string | number>;
    const importColumns: SdTableOption<ImportRow>['columns'] = [
      { field: 'Hướng ban công', title: 'Hướng ban công', type: 'string' },
      { field: 'Số tầng', title: 'Số tầng', type: 'number' },
    ];
    const rows = [
      MapToSdTableItem<ImportRow>({ id: 1, 'Hướng ban công': 'Tây', 'Số tầng': 30 }),
      MapToSdTableItem<ImportRow>({ id: 2, 'Hướng ban công': 'Đông', 'Số tầng': 10 }),
      MapToSdTableItem<ImportRow>({ id: 3, 'Hướng ban công': 'Tây Nam', 'Số tầng': 20 }),
    ];

    expect(matchesColumnFilter(rows[0].data, importColumns, { 'Hướng ban công': 'tây' })).toBeTrue();
    expect(matchesColumnFilter(rows[1].data, importColumns, { 'Hướng ban công': 'tây' })).toBeFalse();

    const result = filterLocalItems(rows, { type: 'local', columns: importColumns }, {
      columnOperator: {},
      rawColumnFilter: { 'Hướng ban công': 'tây' },
      search: { term: '', filters: {} },
      orderBy: 'Số tầng',
      orderDirection: 'ASC',
      pageNumber: 0,
      pageSize: 20,
    } as SdTableFilterRequest<ImportRow>);

    expect(result.items.map(item => item.data['id'])).toEqual([3, 1]);
  });

  describe('column operators (same meaning as SdConvertToPagingReq)', () => {
    it('NULL / NOT_NULL match a missing value and ignore the cell value; the filter is active without one', () => {
      const noteRows = [{ id: 1, note: null }, { id: 2, note: 'a' }, { id: 3 }, { id: 4, note: '' }];
      const noteColumns = [{ field: 'note', title: 'Note', type: 'string' }] as unknown as SdTableOption<TableLocalTestRow>['columns'];
      const ids = (operator: string) =>
        noteRows
          .filter(row => matchesColumnFilter(row as never, noteColumns, { note: 'ignored' }, { note: operator } as never))
          .map(row => row.id);
      expect(ids('NULL')).toEqual([1, 3]);
      expect(ids('NOT_NULL')).toEqual([2, 4]);
      expect(hasActiveColumnFilter({}, noteColumns, { note: 'NULL' } as never)).toBeTrue();
      expect(hasActiveColumnFilter({}, noteColumns, { note: 'CONTAIN' } as never)).toBeFalse();
    });

    type ColumnOperator = SdTableFilterRequest<TableLocalTestRow>['columnOperator'];
    const amountRows = [0, 3, 5, 8, 12].map(amount =>
      MapToSdTableItem<TableLocalTestRow>({ id: amount, user: { name: `User ${amount}` }, amount, createdAt: '2026-01-01' })
    );
    const amountsFor = (rawColumnFilter: Record<string, unknown>, columnOperator = {}, tableColumns = columns) =>
      filterLocalItems(
        amountRows,
        { type: 'local', columns: tableColumns },
        request(rawColumnFilter, { columnOperator: columnOperator as ColumnOperator })
      ).items.map(item => item.data.amount);

    it('applies the selected operator to a number column filter', () => {
      expect(amountsFor({ amount: 5 })).toEqual([5]);
      expect(amountsFor({ amount: 5 }, { amount: 'EQUAL' })).toEqual([5]);
      expect(amountsFor({ amount: 5 }, { amount: 'NOT_EQUAL' })).toEqual([0, 3, 8, 12]);
      expect(amountsFor({ amount: 5 }, { amount: 'GREATER_THAN' })).toEqual([8, 12]);
      expect(amountsFor({ amount: 5 }, { amount: 'GREATER_OR_EQUAL' })).toEqual([5, 8, 12]);
      expect(amountsFor({ amount: 5 }, { amount: 'LESS_THAN' })).toEqual([0, 3]);
      expect(amountsFor({ amount: 5 }, { amount: 'LESS_OR_EQUAL' })).toEqual([0, 3, 5]);
      expect(amountsFor({ amount: '5' }, { amount: 'GREATER_THAN' })).toEqual([8, 12]);
    });

    it('falls back to column.filter.operator.default when no operator was chosen', () => {
      const withDefault: SdTableOption<TableLocalTestRow>['columns'] = [
        { field: 'amount', title: 'Amount', type: 'number', filter: { operator: { enable: true, default: 'GREATER_THAN' } } },
      ];

      expect(amountsFor({ amount: 5 }, {}, withDefault)).toEqual([8, 12]);
      expect(amountsFor({ amount: 5 }, { amount: 'LESS_THAN' }, withDefault)).toEqual([0, 3]);
    });

    it('treats 0 as a value for both the filter and the row', () => {
      expect(amountsFor({ amount: 0 }, { amount: 'EQUAL' })).toEqual([0]);
      expect(amountsFor({ amount: 0 }, { amount: 'GREATER_THAN' })).toEqual([3, 5, 8, 12]);
      expect(amountsFor({ amount: -1 }, { amount: 'GREATER_OR_EQUAL' })).toEqual([0, 3, 5, 8, 12]);
      expect(amountsFor({ amount: 4 }, { amount: 'LESS_THAN' })).toEqual([0, 3]);
    });

    it('keeps the typed comparison prefix, which wins over the operator dropdown', () => {
      expect(amountsFor({ amount: '>=5' })).toEqual([5, 8, 12]);
      expect(amountsFor({ amount: '>5' })).toEqual([8, 12]);
      expect(amountsFor({ amount: '<=5' })).toEqual([0, 3, 5]);
      expect(amountsFor({ amount: '<5' })).toEqual([0, 3]);
      expect(amountsFor({ amount: '>= 5' }, { amount: 'EQUAL' })).toEqual([5, 8, 12]);
    });

    it('filters a split-number range with open ends', () => {
      expect(amountsFor({ amount: { from: 3, to: 8 } })).toEqual([3, 5, 8]);
      expect(amountsFor({ amount: { from: 0, to: null } })).toEqual([0, 3, 5, 8, 12]);
      expect(amountsFor({ amount: { from: null, to: 3 } })).toEqual([0, 3]);
      expect(amountsFor({ amount: { from: null, to: null } })).toEqual([0, 3, 5, 8, 12]);
      expect(hasActiveColumnFilter({ amount: { from: 0, to: null } }, columns)).toBeTrue();
    });

    it('ignores an empty or non-numeric number filter', () => {
      expect(amountsFor({ amount: '' })).toEqual([0, 3, 5, 8, 12]);
      expect(amountsFor({ amount: null })).toEqual([0, 3, 5, 8, 12]);
      expect(amountsFor({ amount: 'abc' })).toEqual([0, 3, 5, 8, 12]);
    });

    it('applies the selected operator to a string column filter', () => {
      const names = ['Alice', 'Alicia', 'Bob'].map((name, index) => ({ id: index, user: { name }, amount: 0, createdAt: '2026-01-01' }));
      const namesFor = (value: string, operator?: string) =>
        names
          .filter(row => matchesColumnFilter(row, columns, { 'user.name': value }, operator ? { 'user.name': operator as never } : {}))
          .map(row => row.user.name);

      expect(namesFor('ali')).toEqual(['Alice', 'Alicia']);
      expect(namesFor('ALI', 'CONTAIN')).toEqual(['Alice', 'Alicia']);
      expect(namesFor('ali', 'NOT_CONTAIN')).toEqual(['Bob']);
      expect(namesFor('alice', 'EQUAL')).toEqual(['Alice']);
      expect(namesFor('alice', 'NOT_EQUAL')).toEqual(['Alicia', 'Bob']);
      expect(namesFor('ali', 'START_WITH')).toEqual(['Alice', 'Alicia']);
      expect(namesFor('b', 'NOT_START_WITH')).toEqual(['Alice', 'Alicia']);
      expect(namesFor('ce', 'END_WITH')).toEqual(['Alice']);
      expect(namesFor('ia', 'NOT_END_WITH')).toEqual(['Alice', 'Bob']);
    });
  });
});

describe('filterLocalItems with filter.search', () => {
  type Row = Record<string, unknown>;
  const request = (term: string, filters: Row = {}, rawColumnFilter: Row = {}): SdTableFilterRequest<Row> =>
    ({ columnOperator: {}, rawColumnFilter, search: { term, filters }, pageNumber: 0, pageSize: 50 }) as SdTableFilterRequest<Row>;

  const zone = (timeZone: string) => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: SD_CORE_CONFIGURATION, useValue: { timeZone } }] });
    return TestBed.inject(SdDateTimeService);
  };

  afterEach(() => TestBed.resetTestingModule());

  describe('same rows as 3.14', () => {
    for (const item of V314_LOCAL_CASES) {
      it(item.name, () => {
        const { columns, search } = fromV314Table(item.table);
        const { columnFilter, columnOperator, ...value } = fromV314Value(item.value);
        const result = filterLocalItems(
          V314_LOCAL_ROWS,
          { type: 'local', columns, filter: { search }, dateTime: zone(item.timeZone!) } as never,
          { columnOperator, rawColumnFilter: columnFilter, search: value.search, pageNumber: 0, pageSize: 50 } as never
        );
        expect(result.items.map(row => (row as Row)['id'])).toEqual(V314_LOCAL_RESULTS[item.name]);
      });
    }
  });

  describe('every type of search filter', () => {
    const rows: Row[] = [
      { id: 1, 'Mã căn': 'A-01', total: 0, paid: true, day: '2026-12-09T17:00:00.000Z', status: 'new' },
      { id: 2, 'Mã căn': 'B-02', total: 10, paid: false, day: '2026-12-10T16:59:59.000Z', status: 'paid' },
      { id: 3, 'Mã căn': 'a-03', total: 20, paid: null, day: '2026-12-10T17:00:00.000Z', status: null },
      { id: 4 },
    ];
    const option = { items: [], valueField: 'id', displayField: 'name' };
    const ids = (item: Row, value: unknown, filter: SdTableOptionFilter = {}) => {
      const search: SdTableOptionSearch = { filters: [{ title: '', ...item } as unknown as SdTableSearchFilter] };
      return filterLocalItems(
        rows,
        { type: 'local', columns: [], filter: { search, ...filter }, dateTime: zone('Asia/Ho_Chi_Minh') } as never,
        request('', { [item['field'] as string]: value })
      ).items.map(row => (row as Row)['id']);
    };

    // 10/12/2026 in Asia/Ho_Chi_Minh runs from 2026-12-09T17:00Z: the days below differ from those of a UTC machine.
    const day = new Date('2026-12-10T03:00:00.000Z');
    const cases: [string, Row, unknown, number[]][] = [
      ['string', { field: 'Mã căn', type: 'string' }, 'a-', [1, 3]],
      ['string EQUAL', { field: 'Mã căn', type: 'string', defaultOperator: 'EQUAL' }, 'B-02', [2]],
      ['number zero', { field: 'total', type: 'number' }, 0, [1]],
      ['number >=', { field: 'total', type: 'number', defaultOperator: 'GREATER_OR_EQUAL' }, 10, [2, 3]],
      ['boolean true', { field: 'paid', type: 'boolean' }, true, [1]],
      ['boolean false', { field: 'paid', type: 'boolean' }, false, [2]],
      ['date >=', { field: 'day', type: 'date', defaultOperator: 'GREATER_OR_EQUAL' }, day, [1, 2, 3]],
      ['date <=', { field: 'day', type: 'date', defaultOperator: 'LESS_OR_EQUAL' }, day, [1, 2]],
      ['date without a bound operator', { field: 'day', type: 'date' }, day, [1, 2, 3, 4]],
      ['datetime <=', { field: 'day', type: 'datetime', defaultOperator: 'LESS_OR_EQUAL' }, new Date('2026-12-10T00:00:00.000Z'), [1]],
      ['daterange, one day', { field: 'day', type: 'daterange' }, { from: day, to: day }, [1, 2]],
      ['daterange, open end', { field: 'day', type: 'daterange' }, { from: new Date('2026-12-11T03:00:00.000Z'), to: null }, [3]],
      ['daterange, empty', { field: 'day', type: 'daterange' }, { from: null, to: null }, [1, 2, 3, 4]],
      ['values', { field: 'status', type: 'values', option }, 'new', [1]],
      ['values, several', { field: 'status', type: 'values', option }, ['new', 'paid'], [1, 2]],
      ['lazy-values', { field: 'status', type: 'lazy-values', option: {} }, 'paid', [2]],
      ['custom, which the application applies itself', { field: 'status', type: 'custom' }, 'paid', [1, 2, 3, 4]],
    ];
    for (const [name, item, value, expected] of cases) {
      it(`${name} keeps ${expected.join(', ')}`, () => expect(ids(item, value)).toEqual(expected));
    }

    it('keeps every row with filter.disabled', () => {
      expect(ids({ field: 'total', type: 'number' }, 10, { disabled: true })).toEqual([1, 2, 3, 4]);
    });
  });

  it('finds a keyword before paging, in fields that are not columns or not valid paths (NSP-5745)', () => {
    const rows: Row[] = [
      { id: 1, 'Mã căn': 'A-01', 'Hướng ban công': 'Tây' },
      { id: 2, 'Mã căn': 'B-02', 'Hướng ban công': 'Đông' },
    ];
    const option = {
      type: 'local' as const,
      columns: [{ field: 'Mã căn', title: 'Mã căn', type: 'string' as const }],
      filter: { search: { containFields: ['Hướng ban công'], equalFields: ['Mã căn'] } },
    };
    const search = (term: string) => filterLocalItems(rows, option as never, request(term)).items.map(row => (row as Row)['id']);
    expect(search('tây')).toEqual([1]);
    expect(search('b-02')).toEqual([2]);
    expect(search('02')).toEqual([]);
  });

  it('filters a tree by the rows whose subtree matches', () => {
    const rows: Row[] = [
      {
        id: 1,
        total: 1,
        children: [
          { id: 11, total: 5 },
          { id: 12, total: 6 },
        ],
      },
      { id: 2, total: 2, children: [{ id: 21, total: 7 }] },
    ];
    const option = {
      type: 'local' as const,
      columns: [{ field: 'total', title: 'Total', type: 'number' as const }],
      filter: { search: { filters: [{ field: 'total', title: 'Total', type: 'number' }] } },
      tree: { loadType: 'static', childrenKey: 'children' },
    };
    const result = filterLocalItems(rows, option as never, request('', { total: 7 }));
    expect(result.items.map(row => (row as Row)['id'])).toEqual([2]);
  });
});
