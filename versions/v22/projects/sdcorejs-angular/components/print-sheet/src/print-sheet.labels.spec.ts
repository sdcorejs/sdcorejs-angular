import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, Directive, OnInit, input, output, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { SD_PRINT_SHEET_ADAPTER, type SdPrintSheetAdapter } from './print-sheet.adapter';
import { SdPrintSheet } from './print-sheet.component';
import type { SdPaper, SdPaperId, SdPrintSheetError } from './print-sheet.model';
import { SdPrintLabelDirective } from './print-sheet.templates';

interface Sku {
  readonly code: string;
  readonly valid: boolean;
}

/** Stands in for a barcode that reports invalid data while it renders (twice, to check the de-duplication). */
@Directive({ selector: '[testValidate]', standalone: true })
class ValidateDirective implements OnInit {
  readonly testValidate = input.required<Sku>();
  readonly invalid = output<string>();
  ngOnInit(): void {
    if (this.testValidate().valid) return;
    this.invalid.emit('Mã không hợp lệ');
    this.invalid.emit('Mã không hợp lệ');
  }
}

const skus = (count: number, invalid: readonly number[] = []): Sku[] =>
  Array.from({ length: count }, (_, index) => ({ code: `SKU-${String(index + 1).padStart(3, '0')}`, valid: !invalid.includes(index) }));

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdPrintSheet, SdPrintLabelDirective, ValidateDirective],
  template: `
    <sd-print-sheet
      autoId="skus"
      [paper]="paper()"
      [items]="items()"
      [(copies)]="copies"
      [(startAt)]="startAt"
      (sdError)="errors.push($event)">
      <ng-template [sdPrintLabel]="items()" let-sku let-fail="fail">
        <span class="code" [testValidate]="sku" (invalid)="fail($event)">{{ sku.code }}</span>
      </ng-template>
    </sd-print-sheet>
  `,
})
class SkuHost {
  readonly paper = signal<SdPaperId | SdPaper>('label-100x150');
  readonly items = signal<readonly Sku[] | undefined>(skus(3));
  readonly copies = signal(1);
  readonly startAt = signal(0);
  readonly errors: SdPrintSheetError[] = [];
}

