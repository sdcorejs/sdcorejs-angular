import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { OverlayContainer } from '@angular/cdk/overlay';
import { Component, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdNotifyService } from '@sdcorejs/angular/services';

import { PreviewFile } from '../../file-viewer.model';
import { PreviewComponent } from './preview.component';

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [PreviewComponent],
  template: `<preview (download)="downloaded.push($event)" (close)="closed = closed + 1"></preview>`,
})
class PreviewPdfHost {
  readonly preview = viewChild.required(PreviewComponent);
  downloaded: PreviewFile[] = [];
  closed = 0;
}

/** PDF có số trang cho trước, mỗi trang một dòng chữ. */
const pdf = (pages: number): string => {
  const bodies = ['<</Type/Catalog/Pages 2 0 R>>', '', '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'];
  const kids: string[] = [];
  for (let page = 1; page <= pages; page++) {
    const stream = `BT /F1 24 Tf 1 0 0 1 72 700 Tm (Page ${page}) Tj ET`;
    const id = bodies.length + 1;
    kids.push(`${id} 0 R`);
    bodies.push(
      `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 3 0 R>>>>/Contents ${id + 1} 0 R>>`,
      `<</Length ${stream.length}>>\nstream\n${stream}\nendstream`
    );
  }
  bodies[1] = `<</Type/Pages/Kids[${kids.join(' ')}]/Count ${pages}>>`;
  let text = '%PDF-1.4\n';
  const offsets = bodies.map((body, index) => {
    const offset = text.length;
    text += `${index + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });
  const xref = text.length;
  text += `xref\n0 ${bodies.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) text += `${String(offset).padStart(10, '0')} 00000 n \n`;
  return `${text}trailer\n<</Size ${bodies.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`;
};

const local = (name: string, content: string, type = ''): PreviewFile => ({
  file: new File([content], name, { type }),
  fileName: name,
  extension: name.split('.').pop(),
  fileSize: content.length,
  src: null,
  previewSrc: null,
  isPreviewImage: false,
});

const linked = (name: string, src: string): PreviewFile => ({
  fileName: name,
  extension: name.split('.').pop(),
  src,
  previewSrc: null,
  isPreviewImage: false,
});

/** Trình duyệt từ chối cổng này ngay, không phụ thuộc mạng: giống link khác origin không bật CORS. */
const UNREADABLE = 'http://127.0.0.1:1/bien-ban.pdf';

describe('Upload file viewer: PDFs and new tabs', () => {
  // PDF đầu tiên còn phải nạp PDF.js và worker của nó: máy bận thì quá 5 giây mặc định của Jasmine.
  const SPEC_TIMEOUT = 20_000;
  let defaultTimeout: number;
  beforeAll(() => {
    defaultTimeout = jasmine.DEFAULT_TIMEOUT_INTERVAL;
    jasmine.DEFAULT_TIMEOUT_INTERVAL = SPEC_TIMEOUT;
  });
  afterAll(() => (jasmine.DEFAULT_TIMEOUT_INTERVAL = defaultTimeout));

  let fixture: ComponentFixture<PreviewPdfHost>;
  let i18n: I18nService;
  let overlay: HTMLElement;
  let objectUrls: string[];

  const q = <T extends Element = HTMLElement>(selector: string) => overlay.querySelector(selector) as T | null;
  const qa = (selector: string) => Array.from(overlay.querySelectorAll(selector)) as HTMLElement[];
  const preview = () => fixture.componentInstance.preview();
  const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
  const until = async (condition: () => boolean, label: string) => {
    const deadline = Date.now() + SPEC_TIMEOUT * 0.75;
    while (Date.now() < deadline) {
      fixture.detectChanges();
      if (condition()) return;
      await pause(20);
    }
    fail(`Timed out: ${label}`);
  };
  const open = async (files: PreviewFile[], start = 0) => {
    await preview().open(files, start);
    await until(() => preview().status() !== 'loading', 'file loaded or refused');
    fixture.detectChanges();
  };
  const name = () => q('.sd-upload-file-viewer__name')!.textContent!.trim();
  const tabButton = () =>
    qa('.sd-upload-file-viewer__bar button').find(
      button => button.getAttribute('aria-label') === i18n.t('core.component.upload-file.viewer.open-new-tab')
    ) as HTMLButtonElement | undefined;
  const pdfViewer = () => q('sd-preview-pdf');
  const press = (target: HTMLElement, key: string, init: KeyboardEventInit & { keyCode?: number } = {}) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init } as KeyboardEventInit);
    target.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };
  const objectUrl = (content: string, type: string) => {
    const url = URL.createObjectURL(new Blob([content], { type }));
    objectUrls.push(url);
    return url;
  };

  beforeEach(async () => {
    localStorage.setItem('sd-core.language', 'vi');
    objectUrls = [];
    await TestBed.configureTestingModule({ imports: [PreviewPdfHost, NoopAnimationsModule] }).compileComponents();
    fixture = TestBed.createComponent(PreviewPdfHost);
    fixture.detectChanges();
    i18n = TestBed.inject(I18nService);
    overlay = TestBed.inject(OverlayContainer).getContainerElement();
  });

  afterEach(() => {
    preview().closeViewer();
    overlay.innerHTML = '';
    for (const url of objectUrls) URL.revokeObjectURL(url);
  });

  describe('viewing', () => {
    it('draws a blob: PDF with its toolbar and sidebar hidden, on the dark viewer colour', async () => {
      await open([linked('bien-ban.pdf', objectUrl(pdf(2), 'application/pdf'))]);
      expect(preview().status()).toBe('loaded');
      expect(q('.sd-upload-file-viewer__pdf')!.getAttribute('aria-label')).toBe('bien-ban.pdf');
      expect(q('.sd-preview-pdf-toolbar')!.getBoundingClientRect().height).toBe(0);
      expect(q('.sd-preview-pdf-sidebar')?.getBoundingClientRect().width ?? 0).toBe(0);
      expect(getComputedStyle(q('.sd-preview-pdf-shell')!).backgroundColor).toBe('rgb(20, 21, 24)');
      const stage = q('.sd-upload-file-viewer__stage')!.getBoundingClientRect();
      const viewer = pdfViewer()!.getBoundingClientRect();
      expect(viewer.height).withContext('fills the stage, never taller').toBeCloseTo(stage.height, 0);
    });

    it('explains a PDF it cannot read, with only Download and Open in a new tab', async () => {
      await open([linked('bien-ban.pdf', UNREADABLE)]);
      const state = q('.sd-upload-file-viewer__state')!;
      expect(state.getAttribute('role')).toBe('alert');
      expect(state.textContent).toContain('bien-ban.pdf');
      expect(state.textContent).toContain(i18n.t('core.component.upload-file.viewer.no-preview'));
      const buttons = Array.from(state.querySelectorAll('button'));
      expect(buttons.length).toBe(2);
      expect(buttons[0].textContent).toContain(i18n.t('core.component.upload-file.viewer.download'));
      expect(buttons[1].textContent).toContain(i18n.t('core.component.upload-file.viewer.open-new-tab'));
      buttons[0].click();
      expect(fixture.componentInstance.downloaded.length).toBe(1);
      expect(q('.sd-upload-file-viewer__loading')).toBeNull();
    });

    it('loads the PDF again when the viewer is opened again on it', async () => {
      const files = [local('a.pdf', pdf(1))];
      await open(files);
      await open(files);
      expect(preview().status()).toBe('loaded');
      expect(qa('sd-preview-pdf').length).toBe(1);
    });
  });

  describe('new tab', () => {
    for (const [extension, type] of [
      ['pdf', 'application/pdf'],
      ['png', 'image/png'],
      ['jpg', 'image/jpeg'],
      ['jpeg', 'image/jpeg'],
      ['gif', 'image/gif'],
      ['webp', 'image/webp'],
      ['bmp', 'image/bmp'],
    ]) {
      it(`opens a local .${extension} file without a content type as ${type}`, async () => {
        await open([local(`tep.${extension}`, pdf(1))]);
        const opened = spyOn(window, 'open').and.returnValue(null);
        tabButton()!.click();
        expect(opened).toHaveBeenCalledOnceWith(jasmine.stringMatching(/^blob:/), '_blank', 'noopener,noreferrer');
        const url = opened.calls.mostRecent().args[0] as string;
        expect((await (await fetch(url)).blob()).type).toBe(type);
      });
    }

    for (const extension of ['docx', 'xlsx', 'txt', 'zip']) {
      it(`offers only Download for a .${extension} file of this origin`, async () => {
        for (const file of [local(`tep.${extension}`, 'x'), linked(`tep.${extension}`, `/files/tep.${extension}`)]) {
          await open([file]);
          expect(tabButton()).withContext(String(file.src)).toBeUndefined();
          expect(qa('.sd-upload-file-viewer__state button').length).toBe(1);
        }
      });
    }

    it('opens a link on another origin as it is', async () => {
      const src = 'https://cdn.example.com/files/bang-ke.docx';
      await open([linked('bang-ke.docx', src)]);
      const opened = spyOn(window, 'open').and.returnValue(null);
      tabButton()!.click();
      expect(opened).toHaveBeenCalledOnceWith(src, '_blank', 'noopener,noreferrer');
    });

    it('closes the tab and says so when a link of this origin cannot be read', async () => {
      await open([linked('bien-ban.pdf', '/files/khong-co.pdf')]);
      const error = spyOn(TestBed.inject(SdNotifyService), 'error');
      const close = jasmine.createSpy('close');
      const replace = jasmine.createSpy('replace');
      spyOn(window, 'open').and.returnValue({ opener: window, location: { replace }, close } as unknown as Window);
      tabButton()!.click();
      await until(() => error.calls.any(), 'error shown');
      expect(error).toHaveBeenCalledOnceWith(i18n.t('core.component.upload-file.viewer.load-error'));
      expect(close).toHaveBeenCalledTimes(1);
      expect(replace).not.toHaveBeenCalled();
    });

    it('opens a link of this origin as it is when it redirects to a server that cannot be read', async () => {
      const src = '/files/chuyen-huong.pdf';
      await open([linked('bien-ban.pdf', src)]);
      const replace = jasmine.createSpy('replace');
      const close = jasmine.createSpy('close');
      spyOn(window, 'open').and.returnValue({ opener: window, location: { replace }, close } as unknown as Window);
      spyOn(window, 'fetch').and.callFake(async (_input, init) => {
        if (init?.redirect !== 'manual') throw new TypeError('Failed to fetch');
        return { type: 'opaqueredirect' } as Response;
      });
      tabButton()!.click();
      await until(() => replace.calls.any(), 'tab URL');
      expect(replace).toHaveBeenCalledOnceWith(location.origin + src);
      expect(close).not.toHaveBeenCalled();
    });

    it('keeps one copy of the file for two quick clicks', async () => {
      await open([linked('bien-ban.pdf', '/files/bien-ban.pdf')]);
      const replace = jasmine.createSpy('replace');
      spyOn(window, 'open').and.returnValue({ opener: window, location: { replace } } as unknown as Window);
      spyOn(window, 'fetch').and.callFake(async () => new Response(pdf(1)));
      tabButton()!.click();
      tabButton()!.click();
      await until(() => replace.calls.count() === 2, 'both tabs');
      expect(replace.calls.argsFor(0)).toEqual([jasmine.stringMatching(/^blob:/)]);
      expect(replace.calls.argsFor(0)).toEqual(replace.calls.argsFor(1));
    });

    it('keeps the tab URL alive for a while after the viewer closes', async () => {
      await open([local('bien-ban.pdf', pdf(1))]);
      const opened = spyOn(window, 'open').and.returnValue(null);
      tabButton()!.click();
      preview().closeViewer();
      await until(() => fixture.componentInstance.closed === 1, 'closed');
      expect((await fetch(opened.calls.mostRecent().args[0] as string)).ok).toBe(true);
    });
  });

  describe('keyboard in a PDF', () => {
    const files = () => [local('a.pdf', pdf(3)), local('b.pdf', pdf(1)), local('c.pdf', pdf(1))];
    const scrolled = () => q('.sd-preview-pdf-stage')!.scrollTop;

    it('turns pages with ←/→ inside the PDF and changes file outside it', async () => {
      await open(files());
      expect(name()).toBe('a.pdf');
      await pause(100);
      expect(document.activeElement).withContext('a loaded PDF does not take the focus').toBe(q('.sd-upload-file-viewer__stage'));
      press(pdfViewer()!, 'ArrowRight');
      await until(() => scrolled() > 200, 'page 2');
      expect(name()).toBe('a.pdf');
      press(pdfViewer()!, 'ArrowLeft');
      await until(() => scrolled() < 50, 'page 1');
      expect(name()).toBe('a.pdf');

      press(q('.sd-upload-file-viewer__stage')!, 'ArrowRight');
      expect(name()).toBe('b.pdf');
    });

    it('leaves the arrow keys to the search box, and Esc there closes only the search', async () => {
      await open(files());
      press(pdfViewer()!, 'f', { ctrlKey: true });
      await until(() => !!q('.sd-preview-pdf-searchbar input'), 'search box');
      const input = q<HTMLInputElement>('.sd-preview-pdf-searchbar input')!;
      input.focus();
      press(input, 'ArrowRight');
      expect(name()).toBe('a.pdf');
      press(input, 'Escape', { keyCode: 27 });
      await pause(50);
      expect(fixture.componentInstance.closed).toBe(0);

      press(pdfViewer()!, 'Escape', { keyCode: 27 });
      await until(() => fixture.componentInstance.closed === 1, 'closed');
    });

    it('leaves Ctrl+P to the browser', async () => {
      await open(files());
      expect(press(pdfViewer()!, 'p', { ctrlKey: true }).defaultPrevented).toBe(false);
    });
  });
});
