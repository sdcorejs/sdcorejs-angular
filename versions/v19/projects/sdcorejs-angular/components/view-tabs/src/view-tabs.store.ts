import type { SdQuery, SdSavedFilter } from '@sdcorejs/angular/components/query-bar';
import type { SdViewTab, SdViewTabStore } from './view-tabs.model';

/** Storage the local store reads and writes; `null` when there is none (server rendering, blocked storage). */
export type SdViewTabStorage = Pick<Storage, 'getItem' | 'setItem'>;

export interface SdViewTabLocalStoreOption {
  /**
   * Where the views live. Default: `window.localStorage` in a browser, `null` elsewhere. Called on every operation, so
   * a server render never touches `localStorage`.
   */
  storage?: () => SdViewTabStorage | null | undefined;
}

/** `localStorage` key of the views of `key` written by `sdLocalViewStore()`. */
export const ɵsdViewTabsStorageKey = (key: string): string => `sd-view-tabs:views:${key}`;
/** `localStorage` key of the saved filters of `sd-query-bar` (`savedFiltersKey`); unchanged since its first release. */
export const ɵsdQueryBarSavedFiltersKey = (key: string): string => `sd-query-bar:savedFilters:${key}`;

// why: chép luật đọc của query-bar (`saved-filters-storage.ts`, nội bộ). Chỉ đúng định dạng `Date#toJSON` mới đọc lại
// thành `Date`; chuỗi ngày người dùng gõ (`2026-11-09`) giữ là chuỗi.
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const reviveDate = (_: string, value: unknown): unknown => (typeof value === 'string' && ISO_DATE.test(value) ? new Date(value) : value);

/** `window.localStorage` in a browser; `null` on a server or when the browser blocks storage. */
export function ɵsdViewTabsBrowserStorage(): SdViewTabStorage | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

function readArray(storage: SdViewTabStorage | null | undefined, storageKey: string): unknown[] {
  if (!storage) return [];
  let raw: string | null;
  try {
    raw = storage.getItem(storageKey);
  } catch {
    return [];
  }
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw, reviveDate);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const isQuery = (value: unknown): value is SdQuery<unknown> =>
  !!value && typeof value === 'object' && ((value as SdQuery).filters === undefined || Array.isArray((value as SdQuery).filters));

function toQuery<T>(query: SdQuery<T>): SdQuery<T> {
  return {
    filters: Array.isArray(query.filters) ? query.filters : [],
    ...(query.logic ? { logic: query.logic } : {}),
    ...(typeof query.search === 'string' ? { search: query.search } : {}),
  };
}

function isStoredView(value: unknown): value is SdViewTab {
  if (!value || typeof value !== 'object') return false;
  const { id, label, query, scope } = value as Partial<SdViewTab>;
  return typeof id === 'string' && !!id && typeof label === 'string' && isQuery(query) && (scope === 'personal' || scope === 'shared');
}

/**
 * Store that keeps the views of each key in `localStorage` (`sd-view-tabs:views:<key>`), in this browser only. Broken
 * JSON reads as an empty list; on a server, or without storage, `list` is empty and `save` / `remove` keep nothing.
 * Saving a view with `default: true` clears `default` on the other views of the key.
 */
export function sdLocalViewStore<T = unknown>(option?: SdViewTabLocalStoreOption): SdViewTabStore<T> {
  const storageOf = option?.storage ?? ɵsdViewTabsBrowserStorage;
  const read = (key: string): SdViewTab<T>[] =>
    readArray(storageOf(), ɵsdViewTabsStorageKey(key))
      .filter(isStoredView)
      .map(view => ({ ...(view as SdViewTab<T>), query: toQuery((view as SdViewTab<T>).query) }));
  const write = (key: string, views: readonly SdViewTab<T>[]): void => {
    const storage = storageOf();
    if (!storage) return;
    // A full or blocked storage rejects the call; the component shows it as a failed save.
    storage.setItem(ɵsdViewTabsStorageKey(key), JSON.stringify(views));
  };
  return {
    list: async key => read(key),
    save: async (key, view) => {
      const stored: SdViewTab<T> = { ...view, query: toQuery(view.query) };
      const views = read(key).map(item => (stored.default && item.default ? { ...item, default: false } : item));
      const index = views.findIndex(item => item.id === stored.id);
      if (index >= 0) views[index] = stored;
      else views.push(stored);
      write(key, views);
      return stored;
    },
    remove: async (key, id) => {
      const views = read(key);
      const next = views.filter(item => item.id !== id);
      if (next.length !== views.length) write(key, next);
    },
  };
}

const isSavedFilter = (value: unknown): value is SdSavedFilter => {
  if (!value || typeof value !== 'object') return false;
  const { id, name, query } = value as Partial<SdSavedFilter>;
  return typeof id === 'string' && !!id && typeof name === 'string' && isQuery(query);
};

/**
 * Reads the saved filters of `sd-query-bar` (`savedFiltersKey`, stored under `sd-query-bar:savedFilters:<key>`) as
 * personal views with ids prefixed `qb:`. Only reads: the old key is neither written nor removed. Broken JSON or a
 * server render gives `[]`.
 */
export function sdViewsFromSavedFilters<T = unknown>(
  key: string,
  storage: () => SdViewTabStorage | null | undefined = ɵsdViewTabsBrowserStorage
): SdViewTab<T>[] {
  return readArray(storage(), ɵsdQueryBarSavedFiltersKey(key))
    .filter(isSavedFilter)
    .map(filter => ({
      id: `qb:${filter.id}`,
      label: filter.name,
      query: toQuery(filter.query as SdQuery<T>),
      scope: 'personal' as const,
    }));
}
