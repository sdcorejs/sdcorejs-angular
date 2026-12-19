import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { MatTooltip } from '@angular/material/tooltip';
import { Utilities } from '@sdcorejs/utils/fns';
import { SdButton, SdButtonItem, SdButtonItemDivider } from '@sdcorejs/angular/components/button';
import type { SdQuery } from '@sdcorejs/angular/components/query-bar';
import { I18nService, SdTranslatePipe } from '@sdcorejs/angular/i18n';
import { SdIcon } from '@sdcorejs/angular/modules/icon';
import { SdConfirmService } from '@sdcorejs/angular/services/confirm';
import { ɵsdQueryParamState } from '@sdcorejs/angular/services/query-params';
import { SdNotifyService } from '@sdcorejs/angular/services/notify';
import { ɵSdViewTabCountQueue } from './view-tabs.count-queue';
import { ɵsdViewTabsCompactCount, ɵsdViewTabsFullCount } from './view-tabs.format';
import {
  SdViewTab,
  SdViewTabCount,
  SdViewTabCountFn,
  SdViewTabShareScope,
  SdViewTabStore,
  SdViewTabStoreErrorEvent,
  SdViewTabsAppearance,
  SdViewTabsDensity,
} from './view-tabs.model';
import { ɵsdViewTabsSplit } from './view-tabs.overflow';
import { ɵsdViewQueryKey, sdViewQueryEquals } from './view-tabs.query';
import { ɵSdViewTabDraft, ɵSdViewTabSaveResult, ɵSdViewTabsSaveDialog } from './view-tabs-save-dialog.component';
import { sdLocalViewStore } from './view-tabs.store';

type ListState = 'idle' | 'loading' | 'ready' | 'error';

interface ViewStoreScope<T> {
  readonly store: SdViewTabStore<T>;
  readonly key: string | undefined;
}

/** One tab as the template renders it. */
interface ViewTabItem<T> {
  readonly view: SdViewTab<T>;
  /** `encodeURIComponent(id)` for `data-autoid`. */
  readonly token: string;
  readonly domId: string;
  readonly selected: boolean;
  readonly disabled: boolean;
  /** Rename, delete and "Save" over it: a personal view with a store key. */
  readonly editable: boolean;
  readonly icon: string | null;
  readonly countState: 'number' | 'loading' | 'error' | null;
  readonly countText: string;
  /** "{label}, {count}" (or loading / error): the text of a "More (n)" menu item. */
  readonly countLabel: string;
  /** Accessible name of the tab: `countLabel`, plus the scope of a personal or shared view. */
  readonly ariaLabel: string;
}

interface CountEntry {
  /** `ɵsdViewQueryKey` of the view the count belongs to. */
  readonly key: string;
  readonly value: SdViewTabCount;
}

