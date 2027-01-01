import { DOCUMENT } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SD_PDF_BROWSER_ADAPTER, SdPdfBrowserAdapter } from './preview-pdf.browser';
import { SD_PDF_PRINT_ADAPTER } from './preview-pdf.print';

describe('SdPreviewPdf browser boundaries', () => {
  describe('server platform', () => {
    let browser: SdPdfBrowserAdapter;

    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [{ provide: PLATFORM_ID, useValue: 'server' }],
      });
      browser = TestBed.inject(SD_PDF_BROWSER_ADAPTER);
    });

    it('keeps file, blob, URL, download, fullscreen, and DOM operations inert', async () => {
      const host = { focus: () => undefined } as HTMLElement;

      expect(browser.isBrowser).toBe(false);
      expect(browser.canDownloadUrl).toBe(false);
      expect(browser.canDownloadBlob).toBe(false);
      expect(browser.canFullscreen).toBe(false);
      expect(browser.isFile({ name: 'report.pdf' })).toBe(false);
      expect(browser.isBlob({ size: 10 })).toBe(false);
      expect(browser.createPdfBlob(new Uint8Array([1, 2, 3]))).toBeNull();
      expect(browser.createObjectUrl({} as Blob)).toBeNull();
      expect(browser.download('blob:test', 'report.pdf')).toBe(false);
      expect(browser.createElement('div')).toBeNull();
      expect(browser.createImage()).toBeNull();
      await expectAsync(browser.toggleFullscreen(host)).toBeResolved();
    });

    it('returns deterministic no-op observer/listener/frame cleanups', () => {
      const host = { focus: () => undefined } as HTMLElement;
      const fullscreenCleanup = browser.listenFullscreen(host, () => undefined);
      const resizeCleanup = browser.observeResize(host, () => undefined);
      const intersectionCleanup = browser.observeIntersections([], () => undefined);
      const frame = browser.scheduleFrame(() => fail('server frame callback must not run'));

      expect(frame).toBeNull();
      expect(() => fullscreenCleanup()).not.toThrow();
      expect(() => resizeCleanup()).not.toThrow();
      expect(() => intersectionCleanup()).not.toThrow();
      expect(() => browser.cancelFrame(frame)).not.toThrow();
    });

    it('does not create a print job', () => {
      const print = TestBed.inject(SD_PDF_PRINT_ADAPTER);
      expect(print.isSupported).toBe(false);
      expect(print.start(new Uint8Array([1, 2, 3]), 'report.pdf')).toBeNull();
    });
  });

  describe('restricted WebView print capability', () => {
    it('does not create a print job without object-URL revocation support', () => {
      const createObjectURL = jasmine.createSpy('createObjectURL').and.returnValue('blob:print');
      const webViewDocument = {
        body: {},
        defaultView: {
          Blob,
          URL: { createObjectURL },
        },
      } as unknown as Document;
      TestBed.configureTestingModule({
        providers: [
          { provide: PLATFORM_ID, useValue: 'browser' },
          { provide: DOCUMENT, useValue: webViewDocument },
        ],
      });

      const restrictedPrint = TestBed.inject(SD_PDF_PRINT_ADAPTER);
      expect(restrictedPrint.isSupported).toBeFalse();
      expect(restrictedPrint.start(new Uint8Array([1, 2, 3]), 'report.pdf')).toBeNull();
      expect(createObjectURL).not.toHaveBeenCalled();
    });
  });
});
