import type { SdQuery } from '@sdcorejs/angular/components/query-bar';
import { sdViewQueryEquals } from './view-tabs.query';

type Row = Record<string, unknown>;

describe('sdViewQueryEquals', () => {
  it('[VTB-U-10] ignores filter order, empty filters, the default logic and spaces around search', () => {
    const a: SdQuery<Row> = {
      filters: [
        { field: 'status', operator: 'EQUAL', data: 'shipping' },
        { field: 'carrier', operator: 'IN', data: ['north', 'south'] },
      ],
      search: '  hn-01 ',
    };
    const b: SdQuery<Row> = {
      filters: [
        { field: 'note', operator: 'CONTAIN', data: '' },
        { field: 'carrier', operator: 'IN', data: ['south', 'north'] },
        { field: 'status', operator: 'EQUAL', data: 'shipping' },
        { field: 'due', operator: 'BETWEEN', data: { from: null, to: null } as never },
        { field: 'tags', operator: 'IN', data: [] },
      ],
      logic: 'AND',
      search: 'hn-01',
    };
    expect(sdViewQueryEquals(a, b)).toBeTrue();
  });

  it('[VTB-U-10] tells different values, operators, logic and search apart', () => {
    const base: SdQuery<Row> = { filters: [{ field: 'status', operator: 'EQUAL', data: 'shipping' }] };
    expect(sdViewQueryEquals(base, { filters: [{ field: 'status', operator: 'EQUAL', data: 'done' }] })).toBeFalse();
    expect(sdViewQueryEquals(base, { filters: [{ field: 'status', operator: 'NOT_EQUAL', data: 'shipping' }] })).toBeFalse();
    expect(sdViewQueryEquals(base, { ...base, search: 'x' })).toBeFalse();
    const two: SdQuery<Row> = {
      filters: [
        { field: 'status', operator: 'EQUAL', data: 'shipping' },
        { field: 'carrier', operator: 'EQUAL', data: 'north' },
      ],
    };
    expect(sdViewQueryEquals(two, { ...two, logic: 'OR' })).toBeFalse();
    // One filter: AND and OR select the same records.
    expect(sdViewQueryEquals(base, { ...base, logic: 'OR' })).toBeTrue();
  });

  it('treats null as the empty query and keeps NULL / NOT_NULL filters', () => {
    expect(sdViewQueryEquals(null, { filters: [] })).toBeTrue();
    expect(sdViewQueryEquals(null, { filters: [{ field: 'note', operator: 'CONTAIN', data: '' }], search: ' ' })).toBeTrue();
    expect(sdViewQueryEquals(null, { filters: [{ field: 'driver', operator: 'NULL' }] })).toBeFalse();
  });

  it('compares dates by instant and nested objects by keys, not key order', () => {
    const at = '2026-11-09T03:00:00.000Z';
    expect(
      sdViewQueryEquals(
        { filters: [{ field: 'due', operator: 'BETWEEN', data: { from: new Date(at), to: new Date(at) } }] },
        { filters: [{ operator: 'BETWEEN', data: { to: new Date(at), from: new Date(at) }, field: 'due' }] }
      )
    ).toBeTrue();
    expect(
      sdViewQueryEquals(
        { filters: [{ field: 'due', operator: 'GREATER_OR_EQUAL', data: new Date(at) }] },
        { filters: [{ field: 'due', operator: 'GREATER_OR_EQUAL', data: new Date('2026-11-10T03:00:00.000Z') }] }
      )
    ).toBeFalse();
  });

  it('normalises nested AND / OR groups and drops empty ones', () => {
    const group = (order: 'ab' | 'ba'): SdQuery<Row> => ({
      filters: [
        {
          operator: 'OR',
          data:
            order === 'ab'
              ? [
                  { field: 'a', operator: 'EQUAL', data: 1 },
                  { field: 'b', operator: 'EQUAL', data: 2 },
                ]
              : [
                  { field: 'b', operator: 'EQUAL', data: 2 },
                  { field: 'a', operator: 'EQUAL', data: 1 },
                ],
        } as never,
        { operator: 'AND', data: [{ field: 'c', operator: 'EQUAL', data: '' }] } as never,
      ],
    });
    expect(sdViewQueryEquals(group('ab'), group('ba'))).toBeTrue();
  });
});
