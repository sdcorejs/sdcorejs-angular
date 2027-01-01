import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { CSP_NONCE, inject, InjectionToken, Injector, PLATFORM_ID } from '@angular/core';

import { SD_PDFJS_LIB, SdPdfDocumentProxy, SdPdfRenderTask } from './preview-pdf.pdfjs';

export interface SdPdfPrintJob {
  readonly finished: Promise<void>;
  cancel(): void;
}

export interface SdPdfPrintOptions {
  /** The document the viewer has open, past its password. Draw from it instead of opening the bytes again; do not destroy it. */
  readonly document?: SdPdfDocumentProxy;
  /**
   * Reports how many pages are ready to print: first with `0`, then after each page. The viewer shows the progress until
   * `ready` reaches `total`, so an adapter that opens the dialog at once does not need to call it.
   */
  readonly onProgress?: (ready: number, total: number) => void;
}

export interface SdPdfPrintAdapter {
  readonly isSupported: boolean;
  start(data: Uint8Array, filename: string, options?: SdPdfPrintOptions): SdPdfPrintJob | null;
}

const PRINT_DPI = 300;
const POINTS_PER_INCH = 72;
// why: cùng mức trần với canvas của trình xem — quá 16,7 triệu pixel thì Safari trên iOS trả canvas trắng.
const MAX_CANVAS_DIMENSION = 8192;
const MAX_CANVAS_PIXELS = 16_777_216;
// why: Chrome chép thẳng ảnh JPEG vào bản in; ảnh PNG thì nó nén lại, mất thêm khoảng 0,6 giây cho mỗi trang A4.
const JPEG_QUALITY = 0.95;
const DIALOG_TIMEOUT = 30_000;

interface PrintPage {
  readonly url: string;
  /** Khổ trang, tính bằng point. */
  readonly width: number;
  readonly height: number;
}

/**
 * In ảnh của từng trang trong một trang do Core dựng.
 *
 * why: PDF.js vẽ cả trên màn hình lẫn khi in, nên bản in giống trình xem ở mọi trình duyệt và không phụ thuộc trình xem PDF
 * riêng của trình duyệt.
 */
class SdPdfImagePrintJob implements SdPdfPrintJob {
  readonly finished: Promise<void>;
  #resolve: () => void = () => undefined;
  #reject: (reason: Error) => void = () => undefined;
  #settled = false;
  #renderTask: SdPdfRenderTask | null = null;
  readonly #cleanups: (() => void)[] = [];

  constructor(
    private readonly document: Document,
    private readonly view: Window & typeof globalThis,
    private readonly injector: Injector
  ) {
    this.finished = new Promise<void>((resolve, reject) => {
      this.#resolve = resolve;
      this.#reject = reject;
    });
    this.#onSettle(() => this.#renderTask?.cancel());
  }

  cancel(): void {
    this.#settle();
  }

  run(data: Uint8Array, filename: string, options: SdPdfPrintOptions): void {
    this.#print(data, filename, options).catch((error: unknown) => this.#settle(error instanceof Error ? error : new Error(String(error))));
  }

