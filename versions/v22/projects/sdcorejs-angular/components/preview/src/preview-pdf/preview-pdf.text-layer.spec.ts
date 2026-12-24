import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { SdPreviewPdf } from './preview-pdf.component';
import { findPdfMatches, mapPdfText } from './preview-pdf.text-layer';

describe('mapPdfText', () => {
  const run = (str: string, hasEOL = false) => ({ str, hasEOL });

  it('joins runs that split a word and separates lines with one space', () => {
    const map = mapPdfText({ items: [run('Hợp đ'), run('ồng', true), run('thuê'), run(' '), run('nhà')] });
    expect(map.text).toBe('Hợp đồng thuê nhà');
    expect(map.toRaw).toBeNull();
    expect(map.runStarts).toEqual([0, 5, 9, 13, 14]);
  });

  it('composes decomposed letters, even across runs, and maps positions back to the original text', () => {
    const decomposed = 'đặt'.normalize('NFD');
    const map = mapPdfText({ items: [run(decomposed.slice(0, 2)), run(decomposed.slice(2)), run(' cọc')] });
    expect(map.text).toBe('đặt cọc');
    expect(map.toRaw!.length).toBe(map.text.length);
    expect(map.toRaw![map.text.indexOf('t')]).toBe(decomposed.length - 1);
  });

  it('composes decomposed Korean syllables', () => {
    expect(mapPdfText({ items: [run('한글'.normalize('NFD'))] }).text).toBe('한글');
  });

  it('ignores marked content and malformed input', () => {
    expect(mapPdfText({ items: [{ type: 'beginMarkedContent' }, run('a'), null] }).runStarts).toEqual([0]);
    expect(mapPdfText(null).text).toBe('');
  });

  it('stops at the limit and skips empty matches', () => {
    expect(findPdfMatches('aaaa', /a/g, 2).length).toBe(2);
    expect(findPdfMatches('abab', /b*/g, 9)).toEqual([
      { start: 1, end: 2 },
      { start: 3, end: 4 },
    ]);
  });
});

