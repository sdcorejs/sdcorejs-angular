import { DOCUMENT, NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  isDevMode,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { SdButton } from '@sdcorejs/angular/components/button';
import { SdDataState } from '@sdcorejs/angular/components/data-state';
import { SdInform } from '@sdcorejs/angular/components/inform';
import { SdInputNumber } from '@sdcorejs/angular/forms/input-number';
import { SdSelect } from '@sdcorejs/angular/forms/select';
import { I18nService, SdTranslatePipe } from '@sdcorejs/angular/i18n';
import { SD_PRINT_SHEET_ADAPTER, type SdPrintSheetAdapter, sdWindowPrintSheetAdapter } from './print-sheet.adapter';
import {
  type SdPrintMargins,
  sdFormatPrintMargin,
  sdParsePrintMargin,
  sdPrintContentSize,
  sdPrintLabelLayout,
  sdPrintLabelPages,
  sdPrintPageCss,
  sdPrintPageSize,
} from './print-sheet.layout';
import {
  SD_PAPERS,
  SD_PRINT_SHEET_DEFAULT_MARGIN,
  type SdPaper,
  type SdPaperId,
  type SdPrintSheetError,
  type SdPrintSheetOrientation,
  type SdPrintSheetPreview,
  type SdPrintSheetProgress,
} from './print-sheet.model';
import { SdPrintIsolation, type SdPrintSheetEntry, sdAttachPrintSheet, sdDetachPrintSheet } from './print-sheet.registry';
import { SdPrintLabelDirective, type SdPrintLabelContext } from './print-sheet.templates';

/** CSS pixels in one millimetre. */
const PX_PER_MM = 96 / 25.4;
/** Inner space of the preview around the pages, in px (see `.sd-print-sheet__preview`). */
const PREVIEW_PADDING = 16;
/** Space between two preview pages, in CSS px before the preview scale. */
const PAGE_GAP = 16;
const EMPTY_FAILURES: ReadonlyMap<string, string> = new Map();
const NOT_ACTIVE = '[sd-print-sheet] Another sd-print-sheet is active on this page; only the active sheet prints.';
const DESTROYED = '[sd-print-sheet] The sheet was destroyed before it printed.';

type ActiveState = 'pending' | 'active' | 'inactive';

interface PaperOption {
  readonly id: string;
  readonly label: string;
  readonly value: SdPaperId | SdPaper;
}

interface LabelCellView<T> {
  readonly key: string;
  readonly index: number;
  readonly copy: number;
  /** `index:copy`, the key of a failure. `null` for an empty cell of a used sheet. */
  readonly failKey: string | null;
  readonly context: SdPrintLabelContext<T> | null;
}

interface LabelPageView<T> {
  readonly key: string;
  readonly number: number;
  readonly cells: readonly LabelCellView<T>[];
}

interface LabelRun<T> {
  /** Identity of this rendering. A failure reported by a cell of an older run is ignored. */
  readonly token: object;
  readonly labels: number;
  readonly pages: readonly LabelPageView<T>[];
}

interface PendingFailure {
  readonly token: object;
  readonly key: string;
  readonly index: number;
  readonly message: string;
}

function resolvePaper(value: SdPaperId | SdPaper | null | undefined): SdPaper | null {
  if (!value) return null;
  if (typeof value === 'string') return Object.prototype.hasOwnProperty.call(SD_PAPERS, value) ? SD_PAPERS[value as SdPaperId] : null;
  return value.width > 0 && value.height > 0 ? value : null;
}

function hasContent(element: HTMLElement): boolean {
  return Array.from(element.childNodes).some(
    node => node.nodeType === Node.ELEMENT_NODE || (node.nodeType === Node.TEXT_NODE && !!node.nodeValue?.trim())
  );
}

const finite = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

let nextId = 0;

/**
 * A print frame with a paper size: it previews the pages and prints only itself, without `@media print` rules in
 * the application. Document mode prints the projected content; label mode repeats `ng-template[sdPrintLabel]` for
 * every item × copy on label papers or a sheet of labels.
 */
@Component({
  selector: 'sd-print-sheet',
  standalone: true,
  imports: [NgTemplateOutlet, SdTranslatePipe, SdButton, SdInform, SdDataState, SdSelect, SdInputNumber],
  templateUrl: './print-sheet.component.html',
  styleUrl: './print-sheet.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'sd-print-sheet',
    '[attr.data-autoid]': 'rootAutoId()',
    '[attr.data-mode]': "labelMode() ? 'labels' : 'document'",
  },
})
export class SdPrintSheet<T = unknown> {
  /** Paper size. Two-way: the paper picker of the toolbar writes it. */
  readonly paper = model<SdPaperId | SdPaper>('A4');
  /** Papers of the paper picker. Empty: no picker. */
  readonly papers = input<readonly (SdPaperId | SdPaper)[], readonly (SdPaperId | SdPaper)[] | null | undefined>([], {
    transform: value => value ?? [],
  });
  readonly orientation = input<SdPrintSheetOrientation, SdPrintSheetOrientation | null | undefined>('portrait', {
    transform: value => value ?? 'portrait',
  });
  /** CSS `margin` of the page in `mm`, 1 to 4 lengths. Default: the margin of the paper, else `'10mm'`. */
  readonly margin = input<string | null | undefined>(undefined);
  /** Items of label mode (with `ng-template[sdPrintLabel]`). */
  readonly items = input<readonly T[] | null | undefined>(undefined);
  /** Copies of every item. Two-way: the toolbar writes it. */
  readonly copies = model<number>(1);
  /** Empty cells before the first label on a grid paper (a used sheet). Two-way: the toolbar writes it. */
  readonly startAt = model<number>(0);
  /** `false` while the content is still being prepared: the print button waits, `print()` waits. */
  readonly ready = input(true, { transform: booleanAttribute });
  readonly progress = input<SdPrintSheetProgress | null | undefined>(null);
  readonly preview = input<SdPrintSheetPreview, SdPrintSheetPreview | null | undefined>('fit', { transform: value => value ?? 'fit' });
  readonly hideToolbar = input(false, { transform: booleanAttribute });
  /** E2E scope: `data-autoid="components-print-sheet-{autoId}"` and derived child ids. */
  readonly autoId = input<string | null | undefined>(undefined);

