import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, PLATFORM_ID, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { SD_PRINT_SHEET_ADAPTER, type SdPrintSheetAdapter } from './print-sheet.adapter';
import { SdPrintSheet } from './print-sheet.component';
import type { SdPaper, SdPaperId, SdPrintSheetOrientation } from './print-sheet.model';

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdPrintSheet],
  template: `
    <main class="shell">
      <nav class="menu">Menu</nav>
      <section class="screen">
        <header class="screen-header">Phiếu xuất</header>
        <sd-print-sheet autoId="slip" [paper]="paper()" [orientation]="orientation()" [margin]="margin()">
          <p class="slip-body">Nội dung phiếu</p>
        </sd-print-sheet>
      </section>
    </main>
  `,
})
class SheetHost {
  readonly paper = signal<SdPaperId | SdPaper>('A5');
  readonly orientation = signal<SdPrintSheetOrientation>('portrait');
  readonly margin = signal<string | undefined>(undefined);
}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdPrintSheet],
  template: `<sd-print-sheet autoId="second" paper="label-50x30"><p>Nhãn</p></sd-print-sheet>`,
})
class SecondHost {}

const styles = (): HTMLStyleElement[] => Array.from(document.head.querySelectorAll<HTMLStyleElement>('style[data-sd-print-sheet]'));
const marked = (): Element[] => Array.from(document.querySelectorAll('[data-sd-print-path], [data-sd-print-root]'));

function render<T>(type: new () => T): ComponentFixture<T> {
  const fixture = TestBed.createComponent(type);
  fixture.detectChanges();
  fixture.detectChanges();
  return fixture;
}