describe('sd-print-sheet labels', () => {
  let fixture: ComponentFixture<SkuHost>;
  const query = <E extends Element = HTMLElement>(selector: string): E | null => fixture.nativeElement.querySelector(selector);
  const autoId = (suffix: string): HTMLElement | null => query(`[data-autoid="components-print-sheet-skus-${suffix}"]`);
  const summary = (): string => autoId('summary')?.textContent?.trim() ?? '';
  const printTitle = (): string => autoId('print')?.querySelector('.c-title')?.textContent?.trim() ?? '';
  const update = (): void => {
    fixture.detectChanges();
    fixture.detectChanges();
  };

  beforeEach(() => {
    const adapter: SdPrintSheetAdapter = { print: () => undefined, onAfterPrint: () => () => undefined };
    TestBed.configureTestingModule({
      imports: [SkuHost],
      providers: [provideNoopAnimations(), { provide: SD_PRINT_SHEET_ADAPTER, useValue: adapter }],
    });
    fixture = TestBed.createComponent(SkuHost);
    update();
  });

  it('[PRS-U-12] shows "{labels} labels · {pages} pages" and the label count on the print button', () => {
    expect(summary()).toBe('3 nhãn · 3 trang');
    expect(printTitle()).toBe('In 3 nhãn');
    expect(fixture.nativeElement.querySelectorAll('.sd-print-sheet__page').length).toBe(3);
    // No grid: no "start at" field.
    expect(autoId('start-at')).toBeNull();

    fixture.componentInstance.paper.set('a4-3x8');
    fixture.componentInstance.items.set(skus(30));
    fixture.componentInstance.startAt.set(5);
    update();
    expect(summary()).toBe('30 nhãn · 2 trang');
    expect(autoId('start-at')).not.toBeNull();
    const firstPage = autoId('page-1')!;
    expect(firstPage.querySelectorAll('.sd-print-sheet__label').length).toBe(24);
    expect(firstPage.querySelectorAll('[data-blank]').length).toBe(5);
    expect(autoId('page-2')!.querySelectorAll('.sd-print-sheet__label').length).toBe(11);

    fixture.componentInstance.items.set(skus(7));
    fixture.componentInstance.startAt.set(0);
    fixture.componentInstance.copies.set(2);
    update();
    expect(summary()).toBe('14 nhãn · 1 trang');
    expect(printTitle()).toBe('In 14 nhãn');
    expect(autoId('label-0')).not.toBeNull();
    expect(autoId('label-0-1')).not.toBeNull();
  });

  it('writes copies and the start cell back through two-way bindings', () => {
    fixture.componentInstance.paper.set('a4-3x8');
    update();
    const sheet = fixture.debugElement.children[0].componentInstance as SdPrintSheet;
    (sheet as unknown as { setCopies(value: unknown): void }).setCopies(4);
    (sheet as unknown as { setStartCell(value: unknown): void }).setStartCell(6);
    update();
    expect(fixture.componentInstance.copies()).toBe(4);
    // "Start at cell 6" leaves 5 empty cells.
    expect(fixture.componentInstance.startAt()).toBe(5);
    expect(summary()).toBe('12 nhãn · 1 trang');
    (sheet as unknown as { setStartCell(value: unknown): void }).setStartCell(99);
    (sheet as unknown as { setCopies(value: unknown): void }).setCopies(null);
    update();
    expect(fixture.componentInstance.startAt()).toBe(23);
    expect(fixture.componentInstance.copies()).toBe(4);
  });

  it('[PRS-U-15] shows an empty data state instead of the preview and locks the print button', () => {
    fixture.componentInstance.items.set([]);
    update();
    const empty = autoId('empty')!;
    expect(empty).not.toBeNull();
    expect(empty.querySelector('[data-state="empty"]')?.textContent).toContain('Chưa có dữ liệu để in');
    expect(query('[role="region"]')).toBeNull();
    expect(query<HTMLButtonElement>('[data-autoid="components-print-sheet-skus-print"] button')!.disabled).toBeTrue();
    expect(autoId('reason')?.textContent?.trim()).toBe('Chưa có dữ liệu để in');

    fixture.componentInstance.items.set(undefined);
    update();
    expect(autoId('empty')).not.toBeNull();
  });

  it('[PRS-U-16] leaves a failed label out of the print, counts it once and emits sdError once', async () => {
    fixture.componentInstance.items.set(skus(3, [1]));
    update();
    await fixture.whenStable();
    update();

    expect(fixture.componentInstance.errors).toEqual([{ index: 1, message: 'Mã không hợp lệ' }]);
    const failed = autoId('label-1')!;
    expect(failed.getAttribute('data-failed')).toBe('true');
    expect(failed.querySelector('.sd-print-sheet__label-error')?.textContent?.trim()).toBe('Nhãn 2: Mã không hợp lệ');
    expect(autoId('label-0')!.hasAttribute('data-failed')).toBeFalse();
    // Its page is not printed; the others are.
    expect(autoId('page-2')!.getAttribute('data-dropped')).toBe('true');
    expect(autoId('page-1')!.hasAttribute('data-dropped')).toBeFalse();
    expect(autoId('errors')?.textContent).toContain('1 nhãn lỗi, sẽ bị bỏ qua khi in');
    expect(summary()).toBe('2 nhãn · 2 trang');
    expect(printTitle()).toBe('In 2 nhãn');

    // A new run renders the labels again: the failure is reported again, once.
    fixture.componentInstance.copies.set(2);
    update();
    await fixture.whenStable();
    update();
    expect(fixture.componentInstance.errors.length).toBe(3);
    expect(fixture.componentInstance.errors.slice(1)).toEqual([
      { index: 1, message: 'Mã không hợp lệ' },
      { index: 1, message: 'Mã không hợp lệ' },
    ]);
    expect(autoId('errors')?.textContent).toContain('2 nhãn lỗi');
    expect(summary()).toBe('4 nhãn · 4 trang');
  });

  it('locks printing when every label failed', async () => {
    fixture.componentInstance.items.set(skus(2, [0, 1]));
    update();
    await fixture.whenStable();
    update();
    expect(query<HTMLButtonElement>('[data-autoid="components-print-sheet-skus-print"] button')!.disabled).toBeTrue();
    expect(autoId('reason')).not.toBeNull();
    expect(summary()).toBe('0 nhãn · 0 trang');
  });
});
