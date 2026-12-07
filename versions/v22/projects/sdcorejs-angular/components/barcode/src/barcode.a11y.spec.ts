import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import axe, { AxeResults, RunOptions } from 'axe-core';
import { SdBarcode } from './barcode.component';
import { SD_BARCODE_ENCODER } from './barcode.model';

const WCAG_21_AA_OPTIONS: RunOptions = {
  runOnly: {
    type: 'tag',
    values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
  },
};

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdBarcode],
  template: `
    <main>
      <sd-barcode value="ABC-123"></sd-barcode>
      <sd-barcode value="590123412345" format="ean_13"></sd-barcode>
      <sd-barcode value="LOC-A-01" format="qr_code"></sd-barcode>
      <sd-barcode value="VD-2026-01Đ"></sd-barcode>
      <sd-barcode value="5901234123458" format="ean_13"></sd-barcode>
    </main>
  `,
})
class HostComponent {}

function axeFailureSummary(violations: AxeResults['violations']): string {
  return violations.map(violation => `${violation.id}: ${violation.nodes.map(node => node.target.join(' ')).join(', ')}`).join('\n');
}

describe('SdBarcode · accessibility', () => {
  it('[BC-A-01] has no WCAG 2.1 A/AA axe violations for Code 128, EAN-13, QR and error blocks', async () => {
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [
        {
          provide: SD_BARCODE_ENCODER,
          useValue: { encode: () => Array.from({ length: 21 }, (_, y) => Array.from({ length: 21 }, (_, x) => (x * y) % 2 === 0)) },
        },
      ],
    });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    // TestBed gắn root của fixture vào document, nên axe đọc được style đã tính.
    const element = fixture.nativeElement as HTMLElement;
    expect(element.isConnected).toBeTrue();
    expect(element.querySelectorAll('svg[role="img"]')).toHaveSize(3);
    expect(element.querySelectorAll('.sd-barcode__error')).toHaveSize(2);
    // Không phần tử nào nhận focus.
    expect(element.querySelectorAll('[tabindex], a, button, input')).toHaveSize(0);

    const results = await axe.run(element, WCAG_21_AA_OPTIONS);
    expect(results.violations).withContext(axeFailureSummary(results.violations)).toEqual([]);
  });
});