  readonly sdBeforePrint = output<void>();
  readonly sdAfterPrint = output<void>();
  readonly sdError = output<SdPrintSheetError>();

  readonly #document = inject(DOCUMENT);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #browser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly #i18n = inject(I18nService);
  readonly #customAdapter = inject(SD_PRINT_SHEET_ADAPTER, { optional: true });

  protected readonly labelTemplate = contentChild<SdPrintLabelDirective<T>>(SdPrintLabelDirective);
  protected readonly printButton = viewChild<SdButton>('printButton');
  private readonly regionRef = viewChild<ElementRef<HTMLElement>>('region');
  private readonly documentAreaRef = viewChild<ElementRef<HTMLElement>>('documentArea');
  private readonly rulerRef = viewChild<ElementRef<HTMLElement>>('ruler');

  protected readonly captionId = `sd-print-sheet-caption-${++nextId}`;
  protected readonly rootAutoId = computed(() => (this.autoId() ? `components-print-sheet-${this.autoId()}` : null));
  protected readonly labelMode = computed(() => !!this.labelTemplate());

  protected readonly resolvedPaper = computed<SdPaper>(() => resolvePaper(this.paper()) ?? SD_PAPERS.A4);
  readonly #pageSize = computed(() => sdPrintPageSize(this.resolvedPaper(), this.orientation()));
  readonly #marginText = computed(() => this.margin() ?? this.resolvedPaper().margin ?? SD_PRINT_SHEET_DEFAULT_MARGIN);
  readonly #margins = computed<SdPrintMargins>(
    () =>
      sdParsePrintMargin(this.#marginText()) ??
      sdParsePrintMargin(this.resolvedPaper().margin) ??
      sdParsePrintMargin(SD_PRINT_SHEET_DEFAULT_MARGIN)!
  );
  readonly #contentSize = computed(() => sdPrintContentSize(this.#pageSize(), this.#margins()));
  protected readonly grid = computed(() => this.resolvedPaper().grid ?? null);
  /** Text of the `<style>` of the active sheet. */
  readonly #pageCss = computed(() => sdPrintPageCss(this.#pageSize(), sdFormatPrintMargin(this.#margins())));

