import { signal } from '@angular/core';
import { Subject, of, throwError } from 'rxjs';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SD_PDFJS_LIB, SdPdfJsLib, SdPreviewPdf } from './preview-pdf.component';
import { SD_PDF_BROWSER_ADAPTER, SdPdfBrowserAdapter, SdPdfIntersectionEntry } from './preview-pdf.browser';
import { SD_PDF_PRINT_ADAPTER, SdPdfPrintAdapter, SdPdfPrintJob, SdPdfPrintOptions } from './preview-pdf.print';
import { SdPdfDocumentProxy, SdPdfDocumentSpec, SdPdfRawOutlineItem, SdPdfReference } from './preview-pdf.pdfjs';

interface Deferred<T> {
  readonly promise: Promise<T>;
  resolve(value: T): void;
  reject(reason: unknown): void;
}

function deferred<T>(): Deferred<T> {
  let resolvePromise: (value: T) => void = () => undefined;
  let rejectPromise: (reason: unknown) => void = () => undefined;
  const promise = new Promise<T>((resolve, reject) => {
    resolvePromise = resolve;
    rejectPromise = reject;
  });
  return { promise, resolve: resolvePromise, reject: rejectPromise };
}

// ============================================================================
// Mock pdfjs library
//
// pdfjs is injected via SD_PDFJS_LIB. We provide a fake `getDocument()` that
// returns a controllable loading task — tests drive the promise to resolve or
// reject as needed. The "document" is itself a fake with `numPages`, `getPage`,
// `getMetadata`, and `destroy`.
// ============================================================================
interface FakePageRecord {
  rendered: number;
  cleaned: number;
  cancelled: number;
}

function makeFakePage(records?: FakePageRecord): {
  page: ReturnType<typeof getPage>;
  records: FakePageRecord;
} {
  const rec: FakePageRecord = records ?? { rendered: 0, cleaned: 0, cancelled: 0 };
  function getPage() {
    return {
      getViewport: (_: { scale: number; rotation?: number }) => ({ width: 612, height: 792 }),
      render: (_: unknown) => {
        rec.rendered++;
        return {
          promise: Promise.resolve(),
          cancel: () => {
            rec.cancelled++;
          },
        };
      },
      getTextContent: () => Promise.resolve({}),
      cleanup: () => {
        rec.cleaned++;
      },
    };
  }
  return { page: getPage(), records: rec };
}

function makeFakeDoc(
  numPages: number,
  opts?: {
    destroyTracker?: { calls: number };
    pageTexts?: Record<number, string>;
    metadata?: Promise<{ info?: { Title?: string; Author?: string; Subject?: string } }>;
    data?: Uint8Array;
    outline?: readonly SdPdfRawOutlineItem[];
    destinations?: Record<string, readonly unknown[]>;
    pageIndices?: Record<number, number>;
    cachedPages?: Record<number, number>;
  }
) {
  const pageRecords = new Map<number, FakePageRecord>();
  const destroyTracker = opts?.destroyTracker ?? { calls: 0 };
  const texts = opts?.pageTexts ?? {};
  return {
    numPages,
    getPage: (n: number) => {
      let rec = pageRecords.get(n);
      if (!rec) {
        rec = { rendered: 0, cleaned: 0, cancelled: 0 };
        pageRecords.set(n, rec);
      }
      const { page } = makeFakePage(rec);
      // Override getTextContent to return predictable items for search tests.
      const pageText = texts[n] ?? '';
      page.getTextContent = () =>
        Promise.resolve({
          // PDF.js returns the visible spaces as runs of their own.
          items: pageText
            .split(/(\s+)/)
            .filter(Boolean)
            .map(str => ({ str, hasEOL: false })),
        });
      return Promise.resolve(page);
    },
    getMetadata: () =>
      opts?.metadata ??
      Promise.resolve({
        info: { Title: 'Hello PDF', Author: 'Tester', Subject: 'Subj' },
      }),
    getOutline: () => Promise.resolve(opts?.outline ?? []),
    getDestination: (name: string) => Promise.resolve(opts?.destinations?.[name] ?? null),
    getPageIndex: (ref: SdPdfReference) => Promise.resolve(opts?.pageIndices?.[ref.num] ?? 0),
    cachedPageNumber: (ref: SdPdfReference) => opts?.cachedPages?.[ref.num] ?? null,
    getData: () => Promise.resolve(new Uint8Array(opts?.data ?? [0x25, 0x50, 0x44, 0x46])),
    destroy: () => {
      destroyTracker.calls++;
      return Promise.resolve();
    },
    _pageRecords: pageRecords,
    _destroyTracker: destroyTracker,
  };
}

type FakePdfData = Awaited<ReturnType<ReturnType<typeof makeFakeDoc>['getData']>>;

interface FakeTask {
  promise: Promise<SdPdfDocumentProxy>;
  onProgress?: (p: { loaded: number; total: number }) => void;
  destroy: () => Promise<void>;
  destroyCalls: number;
}

function makeFakePdfLib(): SdPdfJsLib & {
  // exposed test helpers:
  resolveNext: (doc: SdPdfDocumentProxy) => void;
  rejectNext: (err: unknown) => void;
  emitProgress: (loaded: number, total: number) => void;
  lastSpec: () => unknown;
  callCount: () => number;
  taskAt: (index: number) => FakeTask;
  resolveAt: (index: number, doc: SdPdfDocumentProxy) => void;
  rejectAt: (index: number, err: unknown) => void;
} {
  let pendingTask: FakeTask | null = null;
  let lastSpec: unknown = null;
  let calls = 0;
  const tasks: {
    task: FakeTask;
    resolve: (value: SdPdfDocumentProxy) => void;
    reject: (reason: unknown) => void;
  }[] = [];
  const lib: SdPdfJsLib = {
    GlobalWorkerOptions: { workerSrc: '' },
    getDocument: (spec: SdPdfDocumentSpec) => {
      calls++;
      lastSpec = spec;
      const loading = deferred<SdPdfDocumentProxy>();
      const task: FakeTask = {
        promise: loading.promise,
        destroyCalls: 0,
        destroy: () => {
          task.destroyCalls++;
          return Promise.resolve();
        },
      };
      tasks.push({ task, resolve: loading.resolve, reject: loading.reject });
      pendingTask = task;
      return task;
    },
  };
  return Object.assign(lib, {
    resolveNext: (doc: SdPdfDocumentProxy) => {
      const pending = tasks[tasks.length - 1];
      pending?.resolve(doc);
    },
    rejectNext: (err: unknown) => {
      const pending = tasks[tasks.length - 1];
      pending?.reject(err);
    },
    emitProgress: (loaded: number, total: number) => {
      pendingTask?.onProgress?.({ loaded, total });
    },
    lastSpec: () => lastSpec,
    callCount: () => calls,
    taskAt: (index: number) => tasks[index].task,
    resolveAt: (index: number, doc: SdPdfDocumentProxy) => tasks[index].resolve(doc),
    rejectAt: (index: number, err: unknown) => tasks[index].reject(err),
  });
}

class FakeBrowserAdapter implements SdPdfBrowserAdapter {
  isBrowser = true;
  canDownloadUrl = true;
  canDownloadBlob = true;
  canFullscreen = true;
  devicePixelRatio = 1;
  readonly openedTabs: (string | Promise<string | null>)[] = [];
  readonly downloads: { href: string; filename: string }[] = [];
  readonly createdUrls: string[] = [];
  readonly createdBlobs: Blob[] = [];
  readonly revokedUrls: string[] = [];
  fullscreenListener: ((active: boolean) => void) | null = null;
  intersectionListener: ((entries: readonly SdPdfIntersectionEntry[]) => void) | null = null;
  resizeListener: (() => void) | null = null;
  frameId = 0;
  fullscreenToggles = 0;
  fullscreenFailure: Error | null = null;

  isFile(value: unknown): value is File {
    return typeof File === 'function' && value instanceof File;
  }

  isBlob(value: unknown): value is Blob {
    return typeof Blob === 'function' && value instanceof Blob;
  }

  createPdfBlob(data: Uint8Array): Blob | null {
    return new Blob([new Uint8Array(data)], { type: 'application/pdf' });
  }

  createObjectUrl(blob: Blob): string | null {
    this.createdBlobs.push(blob);
    const url = `blob:fake-${this.createdUrls.length + 1}`;
    this.createdUrls.push(url);
    return url;
  }

  revokeObjectUrl(url: string): void {
    this.revokedUrls.push(url);
  }

  download(href: string, filename: string): boolean {
    this.downloads.push({ href, filename });
    return true;
  }

  openInNewTab(url: string | Promise<string | null>): boolean {
    this.openedTabs.push(url);
    return true;
  }

  createElement<K extends keyof HTMLElementTagNameMap>(tagName: K): HTMLElementTagNameMap[K] | null {
    return document.createElement(tagName);
  }

  createImage(): HTMLImageElement | null {
    return document.createElement('img');
  }

  listenFullscreen(_host: HTMLElement, listener: (active: boolean) => void): () => void {
    this.fullscreenListener = listener;
    return () => {
      this.fullscreenListener = null;
    };
  }

  toggleFullscreen(_host: HTMLElement): Promise<void> {
    this.fullscreenToggles++;
    return this.fullscreenFailure ? Promise.reject(this.fullscreenFailure) : Promise.resolve();
  }

  observeResize(_element: Element, listener: () => void): () => void {
    this.resizeListener = listener;
    return () => {
      this.resizeListener = null;
    };
  }

  observeIntersections(
    _elements: readonly Element[],
    listener: (entries: readonly SdPdfIntersectionEntry[]) => void,
    _options?: IntersectionObserverInit
  ): () => void {
    this.intersectionListener = listener;
    return () => {
      this.intersectionListener = null;
    };
  }

  scheduleFrame(callback: FrameRequestCallback): number | null {
    const id = ++this.frameId;
    queueMicrotask(() => callback(id));
    return id;
  }

  cancelFrame(_handle: number | null): void {}
}

class FakePrintAdapter implements SdPdfPrintAdapter {
  isSupported = true;
  readonly jobs: {
    data: Uint8Array;
    filename: string;
    options: SdPdfPrintOptions | undefined;
    job: SdPdfPrintJob;
    finish: () => void;
    cancelCounter: { calls: number };
  }[] = [];

  start(data: Uint8Array, filename: string, options?: SdPdfPrintOptions): SdPdfPrintJob | null {
    const completion = deferred<void>();
    const cancelCounter = { calls: 0 };
    const job: SdPdfPrintJob = {
      finished: completion.promise,
      cancel: () => {
        cancelCounter.calls++;
        completion.resolve();
      },
    };
    this.jobs.push({ data: new Uint8Array(data), filename, options, job, finish: () => completion.resolve(), cancelCounter });
    return job;
  }
}

// Custom named exception classes so #classifyError sniffs by `.name`.
class PasswordException extends Error {
  override name = 'PasswordException';
}
class InvalidPDFException extends Error {
  override name = 'InvalidPDFException';
}
class MissingPDFException extends Error {
  override name = 'MissingPDFException';
}
class UnexpectedResponseException extends Error {
  override name = 'UnexpectedResponseException';
}

// Helper: trigger source effect by setting input + waiting for microtasks.
// #loadDocument chains many awaits (normalize / getDoc / getMetadata / render).
// Drive both microtasks and a macrotask so any setTimeout/zone work clears.
async function flush(fixture: ComponentFixture<unknown>, rounds = 4): Promise<void> {
  for (let i = 0; i < rounds; i++) {
    fixture.detectChanges();
    await fixture.whenStable();
    // Microtask flush — chase the await chain inside the component.
    for (let m = 0; m < 8; m++) await Promise.resolve();
    // Single macrotask hop in case anything used setTimeout(0).
    await new Promise<void>(resolve => setTimeout(resolve, 0));
  }
  fixture.detectChanges();
}

