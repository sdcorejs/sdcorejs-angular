import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  Injector,
  NgZone,
  afterNextRender,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  isSignal,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subject, firstValueFrom, isObservable, takeUntil } from 'rxjs';
import { SdTranslatePipe } from '@sdcorejs/angular/i18n';
import {
  PdfErrorEvent,
  PdfErrorReason,
  PdfLoadEvent,
  PdfMeta,
  PdfOutlineItem,
  PdfScrollMode,
  PdfSearchResult,
  PdfSearchState,
  PdfSidebarMode,
  PdfSource,
  PdfSourceInput,
  PdfSourceResolver,
  PdfStage,
  PdfZoomMode,
  PreviewTheme,
} from './preview-pdf.types';
import { SdIcon } from '@sdcorejs/angular/modules/icon';
import { SD_PDF_BROWSER_ADAPTER } from './preview-pdf.browser';
import { SD_PDF_PRINT_ADAPTER, SdPdfPrintJob } from './preview-pdf.print';
import {
  SD_PDFJS_LIB,
  SdPdfDocumentProxy,
  SdPdfDocumentSpec,
  SdPdfLoadingTask,
  SdPdfPageProxy,
  SdPdfRawOutlineItem,
  SdPdfReference,
  SdPdfRenderTask,
  SdPdfTextLayer,
  SdPdfViewport,
} from './preview-pdf.pdfjs';
import {
  PDF_HIGHLIGHT_LAYER_CLASS,
  PDF_TEXT_LAYER_CLASS,
  PdfTextMap,
  closePdfTextLayer,
  drawPdfMatch,
  findPdfMatches,
  keepPdfSelectionSteady,
  mapPdfText,
  measurePdfMatch,
  selectedPdfPages,
} from './preview-pdf.text-layer';
import { ɵsdIsCrossOriginHttpUrl, sdIsSafeResourceUrl, sdParseUrl } from '@sdcorejs/angular/utilities/extensions';

export { SD_PDFJS_LIB } from './preview-pdf.pdfjs';
export type { SdPdfJsLib } from './preview-pdf.pdfjs';

let nextPdfPreviewInstanceId = 0;

interface PdfOutlineRow {
  readonly item: PdfOutlineItem;
  readonly level: number;
  readonly parentId: string | null;
}

interface PdfOutlineTraversal {
  nodes: number;
}

interface PdfPageTextScan {
  readonly snapshot: ReadonlyMap<number, string>;
  readonly staged: Map<number, string>;
}

interface PdfSearchRequest {
  readonly token: number;
  readonly doc: SdPdfDocumentProxy;
  readonly expression: RegExp;
  readonly resolve: (resultCount: number) => void;
}

type PdfThumbnailSlotState = 'new' | 'queued' | 'active' | 'released';

interface PdfThumbnailWork {
  readonly loadToken: number;
  cancelled: boolean;
  renderTask: SdPdfRenderTask | null;
  slotState: PdfThumbnailSlotState;
  resumeSlot: ((acquired: boolean) => void) | null;
}

class PdfHeightIndex {
  readonly #gap: number;
  #tree: number[] = [0];
  #values: number[] = [];

  constructor(gap: number) {
    this.#gap = gap;
  }