  /** Sizes of the paper, as custom properties of the pages. */
  protected readonly pageVars = computed(() => {
    const page = this.#pageSize();
    const margins = this.#margins();
    const content = this.#contentSize();
    const grid = this.grid();
    return {
      '--sd-print-sheet-page-width': `${page.width}mm`,
      '--sd-print-sheet-page-height': `${page.height}mm`,
      '--sd-print-sheet-area-width': `${content.width}mm`,
      '--sd-print-sheet-area-height': `${content.height}mm`,
      '--sd-print-sheet-margin': `${margins.top}mm ${margins.right}mm ${margins.bottom}mm ${margins.left}mm`,
      '--sd-print-sheet-margin-top': `${margins.top}mm`,
      '--sd-print-sheet-cols': grid ? String(Math.max(1, Math.floor(grid.cols))) : '1',
      '--sd-print-sheet-rows': grid ? String(Math.max(1, Math.floor(grid.rows))) : '1',
      '--sd-print-sheet-gap-x': `${grid?.gapX ?? 0}mm`,
      '--sd-print-sheet-gap-y': `${grid?.gapY ?? 0}mm`,
    };
  });

  #generation = 0;
  /** Pages and cells of label mode, rebuilt (with fresh label views) when the run or the paper changes. */
  protected readonly labelRun = computed<LabelRun<T> | null>(() => {
    if (!this.labelTemplate()) return null;
    const items = this.items() ?? [];
    const copies = this.copies();
    const layout = sdPrintLabelLayout({ items: items.length, copies, startAt: this.startAt(), grid: this.grid() });
    const token = {};
    const generation = ++this.#generation;
    const pages = sdPrintLabelPages(layout, copies).map<LabelPageView<T>>((cells, page) => ({
      key: `${generation}:${page}`,
      number: page + 1,
      cells: cells.map<LabelCellView<T>>(cell => {
        if (cell.kind === 'blank') return { key: `${generation}:${cell.slot}`, index: -1, copy: -1, failKey: null, context: null };
        const failKey = `${cell.index}:${cell.copy}`;
        return {
          key: `${generation}:${cell.slot}`,
          index: cell.index,
          copy: cell.copy,
          failKey,
          context: {
            $implicit: items[cell.index],
            index: cell.index,
            copy: cell.copy,
            fail: (message: string) => this.#fail({ token, key: failKey, index: cell.index, message: String(message ?? '') }),
          },
        };
      }),
    }));
    return { token, labels: layout.labels, pages };
  });

