import { TestBed } from '@angular/core/testing';

import { SD_PDFJS_LIB, SdPdfDocumentProxy, SdPdfDocumentSpec, SdPdfJsLib, SdPdfPageProxy } from './preview-pdf.pdfjs';
import { SD_PDF_PRINT_ADAPTER, SdPdfPrintAdapter, SdPdfPrintJob } from './preview-pdf.print';

/** Bản gốc, lấy trước khi `jasmine.clock()` thay `setTimeout`. */
const later = window.setTimeout.bind(window);
const pause = (ms: number) => new Promise<void>(resolve => later(resolve, ms));
const SPEC_TIMEOUT = 20_000;

/** Nội dung chung của mọi trang: một dòng chữ đen nhỏ. */
const TEXT = 'BT /F1 9 Tf 4 30 Td (WAVE illusion 0123) Tj ET';

/** Mỗi phần tử của `boxes` là khổ một trang, tính bằng point. */
const pdf = (boxes: readonly (readonly [number, number])[]): Uint8Array => {
  const kids = boxes.map((_, index) => `${5 + index} 0 R`).join(' ');
  const bodies = [
    '<</Type/Catalog/Pages 2 0 R>>',
    `<</Type/Pages/Kids[${kids}]/Count ${boxes.length}>>`,
    '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>',
    `<</Length ${TEXT.length}>>\nstream\n${TEXT}\nendstream`,
    ...boxes.map(
      ([width, height]) => `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${width} ${height}]/Resources<</Font<</F1 3 0 R>>>>/Contents 4 0 R>>`
    ),
  ];
  let text = '%PDF-1.4\n';
  const offsets = bodies.map((body, index) => {
    const offset = text.length;
    text += `${index + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });
  const xref = text.length;
  text += `xref\n0 ${bodies.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) text += `${String(offset).padStart(10, '0')} 00000 n \n`;
  text += `trailer\n<</Size ${bodies.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(text);
};

interface PrintedPage {
  readonly window: Window;
  readonly document: Document;
  readonly frame: HTMLIFrameElement;
}

describe('SD_PDF_PRINT_ADAPTER in the browser', () => {
  let defaultTimeout: number;
  beforeAll(() => {
    defaultTimeout = jasmine.DEFAULT_TIMEOUT_INTERVAL;
    jasmine.DEFAULT_TIMEOUT_INTERVAL = SPEC_TIMEOUT;
  });
  afterAll(() => (jasmine.DEFAULT_TIMEOUT_INTERVAL = defaultTimeout));

  /** Các trang đã gọi `print()`, theo thứ tự. `onPrint` chạy ngay trong lời gọi đó. */
  let printed: PrintedPage[];
  let onPrint: () => void;
  let blobs: Map<string, Blob>;
  let revoked: string[];
  let observer: MutationObserver;
  let print: SdPdfPrintAdapter;

  const until = async (condition: () => boolean, label: string) => {
    const deadline = Date.now() + SPEC_TIMEOUT * 0.75;
    while (Date.now() < deadline) {
      if (condition()) return;
      await pause(5);
    }
    fail(`Timed out: ${label}`);
  };
  const frames = () => Array.from(document.querySelectorAll('iframe')).filter(frame => frame.title === 'report.pdf');
  const images = (page: PrintedPage) => Array.from(page.document.images);
  const css = (page: PrintedPage) =>
    Array.from(page.document.querySelectorAll('style'))
      .map(style => style.textContent)
      .join('\n');
  const closeDialog = (page: PrintedPage) => page.window.dispatchEvent(new Event('afterprint'));

  const setup = (lib?: SdPdfJsLib) => {
    TestBed.configureTestingModule({ providers: lib ? [{ provide: SD_PDFJS_LIB, useValue: lib }] : [] });
    print = TestBed.inject(SD_PDF_PRINT_ADAPTER);
  };

  beforeEach(() => {
    printed = [];
    revoked = [];
    blobs = new Map();
    onPrint = () => undefined;
    // Trình duyệt chạy test không được mở hộp thoại in: thay `print()` của mọi khung ngay khi khung vào trang.
    observer = new MutationObserver(records => {
      for (const node of records.flatMap(record => Array.from(record.addedNodes))) {
        if (!(node instanceof HTMLIFrameElement) || !node.contentWindow) continue;
        const view = node.contentWindow;
        view.print = () => {
          printed.push({ window: view, document: view.document, frame: node });
          onPrint();
        };
      }
    });
    observer.observe(document.body, { childList: true });

    const create = URL.createObjectURL.bind(URL);
    const revoke = URL.revokeObjectURL.bind(URL);
    spyOn(URL, 'createObjectURL').and.callFake(source => {
      const url = create(source);
      blobs.set(url, source as Blob);
      return url;
    });
    spyOn(URL, 'revokeObjectURL').and.callFake(url => {
      revoked.push(url);
      revoke(url);
    });
  });

  afterEach(() => {
    observer.disconnect();
    frames().forEach(frame => frame.remove());
  });

  describe('what it prints, with the real PDF.js', () => {
    beforeEach(() => setup());

    it('prints one image per page at 300 DPI, not the PDF itself', async () => {
      const job = print.start(
        pdf([
          [144, 72],
          [144, 72],
        ]),
        'report.pdf'
      )!;
      await until(() => printed.length === 1, 'print');

      const [page] = printed;
      expect(images(page).map(image => [image.naturalWidth, image.naturalHeight])).toEqual([
        [600, 300],
        [600, 300],
      ]);
      const shown = images(page).map(image => blobs.get(image.src)?.type);
      // JPEG: Chrome chép thẳng vào bản in. Với PNG nó nén lại từng trang, mất khoảng 0,6 giây mỗi trang A4.
      expect(shown).toEqual(['image/jpeg', 'image/jpeg']);
      expect(Array.from(blobs.values()).map(blob => blob.type)).not.toContain('application/pdf');
      expect(page.frame.getAttribute('src')).withContext('a page made by Core').toBeNull();
      expect(page.document.body.querySelectorAll(':not(div, img)').length).withContext('nothing but page images').toBe(0);

      closeDialog(page);
      await expectAsync(job.finished).toBeResolved();
    });

    it('gives every sheet the size of its page, with no margin', async () => {
      const job = print.start(
        pdf([
          [72, 144],
          [144, 72],
          [72, 144],
        ]),
        'report.pdf'
      )!;
      await until(() => printed.length === 1, 'print');

      const sizes = css(printed[0]).match(/@page[^}]*}/g) ?? [];
      expect(sizes.length).withContext('one rule per size').toBe(2);
      expect(sizes[0]).toContain('size: 72pt 144pt');
      expect(sizes[1]).toContain('size: 144pt 72pt');
      for (const rule of sizes) expect(rule).toContain('margin: 0');
      const names = images(printed[0]).map(image => getComputedStyle(image.parentElement!).getPropertyValue('page'));
      expect(names[0]).toBe(names[2]);
      expect(names[0]).not.toBe(names[1]);
      job.cancel();
    });

    it('lowers the density of a page too large for a canvas', async () => {
      // A0, tính bằng point.
      const job = print.start(pdf([[2384, 3370]]), 'report.pdf')!;
      await until(() => printed.length === 1, 'print');

      const [image] = images(printed[0]);
      expect(image.naturalWidth * image.naturalHeight).toBeLessThanOrEqual(16_777_216);
      expect(image.naturalWidth * image.naturalHeight).toBeGreaterThan(16_000_000);
      expect(image.naturalWidth / image.naturalHeight).toBeCloseTo(2384 / 3370, 3);
      job.cancel();
    });

    it('draws black text in greys only, without the colour fringes meant for a screen', async () => {
      const job = print.start(pdf([[100, 72]]), 'report.pdf')!;
      await until(() => printed.length === 1, 'print');
      const [image] = images(printed[0]);
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d')!;
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
      let darkest = 255;
      let colour = 0;
      for (let index = 0; index < data.length; index += 4) {
        const [red, green, blue] = [data[index], data[index + 1], data[index + 2]];
        darkest = Math.min(darkest, green);
        colour = Math.max(colour, Math.abs(red - green), Math.abs(blue - green));
      }
      expect(darkest).withContext('the text is there').toBeLessThan(40);
      expect(colour).withContext('difference between the colour channels').toBeLessThanOrEqual(4);
      job.cancel();
    });
  });

  describe('print job', () => {
    interface FakePage {
      readonly finish: () => void;
      readonly fail: (reason: Error) => void;
      readonly cancelled: () => number;
      readonly intent: () => string | undefined;
    }
    let pages: FakePage[];
    let opened: SdPdfDocumentSpec[];
    let destroyed: number;
    /** Trang vẽ xong ngay khi được gọi. */
    let instant: boolean;

    const fakeDocument = (count: number): SdPdfDocumentProxy => {
      const page = (): SdPdfPageProxy => ({
        getViewport: ({ scale }) => ({ width: 24 * scale, height: 12 * scale }),
        render: parameters => {
          let finish: () => void = () => undefined;
          let reject: (reason: Error) => void = () => undefined;
          let cancelled = 0;
          const promise = new Promise<void>((resolve, fail) => {
            finish = resolve;
            reject = fail;
          });
          pages.push({ finish, fail: reject, cancelled: () => cancelled, intent: () => parameters.intent });
          if (instant) finish();
          return {
            promise,
            cancel: () => {
              cancelled++;
              reject(new Error('cancelled'));
            },
          };
        },
        getTextContent: () => Promise.resolve({ items: [] }),
        cleanup: () => undefined,
      });
      return {
        numPages: count,
        getPage: () => Promise.resolve(page()),
        destroy: () => {
          destroyed++;
          return Promise.resolve();
        },
      } as Partial<SdPdfDocumentProxy> as SdPdfDocumentProxy;
    };
    const startJob = (count = 1): SdPdfPrintJob => print.start(new Uint8Array([1]), 'report.pdf', { document: fakeDocument(count) })!;
    const expectNothingLeft = () => {
      expect(frames()).withContext('print frames').toEqual([]);
      expect(revoked.slice().sort()).withContext('revoked URLs').toEqual(Array.from(blobs.keys()).sort());
    };

    beforeEach(() => {
      pages = [];
      opened = [];
      destroyed = 0;
      instant = true;
      setup({
        GlobalWorkerOptions: { workerSrc: '' },
        getDocument: spec => {
          opened.push(spec);
          return {
            promise: Promise.resolve(fakeDocument(1)),
            destroy: () => {
              destroyed++;
              return Promise.resolve();
            },
          };
        },
      });
      expect(print.isSupported).toBeTrue();
    });

    it('draws the document it is given, for print, and leaves it open', async () => {
      const job = startJob(2);
      await until(() => printed.length === 1, 'print');
      closeDialog(printed[0]);
      await expectAsync(job.finished).toBeResolved();

      expect(pages.map(page => page.intent())).toEqual(['print', 'print']);
      expect(opened).toEqual([]);
      expect(destroyed).toBe(0);
      expectNothingLeft();
    });

    it('opens the bytes when it is given no document, and closes what it opened', async () => {
      const data = new Uint8Array([1, 2, 3]);
      const job = print.start(data, 'report.pdf')!;
      await until(() => printed.length === 1, 'print');
      closeDialog(printed[0]);
      await expectAsync(job.finished).toBeResolved();

      expect(opened.length).toBe(1);
      expect(Array.from(opened[0].data!)).toEqual([1, 2, 3]);
      expect(opened[0].data).withContext('PDF.js takes the buffer it is given').not.toBe(data);
      expect(destroyed).toBe(1);
    });

    it('reports how many pages are ready, from none to all, before the dialog opens', async () => {
      const progress: string[] = [];
      onPrint = () => progress.push('print');
      const job = print.start(new Uint8Array([1]), 'report.pdf', {
        document: fakeDocument(3),
        onProgress: (ready, total) => progress.push(`${ready}/${total}`),
      })!;
      await until(() => printed.length === 1, 'print');
      expect(progress).toEqual(['0/3', '1/3', '2/3', '3/3', 'print']);
      job.cancel();
    });

    it('stops drawing and never opens the dialog once cancelled', async () => {
      instant = false;
      const job = startJob(3);
      await until(() => pages.length === 1, 'first page');
      pages[0].finish();
      await until(() => pages.length === 2, 'second page');
      job.cancel();
      await expectAsync(job.finished).toBeResolved();
      await pause(50);

      expect(pages.map(page => page.cancelled())).toEqual([0, 1]);
      expect(printed).toEqual([]);
      expect(blobs.size).toBe(1);
      expectNothingLeft();
    });

    it('rejects when a page cannot be drawn', async () => {
      instant = false;
      const job = startJob(2);
      const finished = expectAsync(job.finished).toBeRejectedWithError('Unable to prepare page 2 for printing.');
      await until(() => pages.length === 1, 'first page');
      pages[0].finish();
      await until(() => pages.length === 2, 'second page');
      pages[1].fail(new Error('bad page'));
      await finished;
      expect(printed).toEqual([]);
      expectNothingLeft();
    });

    it('rejects when the browser does not load the page images', async () => {
      (URL.createObjectURL as jasmine.Spy).and.returnValue('blob:missing');
      const job = startJob();
      await expectAsync(job.finished).toBeRejectedWithError('Unable to load the page images for printing.');
      expect(printed).toEqual([]);
      expect(frames()).toEqual([]);
    });

    it('rejects when the browser blocks the dialog', async () => {
      onPrint = () => {
        throw new Error('blocked');
      };
      const job = startJob();
      await expectAsync(job.finished).toBeRejectedWithError('The browser blocked the PDF print dialog.');
      expectNothingLeft();
    });

    it('cleans up 30 seconds after the dialog opened if the browser never reports its end', async () => {
      onPrint = () => undefined;
      jasmine.clock().install();
      try {
        const job = startJob();
        await until(() => printed.length === 1, 'print');
        jasmine.clock().tick(29_999);
        expect(frames().length).toBe(1);
        jasmine.clock().tick(1);
        await expectAsync(job.finished).toBeResolved();
        expectNothingLeft();
      } finally {
        jasmine.clock().uninstall();
      }
    });

    it('settles and keeps cleaning up when one cleanup step throws', async () => {
      const job = startJob();
      await until(() => printed.length === 1, 'print');
      const { frame } = printed[0];
      const remove = frame.remove.bind(frame);
      spyOn(frame, 'remove').and.callFake(() => {
        remove();
        throw new Error('frame remove failed');
      });
      (URL.revokeObjectURL as jasmine.Spy).and.throwError('URL revoke failed');

      expect(() => closeDialog(printed[0])).not.toThrow();
      await expectAsync(job.finished).toBeResolved();
      expect(frame.isConnected).toBeFalse();
      expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
    });
  });
});