  async #print(data: Uint8Array, filename: string, { document: opened, onProgress }: SdPdfPrintOptions): Promise<void> {
    const doc = opened ?? (await this.#openDocument(data));
    if (this.#settled) return;
    const total = doc.numPages;
    onProgress?.(0, total);
    const canvas = this.document.createElement('canvas');
    const pages: PrintPage[] = [];
    try {
      for (let pageNumber = 1; pageNumber <= total; pageNumber++) {
        const page = await this.#drawPage(doc, pageNumber, canvas);
        if (!page) return;
        pages.push(page);
        onProgress?.(pageNumber, total);
      }
    } finally {
      // Trả bộ nhớ của canvas ngay, không đợi hộp thoại in đóng.
      canvas.width = canvas.height = 0;
    }
    const frame = await this.#openFrame(filename);
    await this.#fillFrame(frame, pages);
    if (!this.#settled) this.#openDialog(frame);
  }

  #openDocument(data: Uint8Array): Promise<SdPdfDocumentProxy> {
    // why: PDF.js chuyển buffer sang worker, nên đưa nó một bản sao.
    const task = this.injector.get(SD_PDFJS_LIB).getDocument({ data: new Uint8Array(data) });
    this.#onSettle(() => void Promise.resolve(task.destroy?.()).catch(() => undefined));
    return task.promise;
  }

  /** `null` khi lệnh in đã dừng trong lúc vẽ. */
  async #drawPage(doc: SdPdfDocumentProxy, pageNumber: number, canvas: HTMLCanvasElement): Promise<PrintPage | null> {
    try {
      const page = await doc.getPage(pageNumber);
      if (this.#settled) return null;
      const { width, height } = page.getViewport({ scale: 1 });
      const scale = Math.min(
        PRINT_DPI / POINTS_PER_INCH,
        MAX_CANVAS_DIMENSION / width,
        MAX_CANVAS_DIMENSION / height,
        Math.sqrt(MAX_CANVAS_PIXELS / (width * height))
      );
      const viewport = page.getViewport({ scale });
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      // why: không dùng `alpha: false` — canvas đục được khử răng cưa theo điểm ảnh con của màn hình, in ra thành viền màu quanh chữ.
      const canvasContext = canvas.getContext('2d');
      if (!canvasContext) throw new Error('No 2D canvas context.');
      this.#renderTask = page.render({ canvasContext, viewport, intent: 'print' });
      await this.#renderTask.promise;
      this.#renderTask = null;
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY));
      page.cleanup();
      if (this.#settled) return null;
      if (!blob) throw new Error('The canvas gave no image.');
      const url = this.view.URL.createObjectURL(blob);
      this.#onSettle(() => this.view.URL.revokeObjectURL(url));
      return { url, width, height };
    } catch (cause) {
      if (this.#settled) return null;
      throw new Error(`Unable to prepare page ${pageNumber} for printing.`, { cause });
    }
  }

  #openFrame(filename: string): Promise<HTMLIFrameElement> {
    const frame = this.document.createElement('iframe');
    frame.title = filename;
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    // why: không dùng `hidden` — có trình duyệt không in một khung `display: none`.
    Object.assign(frame.style, { position: 'fixed', width: '0', height: '0', border: '0', visibility: 'hidden' });
    this.#onSettle(() => frame.remove());
    return new Promise(resolve => {
      // why: Firefox thay tài liệu rỗng đầu tiên của khung, nên chỉ ghi vào khung sau sự kiện `load`.
      frame.addEventListener('load', () => resolve(frame), { once: true });
      this.document.body.appendChild(frame);
    });
  }

  async #fillFrame(frame: HTMLIFrameElement, pages: readonly PrintPage[]): Promise<void> {
    const target = frame.contentDocument;
    if (this.#settled || !target) return;
    const sizes = [...new Set(pages.map(sizeOf))];
    const style = target.createElement('style');
    const nonce = this.injector.get(CSP_NONCE, null);
    if (nonce) style.setAttribute('nonce', nonce);
    style.textContent = printCss(sizes);
    target.head.appendChild(style);

    const loaded = pages.map(page => {
      const sheet = target.createElement('div');
      sheet.className = `sheet size-${sizes.indexOf(sizeOf(page))}`;
      const image = target.createElement('img');
      image.alt = '';
      const ready = new Promise<void>((resolve, reject) => {
        image.addEventListener('load', () => resolve(), { once: true });
        image.addEventListener('error', () => reject(new Error('Unable to load the page images for printing.')), { once: true });
      });
      image.src = page.url;
      sheet.appendChild(image);
      target.body.appendChild(sheet);
      return ready;
    });
    await Promise.all(loaded);
  }

