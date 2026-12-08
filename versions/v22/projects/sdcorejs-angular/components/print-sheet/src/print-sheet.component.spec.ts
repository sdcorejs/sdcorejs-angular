import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { SD_PRINT_SHEET_ADAPTER, type SdPrintSheetAdapter } from './print-sheet.adapter';
import { SdPrintSheet } from './print-sheet.component';
import type { SdPaper, SdPaperId, SdPrintSheetPreview, SdPrintSheetProgress } from './print-sheet.model';
import { SdPrintLabelDirective } from './print-sheet.templates';

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdPrintSheet],
  template: `
    <div [style.width.px]="width()">
      <sd-print-sheet
        autoId="slip"
        [(paper)]="paper"
        [papers]="papers()"
        [preview]="preview()"
        [hideToolbar]="hideToolbar()"
        [ready]="ready()"
        [progress]="progress()">
        <button type="button" sdPrintToolbar class="app-action">Lưu nháp</button>
        @if (content()) {
          <h1 class="slip-title">Phiếu thu PT-0001</h1>
          <p>Thu tiền đơn hàng DH-1042: 1.250.000 ₫</p>
          <a href="#ghi-chu" class="slip-link">Ghi chú</a>
        }
      </sd-print-sheet>
    </div>
  `,
})
class DocumentHost {
  readonly width = signal(800);
  readonly paper = signal<SdPaperId | SdPaper>('A5');
  readonly papers = signal<readonly (SdPaperId | SdPaper)[]>(['A4', 'A5']);
  readonly preview = signal<SdPrintSheetPreview>('fit');
  readonly hideToolbar = signal(false);
  readonly ready = signal(true);
  readonly progress = signal<SdPrintSheetProgress | null>(null);
  readonly content = signal(true);
}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdPrintSheet, SdPrintLabelDirective],
  template: `
    <sd-print-sheet
      autoId="shelf"
      paper="a4-3x8"
      [papers]="['a4-3x8', 'label-50x30']"
      [items]="items"
      [ready]="ready()"
      [progress]="progress()">
      <ng-template sdPrintLabel let-item>{{ item }}</ng-template>
    </sd-print-sheet>
  `,
})
class GridHost {
  readonly items = ['A-01', 'A-02', 'A-03'];
  readonly ready = signal(true);
  readonly progress = signal<SdPrintSheetProgress | null>(null);
}

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"]), a[href], mat-select';

