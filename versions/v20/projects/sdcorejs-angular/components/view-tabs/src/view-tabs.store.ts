import type { SdQuery, SdSavedFilter } from '@sdcorejs/angular/components/query-bar';
import { SdViewTabStoreError, type SdViewTab, type SdViewTabStore } from './view-tabs.model';

/** Storage the local store reads and writes; `null` when there is none (server rendering, blocked storage). */
export type SdViewTabStorage = Pick<Storage, 'getItem' | 'setItem'>;

export interface SdViewTabLocalStoreOption {
  /**
   * Optional storage adapter, called on every operation. Omit it for the transactional browser store.
   * An adapter that is shared across tabs is responsible for its own concurrency guarantees.
   */
  storage?: () => SdViewTabStorage | null | undefined;
}

/** Storage key for the views of `key`, also used to read legacy data from `localStorage`. */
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
  try {
    return parseArray(storage.getItem(storageKey));
  } catch {
    return [];
  }
}

function parseArray(raw: string | null): unknown[] {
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

const VIEW_DATABASE = 'sd-view-tabs';
const VIEW_OBJECT_STORE = 'views';

function viewDatabase(): IDBFactory | undefined {
  return typeof window === 'undefined' ? undefined : window.indexedDB;
}

/** Keep the read and write in one transaction and report success only after commit. */
async function transactViews<R>(
  factory: IDBFactory,
  key: string,
  mode: 'readonly' | 'readwrite',
  apply: (current: string | undefined, write: (next: string) => void) => R
): Promise<R> {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = factory.open(VIEW_DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(VIEW_OBJECT_STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  try {
    return await new Promise<R>((resolve, reject) => {
      const transaction = database.transaction(VIEW_OBJECT_STORE, mode);
      const records = transaction.objectStore(VIEW_OBJECT_STORE);
      const read = records.get(key);
      let result: R;
      let failure: unknown;
      read.onsuccess = () => {
        try {
          result = apply(read.result, next => records.put(next, key));
        } catch (error) {
          failure = error;
          transaction.abort();
        }
      };
      transaction.oncomplete = () => resolve(result);
      transaction.onabort = () => reject(failure ?? transaction.error);
    });
  } finally {
    database.close();
  }
}

/**
 * Browser-local store with atomic IndexedDB writes. Legacy `localStorage` data seeds a key on its first write.
 * Saving a view with `default: true` clears `default` on the other views of the key.
 */
export function sdLocalViewStore<T = unknown>(option?: SdViewTabLocalStoreOption): SdViewTabStore<T> {
  const toViews = (items: unknown[]): SdViewTab<T>[] =>
    items.filter(isStoredView).map(view => ({ ...(view as SdViewTab<T>), query: toQuery((view as SdViewTab<T>).query) }));
  const list = async (key: string): Promise<readonly SdViewTab<T>[]> => {
    const storageKey = ɵsdViewTabsStorageKey(key);
    if (option?.storage) return toViews(readArray(option.storage(), storageKey));
    const factory = viewDatabase();
    const legacy = (): SdViewTab<T>[] => toViews(readArray(ɵsdViewTabsBrowserStorage(), storageKey));
    return factory
      ? transactViews(factory, storageKey, 'readonly', raw => (raw === undefined ? legacy() : toViews(parseArray(raw))))
      : legacy();
  };
  const mutate = async <R>(
    key: string,
    change: (views: SdViewTab<T>[], write: (next: readonly SdViewTab<T>[]) => void) => R
  ): Promise<R> => {
    const storageKey = ɵsdViewTabsStorageKey(key);
    if (option?.storage) {
      const storage = option.storage();
      if (!storage) throw new SdViewTabStoreError('unknown', 'View storage is unavailable.');
      const views = toViews(parseArray(storage.getItem(storageKey)));
      return change(views, next => storage.setItem(storageKey, JSON.stringify(next)));
    }
    const factory = viewDatabase();
    if (!factory) throw new SdViewTabStoreError('unknown', 'View storage is unavailable.');
    return transactViews(factory, storageKey, 'readwrite', (raw, write) => {
      const views = toViews(parseArray(raw ?? ɵsdViewTabsBrowserStorage()?.getItem(storageKey) ?? null));
      return change(views, next => write(JSON.stringify(next)));
    });
  };
  return {
    list,
    save: (key, view) =>
      mutate(key, (current, write) => {
        const name = view.label.trim().toLocaleLowerCase();
        if (current.some(item => item.id !== view.id && item.label.trim().toLocaleLowerCase() === name)) {
          throw new SdViewTabStoreError('name-taken');
        }
        const stored: SdViewTab<T> = { ...view, query: toQuery(view.query) };
        const views = current.map(item => (stored.default && item.default ? { ...item, default: false } : item));
        const index = views.findIndex(item => item.id === stored.id);
        if (index >= 0) views[index] = stored;
        else views.push(stored);
        write(views);
        return stored;
      }),
    remove: (key, id) =>
      mutate(key, (views, write) => {
        const next = views.filter(item => item.id !== id);
        if (next.length !== views.length) write(next);
      }),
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