  #openDialog(frame: HTMLIFrameElement): void {
    const printWindow = frame.contentWindow;
    if (typeof printWindow?.print !== 'function') throw new Error('Printing is unavailable in this browser.');
    const close = (): void => this.#settle();
    printWindow.addEventListener('afterprint', close, { once: true });
    const timeout = this.view.setTimeout(close, DIALOG_TIMEOUT);
    this.#onSettle(() => this.view.clearTimeout(timeout));
    try {
      printWindow.print();
    } catch (cause) {
      throw new Error('The browser blocked the PDF print dialog.', { cause });
    }
  }

  /** Chạy `cleanup` khi lệnh in kết thúc, hoặc ngay lập tức nếu nó đã kết thúc. */
  #onSettle(cleanup: () => void): void {
    if (this.#settled) attempt(cleanup);
    else this.#cleanups.push(cleanup);
  }

  #settle(error?: Error): void {
    if (this.#settled) return;
    this.#settled = true;
    // Ngược thứ tự tạo: gỡ khung in trước các ảnh mà nó đang hiện.
    for (const cleanup of this.#cleanups.splice(0).reverse()) attempt(cleanup);
    if (error) this.#reject(error);
    else this.#resolve();
  }
}

/** Dọn dẹp hết mức có thể: một bước lỗi không được chặn các bước còn lại và việc kết thúc lệnh in. */
function attempt(cleanup: () => void): void {
  try {
    cleanup();
  } catch {
    return;
  }
}

function sizeOf({ width, height }: PrintPage): string {
  const points = (value: number): string => `${Number(value.toFixed(2))}pt`;
  return `${points(width)} ${points(height)}`;
}

/**
 * Tờ giấy theo khổ trang đầu; khổ khác có quy tắc `@page` riêng, để tài liệu có cả trang dọc và ngang in đúng chiều.
 * Trình duyệt không hiểu `page` thì thu trang đó vào khổ đầu, không cắt nội dung.
 */
function printCss(sizes: readonly string[]): string {
  const box = (size: string): string => {
    const [width, height] = size.split(' ');
    return `width: ${width}; height: ${height};`;
  };
  const others = sizes.slice(1).map(
    (size, index) => `@page size-${index + 1} { size: ${size}; margin: 0; }
@supports (page: auto) { .size-${index + 1} { page: size-${index + 1}; ${box(size)} } }`
  );
  return `@page { size: ${sizes[0]}; margin: 0; }
html, body { margin: 0; padding: 0; }
.sheet { ${box(sizes[0])} overflow: hidden; break-inside: avoid; break-after: page; }
.sheet:last-child { break-after: auto; }
.sheet img { display: block; width: 100%; height: 100%; object-fit: contain; }
${others.join('\n')}`;
}

class SdPdfImagePrintAdapter implements SdPdfPrintAdapter {
  readonly isSupported: boolean;

  constructor(
    private readonly document: Document,
    platformId: object,
    private readonly injector: Injector
  ) {
    const view = document.defaultView;
    this.isSupported =
      isPlatformBrowser(platformId) &&
      typeof view?.Blob === 'function' &&
      typeof view.URL?.createObjectURL === 'function' &&
      typeof view.URL?.revokeObjectURL === 'function' &&
      typeof view.HTMLCanvasElement?.prototype.toBlob === 'function' &&
      !!document.body;
  }

  start(data: Uint8Array, filename: string, options: SdPdfPrintOptions = {}): SdPdfPrintJob | null {
    const view = this.document.defaultView;
    if (!this.isSupported || !view) return null;
    const job = new SdPdfImagePrintJob(this.document, view, this.injector);
    job.run(data, filename, options);
    return job;
  }
}

export const SD_PDF_PRINT_ADAPTER = new InjectionToken<SdPdfPrintAdapter>('SD_PDF_PRINT_ADAPTER', {
  providedIn: 'root',
  factory: () => new SdPdfImagePrintAdapter(inject(DOCUMENT), inject(PLATFORM_ID), inject(Injector)),
});
