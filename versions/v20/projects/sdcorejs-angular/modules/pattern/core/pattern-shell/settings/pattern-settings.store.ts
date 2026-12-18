import { inject, Injectable, signal } from '@angular/core';
import { PatternMockApiState } from '../../mock-api/mock-api.state';
import { readSessionValue, writeSessionValue } from '../../session-state';

/** Settings of `/pattern/order` (doc 08 "Tuỳ chỉnh hiển thị"): the parts of `sd-page-list` + `sd-table` to show. */
export interface PatternOrderSettings {
  /** Status tabs in `sdSubheader`. */
  readonly tabs: boolean;
  /** Score cards above the table. */
  readonly score: boolean;
  /** Keyword box of the search bar (off: `search.hideKeyword`). */
  readonly keyword: boolean;
  /** "Kho xuất" dropdown of the search bar (`search.filters`). */
  readonly warehouse: boolean;
  /** Filter row under the columns (`hideInlineFilter: false`). */
  readonly inlineFilter: boolean;
  /** `hideInlineFilter: 'auto'`: hide the filter row while there are at most 10 rows. */
  readonly autoHide: boolean;
  /** The other filters of the search bar: fields without a column (`search.filters`). */
  readonly moreFilters: boolean;
  /** `filter.applyOn`: `'search'` adds the search button to the search bar. */
  readonly applyOn: 'commit' | 'search';
  /** `selector.visible`. */
  readonly selector: boolean;
  /** `reload.visible`, `export`, `config.visible`. */
  readonly footerButtons: boolean;
  /** Records the mock API serves (the first N of the seed). */
  readonly records: 0 | 3 | 20 | 128;
  /** `paginate.pageSize`. */
  readonly pageSize: 10 | 20 | 50;
  /** Read state the mock API forces on the list request. */
  readonly read: 'normal' | 'loading' | 'error';
  /** `sd-page-list` `autoCompact`. */
  readonly autoCompact: boolean;
  /** `sd-page-list` `detail`. */
  readonly detail: 'drawer' | 'page';
}

export const PATTERN_ORDER_SETTINGS_DEFAULTS: PatternOrderSettings = {
  tabs: false,
  score: false,
  keyword: true,
  warehouse: true,
  inlineFilter: true,
  autoHide: false,
  moreFilters: false,
  applyOn: 'commit',
  selector: false,
  footerButtons: true,
  records: 128,
  pageSize: 20,
  read: 'normal',
  autoCompact: true,
  detail: 'drawer',
};

const STORAGE_KEY = 'sd-pattern.order.settings';

/** Keys of settings kept before the search bar replaced the quick search and the external filters of sd-table. */
const LEGACY_KEYS = ['quickSearch', 'externalFilter', 'manualFilter', 'externalFilterCollapsed', 'externalFilterPerRow'] as const;

/**
 * Settings kept by an older build, or carried by an old link. `quickSearch` reads as `keyword`, and switched off it also
 * takes the "Kho xuất" dropdown away, as it did then; `externalFilter` reads as `moreFilters`; `manualFilter` as `applyOn`
 * (`true`: `'search'`, `false`: `'commit'`). A current key wins over an old one, and the keys of options that no longer
 * exist are dropped. Anything but an object gives no settings.
 */
function upgrade(value: unknown): Partial<PatternOrderSettings> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const next: Record<string, unknown> = { ...value };
  // why: `false` is mapped too, so an old `?cfg=` link still overrides what the tab kept.
  if (typeof next['manualFilter'] === 'boolean') next['applyOn'] ??= next['manualFilter'] ? 'search' : 'commit';
  if (typeof next['externalFilter'] === 'boolean') next['moreFilters'] ??= next['externalFilter'];
  if (typeof next['quickSearch'] === 'boolean' && next['keyword'] === undefined) {
    next['keyword'] = next['quickSearch'];
    if (!next['quickSearch']) next['warehouse'] = false;
  }
  for (const key of LEGACY_KEYS) delete next[key];
  return next as Partial<PatternOrderSettings>;
}

/** `?cfg=<json>` of the page URL, so a link (or an e2e test) opens the screen with given settings. */
function fromUrl(): Partial<PatternOrderSettings> {
  try {
    const raw = new URLSearchParams(globalThis.location?.search ?? '').get('cfg');
    return raw ? upgrade(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

/**
 * State of the "Tuỳ chỉnh hiển thị" drawer, kept for the browser tab. Only `/pattern` has it: the order list reads it
 * to build its table option, the way a real screen would hard-code one choice.
 */
@Injectable()
export class PatternSettingsStore {
  readonly #mock = inject(PatternMockApiState, { optional: true });
  readonly #settings = signal<PatternOrderSettings>({
    ...PATTERN_ORDER_SETTINGS_DEFAULTS,
    ...upgrade(readSessionValue<unknown>(STORAGE_KEY, {})),
    ...fromUrl(),
  });
  readonly settings = this.#settings.asReadonly();
  /** The drawer is open (its button looks active). */
  readonly open = signal(false);

  constructor() {
    // why: synchronously, before the first list request of the screen reads the mock API.
    this.#applyReadOverride();
  }

  set<K extends keyof PatternOrderSettings>(key: K, value: PatternOrderSettings[K]): void {
    this.#settings.update(settings => ({ ...settings, [key]: value }));
    writeSessionValue(STORAGE_KEY, this.#settings());
    this.#applyReadOverride();
  }

  /** "Mặc định": every setting back to its default. */
  reset(): void {
    this.#settings.set(PATTERN_ORDER_SETTINGS_DEFAULTS);
    writeSessionValue(STORAGE_KEY, undefined);
    this.#applyReadOverride();
  }

  /** "Số bản ghi" and "Trạng thái đọc" act on the mock API, not on the screen. */
  #applyReadOverride(): void {
    const { records, read } = this.#settings();
    this.#mock?.setReadOverride('orders', records === 128 && read === 'normal' ? undefined : { limit: records, mode: read });
  }
}
