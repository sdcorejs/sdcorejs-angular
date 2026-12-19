import { TestBed } from '@angular/core/testing';
import { SD_CORE_CONFIGURATION } from '@sdcorejs/angular/configurations';
import { SdDateTimeService } from '@sdcorejs/angular/services/date-time';

import { cloneTableFilterValue, isEmptyTableFilterValue, sameTableFilterValue, sameTableFilterValues } from './table-filter-value.util';

describe('table-filter-value.util', () => {
  describe('isEmptyTableFilterValue', () => {
    it('treats every empty form as empty', () => {
      for (const value of [undefined, null, '', [], {}, { from: null, to: null }, { from: undefined, to: '' }]) {
        expect(isEmptyTableFilterValue(value)).withContext(JSON.stringify(value)).toBeTrue();
      }
    });

    it('keeps false, 0, dates and half-open ranges as values', () => {
      for (const value of [false, 0, 'a', ['a'], new Date(), { from: 0, to: null }, { from: null, to: '2026/01/02' }]) {
        expect(isEmptyTableFilterValue(value)).withContext(JSON.stringify(value)).toBeFalse();
      }
    });
  });

  describe('cloneTableFilterValue', () => {
    it('keeps Date instances as Dates (a JSON copy turns them into strings)', () => {
      const day = new Date(2026, 10, 16);
      const copy = cloneTableFilterValue({ filters: { from: day, range: { from: day, to: null } } });
      expect(copy.filters.from).toEqual(day);
      expect(copy.filters.from instanceof Date).toBeTrue();
      expect(copy.filters.from).not.toBe(day);
      expect(copy.filters.range.from instanceof Date).toBeTrue();
    });

    it('copies nested objects and arrays so edits do not reach the source', () => {
      const source = { filters: { status: ['A'], range: { from: 1, to: 2 } } };
      const copy = cloneTableFilterValue(source);
      copy.filters.status.push('B');
      copy.filters.range.to = 9;
      expect(source.filters).toEqual({ status: ['A'], range: { from: 1, to: 2 } });
    });

    it('keeps undefined values, keeps class instances by reference, and returns {} for nullish input', () => {
      const file = new File(['a'], 'a.txt');
      const copy = cloneTableFilterValue({ a: undefined, file });
      expect('a' in copy).toBeTrue();
      expect(copy.file).toBe(file);
      expect(cloneTableFilterValue(undefined)).toEqual({});
      expect(cloneTableFilterValue(null)).toEqual({});
    });

    it('copies a value that points back to itself without losing its shape', () => {
      const root: Record<string, any> = { id: 'root', children: [] };
      root['children'].push({ id: 'leaf', parent: root });
      const copy = cloneTableFilterValue(root);
      expect(copy).not.toBe(root);
      expect(copy['children'][0].parent).toBe(copy);
      expect(isEmptyTableFilterValue(copy)).toBeFalse();
      expect(sameTableFilterValue(root, copy)).toBeTrue();
      copy['children'][0].id = 'other';
      expect(sameTableFilterValue(root, copy)).toBeFalse();
    });
  });

  describe('sameTableFilterValue', () => {
    it('treats all empty forms as equal, and none of them equal to a value', () => {
      expect(sameTableFilterValue(undefined, '')).toBeTrue();
      expect(sameTableFilterValue({ from: undefined, to: undefined }, null)).toBeTrue();
      expect(sameTableFilterValue([], undefined)).toBeTrue();
      expect(sameTableFilterValue('', 0)).toBeFalse();
      expect(sameTableFilterValue(null, false)).toBeFalse();
    });

    it('accepts a value that points back to itself, such as a tree node with its parent', () => {
      const root: Record<string, unknown> = { id: 'root' };
      const leaf = { parent: root, id: 'leaf' };
      root['self'] = root;
      root['first'] = leaf;
      expect(sameTableFilterValue(leaf, leaf)).toBeTrue();
      expect(sameTableFilterValue(leaf, { parent: root, id: 'other' })).toBeFalse();
    });

    it('compares objects without readable keys, such as files, by reference', () => {
      const file = new File(['a'], 'a.txt');
      expect(isEmptyTableFilterValue(file)).toBeFalse();
      expect(sameTableFilterValue(file, file)).toBeTrue();
      expect(sameTableFilterValue(file, new File(['b'], 'b.txt'))).toBeFalse();
      expect(sameTableFilterValue(file, null)).toBeFalse();
    });

    it('compares arrays in order and objects by key', () => {
      expect(sameTableFilterValue(['a', 'b'], ['a', 'b'])).toBeTrue();
      expect(sameTableFilterValue(['a', 'b'], ['b', 'a'])).toBeFalse();
      expect(sameTableFilterValue(['a'], 'a')).toBeFalse();
      expect(sameTableFilterValue({ from: 1, to: 2 }, { to: 2, from: 1 })).toBeTrue();
      expect(sameTableFilterValue({ from: 1 }, { from: 1, to: 3 })).toBeFalse();
    });

    it('without a type, compares Date by instant (also with ISO text) and ignores the date separator', () => {
      const when = new Date(2026, 0, 2, 10, 30);
      expect(sameTableFilterValue(when, new Date(when.getTime()))).toBeTrue();
      expect(sameTableFilterValue(when, when.toISOString())).toBeTrue();
      expect(sameTableFilterValue(when, new Date(2026, 0, 2))).toBeFalse();
      expect(sameTableFilterValue('2026-01-02', '2026/01/02')).toBeTrue();
      expect(sameTableFilterValue(new Date(Number.NaN), new Date(Number.NaN))).toBeFalse();
    });

    // why: sd-date-range ghi lại Date thành chuỗi ngày khi người dùng chỉ đi qua ô — không được coi là đã đổi.
    it('date and daterange compare the calendar day the control shows', () => {
      const noon = new Date(2026, 0, 2, 12, 15);
      for (const type of ['date', 'daterange'] as const) {
        expect(sameTableFilterValue(noon, '2026/01/02', { type }))
          .withContext(type)
          .toBeTrue();
        expect(sameTableFilterValue({ from: noon, to: new Date(2026, 0, 5, 23, 59) }, { from: '2026/01/02', to: '2026/01/05' }, { type }))
          .withContext(type)
          .toBeTrue();
        expect(sameTableFilterValue({ from: noon, to: null }, { from: '2026/01/03', to: null }, { type }))
          .withContext(type)
          .toBeFalse();
        expect(sameTableFilterValue('2026-01-02', '2026/01/02', { type }))
          .withContext(type)
          .toBeTrue();
      }
    });

    it('datetime compares the instant, whatever form the control wrote', () => {
      const when = new Date(2026, 0, 2, 10, 30);
      expect(sameTableFilterValue(when, '2026/01/02 10:30:00', { type: 'datetime' })).toBeTrue();
      expect(sameTableFilterValue(when, new Date(2026, 0, 2, 10, 31), { type: 'datetime' })).toBeFalse();
      expect(sameTableFilterValue(when, '2026/01/02', { type: 'datetime' })).toBeFalse();
    });

    it('falls back to a plain comparison for text that is not a date', () => {
      expect(sameTableFilterValue('TODAY', 'TODAY', { type: 'date' })).toBeTrue();
      expect(sameTableFilterValue('TODAY', '2026/01/02', { type: 'date' })).toBeFalse();
      expect(sameTableFilterValue('soon', 'later', { type: 'datetime' })).toBeFalse();
    });

    it('follows the configured time zone', () => {
      TestBed.configureTestingModule({ providers: [{ provide: SD_CORE_CONFIGURATION, useValue: { timeZone: 'Asia/Tokyo' } }] });
      const dates = TestBed.inject(SdDateTimeService);
      // 20:00Z ngày 01 là 05:00 ngày 02 ở Tokyo.
      const instant = new Date('2026-01-01T20:00:00.000Z');
      expect(sameTableFilterValue(instant, '2026/01/02', { type: 'date', dates })).toBeTrue();
      expect(sameTableFilterValue(instant, '2026/01/01', { type: 'date', dates })).toBeFalse();
      expect(sameTableFilterValue(instant, '2026/01/02 05:00:00', { type: 'datetime', dates })).toBeTrue();
    });
  });

  describe('sameTableFilterValues', () => {
    it('compares every field of both records with the type of that field', () => {
      const typeOf = (field: string) => (field === 'day' ? 'date' : undefined);
      const left = { day: new Date(2026, 0, 2, 9), name: 'a' };
      expect(sameTableFilterValues(left, { day: '2026/01/02', name: 'a', code: '' }, { typeOf })).toBeTrue();
      expect(sameTableFilterValues(left, { day: '2026/01/02', name: 'b' }, { typeOf })).toBeFalse();
      expect(sameTableFilterValues(left, { day: '2026/01/02', name: 'a', code: 'x' }, { typeOf })).toBeFalse();
      expect(sameTableFilterValues(undefined, { name: '' })).toBeTrue();
    });
  });
});
