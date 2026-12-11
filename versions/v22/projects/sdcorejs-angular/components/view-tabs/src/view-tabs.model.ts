import type { SdQuery } from '@sdcorejs/angular/components/query-bar';

/** Who a view belongs to. `system` views come from code (`views` input); the others from the store. */
export type SdViewTabScope = 'system' | 'personal' | 'shared';

/** One saved view: a named query shown as a tab above a list. */
export interface SdViewTab<T = unknown> {
  id: string;
  label: string;
  /** Filters, logic and search of the view. The component never filters: it hands the view to `sdChange`. */
  query: SdQuery<T>;
  scope: SdViewTabScope;
  /** Id of the `shareScopes` entry a shared view was saved for. */
  shareScopeId?: string;
  /** Opened when `selectedId` matches no view: the user's default first, then a system default, then the first view. */
  default?: boolean;
  /** The tab cannot be opened; `disabledReason` is its tooltip and description. */
  disabled?: boolean;
  disabledReason?: string;
  /** Free data of the application (owner, version, timestamps); the component keeps it as is. */
  meta?: Record<string, unknown>;
}

/** Count of a tab: a number, still loading, or failed. */
export type SdViewTabCount = number | 'loading' | 'error';

/** Counts the records of one view. The component aborts `signal` when `views` change or it is destroyed. */
export type SdViewTabCountFn<T = unknown> = (view: SdViewTab<T>, signal: AbortSignal) => Promise<number>;

/** An audience a new view can be shared with ("Ai thấy"). The backend still checks the permission when saving. */
export interface SdViewTabShareScope {
  id: string;
  label: string;
}

/**
 * Persistence of the user's views (personal and shared). Write your own for a backend. `sdLocalViewStore()` keeps them
 * in the browser with IndexedDB.
 */
export interface SdViewTabStore<T = unknown> {
  /** Views of `key`, in display order. */
  list(key: string, signal?: AbortSignal): Promise<readonly SdViewTab<T>[]>;
  /**
   * Creates or replaces the view with this id and resolves with the stored view (the store may assign another id).
   * Reject with `SdViewTabStoreError('name-taken')` when the name is already used.
   */
  save(key: string, view: SdViewTab<T>): Promise<SdViewTab<T>>;
  remove(key: string, id: string): Promise<void>;
}

/** Reason a store call failed. `name-taken` is shown at the name field of the save dialog. */
export type SdViewTabStoreErrorCode = 'name-taken' | 'unknown';

/** Error a store rejects with so the component can tell a taken name from any other failure. */
export class SdViewTabStoreError extends Error {
  constructor(
    readonly code: SdViewTabStoreErrorCode,
    message?: string
  ) {
    super(message ?? code);
    this.name = 'SdViewTabStoreError';
  }
}

/** Payload of `sdStoreError`. */
export interface SdViewTabStoreErrorEvent {
  action: 'list' | 'save' | 'remove';
  error: unknown;
}

export type SdViewTabsAppearance = 'underline' | 'pill';
export type SdViewTabsDensity = 'default' | 'compact';
