import { SdViewTabStoreError, type SdViewTab } from './view-tabs.model';
import { sdLocalViewStore, sdViewsFromSavedFilters, type SdViewTabStorage } from './view-tabs.store';

const KEY = 'spec-orders';
const VIEWS_KEY = `sd-view-tabs:views:${KEY}`;
const QB_KEY = `sd-query-bar:savedFilters:${KEY}`;

const view = (id: string, label: string, extra: Partial<SdViewTab> = {}): SdViewTab => ({
  id,
  label,
  query: { filters: [{ field: 'status', operator: 'EQUAL', data: id }] },
  scope: 'personal',
  ...extra,
});

describe('sd-view-tabs stores', () => {
  afterEach(() => {
    localStorage.removeItem(VIEWS_KEY);
    localStorage.removeItem(QB_KEY);
  });

  describe('sdViewsFromSavedFilters', () => {
    it('[VTB-U-21] reads the saved filters of sd-query-bar as personal views with a qb: id, and leaves the key as it was', () => {
      const raw = JSON.stringify([
        { id: 'a1', name: 'Hà Nội', query: { filters: [{ field: 'city', operator: 'EQUAL', data: 'HN' }], logic: 'OR', search: 'x' } },
        {
          id: 'a2',
          name: 'Từ 01/11',
          query: { filters: [{ field: 'due', operator: 'GREATER_OR_EQUAL', data: new Date('2026-11-01T00:00:00.000Z') }] },
        },
        { name: 'no id', query: { filters: [] } },
      ]);
      localStorage.setItem(QB_KEY, raw);
      const views = sdViewsFromSavedFilters(KEY);
      expect(views.map(item => [item.id, item.label, item.scope])).toEqual([
        ['qb:a1', 'Hà Nội', 'personal'],
        ['qb:a2', 'Từ 01/11', 'personal'],
      ]);
      expect(views[0].query).toEqual({ filters: [{ field: 'city', operator: 'EQUAL', data: 'HN' }], logic: 'OR', search: 'x' });
      expect((views[1].query.filters[0] as { data: unknown }).data).toEqual(new Date('2026-11-01T00:00:00.000Z'));
      expect(localStorage.getItem(QB_KEY)).toBe(raw);
    });

    it('[VTB-U-22] returns [] for broken JSON, a non-array or a missing key, without throwing', () => {
      localStorage.setItem(QB_KEY, '{broken');
      expect(() => sdViewsFromSavedFilters(KEY)).not.toThrow();
      expect(sdViewsFromSavedFilters(KEY)).toEqual([]);
      localStorage.setItem(QB_KEY, '{"id":"x"}');
      expect(sdViewsFromSavedFilters(KEY)).toEqual([]);
      localStorage.removeItem(QB_KEY);
      expect(sdViewsFromSavedFilters(KEY)).toEqual([]);
    });
  });

  describe('sdLocalViewStore', () => {
    it('[VTB-U-23] saves, lists and removes views across IndexedDB transactions', async () => {
      const key = `${KEY}-indexed-db`;
      const store = sdLocalViewStore();
      await store.save(key, view('a', 'Đơn gấp'));
      await store.save(key, view('b', 'Kho Bắc', { default: true }));
      expect((await sdLocalViewStore().list(key)).map(item => item.label)).toEqual(['Đơn gấp', 'Kho Bắc']);

      // Replacing keeps the place; a new default clears the old one.
      await store.save(key, view('a', 'Đơn gấp hôm nay', { default: true }));
      const listed = await store.list(key);
      expect(listed.map(item => [item.id, item.label, !!item.default])).toEqual([
        ['a', 'Đơn gấp hôm nay', true],
        ['b', 'Kho Bắc', false],
      ]);

      await store.remove(key, 'a');
      expect((await store.list(key)).map(item => item.id)).toEqual(['b']);
      expect(await store.list('another-key')).toEqual([]);
    });

    it('imports legacy data on the first write and keeps a migrated empty list after deleting the last view', async () => {
      const due = new Date('2026-11-01T00:00:00.000Z');
      const legacy = view('old', 'Kho Bắc', { query: { filters: [{ field: 'due', operator: 'GREATER_OR_EQUAL', data: due }] } });
      const store = sdLocalViewStore();
      const key = `${KEY}-migration`;
      const legacyKey = `${VIEWS_KEY}-migration`;
      localStorage.setItem(legacyKey, JSON.stringify([legacy]));
      try {
        expect(await store.list(key)).toEqual([legacy]);
        await expectAsync(store.save(key, view('duplicate', ' kho bắc '))).toBeRejectedWith(
          jasmine.objectContaining({ code: 'name-taken' })
        );
        await store.save(key, view('new', 'Kho Nam'));
        expect((await sdLocalViewStore().list(key))[0]).toEqual(legacy);
        await store.remove(key, 'old');
        await store.remove(key, 'new');
        expect(await sdLocalViewStore().list(key)).toEqual([]);
        expect(localStorage.getItem(legacyKey)).toBe(JSON.stringify([legacy]));
      } finally {
        localStorage.removeItem(legacyKey);
      }
    });

    it('[VTB-U-23] does not touch localStorage without a browser storage (server render)', async () => {
      const getItem = spyOn(localStorage, 'getItem').and.callThrough();
      const setItem = spyOn(localStorage, 'setItem').and.callThrough();
      const store = sdLocalViewStore({ storage: () => null });
      expect(await store.list(KEY)).toEqual([]);
      await expectAsync(store.save(KEY, view('a', 'Đơn gấp'))).toBeRejectedWith(jasmine.objectContaining({ code: 'unknown' }));
      await expectAsync(store.remove(KEY, 'a')).toBeRejectedWith(jasmine.objectContaining({ code: 'unknown' }));
      expect(getItem).not.toHaveBeenCalled();
      expect(setItem).not.toHaveBeenCalled();
    });

    it('reads broken JSON as an empty list and drops invalid entries', async () => {
      localStorage.setItem(VIEWS_KEY, 'not json');
      const store = sdLocalViewStore();
      expect(await store.list(KEY)).toEqual([]);
      localStorage.setItem(VIEWS_KEY, JSON.stringify([view('a', 'A'), { id: 'x' }, { ...view('s', 'S'), scope: 'system' }]));
      expect((await store.list(KEY)).map(item => item.id)).toEqual(['a']);
    });

    it('rejects when the storage refuses the write', async () => {
      const storage: SdViewTabStorage = {
        getItem: () => null,
        setItem: () => {
          throw new Error('QuotaExceededError');
        },
      };
      await expectAsync(sdLocalViewStore({ storage: () => storage }).save(KEY, view('a', 'A'))).toBeRejected();
    });
  });

  it('SdViewTabStoreError carries its code', () => {
    const error = new SdViewTabStoreError('name-taken');
    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe('name-taken');
    expect(error.name).toBe('SdViewTabStoreError');
  });
});
