import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  NgZone,
  afterNextRender,
  computed,
  contentChild,
  effect,
  inject,
  input,
  isDevMode,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Utilities } from '@sdcorejs/utils/fns';
import { SdBadge } from '@sdcorejs/angular/components/badge';
import { SdButton } from '@sdcorejs/angular/components/button';
import { SdDataState } from '@sdcorejs/angular/components/data-state';
import { SdInform } from '@sdcorejs/angular/components/inform';
import { SdCheckbox } from '@sdcorejs/angular/forms/checkbox';
import { SdSegmentedComponent, type SdSegmentedItem, type SdSegmentedModel } from '@sdcorejs/angular/forms/segmented';
import { SdIcon } from '@sdcorejs/angular/modules/icon';
import { I18nService, SdTranslatePipe } from '@sdcorejs/angular/i18n';
import {
  SD_MAP_PANEL_ADAPTER,
  type SdMapPanelAdapter,
  type SdMapPanelContext,
  type SdMapPanelDensity,
  type SdMapPanelDetailTemplateContext,
  type SdMapPanelHandle,
  type SdMapPanelItem,
  type SdMapPanelLayer,
  type SdMapPanelMapState,
  type SdMapPanelMarker,
  type SdMapPanelSelectEvent,
} from './map-panel.model';
import {
  SdMapPanelDetailTemplateDirective,
  SdMapPanelEmptyTemplateDirective,
  SdMapPanelItemTemplateDirective,
} from './map-panel.templates';
import {
  mapPanelAgo,
  mapPanelChipText,
  mapPanelLayerCounts,
  mapPanelMarkers,
  mapPanelNoPositionCount,
  mapPanelPosition,
  mapPanelSameSet,
  mapPanelStaleIds,
  mapPanelTime,
  mapPanelUnique,
  mapPanelVisibleItems,
} from './map-panel.utils';

/** Under this host width the panel shows one area at a time (list or map). */
const NARROW_WIDTH = 900;
/** The stale flags are checked again this often while `staleAfter` is set. */
const STALE_CHECK_MS = 30_000;
const DEFAULT_LIST_WIDTH = 340;

type MapStatus = 'idle' | 'loading' | 'ready' | 'error';
type PanelView = 'list' | 'map';

interface ListEntry<T> {
  readonly item: SdMapPanelItem<T>;
  /** `encodeURIComponent(id)` for the data attribute. */
  readonly token: string;
  readonly chip: string;
  readonly hasPosition: boolean;
  readonly stale: boolean;
  /** "18 phút trước" while stale; `null` otherwise. */
  readonly ago: string | null;
}

interface LayerEntry {
  readonly layer: SdMapPanelLayer;
  readonly label: string;
  readonly checked: boolean;
}

