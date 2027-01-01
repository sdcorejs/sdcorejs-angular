import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SdPreviewPdf } from './preview-pdf.component';

/** PDF một trang trống, bảng xref đúng. */
const pdf = (): string => {
  const bodies = [
    '<</Type/Catalog/Pages 2 0 R>>',
    '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]/Resources<<>>>>',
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
  return `${text}trailer\n<</Size ${bodies.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`;
};

/** PDF.js và adapter thật, không thay bằng bản giả: kiểm nội dung mà tab mới nhận được. */
describe('SdPreviewPdf new tab in the browser', () => {
  // PDF đầu tiên còn phải nạp PDF.js và worker của nó: máy bận thì quá 5 giây mặc định của Jasmine.
  const SPEC_TIMEOUT = 20_000;
  let defaultTimeout: number;
  beforeAll(() => {
    defaultTimeout = jasmine.DEFAULT_TIMEOUT_INTERVAL;
    jasmine.DEFAULT_TIMEOUT_INTERVAL = SPEC_TIMEOUT;
  });
  afterAll(() => (jasmine.DEFAULT_TIMEOUT_INTERVAL = defaultTimeout));

  let fixture: ComponentFixture<SdPreviewPdf>;
  let objectUrls: string[];

  const until = async (condition: () => boolean, label: string) => {
    const deadline = Date.now() + SPEC_TIMEOUT * 0.75;
    while (Date.now() < deadline) {
      fixture.detectChanges();
      if (condition()) return;
      await new Promise(resolve => setTimeout(resolve, 20));
    }
    fail(`Timed out: ${label}`);
  };
  const objectUrl = (content: string, type: string) => {
    const url = URL.createObjectURL(new Blob([content], { type }));
    objectUrls.push(url);
    return url;
  };
  const load = async (source: string, stage: 'ready' | 'error') => {
    fixture.componentRef.setInput('source', source);
    await until(() => fixture.componentInstance.stage() === stage, stage);
  };
  const fakeTab = () => {
    const tab = {
      opener: window as unknown,
      location: { replace: jasmine.createSpy('replace') },
      close: jasmine.createSpy('close'),
    };
    const opened = spyOn(window, 'open').and.callFake(url => (url ? null : (tab as unknown as Window)));
    return { tab, opened };
  };

  beforeEach(async () => {
    objectUrls = [];
    await TestBed.configureTestingModule({ imports: [SdPreviewPdf] }).compileComponents();
    fixture = TestBed.createComponent(SdPreviewPdf);
  });
  afterEach(() => {
    for (const url of objectUrls) URL.revokeObjectURL(url);
  });

  const cases: { title: string; source: () => string; stage: 'ready' | 'error' }[] = [
    { title: 'a blob: URL of another type', source: () => objectUrl(pdf(), 'application/octet-stream'), stage: 'ready' },
    { title: 'a blob: URL the viewer cannot draw', source: () => objectUrl('not a PDF', 'text/plain'), stage: 'error' },
    { title: 'a link on this origin', source: () => `${location.origin}/context.html`, stage: 'error' },
    { title: 'a relative link', source: () => '/context.html', stage: 'error' },
  ];
  for (const { title, source, stage } of cases) {
    it(`gives the tab the content as application/pdf: ${title}`, async () => {
      const src = source();
      await load(src, stage);
      const { tab, opened } = fakeTab();
      expect(fixture.componentInstance.openInNewTab()).toBeTrue();
      await until(() => tab.location.replace.calls.any(), 'tab URL');

      expect(opened.calls.allArgs()).toEqual([['', '_blank']]);
      expect(tab.opener).toBeNull();
      const url = tab.location.replace.calls.mostRecent().args[0] as string;
      expect(url).toMatch(/^blob:/);
      const content = await (await fetch(url)).blob();
      expect(content.type).toBe('application/pdf');
      expect(await content.text()).toBe(await (await fetch(src)).text());
    });
  }

  it('closes the tab when a link on this origin cannot be read', async () => {
    await load('/files/khong-co.pdf', 'error');
    const { tab } = fakeTab();
    expect(fixture.componentInstance.openInNewTab()).toBeTrue();
    await until(() => tab.close.calls.any(), 'tab closed');
    expect(tab.location.replace).not.toHaveBeenCalled();
  });
});
