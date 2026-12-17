import {
  SdTableUrlStateContext,
  SdTableUrlState,
  parseTableQueryState,
  sdTableQueryParams,
  serializeTableQueryState,
} from './table-query-params.util';

const context = (overrides: Partial<SdTableUrlStateContext> = {}): SdTableUrlStateContext => ({
  defaults: {
    search: { term: '', filters: { region: null, status: 'ACTIVE' } },
    columnOperator: { name: 'CONTAIN', amount: 'EQUAL' },
    columnFilter: {},
    pageSize: 20,
  },
  fields: {
    column: new Set(['name', 'amount', 'createdAt']),
    operator: new Map([
      ['name', new Set(['CONTAIN', 'START_WITH'])],
      ['amount', new Set(['EQUAL', 'GREATER_THAN'])],
    ]),
    search: new Set(['region', 'status', 'owner']),
    sort: new Set(['name', 'amount']),
  },
  pageSizes: [20, 50, 100],
  pageIndex: true,
  ...overrides,
});

const state = (overrides: Partial<SdTableUrlState> = {}): SdTableUrlState => ({
  search: { term: '', filters: { region: null, status: 'ACTIVE' } },
  columnOperator: { name: 'CONTAIN', amount: 'EQUAL' },
  columnFilter: {},
  sort: { active: '', direction: '' },
  pageIndex: 0,
  pageSize: 20,
  ...overrides,
});

describe('table query params util', () => {
  it('omits empty link parameters while retaining false and zero values', () => {
    expect(sdTableQueryParams('orders')).toEqual({});
    expect(sdTableQueryParams('orders', { search: { term: '' }, columnFilter: { name: '', amount: null }, sort: null })).toEqual({});
    expect(sdTableQueryParams('orders', { columnFilter: { paid: false, amount: 0 } })).toEqual({
      'table-orders': '{"c":{"amount":0,"paid":false}}',
    });
    expect(sdTableQueryParams('orders', { search: { filters: { status: ['new'], note: '' } } })).toEqual({
      'table-orders': '{"q":{"f":{"status":["new"]}}}',
    });
    expect(sdTableQueryParams('orders', { search: { term: 'acme' } })).toEqual({ 'table-orders': '{"q":{"t":"acme"}}' });
  });

  it('serializes the default state to null', () => {
    expect(serializeTableQueryState(state(), context())).toBeNull();
    // Empty values equal the default: an emptied input does not dirty the URL.
    expect(serializeTableQueryState(state({ columnFilter: { name: '', amount: [] } }), context())).toBeNull();
  });

  it('writes only what differs from the default, with short keys in a fixed order', () => {
    const raw = serializeTableQueryState(
      state({
        search: { term: 'acme', filters: { region: 'north', status: null, owner: 'me' } },
        columnFilter: { name: 'An', amount: { from: 10, to: null } },
        columnOperator: { name: 'START_WITH', amount: 'EQUAL' },
        sort: { active: 'amount', direction: 'desc' },
        pageIndex: 2,
        pageSize: 50,
      }),
      context()
    );
    expect(raw).toBe(
      '{"q":{"t":"acme","f":{"owner":"me","region":"north","status":null}},"c":{"amount":{"from":10,"to":null},"name":"An"},"o":{"name":"START_WITH"},"s":["amount","desc"],"p":3,"z":50}'
    );
  });

  it('round-trips through parse, reviving dates', () => {
    const date = new Date('2026-01-02T03:04:05.000Z');
    const original = state({
      columnFilter: { createdAt: { from: date, to: null }, name: 'An' },
      search: { term: '', filters: { region: null, status: null, owner: 'me' } },
      sort: { active: 'name', direction: 'asc' },
      pageIndex: 1,
      pageSize: 100,
    });
    const raw = serializeTableQueryState(original, context())!;
    const parsed = parseTableQueryState(raw, context())!;
    expect(parsed.columnFilter['createdAt']).toEqual({ from: date, to: null });
    expect((parsed.columnFilter['createdAt'] as { from: Date }).from instanceof Date).toBeTrue();
    expect(parsed.search!.filters).toEqual({ region: null, status: null, owner: 'me' });
    expect(parsed.columnOperator).toEqual({ name: 'CONTAIN', amount: 'EQUAL' });
    expect(parsed.sort).toEqual({ active: 'name', direction: 'asc' });
    expect(parsed.pageIndex).toBe(1);
    expect(parsed.pageSize).toBe(100);
    expect(serializeTableQueryState(parsed, context())).toBe(raw);
  });

  it('starts parsing from the defaults', () => {
    const parsed = parseTableQueryState('{"c":{"name":"An"}}', context())!;
    expect(parsed).toEqual(state({ columnFilter: { name: 'An' } }));
  });

  it('rejects malformed input', () => {
    expect(parseTableQueryState('not json', context())).toBeUndefined();
    expect(parseTableQueryState('[1,2]', context())).toBeUndefined();
    expect(parseTableQueryState('null', context())).toBeUndefined();
  });

  it('drops unknown fields, bad shapes, bad sort and bad paging', () => {
    const parsed = parseTableQueryState(
      JSON.stringify({
        q: { t: 5, f: { region: 'north', secret: 'x' } },
        c: { name: 'An', password: 'x', amount: { nested: { deep: 1 } } },
        o: { name: 'START_WITH', createdAt: 'EQUAL', amount: 7 },
        e: { owner: 'me', hack: 'x' },
        s: ['createdAt', 'asc'],
        p: -1,
        z: 33,
        x: 'ignored',
      }),
      context()
    )!;
    expect(parsed.search).toEqual({ term: '', filters: { region: 'north', status: 'ACTIVE', owner: 'me' } });
    expect(parsed.columnFilter).toEqual({ name: 'An' });
    expect(parsed.columnOperator).toEqual({ name: 'START_WITH', amount: 'EQUAL' });
    expect(parsed.sort).toEqual({ active: '', direction: '' });
    expect(parsed.pageIndex).toBe(0);
    expect(parsed.pageSize).toBe(20);
  });

  it('accepts only the operators listed for the column', () => {
    const parsed = parseTableQueryState('{"o":{"name":"EQUAL","amount":"GREATER_THAN"}}', context())!;
    expect(parsed.columnOperator).toEqual({ name: 'CONTAIN', amount: 'GREATER_THAN' });
  });

  it('never writes or reads the page index when the table has no total', () => {
    const noTotal = context({ pageIndex: false });
    expect(serializeTableQueryState(state({ pageIndex: 3, pageSize: 50 }), noTotal)).toBe('{"z":50}');
    expect(parseTableQueryState('{"p":4,"z":50}', noTotal)).toEqual(state({ pageSize: 50 }));
  });

  it('omits the search when the table has none', () => {
    const plain = context({ defaults: { ...context().defaults, search: undefined } });
    expect(serializeTableQueryState(state({ search: undefined, pageSize: 50 }), plain)).toBe('{"z":50}');
    expect(parseTableQueryState('{"q":{"t":"x"}}', plain)!.search).toBeUndefined();
  });

  it('reads the external filters of a 3.14 link, and prefers the current part on the same field', () => {
    const parsed = parseTableQueryState('{"q":{"t":"x","f":{"status":"NEW"}},"e":{"status":"OLD","owner":"me","hack":1}}', context())!;
    expect(parsed.search).toEqual({ term: 'x', filters: { region: null, status: 'NEW', owner: 'me' } });
    expect(serializeTableQueryState(parsed, context())).toBe('{"q":{"t":"x","f":{"owner":"me","status":"NEW"}}}');
    expect(parseTableQueryState('{"e":[1]}', context())).toEqual(state());
  });
});