/** A list in sync with a map slot that an application adapter draws; Core ships no map engine and reads no key. */
@Component({
  selector: 'sd-map-panel',
  standalone: true,
  imports: [NgTemplateOutlet, SdBadge, SdButton, SdCheckbox, SdDataState, SdIcon, SdInform, SdSegmentedComponent, SdTranslatePipe],
  templateUrl: './map-panel.component.html',
  styleUrl: './map-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SdMapPanel<T = unknown> {
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #zone = inject(NgZone);
  readonly #injector = inject(Injector);
  readonly #i18n = inject(I18nService);
  readonly #tokenAdapter = inject(SD_MAP_PANEL_ADAPTER, { optional: true });
  readonly id = `sd-map-panel-${Utilities.generateUuid()}`;

  readonly items = input.required<readonly SdMapPanelItem<T>[]>();
  /** Id of the selected item; back to `null` when that item is no longer in `items` (as `sd-kanban`). */
  readonly selectedId = model<string | null>(null);
  /** Wins over `SD_MAP_PANEL_ADAPTER`; `null` / `undefined` fall back to the token. */
  readonly adapter = input<SdMapPanelAdapter | null | undefined>();
  readonly mapState = input<SdMapPanelMapState, SdMapPanelMapState | null | undefined>('auto', {
    transform: value => (value === 'disabled' ? 'disabled' : 'auto'),
  });
  readonly layers = input<readonly SdMapPanelLayer[], readonly SdMapPanelLayer[] | null | undefined>([], {
    transform: value => value ?? [],
  });
  /** Ids of the shown layers; `null` shows every layer. Filters the list and the map. */
  readonly visibleLayers = model<readonly string[] | null>(null);
  /** Milliseconds; an older `updatedAt` marks the position stale. Unset: nothing is stale. */
  readonly staleAfter = input<number | null | undefined>();
  /** Width of the list column in px (wide layout). */
  readonly listWidth = input<number, number | string | null | undefined>(DEFAULT_LIST_WIDTH, {
    transform: value => {
      const width = typeof value === 'string' ? Number.parseFloat(value) : value;
      return typeof width === 'number' && Number.isFinite(width) && width > 0 ? width : DEFAULT_LIST_WIDTH;
    },
  });
  readonly density = input<SdMapPanelDensity, SdMapPanelDensity | null | undefined>('default', {
    transform: value => (value === 'compact' ? 'compact' : 'default'),
  });
  /** Name of the listbox. */
  readonly ariaLabel = input<string | null | undefined>();
  readonly autoId = input<string | null | undefined>();

  /** Click, Enter or Space on an option (`'list'`), or `context.select` of the adapter (`'map'`). */
  readonly sdSelect = output<SdMapPanelSelectEvent<T>>();
  /** `mount` rejected, `context.reportError`, or a handle method threw. */
  readonly sdMapError = output<unknown>();

  protected readonly itemTemplate = contentChild(SdMapPanelItemTemplateDirective<T>);
  protected readonly detailTemplate = contentChild(SdMapPanelDetailTemplateDirective<T>);
  protected readonly emptyTemplate = contentChild(SdMapPanelEmptyTemplateDirective);
  protected readonly slot = viewChild<ElementRef<HTMLElement>>('slot');

  // ---- Data -------------------------------------------------------------------------------------------------------

  readonly #unique = computed(() => mapPanelUnique(this.items()));
  /** "Now" of the stale flags: taken again for new data, and by the 30s check only when a flag or a text changes. */
  readonly #now = linkedSignal<readonly unknown[], number>({
    source: () => [this.#unique(), this.staleAfter()],
    computation: () => Date.now(),
  });
  readonly #staleIds = computed(() => mapPanelStaleIds(this.#unique().items, this.staleAfter(), this.#now()), {
    equal: mapPanelSameSet,
  });
  protected readonly visible = computed(() => mapPanelVisibleItems(this.#unique().items, this.layers(), this.visibleLayers()));
  readonly #markers = computed<readonly SdMapPanelMarker<T>[]>(() => mapPanelMarkers(this.visible(), this.#staleIds()));
  protected readonly entries = computed<readonly ListEntry<T>[]>(() => {
    const stale = this.#staleIds();
    const now = this.#now();
    const locale = this.#i18n.locale();
    return this.visible().map(item => {
      const hasPosition = mapPanelPosition(item.position) !== null;
      const isStale = hasPosition && stale.has(item.id);
      const time = isStale ? mapPanelTime(item.updatedAt) : null;
      return {
        item,
        token: encodeURIComponent(item.id),
        chip: mapPanelChipText(item),
        hasPosition,
        stale: isStale,
        ago: time === null ? null : mapPanelAgo(time, now, locale),
      };
    });
  });
  protected readonly noPositionCount = computed(() => mapPanelNoPositionCount(this.visible()));
  protected readonly markerCount = computed(() => this.#markers().length);
  protected readonly layerEntries = computed<readonly LayerEntry[]>(() => {
    const counts = mapPanelLayerCounts(this.#unique().items, this.layers());
    const visible = this.visibleLayers();
    return this.layers().map(layer => ({
      layer,
      label: `${layer.label} (${counts.get(layer.id) ?? 0})`,
      checked: !visible || visible.includes(layer.id),
    }));
  });
  protected readonly listLabel = computed(() => this.ariaLabel() || this.#i18n.t('core.component.map-panel.view.list'));
  protected readonly mapLabel = computed(() => this.#i18n.t('core.component.map-panel.map-label', { count: this.markerCount() }));

  // ---- Selection --------------------------------------------------------------------------------------------------

  /** The option with `tabindex="0"`: the last focused, else the selected, else the first. */
  readonly #active = signal<string | null>(null);
  protected readonly activeId = computed(() => {
    const entries = this.entries();
    const active = this.#active();
    if (active !== null && entries.some(entry => entry.item.id === active)) return active;
    const selected = this.selectedId();
    if (selected !== null && entries.some(entry => entry.item.id === selected)) return selected;
    return entries[0]?.item.id ?? null;
  });
  /** Esc or the close button hides the card; a new selection shows it again. */
  readonly #detailClosed = linkedSignal<string | null, boolean>({ source: this.selectedId, computation: () => false });
  protected readonly detailItem = computed(() => {
    const id = this.selectedId();
    if (id === null || this.#detailClosed()) return null;
    return this.#unique().items.find(item => item.id === id) ?? null;
  });
  protected readonly detailContext = computed<SdMapPanelDetailTemplateContext<T> | null>(() => {
    const item = this.detailItem();
    return item ? { $implicit: item, item, close: this.#close } : null;
  });
  protected readonly detailEntry = computed(() => {
    const item = this.detailItem();
    if (!item) return null;
    // The selected item may be in a hidden layer: its badges are worked out the same way.
    const hasPosition = mapPanelPosition(item.position) !== null;
    const stale = hasPosition && this.#staleIds().has(item.id);
    const time = stale ? mapPanelTime(item.updatedAt) : null;
    return { hasPosition, stale, ago: time === null ? null : mapPanelAgo(time, this.#now(), this.#i18n.locale()) };
  });
  protected readonly announcement = signal('');
  readonly #close = (): void => this.closeDetail();

  // ---- Layout -----------------------------------------------------------------------------------------------------

  /** Host width from ResizeObserver; `null` without it (SSR, tests), so never narrow. */
  readonly #width = signal<number | null>(null);
  protected readonly narrow = computed(() => {
    const width = this.#width();
    return width !== null && width < NARROW_WIDTH;
  });
  protected readonly view = signal<PanelView>('list');
  protected readonly viewItems = computed<readonly SdSegmentedItem<PanelView>[]>(() => [
    { value: 'list', label: this.#i18n.t('core.component.map-panel.view.list') },
    { value: 'map', label: this.#i18n.t('core.component.map-panel.view.map') },
  ]);

  // ---- Map --------------------------------------------------------------------------------------------------------

  readonly #adapter = computed(() => this.adapter() ?? this.#tokenAdapter ?? null);
  /** `mapState="auto"` with an adapter; otherwise the list takes the whole panel. */
  protected readonly mapEnabled = computed(() => this.mapState() === 'auto' && this.#adapter() !== null);
  protected readonly mapShown = computed(() => this.mapEnabled() && (!this.narrow() || this.view() === 'map'));
  protected readonly listShown = computed(() => !this.mapEnabled() || !this.narrow() || this.view() === 'list');
  protected readonly mapStatus = signal<MapStatus>('idle');

  #handle: SdMapPanelHandle<T> | null = null;
  /** The adapter mounted, being mounted or failed; `null` when none. */
  #mountedAdapter: SdMapPanelAdapter | null = null;
  /** Bumped on every mount and teardown: a late `mount`, `select` or `reportError` of an older one is ignored. */
  #generation = 0;
  #sentMarkers: readonly SdMapPanelMarker<T>[] | null = null;
  /** The id the current handle was last asked to `focus`, so a selection pans once. */
  #panned: string | null = null;
  #hoverId: string | null = null;
  #focusId: string | null = null;
  /** What the current handle was last asked to `highlight`. */
  #highlighted: string | null = null;
  #highlightFrame = 0;
  #resizeFrame = 0;
  #mapHidden = false;
  #destroyed = false;
  readonly #warned = new Set<string>();

  constructor() {
    const host = this.#host.nativeElement;
    // SC: the selected item left the data.
    effect(() => {
      const id = this.selectedId();
      if (id === null) return;
      if (!this.#unique().items.some(item => item.id === id)) untracked(() => this.selectedId.set(null));
    });
    // Lifecycle 1, 5: mount after render once the slot is shown, destroy when the map goes off or the adapter changes.
    effect(() => {
      this.mapEnabled();
      this.#adapter();
      this.mapShown();
      untracked(() => afterNextRender(() => this.#syncMount(), { injector: this.#injector }));
    });
    // Lifecycle 2: the markers again only when the items, the layers or a stale flag change.
    effect(() => {
      this.#markers();
      untracked(() => this.#sendMarkers());
    });
    // Pan to a selection made outside the list (model write, or the selection that waited for the mount).
    effect(() => {
      const id = this.selectedId();
      const ready = this.mapStatus() === 'ready';
      untracked(() => {
        if (id === null) {
          this.#panned = null;
          return;
        }
        if (!ready || id === this.#panned || !this.#hasPosition(id)) return;
        this.#panned = id;
        this.#call(handle => handle.focus(id));
      });
    });
    // Lifecycle 6: the slot shown again (narrow layout) needs a resize.
    effect(() => {
      const shown = this.mapShown();
      untracked(() => {
        if (shown && this.#mapHidden) afterNextRender(() => this.#scheduleResize(), { injector: this.#injector });
        this.#mapHidden = !shown && this.#mountedAdapter !== null;
      });
    });
    // Stale flags: checked every 30s outside the zone; the UI and the adapter only hear of a change.
    effect(onCleanup => {
      const staleAfter = this.staleAfter();
      if (typeof staleAfter !== 'number' || !Number.isFinite(staleAfter)) return;
      const timer = this.#zone.runOutsideAngular(() => setInterval(() => this.#checkStale(), STALE_CHECK_MS));
      onCleanup(() => clearInterval(timer));
    });
    effect(() => {
      if (this.mapState() !== 'auto' || this.#adapter() !== null) return;
      untracked(() =>
        this.#warn('no-adapter', '[sd-map-panel] No adapter: bind [adapter] or provide SD_MAP_PANEL_ADAPTER. The map is off.')
      );
    });
    effect(() => {
      const { items, duplicates } = this.#unique();
      untracked(() => {
        for (const id of duplicates) this.#warn(`duplicate:${id}`, `[sd-map-panel] Duplicate item id "${id}"; the first item is kept.`);
        for (const item of items) {
          if (item.position !== null && item.position !== undefined && !mapPanelPosition(item.position)) {
            this.#warn(`position:${item.id}`, `[sd-map-panel] Item "${item.id}" has an invalid position; it is listed without one.`);
          }
        }
      });
    });
    // The item template renders inside an option, so it must not hold controls; checked in dev mode.
    effect(() => {
      this.entries();
      if (!this.itemTemplate() || this.#warned.has('template') || !isDevMode()) return;
      afterNextRender(() => this.#checkItemTemplate(), { injector: this.#injector });
    });

    const resize =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(entries => {
            for (const entry of entries) {
              const { width, height } = entry.contentRect;
              if (entry.target === host) {
                if (width !== untracked(this.#width)) this.#zone.run(() => this.#width.set(width));
              } else if (width > 0 && height > 0) {
                this.#scheduleResize();
              }
            }
          });
    resize?.observe(host);
    let observedSlot: HTMLElement | undefined;
    effect(() => {
      const slot = this.slot()?.nativeElement;
      if (slot === observedSlot) return;
      if (observedSlot) resize?.unobserve(observedSlot);
      observedSlot = slot;
      if (slot) resize?.observe(slot);
    });

    // Hover never runs change detection: capture listeners outside the zone (mouseenter does not bubble).
    const enter = (event: Event): void => {
      const id = this.#optionId(event.target);
      if (id === null) return;
      this.#hoverId = id;
      this.#scheduleHighlight();
    };
    const leave = (event: Event): void => {
      const id = this.#optionId(event.target);
      if (id === null || this.#hoverId !== id) return;
      this.#hoverId = null;
      this.#scheduleHighlight();
    };
    this.#zone.runOutsideAngular(() => {
      host.addEventListener('mouseenter', enter, true);
      host.addEventListener('mouseleave', leave, true);
    });

    inject(DestroyRef).onDestroy(() => {
      this.#destroyed = true;
      resize?.disconnect();
      host.removeEventListener('mouseenter', enter, true);
      host.removeEventListener('mouseleave', leave, true);
      this.#teardown();
    });
  }

  /** Asks the adapter to fit the markers on screen. */
  fitBounds(): void {
    const ids = this.#markers().map(marker => marker.id);
    this.#call(handle => handle.fitBounds(ids));
  }

  /** Destroys the current handle, if any, and mounts the adapter again. */
  retryMap(): void {
    if (this.#destroyed || !this.mapEnabled()) return;
    const adapter = this.#adapter()!;
    if (!this.slot()) {
      // Not rendered yet (narrow layout, list shown): it mounts when the map is shown.
      this.#teardown();
      this.#mountedAdapter = null;
      this.mapStatus.set('idle');
      return;
    }
    this.#teardown();
    this.#mount(adapter);
  }

  /** Hides the detail card and returns focus to the visible list or view switch. */
  protected closeDetail(): void {
    const card = this.#host.nativeElement.querySelector('.sd-map-panel__detail');
    const document = this.#host.nativeElement.ownerDocument;
    const focusInside = !!card && card.contains(document.activeElement);
    this.#detailClosed.set(true);
    if (!focusInside) return;
    afterNextRender(
      () => {
        if (document.activeElement !== document.body) return;
        if (this.listShown() && (this.#focusOption(this.selectedId()) || this.#focusOption(this.activeId()))) return;
        this.#host.nativeElement.querySelector<HTMLElement>('.sd-map-panel__switch [role="radio"][aria-checked="true"]')?.focus();
      },
      { injector: this.#injector }
    );
  }

  protected select(item: SdMapPanelItem<T>): void {
    this.#active.set(item.id);
    this.selectedId.set(item.id);
    this.#detailClosed.set(false);
    if (this.#handle && this.#hasPosition(item.id)) {
      this.#panned = item.id;
      this.#call(handle => handle.focus(item.id));
    }
    this.sdSelect.emit({ item, source: 'list' });
  }

  protected optionFocus(id: string): void {
    this.#active.set(id);
    this.#focusId = id;
    this.#scheduleHighlight();
  }

  protected optionBlur(id: string): void {
    if (this.#focusId !== id) return;
    this.#focusId = null;
    this.#scheduleHighlight();
  }

  /** Listbox keys: arrows, Home and End move (roving tabindex); Enter and Space select; Esc closes, then clears. */
  protected listKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const entries = this.entries();
    if (!entries.length) return;
    const index = Math.max(
      0,
      entries.findIndex(entry => entry.item.id === this.activeId())
    );
    let next: number;
    switch (event.key) {
      case 'ArrowDown':
        next = Math.min(entries.length - 1, index + 1);
        break;
      case 'ArrowUp':
        next = Math.max(0, index - 1);
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = entries.length - 1;
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.select(entries[index].item);
        return;
      case 'Escape':
        if (this.#escape()) {
          event.preventDefault();
          event.stopPropagation();
        }
        return;
      default:
        return;
    }
    event.preventDefault();
    this.#active.set(entries[next].item.id);
    this.#focusOption(entries[next].item.id);
  }

  protected detailKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    event.stopPropagation();
    this.closeDetail();
  }

  protected changeView(value: SdSegmentedModel<PanelView>): void {
    if (value === 'list' || value === 'map') this.view.set(value);
  }

  protected toggleLayer(id: string, checked: unknown): void {
    const ids = this.layers().map(layer => layer.id);
    const current = this.visibleLayers() ?? ids;
    const shown = new Set(current);
    if (checked === true) shown.add(id);
    else shown.delete(id);
    this.visibleLayers.set(ids.filter(layerId => shown.has(layerId)));
  }

  protected token(id: string): string {
    return encodeURIComponent(id);
  }

  // ---- Adapter ----------------------------------------------------------------------------------------------------

  #syncMount(): void {
    if (this.#destroyed) return;
    // why: ResizeObserver reports after the first layout; a narrow host must not mount a map it does not show yet.
    if (untracked(this.#width) === null && typeof ResizeObserver !== 'undefined') {
      const width = this.#host.nativeElement.getBoundingClientRect().width;
      if (width > 0) this.#width.set(width);
    }
    const adapter = untracked(() => (this.mapEnabled() ? this.#adapter() : null));
    if (adapter === null) {
      if (this.#mountedAdapter === null && !this.#handle) return;
      this.#teardown();
      this.#mountedAdapter = null;
      this.mapStatus.set('idle');
      return;
    }
    if (adapter === this.#mountedAdapter) return;
    // A new adapter: the old one goes now; the new one mounts once its slot is shown.
    this.#teardown();
    this.#mountedAdapter = null;
    this.mapStatus.set('idle');
    if (untracked(this.mapShown)) this.#mount(adapter);
  }

  #mount(adapter: SdMapPanelAdapter): void {
    const host = this.slot()?.nativeElement;
    if (!host) return;
    const generation = ++this.#generation;
    const live = (): boolean => !this.#destroyed && generation === this.#generation;
    this.#mountedAdapter = adapter;
    this.mapStatus.set('loading');
    const context: SdMapPanelContext = {
      select: id => {
        if (live()) this.#zone.run(() => this.#selectFromMap(String(id)));
      },
      reportError: error => {
        if (live()) this.#zone.run(() => this.#fail(error));
      },
    };
    let pending: Promise<SdMapPanelHandle<T>>;
    try {
      pending = this.#zone.runOutsideAngular(() => adapter.mount<T>(host, context));
    } catch (error) {
      this.#fail(error);
      return;
    }
    Promise.resolve(pending).then(
      handle => {
        // Lifecycle 5: a mount that resolves after the panel moved on (destroyed, new adapter, off) is destroyed.
        if (!live()) {
          this.#destroyHandle(handle);
          return;
        }
        this.#zone.run(() => this.#ready(handle));
      },
      error => {
        if (live()) this.#zone.run(() => this.#fail(error));
      }
    );
  }

  #ready(handle: SdMapPanelHandle<T>): void {
    this.#handle = handle;
    this.#sentMarkers = null;
    this.#panned = null;
    this.#highlighted = null;
    this.#sendMarkers();
    if (this.#handle !== handle) return;
    this.mapStatus.set('ready');
    if (this.#hoverId !== null || this.#focusId !== null) this.#scheduleHighlight();
  }

  #sendMarkers(): void {
    const handle = this.#handle;
    if (!handle) return;
    const markers = untracked(this.#markers);
    if (markers === this.#sentMarkers) return;
    this.#sentMarkers = markers;
    this.#call(current => current.setItems(markers));
  }

  #selectFromMap(id: string): void {
    const item = this.#unique().items.find(candidate => candidate.id === id);
    if (!item) return;
    // The user is looking at the marker: no pan, and the focus stays where it is.
    this.#panned = id;
    this.selectedId.set(id);
    this.#detailClosed.set(false);
    this.announcement.set(this.#i18n.t('core.component.map-panel.selected', { title: item.title }));
    this.sdSelect.emit({ item, source: 'map' });
  }

  /** Runs a handle method outside the zone; a throw is a map error, reported after the current change detection. */
  #call(action: (handle: SdMapPanelHandle<T>) => void): void {
    const handle = this.#handle;
    if (!handle) return;
    try {
      this.#zone.runOutsideAngular(() => action(handle));
    } catch (error) {
      const generation = this.#generation;
      // why: #call also runs inside effects; emitting sdMapError there would change the parent after its check.
      void Promise.resolve().then(() => {
        if (!this.#destroyed && generation === this.#generation && this.#handle === handle) this.#zone.run(() => this.#fail(error));
      });
    }
  }

  #fail(error: unknown): void {
    this.#teardown();
    this.mapStatus.set('error');
    this.sdMapError.emit(error);
  }

  #teardown(): void {
    ++this.#generation;
    const handle = this.#handle;
    this.#handle = null;
    this.#sentMarkers = null;
    this.#highlighted = null;
    if (this.#highlightFrame) cancelAnimationFrame(this.#highlightFrame);
    if (this.#resizeFrame) cancelAnimationFrame(this.#resizeFrame);
    this.#highlightFrame = 0;
    this.#resizeFrame = 0;
    if (handle) this.#destroyHandle(handle);
  }

  #destroyHandle(handle: SdMapPanelHandle<T>): void {
    try {
      this.#zone.runOutsideAngular(() => handle.destroy());
    } catch {
      // why: the handle is gone either way; a throwing destroy must not stop the panel's own teardown.
    }
  }

  /** Performance: at most one `highlight` per animation frame, and only when the target changes. */
  #scheduleHighlight(): void {
    if (!this.#handle || this.#highlightFrame) return;
    this.#highlightFrame = this.#zone.runOutsideAngular(() =>
      requestAnimationFrame(() => {
        this.#highlightFrame = 0;
        const target = this.#hoverId ?? this.#focusId;
        if (!this.#handle || target === this.#highlighted) return;
        this.#highlighted = target;
        this.#call(handle => handle.highlight(target));
      })
    );
  }

  /** Lifecycle 6: `resize` once per animation frame. */
  #scheduleResize(): void {
    if (!this.#handle || this.#resizeFrame) return;
    this.#resizeFrame = this.#zone.runOutsideAngular(() =>
      requestAnimationFrame(() => {
        this.#resizeFrame = 0;
        this.#call(handle => handle.resize?.());
      })
    );
  }

  #checkStale(): void {
    if (this.#destroyed) return;
    const now = Date.now();
    const { items } = untracked(this.#unique);
    const staleAfter = untracked(this.staleAfter);
    const next = mapPanelStaleIds(items, staleAfter, now);
    const changed = !mapPanelSameSet(next, untracked(this.#staleIds)) || this.#agoChanged(next, now);
    if (changed) this.#zone.run(() => this.#now.set(now));
  }

  /** Whether "cập nhật {ago}" of a shown stale item would read differently at `now`. */
  #agoChanged(stale: ReadonlySet<string>, now: number): boolean {
    const locale = untracked(this.#i18n.locale);
    return untracked(this.entries).some(entry => {
      if (!entry.stale || !stale.has(entry.item.id)) return false;
      const time = mapPanelTime(entry.item.updatedAt);
      return time !== null && mapPanelAgo(time, now, locale) !== entry.ago;
    });
  }

  #escape(): boolean {
    if (this.detailItem()) {
      this.#detailClosed.set(true);
      return true;
    }
    if (this.selectedId() !== null) {
      this.selectedId.set(null);
      return true;
    }
    return false;
  }

  #focusOption(id: string | null): boolean {
    if (id === null) return false;
    const token = this.token(id);
    const option = Array.from(this.#host.nativeElement.querySelectorAll<HTMLElement>('[data-map-panel-option]')).find(
      element => element.getAttribute('data-map-panel-option') === token
    );
    option?.focus();
    return !!option;
  }

  #optionId(target: EventTarget | null): string | null {
    if (!(target instanceof Element) || !target.hasAttribute('data-map-panel-option')) return null;
    return decodeURIComponent(target.getAttribute('data-map-panel-option')!);
  }

  #hasPosition(id: string): boolean {
    const item = this.#unique().items.find(candidate => candidate.id === id);
    return !!item && mapPanelPosition(item.position) !== null;
  }

  #checkItemTemplate(): void {
    if (this.#warned.has('template')) return;
    const control = this.#host.nativeElement.querySelector(
      '.sd-map-panel__option-content :is(button, a[href], input, select, textarea, [tabindex], [contenteditable="true"])'
    );
    if (control) {
      this.#warn(
        'template',
        '[sd-map-panel] sdMapPanelItemTemplate renders inside a list option; put buttons and links in sdMapPanelDetailTemplate.'
      );
    }
  }

  #warn(key: string, message: string): void {
    if (!isDevMode() || this.#warned.has(key)) return;
    this.#warned.add(key);
    console.warn(message);
  }
}