  readonly #failState = signal<{ readonly token: object | null; readonly map: ReadonlyMap<string, string> }>({
    token: null,
    map: EMPTY_FAILURES,
  });
  /** Messages of the failed cells of the current run, by `index:copy`. */
  protected readonly failures = computed<ReadonlyMap<string, string>>(() => {
    const run = this.labelRun();
    const state = this.#failState();
    return run && state.token === run.token ? state.map : EMPTY_FAILURES;
  });
  /** What goes to the printer: labels without a failure, and pages that keep at least one of them. */
  protected readonly printable = computed(() => {
    const run = this.labelRun();
    if (!run) return { labels: 0, pages: 0, dropped: new Set<string>() };
    const failed = this.failures();
    const dropped = new Set<string>();
    let labels = 0;
    let pages = 0;
    for (const page of run.pages) {
      let kept = 0;
      for (const cell of page.cells) if (cell.failKey !== null && !failed.has(cell.failKey)) kept++;
      labels += kept;
      if (kept) pages++;
      else dropped.add(page.key);
    }
    return { labels, pages, dropped };
  });

  readonly #documentHasContent = signal(false);
  readonly #documentPages = signal(1);
  protected readonly hasItems = computed(() => (this.items()?.length ?? 0) > 0);
  protected readonly hasContent = computed(() => (this.labelMode() ? this.printable().labels > 0 : this.#documentHasContent()));
  readonly #activeState = signal<ActiveState>('pending');
  protected readonly disabled = computed(() => !this.hasContent() || this.#activeState() === 'inactive');

  protected readonly paperOptions = computed<PaperOption[]>(() => {
    const list = this.papers();
    if (!list.length) return [];
    const options: PaperOption[] = [];
    for (const entry of list) {
      const resolved = resolvePaper(entry);
      if (resolved && !options.some(option => option.id === resolved.id))
        options.push({ id: resolved.id, label: this.#paperLabel(resolved), value: entry });
    }
    const current = this.resolvedPaper();
    if (!options.some(option => option.id === current.id))
      options.unshift({ id: current.id, label: this.#paperLabel(current), value: this.paper() });
    return options;
  });

  readonly #regionWidth = signal(0);
  protected readonly scale = computed(() => {
    if (this.preview() !== 'fit') return 1;
    const width = this.#regionWidth();
    if (width <= 0) return 1;
    const fit = (width - 2 * PREVIEW_PADDING) / (this.#pageSize().width * PX_PER_MM);
    return Math.min(1, Math.max(0.05, Math.floor(fit * 1000) / 1000));
  });
  protected readonly pageCount = computed(() => (this.labelMode() ? (this.labelRun()?.pages.length ?? 0) : this.#documentPages()));
  /** Page breaks of document mode in the preview, in mm from the top of the printable area. */
  protected readonly documentBreaks = computed(() =>
    Array.from({ length: Math.max(0, this.#documentPages() - 1) }, (_, index) => (index + 1) * this.#contentSize().height)
  );
  readonly #visiblePage = signal(1);
  protected readonly caption = computed(() => {
    const total = Math.max(1, this.pageCount());
    return { page: Math.min(total, this.#visiblePage()), total, scale: Math.round(this.scale() * 100) };
  });
  protected readonly announcement = signal('');

  #isolation: SdPrintIsolation | null = null;
  #entry: SdPrintSheetEntry | null = null;
  #destroyed = false;
  #printing = false;
  #printJob: Promise<void> | null = null;
  #cancelPrint: ((error: Error) => void) | null = null;
  #readyWaiters: { resolve: () => void; reject: (error: Error) => void }[] = [];
  #pendingFailures: PendingFailure[] = [];
  #scrollFrame = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.#destroy());

    if (this.#browser) afterNextRender(() => this.#attach());

    effect(() => {
      const css = this.#pageCss();
      if (this.#activeState() === 'active') untracked(() => this.#isolation?.setCss(css));
    });

    effect(() => {
      if (!this.ready()) return;
      untracked(() => {
        const waiters = this.#readyWaiters;
        this.#readyWaiters = [];
        for (const waiter of waiters) waiter.resolve();
      });
    });

    effect(() => {
      const text = this.#marginText();
      if (isDevMode() && !sdParsePrintMargin(text)) {
        console.error(`[sd-print-sheet] margin "${text}" is not 1 to 4 lengths in mm; the paper margin is used instead.`);
      }
    });

    // Document mode: is there anything to print? Projected content can change without changing an input.
    afterRenderEffect(onCleanup => {
      const area = this.documentAreaRef()?.nativeElement;
      if (!area) return;
      const update = (): void => this.#documentHasContent.set(hasContent(area));
      update();
      const observer = new MutationObserver(update);
      observer.observe(area, { childList: true, characterData: true, subtree: true });
      onCleanup(() => observer.disconnect());
    });

    // Fit scale once per width change of the preview, and the page count of document mode.
    afterRenderEffect(onCleanup => {
      const region = this.regionRef()?.nativeElement;
      const area = this.documentAreaRef()?.nativeElement;
      const ruler = this.rulerRef()?.nativeElement;
      if (!region || typeof ResizeObserver === 'undefined') return;
      const measure = (): void => {
        this.#regionWidth.set(region.clientWidth);
        if (area && ruler) {
          const unit = ruler.getBoundingClientRect().height;
          if (unit > 0) this.#documentPages.set(Math.max(1, Math.ceil((area.getBoundingClientRect().height - 0.5) / unit)));
        }
      };
      const observer = new ResizeObserver(measure);
      observer.observe(region);
      if (area) observer.observe(area);
      onCleanup(() => observer.disconnect());
    });
  }

  /**
   * Opens the print dialog for this sheet. Waits while `ready` is `false`, then emits `sdBeforePrint`, prints, and
   * after the dialog closes emits `sdAfterPrint`, moves focus back to the print button and announces it. Rejects
   * when another sheet is the active one or when the sheet is destroyed first. Does nothing on the server.
   */
  print(): Promise<void> {
    if (!this.#browser) return Promise.resolve();
    if (this.#destroyed) return Promise.reject(new Error(DESTROYED));
    this.#printJob ??= this.#print().finally(() => (this.#printJob = null));
    return this.#printJob;
  }

  async #print(): Promise<void> {
    if (this.#activeState() === 'pending') this.#attach();
    if (this.#activeState() !== 'active') throw new Error(NOT_ACTIVE);
    if (!this.ready()) await new Promise<void>((resolve, reject) => this.#readyWaiters.push({ resolve, reject }));
    if (this.#destroyed) throw new Error(DESTROYED);
    const adapter: SdPrintSheetAdapter = this.#customAdapter ?? sdWindowPrintSheetAdapter(this.#document.defaultView as Window);
    this.announcement.set('');
    this.#printing = true;
    this.#isolation?.setEnabled(true);
    this.#isolation?.mark();
    this.sdBeforePrint.emit();
    try {
      await new Promise<void>((resolve, reject) => {
        let settled = false;
        let off: () => void = () => undefined;
        const settle = (error?: Error): void => {
          if (settled) return;
          settled = true;
          off();
          this.#cancelPrint = null;
          if (error) reject(error);
          else resolve();
        };
        this.#cancelPrint = settle;
        off = adapter.onAfterPrint(() => settle());
        if (settled) off();
        try {
          adapter.print();
        } catch (error) {
          settle(error instanceof Error ? error : new Error(String(error)));
        }
      });
    } finally {
      this.#printing = false;
    }
    this.sdAfterPrint.emit();
    this.printButton()?.trigger()?.nativeElement.focus();
    this.announcement.set(
      this.labelMode()
        ? this.#i18n.t('core.component.print-sheet.sent', { count: this.printable().labels })
        : this.#i18n.t('core.component.print-sheet.sent-document')
    );
  }

  protected onPrintClick(): void {
    this.print().catch(error => {
      if (isDevMode()) console.error(error);
    });
  }

  protected selectPaper(id: unknown): void {
    const option = this.paperOptions().find(item => item.id === id);
    if (option && option.id !== this.resolvedPaper().id) this.paper.set(option.value);
  }

  protected setCopies(value: unknown): void {
    const number = finite(value);
    if (number !== null) this.copies.set(Math.max(1, Math.floor(number)));
  }

  /** The toolbar counts cells from 1; `startAt` counts the empty cells before the first label. */
  protected setStartCell(value: unknown): void {
    const number = finite(value);
    const grid = this.grid();
    if (number === null || !grid) return;
    const perPage = Math.max(1, Math.floor(grid.cols)) * Math.max(1, Math.floor(grid.rows));
    this.startAt.set(Math.min(perPage - 1, Math.max(0, Math.floor(number) - 1)));
  }

  protected startCell(): number {
    const grid = this.grid();
    if (!grid) return 1;
    return sdPrintLabelLayout({ items: 1, copies: 1, startAt: this.startAt(), grid }).startAt + 1;
  }

  protected cellsPerPage(): number {
    const grid = this.grid();
    return grid ? Math.max(1, Math.floor(grid.cols)) * Math.max(1, Math.floor(grid.rows)) : 1;
  }

  protected onPreviewScroll(): void {
    if (this.#scrollFrame || !this.#browser) return;
    const view = this.#document.defaultView;
    if (!view) return;
    this.#scrollFrame = view.requestAnimationFrame(() => {
      this.#scrollFrame = 0;
      const region = this.regionRef()?.nativeElement;
      if (!region) return;
      const scale = this.scale();
      const stride = this.labelMode()
        ? (this.#pageSize().height * PX_PER_MM + PAGE_GAP) * scale
        : this.#contentSize().height * PX_PER_MM * scale;
      if (stride <= 0) return;
      this.#visiblePage.set(Math.max(1, Math.floor((region.scrollTop + region.clientHeight / 3) / stride) + 1));
    });
  }

  #paperLabel(paper: SdPaper): string {
    if (paper.label) return paper.label;
    const builtIn = (SD_PAPERS as Readonly<Record<string, SdPaper>>)[paper.id];
    return builtIn === paper ? this.#i18n.t(`core.component.print-sheet.paper.${paper.id.toLowerCase()}`) : paper.id;
  }

  #fail(failure: PendingFailure): void {
    if (this.#destroyed) return;
    // why: a label usually fails while it renders (a child's ngOnInit or input effect). Record it after the current
    // change detection instead of writing a signal the sheet template has already read in this pass.
    if (!this.#pendingFailures.length) queueMicrotask(() => this.#flushFailures());
    this.#pendingFailures.push(failure);
  }

  #flushFailures(): void {
    const pending = this.#pendingFailures;
    this.#pendingFailures = [];
    const run = untracked(this.labelRun);
    if (this.#destroyed || !run) return;
    const state = untracked(this.#failState);
    const map = new Map(state.token === run.token ? state.map : EMPTY_FAILURES);
    const reported: PendingFailure[] = [];
    for (const failure of pending) {
      if (failure.token !== run.token || map.has(failure.key)) continue;
      map.set(failure.key, failure.message);
      reported.push(failure);
    }
    if (!reported.length) return;
    this.#failState.set({ token: run.token, map });
    for (const failure of reported) this.sdError.emit({ index: failure.index, message: failure.message });
  }

  #attach(): void {
    if (this.#destroyed || this.#entry) return;
    this.#entry = { activate: () => this.#activate() };
    if (sdAttachPrintSheet(this.#document, this.#entry)) {
      this.#activate();
      return;
    }
    this.#activeState.set('inactive');
    if (isDevMode()) {
      console.error(
        '[sd-print-sheet] Another sd-print-sheet is already attached to this page. Only the first one sets the printed page and can print; destroy it before showing another sheet.'
      );
    }
  }

  #activate(): void {
    if (this.#destroyed) return;
    this.#isolation ??= new SdPrintIsolation(this.#document, this.#host);
    this.#isolation.setCss(untracked(this.#pageCss));
    this.#isolation.setEnabled(true);
    this.#isolation.mark();
    this.#document.defaultView?.addEventListener('beforeprint', this.#onBeforePrint);
    this.#activeState.set('active');
  }

  /**
   * Ctrl/Cmd+P is not intercepted: right before the browser prints, refresh the marks (the sheet may have moved)
   * and keep the print style only while the sheet is shown, so printing another tab panel prints that panel.
   */
  readonly #onBeforePrint = (): void => {
    const isolation = this.#isolation;
    if (!isolation) return;
    const shown = this.#printing || isolation.hostIsShown();
    isolation.setEnabled(shown);
    if (shown) isolation.mark();
    else isolation.unmark();
  };

  #destroy(): void {
    this.#destroyed = true;
    const error = new Error(DESTROYED);
    for (const waiter of this.#readyWaiters) waiter.reject(error);
    this.#readyWaiters = [];
    this.#cancelPrint?.(error);
    if (this.#scrollFrame) this.#document.defaultView?.cancelAnimationFrame(this.#scrollFrame);
    if (!this.#entry) return;
    this.#document.defaultView?.removeEventListener('beforeprint', this.#onBeforePrint);
    this.#isolation?.dispose();
    this.#isolation = null;
    sdDetachPrintSheet(this.#document, this.#entry);
    this.#entry = null;
  }
}