interface RenameState {
  readonly id: string;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Under this host width the strip scrolls and the save actions fold into one "⋮" menu. */
const NARROW_WIDTH = 600;
/** Chevron and padding of the "More (n)" text button, added to its measured text. */
const MORE_CHROME = 44;
const SCOPE_ICONS: Readonly<Record<string, string | null>> = { system: null, personal: 'person', shared: 'group' };

const toMaxVisible = (value: unknown): number => {
  const parsed = numberAttribute(value, 6);
  return parsed >= 1 ? Math.floor(parsed) : 1;
};

/**
 * Saved views above a list: a manual-activation tablist where each tab is a query with its record count. System views
 * come from code; personal and shared views come from a `SdViewTabStore`. The component never filters: opening a view
 * emits `sdChange` and the application applies `view.query` to its table.
 */
@Component({
  selector: 'sd-view-tabs',
  standalone: true,
  imports: [SdButton, SdButtonItem, SdButtonItemDivider, SdIcon, MatTooltip, SdTranslatePipe, ɵSdViewTabsSaveDialog],
  templateUrl: './view-tabs.component.html',
  styleUrl: './view-tabs.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SdViewTabs<T = unknown> {
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #injector = inject(Injector);
  readonly #i18n = inject(I18nService);
  readonly #confirm = inject(SdConfirmService);
  readonly #notify = inject(SdNotifyService);
  readonly #defaultStore = sdLocalViewStore<T>();
  readonly #uid = `sd-view-tabs-${Utilities.generateUuid()}`;

  /** System views declared in code, shown first and in this order. */
  readonly views = input.required<readonly SdViewTab<T>[]>();
  /** Id of the open view. Two-way. When it matches no view, the default view opens (see `sdChange`). */
  readonly selectedId = model<string | null>(null);
  /** Query the table shows now; differs from the open view → "Filters changed". */
  readonly current = input<SdQuery<T> | null, SdQuery<T> | null | undefined>(null, { transform: value => value ?? null });
  /** Counts the application loads itself, by view id. Wins over `count`. */
  readonly counts = input<Readonly<Record<string, SdViewTabCount>> | undefined>(undefined);
  /** Counts one view; called for every view, at most 3 at a time. */
  readonly count = input<SdViewTabCountFn<T> | undefined>(undefined);
  /** Store of the user's views. Default: `sdLocalViewStore()`. */
  readonly store = input<SdViewTabStore<T> | undefined, SdViewTabStore<T> | null | undefined>(undefined, {
    transform: value => value ?? undefined,
  });
  /** Key of the user's views in the store. Without it there are no personal views and nothing to save. */
  readonly storeKey = input<string | undefined, string | null | undefined>(undefined, { transform: value => value || undefined });
  /** Audiences offered by "Who can see it" in the save dialog. Empty: only "Only me". */
  readonly shareScopes = input<readonly SdViewTabShareScope[], readonly SdViewTabShareScope[] | null | undefined>([], {
    transform: value => value ?? [],
  });
  /** Tabs shown before "More (n)". The open tab is always shown. */
  readonly maxVisible = input<number, unknown>(6, { transform: toMaxVisible });
  readonly appearance = input<SdViewTabsAppearance, SdViewTabsAppearance | null | undefined>('underline', {
    transform: value => (value === 'pill' ? 'pill' : 'underline'),
  });
  readonly density = input<SdViewTabsDensity, SdViewTabsDensity | null | undefined>('default', {
    transform: value => (value === 'compact' ? 'compact' : 'default'),
  });
  /** `id` of the content the views filter (the table); set as `aria-controls` of the open tab. */
  readonly controls = input<string | undefined, string | null | undefined>(undefined, { transform: value => value || undefined });
  /** Accessible name of the tablist. */
  readonly ariaLabel = input<string | null, string | null | undefined>(null, { transform: value => value ?? null });
  readonly autoId = input<string | null, string | null | undefined>(null, { transform: value => value ?? null });
  /**
   * Writes the open view's id to the query param `view-<autoId>` and opens that view again when the link is opened.
   * Needs `autoId`.
   */
  readonly syncQueryParams = input(false, { transform: booleanAttribute });

  /** The view the user just opened, or the default view opened because `selectedId` matched none. Once per opening. */
  readonly sdChange = output<SdViewTab<T>>();
  /** A view stored through "Save", "Save as new…", rename or undo. */
  readonly sdSaved = output<SdViewTab<T>>();
  /** Id of a deleted view. */
  readonly sdRemoved = output<string>();
  readonly sdStoreError = output<SdViewTabStoreErrorEvent>();

  protected readonly dialog = viewChild.required(ɵSdViewTabsSaveDialog);
  protected readonly tabsArea = viewChild.required<ElementRef<HTMLElement>>('tabsArea');
  protected readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
  protected readonly measure = viewChild.required<ElementRef<HTMLElement>>('measure');

  // ---- user views -------------------------------------------------------------------------------------------------
  readonly #stored = signal<readonly SdViewTab<T>[]>([]);
  readonly #listState = signal<ListState>('idle');
  #listController?: AbortController;
  readonly #storeScope = computed<ViewStoreScope<T>>(() => ({
    store: this.store() ?? this.#defaultStore,
    key: this.storeKey(),
  }));
  readonly #listScope = signal<ViewStoreScope<T> | undefined>(undefined);
  #draftScope: ViewStoreScope<T> | undefined;

  /** System views, then the user's views (a stored view with the id of a system view is left out). */
  protected readonly allViews = computed<readonly SdViewTab<T>[]>(() => {
    const system = this.views() ?? [];
    if (!this.#isCurrentScope(this.#listScope())) return system;
    const ids = new Set(system.map(view => view.id));
    return [...system, ...this.#stored().filter(view => !ids.has(view.id))];
  });
  readonly #byId = computed(() => new Map(this.allViews().map(view => [view.id, view])));
  readonly #fallback = computed<SdViewTab<T> | null>(() => {
    const views = this.allViews().filter(view => !view.disabled);
    return (
      views.find(view => view.scope !== 'system' && view.default) ??
      views.find(view => view.scope === 'system' && view.default) ??
      views[0] ??
      this.allViews()[0] ??
      null
    );
  });
  /** The open view: `selectedId`, else the default view once the user's views are known. */
  protected readonly selectedView = computed<SdViewTab<T> | null>(() => {
    const id = this.selectedId();
    const match = id === null ? undefined : this.#byId().get(id);
    if (match) return match;
    return this.#listState() === 'loading' ? null : this.#fallback();
  });

  // ---- counts -----------------------------------------------------------------------------------------------------
  readonly #fetched = signal<ReadonlyMap<string, CountEntry>>(new Map());
  readonly #queue = new ɵSdViewTabCountQueue((id, value) => this.#onCount(id, value));
  readonly #resolvedCounts = computed<Readonly<Record<string, SdViewTabCount>>>(() => {
    const given = this.counts();
    if (given) return given;
    const out: Record<string, SdViewTabCount> = {};
    for (const [id, entry] of this.#fetched()) out[id] = entry.value;
    return out;
  });
  readonly #lastNumbers = new Map<string, number>();
  readonly #pendingAnnouncement = new Map<string, number>();
  #announceTimer: ReturnType<typeof setTimeout> | null = null;
  /** Text of the polite live region: count changes, at most once a second. */
  protected readonly announcement = signal('');

  // ---- layout -----------------------------------------------------------------------------------------------------
  protected readonly narrow = signal(false);
  readonly #widths = signal<ReadonlyMap<string, number> | null>(null);
  readonly #available = signal<number | null>(null);
  readonly #moreWidth = signal(0);
  #frame = 0;
  /** Tab the arrow keys moved to; the tab stop while focus is in the tablist. */
  readonly #focusId = signal<string | null>(null);
  protected readonly renaming = signal<RenameState | null>(null);
  protected readonly renameValue = signal('');
  protected readonly renameInvalid = signal(false);

  protected readonly rootAutoId = computed(() => {
    const autoId = this.autoId();
    return autoId ? `components-view-tabs-${autoId}` : null;
  });

  protected readonly items = computed<readonly ViewTabItem<T>[]>(() => {
    const locale = this.#i18n.locale();
    const counts = this.#resolvedCounts();
    const selectedId = this.selectedView()?.id ?? null;
    const key = this.storeKey();
    return this.allViews().map((view, index) => {
      const count = counts[view.id];
      const countState = typeof count === 'number' ? 'number' : count === 'loading' || count === 'error' ? count : null;
      const label = view.label;
      let countLabel = label;
      if (countState === 'number') {
        countLabel = this.#i18n.t('core.component.view-tabs.count.label', { label, count: ɵsdViewTabsFullCount(count as number, locale) });
      } else if (countState === 'loading') {
        countLabel = this.#i18n.t('core.component.view-tabs.count.loading', { label });
      } else if (countState === 'error') {
        countLabel = this.#i18n.t('core.component.view-tabs.count.error', { label });
      }
      const ariaLabel =
        view.scope === 'personal' || view.scope === 'shared'
          ? `${countLabel}, ${this.#i18n.t(`core.component.view-tabs.scope.${view.scope}`)}`
          : countLabel;
      return {
        view,
        token: encodeURIComponent(view.id),
        domId: `${this.#uid}-tab-${index}`,
        selected: view.id === selectedId,
        disabled: !!view.disabled,
        editable: !!key && view.scope === 'personal' && !view.disabled,
        icon: SCOPE_ICONS[view.scope] ?? null,
        countState,
        countText:
          countState === 'number'
            ? ɵsdViewTabsCompactCount(count as number, locale)
            : countState === 'loading'
              ? '···'
              : countState === 'error'
                ? '!'
                : '',
        countLabel,
        ariaLabel,
      };
    });
  });
  readonly #itemById = computed(() => new Map(this.items().map(item => [item.view.id, item])));
  readonly #split = computed(() =>
    ɵsdViewTabsSplit({
      ids: this.allViews().map(view => view.id),
      selectedId: this.selectedView()?.id ?? null,
      maxVisible: this.maxVisible(),
      widths: this.narrow() ? null : this.#widths(),
      available: this.#available(),
      moreWidth: this.#moreWidth(),
    })
  );
  protected readonly visibleItems = computed(() =>
    this.#split()
      .visible.map(id => this.#itemById().get(id)!)
      .filter(Boolean)
  );
  protected readonly hiddenItems = computed(() =>
    this.#split()
      .hidden.map(id => this.#itemById().get(id)!)
      .filter(Boolean)
  );
  /** Hidden views of more than one scope get a heading per scope in the menu. */
  protected readonly hiddenGroups = computed(() => {
    const groups: { scope: string; title: string; items: ViewTabItem<T>[] }[] = [];
    for (const item of this.hiddenItems()) {
      let group = groups.find(entry => entry.scope === item.view.scope);
      if (!group) {
        group = { scope: item.view.scope, title: this.#i18n.t(`core.component.view-tabs.scope.${item.view.scope}`), items: [] };
        groups.push(group);
      }
      group.items.push(item);
    }
    return groups;
  });
  protected readonly moreLabel = computed(() => this.#i18n.t('core.component.view-tabs.more', { count: this.hiddenItems().length }));
  /** Widest "More (n)" label, measured once for the room it takes. */
  protected readonly moreMeasureLabel = computed(() =>
    this.#i18n.t('core.component.view-tabs.more', { count: Math.max(10, this.allViews().length) })
  );
  protected readonly tabStopId = computed(() => {
    const visible = this.#split().visible;
    const focused = this.#focusId();
    if (focused && visible.includes(focused)) return focused;
    const selected = this.selectedView()?.id;
    if (selected && visible.includes(selected)) return selected;
    return visible[0] ?? null;
  });
  /** DOM id of the open tab, for `aria-labelledby` of the application's `role="tabpanel"`. */
  readonly selectedTabElementId = computed(() => {
    const id = this.selectedView()?.id;
    return id ? (this.#itemById().get(id)?.domId ?? null) : null;
  });

  protected readonly modified = computed(() => {
    const current = this.current();
    const view = this.selectedView();
    return !!current && !!view && !sdViewQueryEquals(current, view.query);
  });
  protected readonly canSave = computed(() => !!this.storeKey());
  protected readonly selectedEditable = computed(() => {
    const id = this.selectedView()?.id;
    return !!id && !!this.#itemById().get(id)?.editable;
  });
  /** "No saved views yet": the user's views loaded and there are none, nothing changed yet. */
  protected readonly showEmpty = computed(() => this.#listState() === 'ready' && !this.#stored().length && !this.modified());
  protected readonly listFailed = computed(() => this.#listState() === 'error');
  protected readonly takenNames = computed(() => this.allViews().map(view => view.label));
  protected readonly measureKey = computed(() =>
    [
      this.density(),
      this.appearance(),
      this.moreMeasureLabel(),
      ...this.items().map(item => `${item.view.id}\u0001${item.view.label}\u0001${item.icon}\u0001${item.countText}`),
    ].join('\u0002')
  );

  constructor() {
    const destroyRef = inject(DestroyRef);

    // Load the user's views whenever the store or the key changes.
    effect(() => {
      const scope = this.#storeScope();
      untracked(() => this.#load(scope));
    });

    const queryState = ɵsdQueryParamState({
      selector: 'sd-view-tabs',
      prefix: 'view',
      enabled: this.syncQueryParams,
      autoId: this.autoId,
      // why: view cá nhân chỉ có sau khi store liệt kê xong; áp link sớm hơn thì view đó bị coi là không tồn tại.
      ready: () => this.#isCurrentScope(this.#listScope()) && this.#listState() !== 'loading' && this.allViews().length > 0,
      state: () => {
        const view = this.selectedView();
        // View mặc định không ghi lên URL: màn ở trạng thái mặc định giữ URL sạch.
        return !view || view.id === this.#fallback()?.id ? null : view.id;
      },
      apply: value => {
        const view = this.#byId().get(value);
        // Link mở như người dùng bấm tab: sdChange báo để bảng áp query của view.
        if (view && !view.disabled) this.open(view);
      },
    });

    // §2: selectedId matches no view → open the default view once the user's views are known.
    effect(() => {
      const views = this.allViews();
      const state = this.#listState();
      const id = this.selectedId();
      if (!this.#isCurrentScope(this.#listScope()) || state === 'loading' || !views.length) return;
      if (id !== null && this.#byId().has(id)) return;
      // why: link mở thẳng một view thì chọn ngay view đó — mở view mặc định trước rồi mới đổi làm sdChange phát hai
      // lần và bảng đọc hai lần (cách sd-table áp state URL trước lần đọc đầu).
      const linkedId = untracked(() => queryState.value());
      const linked = linkedId === null ? undefined : this.#byId().get(linkedId);
      const target = linked && !linked.disabled ? linked : this.#fallback();
      if (!target) return;
      untracked(() => {
        this.selectedId.set(target.id);
        this.sdChange.emit(target);
      });
    });

    // Counts through `count()`: re-run for new or changed views; `counts` wins.
    effect(() => {
      const fn = this.count();
      const views = this.allViews();
      const given = this.counts();
      untracked(() => this.#syncCounts(fn, views, given !== undefined, false));
    });

    effect(() => {
      const counts = this.#resolvedCounts();
      untracked(() => this.#trackCounts(counts));
    });

    // Measure again after a render that changed a tab's text.
    effect(() => {
      void this.measureKey();
      untracked(() => afterNextRender(() => this.#scheduleMeasure(), { injector: this.#injector }));
    });

    // Keep the open tab in sight of a scrolling strip.
    effect(() => {
      const id = this.selectedView()?.id;
      void this.narrow();
      if (!id) return;
      untracked(() => afterNextRender(() => this.#reveal(id), { injector: this.#injector }));
    });

    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.#scheduleMeasure());
      observer.observe(this.#host.nativeElement);
      observer.observe(this.tabsArea().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });

    destroyRef.onDestroy(() => {
      this.#listController?.abort();
      this.#listScope.set(undefined);
      this.#queue.abort();
      if (this.#announceTimer) clearTimeout(this.#announceTimer);
      if (this.#frame && typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(this.#frame);
    });
  }

  // ---- public methods ---------------------------------------------------------------------------------------------

  /** Counts every view again through `count()`. Numbers stay on screen until the new ones arrive. */
  refreshCounts(): void {
    if (this.counts() !== undefined) return;
    this.#syncCounts(this.count(), this.allViews(), false, true);
  }

  /** Opens "Save as new…" for the current query. Does nothing without `storeKey`. */
  openSaveDialog(): void {
    const scope = this.#storeScope();
    if (!scope.key || !this.#isCurrentScope(scope)) return;
    this.#draftScope = scope;
    this.dialog().open();
  }

  /** Lists the user's views again from the store. */
  reloadViews(): void {
    this.#load(this.#storeScope());
  }

  // ---- opening ----------------------------------------------------------------------------------------------------

  protected open(view: SdViewTab<T>): void {
    if (view.disabled) return;
    if (this.selectedView()?.id === view.id) return;
    this.selectedId.set(view.id);
    this.sdChange.emit(view);
  }

  protected openFromMenu(view: SdViewTab<T>): void {
    this.open(view);
    this.#focusTab(view.id);
  }

  protected onTabFocus(id: string): void {
    this.#focusId.set(id);
  }

  protected onListFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (!next || !(event.currentTarget as HTMLElement).contains(next)) this.#focusId.set(null);
  }

  protected onTabKeydown(event: KeyboardEvent, item: ViewTabItem<T>): void {
    const visible = this.visibleItems();
    const index = visible.findIndex(entry => entry.view.id === item.view.id);
    const rtl = getComputedStyle(this.#host.nativeElement).direction === 'rtl';
    let target = -1;
    switch (event.key) {
      case 'ArrowRight':
        target = (index + (rtl ? -1 : 1) + visible.length) % visible.length;
        break;
      case 'ArrowLeft':
        target = (index + (rtl ? 1 : -1) + visible.length) % visible.length;
        break;
      case 'Home':
        target = 0;
        break;
      case 'End':
        target = visible.length - 1;
        break;
      case 'Enter':
      case ' ':
      case 'Spacebar':
        event.preventDefault();
        this.open(item.view);
        return;
      case 'F2':
        if (!item.editable) return;
        event.preventDefault();
        this.startRename(item.view);
        return;
      case 'Delete':
        if (!item.editable) return;
        event.preventDefault();
        void this.remove(item.view);
        return;
      default:
        return;
    }
    event.preventDefault();
    const next = visible[target];
    if (!next) return;
    this.#focusId.set(next.view.id);
    this.#tabElement(next.view.id)?.focus();
  }

  // ---- saving -----------------------------------------------------------------------------------------------------

  /** "Save": stores the current query into the open personal view. */
  protected async saveCurrent(): Promise<void> {
    const view = this.selectedView();
    if (!view || !this.selectedEditable()) return;
    const scope = this.#storeScope();
    const saved = await this.#persist({ ...view, query: this.#currentQuery() });
    if (!this.#isCurrentScope(scope)) return;
    if (saved) this.#notify.success(this.#i18n.t('core.component.view-tabs.saved', { name: saved.label }));
    else this.#notify.error(this.#i18n.t('core.component.view-tabs.save-error', { name: view.label }));
  }

  /** The dialog's save: creates the view, selects it and reports the result for the dialog to show. */
  protected readonly saveDraft = async (draft: ɵSdViewTabDraft): Promise<ɵSdViewTabSaveResult> => {
    const scope = this.#draftScope;
    if (!scope?.key || !this.#isCurrentScope(scope)) return 'error';
    const view: SdViewTab<T> = {
      id: `view-${Utilities.generateUuid()}`,
      label: draft.name,
      query: this.#currentQuery(),
      scope: draft.shareScopeId ? 'shared' : 'personal',
      ...(draft.shareScopeId ? { shareScopeId: draft.shareScopeId } : {}),
      ...(draft.default ? { default: true } : {}),
    };
    let saved: SdViewTab<T>;
    try {
      saved = await scope.store.save(scope.key, view);
    } catch (error) {
      if (!this.#isCurrentScope(scope)) return 'error';
      if ((error as { code?: unknown } | null)?.code === 'name-taken') return 'name-taken';
      this.sdStoreError.emit({ action: 'save', error });
      return 'error';
    }
    if (!this.#isCurrentScope(scope)) return 'error';
    this.#upsert(saved, view.id);
    // The table already shows this query: the new tab is selected without sdChange.
    this.selectedId.set(saved.id);
    this.sdSaved.emit(saved);
    this.#notify.success(this.#i18n.t('core.component.view-tabs.saved', { name: saved.label }));
    return 'saved';
  };

  // ---- rename -----------------------------------------------------------------------------------------------------

  protected startRename(view: SdViewTab<T>): void {
    const item = this.#itemById().get(view.id);
    if (!item?.editable) return;
    const tab = this.#tabElement(view.id);
    if (!tab) return;
    this.renameValue.set(view.label);
    this.renameInvalid.set(false);
    this.renaming.set({
      id: view.id,
      left: tab.offsetLeft,
      top: tab.offsetTop,
      width: Math.max(tab.offsetWidth, 160),
      height: tab.offsetHeight,
    });
    afterNextRender(
      () => {
        const field = this.#host.nativeElement.querySelector<HTMLInputElement>('.sd-view-tabs__rename');
        field?.focus();
        field?.select();
      },
      { injector: this.#injector }
    );
  }

  protected onRenameInput(event: Event): void {
    this.renameValue.set((event.target as HTMLInputElement).value);
    this.renameInvalid.set(false);
  }

  protected onRenameKeydown(event: KeyboardEvent): void {
    event.stopPropagation();
    if (event.key === 'Enter') {
      event.preventDefault();
      void this.commitRename(true);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      const state = this.renaming();
      this.renaming.set(null);
      if (state) this.#focusTab(state.id);
    }
  }

  protected async commitRename(restoreFocus = false): Promise<void> {
    const state = this.renaming();
    if (!state) return;
    const view = this.#byId().get(state.id);
    const name = this.renameValue().trim();
    if (!view || !name || name === view.label) {
      this.renaming.set(null);
      if (restoreFocus) this.#focusTab(state.id);
      return;
    }
    const lower = name.toLocaleLowerCase();
    if (this.allViews().some(other => other.id !== view.id && other.label.trim().toLocaleLowerCase() === lower)) {
      this.renameInvalid.set(true);
      this.#notify.error(this.#i18n.t('core.component.view-tabs.dialog.name-taken', { name }));
      return;
    }
    this.renaming.set(null);
    if (restoreFocus) this.#focusTab(state.id);
    const scope = this.#storeScope();
    const saved = await this.#persist({ ...view, label: name });
    if (this.#isCurrentScope(scope) && !saved) this.#notify.error(this.#i18n.t('core.component.view-tabs.save-error', { name }));
  }

  // ---- delete -----------------------------------------------------------------------------------------------------

  protected async remove(view: SdViewTab<T>): Promise<void> {
    const scope = this.#storeScope();
    if (!scope.key || !this.#itemById().get(view.id)?.editable) return;
    const name = view.label;
    try {
      await this.#confirm.confirm(this.#i18n.t('core.component.view-tabs.delete-confirm', { name }), {
        yesTitle: this.#i18n.t('core.component.view-tabs.delete'),
        noTitle: this.#i18n.t('core.common.cancel'),
        yesButtonColor: 'error',
      });
    } catch {
      // Cancelled: the dialog gives focus back to the tab or the "⋯" button.
      return;
    }
    if (!this.#isCurrentScope(scope)) return;
    const index = this.#stored().findIndex(item => item.id === view.id);
    const wasSelected = this.selectedView()?.id === view.id;
    try {
      await scope.store.remove(scope.key, view.id);
    } catch (error) {
      if (!this.#isCurrentScope(scope)) return;
      this.sdStoreError.emit({ action: 'remove', error });
      this.#notify.error(this.#i18n.t('core.component.view-tabs.delete-error', { name }));
      return;
    }
    if (!this.#isCurrentScope(scope)) return;
    this.#stored.update(list => list.filter(item => item.id !== view.id));
    this.sdRemoved.emit(view.id);
    // An open view that is gone: the fallback effect opens the default view and emits sdChange.
    const focusId = this.#focusId() === view.id || wasSelected ? null : this.#focusId();
    this.#focusId.set(focusId);
    afterNextRender(() => this.#tabElement(this.tabStopId() ?? '')?.focus(), { injector: this.#injector });
    this.#notify.success(this.#i18n.t('core.component.view-tabs.deleted', { name }), {
      duration: 8000,
      actionLabel: this.#i18n.t('core.component.view-tabs.undo'),
      onAction: () => void this.#undo(scope, view, index, wasSelected),
    });
  }

  async #undo(scope: ViewStoreScope<T>, view: SdViewTab<T>, index: number, wasSelected: boolean): Promise<void> {
    if (!scope.key || !this.#isCurrentScope(scope)) return;
    let saved: SdViewTab<T>;
    try {
      saved = await scope.store.save(scope.key, view);
    } catch (error) {
      if (!this.#isCurrentScope(scope)) return;
      this.sdStoreError.emit({ action: 'save', error });
      this.#notify.error(this.#i18n.t('core.component.view-tabs.save-error', { name: view.label }));
      return;
    }
    if (!this.#isCurrentScope(scope)) return;
    this.#upsert(saved, view.id, index);
    this.sdSaved.emit(saved);
    if (wasSelected) this.open(saved);
  }

  // ---- internals --------------------------------------------------------------------------------------------------

  #currentQuery(): SdQuery<T> {
    const query: SdQuery<T> = this.current() ?? this.selectedView()?.query ?? { filters: [] };
    return { ...query, filters: [...(query.filters ?? [])] };
  }

  /** Saves an existing view, replaces it in the list and emits `sdSaved`; `null` on failure (already reported). */
  async #persist(view: SdViewTab<T>): Promise<SdViewTab<T> | null> {
    const scope = this.#storeScope();
    if (!scope.key || !this.#isCurrentScope(scope)) return null;
    try {
      const saved = await scope.store.save(scope.key, view);
      if (!this.#isCurrentScope(scope)) return null;
      this.#upsert(saved, view.id);
      if (saved.id !== view.id && this.selectedId() === view.id) this.selectedId.set(saved.id);
      this.sdSaved.emit(saved);
      return saved;
    } catch (error) {
      if (this.#isCurrentScope(scope)) this.sdStoreError.emit({ action: 'save', error });
      return null;
    }
  }

  #upsert(saved: SdViewTab<T>, previousId: string, index?: number): void {
    this.#stored.update(list => {
      const next = list
        .filter(item => item.id !== saved.id || item.id === previousId)
        .map(item => (saved.default && item.default && item.id !== previousId ? { ...item, default: false } : item));
      const at = next.findIndex(item => item.id === previousId);
      if (at >= 0) next[at] = saved;
      else next.splice(index === undefined || index < 0 ? next.length : Math.min(index, next.length), 0, saved);
      return next;
    });
  }

  #isCurrentScope(scope: ViewStoreScope<T> | undefined): boolean {
    return scope !== undefined && scope === this.#storeScope() && scope === this.#listScope();
  }

  #load(scope: ViewStoreScope<T>): void {
    this.#listController?.abort();
    this.#listController = undefined;
    if (scope !== this.#listScope()) {
      this.#stored.set([]);
      this.#fetched.set(new Map());
      this.renaming.set(null);
      if (this.#draftScope) this.dialog().close();
      this.#draftScope = undefined;
      this.#listScope.set(scope);
    }
    const { store, key } = scope;
    if (!key) {
      this.#listState.set('idle');
      return;
    }
    const controller = new AbortController();
    this.#listController = controller;
    this.#listState.set('loading');
    Promise.resolve()
      .then(() => store.list(key, controller.signal))
      .then(
        views => {
          if (controller.signal.aborted || !this.#isCurrentScope(scope)) return;
          this.#stored.set((Array.isArray(views) ? views : []).filter(view => !!view && typeof view.id === 'string' && !!view.id));
          this.#listState.set('ready');
        },
        error => {
          if (controller.signal.aborted || !this.#isCurrentScope(scope)) return;
          this.#stored.set([]);
          this.#listState.set('error');
          this.sdStoreError.emit({ action: 'list', error });
        }
      );
  }

  #syncCounts(fn: SdViewTabCountFn<T> | undefined, views: readonly SdViewTab<T>[], given: boolean, force: boolean): void {
    this.#queue.abort();
    if (given || !fn) {
      if (this.#fetched().size) this.#fetched.set(new Map());
      return;
    }
    const previous = this.#fetched();
    const next = new Map<string, CountEntry>();
    const jobs: { id: string; run: (signal: AbortSignal) => Promise<number> }[] = [];
    for (const view of views) {
      const key = ɵsdViewQueryKey(view.query);
      const entry = previous.get(view.id);
      const known = entry && entry.key === key && typeof entry.value === 'number';
      next.set(view.id, known ? entry : { key, value: 'loading' });
      if (!known || force) jobs.push({ id: view.id, run: signal => fn(view, signal) });
    }
    this.#fetched.set(next);
    this.#queue.add(jobs);
  }

  #onCount(id: string, value: number | 'error'): void {
    this.#fetched.update(map => {
      const entry = map.get(id);
      if (!entry) return map;
      const next = new Map(map);
      next.set(id, { key: entry.key, value });
      return next;
    });
  }

  #trackCounts(counts: Readonly<Record<string, SdViewTabCount>>): void {
    for (const [id, value] of Object.entries(counts)) {
      if (typeof value !== 'number') continue;
      const previous = this.#lastNumbers.get(id);
      this.#lastNumbers.set(id, value);
      if (previous !== undefined && previous !== value) this.#pendingAnnouncement.set(id, value);
    }
    if (this.#pendingAnnouncement.size && !this.#announceTimer) {
      this.#announceTimer = setTimeout(() => this.#announce(), 1000);
    }
  }

  #announce(): void {
    this.#announceTimer = null;
    const locale = this.#i18n.locale();
    const parts: string[] = [];
    for (const [id, value] of this.#pendingAnnouncement) {
      const view = this.#byId().get(id);
      if (view)
        parts.push(this.#i18n.t('core.component.view-tabs.count.label', { label: view.label, count: ɵsdViewTabsFullCount(value, locale) }));
    }
    this.#pendingAnnouncement.clear();
    if (parts.length) this.announcement.set(parts.join('; '));
  }

  #scheduleMeasure(): void {
    if (this.#frame || typeof requestAnimationFrame === 'undefined') return;
    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0;
      this.#measure();
    });
  }

  /** One pass of reads: host width, room of the strip, every tab width from the hidden mirror. */
  #measure(): void {
    const host = this.#host.nativeElement;
    if (!host.isConnected) return;
    const width = host.getBoundingClientRect().width;
    const narrow = width > 0 && width < NARROW_WIDTH;
    const available = this.tabsArea().nativeElement.clientWidth;
    const widths = new Map<string, number>();
    let moreWidth = 0;
    for (const element of Array.from(this.measure().nativeElement.children) as HTMLElement[]) {
      const id = element.getAttribute('data-measure-id');
      const size = Math.ceil(element.getBoundingClientRect().width);
      if (id !== null) widths.set(id, size);
      else if (element.hasAttribute('data-measure-more')) moreWidth = size + MORE_CHROME;
    }
    if (this.narrow() !== narrow) this.narrow.set(narrow);
    if (this.#available() !== available) this.#available.set(available);
    if (this.#moreWidth() !== moreWidth) this.#moreWidth.set(moreWidth);
    const current = this.#widths();
    if (!current || current.size !== widths.size || [...widths].some(([id, size]) => current.get(id) !== size)) this.#widths.set(widths);
  }

  #tabElement(id: string): HTMLElement | null {
    const domId = this.#itemById().get(id)?.domId;
    return domId ? this.#host.nativeElement.querySelector<HTMLElement>(`[id="${domId}"]`) : null;
  }

  #focusTab(id: string): void {
    afterNextRender(() => this.#tabElement(id)?.focus(), { injector: this.#injector });
  }

  /** Scrolls the strip so the tab is fully in sight. */
  #reveal(id: string): void {
    const tab = this.#tabElement(id);
    const scroller = this.scroller().nativeElement;
    if (!tab) return;
    const box = scroller.getBoundingClientRect();
    const rect = tab.getBoundingClientRect();
    if (rect.left < box.left) scroller.scrollLeft += rect.left - box.left;
    else if (rect.right > box.right) scroller.scrollLeft += rect.right - box.right;
  }
}