describe('sd-print-sheet', () => {
  beforeEach(() => {
    const adapter: SdPrintSheetAdapter = { print: () => undefined, onAfterPrint: () => () => undefined };
    TestBed.configureTestingModule({
      imports: [DocumentHost, GridHost],
      providers: [provideNoopAnimations(), { provide: SD_PRINT_SHEET_ADAPTER, useValue: adapter }],
    });
  });

  function render<T>(type: new () => T): ComponentFixture<T> {
    const fixture = TestBed.createComponent(type);
    fixture.detectChanges();
    fixture.detectChanges();
    return fixture;
  }
  const byAutoId = (fixture: ComponentFixture<unknown>, root: string, suffix = ''): HTMLElement | null =>
    fixture.nativeElement.querySelector(`[data-autoid="components-print-sheet-${root}${suffix ? `-${suffix}` : ''}"]`);
  const printButton = (fixture: ComponentFixture<unknown>, root: string): HTMLButtonElement =>
    byAutoId(fixture, root, 'print')!.querySelector('button')!;

  it('renders the projected document on a white page with the paper size and its toolbar', async () => {
    const fixture = render(DocumentHost);
    await fixture.whenStable();
    fixture.detectChanges();
    const root = byAutoId(fixture, 'slip')!;
    expect(root.getAttribute('data-mode')).toBe('document');
    const page = byAutoId(fixture, 'slip', 'page-1')!;
    expect(page.querySelector('.slip-title')?.textContent).toContain('PT-0001');
    expect(page.getBoundingClientRect().width / page.getBoundingClientRect().height).toBeCloseTo(148 / 210, 1);
    expect(byAutoId(fixture, 'slip', 'paper')).not.toBeNull();
    // Document mode has no copies, start cell or label summary.
    expect(byAutoId(fixture, 'slip', 'copies')).toBeNull();
    expect(byAutoId(fixture, 'slip', 'start-at')).toBeNull();
    expect(byAutoId(fixture, 'slip', 'summary')).toBeNull();
    expect(printButton(fixture, 'slip').textContent).toContain('In');
    expect(printButton(fixture, 'slip').disabled).toBeFalse();
    // The [sdPrintToolbar] slot is in the toolbar, before the print button.
    const toolbar = byAutoId(fixture, 'slip', 'toolbar')!;
    expect(toolbar.querySelector('.app-action')).not.toBeNull();
  });

  it('[PRS-U-13] locks the print button and says why when there is nothing to print', async () => {
    const fixture = render(DocumentHost);
    // The sheet watches its projected content with a MutationObserver.
    const settle = async (): Promise<void> => {
      fixture.detectChanges();
      await new Promise(resolve => setTimeout(resolve));
      fixture.detectChanges();
    };
    fixture.componentInstance.content.set(false);
    await settle();
    expect(printButton(fixture, 'slip').disabled).toBeTrue();
    expect(byAutoId(fixture, 'slip', 'reason')?.textContent?.trim()).toBe('Chưa có dữ liệu để in');

    fixture.componentInstance.content.set(true);
    await settle();
    expect(printButton(fixture, 'slip').disabled).toBeFalse();
    expect(byAutoId(fixture, 'slip', 'reason')).toBeNull();
  });

  it('[PRS-U-14] shows the print button as loading and the preparing message with its progress', () => {
    const fixture = render(GridHost);
    fixture.componentInstance.ready.set(false);
    fixture.componentInstance.progress.set({ done: 2, total: 3 });
    fixture.detectChanges();
    expect(printButton(fixture, 'shelf').getAttribute('data-loading')).toBe('true');
    expect(byAutoId(fixture, 'shelf', 'preparing')?.textContent).toContain('Đang chuẩn bị bản in (2/3 nhãn)…');

    fixture.componentInstance.progress.set(null);
    fixture.detectChanges();
    expect(byAutoId(fixture, 'shelf', 'preparing')?.textContent).toContain('Đang chuẩn bị bản in…');

    fixture.componentInstance.ready.set(true);
    fixture.detectChanges();
    expect(byAutoId(fixture, 'shelf', 'preparing')).toBeNull();
    expect(printButton(fixture, 'shelf').getAttribute('data-loading')).toBe('false');
  });

  it('[PRS-U-19] keeps the paper white in dark mode; only the ground follows the theme', () => {
    // Karma loads no theme stylesheet: stand in for the dark ground token of the theme.
    const theme = document.createElement('style');
    theme.textContent = '[data-sd-theme=dark] { --sd-print-sheet-ground: rgb(30, 31, 34); --sd-text: rgb(227, 226, 230); }';
    document.head.appendChild(theme);
    document.documentElement.setAttribute('data-sd-theme', 'dark');
    try {
      const fixture = render(DocumentHost);
      const page = byAutoId(fixture, 'slip', 'page-1')!;
      expect(getComputedStyle(page).backgroundColor).toBe('rgb(255, 255, 255)');
      expect(getComputedStyle(page).color).toBe('rgb(0, 0, 0)');
      expect(getComputedStyle(page.querySelector('p')!).color).toBe('rgb(0, 0, 0)');
      expect(page.closest('[data-sd-theme]')?.getAttribute('data-sd-theme')).toBe('light');
      const region = byAutoId(fixture, 'slip', 'preview')!;
      expect(getComputedStyle(region).backgroundColor).toBe('rgb(30, 31, 34)');
    } finally {
      document.documentElement.removeAttribute('data-sd-theme');
      theme.remove();
    }
  });

  it('[PRS-U-20] exposes the preview as a labelled region whose content stays readable', () => {
    const fixture = render(GridHost);
    const region = fixture.nativeElement.querySelector('[role="region"]') as HTMLElement;
    expect(region.getAttribute('aria-label')).toBe('Xem trước bản in');
    const caption = document.getElementById(region.getAttribute('aria-describedby')!)!;
    expect(caption.textContent?.trim()).toMatch(/^Trang 1\/1 · tỉ lệ \d+%$/);
    expect(region.tabIndex).toBe(0);
    expect(region.closest('[aria-hidden="true"]')).toBeNull();
    expect(region.querySelector('[aria-hidden="true"]')).toBeNull();
    expect(region.textContent).toContain('A-03');
  });

  it('[PRS-U-20] keeps the Tab order: paper, copies, start cell, application controls, print, preview', () => {
    const fixture = render(GridHost);
    const order = Array.from(fixture.nativeElement.querySelectorAll(FOCUSABLE) as NodeListOf<HTMLElement>).map(element => {
      const owner = element.closest('[data-autoid]')?.getAttribute('data-autoid') ?? '';
      return owner.replace('components-print-sheet-shelf-', '');
    });
    const unique = order.filter((value, index) => value !== order[index - 1]);
    expect(unique).toEqual(['paper', 'copies', 'start-at', 'print', 'preview']);
  });

  it('writes the paper picked in the toolbar back to [(paper)]', () => {
    const fixture = render(DocumentHost);
    const sheet = fixture.debugElement.query(element => element.componentInstance instanceof SdPrintSheet)
      .componentInstance as SdPrintSheet;
    (sheet as unknown as { selectPaper(id: unknown): void }).selectPaper('A4');
    fixture.detectChanges();
    expect(fixture.componentInstance.paper()).toBe('A4');
    // An id that is not offered is ignored.
    (sheet as unknown as { selectPaper(id: unknown): void }).selectPaper('label-50x30');
    expect(fixture.componentInstance.paper()).toBe('A4');
    // A paper is always picked: the picker has no clear button.
    expect(byAutoId(fixture, 'slip', 'paper')!.querySelector('.sd-clear-btn')).toBeNull();
  });

  it('lists the papers with their translated names and keeps a current paper that is not in the list', () => {
    const fixture = render(DocumentHost);
    const sheet = fixture.debugElement.query(element => element.componentInstance instanceof SdPrintSheet)
      .componentInstance as SdPrintSheet;
    const options = (): { id: string; label: string }[] =>
      (sheet as unknown as { paperOptions(): { id: string; label: string }[] }).paperOptions();
    expect(options().map(option => option.label)).toEqual(['A4', 'A5 dọc']);
    fixture.componentInstance.paper.set({ id: 'receipt-80', label: 'Hoá đơn 80 mm', width: 80, height: 200, unit: 'mm' });
    fixture.detectChanges();
    expect(options().map(option => option.id)).toEqual(['receipt-80', 'A4', 'A5']);
    fixture.componentInstance.papers.set([]);
    fixture.detectChanges();
    expect(byAutoId(fixture, 'slip', 'paper')).toBeNull();
  });

  it('hides the toolbar with hideToolbar and the preview with preview=false', () => {
    const fixture = render(DocumentHost);
    fixture.componentInstance.hideToolbar.set(true);
    fixture.componentInstance.preview.set(false);
    fixture.detectChanges();
    expect(byAutoId(fixture, 'slip', 'toolbar')).toBeNull();
    const region = byAutoId(fixture, 'slip', 'preview')!;
    expect(getComputedStyle(region).display).toBe('none');
    // The pages still exist: they are what gets printed.
    expect(byAutoId(fixture, 'slip', 'page-1')).not.toBeNull();
  });

  it('shrinks the pages to the width of the preview with preview="fit", and not with "actual"', async () => {
    const fixture = render(DocumentHost);
    fixture.componentInstance.width.set(320);
    fixture.detectChanges();
    await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve)));
    fixture.detectChanges();
    const region = byAutoId(fixture, 'slip', 'preview')!;
    const page = byAutoId(fixture, 'slip', 'page-1')!;
    expect(page.getBoundingClientRect().width).toBeLessThanOrEqual(region.clientWidth);
    expect(page.getBoundingClientRect().width).toBeGreaterThan(region.clientWidth - 2 * 16 - 4);
    const scale = Number(/tỉ lệ (\d+)%/.exec(document.getElementById(region.getAttribute('aria-describedby')!)!.textContent!)![1]);
    expect(scale).toBeLessThan(100);

    fixture.componentInstance.preview.set('actual');
    fixture.detectChanges();
    expect(page.getBoundingClientRect().width).toBeCloseTo((148 * 96) / 25.4, 0);
  });
});