describe('SdPreviewPdf', () => {
  let fixture: ComponentFixture<SdPreviewPdf>;
  let comp: SdPreviewPdf;
  let lib: ReturnType<typeof makeFakePdfLib>;
  let browser: FakeBrowserAdapter;
  let print: FakePrintAdapter;

  beforeEach(async () => {
    lib = makeFakePdfLib();
    browser = new FakeBrowserAdapter();
    print = new FakePrintAdapter();
    await TestBed.configureTestingModule({
      imports: [SdPreviewPdf, NoopAnimationsModule],
      providers: [
        { provide: SD_PDFJS_LIB, useValue: lib },
        { provide: SD_PDF_BROWSER_ADAPTER, useValue: browser },
        { provide: SD_PDF_PRINT_ADAPTER, useValue: print },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(SdPreviewPdf);
    comp = fixture.componentInstance;
    // Wide enough for the sidebar, which starts closed on smaller viewers.
    fixture.nativeElement.style.width = '1200px';
  });

  afterEach(() => {
    fixture.destroy();
  });

  // ==========================================================================
  // Empty state
  // ==========================================================================
  describe('empty state', () => {
    it('starts in empty stage with no source', () => {
      fixture.detectChanges();
      expect(comp.stage()).toBe('empty');
      expect(comp.numPages()).toBe(0);
    });

    it('renders empty title from i18n', async () => {
      // why: ngôn ngữ là state TOÀN CỤC (I18nService + localStorage). Một spec khác gọi
      // `setLanguage(...)` mà không khôi phục sẽ làm spec này đỏ tuỳ theo thứ tự chạy — Jasmine
      // random hoá thứ tự, nên nó xanh khi chạy riêng và đỏ trong full suite. Ghim ngôn ngữ trước
      // khi render thay vì tin vào giá trị mặc định.
      await TestBed.inject(I18nService).setLanguage('vi', { reload: false });
      fixture.detectChanges();
      const title = fixture.nativeElement.querySelector('.sd-preview-pdf-status__title');
      expect(title?.textContent).toContain('Không có');
    });
  });

  // ==========================================================================
  // Loading state
  // ==========================================================================
  describe('loading state', () => {
    it('moves to loading when source is set', async () => {
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      expect(comp.stage()).toBe('loading');
    });

    it('updates loadPercent from onProgress callback', async () => {
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      lib.emitProgress(50, 100);
      await flush(fixture);
      expect(comp.loadPercent()).toBe(50);
    });

    it('exposes determinate progress semantics while loading', async () => {
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      lib.emitProgress(25, 100);
      await flush(fixture);
      const progress = fixture.nativeElement.querySelector('[role="progressbar"]') as HTMLElement | null;
      expect(progress?.getAttribute('aria-valuemin')).toBe('0');
      expect(progress?.getAttribute('aria-valuemax')).toBe('100');
      expect(progress?.getAttribute('aria-valuenow')).toBe('25');
      expect(progress?.getAttribute('aria-label')).toBeTruthy();
    });
  });

  // ==========================================================================
  // Successful load
  // ==========================================================================
  describe('PDF reading layout', () => {
    async function settle(): Promise<void> {
      await flush(fixture);
      for (let i = 0; i < 3; i++) {
        await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
        fixture.detectChanges();
      }
    }

    async function open(width: number, pages = 4): Promise<HTMLElement> {
      fixture.nativeElement.style.cssText = `display:block;width:${width}px;height:650px`;
      fixture.componentRef.setInput('autoId', 'layout');
      fixture.componentRef.setInput('source', 'reading.pdf');
      await flush(fixture);
      const doc = makeFakeDoc(pages);
      const getPage = doc.getPage;
      doc.getPage = async n => {
        const page = await getPage(n);
        page.getViewport = ({ scale, rotation }) =>
          rotation === 90 ? { width: 842 * scale, height: 595 * scale } : { width: 595 * scale, height: 842 * scale };
        return page;
      };
      lib.resolveNext(doc);
      await settle();
      return fixture.nativeElement.querySelector('.sd-preview-pdf-stage');
    }

    function expectWidthFit(stage: HTMLElement): void {
      const style = getComputedStyle(stage);
      const available = stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const canvas = stage.querySelector('canvas')!;
      expect(stage.scrollWidth).toBe(stage.clientWidth);
      expect(canvas.getBoundingClientRect().width).toBeCloseTo(available, 0);
      expect(canvas.getBoundingClientRect().height / canvas.getBoundingClientRect().width).toBeCloseTo(842 / 595, 2);
    }

    it('starts at fit width, scrolls across pages and updates the active page', async () => {
      const stage = await open(768);
      expect(comp.zoomMode()).toBe('page-width');
      expect(comp.scrollModeCurrent()).toBe('continuous');
      expectWidthFit(stage);
      expect(stage.scrollHeight).toBeGreaterThan(stage.clientHeight);
      stage.scrollTop = stage.scrollHeight;
      stage.dispatchEvent(new Event('scroll'));
      await settle();
      expect(comp.activePage()).toBe(4);
      expect(stage.querySelector('canvas[data-page="4"]')).toBeTruthy();
    });

    it('fits the real content box with a reserved scrollbar and custom insets, then refits on resize', async () => {
      fixture.componentRef.setInput('scrollMode', 'continuous');
      fixture.componentRef.setInput('initialZoom', 'page-width');
      fixture.componentRef.setInput('sidebarOpen', false);
      const stage = await open(840);
      stage.style.scrollbarGutter = 'stable';
      stage.style.paddingInline = '17px 41px';
      fixture.nativeElement.style.width = '600px';
      browser.resizeListener?.();
      await settle();
      expectWidthFit(stage);
      comp.rotate('right');
      await settle();
      const rect = stage.querySelector('canvas')!.getBoundingClientRect();
      expect(rect.width / rect.height).toBeCloseTo(842 / 595, 2);
      expect(stage.scrollWidth).toBe(stage.clientWidth);
    });

    describe('hidden viewer (background tab, minimised window)', () => {
      async function setHidden(hidden: boolean): Promise<void> {
        fixture.nativeElement.style.display = hidden ? 'none' : 'block';
        browser.resizeListener?.();
        await settle();
      }

      async function openLongDocument(): Promise<HTMLElement> {
        const stage = await open(768, 8);
        // The real ResizeObserver reports the first box, and the scrollbar that comes with the pages.
        browser.resizeListener?.();
        await settle();
        return stage;
      }

      async function scrollTo(stage: HTMLElement, top: number): Promise<void> {
        stage.scrollTop = top;
        stage.dispatchEvent(new Event('scroll'));
        await settle();
      }

      it('comes back at the same reading position, however often it is hidden', async () => {
        const stage = await openLongDocument();
        await scrollTo(stage, Math.round(stage.scrollHeight * 0.55));
        // Pages measured on the way settle the offset first.
        await settle();
        const page = comp.activePage();
        const top = stage.scrollTop;
        expect(page).toBeGreaterThan(3);
        const pages: number[] = [];
        comp.pageChange.subscribe(value => pages.push(value));

        for (let round = 0; round < 3; round++) {
          await setHidden(true);
          expect(comp.activePage()).withContext(`hidden, round ${round}`).toBe(page);
          await setHidden(false);
          expect(comp.activePage()).withContext(`shown, round ${round}`).toBe(page);
          expect(Math.abs(stage.scrollTop - top))
            .withContext(`offset, round ${round}`)
            .toBeLessThanOrEqual(1);
          expect(stage.querySelector(`canvas[data-page="${page}"]`)).toBeTruthy();
        }
        expect(pages).toEqual([]);
        expectWidthFit(stage);
      });

      it('restores the position even when the browser dropped it and reports a scroll to the top', async () => {
        const stage = await openLongDocument();
        await scrollTo(stage, Math.round(stage.scrollHeight * 0.55));
        await settle();
        const page = comp.activePage();
        const top = stage.scrollTop;

        await setHidden(true);
        stage.dispatchEvent(new Event('scroll'));
        fixture.nativeElement.style.display = 'block';
        stage.scrollTop = 0;
        stage.dispatchEvent(new Event('scroll'));
        browser.resizeListener?.();
        await settle();

        expect(comp.activePage()).toBe(page);
        expect(Math.abs(stage.scrollTop - top)).toBeLessThanOrEqual(1);
      });

      it('keeps the page when the viewer comes back with another width', async () => {
        const stage = await open(768, 8);
        comp.goToPage(5);
        await settle();

        await setHidden(true);
        fixture.nativeElement.style.width = '620px';
        await setHidden(false);

        expect(comp.activePage()).toBe(5);
        expect(stage.querySelector('canvas[data-page="5"]')).toBeTruthy();
        expectWidthFit(stage);
      });

      it('opens the page chosen while it was hidden', async () => {
        const stage = await open(768, 8);
        await setHidden(true);
        comp.goToPage(6);
        await settle();
        await setHidden(false);

        expect(comp.activePage()).toBe(6);
        const canvas = stage.querySelector('canvas[data-page="6"]')!;
        expect(canvas).toBeTruthy();
        expect(Math.abs(canvas.getBoundingClientRect().top - stage.getBoundingClientRect().top)).toBeLessThan(60);
        expectWidthFit(stage);
      });

      it('opens the start page of a document that loaded while it was hidden', async () => {
        fixture.componentRef.setInput('startPage', 4);
        fixture.nativeElement.style.cssText = 'display:none;width:768px;height:650px';
        fixture.componentRef.setInput('source', 'background.pdf');
        await flush(fixture);
        lib.resolveNext(makeFakeDoc(8));
        await settle();
        await setHidden(false);

        const stage = fixture.nativeElement.querySelector('.sd-preview-pdf-stage') as HTMLElement;
        expect(comp.activePage()).toBe(4);
        expect(stage.scrollTop).toBeGreaterThan(stage.clientHeight);
        expect(stage.querySelector('canvas[data-page="4"]')).toBeTruthy();
      });

      it('keeps the size of a single page while hidden', async () => {
        fixture.componentRef.setInput('scrollMode', 'page');
        const stage = await open(768, 3);
        const width = stage.querySelector('canvas')!.style.width;
        await setHidden(true);
        expect(stage.querySelector('canvas')!.style.width).toBe(width);
        await setHidden(false);
        expectWidthFit(stage);
      });
    });

    it('honors single-page fit without phantom scrolling, even after a resize', async () => {
      fixture.componentRef.setInput('scrollMode', 'page');
      fixture.componentRef.setInput('initialZoom', 'page-fit');
      const stage = await open(1024, 1);
      expect(comp.scrollModeCurrent()).toBe('page');
      expect(comp.zoomMode()).toBe('page-fit');
      expect(stage.querySelector('.sd-preview-pdf-page')).toBeTruthy();
      expect(stage.scrollHeight).toBe(stage.clientHeight);
      fixture.nativeElement.style.height = '480px';
      browser.resizeListener?.();
      await settle();
      expect(stage.scrollHeight).toBe(stage.clientHeight);
      expect(stage.scrollWidth).toBe(stage.clientWidth);
    });

    for (const mode of ['continuous', 'page'] as const) {
      it(`keeps both edges and proportions at explicit zoom, then restores width fit in ${mode} mode`, async () => {
        fixture.componentRef.setInput('initialZoom', 2);
        fixture.componentRef.setInput('scrollMode', mode);
        fixture.componentRef.setInput('sidebarOpen', false);
        const stage = await open(600);
        const canvas = stage.querySelector('canvas')!;
        expect(canvas.getBoundingClientRect().width).toBe(1190);
        expect(canvas.getBoundingClientRect().height).toBe(1684);
        expect(canvas.getBoundingClientRect().left).toBeGreaterThanOrEqual(stage.getBoundingClientRect().left);
        stage.scrollLeft = stage.scrollWidth;
        expect(stage.scrollLeft).toBeGreaterThan(0);
        expect(canvas.getBoundingClientRect().right).toBeLessThanOrEqual(stage.getBoundingClientRect().right);
        comp.setZoom('page-width');
        await settle();
        expectWidthFit(stage);
        expect(stage.scrollLeft).toBe(0);
      });
    }

    for (const width of [320, 390, 560, 768, 960, 1280]) {
      for (const mode of ['continuous', 'page'] as const) {
        it(`keeps the toolbar on one row with every control inside at ${width}px in ${mode} mode`, async () => {
          fixture.componentRef.setInput('scrollMode', mode);
          fixture.componentRef.setInput('title', 'Hợp đồng cung cấp dịch vụ phần mềm năm 2026 - bản ký cuối.pdf');
          const stage = await open(width, 1200);
          const toolbar = fixture.nativeElement.querySelector('[role="toolbar"]') as HTMLElement;
          const bounds = toolbar.getBoundingClientRect();
          const host = fixture.nativeElement.getBoundingClientRect();
          expect(toolbar.scrollWidth).toBe(toolbar.clientWidth);
          expect(bounds.height).toBe(48);
          expect(bounds.top).toBeCloseTo(host.top, 0);
          expect(stage.getBoundingClientRect().top).toBeGreaterThanOrEqual(bounds.bottom - 1);
          let previousRight = bounds.left;
          for (const el of Array.from(toolbar.querySelectorAll('button,input'))) {
            const rect = el.getBoundingClientRect();
            expect(rect.width).toBeGreaterThan(0);
            expect(rect.left).toBeGreaterThanOrEqual(previousRight - 0.5);
            expect(rect.right).toBeLessThanOrEqual(bounds.right);
            previousRight = rect.right;
          }
        });
      }
    }

    it('moves what does not fit into the menu and offers every control once', async () => {
      const ids = (): string[] =>
        Array.from(fixture.nativeElement.querySelectorAll('[role="toolbar"] [data-autoid]') as NodeListOf<HTMLElement>).map(el =>
          el.dataset['autoid']!.replace('components-preview-pdf-layout-', '')
        );
      const expected = ['download', 'first', 'fit-page', 'fullscreen', 'last', 'open-new-tab', 'print', 'rotate', 'scroll-mode', 'search'];
      for (const width of [1280, 768, 390]) {
        fixture.componentRef.setInput('source', null);
        await flush(fixture);
        await open(width);
        (fixture.nativeElement.querySelector('[data-autoid="components-preview-pdf-layout-more"]') as HTMLElement).click();
        await settle();
        const shown = ids();
        expect(new Set(shown).size).withContext(`${width}`).toBe(shown.length);
        expect(shown.filter(id => expected.includes(id)).sort())
          .withContext(`${width}`)
          .toEqual(expected);
        expect(shown).toContain('zoom-in');
      }
    });

    it('opens the menu with focus inside, moves with the arrow keys and returns focus on Escape', async () => {
      await open(768);
      const trigger = fixture.nativeElement.querySelector('[data-autoid="components-preview-pdf-layout-more"]') as HTMLButtonElement;
      trigger.click();
      await settle();
      const items = Array.from(fixture.nativeElement.querySelectorAll('[role="menuitem"]:not([disabled])') as NodeListOf<HTMLElement>);
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
      expect(document.activeElement).toBe(items[0]);
      const press = (key: string) =>
        document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      press('ArrowDown');
      expect(document.activeElement).toBe(items[1]);
      press('End');
      expect(document.activeElement).toBe(items[items.length - 1]);
      expect(comp.activePage()).toBe(1);
      press('Escape');
      await settle();
      expect(fixture.nativeElement.querySelector('[role="menu"]')).toBeNull();
      expect(document.activeElement).toBe(trigger);
    });

    it('floats the find panel over the stage without moving the document', async () => {
      const stage = await open(1024);
      const before = stage.getBoundingClientRect();
      comp.openSearch();
      await settle();
      const panel = fixture.nativeElement.querySelector('[role="search"]').getBoundingClientRect() as DOMRect;
      expect(stage.getBoundingClientRect().top).toBe(before.top);
      expect(stage.getBoundingClientRect().height).toBe(before.height);
      expect(panel.top).toBeGreaterThanOrEqual(before.top);
      expect(panel.right).toBeLessThanOrEqual(before.right);
      expect(panel.height).toBeLessThanOrEqual(48);
    });

    it('opens the requested page once the browser can scroll the virtual spacers', async () => {
      fixture.componentRef.setInput('startPage', 10);
      const stage = await open(800, 20);
      expect(comp.activePage()).toBe(10);
      expect(stage.scrollTop).toBeGreaterThan(stage.clientHeight);
      expect(stage.querySelector('canvas[data-page="10"]')).toBeTruthy();
    });

    it('keeps the last page visible when changing modes and zooming beyond the old scroll range', async () => {
      const stage = await open(768, 8);
      comp.lastPage();
      await settle();
      comp.setScrollMode('page');
      comp.setZoom('page-fit');
      await settle();
      comp.setScrollMode('continuous');
      await settle();
      for (const mode of ['page-width', 2, 'page-width'] as const) {
        comp.setZoom(mode);
        await settle();
        expect(comp.activePage()).toBe(8);
        const page = stage.querySelector('canvas[data-page="8"]')!;
        if (!page) return fail('Expected the last page to remain mounted');
        expect(page.getBoundingClientRect().top).toBeLessThan(stage.getBoundingClientRect().bottom);
        expect(page.getBoundingClientRect().bottom).toBeGreaterThan(stage.getBoundingClientRect().top);
      }
    });

    it('shows a visible focus ring on the fit action without an application theme', async () => {
      await open(1024);
      const button = fixture.nativeElement.querySelector('[data-autoid="components-preview-pdf-layout-fit-page"]') as HTMLButtonElement;
      button.focus();
      expect(document.activeElement).toBe(button);
      expect(getComputedStyle(button).outlineStyle).not.toBe('none');
    });

    it('settles on a short rotated page without a vertical or horizontal scrollbar', async () => {
      const stage = await open(480, 1);
      comp.rotate('right');
      await settle();
      const scale = comp.zoom();
      const changes: number[] = [];
      comp.zoomChange.subscribe(value => changes.push(value));
      await settle();
      expect(stage.scrollHeight).toBe(stage.clientHeight);
      expect(stage.scrollWidth).toBe(stage.clientWidth);
      expect(comp.zoom()).toBe(scale);
      expect(changes).toEqual([]);
    });

    it('bounds the virtual window when a parent does not set a height', async () => {
      const stage = await open(800, 30);
      fixture.nativeElement.style.height = 'auto';
      browser.resizeListener?.();
      await settle();
      expect(stage.clientHeight).toBeGreaterThan(0);
      expect(stage.scrollHeight).toBeGreaterThan(stage.clientHeight);
      expect(stage.querySelectorAll('canvas').length).toBeLessThan(6);
    });

    it('lets a narrow viewer open and dismiss thumbnails without shrinking the document', async () => {
      const stage = await open(375);
      expect(comp.isSidebarOpen()).toBeFalse();
      const width = stage.clientWidth;
      comp.toggleSidebar();
      await settle();
      expect(comp.isSidebarOpen()).toBeTrue();
      expect(stage.clientWidth).toBe(width);
      comp.toggleSidebar();
      await settle();
      expectWidthFit(stage);
    });

    it('names icon actions and switches one button between fit page and fit width', async () => {
      await open(1280);
      const control = (id: string) =>
        fixture.nativeElement.querySelector(`[data-autoid="components-preview-pdf-layout-${id}"]`) as HTMLButtonElement | null;
      for (const button of Array.from(fixture.nativeElement.querySelectorAll('[role="toolbar"] button') as NodeListOf<HTMLElement>)) {
        expect(button.getAttribute('aria-label')).toBeTruthy();
        expect(button.title).toContain(button.getAttribute('aria-label')!);
        expect(button.innerText.trim().split('\n').length).toBe(1);
      }
      const fit = control('fit-page')!;
      expect(control('fit-width')).toBeNull();
      fit.focus();
      fit.click();
      await settle();
      expect(comp.zoomMode()).toBe('page-fit');
      expect(control('fit-page')).toBeNull();
      expect(control('fit-width')).toBe(fit);
      expect(document.activeElement).toBe(fit);
      fit.click();
      await settle();
      expect(comp.zoomMode()).toBe('page-width');
    });

    it('draws pages at the device pixel density and keeps their CSS size', async () => {
      browser.devicePixelRatio = 1.5;
      fixture.componentRef.setInput('initialZoom', 1);
      const stage = await open(1280);
      const canvas = stage.querySelector('canvas')!;
      expect(parseFloat(canvas.style.width)).toBe(595);
      expect(canvas.width).toBe(Math.floor(595 * 1.5));
    });
  });

  describe('loaded state', () => {
    let loadedEvents: { totalPages: number }[];

    beforeEach(async () => {
      fixture.componentRef.setInput('scrollMode', 'page');
      loadedEvents = [];
      comp.loaded.subscribe(e => loadedEvents.push(e));
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(3));
      await flush(fixture);
    });

    it('reports ready stage', () => {
      expect(comp.stage()).toBe('ready');
    });

    it('emits loaded with numPages + meta', () => {
      expect(loadedEvents.length).toBe(1);
      expect(loadedEvents[0].totalPages).toBe(3);
    });

    it('exposes numPages from meta', () => {
      expect(comp.numPages()).toBe(3);
    });

    it('keeps the toolbar anchored while a zoomed page scrolls in both directions', async () => {
      const host: HTMLElement = fixture.nativeElement;
      host.style.width = '460px';
      host.style.height = '380px';
      comp.setZoom(1.58);
      await flush(fixture);

      const stage = host.querySelector<HTMLElement>('.sd-preview-pdf-stage')!;
      const toolbar = host.querySelector<HTMLElement>('[role="toolbar"]')!;
      // The PDF test double uses fixed page dimensions. Give this page horizontal overflow as well.
      stage.querySelector<HTMLElement>('.sd-preview-pdf-page-wrap')!.style.minWidth = '1100px';
      const before = toolbar.getBoundingClientRect();
      stage.scrollTop = 160;
      stage.scrollLeft = 60;

      expect(stage.scrollTop).toBeGreaterThan(0);
      expect(stage.scrollLeft).toBeGreaterThan(0);
      const after = toolbar.getBoundingClientRect();
      expect(after.bottom).toBeCloseTo(before.bottom, 0);
      expect(after.left).toBeCloseTo(before.left, 0);
    });

    it('scrolls the zoomed document while the pointer remains over a toolbar button', async () => {
      const host: HTMLElement = fixture.nativeElement;
      host.style.height = '380px';
      comp.setZoom(1.58);
      await flush(fixture);
      const stage = host.querySelector<HTMLElement>('.sd-preview-pdf-stage')!;
      const button = host.querySelector<HTMLButtonElement>('[role="toolbar"] button:not([disabled])')!;
      const wheel = new WheelEvent('wheel', { deltaY: 80, bubbles: true, cancelable: true });
      button.dispatchEvent(wheel);
      expect(stage.scrollTop).toBeGreaterThan(0);
      expect(wheel.defaultPrevented).toBeTrue();
    });

    it('renders the page canvas', () => {
      const canvas = fixture.nativeElement.querySelector('canvas.sd-preview-pdf-page');
      expect(canvas).not.toBeNull();
    });
  });

  // ==========================================================================
  // Page navigation
  // ==========================================================================
  describe('page navigation', () => {
    let pageEvents: number[];

    beforeEach(async () => {
      pageEvents = [];
      comp.pageChange.subscribe(p => pageEvents.push(p));
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(5));
      await flush(fixture);
      pageEvents.length = 0; // ignore the initial pageChange emission
    });

    it('nextPage advances and emits', () => {
      comp.nextPage();
      expect(comp.activePage()).toBe(2);
      expect(pageEvents).toContain(2);
    });

    it('prevPage at page 1 is a no-op', () => {
      comp.prevPage();
      expect(comp.activePage()).toBe(1);
      expect(pageEvents.length).toBe(0);
    });

    it('prevPage from page 3 decrements to 2', () => {
      comp.goToPage(3);
      pageEvents.length = 0;
      comp.prevPage();
      expect(comp.activePage()).toBe(2);
    });

    it('firstPage jumps to 1', () => {
      comp.goToPage(4);
      comp.firstPage();
      expect(comp.activePage()).toBe(1);
    });

    it('lastPage jumps to numPages', () => {
      comp.lastPage();
      expect(comp.activePage()).toBe(5);
    });

    it('goToPage clamps over numPages', () => {
      comp.goToPage(99);
      expect(comp.activePage()).toBe(5);
    });

    it('goToPage clamps below 1', () => {
      comp.goToPage(0);
      expect(comp.activePage()).toBe(1);
    });
  });

  // ==========================================================================
  // Zoom
  // ==========================================================================
  describe('zoom', () => {
    beforeEach(async () => {
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(2));
      await flush(fixture);
    });

    it('zoomIn increases zoom by a step', () => {
      const before = comp.zoom();
      comp.zoomIn();
      expect(comp.zoom()).toBeGreaterThan(before);
    });

    it('zoomOut decreases zoom by a step', () => {
      comp.setZoom(2);
      const before = comp.zoom();
      comp.zoomOut();
      expect(comp.zoom()).toBeLessThan(before);
    });

    it('clamps to MIN_ZOOM', () => {
      for (let i = 0; i < 40; i++) comp.zoomOut();
      expect(comp.zoom()).toBeGreaterThanOrEqual(SdPreviewPdf.MIN_ZOOM);
    });

    it('clamps to MAX_ZOOM', () => {
      for (let i = 0; i < 60; i++) comp.zoomIn();
      expect(comp.zoom()).toBeLessThanOrEqual(SdPreviewPdf.MAX_ZOOM);
    });

    it('setZoom("page-fit") updates zoomMode', () => {
      comp.setZoom('page-fit');
      expect(comp.zoomMode()).toBe('page-fit');
    });

    it('setZoom(1.5) updates numeric zoom', () => {
      comp.setZoom(1.5);
      expect(comp.zoom()).toBeCloseTo(1.5, 5);
    });

    it('emits zoomChange after a render', async () => {
      const events: number[] = [];
      comp.zoomChange.subscribe(z => events.push(z));
      comp.setZoom(1.2);
      // wait for #renderActivePage's promise chain
      await flush(fixture);
      await flush(fixture);
      expect(events.length).toBeGreaterThan(0);
    });
  });

  // ==========================================================================
  // Rotate
  // ==========================================================================
  describe('rotate', () => {
    beforeEach(async () => {
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(2));
      await flush(fixture);
    });

    it('rotate("right") adds 90', () => {
      comp.rotate('right');
      expect(comp.rotation()).toBe(90);
    });

    it('rotate("right") wraps past 360', () => {
      comp.rotate('right');
      comp.rotate('right');
      comp.rotate('right');
      comp.rotate('right');
      expect(comp.rotation()).toBe(0);
    });

    it('rotate("left") wraps below 0', () => {
      comp.rotate('left');
      expect(comp.rotation()).toBe(270);
    });
  });

  // ==========================================================================
  // Sidebar
  // ==========================================================================
  describe('sidebar', () => {
    beforeEach(async () => {
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(2));
      await flush(fixture);
    });

    it('toggleSidebar flips openness', () => {
      const before = comp.isSidebarOpen();
      comp.toggleSidebar();
      expect(comp.isSidebarOpen()).toBe(!before);
    });

    it('setSidebarMode("outline") switches tab', () => {
      comp.setSidebarMode('outline');
      expect(comp.sidebarMode()).toBe('outline');
    });

    it('setSidebarMode("search") switches tab', () => {
      comp.setSidebarMode('search');
      expect(comp.sidebarMode()).toBe('search');
    });

    it('does not show a placeholder for an empty outline', async () => {
      comp.setSidebarMode('outline');
      await flush(fixture);
      const el = fixture.nativeElement.querySelector('.sd-preview-pdf-sidebar__message');
      expect(el).toBeNull();
    });

    it('links tabs to the active panel with selected semantics', () => {
      const tabs = fixture.nativeElement.querySelectorAll('[role="tab"]') as NodeListOf<HTMLElement>;
      const panel = fixture.nativeElement.querySelector('[role="tabpanel"]') as HTMLElement | null;
      expect(tabs[0].getAttribute('aria-selected')).toBe('true');
      expect(tabs[1].getAttribute('aria-selected')).toBe('false');
      expect(tabs[0].getAttribute('aria-controls')).toBe(panel?.id ?? null);
      expect(panel?.getAttribute('aria-labelledby')).toBe(tabs[0].id);
    });

    it('exposes sidebar and search disclosure state with controlled targets', async () => {
      fixture.componentRef.setInput('autoId', 'disclosures');
      await flush(fixture);

      const sidebarToggle = fixture.nativeElement.querySelector(`[data-autoId="${comp.autoIdSidebarToggle()}"]`) as HTMLButtonElement;
      const searchToggle = fixture.nativeElement.querySelector(`[data-autoId="${comp.autoIdSearchToggle()}"]`) as HTMLButtonElement;
      const sidebarPanel = fixture.nativeElement.querySelector('[role="tabpanel"]') as HTMLElement;
      const document = fixture.nativeElement.ownerDocument as Document;

      expect(sidebarToggle.getAttribute('aria-expanded')).toBe('true');
      const sidebarControls = sidebarToggle.getAttribute('aria-controls');
      const sidebarTarget = document.getElementById(sidebarControls ?? '');
      expect(sidebarTarget).not.toBeNull();
      expect(sidebarTarget?.hidden).toBeFalse();
      expect(sidebarPanel).not.toBeNull();
      expect(searchToggle.getAttribute('aria-expanded')).toBe('false');
      const searchControls = searchToggle.getAttribute('aria-controls');
      expect(searchControls).toBeTruthy();
      const collapsedSearchTarget = document.getElementById(searchControls ?? '');
      expect(collapsedSearchTarget).not.toBeNull();
      expect(collapsedSearchTarget?.hidden).toBeTrue();

      searchToggle.click();
      await flush(fixture);
      const searchBar = fixture.nativeElement.querySelector('[role="search"]') as HTMLElement;
      expect(searchToggle.getAttribute('aria-expanded')).toBe('true');
      expect(searchBar.id).toBe(searchControls ?? '');
      expect(document.getElementById(searchControls ?? '')).toBe(collapsedSearchTarget);
      expect(searchBar.hidden).toBeFalse();

      sidebarToggle.click();
      await flush(fixture);
      expect(sidebarToggle.getAttribute('aria-expanded')).toBe('false');
      expect(document.getElementById(sidebarControls ?? '')).toBe(sidebarTarget);
      expect(sidebarTarget?.hidden).toBeTrue();
    });

    it('uses arrow, Home, and End keys for roving tab focus with automatic activation', async () => {
      const tabs = fixture.nativeElement.querySelectorAll('[role="tab"]') as NodeListOf<HTMLButtonElement>;

      tabs[0].focus();
      tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await flush(fixture);
      expect(comp.sidebarMode()).toBe('outline');
      expect(document.activeElement).toBe(tabs[1]);
      expect(tabs[1].tabIndex).toBe(0);
      expect(tabs[0].tabIndex).toBe(-1);
      expect(comp.activePage()).toBe(1);

      tabs[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
      await flush(fixture);
      expect(comp.sidebarMode()).toBe('search');
      expect(document.activeElement).toBe(tabs[2]);

      tabs[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
      await flush(fixture);
      expect(comp.sidebarMode()).toBe('thumbnails');
      expect(document.activeElement).toBe(tabs[0]);

      tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      await flush(fixture);
      expect(comp.sidebarMode()).toBe('search');
      expect(document.activeElement).toBe(tabs[2]);
    });
  });

  describe('canvas resource limits', () => {
    it('clamps backing dimensions and pixel area while preserving logical CSS size', async () => {
      fixture.componentRef.setInput('scrollMode', 'page');
      fixture.componentRef.setInput('initialZoom', 'page-actual');
      fixture.componentRef.setInput('source', 'https://example.com/oversized.pdf');
      await flush(fixture);
      const doc = makeFakeDoc(1);
      const oversized = makeFakePage().page;
      oversized.getViewport = ({ scale }: { scale: number }) => ({ width: 20_000 * scale, height: 10_000 * scale });
      doc.getPage = () => Promise.resolve(oversized);
      lib.resolveNext(doc);
      await flush(fixture);
      comp.setZoom('page-actual');
      await flush(fixture);

      const canvas = fixture.nativeElement.querySelector('canvas.sd-preview-pdf-page') as HTMLCanvasElement;
      expect(canvas.width).toBeLessThanOrEqual(SdPreviewPdf.MAX_CANVAS_DIMENSION);
      expect(canvas.height).toBeLessThanOrEqual(SdPreviewPdf.MAX_CANVAS_DIMENSION);
      expect(canvas.width * canvas.height).toBeLessThanOrEqual(SdPreviewPdf.MAX_CANVAS_PIXELS);
      expect(parseFloat(canvas.style.width)).toBe(20_000);
      expect(parseFloat(canvas.style.height)).toBe(10_000);
    });
  });

  describe('recursive outline', () => {
    const outline: readonly SdPdfRawOutlineItem[] = [
      {
        title: 'Chapter 1',
        dest: [0],
        items: [
          {
            title: 'Section 1.1',
            dest: 'section-one',
            items: [{ title: 'Deep topic', dest: [{ num: 9, gen: 0 }] }],
          },
        ],
      },
      { title: 'Project website', url: 'https://example.com/docs' },
      { title: 'Unsafe link', url: 'javascript:alert(1)' },
    ];

    async function loadOutlinedDocument(): Promise<void> {
      fixture.componentRef.setInput('source', 'https://example.com/outlined.pdf');
      await flush(fixture);
      lib.resolveNext(
        makeFakeDoc(6, {
          outline,
          destinations: { 'section-one': [1] },
          pageIndices: { 9: 3 },
        })
      );
      await flush(fixture);
      comp.setSidebarMode('outline');
      await flush(fixture);
    }

    it('projects three-level items and resolves direct, named, and reference destinations', async () => {
      await loadOutlinedDocument();

      const tree = comp.outline();
      expect(tree[0].page).toBe(1);
      expect(tree[0].children[0].page).toBe(2);
      expect(tree[0].children[0].children[0].page).toBe(4);
      expect(tree[1].url).toBe('https://example.com/docs');
      expect(tree[2].url).toBeUndefined();

      const externalLink = fixture.nativeElement.querySelector('a[href="https://example.com/docs"]') as HTMLAnchorElement;
      expect(externalLink.target).toBe('_blank');
      expect(externalLink.rel).toContain('noopener');
      expect(fixture.nativeElement.querySelector('a[href^="javascript:"]')).toBeNull();
    });

    it('renders tree semantics, tracks the current page, and supports tree keyboard navigation', async () => {
      await loadOutlinedDocument();

      const tree = fixture.nativeElement.querySelector('[role="tree"]') as HTMLElement;
      expect(tree).not.toBeNull();
      let items = tree.querySelectorAll<HTMLElement>('[role="treeitem"]');
      expect(Array.from(items).map(item => item.getAttribute('aria-level'))).toEqual(['1', '2', '3', '1', '1']);
      expect(items[0].getAttribute('aria-expanded')).toBe('true');
      expect(items[0].getAttribute('aria-current')).toBe('page');

      items[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      await flush(fixture);
      items = tree.querySelectorAll<HTMLElement>('[role="treeitem"]');
      expect(items.length).toBe(3);
      expect(items[0].getAttribute('aria-expanded')).toBe('false');

      items[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await flush(fixture);
      items = tree.querySelectorAll<HTMLElement>('[role="treeitem"]');
      items[0].focus();
      items[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await flush(fixture);
      expect(document.activeElement?.textContent).toContain('Section 1.1');

      (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      expect(comp.activePage()).toBe(2);
      await flush(fixture);
      expect(tree.querySelectorAll<HTMLElement>('[role="treeitem"]')[1].getAttribute('aria-current')).toBe('page');
    });

    it('bounds cyclic and excessively deep outline graphs while preserving safe partial rows', async () => {
      const root = { title: 'Root', dest: [0], items: [] as SdPdfRawOutlineItem[] };
      root.items.push(root);
      fixture.componentRef.setInput('source', 'https://example.com/cyclic-outline.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(2, { outline: [root] }));
      await flush(fixture);

      expect(comp.stage()).toBe('ready');
      expect(comp.outline().map(item => item.title)).toEqual(['Root']);
      expect(comp.outline()[0].children).toEqual([]);
    });

    it('renders a shared DAG node beneath every parent while still stopping ancestor cycles', async () => {
      const shared: SdPdfRawOutlineItem = { title: 'Shared section', dest: [1] };
      const first: SdPdfRawOutlineItem = { title: 'First parent', dest: [0], items: [shared] };
      const second: SdPdfRawOutlineItem = { title: 'Second parent', dest: [0], items: [shared] };
      fixture.componentRef.setInput('source', 'https://example.com/dag-outline.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(2, { outline: [first, second] }));
      await flush(fixture);

      expect(comp.outline().map(item => item.children.map(child => child.title))).toEqual([['Shared section'], ['Shared section']]);
      expect(comp.outline()[0].children[0].id).not.toBe(comp.outline()[1].children[0].id);
    });

    it('keeps invalid or rejected destinations as non-navigable partial outline items', async () => {
      const doc = makeFakeDoc(2, {
        outline: [
          { title: 'Before start', dest: [-1] },
          { title: 'Past end', dest: [99] },
          { title: 'Rejected named target', dest: 'broken' },
        ],
      });
      doc.getDestination = () => Promise.reject(new Error('bad destination'));
      fixture.componentRef.setInput('source', 'https://example.com/invalid-destinations.pdf');
      await flush(fixture);
      lib.resolveNext(doc);
      await flush(fixture);

      expect(comp.outline().map(item => item.page)).toEqual([null, null, null]);
      expect(comp.stage()).toBe('ready');
    });

    it('discards a named destination that resolves after source replacement', async () => {
      const destination = deferred<readonly unknown[] | null>();
      const staleTracker = { calls: 0 };
      const stale = makeFakeDoc(2, {
        destroyTracker: staleTracker,
        outline: [{ title: 'Stale target', dest: 'later' }],
      });
      stale.getDestination = () => destination.promise;
      fixture.componentRef.setInput('source', 'https://example.com/stale-outline.pdf');
      await flush(fixture);
      lib.resolveAt(0, stale);
      await flush(fixture, 1);

      fixture.componentRef.setInput('source', 'https://example.com/current.pdf');
      await flush(fixture);
      lib.resolveAt(1, makeFakeDoc(1, { outline: [{ title: 'Current', dest: [0] }] }));
      await flush(fixture);
      destination.resolve([1]);
      await flush(fixture);

      expect(comp.outline().map(item => item.title)).toEqual(['Current']);
      expect(staleTracker.calls).toBeGreaterThan(0);
    });
  });

  // ==========================================================================
  // Keyboard
  // ==========================================================================
  describe('keyboard', () => {
    beforeEach(async () => {
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(5));
      await flush(fixture);
    });

    function key(k: string): void {
      const ev = new KeyboardEvent('keydown', { key: k, bubbles: true });
      comp.onKeyDown(ev);
    }

    it('ArrowRight advances page', () => {
      key('ArrowRight');
      expect(comp.activePage()).toBe(2);
    });

    it('ArrowLeft goes back', () => {
      comp.goToPage(3);
      key('ArrowLeft');
      expect(comp.activePage()).toBe(2);
    });

    it('Home jumps to first page', () => {
      comp.goToPage(4);
      key('Home');
      expect(comp.activePage()).toBe(1);
    });

    it('End jumps to last page', () => {
      key('End');
      expect(comp.activePage()).toBe(5);
    });

    it('+ zooms in', () => {
      const before = comp.zoom();
      key('+');
      expect(comp.zoom()).toBeGreaterThan(before);
    });

    it('0 sets page-fit mode', () => {
      key('0');
      expect(comp.zoomMode()).toBe('page-fit');
    });

    it('r rotates right', () => {
      key('r');
      expect(comp.rotation()).toBe(90);
    });

    it('Esc does NOT emit close (per new pattern)', () => {
      let closes = 0;
      comp.close.subscribe(() => closes++);
      key('Escape');
      expect(closes).toBe(0);
    });

    it('leaves browser shortcuts alone', () => {
      const zoom = comp.zoomMode();
      for (const init of [
        { key: 'r', ctrlKey: true },
        { key: '+', ctrlKey: true },
        { key: '-', metaKey: true },
        { key: '0', ctrlKey: true },
        { key: 'ArrowRight', altKey: true },
      ]) {
        const event = new KeyboardEvent('keydown', { ...init, cancelable: true });
        comp.onKeyDown(event);
        expect(event.defaultPrevented).withContext(init.key).toBeFalse();
      }
      expect(comp.rotation()).toBe(0);
      expect(comp.zoomMode()).toBe(zoom);
      expect(comp.activePage()).toBe(1);
    });

    it('ignores keys when target is an INPUT', () => {
      const input = document.createElement('input');
      const ev = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true });
      Object.defineProperty(ev, 'target', { value: input });
      comp.onKeyDown(ev);
      expect(comp.activePage()).toBe(1);
    });
  });

  // ==========================================================================
  // Error states
  // ==========================================================================
  describe('renewable PDF sources', () => {
    const first = 'https://files.test/first.pdf';
    const fresh = 'https://files.test/new.pdf';

    async function bind(value: unknown): Promise<void> {
      fixture.componentRef.setInput('source', value);
      await flush(fixture);
    }

    it('tracks a source signal and stops tracking it when replaced', async () => {
      const current = signal<string | null>(null);
      await bind(current);
      expect(comp.stage()).toBe('empty');
      current.set(first);
      await flush(fixture);
      expect(lib.lastSpec()).toEqual({ url: first });
      current.set(fresh);
      await flush(fixture);
      expect(lib.lastSpec()).toEqual({ url: fresh });
      await bind(null);
      current.set(first);
      await flush(fixture);
      expect(comp.stage()).toBe('empty');
      expect(lib.callCount()).toBe(2);
    });

    it('calls the promise provider again on a 403 and only announces the recovered PDF', async () => {
      const errors: unknown[] = [];
      comp.loadError.subscribe(e => errors.push(e));
      let calls = 0;
      await bind(async () => (++calls === 1 ? first : fresh));
      expect(lib.lastSpec()).toEqual({ url: first });
      lib.rejectNext(Object.assign(new Error('expired'), { name: 'ResponseException', status: 403 }));
      await flush(fixture);
      expect(lib.lastSpec()).toEqual({ url: fresh });
      lib.resolveNext(makeFakeDoc(2));
      await flush(fixture);
      expect(comp.stage()).toBe('ready');
      expect(calls).toBe(2);
      expect(errors).toEqual([]);
    });

    it('makes at most two automatic renewals and manual retry asks for a new link', async () => {
      const urls = [first, first, first, fresh];
      const errors: unknown[] = [];
      comp.loadError.subscribe(e => errors.push(e));
      const provider = jasmine.createSpy('provider').and.callFake(() => urls.shift());
      await bind(provider);
      for (let i = 0; i < 3; i++) {
        lib.rejectNext(new UnexpectedResponseException('403 ' + first + '?secret=private'));
        await flush(fixture);
      }
      expect(provider).toHaveBeenCalledTimes(3);
      expect(comp.stage()).toBe('error');
      expect(errors.length).toBe(1);
      expect(JSON.stringify(errors)).not.toContain('secret');
      const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement;
      expect(alert.querySelectorAll('button').length).toBe(1);
      alert.querySelector('button')!.click();
      comp.retryLoad();
      await flush(fixture);
      expect(provider).toHaveBeenCalledTimes(4);
      expect(lib.lastSpec()).toEqual({ url: fresh });
      lib.resolveNext(makeFakeDoc(1));
      await flush(fixture);
      expect(comp.stage()).toBe('ready');
    });

    it('takes one observable emission, renews on failure and unsubscribes from replaced sources', async () => {
      const links = new Subject<string>();
      let calls = 0;
      await bind(() => (++calls === 1 ? of(first, fresh) : links));
      expect(lib.lastSpec()).toEqual({ url: first });
      lib.rejectNext(new UnexpectedResponseException('403'));
      await flush(fixture);
      expect(links.observed).toBeTrue();
      expect(fixture.nativeElement.querySelector('[role="status"]')).not.toBeNull();
      await bind(fresh);
      expect(links.observed).toBeFalse();
      links.next(first);
      expect(lib.lastSpec()).toEqual({ url: fresh });
    });

    it('cancels the provider subscription when the viewer is destroyed', async () => {
      const links = new Subject<string>();
      await bind(() => links);
      expect(links.observed).toBeTrue();
      fixture.destroy();
      expect(links.observed).toBeFalse();
    });

    it('ignores a previous promise even if it resolves after selecting another document', async () => {
      let resolve!: (url: string) => void;
      const pending = new Promise<string>(done => (resolve = done));
      await bind(() => pending);
      await bind(fresh);
      resolve(first);
      await flush(fixture);
      expect(lib.callCount()).toBe(1);
      expect(lib.lastSpec()).toEqual({ url: fresh });
    });

    it('recovers provider errors and preserves a refreshed descriptor', async () => {
      let calls = 0;
      const descriptor = { url: fresh, httpHeaders: { 'X-Document': 'sample' }, withCredentials: true };
      await bind(() => {
        if (++calls === 1) throw new Error('temporary');
        if (calls === 2) return throwError(() => new Error('offline'));
        return of(descriptor);
      });
      expect(calls).toBe(3);
      expect(lib.lastSpec()).toEqual(descriptor);
    });

    it('rejects arrays without selecting a file or retrying', async () => {
      const provider = jasmine.createSpy('provider').and.returnValue([first, fresh]);
      await bind(provider);
      expect(provider).toHaveBeenCalledTimes(1);
      expect(comp.loadError$()?.reason).toBe('invalid');
      await bind([first]);
      expect(comp.loadError$()?.reason).toBe('invalid');
      expect(lib.callCount()).toBe(0);
    });

    it('does not renew a password-protected or invalid PDF', async () => {
      for (const err of [new PasswordException('locked'), new InvalidPDFException('broken')]) {
        const provider = jasmine.createSpy('provider').and.returnValue(first);
        await bind(provider);
        lib.rejectNext(err);
        await flush(fixture);
        expect(provider).toHaveBeenCalledTimes(1);
        expect(comp.stage()).toBe('error');
      }
    });

    function useContinuousView(): void {
      fixture.componentRef.setInput('scrollMode', 'continuous');
      fixture.componentRef.setInput('sidebarOpen', false);
      fixture.componentRef.setInput('initialZoom', 1);
      fixture.nativeElement.style.cssText = 'display:block;width:850px;height:500px';
    }

    async function renderWindow(): Promise<void> {
      await flush(fixture);
      for (let frame = 0; frame < 3; frame++) {
        await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
        fixture.detectChanges();
      }
      await flush(fixture);
    }

    it('does not renew a stable binding during change detection or after the retry limit', async () => {
      const provider = jasmine.createSpy('provider').and.returnValue(first);
      await bind(provider);
      for (let attempt = 1; attempt <= 3; attempt++) {
        await bind(provider);
        expect(provider).toHaveBeenCalledTimes(attempt);
        lib.rejectNext(new UnexpectedResponseException('403'));
        await flush(fixture);
      }
      await bind(provider);
      expect(provider).toHaveBeenCalledTimes(3);
      expect(comp.stage()).toBe('error');
    });

    it('keeps one retry limit when different pages fail after a sibling has rendered', async () => {
      useContinuousView();
      const provider = jasmine.createSpy('provider').and.returnValue(first);
      await bind(provider);
      for (const failedPage of [2, 1, 2]) {
        const doc = makeFakeDoc(2);
        const read = doc.getPage;
        let reject!: (reason: Error) => void;
        const pending = new Promise<never>((_, fail) => (reject = fail));
        spyOn(doc, 'getPage').and.callFake(page => (page === failedPage ? pending : read(page)));
        lib.resolveNext(doc);
        await renderWindow();
        const otherPage = failedPage === 1 ? 2 : 1;
        expect(doc._pageRecords.get(otherPage)?.rendered).toBeGreaterThan(0);
        reject(new UnexpectedResponseException('403'));
        await flush(fixture);
      }
      expect(provider).toHaveBeenCalledTimes(3);
      expect(comp.stage()).toBe('error');
    });

    it('can renew a later expiry after the whole window has loaded successfully', async () => {
      useContinuousView();
      const provider = jasmine.createSpy('provider').and.returnValue(first);
      await bind(provider);
      for (let attempt = 0; attempt < 2; attempt++) {
        lib.rejectNext(new UnexpectedResponseException('403'));
        await flush(fixture);
      }
      const doc = makeFakeDoc(2);
      lib.resolveNext(doc);
      await renderWindow();
      expect(comp.stage()).toBe('ready');
      expect(provider).toHaveBeenCalledTimes(3);
      spyOn(doc, 'getPage').and.rejectWith(new UnexpectedResponseException('403'));
      comp.setZoom(1.5);
      await renderWindow();
      expect(provider).toHaveBeenCalledTimes(4);
    });

    it('bounds retries across simultaneous range failures in continuous mode', async () => {
      useContinuousView();
      const provider = jasmine.createSpy('provider').and.returnValue(first);
      const errors: unknown[] = [];
      comp.loadError.subscribe(error => errors.push(error));
      await bind(provider);

      for (let attempt = 1; attempt <= 3; attempt++) {
        const doc = makeFakeDoc(4);
        spyOn(doc, 'getPage').and.rejectWith(new UnexpectedResponseException('403'));
        lib.resolveNext(doc);
        await renderWindow();
        expect(provider).toHaveBeenCalledTimes(Math.min(attempt + 1, 3));
      }
      expect(errors.length).toBe(1);
      expect(comp.stage()).toBe('error');
    });

    it('rejects asynchronous arrays and ignores stale promise failures', async () => {
      await bind(async () => [first]);
      expect(comp.loadError$()?.reason).toBe('invalid');
      await bind(() => of([first]));
      expect(comp.loadError$()?.reason).toBe('invalid');
      let reject!: (err: Error) => void;
      const pending = new Promise<string>((_, fail) => (reject = fail));
      await bind(() => pending);
      await bind(fresh);
      reject(new Error('expired'));
      lib.resolveNext(makeFakeDoc(2));
      await flush(fixture);
      expect(lib.callCount()).toBe(1);
      expect(comp.stage()).toBe('ready');
    });

    it('releases an observable after its first valid source and opens the resolved URL', async () => {
      const links = new Subject<string>();
      await bind(() => links);
      links.next(fresh);
      expect(links.observed).toBeFalse();
      links.next(first);
      await flush(fixture);
      expect(lib.lastSpec()).toEqual({ url: fresh });
      expect(lib.callCount()).toBe(1);
      lib.resolveNext(makeFakeDoc(1));
      await flush(fixture);
      expect(comp.openInNewTab()).toBeTrue();
      expect(browser.openedTabs).toEqual([fresh]);
    });

    it('recovers page access after expiry without resetting page, rotation or zoom', async () => {
      fixture.componentRef.setInput('scrollMode', 'page');
      fixture.componentRef.setInput('sidebarOpen', false);
      let calls = 0;
      await bind(() => (++calls === 1 ? first : fresh));
      const doc = makeFakeDoc(4);
      lib.resolveNext(doc);
      await flush(fixture);
      comp.setZoom(1.5);
      comp.rotate('right');
      await flush(fixture);
      spyOn(doc, 'getPage').and.rejectWith(new UnexpectedResponseException('403'));
      comp.goToPage(3);
      await flush(fixture);
      expect(calls).toBe(2);
      lib.resolveNext(makeFakeDoc(4));
      await flush(fixture);
      expect(comp.stage()).toBe('ready');
      expect(comp.activePage()).toBe(3);
      expect(comp.rotation()).toBe(90);
      expect(comp.zoomMode()).toBe(1.5);
    });
  });

  describe('error states', () => {
    async function triggerError(err: unknown): Promise<{ reason: string }> {
      const errors: { reason: string }[] = [];
      comp.loadError.subscribe(e => errors.push(e));
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      lib.rejectNext(err);
      await flush(fixture);
      await flush(fixture);
      return errors[0];
    }

    it('classifies PasswordException → password', async () => {
      const e = await triggerError(new PasswordException('locked'));
      expect(e.reason).toBe('password');
      expect(comp.stage()).toBe('error');
    });

    it('classifies InvalidPDFException → invalid', async () => {
      const e = await triggerError(new InvalidPDFException('bad'));
      expect(e.reason).toBe('invalid');
    });

    it('classifies MissingPDFException → network', async () => {
      const e = await triggerError(new MissingPDFException('404'));
      expect(e.reason).toBe('network');
    });

    it('classifies UnexpectedResponseException → network', async () => {
      const e = await triggerError(new UnexpectedResponseException('500'));
      expect(e.reason).toBe('network');
    });

    it('classifies generic Error → unknown', async () => {
      const e = await triggerError(new Error('weird'));
      expect(e.reason).toBe('unknown');
    });

    it('announces the error state as an alert', async () => {
      await triggerError(new InvalidPDFException('bad'));
      const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement | null;
      expect(alert).not.toBeNull();
      expect(alert?.getAttribute('aria-live')).toBe('assertive');
    });

    it('retryLoad triggers another getDocument call', async () => {
      await triggerError(new Error('first try'));
      const before = lib.callCount();
      comp.retryLoad();
      await flush(fixture);
      expect(lib.callCount()).toBe(before + 1);
    });
  });

  // ==========================================================================
  // Source variants
  // ==========================================================================
  describe('source variants', () => {
    it('accepts a string URL', async () => {
      fixture.componentRef.setInput('source', 'https://example.com/abc.pdf');
      await flush(fixture);
      const spec = lib.lastSpec() as { url?: string };
      expect(spec.url).toBe('https://example.com/abc.pdf');
    });

    it('accepts an object {url, httpHeaders}', async () => {
      fixture.componentRef.setInput('source', {
        url: 'https://example.com/secure.pdf',
        httpHeaders: { Authorization: 'Bearer x' },
      });
      await flush(fixture);
      const spec = lib.lastSpec() as { url?: string; httpHeaders?: Record<string, string> };
      expect(spec.url).toContain('secure.pdf');
      expect(spec.httpHeaders?.['Authorization']).toBe('Bearer x');
    });

    it('accepts a File and passes {data}', async () => {
      const file = new File([new Uint8Array([1, 2, 3])], 'doc.pdf', { type: 'application/pdf' });
      fixture.componentRef.setInput('source', file);
      await flush(fixture);
      await flush(fixture);
      const spec = lib.lastSpec() as { data?: Uint8Array };
      expect(spec.data).toBeInstanceOf(Uint8Array);
      expect(comp.filename()).toBe('doc.pdf');
    });

    it('accepts a Uint8Array', async () => {
      const u8 = new Uint8Array([0x25, 0x50, 0x44, 0x46]);
      fixture.componentRef.setInput('source', u8);
      await flush(fixture);
      const spec = lib.lastSpec() as { data?: Uint8Array };
      expect(spec.data).not.toBe(u8);
      expect(spec.data).toEqual(u8);
    });

    it('accepts an ArrayBuffer', async () => {
      const buf = new ArrayBuffer(8);
      fixture.componentRef.setInput('source', buf);
      await flush(fixture);
      const spec = lib.lastSpec() as { data?: Uint8Array };
      expect(spec.data).toBeInstanceOf(Uint8Array);
    });

    it('accepts {data} object', async () => {
      const data = new Uint8Array(4);
      fixture.componentRef.setInput('source', { data });
      await flush(fixture);
      const spec = lib.lastSpec() as { data?: Uint8Array };
      expect(spec.data).not.toBe(data);
      expect(spec.data).toEqual(data);
    });

    it('threads [httpHeaders] input into the spec', async () => {
      fixture.componentRef.setInput('httpHeaders', { 'X-Test': '1' });
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      const spec = lib.lastSpec() as { httpHeaders?: Record<string, string> };
      expect(spec.httpHeaders?.['X-Test']).toBe('1');
    });
  });

  // ==========================================================================
  // Reentrancy
  // ==========================================================================
  describe('reentrancy', () => {
    it('destroys an unresolved loading task when the source changes', async () => {
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);

      fixture.componentRef.setInput('source', 'https://example.com/b.pdf');
      await flush(fixture);

      expect(lib.taskAt(0).destroyCalls).toBe(1);
    });

    it('observes an asynchronous loading-task destroy rejection', async () => {
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      const task = lib.taskAt(0);
      task.destroy = () => {
        task.destroyCalls++;
        return Promise.reject(new Error('worker teardown failed'));
      };

      fixture.componentRef.setInput('source', 'https://example.com/b.pdf');
      await flush(fixture);

      expect(task.destroyCalls).toBe(1);
    });

    it('prevents stale metadata from replacing the newer document', async () => {
      const metadataA = deferred<{ info?: { Title?: string } }>();
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      const docA = makeFakeDoc(9, { metadata: metadataA.promise });
      lib.resolveAt(0, docA);
      await flush(fixture, 1);

      fixture.componentRef.setInput('source', 'https://example.com/b.pdf');
      await flush(fixture);
      lib.resolveAt(1, makeFakeDoc(2));
      await flush(fixture);
      expect(comp.numPages()).toBe(2);

      metadataA.resolve({ info: { Title: 'stale' } });
      await flush(fixture);

      expect(comp.numPages()).toBe(2);
      expect(docA._destroyTracker.calls).toBeGreaterThan(0);
    });

    it('invalidates an old search continuation after source replacement', async () => {
      const text = deferred<{ items: { str: string }[] }>();
      const docA = makeFakeDoc(1);
      const page = makeFakePage().page;
      page.getTextContent = () => text.promise;
      docA.getPage = () => Promise.resolve(page);
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      lib.resolveAt(0, docA);
      await flush(fixture);

      const searching = comp.search('stale');
      await Promise.resolve();
      fixture.componentRef.setInput('source', 'https://example.com/b.pdf');
      await flush(fixture);
      lib.resolveAt(1, makeFakeDoc(2));
      await flush(fixture);
      text.resolve({ items: [{ str: 'stale' }] });
      await searching;
      await flush(fixture);

      expect(comp.searchTotal()).toBe(0);
      expect(comp.activePage()).toBe(1);
    });

    it('cleans a stale thumbnail page without updating the new document cache', async () => {
      const pageDeferred = deferred<ReturnType<typeof makeFakePage>['page']>();
      const pageState = makeFakePage();
      const docA = makeFakeDoc(1);
      docA.getPage = () => pageDeferred.promise;
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      lib.resolveAt(0, docA);
      await flush(fixture);

      const rendering = comp.renderThumbnailForPage(1);
      fixture.componentRef.setInput('source', 'https://example.com/b.pdf');
      await flush(fixture);
      lib.resolveAt(1, makeFakeDoc(1));
      await flush(fixture);
      pageDeferred.resolve(pageState.page);
      await rendering;
      await flush(fixture);

      expect(pageState.records.cleaned).toBeGreaterThan(0);
      expect(comp.thumbCache()[1]).toBeUndefined();
    });

    it('destroys previous doc when source changes', async () => {
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      const destroyA = { calls: 0 };
      lib.resolveNext(makeFakeDoc(1, { destroyTracker: destroyA }));
      await flush(fixture);

      fixture.componentRef.setInput('source', 'https://example.com/b.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(2));
      await flush(fixture);

      expect(destroyA.calls).toBeGreaterThan(0);
    });

    it('keeps render token monotonic across source changes', async () => {
      // Two sequential loads — second one's token must invalidate the first.
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(3));
      await flush(fixture);
      expect(comp.numPages()).toBe(3);

      // New source — must replace state cleanly.
      fixture.componentRef.setInput('source', 'https://example.com/b.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(7));
      await flush(fixture);
      expect(comp.numPages()).toBe(7);
    });
  });

  // ==========================================================================
  // Cleanup
  // ==========================================================================
  describe('cleanup', () => {
    it('cancels loading and destroys a document that resolves after component destruction', async () => {
      const loaded: number[] = [];
      comp.loaded.subscribe(event => loaded.push(event.totalPages));
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      const stale = makeFakeDoc(4);

      fixture.destroy();
      lib.resolveAt(0, stale);
      await Promise.resolve();
      await Promise.resolve();

      expect(lib.taskAt(0).destroyCalls).toBe(1);
      expect(stale._destroyTracker.calls).toBe(1);
      expect(loaded).toEqual([]);
    });

    it('does not call pdfjs while the browser adapter reports SSR', async () => {
      browser.isBrowser = false;
      fixture.componentRef.setInput('source', 'https://example.com/server.pdf');
      await flush(fixture);

      expect(lib.callCount()).toBe(0);
      expect(comp.stage()).toBe('empty');
    });

    it('destroys the pdfDoc on component destroy', async () => {
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      const tracker = { calls: 0 };
      lib.resolveNext(makeFakeDoc(2, { destroyTracker: tracker }));
      await flush(fixture);
      fixture.destroy();
      // Microtask flush after destroy
      await Promise.resolve();
      expect(tracker.calls).toBeGreaterThan(0);
    });
  });

  // ==========================================================================
  // Download
  // ==========================================================================
  describe('download', () => {
    it('revokes an owned object URL when the source changes', async () => {
      fixture.componentRef.setInput('source', new Blob([new Uint8Array([1, 2, 3])], { type: 'application/pdf' }));
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(1));
      await flush(fixture);

      comp.downloadFile();
      expect(browser.createdUrls).toEqual(['blob:fake-1']);
      expect(browser.downloads[0]?.href).toBe('blob:fake-1');

      fixture.componentRef.setInput('source', null);
      await flush(fixture);
      expect(browser.revokedUrls).toEqual(['blob:fake-1']);
    });

    it('saves a URL source from the loaded bytes, so another origin cannot turn the download into a new tab', async () => {
      fixture.componentRef.setInput('source', 'https://example.com/files/H%E1%BB%A3p%20%C4%91%E1%BB%93ng.pdf?token=1');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(1));
      await flush(fixture);

      const events: { filename: string }[] = [];
      comp.download.subscribe(e => events.push(e));
      expect(await comp.downloadFileAsync()).toBeTrue();
      expect(browser.downloads).toEqual([{ href: 'blob:fake-1', filename: 'Hợp đồng.pdf' }]);
      expect(events).toEqual([{ filename: 'Hợp đồng.pdf' }]);
      expect(browser.openedTabs).toEqual([]);
    });

    it('falls back to the URL when the bytes are not available', async () => {
      const doc = makeFakeDoc(1);
      doc.getData = () => Promise.reject(new Error('gone'));
      fixture.componentRef.setInput('source', 'https://example.com/test.pdf');
      await flush(fixture);
      lib.resolveNext(doc);
      await flush(fixture);
      expect(await comp.downloadFileAsync()).toBeTrue();
      expect(browser.downloads[0].href).toBe('https://example.com/test.pdf');
    });

    it('names the file after the server header, then the title, when the URL has no file name', async () => {
      fixture.componentRef.setInput('title', 'Phụ lục 2');
      fixture.componentRef.setInput('source', '/api/files/42/download');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(1));
      await flush(fixture);
      await comp.downloadFileAsync();

      const served = makeFakeDoc(1);
      served.getMetadata = () => Promise.resolve({ info: {}, contentDispositionFilename: 'server.pdf' }) as never;
      fixture.componentRef.setInput('source', '/api/files/43/download');
      await flush(fixture);
      lib.resolveNext(served);
      await flush(fixture);
      await comp.downloadFileAsync();
      expect(browser.downloads.map(item => item.filename)).toEqual(['Phụ lục 2.pdf', 'server.pdf']);
    });

    it('refuses to download an unsafe string source', async () => {
      fixture.componentRef.setInput('source', 'javascript:alert(1)');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(1));
      await flush(fixture);
      const events: { filename: string }[] = [];
      comp.download.subscribe(e => events.push(e));

      expect(await comp.downloadFileAsync()).toBeFalse();
      expect(browser.downloads).toEqual([]);
      expect(events).toEqual([]);
    });

    it('refuses to download an unsafe { url } source', async () => {
      fixture.componentRef.setInput('source', { url: 'data:text/html,<p>x</p>' });
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(1));
      await flush(fixture);

      expect(await comp.downloadFileAsync()).toBeFalse();
      expect(browser.downloads).toEqual([]);
    });

    it('no-ops when downloadable=false', async () => {
      fixture.componentRef.setInput('downloadable', false);
      fixture.componentRef.setInput('source', 'https://example.com/test.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(1));
      await flush(fixture);

      const events: { filename: string }[] = [];
      comp.download.subscribe(e => events.push(e));
      spyOn(HTMLAnchorElement.prototype, 'click').and.stub();
      comp.downloadFile();
      expect(events.length).toBe(0);
    });

    it('downloads {data} sources through the awaitable helper', async () => {
      fixture.componentRef.setInput('source', { data: new Uint8Array([1, 2, 3]) });
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(1));
      await flush(fixture);

      expect(await comp.downloadFileAsync()).toBeTrue();
      expect(browser.downloads[0]?.href).toBe('blob:fake-1');
    });

    it('uses loaded document bytes for authenticated URL descriptors and only lets the latest request win', async () => {
      const first = deferred<FakePdfData>();
      const second = deferred<FakePdfData>();
      let calls = 0;
      const doc = makeFakeDoc(1);
      doc.getData = () => (calls++ === 0 ? first.promise : second.promise);
      const source = { url: 'https://example.com/private.pdf', httpHeaders: { Authorization: 'Bearer secret' } };
      fixture.componentRef.setInput('source', source);
      await flush(fixture);
      lib.resolveNext(doc);
      await flush(fixture);

      const older = comp.downloadFileAsync();
      const latest = comp.downloadFileAsync();
      second.resolve(new Uint8Array([2]));
      expect(await latest).toBeTrue();
      first.resolve(new Uint8Array([1]));
      expect(await older).toBeFalse();
      expect(browser.downloads.length).toBe(1);
    });

    it('invalidates an authenticated download waiting on bytes when the source changes', async () => {
      const data = deferred<FakePdfData>();
      const doc = makeFakeDoc(1);
      doc.getData = () => data.promise;
      fixture.componentRef.setInput('source', { url: 'https://example.com/private.pdf', withCredentials: true });
      await flush(fixture);
      lib.resolveNext(doc);
      await flush(fixture);

      const pending = comp.downloadFileAsync();
      fixture.componentRef.setInput('source', null);
      await flush(fixture);
      data.resolve(new Uint8Array([1]));

      expect(await pending).toBeFalse();
      expect(browser.downloads).toEqual([]);
    });

    it('promptly revokes generated URLs and keeps active URL ownership bounded under repetition', async () => {
      fixture.componentRef.setInput('source', { data: new Uint8Array([1, 2, 3]) });
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(1));
      await flush(fixture);

      for (let index = 0; index < 1000; index++) {
        expect(await comp.downloadFileAsync()).toBeTrue();
        await Promise.resolve();
        expect(browser.createdUrls.length - browser.revokedUrls.length).toBeLessThanOrEqual(1);
      }
      await Promise.resolve();
      expect(browser.revokedUrls.length).toBe(browser.createdUrls.length);
    });
  });

  // ==========================================================================
  // Open in a new tab
  // ==========================================================================
  describe('open in new tab', () => {
    async function load(source: unknown, doc = makeFakeDoc(1)): Promise<void> {
      fixture.componentRef.setInput('source', source);
      await flush(fixture);
      lib.resolveNext(doc);
      await flush(fixture);
    }

    it('opens a plain URL directly and does not download it', async () => {
      await load('https://example.com/a.pdf');
      expect(comp.openInNewTab()).toBeTrue();
      expect(browser.openedTabs).toEqual(['https://example.com/a.pdf']);
      expect(browser.downloads).toEqual([]);
      expect(browser.createdUrls).toEqual([]);
    });

    it('reuses one object URL for local data and does not revoke it while a tab may still read it', async () => {
      await load({ data: new Uint8Array([1, 2, 3]) });
      comp.openInNewTab();
      comp.openInNewTab();
      expect(browser.openedTabs).toEqual(['blob:fake-1', 'blob:fake-1']);
      fixture.componentRef.setInput('source', null);
      await flush(fixture);
      expect(browser.revokedUrls).toEqual([]);
    });

    it('opens the tab inside the click for a protected URL and fills it from the loaded bytes', async () => {
      await load({ url: 'https://example.com/private.pdf', httpHeaders: { Authorization: 'Bearer test' } });
      expect(comp.openInNewTab()).toBeTrue();
      expect(browser.openedTabs[0]).toBeInstanceOf(Promise);
      expect(await browser.openedTabs[0]).toBe('blob:fake-1');
    });

    for (const [title, source] of [
      ['a link on this origin', () => `${location.origin}/files/a.pdf`],
      ['a relative link', () => '/files/a.pdf'],
      ['a descriptor with a link on this origin', () => ({ url: `${location.origin}/files/a.pdf` })],
      ['a blob: URL', () => `blob:${location.origin}/0f8e2c4a`],
      ['a data: URL', () => 'data:application/pdf;base64,JVBERi0='],
    ] as const) {
      it(`opens the loaded bytes as application/pdf, not the URL: ${title}`, async () => {
        const fetched = spyOn(window, 'fetch');
        const doc = makeFakeDoc(1);
        doc.getData = async () => new Uint8Array([1, 2, 3]);
        await load(source(), doc);
        expect(comp.openInNewTab()).toBeTrue();
        expect(await browser.openedTabs[0]).toBe('blob:fake-1');
        expect(browser.createdBlobs[0].type).toBe('application/pdf');
        expect(new Uint8Array(await browser.createdBlobs[0].arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
        expect(comp.openInNewTab()).toBeTrue();
        expect(browser.openedTabs[1]).withContext('one object URL per document').toBe('blob:fake-1');
        expect(fetched).withContext('the viewer already has the bytes').not.toHaveBeenCalled();
      });
    }

    it('hides the action for a link on this origin when the platform cannot create object URLs', async () => {
      browser.canDownloadBlob = false;
      await load(`${location.origin}/files/a.pdf`);
      expect(comp.canOpenInNewTab()).toBeFalse();
      expect(comp.openInNewTab()).toBeFalse();
      expect(browser.openedTabs).toEqual([]);
    });

    it('opens a link on another origin as it is, even without object URLs or a loaded document', async () => {
      browser.canDownloadBlob = false;
      fixture.componentRef.setInput('source', '//cdn.example.com/a.pdf');
      await flush(fixture);
      lib.rejectNext(new Error('blocked by CORS'));
      await flush(fixture);
      expect(comp.openInNewTab()).toBeTrue();
      expect(browser.openedTabs).toEqual([`${location.protocol}//cdn.example.com/a.pdf`]);
    });

    it('refuses an unsafe URL and hides the action when the file may not be saved', async () => {
      await load('javascript:alert(1)');
      expect(comp.openInNewTab()).toBeFalse();
      fixture.componentRef.setInput('downloadable', false);
      await load('https://example.com/a.pdf');
      expect(comp.canOpenInNewTab()).toBeFalse();
      expect(comp.openInNewTab()).toBeFalse();
      expect(browser.openedTabs).toEqual([]);
    });
  });

  // ==========================================================================
  // Fullscreen
  // ==========================================================================
  describe('fullscreen', () => {
    it('delegates fullscreen toggling to the browser adapter', () => {
      comp.toggleFullscreen();
      expect(browser.fullscreenToggles).toBe(1);
    });

    it('reflects the adapter fullscreen listener', () => {
      browser.fullscreenListener?.(true);
      expect(comp.isFullscreen()).toBe(true);
      browser.fullscreenListener?.(false);
      expect(comp.isFullscreen()).toBe(false);
    });

    it('observes a rejected fullscreen request without leaking an unhandled rejection', async () => {
      browser.fullscreenFailure = new Error('fullscreen denied');
      comp.toggleFullscreen();
      await new Promise<void>(resolve => setTimeout(resolve, 0));
      expect(browser.fullscreenToggles).toBe(1);
    });
  });

  // ==========================================================================
  // requestClose
  // ==========================================================================
  describe('requestClose', () => {
    it('emits the close output', () => {
      let count = 0;
      comp.close.subscribe(() => count++);
      comp.requestClose();
      expect(count).toBe(1);
    });
  });

  // ==========================================================================
  // Public mode and print compatibility
  // ==========================================================================
  describe('public compatibility methods', () => {
    it('printFile stays inert until a document is ready', () => {
      comp.printFile();
      expect(print.jobs).toEqual([]);
    });

    it('setScrollMode("continuous") updates the public mode without warnings', () => {
      comp.setScrollMode('continuous');
      expect(comp.scrollModeCurrent()).toBe('continuous');
    });

    it('does not let the input-sync effect revert a programmatic mode change', async () => {
      fixture.detectChanges();
      await flush(fixture);
      comp.setScrollMode('continuous');
      await flush(fixture);

      expect(comp.scrollModeCurrent()).toBe('continuous');
    });
  });

  describe('browser capabilities', () => {
    it('publishes honest capability signals and hides unsupported actions', async () => {
      browser.canDownloadUrl = false;
      browser.canDownloadBlob = false;
      browser.canFullscreen = false;
      print.isSupported = false;
      fixture.componentRef.setInput('autoId', 'capabilities');
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(1));
      await flush(fixture);

      expect(comp.canDownload()).toBeFalse();
      expect(comp.canFullscreen()).toBeFalse();
      expect(comp.canPrint()).toBeFalse();
      expect(fixture.nativeElement.querySelector(`[data-autoId="${comp.autoIdDownload()}"]`)).toBeNull();
      expect(fixture.nativeElement.querySelector(`[data-autoId="${comp.autoIdFullscreen()}"]`)).toBeNull();
      expect(fixture.nativeElement.querySelector(`[data-autoId="${comp.autoIdPrint()}"]`)).toBeNull();

      comp.downloadFile();
      comp.toggleFullscreen();
      comp.printFile();
      await Promise.resolve();
      expect(browser.downloads).toEqual([]);
      expect(browser.fullscreenToggles).toBe(0);
      expect(print.jobs).toEqual([]);
    });

    it('distinguishes public URL downloads from sources that require Blob/object-URL support', async () => {
      browser.canDownloadUrl = true;
      browser.canDownloadBlob = false;
      fixture.componentRef.setInput('source', 'https://example.com/public.pdf');
      await flush(fixture);
      expect(comp.canDownload()).toBeTrue();

      fixture.componentRef.setInput('source', { data: new Uint8Array([1, 2, 3]) });
      await flush(fixture);
      expect(comp.canDownload()).toBeFalse();
      expect(await comp.downloadFileAsync()).toBeFalse();
    });

    it('hides authenticated error-state download when bytes and Blob support are unavailable', async () => {
      browser.canDownloadUrl = true;
      browser.canDownloadBlob = false;
      fixture.componentRef.setInput('source', {
        url: 'https://example.com/private.pdf',
        httpHeaders: { Authorization: 'Bearer secret' },
      });
      await flush(fixture);
      lib.rejectNext(new Error('network failed'));
      await flush(fixture);

      expect(comp.stage()).toBe('error');
      expect(comp.canDownload()).toBeFalse();
      expect(fixture.nativeElement.querySelector('.sd-preview-pdf-status__actions .sd-preview-pdf-btn-secondary')).toBeNull();
    });

    it('leaves native Ctrl/Cmd+P untouched when the ready viewer cannot print', async () => {
      print.isSupported = false;
      fixture.componentRef.setInput('source', 'https://example.com/no-print.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(1));
      await flush(fixture);

      const event = new KeyboardEvent('keydown', { key: 'p', ctrlKey: true, cancelable: true });
      comp.onKeyDown(event);

      expect(event.defaultPrevented).toBeFalse();
      expect(print.jobs).toEqual([]);
    });
  });

  describe('search accessibility', () => {
    it('names the search input and exposes pressed state on search option toggles', async () => {
      fixture.componentRef.setInput('autoId', 'search-a11y');
      fixture.componentRef.setInput('source', 'https://example.com/search-a11y.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(1));
      await flush(fixture);
      comp.openSearch();
      await flush(fixture);

      const input = fixture.nativeElement.querySelector('.sd-preview-pdf-searchbar__input') as HTMLInputElement;
      const caseToggle = fixture.nativeElement.querySelector(`[data-autoId="${comp.autoIdSearchCase()}"]`) as HTMLButtonElement;
      const wholeToggle = fixture.nativeElement.querySelector(`[data-autoId="${comp.autoIdSearchWhole()}"]`) as HTMLButtonElement;
      expect(input.getAttribute('aria-label')).toBeTruthy();
      expect([caseToggle.getAttribute('aria-pressed'), wholeToggle.getAttribute('aria-pressed')]).toEqual(['false', 'false']);

      caseToggle.click();
      wholeToggle.click();
      await flush(fixture);
      expect([caseToggle.getAttribute('aria-pressed'), wholeToggle.getAttribute('aria-pressed')]).toEqual(['true', 'true']);
    });
  });

  // ==========================================================================
  // Header (no close button)
  // ==========================================================================
  describe('header (no close button)', () => {
    beforeEach(async () => {
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(2));
      await flush(fixture);
    });

    it('header does NOT contain a close button anymore', () => {
      const closeBtn = fixture.nativeElement.querySelector('.sd-preview-pdf-iconbtn--close');
      expect(closeBtn).toBeNull();
    });

    it('requestClose() still emits the close output (programmatic dismiss)', () => {
      let count = 0;
      comp.close.subscribe(() => count++);
      comp.requestClose();
      expect(count).toBe(1);
    });
  });

  // ==========================================================================
  // Search feature
  // ==========================================================================
  describe('search', () => {
    let searchEvents: { term: string; total: number; current: number }[];

    beforeEach(async () => {
      searchEvents = [];
      comp.searchChange.subscribe(e => searchEvents.push(e));
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      lib.resolveNext(
        makeFakeDoc(3, {
          pageTexts: {
            1: 'The quick brown Foo jumps over the lazy foo dog',
            2: 'A cat sat on the category mat with a dog',
            3: 'Hợp đồng thanh toán đặt cọc bằng đồng việt nam của chủ đầu tư',
          },
        })
      );
      await flush(fixture);
      searchEvents.length = 0;
    });

    async function openSearchInput(): Promise<HTMLInputElement> {
      comp.openSearch();
      await flush(fixture);
      return fixture.nativeElement.querySelector('.sd-preview-pdf-searchbar__input');
    }

    function typeValue(input: HTMLInputElement, value: string, isComposing = false): void {
      input.value = value;
      input.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing }));
      fixture.detectChanges();
    }

    it('keeps the word boundary when a Vietnamese keyboard replaces d with đ', async () => {
      const input = await openSearchInput();
      typeValue(input, 'chủ d');
      // A keyboard can delete the previous letter before inserting its replacement.
      typeValue(input, 'chủ ');
      expect(input.value).toBe('chủ ');
      expect(input.selectionStart).toBe(4);
      typeValue(input, input.value + 'đ');
      expect(input.value).toBe('chủ đ');
      typeValue(input, input.value + 'ầu tư');
      await flush(fixture);
      expect(input.value).toBe('chủ đầu tư');
      expect(comp.searchTerm()).toBe('chủ đầu tư');
      expect(comp.searchTotal()).toBe(1);
      expect(comp.searchResults()[0]?.page).toBe(3);
    });

    it('leaves the composing text and confirmation keys to the input method', async () => {
      const input = await openSearchInput();
      typeValue(input, 'chủ ');
      await flush(fixture);
      searchEvents.length = 0;
      input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
      typeValue(input, 'chủ d', true);
      await flush(fixture);
      expect(input.value).toBe('chủ d');
      expect(searchEvents).toEqual([]);
      for (const key of ['Enter', 'Escape']) {
        const event = new KeyboardEvent('keydown', { key, isComposing: true, bubbles: true, cancelable: true });
        input.dispatchEvent(event);
        expect(event.defaultPrevented).toBeFalse();
      }
      input.value = 'chủ đầu tư';
      input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: 'đầu tư' }));
      await flush(fixture);
      expect(input.isConnected).toBeTrue();
      expect(comp.searchTerm()).toBe('chủ đầu tư');
      expect(searchEvents.length).toBe(1);
      // Some browsers also deliver the same committed value as a final input event.
      typeValue(input, 'chủ đầu tư');
      await flush(fixture);
      expect(searchEvents.length).toBe(1);
      expect(comp.searchTotal()).toBe(1);
    });

    it('preserves typed spaces and combining marks while matching a normalized query', async () => {
      const input = await openSearchInput();
      const typed = '  chủ đầu tư  '.normalize('NFD');
      typeValue(input, typed);
      await flush(fixture);
      expect(input.value).toBe(typed);
      expect(comp.searchTerm()).toBe('chủ đầu tư');
      expect(comp.searchTotal()).toBe(1);
      expect(searchEvents[searchEvents.length - 1].term).toBe('chủ đầu tư');
      comp.toggleSearchWholeWord();
      comp.toggleSearchCaseSensitive();
      await flush(fixture);
      expect(input.value).toBe(typed);
      expect(comp.searchTotal()).toBe(1);
      typeValue(input, '   ');
      await flush(fixture);
      expect(input.value).toBe('   ');
      expect(comp.searchTerm()).toBe('');
      expect(comp.searchTotal()).toBe(0);
      comp.clearSearch();
      fixture.detectChanges();
      expect(input.value).toBe('');
      await comp.search('Foo');
      fixture.detectChanges();
      expect(input.value).toBe('Foo');
    });

    it('search("foo") finds 2 matches across pages and emits searchChange', async () => {
      const n = await comp.search('foo');
      expect(n).toBe(2);
      expect(comp.searchTotal()).toBe(2);
      expect(searchEvents.length).toBeGreaterThan(0);
      const last = searchEvents[searchEvents.length - 1];
      expect(last.term).toBe('foo');
      expect(last.total).toBe(2);
    });

    it('search("") clears results and emits total=0', async () => {
      await comp.search('foo');
      searchEvents.length = 0;
      await comp.search('');
      expect(comp.searchTotal()).toBe(0);
      expect(searchEvents[searchEvents.length - 1].total).toBe(0);
    });

    it('case-sensitive: search("Foo", { caseSensitive: true }) finds only the capitalized one', async () => {
      const n = await comp.search('Foo', { caseSensitive: true });
      expect(n).toBe(1);
    });

    it('whole-word: search("cat", { wholeWord: true }) does NOT match "category"', async () => {
      const n = await comp.search('cat', { wholeWord: true });
      expect(n).toBe(1);
    });

    it('normalizes the query to NFC and applies Unicode whole-word boundaries', async () => {
      fixture.componentRef.setInput('source', 'https://example.com/unicode.pdf');
      await flush(fixture);
      lib.resolveNext(
        makeFakeDoc(1, {
          pageTexts: { 1: '\u0111\u1eb7t \u0111\u1eb7t_c\u1ecdc kh\u00f4ng\u0111\u1eb7t' },
        })
      );
      await flush(fixture);

      const nfdQuery = '\u0111a\u0323\u0306t';
      expect(await comp.search(nfdQuery, { wholeWord: true })).toBe(1);
      expect(comp.searchResults()[0].term).toBe('\u0111\u1eb7t');
    });

    it('caps pathological result sets and exposes truncation honestly', async () => {
      fixture.componentRef.setInput('source', 'https://example.com/many-hits.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(1, { pageTexts: { 1: Array.from({ length: 1500 }, () => 'hit').join(' ') } }));
      await flush(fixture);

      expect(await comp.search('hit')).toBe(SdPreviewPdf.MAX_SEARCH_RESULTS);
      expect(comp.searchTotal()).toBe(SdPreviewPdf.MAX_SEARCH_RESULTS);
      expect(comp.searchTruncated()).toBeTrue();
      expect(comp.searchState().truncated).toBeTrue();
    });

    it('searchNext() advances activeIndex and wraps at end', async () => {
      await comp.search('foo');
      expect(comp.searchActiveIndex()).toBe(0);
      comp.searchNext();
      expect(comp.searchActiveIndex()).toBe(1);
      comp.searchNext();
      // wraps to 0
      expect(comp.searchActiveIndex()).toBe(0);
    });

    it('activates a clicked sidebar result, updates its style/counter, navigates, and emits', async () => {
      await comp.search('foo');
      comp.setSidebarMode('search');
      await flush(fixture);
      searchEvents.length = 0;

      const buttons = fixture.nativeElement.querySelectorAll('.sd-preview-pdf-search-result') as NodeListOf<HTMLButtonElement>;
      buttons[1].click();
      await flush(fixture);

      expect(comp.searchActiveIndex()).toBe(1);
      expect(comp.searchCurrent()).toBe(2);
      expect(buttons[1].classList.contains('sd-preview-pdf-search-result--active')).toBeTrue();
      expect(comp.activePage()).toBe(comp.searchResults()[1].page);
      expect(searchEvents[searchEvents.length - 1].current).toBe(2);
    });

    it('bounds the page-text LRU after a no-hit whole-document search', async () => {
      fixture.componentRef.setInput('source', 'https://example.com/search-cache.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(300));
      await flush(fixture);

      expect(await comp.search('definitely-not-present')).toBe(0);
      const cacheSize = (comp as unknown as { pageTextCacheSize(): number }).pageTextCacheSize();
      expect(cacheSize).toBeLessThanOrEqual(128);
    });

    it('does not cascade-evict the 128-page LRU during a repeated 129-page sequential scan', async () => {
      const doc = makeFakeDoc(129);
      fixture.componentRef.setInput('source', 'https://example.com/search-cache-boundary.pdf');
      await flush(fixture);
      lib.resolveNext(doc);
      await flush(fixture);
      const getPage = spyOn(doc, 'getPage').and.callThrough();

      expect(await comp.search('not-present')).toBe(0);
      expect(getPage.calls.count()).toBe(129);
      expect(comp.pageTextCacheSize()).toBe(SdPreviewPdf.MAX_PAGE_TEXT_CACHE_PAGES);

      expect(await comp.search('still-not-present')).toBe(0);
      expect(getPage.calls.count()).toBe(130);
      expect(comp.pageTextCacheSize()).toBe(SdPreviewPdf.MAX_PAGE_TEXT_CACHE_PAGES);
    });

    it('reuses recently cached page text on an immediate repeated search', async () => {
      const doc = makeFakeDoc(1, { pageTexts: { 1: 'reusable text' } });
      fixture.componentRef.setInput('source', 'https://example.com/search-cache-reuse.pdf');
      await flush(fixture);
      lib.resolveNext(doc);
      await flush(fixture);
      const getPage = spyOn(doc, 'getPage').and.callThrough();

      await comp.search('reusable');
      const callsAfterFirstSearch = getPage.calls.count();
      await comp.search('text');

      expect(getPage.calls.count()).toBe(callsAfterFirstSearch);
    });

    it('coalesces superseded searches while page-text extraction is pending', async () => {
      const doc = makeFakeDoc(1);
      fixture.componentRef.setInput('source', 'https://example.com/search-coalescing.pdf');
      await flush(fixture);
      lib.resolveNext(doc);
      await flush(fixture);

      const extractions: Deferred<{ items: { str: string }[] }>[] = [];
      doc.getPage = () => {
        const page = makeFakePage().page;
        const extraction = deferred<{ items: { str: string }[] }>();
        extractions.push(extraction);
        page.getTextContent = () => extraction.promise;
        return Promise.resolve(page);
      };

      const first = comp.search('first');
      const superseded = comp.search('superseded');
      const latest = comp.search('latest');
      for (let microtask = 0; microtask < 12; microtask++) await Promise.resolve();

      expect(extractions.length).toBe(1);
      extractions[0].resolve({ items: [{ str: 'latest' }] });
      for (let microtask = 0; microtask < 12; microtask++) await Promise.resolve();
      expect(extractions.length).toBe(2);

      for (const extraction of extractions.slice(1)) extraction.resolve({ items: [{ str: 'latest' }] });
      expect(await first).toBe(0);
      expect(await superseded).toBe(0);
      expect(await latest).toBe(1);
      expect(comp.searchTerm()).toBe('latest');
      expect(comp.searchTotal()).toBe(1);
    });

    it('searchPrev() retreats and wraps at start', async () => {
      await comp.search('foo');
      // active is 0 — prev wraps to last (idx 1)
      comp.searchPrev();
      expect(comp.searchActiveIndex()).toBe(1);
      comp.searchPrev();
      expect(comp.searchActiveIndex()).toBe(0);
    });

    it('Ctrl+F opens the search bar', () => {
      expect(comp.searchBarOpen()).toBe(false);
      const ev = new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true });
      comp.onKeyDown(ev);
      expect(comp.searchBarOpen()).toBe(true);
    });

    it('Esc when search is open closes search and does NOT emit close output', async () => {
      comp.openSearch();
      await comp.search('foo');
      let closes = 0;
      comp.close.subscribe(() => closes++);
      const ev = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
      comp.onKeyDown(ev);
      expect(comp.searchBarOpen()).toBe(false);
      expect(closes).toBe(0);
      expect(comp.searchTotal()).toBe(0);
    });

    it('Vietnamese diacritic match: search("đặt") finds "đặt cọc"', async () => {
      const n = await comp.search('đặt');
      expect(n).toBe(1);
      expect(comp.searchResults()[0].page).toBe(3);
    });

    it('clearSearch() resets state and emits searchChange with total=0', async () => {
      await comp.search('foo');
      searchEvents.length = 0;
      comp.clearSearch();
      expect(comp.searchTotal()).toBe(0);
      expect(comp.searchActiveIndex()).toBe(-1);
      expect(comp.searchTerm()).toBe('');
      expect(searchEvents[searchEvents.length - 1].total).toBe(0);
    });
  });

  // ==========================================================================
  // Thumbnails
  // ==========================================================================
  describe('thumbnails', () => {
    beforeEach(async () => {
      fixture.componentRef.setInput('source', 'https://example.com/a.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(4));
      await flush(fixture);
    });

    it('pageNumbers() returns [1..numPages] after load', () => {
      expect(comp.pageNumbers()).toEqual([1, 2, 3, 4]);
    });

    it('clicking a thumbnail calls goToPage', async () => {
      // sidebar is open + thumbnails tab by default → buttons are present.
      const buttons = fixture.nativeElement.querySelectorAll('.sd-preview-pdf-thumb') as NodeListOf<HTMLButtonElement>;
      expect(buttons.length).toBe(4);
      buttons[2].click();
      expect(comp.activePage()).toBe(3);
    });

    it('exposes one canvas per page in the sidebar', async () => {
      const canvases = fixture.nativeElement.querySelectorAll('canvas.sd-preview-pdf-thumb__canvas');
      expect(canvases.length).toBe(4);
    });

    it('renderThumbnailForPage(n) invokes the page render with the right page', async () => {
      const doc = makeFakeDoc(2);
      // Replace the internal doc state by re-loading.
      fixture.componentRef.setInput('source', 'https://example.com/b.pdf');
      await flush(fixture);
      lib.resolveNext(doc);
      await flush(fixture);

      const spy = spyOn(doc, 'getPage').and.callThrough();
      await comp.renderThumbnailForPage(2);
      expect(spy).toHaveBeenCalledWith(2);
    });

    it('keeps the thumbnail DOM bounded for a 10k-page document and virtualizes on scroll', async () => {
      fixture.componentRef.setInput('source', 'https://example.com/huge.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(10_000));
      await flush(fixture);

      expect(comp.pageNumbers().length).toBeLessThanOrEqual(SdPreviewPdf.THUMBNAIL_WINDOW_SIZE);
      expect(fixture.nativeElement.querySelectorAll('.sd-preview-pdf-thumb').length).toBeLessThanOrEqual(
        SdPreviewPdf.THUMBNAIL_WINDOW_SIZE
      );

      const content = fixture.nativeElement.querySelector('.sd-preview-pdf-sidebar__content') as HTMLElement;
      Object.defineProperty(content, 'clientHeight', { configurable: true, value: 500 });
      Object.defineProperty(content, 'scrollTop', {
        configurable: true,
        writable: true,
        value: SdPreviewPdf.THUMBNAIL_ITEM_HEIGHT * 5000,
      });
      content.dispatchEvent(new Event('scroll', { bubbles: true }));
      await flush(fixture);
      expect(comp.pageNumbers()[0]).toBeGreaterThan(4900);
    });

    it('bounds the PNG cache with LRU eviction and re-renders an evicted thumbnail on revisit', async () => {
      fixture.componentRef.setInput('source', 'https://example.com/thumbnail-cache.pdf');
      await flush(fixture);
      const doc = makeFakeDoc(10_000);
      lib.resolveNext(doc);
      await flush(fixture);
      const getPage = spyOn(doc, 'getPage').and.callThrough();
      const content = fixture.nativeElement.querySelector('.sd-preview-pdf-sidebar__content') as HTMLElement;
      Object.defineProperty(content, 'scrollTop', { configurable: true, writable: true, value: 0 });

      const renderWindow = async (firstVisiblePage: number): Promise<void> => {
        content.scrollTop = (firstVisiblePage - 1) * SdPreviewPdf.THUMBNAIL_ITEM_HEIGHT;
        content.dispatchEvent(new Event('scroll', { bubbles: true }));
        await flush(fixture);
        const canvases = Array.from(
          fixture.nativeElement.querySelectorAll('canvas.sd-preview-pdf-thumb__canvas') as NodeListOf<HTMLCanvasElement>
        );
        browser.intersectionListener?.(canvases.map(target => ({ target, isIntersecting: true })));
        await flush(fixture);
      };

      await renderWindow(1);
      await renderWindow(200);
      await renderWindow(400);
      expect(Object.keys(comp.thumbCache()).length).toBeLessThanOrEqual(96);

      await renderWindow(1);
      expect(getPage.calls.allArgs().filter(([page]) => page === 1).length).toBe(2);
    });

    it('keeps unresolved thumbnail page acquisition bounded during rapid traversal', async () => {
      const requests: {
        readonly pageNumber: number;
        readonly pageDone: Deferred<ReturnType<typeof makeFakePage>['page']>;
        readonly pageState: ReturnType<typeof makeFakePage>;
      }[] = [];
      // Count only thumbnail acquisitions. Continuous reading also requests adjacent document pages.
      fixture.componentRef.setInput('scrollMode', 'page');
      const doc = makeFakeDoc(10_000);
      let servedMainPage = false;
      doc.getPage = (pageNumber: number) => {
        if (!servedMainPage) {
          servedMainPage = true;
          return Promise.resolve(makeFakePage().page);
        }
        const pageDone = deferred<ReturnType<typeof makeFakePage>['page']>();
        const pageState = makeFakePage();
        requests.push({ pageNumber, pageDone, pageState });
        return pageDone.promise;
      };

      fixture.componentRef.setInput('source', 'https://example.com/thumbnail-work.pdf');
      await flush(fixture);
      lib.resolveNext(doc);
      await flush(fixture);
      const content = fixture.nativeElement.querySelector('.sd-preview-pdf-sidebar__content') as HTMLElement;
      Object.defineProperty(content, 'scrollTop', { configurable: true, writable: true, value: 0 });

      for (let windowIndex = 0; windowIndex < 10; windowIndex++) {
        content.scrollTop = windowIndex * 90 * SdPreviewPdf.THUMBNAIL_ITEM_HEIGHT;
        content.dispatchEvent(new Event('scroll', { bubbles: true }));
        fixture.detectChanges();
        for (let microtask = 0; microtask < 4; microtask++) await Promise.resolve();
        const canvases = Array.from(
          fixture.nativeElement.querySelectorAll('canvas.sd-preview-pdf-thumb__canvas') as NodeListOf<HTMLCanvasElement>
        );
        browser.intersectionListener?.(canvases.map(target => ({ target, isIntersecting: true })));
        for (let microtask = 0; microtask < 4; microtask++) await Promise.resolve();
      }

      expect(requests.length).toBeLessThanOrEqual(4);
      const workCount = (comp as unknown as { thumbnailWorkCount(): number }).thumbnailWorkCount();
      expect(workCount).toBeLessThanOrEqual(SdPreviewPdf.THUMBNAIL_WINDOW_SIZE);

      fixture.destroy();
      for (const request of requests) request.pageDone.resolve(request.pageState.page);
      for (let microtask = 0; microtask < 12; microtask++) await Promise.resolve();
      expect(requests.every(request => request.pageState.records.cleaned === 1)).toBeTrue();
    });

    it('cancels and cleans a deferred thumbnail render when its source is destroyed', async () => {
      const renderDone = deferred<void>();
      const records: FakePageRecord = { rendered: 0, cleaned: 0, cancelled: 0 };
      const deferredPage = makeFakePage(records).page;
      deferredPage.render = () => {
        records.rendered++;
        return {
          promise: renderDone.promise,
          cancel: () => {
            records.cancelled++;
          },
        };
      };
      const doc = makeFakeDoc(1);
      let servedMainPage = false;
      doc.getPage = () => {
        if (!servedMainPage) {
          servedMainPage = true;
          return Promise.resolve(makeFakePage().page);
        }
        return Promise.resolve(deferredPage);
      };
      fixture.componentRef.setInput('source', 'https://example.com/thumbnail-destroy.pdf');
      await flush(fixture);
      lib.resolveNext(doc);
      await flush(fixture);

      const rendering = comp.renderThumbnailForPage(1);
      for (let microtask = 0; microtask < 4; microtask++) await Promise.resolve();
      fixture.componentRef.setInput('source', 'https://example.com/replacement.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(1));
      await flush(fixture);
      renderDone.resolve();
      await rendering;

      expect(records.cancelled).toBe(1);
      expect(records.cleaned).toBe(1);
      expect(comp.thumbCache()[1]).toBeUndefined();
    });
  });

  describe('continuous rendering', () => {
    async function loadContinuous(pageCount: number, startPage = 1): Promise<ReturnType<typeof makeFakeDoc>> {
      fixture.componentRef.setInput('scrollMode', 'continuous');
      fixture.componentRef.setInput('initialZoom', 1);
      fixture.componentRef.setInput('startPage', startPage);
      fixture.componentRef.setInput('source', 'https://example.com/large.pdf');
      await flush(fixture);
      const stage = fixture.nativeElement.querySelector('.sd-preview-pdf-stage') as HTMLElement;
      Object.defineProperty(stage, 'clientHeight', { configurable: true, value: 600 });
      Object.defineProperty(stage, 'scrollTop', { configurable: true, writable: true, value: 0 });
      spyOn(stage, 'getBoundingClientRect').and.returnValue({
        width: 900,
        height: 600,
        top: 0,
        right: 900,
        bottom: 600,
        left: 0,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });
      const doc = makeFakeDoc(pageCount);
      lib.resolveNext(doc);
      await flush(fixture);
      return doc;
    }

    it('renders only the initial viewport window and one-page buffer', async () => {
      const doc = await loadContinuous(100);
      const pageSpy = spyOn(doc, 'getPage').and.callThrough();
      browser.resizeListener?.();
      await flush(fixture);

      expect(comp.continuousPages()).toEqual([1, 2]);
      expect(comp.continuousTopSpacer()).toBe(0);
      expect(comp.continuousBottomSpacer()).toBeGreaterThan(0);
      expect(fixture.nativeElement.querySelector('canvas.sd-preview-pdf-page')).toBeNull();
      expect(fixture.nativeElement.querySelectorAll('canvas.sd-preview-pdf-continuous-page').length).toBe(2);
      expect(pageSpy.calls.count()).toBeLessThan(10);
    });

    it('includes every visible page plus a one-page buffer at middle and end boundaries', async () => {
      await loadContinuous(100);
      const stage = fixture.nativeElement.querySelector('.sd-preview-pdf-stage') as HTMLElement;

      stage.scrollTop = 49 * 816;
      comp.onStageScroll();
      await flush(fixture);
      expect(comp.continuousPages()[0]).toBeLessThanOrEqual(50);
      expect(comp.continuousPages()).toContain(50);
      expect(comp.continuousTopSpacer()).toBeGreaterThan(0);
      expect(comp.continuousBottomSpacer()).toBeGreaterThan(0);

      stage.scrollTop = 100 * 816;
      comp.onStageScroll();
      await flush(fixture);
      expect(comp.continuousPages()).toContain(100);
      expect(comp.continuousPages()[0]).toBeGreaterThanOrEqual(98);
      expect(comp.continuousBottomSpacer()).toBe(0);
    });

    it('derives the active page from the viewport midpoint and avoids duplicate emissions', async () => {
      await loadContinuous(100);
      const stage = fixture.nativeElement.querySelector('.sd-preview-pdf-stage') as HTMLElement;
      const events: number[] = [];
      comp.pageChange.subscribe(page => events.push(page));

      stage.scrollTop = 9 * 816;
      comp.onStageScroll();
      comp.onStageScroll();
      expect(comp.activePage()).toBe(10);
      expect(events).toEqual([10]);

      comp.goToPage(50);
      expect(comp.activePage()).toBe(50);
      expect(stage.scrollTop).toBeGreaterThan(0);
      expect(events).toEqual([10, 50]);
    });

    it('anchors middle and end startPage loads to the active continuous window', async () => {
      const target = 100;
      await loadContinuous(100, target);
      const stage = fixture.nativeElement.querySelector('.sd-preview-pdf-stage') as HTMLElement;

      expect(comp.activePage()).toBe(target);
      expect(stage.scrollTop).toBeGreaterThan(0);
      expect(comp.continuousPages()).toContain(target);
      expect(comp.continuousBottomSpacer()).toBe(0);
    });

    it('anchors page-to-continuous switches and repositions on same-page navigation', async () => {
      fixture.componentRef.setInput('scrollMode', 'page');
      fixture.componentRef.setInput('initialZoom', 1);
      fixture.componentRef.setInput('startPage', 50);
      fixture.componentRef.setInput('source', 'https://example.com/switch.pdf');
      await flush(fixture);
      const stage = fixture.nativeElement.querySelector('.sd-preview-pdf-stage') as HTMLElement;
      Object.defineProperty(stage, 'clientHeight', { configurable: true, value: 600 });
      Object.defineProperty(stage, 'scrollTop', { configurable: true, writable: true, value: 0 });
      lib.resolveNext(makeFakeDoc(100));
      await flush(fixture);

      comp.setScrollMode('continuous');
      await flush(fixture);
      expect(comp.scrollModeCurrent()).toBe('continuous');
      expect(comp.continuousPages()).toContain(50);
      expect(stage.scrollTop).toBeGreaterThan(0);

      stage.scrollTop = 0;
      comp.goToPage(50);
      expect(stage.scrollTop).toBeGreaterThan(0);
      expect(comp.continuousPages()).toContain(50);
    });

    it('schedules replacement renders after invalidation without duplicating pending page work', async () => {
      const doc = await loadContinuous(20);
      const pageSpy = spyOn(doc, 'getPage').and.callThrough();

      comp.setZoom(1.25);
      await flush(fixture);

      expect(pageSpy).toHaveBeenCalled();
      const requested = pageSpy.calls.allArgs().map(([page]) => page);
      expect(new Set(requested).size).toBe(requested.length);
    });

    it('cleans a page that resolves after continuous cancellation and never renders it', async () => {
      fixture.componentRef.setInput('scrollMode', 'continuous');
      fixture.componentRef.setInput('initialZoom', 1);
      fixture.componentRef.setInput('source', 'https://example.com/race.pdf');
      await flush(fixture);
      const stage = fixture.nativeElement.querySelector('.sd-preview-pdf-stage') as HTMLElement;
      Object.defineProperty(stage, 'clientHeight', { configurable: true, value: 600 });
      Object.defineProperty(stage, 'scrollTop', { configurable: true, writable: true, value: 0 });
      const pendingPage = deferred<ReturnType<typeof makeFakePage>['page']>();
      const stalePage = makeFakePage();
      const doc = makeFakeDoc(2);
      doc.getPage = () => pendingPage.promise;
      lib.resolveNext(doc);
      for (let index = 0; index < 12; index++) await Promise.resolve();
      fixture.detectChanges();
      for (let index = 0; index < 12; index++) await Promise.resolve();

      fixture.destroy();
      pendingPage.resolve(stalePage.page);
      for (let index = 0; index < 20; index++) await Promise.resolve();

      expect(stalePage.records.cleaned).toBeGreaterThan(0);
      expect(stalePage.records.rendered).toBe(0);
    });
  });

  describe('managed print', () => {
    async function loadPrintableDocument(): Promise<void> {
      fixture.componentRef.setInput('autoId', 'print-test');
      fixture.componentRef.setInput('source', 'https://example.com/printable.pdf');
      await flush(fixture);
      lib.resolveNext(makeFakeDoc(2, { data: new Uint8Array([1, 2, 3, 4]) }));
      await flush(fixture);
    }

    it('shows a header print action and delegates cloned bytes to the print adapter', async () => {
      await loadPrintableDocument();
      const button = fixture.nativeElement.querySelector(`[data-autoId="${comp.autoIdPrint()}"]`) as HTMLButtonElement | null;
      expect(button).not.toBeNull();

      const pending = comp.print();
      await Promise.resolve();
      await Promise.resolve();
      expect(print.jobs.length).toBe(1);
      expect(Array.from(print.jobs[0].data)).toEqual([1, 2, 3, 4]);
      print.jobs[0].finish();
      await pending;
    });

    it('cancels the previous job before repeated print and on source replacement', async () => {
      await loadPrintableDocument();
      void comp.print();
      await Promise.resolve();
      await Promise.resolve();
      void comp.print();
      await Promise.resolve();
      await Promise.resolve();
      expect(print.jobs.length).toBe(2);
      expect(print.jobs[0].cancelCounter.calls).toBe(1);

      fixture.componentRef.setInput('source', 'https://example.com/replacement.pdf');
      await flush(fixture);
      expect(print.jobs[1].cancelCounter.calls).toBe(1);
    });

    it('assigns print request generation before getData so a late older request cannot start', async () => {
      fixture.componentRef.setInput('source', 'https://example.com/print-race.pdf');
      await flush(fixture);
      const first = deferred<FakePdfData>();
      const second = deferred<FakePdfData>();
      let calls = 0;
      const doc = makeFakeDoc(1);
      doc.getData = () => (calls++ === 0 ? first.promise : second.promise);
      lib.resolveNext(doc);
      await flush(fixture);

      const older = comp.print();
      const latest = comp.print();
      second.resolve(new Uint8Array([2]));
      for (let index = 0; index < 8; index++) await Promise.resolve();
      expect(print.jobs.length).toBe(1);
      expect(Array.from(print.jobs[0].data)).toEqual([2]);
      first.resolve(new Uint8Array([1]));
      await older;
      expect(print.jobs.length).toBe(1);
      print.jobs[0].finish();
      await latest;
    });

    it('invalidates a print request waiting on bytes when the source changes', async () => {
      fixture.componentRef.setInput('source', 'https://example.com/print-stale.pdf');
      await flush(fixture);
      const data = deferred<FakePdfData>();
      const doc = makeFakeDoc(1);
      doc.getData = () => data.promise;
      lib.resolveNext(doc);
      await flush(fixture);

      const pending = comp.print();
      fixture.componentRef.setInput('source', null);
      await flush(fixture);
      data.resolve(new Uint8Array([1]));
      await pending;

      expect(print.jobs).toEqual([]);
    });

    it('cancels an active job when the component is destroyed', async () => {
      await loadPrintableDocument();
      void comp.print();
      await Promise.resolve();
      await Promise.resolve();
      fixture.destroy();
      expect(print.jobs[0].cancelCounter.calls).toBe(1);
    });

    it('hands the open document to the adapter, so a password is not asked again', async () => {
      fixture.componentRef.setInput('source', 'https://example.com/locked.pdf');
      await flush(fixture);
      const doc = makeFakeDoc(2);
      lib.resolveNext(doc);
      await flush(fixture);
      void comp.print();
      await flush(fixture);
      expect(print.jobs[0].options?.document).toBe(doc as unknown as SdPdfPrintOptions['document']);
      print.jobs[0].finish();
    });

    it('shows which page is being prepared until the last one is ready', async () => {
      const progress = () => fixture.nativeElement.querySelector('.sd-preview-pdf-print-progress') as HTMLElement | null;
      await loadPrintableDocument();
      void comp.print();
      await flush(fixture);
      expect(progress()).withContext('an adapter without progress').toBeNull();

      print.jobs[0].options!.onProgress!(0, 2);
      fixture.detectChanges();
      expect(progress()!.getAttribute('role')).toBe('progressbar');
      expect(progress()!.getAttribute('aria-valuenow')).toBe('1');
      expect(progress()!.getAttribute('aria-valuemax')).toBe('2');
      expect(progress()!.textContent).toContain('1 / 2');
      print.jobs[0].options!.onProgress!(1, 2);
      fixture.detectChanges();
      expect(progress()!.textContent).toContain('2 / 2');
      print.jobs[0].options!.onProgress!(2, 2);
      fixture.detectChanges();
      expect(progress()).withContext('the dialog is opening').toBeNull();
      print.jobs[0].finish();
    });

    it('hides the progress of a job that stopped and ignores its late reports', async () => {
      const progress = () => fixture.nativeElement.querySelector('.sd-preview-pdf-print-progress') as HTMLElement | null;
      await loadPrintableDocument();
      void comp.print();
      await flush(fixture);
      print.jobs[0].options!.onProgress!(0, 2);
      print.jobs[0].finish();
      await flush(fixture);
      expect(print.jobs[0].cancelCounter.calls).withContext('a finished job is not cancelled').toBe(0);
      print.jobs[0].options!.onProgress!(1, 2);
      fixture.detectChanges();
      expect(progress()).withContext('finished').toBeNull();

      void comp.print();
      await flush(fixture);
      print.jobs[1].options!.onProgress!(0, 2);
      fixture.detectChanges();
      expect(progress()).not.toBeNull();
      fixture.componentRef.setInput('source', 'https://example.com/next.pdf');
      await flush(fixture);
      print.jobs[1].options!.onProgress!(1, 2);
      lib.resolveNext(makeFakeDoc(1));
      await flush(fixture);
      expect(comp.stage()).toBe('ready');
      expect(progress()).withContext('replaced source').toBeNull();
    });

    it('does not start again from the button or Ctrl+P while pages are being prepared', async () => {
      await loadPrintableDocument();
      const button = fixture.nativeElement.querySelector(`[data-autoId="${comp.autoIdPrint()}"]`) as HTMLButtonElement;
      const press = () => {
        const event = new KeyboardEvent('keydown', { key: 'p', ctrlKey: true, cancelable: true });
        comp.onKeyDown(event);
        return event.defaultPrevented;
      };
      button.click();
      await flush(fixture);
      print.jobs[0].options!.onProgress!(0, 2);
      fixture.detectChanges();
      button.click();
      expect(press()).withContext('the browser must not print the application instead').toBeTrue();
      await flush(fixture);
      expect(print.jobs.length).toBe(1);

      print.jobs[0].options!.onProgress!(2, 2);
      print.jobs[0].finish();
      await flush(fixture);
      button.click();
      await flush(fixture);
      expect(print.jobs.length).toBe(2);
      print.jobs[1].finish();
    });

    it('handles Ctrl/Cmd+P only while a document is ready', async () => {
      const beforeReady = new KeyboardEvent('keydown', { key: 'p', ctrlKey: true, cancelable: true });
      comp.onKeyDown(beforeReady);
      expect(beforeReady.defaultPrevented).toBeFalse();
      expect(print.jobs.length).toBe(0);

      await loadPrintableDocument();
      const ready = new KeyboardEvent('keydown', { key: 'p', metaKey: true, cancelable: true });
      comp.onKeyDown(ready);
      await Promise.resolve();
      await Promise.resolve();
      expect(ready.defaultPrevented).toBeTrue();
      expect(print.jobs.length).toBe(1);
      print.jobs[0].finish();
    });
  });

  // ==========================================================================
  // Theme — [data-theme] host attribute (drives SCSS token swap)
  // ==========================================================================
  describe('theme input', () => {
    it('defaults to dark', () => {
      fixture.detectChanges();
      expect(comp.theme()).toBe('dark');
      const host = fixture.nativeElement as HTMLElement;
      expect(host.getAttribute('data-theme')).toBe('dark');
    });

    it('flips data-theme attribute to light when set to "light"', () => {
      fixture.detectChanges();
      fixture.componentRef.setInput('theme', 'light');
      fixture.detectChanges();
      const host = fixture.nativeElement as HTMLElement;
      expect(host.getAttribute('data-theme')).toBe('light');
    });

    it('restores data-theme="dark" when reverted', () => {
      fixture.detectChanges();
      fixture.componentRef.setInput('theme', 'light');
      fixture.detectChanges();
      fixture.componentRef.setInput('theme', 'dark');
      fixture.detectChanges();
      const host = fixture.nativeElement as HTMLElement;
      expect(host.getAttribute('data-theme')).toBe('dark');
    });
  });

  // ==========================================================================
  // autoId — prefix + derived child autoIds
  // ==========================================================================
  describe('autoId', () => {
    it('returns undefined when input is not provided', () => {
      fixture.detectChanges();
      expect(comp.autoId()).toBeUndefined();
      expect(comp.autoIdNext()).toBeUndefined();
      expect(comp.autoIdThumb(0)).toBeUndefined();
    });

    it('prefixes autoId with "components-preview-pdf-"', () => {
      fixture.componentRef.setInput('autoId', 'viewer');
      fixture.detectChanges();
      expect(comp.autoId()).toBe('components-preview-pdf-viewer');
    });

    it('derives top-level button autoIds', () => {
      fixture.componentRef.setInput('autoId', 'viewer');
      fixture.detectChanges();
      expect(comp.autoIdFirst()).toBe('components-preview-pdf-viewer-first');
      expect(comp.autoIdPrev()).toBe('components-preview-pdf-viewer-prev');
      expect(comp.autoIdNext()).toBe('components-preview-pdf-viewer-next');
      expect(comp.autoIdLast()).toBe('components-preview-pdf-viewer-last');
      expect(comp.autoIdZoomIn()).toBe('components-preview-pdf-viewer-zoom-in');
      expect(comp.autoIdZoomOut()).toBe('components-preview-pdf-viewer-zoom-out');
      expect(comp.autoIdFitPage()).toBe('components-preview-pdf-viewer-fit-page');
      expect(comp.autoIdFitWidth()).toBe('components-preview-pdf-viewer-fit-width');
      expect(comp.autoIdRotate()).toBe('components-preview-pdf-viewer-rotate');
      expect(comp.autoIdDownload()).toBe('components-preview-pdf-viewer-download');
      expect(comp.autoIdFullscreen()).toBe('components-preview-pdf-viewer-fullscreen');
      expect(comp.autoIdSearchInput()).toBe('components-preview-pdf-viewer-search-input');
    });

    it('derives indexed thumb/result autoIds', () => {
      fixture.componentRef.setInput('autoId', 'viewer');
      fixture.detectChanges();
      expect(comp.autoIdThumb(0)).toBe('components-preview-pdf-viewer-thumb-0');
      expect(comp.autoIdResult(2)).toBe('components-preview-pdf-viewer-result-2');
    });
  });
});

describe('SD_PDF_BROWSER_ADAPTER download guard', () => {
  it('refuses unsafe URLs without clicking an anchor, and still downloads safe ones', () => {
    const adapter = TestBed.inject(SD_PDF_BROWSER_ADAPTER);
    const click = spyOn(HTMLAnchorElement.prototype, 'click').and.stub();

    expect(adapter.download('javascript:alert(1)', 'a.pdf')).toBeFalse();
    expect(adapter.download('vbscript:msgbox(1)', 'a.pdf')).toBeFalse();
    expect(adapter.download('data:text/html,<p>x</p>', 'a.pdf')).toBeFalse();
    expect(click).not.toHaveBeenCalled();

    expect(adapter.download('blob:https://app.example.com/0f8e2c4a', 'a.pdf')).toBeTrue();
    expect(adapter.download('/files/a.pdf', 'a.pdf')).toBeTrue();
    expect(click).toHaveBeenCalledTimes(2);
  });
});