/** These specs run the real PDF.js on a generated file: the layer has to line up with what PDF.js draws. */
describe('SdPreviewPdf text layer', () => {
  let fixture: ComponentFixture<SdPreviewPdf>;
  let comp: SdPreviewPdf;

  /** One page per entry. Each line is drawn 24pt below the previous one; an array draws one line in several runs. */
  function makePdf(pages: readonly (readonly (string | readonly string[])[])[], firstBaseline = 770): Uint8Array {
    const bodies = ['<</Type/Catalog/Pages 2 0 R>>', '', '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'];
    const kids: string[] = [];
    for (const lines of pages) {
      const stream = lines
        .map((line, index) => {
          const runs = (typeof line === 'string' ? [line] : line).map(part => `(${part}) Tj`).join(' ');
          return `BT /F1 14 Tf 1 0 0 1 72 ${firstBaseline - index * 24} Tm ${runs} ET`;
        })
        .join('\n');
      const page = bodies.length + 1;
      kids.push(`${page} 0 R`);
      bodies.push(
        `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 3 0 R>>>>/Contents ${page + 1} 0 R>>`,
        `<</Length ${stream.length}>>\nstream\n${stream}\nendstream`
      );
    }
    bodies[1] = `<</Type/Pages/Kids[${kids.join(' ')}]/Count ${pages.length}>>`;
    let pdf = '%PDF-1.4\n';
    const offsets: number[] = [];
    bodies.forEach((body, index) => {
      offsets.push(pdf.length);
      pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
    });
    const xref = pdf.length;
    pdf += `xref\n0 ${bodies.length + 1}\n0000000000 65535 f \n`;
    for (const offset of offsets) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
    pdf += `trailer\n<</Size ${bodies.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`;
    return new Uint8Array([...pdf].map(char => char.charCodeAt(0)));
  }

  async function until(condition: () => boolean, label: string): Promise<void> {
    for (let attempt = 0; attempt < 200; attempt++) {
      fixture.detectChanges();
      if (condition()) return;
      await new Promise(resolve => setTimeout(resolve, 20));
    }
    fail(`Timed out: ${label}`);
  }

  const all = (selector: string): HTMLElement[] => Array.from(fixture.nativeElement.querySelectorAll(selector));
  const stage = (): HTMLElement => fixture.nativeElement.querySelector('.sd-preview-pdf-stage');
  const activeMark = (): HTMLElement | undefined => all('.sd-pdf-search-hi--active')[0];
  const textRuns = (page = 1): HTMLElement[] => all(`.sd-preview-pdf-text-layer[data-page="${page}"] span`);
  /** Let pending page renders and the scrolling they cause finish. */
  const settle = async (): Promise<void> => {
    for (let round = 0; round < 10; round++) {
      fixture.detectChanges();
      await new Promise(resolve => setTimeout(resolve, 20));
    }
  };

  async function open(data: Uint8Array, inputs: Record<string, unknown> = {}): Promise<void> {
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    fixture.componentRef.setInput('source', data);
    await until(() => comp.stage() === 'ready' && textRuns(comp.activePage()).length > 0, 'text layer');
    await settle();
  }

  function expectInView(mark: HTMLElement): void {
    const box = mark.getBoundingClientRect();
    const view = stage().getBoundingClientRect();
    expect(box.top).toBeGreaterThanOrEqual(view.top);
    expect(box.bottom).toBeLessThanOrEqual(view.bottom);
    expect(box.left).toBeGreaterThanOrEqual(view.left);
    expect(box.right).toBeLessThanOrEqual(view.right);
  }

  /** The mark must cover the word where the canvas has ink, not only where the text layer says it is. */
  function inkInside(mark: HTMLElement, canvas: HTMLCanvasElement): number {
    const box = mark.getBoundingClientRect();
    const page = canvas.getBoundingClientRect();
    const ratio = canvas.width / page.width;
    const pixels = canvas
      .getContext('2d')!
      .getImageData((box.left - page.left) * ratio, (box.top - page.top) * ratio, box.width * ratio, box.height * ratio).data;
    let dark = 0;
    for (let index = 0; index < pixels.length; index += 4) if (pixels[index] < 128) dark++;
    return dark / (pixels.length / 4);
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SdPreviewPdf, NoopAnimationsModule] }).compileComponents();
    fixture = TestBed.createComponent(SdPreviewPdf);
    comp = fixture.componentInstance;
    // Fixed: other specs can leave content or a scroll position that moves the viewer out of the window.
    fixture.nativeElement.style.cssText = 'display:block;position:fixed;top:0;left:0;z-index:99999;width:1000px;height:600px';
    fixture.componentRef.setInput('sidebarOpen', false);
  });

  afterEach(() => {
    document.getSelection()?.removeAllRanges();
    fixture.destroy();
  });

  it('keeps the PDF.js measurement canvas out of the host layout without hiding the page', async () => {
    const hostCanvas = document.createElement('canvas');
    document.body.append(hostCanvas);
    try {
      await open(makePdf([['Selectable text']]));
      const helpers = document.querySelectorAll('body > canvas.hiddenCanvasElement');
      expect(helpers.length).toBeGreaterThan(0);
      helpers.forEach(canvas => expect(canvas.getClientRects().length).toBe(0));
      expect(hostCanvas.getClientRects().length).toBeGreaterThan(0);
      expect(stage().querySelector('canvas')!.getBoundingClientRect().height).toBeGreaterThan(0);
      expect(textRuns()[0].textContent).toBe('Selectable text');
    } finally {
      hostCanvas.remove();
    }
  });

  for (const mode of ['continuous', 'page'] as const) {
    it(`lets the user select and copy text in ${mode} mode`, async () => {
      await open(makePdf([['First line of the page', 'Second line']]), { scrollMode: mode });
      const runs = textRuns();
      expect(getComputedStyle(runs[0]).userSelect).not.toBe('none');
      const box = runs[0].getBoundingClientRect();
      expect(document.elementFromPoint(box.left + 5, box.top + box.height / 2)).toBe(runs[0]);
      document.getSelection()!.selectAllChildren(all('.sd-preview-pdf-text-layer')[0]);
      expect(
        document
          .getSelection()!
          .toString()
          .trim()
          .split(/\s*\n\s*/)
      ).toEqual(['First line of the page', 'Second line']);
    });

    it(`marks hits on the words themselves in ${mode} mode, also after zoom and rotation`, async () => {
      await open(makePdf([['Alpha beta gamma', 'Nothing here', 'The beta version']]), { scrollMode: mode });
      expect(await comp.search('beta')).toBe(2);
      await until(() => all('.sd-pdf-search-hi').length === 2 && !!activeMark(), 'marks');
      const canvas = stage().querySelector('canvas')!;
      for (const change of [() => undefined, () => comp.setZoom(0.8), () => comp.rotate('right')]) {
        change();
        await settle();
        await until(() => all('.sd-pdf-search-hi').length === 2, 'marks after change');
        for (const mark of all('.sd-pdf-search-hi')) expect(inkInside(mark, canvas)).toBeGreaterThan(0.06);
      }
    });
  }

  it('marks a word that the file draws in several pieces as one box', async () => {
    await open(makePdf([[['Con', 'tr', 'act'], 'number one']]));
    expect(await comp.search('contract')).toBe(1);
    await until(() => !!activeMark(), 'mark');
    expect(all('.sd-pdf-search-hi').length).toBe(1);
    expect(activeMark()!.getBoundingClientRect().width).toBeGreaterThan(40);
  });

  it('finds words across a line break and marks both lines', async () => {
    await open(makePdf([['the service', 'agreement ends here']]));
    expect(await comp.search('service agreement')).toBe(1);
    await until(() => all('.sd-pdf-search-hi--active').length === 2, 'two lines');
  });

  it('brings a distant hit into view instead of the top of its page', async () => {
    const filler = Array.from({ length: 28 }, (_, index) => `Line ${index}`);
    const pages = Array.from({ length: 12 }, () => filler);
    pages[8] = [...filler, 'the needle'];
    await open(makePdf(pages));
    await comp.search('needle');
    await until(() => !!activeMark(), 'mark on page 9');
    await settle();
    expect(comp.activePage()).toBe(9);
    expectInView(activeMark()!);
  });

  it('keeps the active hit in view when the viewer becomes narrow and wide again', async () => {
    const filler = Array.from({ length: 14 }, (_, index) => `Line ${index}`);
    fixture.nativeElement.style.width = '1280px';
    fixture.autoDetectChanges();
    await open(makePdf(Array.from({ length: 9 }, () => [...filler, 'the needle', ...filler])), { sidebarOpen: true });
    expect(await comp.search('needle')).toBe(9);
    // PDF.js resizes the canvas before it paints the page and redraws the active highlight.
    const secondHitReady = (): boolean => {
      const canvas = stage().querySelector<HTMLCanvasElement>('canvas[data-page="2"]');
      const mark = activeMark();
      if (!mark || !canvas || !canvas.parentElement?.contains(mark)) return false;
      const box = mark.getBoundingClientRect();
      const view = stage().getBoundingClientRect();
      return box.top >= view.top && box.bottom <= view.bottom && inkInside(mark, canvas) > 0;
    };

    comp.searchNext();
    await until(secondHitReady, 'second page hit');
    for (const width of ['380px', '1280px']) {
      const zoom = comp.zoom();
      fixture.nativeElement.style.width = width;
      await until(() => comp.zoom() !== zoom && secondHitReady(), `second page hit at ${width}`);
      expect(comp.activePage()).toBe(2);
      const mark = activeMark();
      if (!mark) return fail(`No active hit at ${width}`);
      expectInView(mark);
    }
  });

  it('settles on a first-line hit at the upper scroll limit with the find panel open', async () => {
    fixture.nativeElement.style.width = '420px';
    fixture.autoDetectChanges();
    await open(makePdf([['First hit'], ['Last hit']], 818), { scrollMode: 'continuous', initialZoom: 'page-width' });
    const padding = getComputedStyle(stage()).paddingTop;
    comp.openSearch();
    expect(await comp.search('missing')).toBe(0);
    fixture.detectChanges();
    expect(getComputedStyle(stage()).paddingTop).toBe(padding);
    expect(await comp.search('hit')).toBe(2);
    await until(() => !!activeMark(), 'first-line hit');
    await settle();
    expect(stage().scrollTop).toBe(0);
    expectInView(activeMark()!);
    const panel = all('.sd-preview-pdf-searchbar')[0].getBoundingClientRect();
    expect(activeMark()!.getBoundingClientRect().top).toBeGreaterThanOrEqual(panel.bottom);
    comp.searchNext();
    await until(() => comp.activePage() === 2 && !!activeMark(), 'second page');
    await settle();
    expect(stage().scrollTop).toBeGreaterThan(0);
    expectInView(activeMark()!);
    comp.searchPrev();
    await settle();
    expect(comp.activePage()).toBe(1);
    expect(stage().scrollTop).toBe(0);
    expect(activeMark()!.getBoundingClientRect().top).toBeGreaterThanOrEqual(panel.bottom);
    comp.clearSearch();
    fixture.detectChanges();
    expect(getComputedStyle(stage()).paddingTop).toBe(padding);
  });

  it('does not repeatedly schedule a scroll when a continuous hit cannot move any further', async () => {
    fixture.nativeElement.style.width = '420px';
    fixture.autoDetectChanges();
    await open(makePdf([['Top line']], 818), { scrollMode: 'continuous', initialZoom: 'page-width' });
    // A host may override stage padding. The hit cannot be centered beyond the top of the scroll range.
    stage().style.paddingTop = '0';
    comp.openSearch();
    expect(await comp.search('Top')).toBe(1);
    await until(() => !!activeMark(), 'clamped hit');
    await settle();

    // Isolate repeat navigation from the initial layout and its ResizeObserver.
    const scroll = spyOnProperty(stage(), 'scrollTop', 'set').and.callThrough();
    comp.activateSearchResult(0);
    await settle();
    expect(stage().scrollTop).toBe(0);
    expect(comp.searchCurrent()).toBe(1);
    expect(scroll).not.toHaveBeenCalled();
    expectInView(activeMark()!);
  });

  it('does not scroll when the next hit is already visible', async () => {
    await open(makePdf([['one hit', 'two hit', 'three hit']]), { initialZoom: 1 });
    await comp.search('hit');
    await until(() => all('.sd-pdf-search-hi').length === 3, 'marks');
    const before = stage().scrollTop;
    comp.searchNext();
    await settle();
    expect(comp.searchCurrent()).toBe(2);
    expect(stage().scrollTop).toBe(before);
    expectInView(activeMark()!);
  });

  it('clears the marks with the search', async () => {
    await open(makePdf([['some words']]));
    comp.openSearch();
    await comp.search('words');
    await until(() => !!activeMark(), 'mark');
    comp.closeSearch();
    await settle();
    expect(all('.sd-pdf-search-hi').length).toBe(0);
  });

  it('puts the cursor in the find field after Ctrl+F and gives focus back when it closes', async () => {
    await open(makePdf([['some words']]));
    fixture.autoDetectChanges();
    fixture.nativeElement.focus();
    fixture.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect(document.activeElement).toBe(all('.sd-preview-pdf-searchbar__input')[0]);
    comp.closeSearch();
    expect(document.activeElement).toBe(fixture.nativeElement);
  });

  it('keeps the selection while zooming', async () => {
    await open(makePdf([['Selected words stay selected']]));
    document.getSelection()!.selectAllChildren(textRuns()[0]);
    comp.zoomIn();
    await settle();
    expect(document.getSelection()!.toString()).toBe('Selected words stay selected');
  });

  it('keeps selected pages mounted while the user scrolls on', async () => {
    await open(makePdf(Array.from({ length: 8 }, (_, index) => [`Page ${index + 1} text`])), { initialZoom: 0.5 });
    document.getSelection()!.selectAllChildren(textRuns(1)[0]);
    stage().scrollTop = stage().scrollHeight;
    stage().dispatchEvent(new Event('scroll'));
    await settle();
    expect(comp.activePage()).toBe(8);
    expect(document.getSelection()!.toString()).toBe('Page 1 text');
  });
});