  reset(heights: readonly number[]): void {
    this.#values = heights.map((height, index) => height + (index < heights.length - 1 ? this.#gap : 0));
    this.#tree = Array.from({ length: this.#values.length + 1 }, () => 0);
    for (let index = 1; index < this.#tree.length; index++) {
      this.#tree[index] += this.#values[index - 1];
      const parent = index + (index & -index);
      if (parent < this.#tree.length) this.#tree[parent] += this.#tree[index];
    }
  }

  updateHeight(index: number, height: number): void {
    if (index < 0 || index >= this.#values.length) return;
    const next = height + (index < this.#values.length - 1 ? this.#gap : 0);
    const delta = next - this.#values[index];
    this.#values[index] = next;
    for (let cursor = index + 1; cursor < this.#tree.length; cursor += cursor & -cursor) this.#tree[cursor] += delta;
  }

  offsetAt(index: number): number {
    let sum = 0;
    for (let cursor = Math.max(0, Math.min(index, this.#values.length)); cursor > 0; cursor -= cursor & -cursor) {
      sum += this.#tree[cursor];
    }
    return sum;
  }

  total(): number {
    return this.offsetAt(this.#values.length);
  }

  indexAt(offset: number): number {
    if (this.#values.length === 0) return 0;
    const bounded = Math.max(0, Math.min(offset, this.total()));
    let index = 0;
    let prefix = 0;
    let bit = 1;
    while (bit * 2 < this.#tree.length) bit *= 2;
    for (; bit > 0; bit >>= 1) {
      const next = index + bit;
      if (next < this.#tree.length && prefix + this.#tree[next] <= bounded) {
        index = next;
        prefix += this.#tree[next];
      }
    }
    return Math.min(index, this.#values.length - 1);
  }
}

/** `wide` from 960px, `medium` from 560px, `narrow` below. Measured on the viewer, not on the window. */
type PdfLayout = 'wide' | 'medium' | 'narrow';

interface PdfAction {
  /** Suffix of the action's autoId. */
  readonly id: string;
  /** Identity in the bar. Differs from `id` when one button switches between two actions. */
  readonly slot?: string;
  readonly icon: string;
  readonly label: string;
  readonly shortcut?: string;
  readonly disabled?: boolean;
  readonly pressed?: boolean;
  /** Keep the menu open after the action, for actions that are used several times in a row. */
  readonly repeatable?: boolean;
  readonly run: () => void;
}

interface PdfPageText {
  readonly doc: SdPdfDocumentProxy;
  readonly pageNumber: number;
  readonly layer: SdPdfTextLayer;
  readonly map: PdfTextMap;
  ready: boolean;
}

type PdfSidebarTabMode = Exclude<PdfSidebarMode, 'none'>;

@Component({
  selector: 'sd-preview-pdf',
  standalone: true,
  imports: [SdIcon, CommonModule, FormsModule, SdTranslatePipe],
  templateUrl: './preview-pdf.component.html',
  styleUrl: './preview-pdf.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // WHY tabindex='0': host phải focusable để @HostListener('keydown') nhận event
  // mà không cần bind document. Mirror the preview-image pattern — consumer
  // (modal/drawer/page) chỉ cần thả component vào DOM.
  host: {
    tabindex: '0',
    class: 'sd-preview-pdf-host',
    // WHY data-theme attribute: SCSS uses :host([data-theme="light"]) to swap
    // CSS custom properties — declarative, devtools-visible, no class-name
    // collision with consumer styling.
    '[attr.data-theme]': 'theme()',
    '[class.sd-preview-pdf-host--fullscreen]': 'isFullscreen()',
  },
})
export class SdPreviewPdf {
  // ==========================================
  // CONSTANTS
  // ==========================================
  // Dải zoom hữu dụng cho viewer PDF. Dưới 25% chữ thành chấm, trên 400% là
  // raster bị pixelated nặng (canvas + DPR vẫn có giới hạn). Trùng dải của
  // preview-image để consumer làm quen với 1 spec duy nhất.
  static readonly MIN_ZOOM = 0.25;
  static readonly MAX_ZOOM = 4;
  static readonly ZOOM_STEP = 0.1;
  static readonly OUTLINE_MAX_DEPTH = 64;
  static readonly OUTLINE_MAX_NODES = 10_000;
  static readonly MAX_SEARCH_RESULTS = 1000;
  static readonly MAX_PAGE_TEXT_CACHE_PAGES = 128;
  static readonly THUMBNAIL_WINDOW_SIZE = 48;
  static readonly THUMBNAIL_ITEM_HEIGHT = 220;
  static readonly MAX_THUMBNAIL_CACHE_ENTRIES = 96;
  private static readonly MAX_CONCURRENT_THUMBNAIL_WORK = 4;
  static readonly MAX_CANVAS_DIMENSION = 8192;
  static readonly MAX_CANVAS_PIXELS = 16_777_216;
  // Selected pages stay mounted so a selection survives scrolling. The cap bounds canvas memory.
  private static readonly MAX_SELECTED_PAGES = 10;
  // Time for a new tab to finish reading its object URL after the document is replaced or destroyed.
  private static readonly TAB_URL_GRACE_MS = 60_000;

  // ==========================================
  // DI
  // ==========================================
  readonly #hostEl = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #destroyRef = inject(DestroyRef);
  readonly #zone = inject(NgZone);
  readonly #injector = inject(Injector);
  readonly #pdfjs = inject(SD_PDFJS_LIB);
  readonly #browser = inject(SD_PDF_BROWSER_ADAPTER);
  readonly #printAdapter = inject(SD_PDF_PRINT_ADAPTER);
  readonly #instanceId = `sd-preview-pdf-${++nextPdfPreviewInstanceId}`;

  // ==========================================
  // VIEW CHILDREN
  // WHY `protected readonly` (not `#private`): Angular's `viewChild()` query
  // function emits a decorator-equivalent metadata that the compiler can't
  // see through ES private fields (NG1053). `protected` keeps them invisible
  // to consumers but accessible to the template.
  // ==========================================
  protected readonly pageCanvasRef = viewChild<ElementRef<HTMLCanvasElement>>('pageCanvas');
  protected readonly stageEl = viewChild<ElementRef<HTMLElement>>('stageRef');
  protected readonly pageInputRef = viewChild<ElementRef<HTMLInputElement>>('pageInput');
  protected readonly menuTriggerRef = viewChild<ElementRef<HTMLButtonElement>>('menuTrigger');
  protected readonly menuRef = viewChild<ElementRef<HTMLElement>>('menu');
  protected readonly searchInputRef = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  protected readonly sidebarContentRef = viewChild<ElementRef<HTMLElement>>('sidebarContent');
  protected readonly outlineItemRefs = viewChildren<ElementRef<HTMLElement>>('outlineItem');
  protected readonly sidebarTabRefs = viewChildren<ElementRef<HTMLButtonElement>>('sidebarTab');
  protected readonly continuousCanvases = viewChildren<ElementRef<HTMLCanvasElement>>('continuousCanvas');
  // Every thumbnail <canvas> in the sidebar — populated when sidebar is open +
  // mode==='thumbnails'. We feed these to the IntersectionObserver below so a
  // thumb only renders when it scrolls into the viewport (lazy fill).
  protected readonly thumbCanvases = viewChildren<ElementRef<HTMLCanvasElement>>('thumbCanvas');

  // ==========================================
  // INPUTS (signal-based, Angular 19 style)
  // ==========================================
  // autoId prefix `preview-pdf-`. Per-element child autoIds derive `${autoId}-{suffix}`.
  readonly autoIdInput = input<string | undefined | null>(undefined, { alias: 'autoId' });
  readonly autoId = computed(() => (this.autoIdInput() ? `components-preview-pdf-${this.autoIdInput()}` : undefined));

  readonly #childAutoId = (suffix: string): string | undefined => {
    return this.autoId() ? `${this.autoId()}-${suffix}` : undefined;
  };

  // Page navigation
  readonly autoIdFirst = computed(() => this.#childAutoId('first'));
  readonly autoIdPrev = computed(() => this.#childAutoId('prev'));
  readonly autoIdNext = computed(() => this.#childAutoId('next'));
  readonly autoIdLast = computed(() => this.#childAutoId('last'));
  readonly autoIdPageInput = computed(() => this.#childAutoId('page-input'));
  // Zoom
  readonly autoIdZoomIn = computed(() => this.#childAutoId('zoom-in'));
  readonly autoIdZoomOut = computed(() => this.#childAutoId('zoom-out'));
  readonly autoIdZoomReadout = computed(() => this.#childAutoId('zoom-readout'));
  // Modes
  readonly autoIdFitPage = computed(() => this.#childAutoId('fit-page'));
  readonly autoIdFitWidth = computed(() => this.#childAutoId('fit-width'));
  readonly autoIdRotate = computed(() => this.#childAutoId('rotate'));
  readonly autoIdScrollMode = computed(() => this.#childAutoId('scroll-mode'));
  // Header actions
  readonly autoIdSearchToggle = computed(() => this.#childAutoId('search'));
  readonly autoIdPrint = computed(() => this.#childAutoId('print'));
  readonly autoIdDownload = computed(() => this.#childAutoId('download'));
  readonly autoIdOpenNewTab = computed(() => this.#childAutoId('open-new-tab'));
  readonly autoIdFullscreen = computed(() => this.#childAutoId('fullscreen'));
  readonly autoIdMore = computed(() => this.#childAutoId('more'));
  readonly autoIdSidebarToggle = computed(() => this.#childAutoId('sidebar-toggle'));
  // Sidebar tabs
  readonly autoIdTabThumbnails = computed(() => this.#childAutoId('tab-thumbnails'));
  readonly autoIdTabOutline = computed(() => this.#childAutoId('tab-outline'));
  readonly autoIdTabSearch = computed(() => this.#childAutoId('tab-search'));
  readonly sidebarPanelId = computed(() => this.#childAutoId('sidebar-panel') ?? `${this.#instanceId}-sidebar-panel`);
  readonly sidebarRegionId = computed(() => this.#childAutoId('sidebar') ?? `${this.#instanceId}-sidebar`);
  readonly searchBarId = computed(() => this.#childAutoId('searchbar') ?? `${this.#instanceId}-searchbar`);
  protected readonly menuId = computed(() => this.#childAutoId('menu') ?? `${this.#instanceId}-menu`);
  protected readonly autoIdAction = (action: PdfAction): string | undefined => this.#childAutoId(action.id);
  readonly tabThumbnailsId = computed(() => this.#childAutoId('tab-thumbnails') ?? `${this.#instanceId}-tab-thumbnails`);
  readonly tabOutlineId = computed(() => this.#childAutoId('tab-outline') ?? `${this.#instanceId}-tab-outline`);
  readonly tabSearchId = computed(() => this.#childAutoId('tab-search') ?? `${this.#instanceId}-tab-search`);
  readonly sidebarActiveTabId = computed(() => {
    switch (this.#sidebarModeInternal()) {
      case 'outline':
        return this.tabOutlineId();
      case 'search':
        return this.tabSearchId();
      default:
        return this.tabThumbnailsId();
    }
  });
  // Search bar
  readonly autoIdSearchInput = computed(() => this.#childAutoId('search-input'));
  readonly autoIdSearchNext = computed(() => this.#childAutoId('search-next'));
  readonly autoIdSearchPrev = computed(() => this.#childAutoId('search-prev'));
  readonly autoIdSearchCase = computed(() => this.#childAutoId('search-case'));
  readonly autoIdSearchWhole = computed(() => this.#childAutoId('search-whole'));
  readonly autoIdSearchClose = computed(() => this.#childAutoId('search-close'));
  // Retry (error state)
  readonly autoIdRetry = computed(() => this.#childAutoId('retry'));
  // Per-index helpers (thumb + search result)
  readonly autoIdThumb = (i: number): string | undefined => this.#childAutoId(`thumb-${i}`);
  readonly autoIdResult = (i: number): string | undefined => this.#childAutoId(`result-${i}`);

  readonly source = input<PdfSourceInput | null>(null);
  readonly title = input<string | undefined>(undefined);
  readonly startPage = input(1);
  readonly initialZoom = input<PdfZoomMode>('page-width');
  readonly sidebar = input<PdfSidebarMode>('thumbnails');
  readonly sidebarOpen = input(true);
  readonly scrollMode = input<PdfScrollMode>('continuous');
  readonly showToolbar = input(true);
  readonly downloadable = input(true);
  readonly password = input<string | undefined>(undefined);
  readonly httpHeaders = input<Record<string, string> | undefined>(undefined);
  // Theme variant — drives [data-theme] host attribute. Default 'dark'
  // preserves the original visual contract; 'light' flips token set via SCSS.
  readonly theme = input<PreviewTheme>('dark');

  // ==========================================
  // OUTPUTS
  // ==========================================
  readonly close = output<void>();
  readonly loaded = output<PdfLoadEvent>();
  readonly pageChange = output<number>();
  readonly zoomChange = output<number>();
  readonly download = output<{ filename: string }>();
  readonly loadError = output<PdfErrorEvent>();
  // Fired whenever the search term, results, or active index changes — gives
  // the consumer a stable hook for analytics / sticky highlight bars without
  // poking at the internal state signal.
  readonly searchChange = output<{ term: string; total: number; current: number; truncated: boolean }>();

  // ==========================================
  // STATE (signals)
  // ==========================================
  readonly #stage = signal<PdfStage>('empty');
  readonly #pdfDoc = signal<SdPdfDocumentProxy | null>(null);
  readonly #meta = signal<PdfMeta | null>(null);
  readonly #activePage = signal(1);
  readonly #zoom = signal(1);
  readonly #zoomMode = signal<PdfZoomMode>('page-width');
  readonly #rotation = signal(0);
  readonly #sidebarOpenInternal = signal(true);
  readonly #layout = signal<PdfLayout>('wide');
  readonly #menuOpen = signal(false);
  readonly #sidebarModeInternal = signal<PdfSidebarMode>('thumbnails');
  readonly #scrollModeInternal = signal<PdfScrollMode>('continuous');
  readonly #loadProgress = signal({ loaded: 0, total: 0 });
  readonly #loadError = signal<PdfErrorEvent | null>(null);
  // Read signals reactively, but run resolvers only when a document is actually requested.
  readonly #boundSource = computed(() => {
    const source = this.source();
    return isSignal(source) ? source() : source;
  });
  readonly #providedSource = signal<PdfSource | null>(null);
  readonly #resolvedSource = computed(() => {
    const source = this.#boundSource();
    return typeof source === 'function' ? this.#providedSource() : (source ?? null);
  });
  readonly #cancelSource = new Subject<void>();
  protected readonly allowRawDownload = computed(() => typeof this.#boundSource() !== 'function' && !Array.isArray(this.#boundSource()));
  protected readonly retryAttempt = signal(0);
  protected readonly maxRetries = 2;
  #resumePage: number | null = null;

  readonly #isFullscreen = signal(false);
  readonly #filename = signal('document.pdf');
  readonly #fileSize = signal(0);
  readonly #continuousPages = signal<number[]>([]);
  readonly #continuousTopSpacer = signal(0);
  readonly #continuousBottomSpacer = signal(0);
  readonly #continuousHeightVersion = signal(0);
  readonly #thumbnailWindowStart = signal(0);
  readonly #outline = signal<readonly PdfOutlineItem[]>([]);
  readonly #outlineExpanded = signal<ReadonlySet<string>>(new Set<string>());
  readonly #outlineFocusId = signal<string | null>(null);

  // Thumbnail cache: page number → data URL of mini-render. Lazy-populated as
  // the user opens the sidebar / scrolls thumbnails into view.
  readonly #thumbCache = signal<Record<number, string>>({});
  readonly #thumbnailCacheLru = new Map<number, string>();

  // ==========================================
  // SEARCH STATE
  // ==========================================
  // Whether the search bar (between header + body) is visible. Toggled via
  // Ctrl+F, the sidebar tab, or `openSearch()` / `closeSearch()`. Independent
  // from the sidebar's `'search'` tab — the bar can stay open with the
  // sidebar closed (Ctrl+F flow), and the tab can be open without the bar.
  readonly #searchBarOpen = signal(false);
  // Persisted across `clearSearch()` so user toggles don't reset on each new
  // term — mirrors Acrobat / Chrome's "Find in page" behaviour.
  readonly #searchCaseSensitive = signal(false);
  readonly #searchWholeWord = signal(false);
  // Keep the editor text intact while the keyboard replaces a letter after a space.
  protected readonly searchInputValue = signal('');
  readonly #searchResults = signal<PdfSearchResult[]>([]);
  readonly #searchTruncated = signal(false);
  readonly #searchPending = signal(false);
  // The expression that produced `#searchResults`. The term can already be newer while a search runs.
  #resultExpression: RegExp | null = null;
  // -1 sentinel means "no result focused yet" (e.g. right after clearSearch
  // or before the first searchNext). Highlight rendering uses this to skip
  // the `--active` class altogether.
  readonly #searchActiveIndex = signal(-1);
  // Page-text cache: pageNum → fully-joined plain text. We pay the
  // `getTextContent()` cost once per page per document, then reuse across
  // re-runs (e.g. toggling case-sensitive). Cleared on every source change.
  readonly #pageTextCache = new Map<number, string>();
  readonly #pageTextCacheSize = signal(0);
  // Token to abort an in-flight `search()` call when a newer one supersedes it
  // — same pattern as #loadToken / #renderToken upstream.
  #searchToken = 0;
  #searchWorkerActive = false;
  #queuedSearchRequest: PdfSearchRequest | null = null;
  // The IntersectionObserver instance that drives lazy thumb rendering. Lives
  // for the component's lifetime; we just rebind to the latest canvas refs
  // when the sidebar tab switches.
  #thumbObserverCleanup: (() => void) | null = null;
  readonly #pageTexts = new WeakMap<HTMLElement, PdfPageText>();
  readonly #highlightVersion = signal(0);
  // Keep the active hit in view until the user moves on: pages around it can still change height.
  #followActiveHit = false;
  // Pages currently being rendered as thumbs — guards against double work
  // when a thumb scrolls in/out/in rapidly.
  readonly #thumbnailWork = new Map<number, PdfThumbnailWork>();
  readonly #thumbnailWorkCount = signal(0);
  readonly #thumbnailSlotQueue: PdfThumbnailWork[] = [];
  #activeThumbnailSlots = 0;
  readonly #continuousTasks = new Map<number, SdPdfRenderTask>();
  readonly #continuousReservations = new Map<number, { readonly generation: number }>();
  readonly #renderedGeneration = new WeakMap<HTMLCanvasElement, number>();
  readonly #pendingScrollTop = signal<number | null>(null);
  #appliedScrollTop: number | null = null;
  // Where the reader was while the viewer had a size. A hidden stage reports scrollTop 0.
  #readingTop = 0;
  // Hidden since the last layout: stage.scrollTop cannot be trusted until the position is restored.
  #layoutPaused = false;
  #continuousFrame: number | null = null;
  #layoutGeneration = 0;
  #pageHeights: number[] = [];
  // The estimate and rotation behind #pageHeights, so another fit can scale the pages already measured.
  #heightBasis = { estimate: 1, rotation: 0 };
  readonly #heightIndex = new PdfHeightIndex(24);

  // Cached resolved source object that getDocument actually consumed — used
  // for download fallback when caller passed a non-URL source.
  // Track ALL blob URLs we created so we can revoke on source change + destroy.
  readonly #ownedBlobUrls = new Set<string>();
  #tabUrl: string | null = null;
  // Name the server gave the file, if any. Only used for downloads.
  #servedFilename: string | null = null;

  // Race guards mirror preview-image's #loadToken pattern.
  #loadToken = 0;
  #currentLoadingTask: SdPdfLoadingTask | null = null;
  #currentRenderTask: SdPdfRenderTask | null = null;
  #currentPrintJob: SdPdfPrintJob | null = null;
  #printGeneration = 0;
  readonly #printProgress = signal<{ readonly current: number; readonly total: number } | null>(null);
  #downloadGeneration = 0;
  #renderToken = 0;
  #destroyed = false;

  // ==========================================
  // COMPUTED (template-readable)
  // ==========================================
  readonly stage = this.#stage.asReadonly();
  readonly activePage = this.#activePage.asReadonly();
  readonly zoom = this.#zoom.asReadonly();
  readonly zoomMode = this.#zoomMode.asReadonly();
  readonly rotation = this.#rotation.asReadonly();
  readonly sidebarMode = this.#sidebarModeInternal.asReadonly();
  readonly scrollModeCurrent = this.#scrollModeInternal.asReadonly();
  readonly isFullscreen = this.#isFullscreen.asReadonly();
  readonly meta = this.#meta.asReadonly();
  readonly filename = this.#filename.asReadonly();
  readonly fileSize = this.#fileSize.asReadonly();
  readonly loadError$ = this.#loadError.asReadonly();
  readonly thumbCache = this.#thumbCache.asReadonly();
  readonly thumbnailWorkCount = this.#thumbnailWorkCount.asReadonly();
  readonly pageTextCacheSize = this.#pageTextCacheSize.asReadonly();
  readonly continuousPages = this.#continuousPages.asReadonly();
  readonly continuousTopSpacer = this.#continuousTopSpacer.asReadonly();
  readonly continuousBottomSpacer = this.#continuousBottomSpacer.asReadonly();
  readonly continuousPageHeights = computed<Record<number, number>>(() => {
    this.#continuousHeightVersion();
    return Object.fromEntries(this.#continuousPages().map(page => [page, this.#pageHeights[page - 1] ?? 1]));
  });
  readonly outline = this.#outline.asReadonly();
  readonly outlineFocusId = this.#outlineFocusId.asReadonly();
  readonly visibleOutline = computed<readonly PdfOutlineRow[]>(() => {
    const rows: PdfOutlineRow[] = [];
    const expanded = this.#outlineExpanded();
    const visit = (items: readonly PdfOutlineItem[], level: number, parentId: string | null): void => {
      for (const item of items) {
        rows.push({ item, level, parentId });
        if (item.children.length > 0 && expanded.has(item.id)) visit(item.children, level + 1, item.id);
      }
    };
    visit(this.#outline(), 1, null);
    return rows;
  });

  readonly numPages = computed(() => this.#meta()?.numPages ?? 0);
  readonly canPrev = computed(() => this.#activePage() > 1);
  readonly canNext = computed(() => {
    const n = this.numPages();
    return n > 0 && this.#activePage() < n;
  });
  readonly zoomPercent = computed(() => Math.round(this.#zoom() * 100));
  readonly loadPercent = computed(() => {
    const p = this.#loadProgress();
    if (p.total <= 0) return 0;
    return Math.min(100, Math.round((p.loaded / p.total) * 100));
  });
  readonly isSidebarOpen = computed(() => this.#sidebarOpenInternal() && this.#sidebarModeInternal() !== 'none');
  readonly canDownload = computed(() => {
    const source = this.#resolvedSource();
    if (!this.downloadable() || !source) return false;
    if (this.#requiresLoadedDocumentBytes(source)) {
      return this.#browser.canDownloadBlob && this.#stage() === 'ready' && this.#pdfDoc() !== null;
    }
    if (typeof source === 'string' || ('url' in source && typeof source.url === 'string')) {
      return this.#browser.canDownloadUrl;
    }
    return this.#browser.canDownloadBlob;
  });
  /** Opening a tab gives access to the file itself, so it follows `downloadable`. */
  readonly canOpenInNewTab = computed(() => {
    const source = this.#resolvedSource();
    if (!this.downloadable() || !source || !this.#browser.isBrowser || !this.#browser.openInNewTab) return false;
    if (this.#requiresLoadedDocumentBytes(source)) return this.#browser.canDownloadBlob && this.#pdfDoc() !== null;
    return this.#crossOriginHref(source) !== null || this.#browser.canDownloadBlob;
  });
  readonly canFullscreen = computed(() => this.#browser.canFullscreen);
  /** The page being prepared for print, or `null` when nothing is being prepared. */
  protected readonly printProgress = this.#printProgress.asReadonly();
  readonly canPrint = computed(() => this.#printAdapter.isSupported && this.#stage() === 'ready' && this.#pdfDoc() !== null);
  readonly pageList = computed(() => {
    const n = this.numPages();
    return n > 0 ? Array.from({ length: n }, (_, i) => i + 1) : [];
  });
  // Alias used by the template's thumbnail @for — keeps the JSX-y `pageNumbers`
  // name from the design handoff while reusing the same computed.
  readonly pageNumbers = computed(() => {
    const count = this.numPages();
    const start = Math.max(0, Math.min(this.#thumbnailWindowStart(), Math.max(0, count - SdPreviewPdf.THUMBNAIL_WINDOW_SIZE)));
    const length = Math.min(SdPreviewPdf.THUMBNAIL_WINDOW_SIZE, count - start);
    return Array.from({ length }, (_, index) => start + index + 1);
  });
  readonly thumbnailTopSpacer = computed(() => this.#thumbnailWindowStart() * SdPreviewPdf.THUMBNAIL_ITEM_HEIGHT);
  readonly thumbnailBottomSpacer = computed(() => {
    const renderedEnd = this.#thumbnailWindowStart() + this.pageNumbers().length;
    return Math.max(0, this.numPages() - renderedEnd) * SdPreviewPdf.THUMBNAIL_ITEM_HEIGHT;
  });

  // ==========================================
  // TOOLBAR — one list per place, so a control moves between the bar and the menu without a second copy.
  // ==========================================
  protected readonly layout = this.#layout.asReadonly();
  protected readonly menuOpen = this.#menuOpen.asReadonly();
  readonly #fitAction = computed<PdfAction>(() =>
    this.#zoomMode() === 'page-width'
      ? { id: 'fit-page', slot: 'fit', icon: 'fit_screen', label: 'fit-page', shortcut: '0', run: () => this.setZoom('page-fit') }
      : { id: 'fit-width', slot: 'fit', icon: 'swap_horiz', label: 'fit-width', run: () => this.setZoom('page-width') }
  );
  readonly #viewActions = computed<readonly PdfAction[]>(() =>
    this.showToolbar()
      ? [this.#fitAction(), { id: 'rotate', icon: 'rotate_right', label: 'rotate', shortcut: 'R', run: () => this.rotate('right') }]
      : []
  );
  protected readonly zoomActions = computed<readonly [PdfAction, PdfAction]>(() => [
    {
      id: 'zoom-out',
      icon: 'remove',
      label: 'zoom-out',
      shortcut: '-',
      repeatable: true,
      disabled: this.#zoom() <= SdPreviewPdf.MIN_ZOOM,
      run: () => this.zoomOut(),
    },
    {
      id: 'zoom-in',
      icon: 'add',
      label: 'zoom-in',
      shortcut: '+',
      repeatable: true,
      disabled: this.#zoom() >= SdPreviewPdf.MAX_ZOOM,
      run: () => this.zoomIn(),
    },
  ]);
  /** Single-page mode has no scrolling between pages, so it needs the two page buttons. */
  protected readonly pageActions = computed<readonly PdfAction[]>(() =>
    this.#scrollModeInternal() === 'page'
      ? [
          { id: 'prev', icon: 'chevron_left', label: 'prev-page', shortcut: '←', disabled: !this.canPrev(), run: () => this.prevPage() },
          { id: 'next', icon: 'chevron_right', label: 'next-page', shortcut: '→', disabled: !this.canNext(), run: () => this.nextPage() },
        ]
      : []
  );
  readonly #printAction = computed<readonly PdfAction[]>(() =>
    this.canPrint() ? [{ id: 'print', icon: 'print', label: 'print', shortcut: 'Ctrl+P', run: () => this.#printOnce() }] : []
  );
  readonly #fullscreenAction = computed<readonly PdfAction[]>(() =>
    this.canFullscreen()
      ? [
          {
            id: 'fullscreen',
            icon: this.#isFullscreen() ? 'fullscreen_exit' : 'fullscreen',
            label: 'fullscreen',
            shortcut: 'F',
            pressed: this.#isFullscreen(),
            run: () => this.toggleFullscreen(),
          },
        ]
      : []
  );
  readonly #saveActions = computed<readonly PdfAction[]>(() => [
    ...(this.canOpenInNewTab()
      ? [{ id: 'open-new-tab', icon: 'open_in_new', label: 'open-new-tab', run: () => void this.openInNewTab() }]
      : []),
    ...(this.canDownload() ? [{ id: 'download', icon: 'download', label: 'download', run: () => this.downloadFile() }] : []),
  ]);
  // On a narrow viewer the page buttons and the file actions do not fit side by side.
  readonly #saveActionsInMenu = computed(() => this.#layout() === 'narrow' && this.showToolbar() && this.#scrollModeInternal() === 'page');
  protected readonly viewBarActions = computed(() => (this.#layout() === 'wide' ? this.#viewActions() : []));
  protected readonly fileBarActions = computed<readonly PdfAction[]>(() => {
    if (this.#layout() === 'wide') return [...this.#printAction(), ...this.#saveActions(), ...this.#fullscreenAction()];
    return this.#saveActionsInMenu() ? [] : this.#saveActions();
  });
  protected readonly menuActions = computed<readonly PdfAction[]>(() => {
    const layout = this.#layout();
    const actions: PdfAction[] = [];
    if (layout === 'narrow' && this.showToolbar()) actions.push(...this.zoomActions());
    if (layout !== 'wide') actions.push(...this.#viewActions());
    if (this.showToolbar()) {
      const paged = this.#scrollModeInternal() === 'page';
      actions.push(
        {
          id: 'scroll-mode',
          icon: paged ? 'view_day' : 'description',
          label: paged ? 'scroll-continuous' : 'scroll-page',
          run: () => this.setScrollMode(paged ? 'continuous' : 'page'),
        },
        { id: 'first', icon: 'first_page', label: 'first-page', shortcut: 'Home', disabled: !this.canPrev(), run: () => this.firstPage() },
        { id: 'last', icon: 'last_page', label: 'last-page', shortcut: 'End', disabled: !this.canNext(), run: () => this.lastPage() }
      );
    }
    if (this.#saveActionsInMenu()) actions.push(...this.#saveActions());
    if (layout !== 'wide') actions.push(...this.#printAction(), ...this.#fullscreenAction());
    return actions;
  });

  // Search readonly accessors for the template + tests. Read-only by design;
  // mutations go through `search()` / `searchNext()` etc.
  readonly searchBarOpen = this.#searchBarOpen.asReadonly();
  readonly searchTerm = computed(() => this.searchInputValue().trim().normalize('NFC'));
  readonly searchResults = this.#searchResults.asReadonly();
  readonly searchActiveIndex = this.#searchActiveIndex.asReadonly();
  readonly searchCaseSensitive = this.#searchCaseSensitive.asReadonly();
  readonly searchWholeWord = this.#searchWholeWord.asReadonly();
  readonly searchTotal = computed(() => this.#searchResults().length);
  readonly searchTruncated = this.#searchTruncated.asReadonly();
  /** A search is running and the current results may belong to the previous term. */
  readonly searchPending = this.#searchPending.asReadonly();
  protected readonly searchMissed = computed(() => !!this.searchTerm() && !this.#searchPending() && this.#searchResults().length === 0);
  // 1-based "X of N" indicator for the search bar counter. Reads 0 when
  // there are no results so the template can hide / dim the counter.
  readonly searchCurrent = computed(() => {
    const idx = this.#searchActiveIndex();
    return idx < 0 ? 0 : idx + 1;
  });
  // Currently-active hit (or null when nothing is focused).
  readonly searchActiveResult = computed<PdfSearchResult | null>(() => {
    const idx = this.#searchActiveIndex();
    const results = this.#searchResults();
    return idx >= 0 && idx < results.length ? results[idx] : null;
  });
  // Snapshot of the full search state — handed to consumer via
  // `getSearchState()` for parity with `searchChange` event shape.
  readonly searchState = computed<PdfSearchState>(() => ({
    term: this.searchTerm(),
    caseSensitive: this.#searchCaseSensitive(),
    wholeWord: this.#searchWholeWord(),
    results: this.#searchResults(),
    activeIndex: this.#searchActiveIndex(),
    truncated: this.#searchTruncated(),
  }));

  // ==========================================
  // CONSTRUCTOR — declarative wiring
  // ==========================================
  constructor() {
    // Initialize internal mirrors from inputs once. WHY mirrors: user actions
    // (toggleSidebar / setSidebarMode / setZoom) must modify state that the
    // template reads; signal inputs are read-only.
    effect(() => {
      this.#sidebarOpenInternal.set(this.sidebarOpen());
    });
    effect(() => {
      const m = this.sidebar();
      this.#sidebarModeInternal.set(m);
    });
    let previousScrollModeInput: PdfScrollMode | undefined;
    effect(() => {
      const m = this.scrollMode();
      if (m === previousScrollModeInput) return;
      previousScrollModeInput = m;
      this.#scrollModeInternal.set(m);
      queueMicrotask(() => this.#onScrollModeChanged());
    });
    effect(() => {
      // Reset zoom mode when initialZoom input changes — only fires when the
      // input itself updates (not when user clicks zoom +/-).
      this.#zoomMode.set(this.initialZoom());
    });

    const removeFullscreenListener = this.#browser.listenFullscreen(this.#hostEl.nativeElement, active => {
      if (!this.#destroyed) this.#isFullscreen.set(active);
    });

    effect(() => {
      const input = this.#boundSource();
      untracked(() => {
        this.retryAttempt.set(0);
        this.#resumePage = null;
        void this.#loadDocument(input);
      });
    });

    // Auto-focus host after first render so keyboard works immediately.
    afterNextRender(() => {
      if (!this.#browser.isBrowser || this.#destroyed) return;
      try {
        this.#hostEl.nativeElement.focus({ preventScroll: true });
      } catch {
        // ignore — focus() can throw on detached elements.
      }
    });

    // Drive lazy thumbnail rendering — every time the list of thumbnail
    // <canvas> refs changes (sidebar opens, mode flips, doc reloads) we
    // disconnect any prior observer and start watching the new set.
    // WHY effect (not afterNextRender): viewChildren() emits a signal that
    // updates whenever the template's @for collection mutates.
    effect(() => {
      const refs = this.thumbCanvases();
      this.#syncThumbObserver(refs.map(r => r.nativeElement));
    });

    effect(() => {
      const refs = this.continuousCanvases();
      this.#scheduleContinuousRenders(refs.map(ref => ref.nativeElement));
    });

    afterRenderEffect(() => {
      // The browser clamps scrollTop until the virtual spacers reflect the new zoom or page.
      const offset = this.#pendingScrollTop();
      const stage = this.stageEl()?.nativeElement;
      if (offset !== null && stage && this.continuousCanvases().length && this.#isLaidOut()) {
        stage.scrollTop = offset;
        this.#appliedScrollTop = this.#readingTop = stage.scrollTop;
        this.#pendingScrollTop.set(null);
      }
    });

    afterRenderEffect(() => {
      const canvas = this.pageCanvasRef();
      if (canvas) untracked(() => void this.#renderActivePage());
    });

    effect(onCleanup => {
      const stage = this.stageEl()?.nativeElement;
      if (!stage) return;
      // A fit can remove a scrollbar, changing the observed box again.
      let resizeFrame: number | null = null;
      const cleanup = this.#browser.observeResize(stage, () => {
        if (!this.#isLaidOut()) this.#layoutPaused = true;
        if (resizeFrame !== null) return;
        resizeFrame = this.#browser.scheduleFrame(() => {
          resizeFrame = null;
          // Nothing to fit while hidden (background tab, minimised window): keep the layout and the reading position as they are.
          if (this.#destroyed || !this.#isLaidOut()) return;
          if (this.#stage() === 'ready') {
            this.#syncLayout();
            if (this.#scrollModeInternal() === 'continuous') this.#invalidateContinuousLayout();
            else {
              if (this.#layoutPaused) stage.scrollTop = this.#readingTop;
              if (this.#zoomMode() === 'page-width' || this.#zoomMode() === 'page-fit') void this.#renderActivePage();
            }
          }
          this.#layoutPaused = false;
        });
      });
      onCleanup(() => {
        cleanup();
        this.#browser.cancelFrame(resizeFrame);
      });
    });

    // Runs after the pending scroll offset above is applied, so the hit is measured in its final layout.
    afterRenderEffect(() => {
      this.#searchResults();
      this.#searchActiveIndex();
      this.#highlightVersion();
      this.#continuousHeightVersion();
      if (this.#pendingScrollTop() !== null) return;
      untracked(() => this.#drawHighlights());
    });

    effect(onCleanup => {
      const stage = this.stageEl()?.nativeElement;
      if (!stage || !this.#browser.isBrowser) return;
      onCleanup(this.#zone.runOutsideAngular(() => keepPdfSelectionSteady(stage)));
    });

    // Cleanup on destroy.
    this.#destroyRef.onDestroy(() => {
      this.#destroyed = true;
      this.#cancelSource.next();
      this.#cancelSource.complete();
      this.#loadToken++;
      this.#searchToken++;
      this.#cancelQueuedSearch();
      this.#downloadGeneration++;
      this.#renderToken++;
      this.#cancelLoadingTask();
      this.#cancelRender();
      this.#cancelContinuousRenders();
      this.#cancelThumbnailRenders();
      this.#cancelPrint();
      this.#destroyDoc();
      this.#revokeAllBlobs();
      this.#releaseTabUrl();
      this.#thumbObserverCleanup?.();
      this.#thumbObserverCleanup = null;
      this.#thumbnailCacheLru.clear();
      this.#clearPageTextCache();
      removeFullscreenListener();
    });
  }

  // ==========================================
  // PUBLIC API
  // ==========================================

  goToPage(page: number): void {
    const n = this.numPages();
    if (n <= 0) return;
    this.#followActiveHit = false;
    const target = Math.max(1, Math.min(page, n));
    const changed = this.#setActivePage(target);
    if (this.#scrollModeInternal() === 'continuous') {
      this.#positionContinuousPage(target);
    } else if (changed) {
      void this.#renderActivePage();
    }
  }

  #setActivePage(page: number): boolean {
    const changed = page !== this.#activePage();
    if (changed) {
      this.#activePage.set(page);
      this.pageChange.emit(page);
    }
    this.#ensureThumbnailPageVisible(page);
    return changed;
  }

  nextPage(): void {
    this.goToPage(this.#activePage() + 1);
  }
  prevPage(): void {
    this.goToPage(this.#activePage() - 1);
  }
  firstPage(): void {
    this.goToPage(1);
  }
  lastPage(): void {
    this.goToPage(this.numPages());
  }

  zoomIn(): void {
    this.#zoomMode.set(this.#zoom() + SdPreviewPdf.ZOOM_STEP);
    this.#setZoom(this.#zoom() + SdPreviewPdf.ZOOM_STEP);
  }

  zoomOut(): void {
    this.#zoomMode.set(this.#zoom() - SdPreviewPdf.ZOOM_STEP);
    this.#setZoom(this.#zoom() - SdPreviewPdf.ZOOM_STEP);
  }

  setZoom(mode: PdfZoomMode): void {
    this.#zoomMode.set(mode);
    if (typeof mode === 'number') {
      this.#setZoom(mode);
    } else {
      if (this.#scrollModeInternal() === 'continuous') this.#invalidateContinuousLayout();
      else void this.#renderActivePage();
    }
  }

  rotate(direction: 'left' | 'right'): void {
    const delta = direction === 'right' ? 90 : -90;
    this.#rotation.update(r => (((r + delta) % 360) + 360) % 360);
    if (this.#scrollModeInternal() === 'continuous') this.#invalidateContinuousLayout();
    else void this.#renderActivePage();
  }

  #syncLayout(): void {
    const width = this.#hostEl.nativeElement.clientWidth;
    if (!width) return;
    const previous = this.#layout();
    const next: PdfLayout = width < 560 ? 'narrow' : width < 960 ? 'medium' : 'wide';
    if (next === previous) return;
    this.#layout.set(next);
    this.#menuOpen.set(false);
    if (next === 'wide') this.#sidebarOpenInternal.set(this.sidebarOpen());
    else if (previous === 'wide' || next === 'narrow') this.#sidebarOpenInternal.set(false);
  }

  toggleSidebar(): void {
    this.#sidebarOpenInternal.update(v => !v);
  }

  setSidebarMode(mode: PdfSidebarMode): void {
    this.#showSidebarMode(mode);
    // Selecting the 'search' tab implicitly opens the search bar so the user
    // can start typing right away — matches Acrobat's flyout behaviour.
    if (mode === 'search') {
      this.openSearch();
    }
  }

  #showSidebarMode(mode: PdfSidebarMode): void {
    this.#sidebarModeInternal.set(mode);
    if (mode !== 'none') this.#sidebarOpenInternal.set(true);
  }

  onSidebarTabKeyDown(event: KeyboardEvent, currentMode: PdfSidebarTabMode): void {
    const modes: readonly PdfSidebarTabMode[] = ['thumbnails', 'outline', 'search'];
    const currentIndex = modes.indexOf(currentMode);
    let targetIndex: number;
    switch (event.key) {
      case 'ArrowRight':
        targetIndex = (currentIndex + 1) % modes.length;
        break;
      case 'ArrowLeft':
        targetIndex = (currentIndex - 1 + modes.length) % modes.length;
        break;
      case 'Home':
        targetIndex = 0;
        break;
      case 'End':
        targetIndex = modes.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    const target = modes[targetIndex];
    // Open the find panel without moving focus into it: arrow keys move between the tabs.
    this.#showSidebarMode(target);
    if (target === 'search') this.#searchBarOpen.set(true);
    queueMicrotask(() => {
      const tab = this.sidebarTabRefs().find(ref => ref.nativeElement.dataset['sidebarMode'] === target);
      tab?.nativeElement.focus();
    });
  }

  onThumbnailSidebarScroll(event: Event): void {
    if (this.#sidebarModeInternal() !== 'thumbnails') return;
    const element = event.currentTarget as HTMLElement | null;
    if (!element) return;
    const firstVisible = Math.floor(element.scrollTop / SdPreviewPdf.THUMBNAIL_ITEM_HEIGHT);
    const start = Math.max(0, Math.min(firstVisible - 8, Math.max(0, this.numPages() - SdPreviewPdf.THUMBNAIL_WINDOW_SIZE)));
    this.#thumbnailWindowStart.set(start);
  }

  setScrollMode(mode: PdfScrollMode): void {
    if (this.#scrollModeInternal() === mode) return;
    this.#scrollModeInternal.set(mode);
    this.#onScrollModeChanged();
  }

  downloadFile(): void {
    void this.downloadFileAsync();
  }

  /**
   * Save the file. The bytes of the loaded document are used whenever they exist: browsers ignore the
   * `download` attribute for a URL on another origin and would show the file instead of saving it.
   */
  async downloadFileAsync(): Promise<boolean> {
    const generation = ++this.#downloadGeneration;
    if (!this.canDownload() || this.#destroyed) return false;
    const src = this.#resolvedSource();
    if (!src) return false;
    // why: URL nguồn do consumer truyền (string hoặc `{ url }`) — chặn scheme nguy hiểm trước khi tải.
    const sourceUrl = this.#sourceUrl(src);
    if (sourceUrl !== null && !sdIsSafeResourceUrl(sourceUrl)) return false;
    const doc = this.#pdfDoc();
    const filename = this.#downloadName();

    let blob = this.#sourceBlob(src);
    if (!blob && doc && this.#browser.canDownloadBlob) {
      blob = await this.#documentBlob(doc);
      if (!this.#isCurrentDownload(generation, src, doc)) return false;
    }
    const temporaryHref = blob ? this.#trackTemporaryDownloadUrl(this.#browser.createObjectUrl(blob)) : null;
    const href = temporaryHref ?? (this.#requiresLoadedDocumentBytes(src) ? null : sourceUrl);
    if (!href) return false;
    const downloaded = this.#browser.download(href, filename);
    if (temporaryHref) this.#scheduleTemporaryDownloadUrlRelease(temporaryHref);
    if (downloaded && !this.#destroyed) this.download.emit({ filename });
    return downloaded;
  }

  /** Open the file in a new browser tab. Call it from a click handler, otherwise the browser may block the tab. */
  openInNewTab(): boolean {
    const src = this.#resolvedSource();
    if (!src || !this.canOpenInNewTab() || this.#destroyed) return false;
    const open = (url: string | Promise<string | null>): boolean => this.#browser.openInNewTab?.(url) ?? false;
    if (this.#tabUrl) return open(this.#tabUrl);
    const sourceUrl = this.#sourceUrl(src);
    if (sourceUrl !== null && !sdIsSafeResourceUrl(sourceUrl)) return false;
    const crossOriginHref = this.#crossOriginHref(src);
    if (crossOriginHref !== null) return open(crossOriginHref);
    // why: for `blob:`, `data:` and links on this origin the tab gets the bytes, always as `application/pdf`, so it shows
    // the PDF whatever content type or `Content-Disposition` the address has.
    const blob = this.#sourceBlob(src);
    if (blob) {
      this.#tabUrl = this.#browser.createObjectUrl(blob);
      return this.#tabUrl !== null && open(this.#tabUrl);
    }
    const doc = this.#pdfDoc();
    // A document that did not load, such as one with a password, is still worth a tab: request the link again.
    const bytes = doc ? this.#documentBlob(doc) : sourceUrl !== null ? this.#linkBlob(sourceUrl) : null;
    if (!bytes) return false;
    return open(
      bytes.then(loaded => {
        if (!loaded || this.#destroyed || this.#resolvedSource() !== src || (doc && this.#pdfDoc() !== doc)) return null;
        return (this.#tabUrl ??= this.#browser.createObjectUrl(loaded));
      })
    );
  }

  toggleFullscreen(): void {
    if (!this.canFullscreen()) return;
    void this.#browser.toggleFullscreen(this.#hostEl.nativeElement).catch(() => undefined);
  }

  /** Programmatic equivalent of clicking the X — emits the close output. */
  requestClose(): void {
    this.close.emit();
  }

  /** Request a fresh source on a manual retry, even after exhausting automatic retries. */
  retryLoad(): void {
    if (this.#destroyed || this.#stage() === 'loading') return;
    this.retryAttempt.set(0);
    void this.#loadDocument(this.#boundSource());
  }

  printFile(): void {
    void this.print();
  }

  /** The button and the shortcut: a second press must not throw away the pages that are already prepared. */
  #printOnce(): void {
    if (!this.#printProgress()) this.printFile();
  }

  async print(): Promise<void> {
    const generation = ++this.#printGeneration;
    this.#cancelPrintJob();
    const doc = this.#pdfDoc();
    if (!doc || this.#destroyed || !this.canPrint()) return;
    const loadToken = this.#loadToken;
    let data: Uint8Array;
    try {
      data = new Uint8Array(await doc.getData());
    } catch {
      return;
    }
    if (generation !== this.#printGeneration || !this.#isActiveLoad(loadToken) || this.#pdfDoc() !== doc) return;
    const job = this.#printAdapter.start(data, this.#filename(), {
      document: doc,
      onProgress: (ready, total) => {
        if (generation !== this.#printGeneration) return;
        this.#printProgress.set(ready < total ? { current: ready + 1, total } : null);
      },
    });
    if (!job) {
      this.#printProgress.set(null);
      return;
    }
    this.#currentPrintJob = job;
    try {
      await job.finished;
    } catch {
      job.cancel();
    } finally {
      if (this.#currentPrintJob === job) {
        this.#currentPrintJob = null;
        this.#printGeneration++;
        this.#printProgress.set(null);
      }
    }
  }

  isOutlineExpanded(id: string): boolean {
    return this.#outlineExpanded().has(id);
  }

  toggleOutlineItem(id: string, event?: Event): void {
    event?.stopPropagation();
    const item = this.#findOutlineItem(id);
    if (!item || item.children.length === 0) {
      this.#outlineFocusId.set(id);
      return;
    }
    this.#outlineExpanded.update(current => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    this.#outlineFocusId.set(id);
  }

  focusOutlineItem(id: string): void {
    this.#outlineFocusId.set(id);
  }

  activateOutlineItem(id: string): void {
    const item = this.#findOutlineItem(id);
    if (!item) return;
    this.#outlineFocusId.set(id);
    if (item.page !== null) {
      this.goToPage(item.page);
      return;
    }
    if (item.children.length > 0) this.toggleOutlineItem(id);
  }

  onOutlineKeyDown(event: KeyboardEvent, id: string): void {
    const rows = this.visibleOutline();
    const index = rows.findIndex(row => row.item.id === id);
    if (index < 0) return;
    const row = rows[index];
    const item = row.item;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.#focusOutlineRow(rows[Math.min(rows.length - 1, index + 1)].item.id);
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.#focusOutlineRow(rows[Math.max(0, index - 1)].item.id);
        break;
      case 'ArrowRight':
        event.preventDefault();
        if (item.children.length === 0) break;
        if (!this.isOutlineExpanded(id)) this.toggleOutlineItem(id);
        else this.#focusOutlineRow(item.children[0].id);
        break;
      case 'ArrowLeft':
        event.preventDefault();
        if (item.children.length > 0 && this.isOutlineExpanded(id)) this.toggleOutlineItem(id);
        else if (row.parentId) this.#focusOutlineRow(row.parentId);
        break;
      case 'Home':
        event.preventDefault();
        this.#focusOutlineRow(rows[0].item.id);
        break;
      case 'End':
        event.preventDefault();
        this.#focusOutlineRow(rows[rows.length - 1].item.id);
        break;
      case 'Enter':
      case ' ':
        if (item.url && item.page === null) break;
        event.preventDefault();
        this.activateOutlineItem(id);
        break;
      default:
        break;
    }
  }

  /**
   * Run a full-document search for `term`. Returns the result count.
   *
   * Options:
   * - `caseSensitive`: default off; matches independent of capitalisation.
   * - `wholeWord`: default off; requires a Unicode word boundary on both sides
   *   so `cat` does NOT match `category`.
   *
   * The whole document is searched from its text content, so pages that are not
   * rendered yet are included. Mounted pages repeat the same expression on the
   * same text to place the highlights.
   */
  async search(term: string, options?: { caseSensitive?: boolean; wholeWord?: boolean }): Promise<number> {
    const token = ++this.#searchToken;
    this.searchInputValue.set(term ?? '');
    if (options?.caseSensitive !== undefined) {
      this.#searchCaseSensitive.set(options.caseSensitive);
    }
    if (options?.wholeWord !== undefined) {
      this.#searchWholeWord.set(options.wholeWord);
    }
    this.#searchTruncated.set(false);

    const doc = this.#pdfDoc();
    const re = this.#buildSearchRegex(this.searchTerm(), this.#searchCaseSensitive(), this.#searchWholeWord());
    if (!doc || !re) {
      this.#resetSearchResults();
      this.#emitSearchChange();
      return 0;
    }

    this.#searchPending.set(true);
    return new Promise<number>(resolve => {
      this.#enqueueSearchRequest({ token, doc, expression: re, resolve });
    });
  }

  async #executeSearchRequest(request: PdfSearchRequest): Promise<number> {
    const { token, doc, expression } = request;
    const results: PdfSearchResult[] = [];
    const textScan: PdfPageTextScan = {
      snapshot: new Map(this.#pageTextCache),
      staged: new Map<number, string>(),
    };
    pageLoop: for (let p = 1; p <= doc.numPages; p++) {
      if (token !== this.#searchToken) return 0; // newer search superseded us
      const text = await this.#getPageText(doc, p, token, textScan);
      if (token !== this.#searchToken) return 0;
      // One match more than the cap tells whether the list is cut short.
      for (const { start, end } of findPdfMatches(text, expression, SdPreviewPdf.MAX_SEARCH_RESULTS - results.length + 1)) {
        if (results.length >= SdPreviewPdf.MAX_SEARCH_RESULTS) {
          this.#searchTruncated.set(true);
          break pageLoop;
        }
        results.push({
          page: p,
          before: text.slice(Math.max(0, start - 30), start),
          term: text.slice(start, end),
          after: text.slice(end, end + 30),
        });
      }
    }

    if (token !== this.#searchToken) return 0;
    this.#commitPageTextScan(textScan);
    this.#resultExpression = expression;
    this.#searchResults.set(results);
    this.#searchPending.set(false);
    if (results.length > 0) this.#showHit(0);
    else this.#searchActiveIndex.set(-1);
    this.#emitSearchChange();
    return results.length;
  }

  #enqueueSearchRequest(request: PdfSearchRequest): void {
    if (this.#searchWorkerActive) {
      this.#queuedSearchRequest?.resolve(0);
      this.#queuedSearchRequest = request;
      return;
    }
    this.#searchWorkerActive = true;
    void this.#drainSearchRequests(request);
  }

  async #drainSearchRequests(initial: PdfSearchRequest): Promise<void> {
    let request: PdfSearchRequest | null = initial;
    while (request) {
      let resultCount = 0;
      try {
        resultCount = await this.#executeSearchRequest(request);
      } catch {
        resultCount = 0;
        if (request.token === this.#searchToken) this.#searchPending.set(false);
      }
      request.resolve(resultCount);
      request = this.#queuedSearchRequest;
      this.#queuedSearchRequest = null;
    }
    this.#searchWorkerActive = false;
  }

  #cancelQueuedSearch(): void {
    this.#queuedSearchRequest?.resolve(0);
    this.#queuedSearchRequest = null;
  }

  searchNext(): void {
    const total = this.#searchResults().length;
    if (total === 0) return;
    this.#showHit((this.#searchActiveIndex() + 1) % total);
    this.#emitSearchChange();
  }

  searchPrev(): void {
    const total = this.#searchResults().length;
    if (total === 0) return;
    const current = this.#searchActiveIndex();
    this.#showHit(current <= 0 ? total - 1 : current - 1);
    this.#emitSearchChange();
  }

  activateSearchResult(index: number): void {
    if (!this.#searchResults()[index]) return;
    this.#showHit(index);
    this.#emitSearchChange();
  }

  /** Make a hit active and bring it into view, without jumping to the top of a page that already shows it. */
  #showHit(index: number): void {
    const { page } = this.#searchResults()[index];
    this.#searchActiveIndex.set(index);
    if (this.#scrollModeInternal() === 'continuous' && this.#mountedPageText(page)) this.#setActivePage(page);
    else this.goToPage(page);
    this.#followActiveHit = true;
    this.#highlightVersion.update(version => version + 1);
  }

  #resetSearchResults(): void {
    this.#cancelQueuedSearch();
    this.#searchPending.set(false);
    this.#resultExpression = null;
    this.#searchResults.set([]);
    this.#searchActiveIndex.set(-1);
    this.#searchTruncated.set(false);
    this.#followActiveHit = false;
  }

  clearSearch(): void {
    this.#searchToken++;
    this.searchInputValue.set('');
    this.#resetSearchResults();
    this.#emitSearchChange();
  }

  /** Open the search bar and focus its input. Idempotent. */
  openSearch(): void {
    this.#searchBarOpen.set(true);
    const focus = (): void => {
      this.searchInputRef()?.nativeElement.focus({ preventScroll: true });
      this.searchInputRef()?.nativeElement.select();
    };
    if (this.searchInputRef()) focus();
    else afterNextRender(focus, { injector: this.#injector });
  }

  /** Close the search bar AND clear results (mirrors Acrobat behaviour). */
  closeSearch(): void {
    // The focused control is about to disappear. Keep focus in the viewer so its shortcuts still work.
    if (this.searchInputRef()?.nativeElement.parentElement?.matches(':focus-within')) {
      this.#hostEl.nativeElement.focus({ preventScroll: true });
    }
    this.#searchBarOpen.set(false);
    this.clearSearch();
  }

  toggleSearchCaseSensitive(): void {
    this.#searchCaseSensitive.update(v => !v);
    // Re-run with the persisted term so the result set reflects the new flag.
    if (this.searchTerm()) {
      void this.search(this.searchInputValue());
    }
  }

  toggleSearchWholeWord(): void {
    this.#searchWholeWord.update(v => !v);
    if (this.searchTerm()) {
      void this.search(this.searchInputValue());
    }
  }

  /** A committed IME edit can fire both compositionend and input. Search it once. */
  onSearchInput(event: Event): void {
    if ('isComposing' in event && event.isComposing) return;
    const target = event.target;
    if (!target || typeof target !== 'object' || !('value' in target) || typeof target.value !== 'string') return;
    if (target.value !== this.searchInputValue()) void this.search(target.value);
  }

  // ==========================================
  // KEYBOARD — bound to HOST (not document)
  // ==========================================
  @HostListener('keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    const isSearchInput = !!target && target === this.searchInputRef()?.nativeElement;
    if (isSearchInput && event.isComposing) return;
    const isOtherEditable =
      !!target && !isSearchInput && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

    // Ctrl/Cmd+F: open the search bar from anywhere (even when input has
    // focus, e.g. re-focus the search bar from the page input). Handled
    // before the input-target guard so it always works.
    if ((event.ctrlKey || event.metaKey) && (event.key === 'f' || event.key === 'F')) {
      event.preventDefault();
      this.openSearch();
      return;
    }

    if ((event.ctrlKey || event.metaKey) && (event.key === 'p' || event.key === 'P') && this.canPrint()) {
      event.preventDefault();
      this.#printOnce();
      return;
    }

    // Keys while the search input is focused: Enter / Shift+Enter, F3 / Shift+F3
    // cycle results; Esc closes the bar. Everything else (typing) passes through.
    if (isSearchInput) {
      if (event.key === 'Escape') {
        event.preventDefault();
        this.closeSearch();
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        if (event.shiftKey) {
          this.searchPrev();
        } else {
          this.searchNext();
        }
        return;
      }
      if (event.key === 'F3') {
        event.preventDefault();
        if (event.shiftKey) {
          this.searchPrev();
        } else {
          this.searchNext();
        }
        return;
      }
      return; // typing → let it pass through
    }

    // Other editable targets (page-number input etc.) shouldn't trigger
    // viewer shortcuts — but Esc should still close an open search bar.
    if (isOtherEditable) {
      if (event.key === 'Escape' && this.#searchBarOpen()) {
        event.preventDefault();
        this.closeSearch();
      }
      return;
    }

    // F3 outside the search input still cycles results (matches browser
    // Find-in-page convention). Only meaningful when the bar is open OR
    // there are stale results — we keep it ungated for parity.
    if (event.key === 'F3') {
      event.preventDefault();
      if (event.shiftKey) {
        this.searchPrev();
      } else {
        this.searchNext();
      }
      return;
    }

    // Leave browser shortcuts alone: Ctrl+R reloads, Ctrl with + - 0 zooms the window, Alt+Left goes back.
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    switch (event.key) {
      case 'ArrowLeft':
      case 'PageUp':
        event.preventDefault();
        this.prevPage();
        break;
      case 'ArrowRight':
      case 'PageDown':
        event.preventDefault();
        this.nextPage();
        break;
      case 'Home':
        event.preventDefault();
        this.firstPage();
        break;
      case 'End':
        event.preventDefault();
        this.lastPage();
        break;
      case '+':
      case '=':
        event.preventDefault();
        this.zoomIn();
        break;
      case '-':
        event.preventDefault();
        this.zoomOut();
        break;
      case '0':
        event.preventDefault();
        this.setZoom('page-fit');
        break;
      case 'r':
        event.preventDefault();
        this.rotate('right');
        break;
      case 'R':
        event.preventDefault();
        this.rotate('left');
        break;
      case 'f':
        event.preventDefault();
        this.toggleFullscreen();
        break;
      case 'Escape':
        // Esc closes the search bar (when open). NEVER emits `close` on the
        // component — that remains the consumer's responsibility per the
        // standalone-embed pattern.
        if (this.#searchBarOpen()) {
          event.preventDefault();
          this.closeSearch();
        }
        break;
      default:
        break;
    }
  }

  // ==========================================
  // TEMPLATE HANDLERS
  // ==========================================

  onPageInputEnter(event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = Number(input.value);
    if (Number.isFinite(value)) {
      this.goToPage(value);
    }
    // Snap input back to the actual current page after clamping.
    input.value = String(this.#activePage());
  }

  onPageInputBlur(event: Event): void {
    const input = event.target as HTMLInputElement;
    input.value = String(this.#activePage());
  }

  protected toggleMenu(): void {
    this.#menuOpen.update(open => !open);
    if (!this.#menuOpen()) return;
    afterNextRender(() => this.#menuItems()[0]?.focus(), { injector: this.#injector });
  }

  protected runMenuAction(action: PdfAction): void {
    action.run();
    if (action.repeatable) return;
    this.#closeMenu();
  }

  protected onMenuFocusOut(event: FocusEvent): void {
    const container = event.currentTarget as HTMLElement;
    if (!container.contains(event.relatedTarget as Node | null)) this.#menuOpen.set(false);
  }

  protected onMenuKeyDown(event: KeyboardEvent): void {
    if (!this.#menuOpen() || event.ctrlKey || event.metaKey || event.altKey) return;
    const items = this.#menuItems();
    const index = items.indexOf(event.target as HTMLButtonElement);
    let target: number;
    switch (event.key) {
      case 'ArrowDown':
        target = (index + 1) % items.length;
        break;
      case 'ArrowUp':
        target = index <= 0 ? items.length - 1 : index - 1;
        break;
      case 'Home':
        target = 0;
        break;
      case 'End':
        target = items.length - 1;
        break;
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        this.#closeMenu();
        return;
      case 'Tab':
        this.#menuOpen.set(false);
        return;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    items[target]?.focus();
  }

  #menuItems(): HTMLButtonElement[] {
    return Array.from(this.menuRef()?.nativeElement.querySelectorAll<HTMLButtonElement>('button:not([disabled])') ?? []);
  }

  #closeMenu(): void {
    this.#menuOpen.set(false);
    this.menuTriggerRef()?.nativeElement.focus({ preventScroll: true });
  }

  /** The user took over scrolling, so stop holding the active hit in view. */
  protected onStagePointerDown(): void {
    this.#followActiveHit = false;
  }

  protected onToolbarWheel(event: WheelEvent): void {
    if (event.ctrlKey || event.metaKey) {
      this.onWheel(event);
      return;
    }

    const stage = this.stageEl()?.nativeElement;
    if (!stage || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    const before = stage.scrollTop;
    let unit = 1;
    if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) unit = Number.parseFloat(getComputedStyle(stage).lineHeight) || 16;
    if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) unit = stage.clientHeight;
    stage.scrollTop += event.deltaY * unit;
    if (stage.scrollTop !== before) event.preventDefault();
  }

  onWheel(event: WheelEvent): void {
    this.#followActiveHit = false;
    // Ctrl/Cmd + wheel = zoom (mirrors PDF readers + most image viewers).
    // Plain wheel = let browser scroll the stage (especially when zoomed in).
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      const factor = event.deltaY < 0 ? 1 + SdPreviewPdf.ZOOM_STEP : 1 - SdPreviewPdf.ZOOM_STEP;
      this.#zoomMode.set(this.#zoom() * factor);
      this.#setZoom(this.#zoom() * factor);
    }
  }

  trackByPage(_i: number, page: number): number {
    return page;
  }

  // ==========================================
  // INTERNALS
  // ==========================================

  #findOutlineItem(id: string, items: readonly PdfOutlineItem[] = this.#outline()): PdfOutlineItem | null {
    for (const item of items) {
      if (item.id === id) return item;
      const nested = this.#findOutlineItem(id, item.children);
      if (nested) return nested;
    }
    return null;
  }

  #focusOutlineRow(id: string): void {
    this.#outlineFocusId.set(id);
    queueMicrotask(() => {
      if (this.#destroyed) return;
      const ref = this.outlineItemRefs().find(candidate => candidate.nativeElement.dataset['outlineId'] === id);
      ref?.nativeElement.focus();
    });
  }

  #setOutline(items: readonly PdfOutlineItem[]): void {
    const expanded = new Set<string>();
    const collect = (nodes: readonly PdfOutlineItem[]): void => {
      for (const item of nodes) {
        if (item.children.length > 0) expanded.add(item.id);
        collect(item.children);
      }
    };
    collect(items);
    this.#outline.set(items);
    this.#outlineExpanded.set(expanded);
    this.#outlineFocusId.set(items[0]?.id ?? null);
  }

  async #loadOutline(doc: SdPdfDocumentProxy, token: number): Promise<readonly PdfOutlineItem[] | null> {
    let rawItems: readonly SdPdfRawOutlineItem[] | null;
    try {
      rawItems = await doc.getOutline();
    } catch {
      return this.#isActiveLoad(token) ? [] : null;
    }
    if (!this.#isActiveLoad(token)) return null;
    return this.#resolveOutlineItems(doc, rawItems ?? [], token, [], 0, { nodes: 0 }, new Set<object>());
  }

  async #resolveOutlineItems(
    doc: SdPdfDocumentProxy,
    rawItems: readonly SdPdfRawOutlineItem[],
    token: number,
    parentPath: readonly number[],
    depth: number,
    traversal: PdfOutlineTraversal,
    ancestors: ReadonlySet<object>
  ): Promise<readonly PdfOutlineItem[] | null> {
    const items: PdfOutlineItem[] = [];
    if (depth >= SdPreviewPdf.OUTLINE_MAX_DEPTH) return items;
    for (let index = 0; index < rawItems.length; index++) {
      if (!this.#isActiveLoad(token)) return null;
      const raw = rawItems[index];
      if (!raw || typeof raw !== 'object' || ancestors.has(raw)) continue;
      if (traversal.nodes >= SdPreviewPdf.OUTLINE_MAX_NODES) break;
      traversal.nodes++;
      const path = [...parentPath, index];
      const page = await this.#resolveOutlinePage(doc, raw, token);
      if (!this.#isActiveLoad(token)) return null;
      const rawChildren = Array.isArray(raw.items) ? raw.items : [];
      const childAncestors = new Set(ancestors);
      childAncestors.add(raw);
      const children = await this.#resolveOutlineItems(doc, rawChildren, token, path, depth + 1, traversal, childAncestors);
      if (!children || !this.#isActiveLoad(token)) return null;
      const safeUrl = this.#safeOutlineUrl(raw.url);
      items.push({
        id: `outline-${path.join('-')}`,
        title: raw.title?.trim() || `Page ${page ?? ''}`.trim(),
        page,
        ...(safeUrl ? { url: safeUrl } : {}),
        children,
      });
    }
    return items;
  }

  async #resolveOutlinePage(doc: SdPdfDocumentProxy, item: SdPdfRawOutlineItem, token: number): Promise<number | null> {
    let destination = item.dest;
    if (typeof destination === 'string') {
      try {
        destination = await doc.getDestination(destination);
      } catch {
        return null;
      }
    }
    if (!this.#isActiveLoad(token) || !Array.isArray(destination) || destination.length === 0) return null;
    const target: unknown = destination[0];
    if (typeof target === 'number') return this.#validOutlinePage(Math.floor(target) + 1, doc.numPages);
    if (!this.#isPdfReference(target)) return null;
    const cached = doc.cachedPageNumber(target);
    if (cached !== null) return this.#validOutlinePage(cached, doc.numPages);
    try {
      const index = await doc.getPageIndex(target);
      return this.#isActiveLoad(token) ? this.#validOutlinePage(index + 1, doc.numPages) : null;
    } catch {
      return null;
    }
  }

  #isPdfReference(value: unknown): value is SdPdfReference {
    return (
      !!value &&
      typeof value === 'object' &&
      'num' in value &&
      'gen' in value &&
      typeof value.num === 'number' &&
      typeof value.gen === 'number'
    );
  }

  #validOutlinePage(page: number, pageCount: number): number | null {
    return Number.isInteger(page) && page >= 1 && page <= pageCount ? page : null;
  }

  #safeOutlineUrl(url: string | null | undefined): string | undefined {
    const value = url?.trim();
    return value && /^(?:https?:\/\/|mailto:)/i.test(value) ? value : undefined;
  }

  #loadFailed(error: unknown, resolving = false): void {
    const source = this.#boundSource();
    const provider = typeof source === 'function';
    const reason = this.#classifyError(error);
    const transient = reason === 'network' || (resolving && reason === 'unknown');
    if (provider && transient && this.retryAttempt() < this.maxRetries) {
      this.retryAttempt.update(count => count + 1);
      void this.#loadDocument(source);
      return;
    }
    // PDF.js and provider errors can contain an entire signed URL.
    this.#emitError(transient ? 'network' : reason, provider ? undefined : this.#errorMessage(error));
  }

  #pageFailed(error: unknown): void {
    if (this.#stage() !== 'ready' || this.#destroyed) return;
    if (this.#classifyError(error) !== 'network') return;
    this.#resumePage = this.#activePage();
    this.#loadFailed(error);
  }

  #finishRecovery(): void {
    if (!this.retryAttempt() && this.#resumePage === null) return;
    if (this.#scrollModeInternal() === 'continuous') {
      // Different pages can fail on successive links. Wait for the whole current window.
      const pages = this.#continuousPages();
      const canvases = this.continuousCanvases();
      if (!pages.length || canvases.length !== pages.length) return;
      const complete = canvases.every(
        ({ nativeElement: canvas }, index) =>
          Number(canvas.dataset['page']) === pages[index] && this.#renderedGeneration.get(canvas) === this.#layoutGeneration
      );
      if (!complete) return;
    }
    this.retryAttempt.set(0);
    this.#resumePage = null;
  }

  async #loadDocument(input: PdfSource | PdfSourceResolver | null | undefined): Promise<void> {
    const token = ++this.#loadToken;
    this.#cancelSource.next();
    this.#providedSource.set(null);
    if (input && this.#browser.isBrowser) this.#stage.set('loading');
    this.#searchToken++;
    this.#cancelQueuedSearch();
    this.#downloadGeneration++;
    this.#cancelLoadingTask();
    this.#cancelRender();
    this.#cancelContinuousRenders();
    this.#cancelThumbnailRenders();
    this.#cancelPrint();
    await this.#destroyDoc();
    if (!this.#isActiveLoad(token)) return;
    this.#revokeAllBlobs();
    this.#releaseTabUrl();
    this.#servedFilename = null;
    this.#thumbnailCacheLru.clear();
    this.#thumbCache.set({});
    this.#setOutline([]);
    this.#clearPageTextCache();
    // Reset search state — results are per-document, but keep the term so a
    // newly-loaded source with the same term gets re-indexed automatically
    // on the next user keystroke. Active index resets unconditionally.
    this.#resetSearchResults();
    this.#loadError.set(null);
    this.#loadProgress.set({ loaded: 0, total: 0 });

    if (!input || !this.#browser.isBrowser) {
      this.#stage.set('empty');
      this.#pdfDoc.set(null);
      this.#meta.set(null);
      this.#activePage.set(1);
      return;
    }

    let src: PdfSource;
    if (typeof input === 'function') {
      try {
        const result = input();
        src = isObservable(result) ? await firstValueFrom(result.pipe(takeUntil(this.#cancelSource))) : await result;
      } catch (error) {
        if (token === this.#loadToken) this.#loadFailed(error, true);
        return;
      }
      if (token !== this.#loadToken) return;
    } else {
      src = input;
    }
    if (Array.isArray(src) || !src || (typeof src === 'string' && !src.trim())) {
      this.#emitError('invalid');
      return;
    }

    let spec: SdPdfDocumentSpec;
    try {
      spec = await this.#normalizeSource(src);
    } catch (err) {
      if (!this.#isActiveLoad(token)) return;
      this.#loadFailed(err);
      return;
    }
    if (!this.#isActiveLoad(token)) return;
    if (this.password()) {
      spec.password = this.password();
    }

    let task: SdPdfLoadingTask;
    try {
      task = this.#pdfjs.getDocument(spec);
      this.#currentLoadingTask = task;
      task.onProgress = (p: { loaded: number; total: number }) => {
        if (!this.#isActiveLoad(token) || this.#currentLoadingTask !== task) return;
        this.#loadProgress.set({ loaded: p.loaded ?? 0, total: p.total ?? 0 });
      };
    } catch (err) {
      if (this.#isActiveLoad(token)) this.#loadFailed(err);
      return;
    }

    let pdfDoc: SdPdfDocumentProxy;
    try {
      pdfDoc = await task.promise;
    } catch (err) {
      if (this.#currentLoadingTask === task) this.#currentLoadingTask = null;
      if (!this.#isActiveLoad(token)) return;
      this.#loadFailed(err);
      return;
    }
    if (this.#currentLoadingTask === task) this.#currentLoadingTask = null;
    if (!this.#isActiveLoad(token)) {
      await this.#destroyDocument(pdfDoc);
      return;
    }

    let meta: PdfMeta;
    try {
      const m = await pdfDoc.getMetadata();
      const info = m?.info ?? {};
      if (this.#isActiveLoad(token)) this.#servedFilename = m?.contentDispositionFilename ?? null;
      meta = {
        title: info.Title,
        author: info.Author,
        subject: info.Subject,
        numPages: pdfDoc.numPages,
      };
    } catch {
      meta = { numPages: pdfDoc.numPages };
    }
    if (!this.#isActiveLoad(token)) {
      await this.#destroyDocument(pdfDoc);
      return;
    }

    const outline = await this.#loadOutline(pdfDoc, token);
    if (!outline || !this.#isActiveLoad(token)) {
      await this.#destroyDocument(pdfDoc);
      return;
    }

    if (typeof input === 'function') this.#providedSource.set(src);
    this.#pdfDoc.set(pdfDoc);
    this.#meta.set(meta);
    this.#setOutline(outline);
    this.#activePage.set(Math.max(1, Math.min(this.#resumePage ?? this.startPage(), pdfDoc.numPages)));
    this.#ensureThumbnailPageVisible(this.#activePage());
    this.#syncLayout();
    this.#stage.set('ready');
    if (this.#resumePage === null) {
      this.#zoom.set(1);
      this.#rotation.set(0);
      this.#zoomMode.set(this.initialZoom());
    }
    this.#resetContinuousLayout(pdfDoc.numPages);

    if (!this.#destroyed) {
      this.loaded.emit({ totalPages: pdfDoc.numPages, meta });
      this.pageChange.emit(this.#activePage());
    }

    if (this.#scrollModeInternal() === 'continuous') {
      this.#positionContinuousPage(this.#activePage());
    }
  }

  async #renderActivePage(): Promise<void> {
    const pdfDoc = this.#pdfDoc();
    if (!pdfDoc) return;
    const token = ++this.#renderToken;
    const pageNum = this.#activePage();
    let page: SdPdfPageProxy;
    try {
      page = await pdfDoc.getPage(pageNum);
    } catch (error) {
      if (token === this.#renderToken && this.#pdfDoc() === pdfDoc) this.#pageFailed(error);
      return;
    }
    if (token !== this.#renderToken || this.#destroyed || this.#pdfDoc() !== pdfDoc) {
      page.cleanup();
      return;
    }

    const canvas = this.pageCanvasRef()?.nativeElement;
    if (!canvas) {
      page.cleanup();
      return;
    }

    const rotation = this.#rotation();
    const baseViewport = page.getViewport({ scale: 1, rotation });
    const scale = this.#resolveScale(baseViewport);
    this.#zoom.set(scale);
    const { logicalViewport, renderViewport } = this.#canvasViewports(page, scale, rotation);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      page.cleanup();
      return;
    }

    canvas.width = Math.floor(renderViewport.width);
    canvas.height = Math.floor(renderViewport.height);
    canvas.style.width = `${logicalViewport.width}px`;
    canvas.style.height = `${logicalViewport.height}px`;
    this.#scaleTextLayer(canvas, pageNum, scale);

    this.#cancelRender();
    const renderTask = page.render({ canvasContext: ctx, viewport: renderViewport });
    this.#currentRenderTask = renderTask;
    const isCurrent = (): boolean => token === this.#renderToken && !this.#destroyed && this.#pdfDoc() === pdfDoc;
    try {
      await renderTask.promise;
      if (!isCurrent()) return;
      this.#finishRecovery();
      this.zoomChange.emit(scale);
      await this.#renderTextLayer(pdfDoc, page, pageNum, canvas, logicalViewport, isCurrent);
    } catch (error) {
      if (isCurrent()) this.#pageFailed(error);
    } finally {
      if (this.#currentRenderTask === renderTask) this.#currentRenderTask = null;
      page.cleanup();
    }
  }

  #resolveScale(baseViewport: SdPdfViewport): number {
    const mode = this.#zoomMode();
    if (typeof mode === 'number') {
      return Math.min(SdPreviewPdf.MAX_ZOOM, Math.max(SdPreviewPdf.MIN_ZOOM, mode));
    }
    if (mode === 'page-actual') return 1;
    const stage = this.stageEl()?.nativeElement;
    if (!stage) return 1;
    // The client box excludes classic scrollbars but still includes the stage padding.
    const style = getComputedStyle(stage);
    const availW = Math.max(1, stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight));
    const availH = Math.max(1, stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom));
    if (mode === 'page-width') {
      return availW / baseViewport.width;
    }
    // page-fit
    return Math.min(availW / baseViewport.width, availH / baseViewport.height);
  }

  #canvasViewports(
    page: SdPdfPageProxy,
    scale: number,
    rotation?: number,
    pixelRatio = this.#browser.devicePixelRatio ?? 1
  ): { logicalViewport: SdPdfViewport; renderViewport: SdPdfViewport } {
    const logicalViewport = page.getViewport({ scale, rotation });
    const width = Math.max(1, logicalViewport.width);
    const height = Math.max(1, logicalViewport.height);
    const factor = Math.min(
      pixelRatio,
      SdPreviewPdf.MAX_CANVAS_DIMENSION / width,
      SdPreviewPdf.MAX_CANVAS_DIMENSION / height,
      Math.sqrt(SdPreviewPdf.MAX_CANVAS_PIXELS / (width * height))
    );
    return {
      logicalViewport,
      renderViewport: factor !== 1 ? page.getViewport({ scale: scale * factor, rotation }) : logicalViewport,
    };
  }

  #cancelRender(): void {
    if (this.#currentRenderTask) {
      try {
        this.#currentRenderTask.cancel();
      } catch {
        /* ignore */
      }
      this.#currentRenderTask = null;
    }
  }

  onStageScroll(): void {
    const top = this.stageEl()?.nativeElement.scrollTop;
    // The browser reports a scroll of its own when a hidden viewer comes back.
    if (top === undefined || this.#layoutPaused || !this.#isLaidOut()) return;
    this.#readingTop = top;
    if (this.#pendingScrollTop() !== null || this.#appliedScrollTop === top) return;
    this.#appliedScrollTop = null;
    this.#updateContinuousWindow(true);
  }

  #cancelLoadingTask(): void {
    const task = this.#currentLoadingTask;
    this.#currentLoadingTask = null;
    if (!task?.destroy) return;
    try {
      void Promise.resolve(task.destroy()).catch(() => undefined);
    } catch {
      return;
    }
  }

  #cancelPrint(): void {
    this.#printGeneration++;
    this.#cancelPrintJob();
  }

  #cancelPrintJob(): void {
    const job = this.#currentPrintJob;
    this.#currentPrintJob = null;
    this.#printProgress.set(null);
    job?.cancel();
  }

  #isActiveLoad(token: number): boolean {
    return !this.#destroyed && token === this.#loadToken;
  }

  #isCurrentDownload(generation: number, source: PdfSource | null, doc: SdPdfDocumentProxy | null): boolean {
    return !this.#destroyed && generation === this.#downloadGeneration && this.#resolvedSource() === source && this.#pdfDoc() === doc;
  }

  async #destroyDocument(doc: SdPdfDocumentProxy): Promise<void> {
    try {
      await doc.destroy();
    } catch {
      return;
    }
  }

  async #destroyDoc(): Promise<void> {
    const doc = this.#pdfDoc();
    if (!doc) return;
    this.#pdfDoc.set(null);
    await this.#destroyDocument(doc);
  }

  #setZoom(value: number): void {
    const clamped = Math.min(SdPreviewPdf.MAX_ZOOM, Math.max(SdPreviewPdf.MIN_ZOOM, value));
    this.#zoom.set(clamped);
    if (this.#scrollModeInternal() === 'continuous') this.#invalidateContinuousLayout();
    else void this.#renderActivePage();
  }

  async #normalizeSource(src: PdfSource): Promise<SdPdfDocumentSpec> {
    if (typeof src === 'string') {
      this.#filename.set(this.#guessName(src));
      const headers = this.httpHeaders();
      const spec: SdPdfDocumentSpec = { url: src };
      if (headers) spec.httpHeaders = headers;
      return spec;
    }
    if (this.#browser.isFile(src)) {
      this.#filename.set(src.name);
      this.#fileSize.set(src.size);
      const buf = await src.arrayBuffer();
      return { data: new Uint8Array(buf) };
    }
    if (this.#browser.isBlob(src)) {
      this.#filename.set('document.pdf');
      this.#fileSize.set(src.size);
      const buf = await src.arrayBuffer();
      return { data: new Uint8Array(buf) };
    }
    if (src instanceof ArrayBuffer) {
      this.#filename.set('document.pdf');
      this.#fileSize.set(src.byteLength);
      return { data: new Uint8Array(src.slice(0)) };
    }
    if (src instanceof Uint8Array) {
      this.#filename.set('document.pdf');
      this.#fileSize.set(src.byteLength);
      return { data: new Uint8Array(src) };
    }
    if (src && typeof src === 'object') {
      if ('url' in src && typeof src.url === 'string') {
        this.#filename.set(this.#guessName(src.url));
        const spec: SdPdfDocumentSpec = { url: src.url };
        // Caller-provided headers win over the [httpHeaders] input.
        const headers = src.httpHeaders ?? this.httpHeaders();
        if (headers) spec.httpHeaders = headers;
        if (src.withCredentials) spec.withCredentials = true;
        return spec;
      }
      if ('data' in src && (src.data instanceof ArrayBuffer || src.data instanceof Uint8Array)) {
        this.#filename.set('document.pdf');
        const data = src.data instanceof ArrayBuffer ? new Uint8Array(src.data.slice(0)) : new Uint8Array(src.data);
        this.#fileSize.set(data.byteLength);
        return { data };
      }
    }
    throw new Error('Unsupported PDF source');
  }

  #guessName(url: string): string {
    const path = url.split(/[?#]/)[0];
    const last = path.substring(path.lastIndexOf('/') + 1);
    try {
      return decodeURIComponent(last) || 'document.pdf';
    } catch {
      return last;
    }
  }

  /** Map any thrown value into a {reason} we can render. */
  #classifyError(err: unknown): PdfErrorReason {
    if (!err) return 'unknown';
    // pdfjs throws named exception classes — we sniff by name to avoid
    // importing the constructors (keeps the bundle smaller).
    const name = (err as { name?: string }).name;
    if (name === 'PasswordException') return 'password';
    if (name === 'InvalidPDFException') return 'invalid';
    const status = (err as { status?: number }).status;
    if (name === 'ResponseException' || (typeof status === 'number' && (status === 0 || status >= 400))) return 'network';
    if (name === 'MissingPDFException' || name === 'UnexpectedResponseException') {
      return 'network';
    }
    if (err instanceof Error && /network|fetch|cors|unexpected server response/i.test(err.message)) {
      return 'network';
    }
    return 'unknown';
  }

  #errorMessage(err: unknown): string | undefined {
    if (err instanceof Error && !err.message.includes('?')) return err.message;
    return undefined;
  }

  #emitError(reason: PdfErrorReason, message?: string): void {
    const ev: PdfErrorEvent = { reason, message };
    this.#loadError.set(ev);
    this.#stage.set('error');
    this.loadError.emit(ev);
  }

  #revokeAllBlobs(): void {
    for (const url of this.#ownedBlobUrls) {
      this.#browser.revokeObjectUrl(url);
    }
    this.#ownedBlobUrls.clear();
  }

  /** URLs such as `/files/42/download` carry no file name, so prefer the server's name, then the title. */
  #downloadName(): string {
    const isPdfName = (name: string | null | undefined): boolean => !!name && /\.pdf$/i.test(name);
    const guessed = this.#filename();
    const name = this.#servedFilename ?? (isPdfName(guessed) ? guessed : this.title()?.trim() || guessed);
    return isPdfName(name) ? name : `${name}.pdf`;
  }

  #sourceUrl(source: PdfSource): string | null {
    if (typeof source === 'string') return source;
    return 'url' in source && typeof source.url === 'string' ? source.url : null;
  }

  /** The absolute URL of a source that a tab may open as it is, or `null` when the tab needs the bytes. */
  #crossOriginHref(source: PdfSource): string | null {
    if (this.#requiresLoadedDocumentBytes(source)) return null;
    // `baseURI` is what the browser resolves the link against, `<base href>` included.
    const href = sdParseUrl(this.#sourceUrl(source), this.#hostEl.nativeElement.baseURI)?.href;
    return href && ɵsdIsCrossOriginHttpUrl(href) ? href : null;
  }

  /** The caller's own file or bytes as a PDF blob, or `null` for a URL source. */
  #sourceBlob(source: PdfSource): Blob | null {
    if (typeof source === 'string') return null;
    if (this.#browser.isFile(source) || this.#browser.isBlob(source)) {
      return source.type === 'application/pdf' ? source : source.slice(0, source.size, 'application/pdf');
    }
    const raw = source instanceof ArrayBuffer || source instanceof Uint8Array ? source : 'data' in source ? source.data : null;
    return raw ? this.#browser.createPdfBlob(raw instanceof Uint8Array ? new Uint8Array(raw) : new Uint8Array(raw.slice(0))) : null;
  }

  async #documentBlob(doc: SdPdfDocumentProxy): Promise<Blob | null> {
    try {
      return this.#browser.createPdfBlob(new Uint8Array(await doc.getData()));
    } catch {
      return null;
    }
  }

  async #linkBlob(url: string): Promise<Blob | null> {
    try {
      const response = await fetch(url);
      if (!response.ok) return null;
      const body = await response.blob();
      return body.slice(0, body.size, 'application/pdf');
    } catch {
      return null;
    }
  }

  /** One object URL per document serves every tab. It outlives the document long enough for a tab to load it. */
  #releaseTabUrl(): void {
    const url = this.#tabUrl;
    this.#tabUrl = null;
    if (!url) return;
    this.#zone.runOutsideAngular(() => setTimeout(() => this.#browser.revokeObjectUrl(url), SdPreviewPdf.TAB_URL_GRACE_MS));
  }

  #requiresLoadedDocumentBytes(source: PdfSource): boolean {
    if (typeof source === 'string') return !!this.httpHeaders();
    if (!('url' in source) || typeof source.url !== 'string') return false;
    return !!source.httpHeaders || !!source.withCredentials || !!this.httpHeaders();
  }

  #trackTemporaryDownloadUrl(url: string | null): string | null {
    if (url) this.#ownedBlobUrls.add(url);
    return url;
  }

  #scheduleTemporaryDownloadUrlRelease(url: string): void {
    const release = (): void => {
      if (!this.#ownedBlobUrls.delete(url)) return;
      this.#browser.revokeObjectUrl(url);
    };
    if (this.#browser.scheduleFrame(() => release()) === null) queueMicrotask(release);
  }

  // ==========================================
  // SEARCH HELPERS
  // ==========================================

  /**
   * The term is matched literally. Whole-word uses explicit Unicode classes because `\b` treats
   * letters such as `đ` as a boundary. Any run of spaces in the term also matches a line break.
   */
  #buildSearchRegex(term: string, caseSensitive: boolean, wholeWord: boolean): RegExp | null {
    if (!term) return null;
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    const flags = (caseSensitive ? 'g' : 'gi') + 'u';
    const wordCharacter = '[\\p{L}\\p{M}\\p{N}\\p{Pc}]';
    const pattern = wholeWord ? '(?<!' + wordCharacter + ')' + escaped + '(?!' + wordCharacter + ')' : escaped;
    try {
      return new RegExp(pattern, flags);
    } catch {
      return null;
    }
  }

  /**
   * Fetch (and cache) the plain text of a single page. We normalize to NFC
   * so the same Vietnamese letter encoded as composed vs decomposed sequences
   * (NFD) matches the same search term — pdfjs has been seen to return NFD
   * in some PDFs.
   */
  async #getPageText(doc: SdPdfDocumentProxy, pageNum: number, searchToken: number, scan: PdfPageTextScan): Promise<string> {
    const cached = scan.staged.get(pageNum) ?? scan.snapshot.get(pageNum);
    if (cached !== undefined) {
      this.#stagePageText(scan, pageNum, cached);
      return cached;
    }
    let page: SdPdfPageProxy;
    try {
      page = await doc.getPage(pageNum);
    } catch {
      return '';
    }
    let text = '';
    try {
      text = mapPdfText(await page.getTextContent()).text;
    } catch {
      text = '';
    } finally {
      page.cleanup();
    }
    if (searchToken === this.#searchToken && this.#pdfDoc() === doc && !this.#destroyed) {
      this.#stagePageText(scan, pageNum, text);
    }
    return text;
  }

  #stagePageText(scan: PdfPageTextScan, pageNum: number, text: string): void {
    scan.staged.delete(pageNum);
    scan.staged.set(pageNum, text);
    while (scan.staged.size > SdPreviewPdf.MAX_PAGE_TEXT_CACHE_PAGES) {
      const oldestPage = scan.staged.keys().next().value as number | undefined;
      if (oldestPage === undefined) break;
      scan.staged.delete(oldestPage);
    }
  }

  #commitPageTextScan(scan: PdfPageTextScan): void {
    for (const [pageNum, text] of scan.staged) this.#cachePageText(pageNum, text);
  }

  #cachePageText(pageNum: number, text: string): void {
    this.#pageTextCache.delete(pageNum);
    this.#pageTextCache.set(pageNum, text);
    while (this.#pageTextCache.size > SdPreviewPdf.MAX_PAGE_TEXT_CACHE_PAGES) {
      const oldestPage = this.#pageTextCache.keys().next().value as number | undefined;
      if (oldestPage === undefined) break;
      this.#pageTextCache.delete(oldestPage);
    }
    this.#pageTextCacheSize.set(this.#pageTextCache.size);
  }

  #clearPageTextCache(): void {
    this.#pageTextCache.clear();
    this.#pageTextCacheSize.set(0);
  }

  #emitSearchChange(): void {
    this.searchChange.emit({
      term: this.searchTerm(),
      total: this.#searchResults().length,
      current: this.#searchActiveIndex() + 1, // 1-based; 0 when no active
      truncated: this.#searchTruncated(),
    });
  }

  // ==========================================
  // TEXT LAYER + HIGHLIGHTS
  // ==========================================

  #textLayerOf(canvas: HTMLCanvasElement): HTMLElement | null {
    return canvas.parentElement?.querySelector<HTMLElement>(`.${PDF_TEXT_LAYER_CLASS}`) ?? null;
  }

  #mountedPageText(pageNumber: number): PdfPageText | null {
    for (const canvas of this.continuousCanvases()) {
      const container = this.#textLayerOf(canvas.nativeElement);
      const text = container ? this.#pageTexts.get(container) : undefined;
      if (text?.ready && text.pageNumber === pageNumber && text.doc === this.#pdfDoc()) return text;
    }
    return null;
  }

  /** Scale the text with its canvas at once. Text of another page is removed before the new page is drawn. */
  #scaleTextLayer(canvas: HTMLCanvasElement, pageNumber: number, scale: number): void {
    const container = this.#textLayerOf(canvas);
    if (!container) return;
    container.style.setProperty('--scale-factor', `${scale}`);
    const current = this.#pageTexts.get(container);
    if (!current || (current.doc === this.#pdfDoc() && current.pageNumber === pageNumber)) return;
    current.layer.cancel();
    this.#pageTexts.delete(container);
    container.replaceChildren();
    this.#highlightLayerOf(container)?.replaceChildren();
  }

  async #renderTextLayer(
    doc: SdPdfDocumentProxy,
    page: SdPdfPageProxy,
    pageNumber: number,
    canvas: HTMLCanvasElement,
    viewport: SdPdfViewport,
    isCurrent: () => boolean
  ): Promise<void> {
    const TextLayer = this.#pdfjs.TextLayer;
    const container = this.#textLayerOf(canvas);
    if (!TextLayer || !container) return;
    const current = this.#pageTexts.get(container);
    if (current?.ready) {
      // Same page at another zoom or rotation: keep the elements, and with them the user's selection.
      current.layer.update({ viewport });
      this.#highlightVersion.update(version => version + 1);
      return;
    }
    let text: PdfPageText | null = null;
    try {
      const content = await page.getTextContent();
      if (!isCurrent() || !content || typeof content !== 'object') return;
      current?.layer.cancel();
      container.replaceChildren();
      const layer = new TextLayer({ textContentSource: content, container, viewport });
      text = { doc, pageNumber, layer, map: mapPdfText(content), ready: false };
      this.#pageTexts.set(container, text);
      await layer.render();
      if (this.#pageTexts.get(container) !== text) return;
      closePdfTextLayer(container);
      text.ready = true;
      this.#highlightVersion.update(version => version + 1);
    } catch {
      // A page without readable text stays a plain image.
      if (text && this.#pageTexts.get(container) === text) this.#pageTexts.delete(container);
    }
  }

  #highlightLayerOf(container: HTMLElement): HTMLElement | null {
    return container.parentElement?.querySelector<HTMLElement>(`.${PDF_HIGHLIGHT_LAYER_CLASS}`) ?? null;
  }

  #drawHighlights(): void {
    const stage = this.stageEl()?.nativeElement;
    if (!stage) return;
    const results = this.#searchResults();
    const expression = this.#resultExpression;
    const activeIndex = this.#searchActiveIndex();
    let activeMark: HTMLElement | null = null;
    for (const container of Array.from(stage.querySelectorAll<HTMLElement>(`.${PDF_TEXT_LAYER_CLASS}`))) {
      const layer = this.#highlightLayerOf(container);
      if (!layer) continue;
      if (layer.childElementCount) layer.replaceChildren();
      const text = this.#pageTexts.get(container);
      if (!text?.ready || !expression || results.length === 0) continue;
      // The page gives the same matches in the same order, so its nth match is its nth result.
      const firstIndex = results.findIndex(result => result.page === text.pageNumber);
      if (firstIndex < 0) continue;
      const count = results.filter(result => result.page === text.pageNumber).length;
      findPdfMatches(text.map.text, expression, count).forEach((match, index) => {
        const active = firstIndex + index === activeIndex;
        const mark = drawPdfMatch(layer, measurePdfMatch(text.map, match, text.layer.textDivs), active);
        if (active) activeMark = mark;
      });
    }
    if (activeMark && this.#followActiveHit && this.#isLaidOutUpTo(activeMark)) this.#scrollToMark(stage, activeMark);
  }

  /** After a resize or zoom, pages change size one by one. A hit has no final position until the pages above it did. */
  #isLaidOutUpTo(mark: HTMLElement): boolean {
    return this.continuousCanvases()
      .map(ref => ref.nativeElement)
      .filter(canvas => !(mark.compareDocumentPosition(canvas) & Node.DOCUMENT_POSITION_FOLLOWING))
      .every(canvas => this.#renderedGeneration.get(canvas) === this.#layoutGeneration);
  }

  #scrollToMark(stage: HTMLElement, mark: HTMLElement): void {
    const view = stage.getBoundingClientRect();
    const box = mark.getBoundingClientRect();
    // The find panel covers the top of the stage.
    const coveredTop = this.#searchBarOpen() ? 64 : 16;
    if (box.top < view.top + coveredTop || box.bottom > view.top + stage.clientHeight - 16) {
      const centred = stage.scrollTop + box.top - view.top - (stage.clientHeight - box.height) / 2;
      const top = Math.max(0, Math.min(centred, stage.scrollHeight - stage.clientHeight));
      // A hit at the scroll limit can stay outside the inset. Ignore the same offset and browser rounding.
      if (Math.abs(top - stage.scrollTop) >= 1) {
        if (this.#scrollModeInternal() === 'continuous') this.#setContinuousOffset(top);
        else stage.scrollTop = top;
      }
    }
    if (box.left < view.left || box.right > view.left + stage.clientWidth) {
      stage.scrollLeft += box.left - view.left - (stage.clientWidth - box.width) / 2;
    }
  }

  #onScrollModeChanged(): void {
    if (this.#destroyed || this.#stage() !== 'ready') return;
    if (this.#scrollModeInternal() === 'continuous') {
      this.#cancelRender();
      this.#resetContinuousLayout(this.numPages());
      this.#positionContinuousPage(this.#activePage());
      return;
    }
    this.#cancelContinuousRenders();
    this.#continuousPages.set([]);
    this.#continuousTopSpacer.set(0);
    this.#continuousBottomSpacer.set(0);
    const stage = this.stageEl()?.nativeElement;
    this.#readingTop = 0;
    if (stage) stage.scrollTop = 0;
  }

  #estimatedContinuousHeight(): number {
    const rotated = this.#rotation() % 180 !== 0;
    const baseViewport: SdPdfViewport = rotated ? { width: 792, height: 612 } : { width: 612, height: 792 };
    return Math.max(1, baseViewport.height * this.#resolveScale(baseViewport));
  }

  #resetContinuousLayout(pageCount: number): void {
    const estimate = this.#estimatedContinuousHeight();
    this.#setPageHeights(
      Array.from({ length: pageCount }, () => estimate),
      estimate
    );
  }

  /** Fits the known heights to the new scale. Going back to the estimate would move the reader each time the viewer is shown again. */
  #rescaleContinuousLayout(): void {
    const { estimate: previous, rotation } = this.#heightBasis;
    if (rotation !== this.#rotation() || this.#pageHeights.length !== this.numPages()) {
      this.#resetContinuousLayout(this.numPages());
      return;
    }
    const estimate = this.#estimatedContinuousHeight();
    this.#setPageHeights(
      this.#pageHeights.map(height => (height * estimate) / previous),
      estimate
    );
  }

  #setPageHeights(heights: number[], estimate: number): void {
    this.#pageHeights = heights;
    this.#heightBasis = { estimate, rotation: this.#rotation() };
    this.#heightIndex.reset(heights);
    this.#continuousHeightVersion.update(version => version + 1);
  }

  #continuousPageIndexAt(offset: number): number {
    return this.#heightIndex.indexAt(offset);
  }

  /** `false` while the viewer is hidden: it has no size, its scroll offset reads 0 and nothing can be fitted to it. */
  #isLaidOut(): boolean {
    const stage = this.stageEl()?.nativeElement;
    return !!stage && stage.clientWidth > 0 && stage.clientHeight > 0;
  }

  /** The offset to keep when the layout changes, also while the viewer is hidden or just came back. */
  #currentScrollTop(): number {
    const pending = this.#pendingScrollTop();
    if (pending !== null) return pending;
    return this.#layoutPaused || !this.#isLaidOut() ? this.#readingTop : this.stageEl()!.nativeElement.scrollTop;
  }

  #updateContinuousWindow(updateActivePage: boolean): void {
    const stage = this.stageEl()?.nativeElement;
    const pageCount = this.#pageHeights.length;
    if (!stage || pageCount === 0 || this.#scrollModeInternal() !== 'continuous') return;
    const viewportHeight = Math.max(1, stage.clientHeight || stage.getBoundingClientRect().height || 1);
    const top = this.#currentScrollTop();
    const firstVisible = this.#continuousPageIndexAt(top);
    const lastVisible = this.#continuousPageIndexAt(top + viewportHeight - 1);
    let first = Math.max(0, firstVisible - 1);
    let last = Math.min(pageCount - 1, lastVisible + 1);
    const selected = selectedPdfPages(stage);
    if (selected) {
      const from = Math.min(first, selected.first - 1);
      const to = Math.max(last, selected.last - 1);
      if (to - from < SdPreviewPdf.MAX_SELECTED_PAGES && to < pageCount) [first, last] = [from, to];
    }
    const pages = Array.from({ length: last - first + 1 }, (_, index) => first + index + 1);
    this.#continuousPages.set(pages);
    this.#continuousTopSpacer.set(this.#heightIndex.offsetAt(first));
    const renderedEnd = this.#heightIndex.offsetAt(last) + this.#pageHeights[last];
    this.#continuousBottomSpacer.set(Math.max(0, this.#heightIndex.total() - renderedEnd));

    const retained = new Set(pages);
    for (const [pageNumber, task] of this.#continuousTasks) {
      if (retained.has(pageNumber)) continue;
      task.cancel();
      this.#continuousTasks.delete(pageNumber);
    }

    if (!updateActivePage) return;
    let midpointPage = this.#continuousPageIndexAt(top + viewportHeight / 2) + 1;
    if (top <= 0) midpointPage = 1;
    else if (stage.scrollHeight > viewportHeight && top + viewportHeight >= stage.scrollHeight - 1) midpointPage = pageCount;
    if (midpointPage === this.#activePage()) return;
    this.#activePage.set(midpointPage);
    if (!this.#destroyed) this.pageChange.emit(midpointPage);
  }

  #positionContinuousPage(pageNumber: number): void {
    this.#setContinuousOffset(this.#heightIndex.offsetAt(pageNumber - 1));
    this.#rescheduleContinuousRenders();
  }

  #setContinuousOffset(offset: number): void {
    const stage = this.stageEl()?.nativeElement;
    if (stage && !this.#isLaidOut()) this.#pendingScrollTop.set(offset);
    else if (stage) {
      stage.scrollTop = offset;
      this.#appliedScrollTop = this.#readingTop = stage.scrollTop;
      this.#pendingScrollTop.set(Math.abs(stage.scrollTop - offset) > 1 ? offset : null);
    }
    this.#updateContinuousWindow(false);
  }

  #invalidateContinuousLayout(): void {
    if (!this.#pageHeights.length) return;
    const top = this.#currentScrollTop();
    const anchorIndex = this.#continuousPageIndexAt(top);
    const oldHeight = this.#pageHeights[anchorIndex] || 1;
    const oldOffset = this.#heightIndex.offsetAt(anchorIndex);
    const anchorRatio = Math.max(0, Math.min(1, (top - oldOffset) / oldHeight));
    this.#cancelContinuousRenders();
    this.#rescaleContinuousLayout();
    this.#setContinuousOffset(this.#heightIndex.offsetAt(anchorIndex) + this.#pageHeights[anchorIndex] * anchorRatio);
    this.#rescheduleContinuousRenders();
  }

  #rescheduleContinuousRenders(): void {
    queueMicrotask(() => {
      if (this.#destroyed || this.#scrollModeInternal() !== 'continuous') return;
      this.#scheduleContinuousRenders(this.continuousCanvases().map(ref => ref.nativeElement));
    });
  }

  #scheduleContinuousRenders(canvases: HTMLCanvasElement[]): void {
    if (this.#continuousFrame !== null) this.#browser.cancelFrame(this.#continuousFrame);
    if (canvases.length === 0 || this.#scrollModeInternal() !== 'continuous') {
      this.#continuousFrame = null;
      return;
    }
    this.#continuousFrame = this.#browser.scheduleFrame(() => {
      this.#continuousFrame = null;
      for (const canvas of canvases) void this.#renderContinuousCanvas(canvas);
    });
  }

  async #renderContinuousCanvas(canvas: HTMLCanvasElement): Promise<void> {
    const pageNumber = Number(canvas.getAttribute('data-page'));
    const doc = this.#pdfDoc();
    const generation = this.#layoutGeneration;
    if (
      !doc ||
      this.#renderedGeneration.get(canvas) === generation ||
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      this.#continuousTasks.has(pageNumber) ||
      this.#continuousReservations.has(pageNumber)
    )
      return;
    const reservation = { generation };
    this.#continuousReservations.set(pageNumber, reservation);
    let page: SdPdfPageProxy | null = null;
    try {
      page = await doc.getPage(pageNumber);
      // A hidden viewer has no width to fit the page to. It renders when it is shown again.
      if (!this.#isCurrentContinuousPage(doc, generation, pageNumber) || !this.#isLaidOut()) return;
      const rotation = this.#rotation();
      const baseViewport = page.getViewport({ scale: 1, rotation });
      const scale = this.#resolveScale(baseViewport);
      const { logicalViewport, renderViewport } = this.#canvasViewports(page, scale, rotation);
      const context = canvas.getContext('2d');
      if (!context) return;
      canvas.width = Math.floor(renderViewport.width);
      canvas.height = Math.floor(renderViewport.height);
      canvas.style.width = `${logicalViewport.width}px`;
      canvas.style.height = `${logicalViewport.height}px`;
      this.#scaleTextLayer(canvas, pageNumber, scale);
      const task = page.render({ canvasContext: context, viewport: renderViewport });
      this.#continuousTasks.set(pageNumber, task);
      try {
        await task.promise;
      } finally {
        if (this.#continuousTasks.get(pageNumber) === task) this.#continuousTasks.delete(pageNumber);
      }
      if (!this.#isCurrentContinuousPage(doc, generation, pageNumber)) return;
      this.#renderedGeneration.set(canvas, generation);
      this.#updateContinuousMeasurement(pageNumber, logicalViewport.height);
      this.#finishRecovery();
      this.#zoom.set(scale);
      this.zoomChange.emit(scale);
      await this.#renderTextLayer(doc, page, pageNumber, canvas, logicalViewport, () =>
        this.#isCurrentContinuousPage(doc, generation, pageNumber)
      );
    } catch (error) {
      if (this.#isCurrentContinuousPage(doc, generation, pageNumber)) this.#pageFailed(error);
    } finally {
      if (this.#continuousReservations.get(pageNumber) === reservation) this.#continuousReservations.delete(pageNumber);
      page?.cleanup();
    }
  }

  #isCurrentContinuousPage(doc: SdPdfDocumentProxy, generation: number, pageNumber: number): boolean {
    return (
      !this.#destroyed && this.#pdfDoc() === doc && this.#layoutGeneration === generation && this.#continuousPages().includes(pageNumber)
    );
  }

  #updateContinuousMeasurement(pageNumber: number, height: number): void {
    const index = pageNumber - 1;
    if (!Number.isFinite(height) || height <= 0 || Math.abs((this.#pageHeights[index] ?? 0) - height) < 0.5) return;
    const top = this.#currentScrollTop();
    const anchorIndex = this.#continuousPageIndexAt(top);
    const anchorDelta = top - this.#heightIndex.offsetAt(anchorIndex);
    this.#pageHeights[index] = height;
    this.#heightIndex.updateHeight(index, height);
    this.#continuousHeightVersion.update(version => version + 1);
    this.#setContinuousOffset(this.#heightIndex.offsetAt(anchorIndex) + anchorDelta);
  }

  #cancelContinuousRenders(): void {
    this.#appliedScrollTop = null;
    this.#pendingScrollTop.set(null);
    this.#layoutGeneration++;
    if (this.#continuousFrame !== null) {
      this.#browser.cancelFrame(this.#continuousFrame);
      this.#continuousFrame = null;
    }
    for (const task of this.#continuousTasks.values()) task.cancel();
    this.#continuousTasks.clear();
    this.#continuousReservations.clear();
  }

  // ==========================================
  // THUMBNAIL HELPERS
  // ==========================================

  /**
   * Rebind the IntersectionObserver to whatever set of thumbnail canvases is
   * currently mounted. Called from an effect that tracks `thumbCanvases()`.
   */
  #syncThumbObserver(canvases: HTMLCanvasElement[]): void {
    this.#thumbObserverCleanup?.();
    this.#thumbObserverCleanup = null;
    const currentPages = new Set(canvases.map(canvas => Number(canvas.getAttribute('data-page'))).filter(page => Number.isFinite(page)));
    this.#cancelThumbnailWorkOutside(currentPages);
    if (canvases.length === 0) {
      return;
    }
    this.#thumbObserverCleanup = this.#browser.observeIntersections(
      canvases,
      entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const canvas = canvases.find(candidate => candidate === entry.target);
          if (!canvas) continue;
          const n = Number(canvas.getAttribute('data-page'));
          if (!Number.isFinite(n)) continue;
          void this.#renderThumbnail(n, canvas);
        }
      },
      { rootMargin: '120px 0px 120px 0px', threshold: 0.01 }
    );
  }

  #ensureThumbnailPageVisible(pageNumber: number): void {
    const start = this.#thumbnailWindowStart();
    const end = start + SdPreviewPdf.THUMBNAIL_WINDOW_SIZE;
    if (pageNumber > start && pageNumber <= end) return;
    const centered = pageNumber - 1 - Math.floor(SdPreviewPdf.THUMBNAIL_WINDOW_SIZE / 2);
    const next = Math.max(0, Math.min(centered, Math.max(0, this.numPages() - SdPreviewPdf.THUMBNAIL_WINDOW_SIZE)));
    this.#thumbnailWindowStart.set(next);
    queueMicrotask(() => {
      const content = this.sidebarContentRef()?.nativeElement;
      if (content && this.#sidebarModeInternal() === 'thumbnails') {
        content.scrollTop = next * SdPreviewPdf.THUMBNAIL_ITEM_HEIGHT;
      }
    });
  }

  /**
   * Render a single page into a sidebar thumbnail canvas at ~140px width.
   * Reserved in `#thumbnailWork` before getPage() so rapid scroll bounces
   * cannot start duplicate work for the same mounted page.
   *
   * Visible for testing — tests can stub `getPage()` on the fake doc to
   * assert this method calls `render(...)` with the right page argument.
   */
  async renderThumbnailForPage(pageNum: number): Promise<void> {
    const canvas = this.thumbCanvases()
      .map(r => r.nativeElement)
      .find(c => Number(c.getAttribute('data-page')) === pageNum);
    if (!canvas) return;
    return this.#renderThumbnail(pageNum, canvas);
  }

  async #renderThumbnail(pageNum: number, canvas: HTMLCanvasElement): Promise<void> {
    const doc = this.#pdfDoc();
    if (!doc) return;
    if (this.#thumbnailWork.has(pageNum)) return;
    const cachedThumbnail = this.#getCachedThumbnail(pageNum);
    if (cachedThumbnail) {
      this.#paintCachedThumb(canvas, cachedThumbnail, this.#loadToken);
      return;
    }
    const loadToken = this.#loadToken;
    const work: PdfThumbnailWork = {
      loadToken,
      cancelled: false,
      renderTask: null,
      slotState: 'new',
      resumeSlot: null,
    };
    this.#thumbnailWork.set(pageNum, work);
    this.#thumbnailWorkCount.set(this.#thumbnailWork.size);
    let page: SdPdfPageProxy | null = null;
    let acquiredSlot = false;
    try {
      acquiredSlot = await this.#acquireThumbnailSlot(work);
      if (!acquiredSlot || !this.#isThumbnailWorkActive(pageNum, work, doc)) return;
      page = await doc.getPage(pageNum);
      if (!this.#isThumbnailWorkActive(pageNum, work, doc)) return;
      const baseViewport = page.getViewport({ scale: 1 });
      const scale = 140 / Math.max(1, baseViewport.width);
      const { logicalViewport, renderViewport } = this.#canvasViewports(page, scale, undefined, 1);
      canvas.width = Math.floor(renderViewport.width);
      canvas.height = Math.floor(renderViewport.height);
      canvas.style.width = `${logicalViewport.width}px`;
      canvas.style.height = `${logicalViewport.height}px`;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const renderTask = page.render({ canvasContext: ctx, viewport: renderViewport });
      work.renderTask = renderTask;
      try {
        await renderTask.promise;
      } catch {
        return;
      }
      if (!this.#isThumbnailWorkActive(pageNum, work, doc)) return;
      try {
        const dataUrl = canvas.toDataURL('image/png');
        this.#cacheThumbnail(pageNum, dataUrl);
      } catch {
        return;
      }
    } catch {
      return;
    } finally {
      if (acquiredSlot) this.#releaseThumbnailSlot(work);
      if (this.#thumbnailWork.get(pageNum) === work) {
        this.#thumbnailWork.delete(pageNum);
        this.#thumbnailWorkCount.set(this.#thumbnailWork.size);
      }
      page?.cleanup();
    }
  }

  #isThumbnailWorkActive(pageNum: number, work: PdfThumbnailWork, doc: SdPdfDocumentProxy): boolean {
    return (
      !work.cancelled &&
      work.loadToken === this.#loadToken &&
      this.#isActiveLoad(work.loadToken) &&
      this.#pdfDoc() === doc &&
      this.#thumbnailWork.get(pageNum) === work &&
      this.pageNumbers().includes(pageNum)
    );
  }

  #getCachedThumbnail(pageNum: number): string | undefined {
    const cached = this.#thumbnailCacheLru.get(pageNum);
    if (cached === undefined) return undefined;
    this.#thumbnailCacheLru.delete(pageNum);
    this.#thumbnailCacheLru.set(pageNum, cached);
    return cached;
  }

  #cacheThumbnail(pageNum: number, dataUrl: string): void {
    this.#thumbnailCacheLru.delete(pageNum);
    this.#thumbnailCacheLru.set(pageNum, dataUrl);
    while (this.#thumbnailCacheLru.size > SdPreviewPdf.MAX_THUMBNAIL_CACHE_ENTRIES) {
      const oldestPage = this.#thumbnailCacheLru.keys().next().value as number | undefined;
      if (oldestPage === undefined) break;
      this.#thumbnailCacheLru.delete(oldestPage);
    }
    this.#thumbCache.set(Object.fromEntries(this.#thumbnailCacheLru));
  }

  #cancelThumbnailRenders(): void {
    for (const work of this.#thumbnailWork.values()) this.#cancelThumbnailWork(work);
    this.#thumbnailWork.clear();
    this.#thumbnailWorkCount.set(0);
  }

  #cancelThumbnailWorkOutside(currentPages: ReadonlySet<number>): void {
    for (const [pageNumber, work] of this.#thumbnailWork) {
      if (currentPages.has(pageNumber)) continue;
      this.#cancelThumbnailWork(work);
      this.#thumbnailWork.delete(pageNumber);
    }
    this.#thumbnailWorkCount.set(this.#thumbnailWork.size);
  }

  #cancelThumbnailWork(work: PdfThumbnailWork): void {
    work.cancelled = true;
    if (work.slotState === 'queued') {
      const queueIndex = this.#thumbnailSlotQueue.indexOf(work);
      if (queueIndex >= 0) this.#thumbnailSlotQueue.splice(queueIndex, 1);
      work.slotState = 'released';
      const resume = work.resumeSlot;
      work.resumeSlot = null;
      resume?.(false);
    }
    try {
      work.renderTask?.cancel();
    } catch {
      // Cancellation is best-effort; the identity guard still blocks late cache writes.
    }
  }

  #acquireThumbnailSlot(work: PdfThumbnailWork): Promise<boolean> {
    if (work.cancelled || this.#destroyed) return Promise.resolve(false);
    if (this.#activeThumbnailSlots < SdPreviewPdf.MAX_CONCURRENT_THUMBNAIL_WORK) {
      this.#activeThumbnailSlots++;
      work.slotState = 'active';
      return Promise.resolve(true);
    }
    work.slotState = 'queued';
    return new Promise<boolean>(resolve => {
      work.resumeSlot = resolve;
      this.#thumbnailSlotQueue.push(work);
    });
  }

  #releaseThumbnailSlot(work: PdfThumbnailWork): void {
    if (work.slotState !== 'active') return;
    work.slotState = 'released';
    this.#activeThumbnailSlots = Math.max(0, this.#activeThumbnailSlots - 1);
    while (this.#thumbnailSlotQueue.length > 0) {
      const next = this.#thumbnailSlotQueue.shift()!;
      if (next.cancelled || next.slotState !== 'queued') {
        const resumeCancelled = next.resumeSlot;
        next.resumeSlot = null;
        next.slotState = 'released';
        resumeCancelled?.(false);
        continue;
      }
      this.#activeThumbnailSlots++;
      next.slotState = 'active';
      const resume = next.resumeSlot;
      next.resumeSlot = null;
      resume?.(true);
      break;
    }
  }

  /**
   * Paint a previously-rendered dataURL onto a freshly-mounted canvas so the
   * mini-page reappears without re-rasterizing.
   */
  #paintCachedThumb(canvas: HTMLCanvasElement, dataUrl: string, loadToken: number): void {
    const img = this.#browser.createImage();
    if (!img) return;
    img.onload = () => {
      if (!this.#isActiveLoad(loadToken)) return;
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.style.width = `${img.naturalWidth}px`;
      canvas.style.height = `${img.naturalHeight}px`;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0);
    };
    img.src = dataUrl;
  }
}