describe('sd-print-sheet page style', () => {
  let adapter: jasmine.SpyObj<SdPrintSheetAdapter>;

  beforeEach(() => {
    adapter = jasmine.createSpyObj<SdPrintSheetAdapter>('adapter', ['print', 'onAfterPrint']);
    adapter.onAfterPrint.and.returnValue(() => undefined);
    TestBed.configureTestingModule({
      imports: [SheetHost, SecondHost],
      providers: [provideNoopAnimations(), { provide: SD_PRINT_SHEET_ADAPTER, useValue: adapter }],
    });
  });

  it('[PRS-U-02] an attached A5 sheet puts exactly one @page style in <head>', () => {
    const fixture = render(SheetHost);
    expect(styles().length).toBe(1);
    expect(styles()[0].textContent).toContain('@page { size: 148mm 210mm; margin: 10mm; }');
    expect(styles()[0].hasAttribute('media')).toBeFalse();
    // The chain from the sheet up to <html> is marked, its siblings are not.
    const host = fixture.nativeElement.querySelector('sd-print-sheet') as HTMLElement;
    expect(host.hasAttribute('data-sd-print-root')).toBeTrue();
    for (let element = host.parentElement; element; element = element.parentElement) {
      expect(element.hasAttribute('data-sd-print-path')).withContext(element.tagName).toBeTrue();
    }
    expect(fixture.nativeElement.querySelector('.menu').hasAttribute('data-sd-print-path')).toBeFalse();
    expect(fixture.nativeElement.querySelector('.screen-header').hasAttribute('data-sd-print-path')).toBeFalse();
  });

  it('[PRS-U-03] follows the orientation, the paper and the margin', () => {
    const fixture = render(SheetHost);
    fixture.componentInstance.orientation.set('landscape');
    fixture.detectChanges();
    expect(styles().length).toBe(1);
    expect(styles()[0].textContent).toContain('size: 210mm 148mm; margin: 10mm;');

    fixture.componentInstance.orientation.set('portrait');
    fixture.componentInstance.paper.set('label-50x30');
    fixture.detectChanges();
    expect(styles()[0].textContent).toContain('size: 50mm 30mm; margin: 2mm;');

    fixture.componentInstance.margin.set('4mm 6mm');
    fixture.detectChanges();
    expect(styles()[0].textContent).toContain('size: 50mm 30mm; margin: 4mm 6mm;');

    fixture.componentInstance.paper.set({ id: 'tag', width: 60, height: 40, unit: 'mm' });
    fixture.componentInstance.margin.set(undefined);
    fixture.detectChanges();
    expect(styles().length).toBe(1);
    expect(styles()[0].textContent).toContain('size: 60mm 40mm; margin: 10mm;');
  });

  it('falls back to the paper margin and reports an invalid margin in dev mode', () => {
    const error = spyOn(console, 'error');
    const fixture = render(SheetHost);
    fixture.componentInstance.margin.set('1in');
    fixture.detectChanges();
    expect(styles()[0].textContent).toContain('size: 148mm 210mm; margin: 10mm;');
    expect(error).toHaveBeenCalledWith(jasmine.stringContaining('margin "1in"'));
  });

  it('[PRS-U-04] removes the style and every mark when the sheet is destroyed', () => {
    const fixture = render(SheetHost);
    expect(marked().length).toBeGreaterThan(2);
    fixture.destroy();
    expect(styles().length).toBe(0);
    expect(marked()).toEqual([]);
  });

  it('[PRS-U-17] a second sheet reports the conflict in dev mode, adds no style and cannot print', async () => {
    const error = spyOn(console, 'error');
    const first = render(SheetHost);
    const second = render(SecondHost);
    expect(error).toHaveBeenCalledWith(jasmine.stringContaining('Another sd-print-sheet is already attached'));
    expect(styles().length).toBe(1);
    expect(styles()[0].textContent).toContain('size: 148mm 210mm');

    const secondSheet = second.debugElement.children[0].componentInstance as SdPrintSheet;
    await expectAsync(secondSheet.print()).toBeRejectedWithError(/Another sd-print-sheet is active/);
    expect(adapter.print).not.toHaveBeenCalled();
    // Its print button is locked.
    const button = second.nativeElement.querySelector('[data-autoid="components-print-sheet-second-print"] button') as HTMLButtonElement;
    expect(button.disabled).toBeTrue();
    expect(first.nativeElement.querySelector('[data-autoid="components-print-sheet-slip-print"] button').disabled).toBeFalse();
  });

  it('[PRS-U-18] the next sheet takes over when the active one is destroyed', () => {
    spyOn(console, 'error');
    const first = render(SheetHost);
    const second = render(SecondHost);
    first.destroy();
    second.detectChanges();
    expect(styles().length).toBe(1);
    expect(styles()[0].textContent).toContain('size: 50mm 30mm; margin: 2mm;');
    expect(second.nativeElement.querySelector('sd-print-sheet').hasAttribute('data-sd-print-root')).toBeTrue();
    expect(second.nativeElement.querySelector('[data-autoid="components-print-sheet-second-print"] button').disabled).toBeFalse();
  });

  it('drops the print style on beforeprint while the sheet is hidden, and restores it when shown again', () => {
    const fixture = render(SheetHost);
    const screen = fixture.nativeElement.querySelector('.screen') as HTMLElement;
    screen.style.display = 'none';
    window.dispatchEvent(new Event('beforeprint'));
    expect(styles()[0].getAttribute('media')).toBe('not all');
    expect(marked()).toEqual([]);

    screen.style.display = '';
    window.dispatchEvent(new Event('beforeprint'));
    expect(styles()[0].hasAttribute('media')).toBeFalse();
    expect(fixture.nativeElement.querySelector('sd-print-sheet').hasAttribute('data-sd-print-root')).toBeTrue();
  });
});

describe('sd-print-sheet on the server', () => {
  it('injects no style, marks nothing and prints nothing', async () => {
    const adapter = jasmine.createSpyObj<SdPrintSheetAdapter>('adapter', ['print', 'onAfterPrint']);
    TestBed.configureTestingModule({
      imports: [SheetHost],
      providers: [
        provideNoopAnimations(),
        { provide: PLATFORM_ID, useValue: 'server' },
        { provide: SD_PRINT_SHEET_ADAPTER, useValue: adapter },
      ],
    });
    const fixture = render(SheetHost);
    expect(styles()).toEqual([]);
    expect(marked()).toEqual([]);
    const sheet = fixture.debugElement.query(element => element.componentInstance instanceof SdPrintSheet)
      .componentInstance as SdPrintSheet;
    await expectAsync(sheet.print()).toBeResolved();
    expect(adapter.print).not.toHaveBeenCalled();
  });
});
