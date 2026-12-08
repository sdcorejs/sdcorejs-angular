import { TestBed } from '@angular/core/testing';
import { BarcodeDemoComponent } from './barcode-demo.component';
import { QR_FIXTURE_ENCODER, QR_FIXTURE_VALUE } from './examples/qr-fixture';

describe('BarcodeDemoComponent', () => {
  it('renders the five sections: Code 128, EAN-13, QR fixture, data errors and print sizes', async () => {
    await TestBed.configureTestingModule({ imports: [BarcodeDemoComponent] }).compileComponents();
    const fixture = TestBed.createComponent(BarcodeDemoComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const code = (autoId: string): Element | null => element.querySelector(`[data-autoid="components-barcode-${autoId}"]`);
    expect(element.querySelectorAll('demo-section')).toHaveSize(5);

    for (let index = 0; index < 4; index++) {
      expect(code(`code128-${index}`)?.querySelector('svg[role="img"]'))
        .withContext(`code128-${index}`)
        .not.toBeNull();
    }
    expect(code('code128-0')?.querySelector('svg')?.getAttribute('width')).toBe('33mm');
    expect(code('ean-12')?.querySelector('svg')?.getAttribute('width')).toBe('37.29mm');
    expect(code('qr')?.querySelector('svg')?.getAttribute('viewBox')?.startsWith('0 0 29 ')).toBeTrue();
    expect(code('print-qr')?.querySelector('svg')?.getAttribute('width')).toBe('14.5mm');

    expect(
      ['error-length', 'error-checksum', 'error-charset', 'error-no-encoder'].map(id =>
        code(id)?.querySelector('.sd-barcode__error')?.getAttribute('data-reason')
      )
    ).toEqual(['length', 'checksum', 'charset', 'no-encoder']);
    expect(element.querySelector('[data-error-log]')?.textContent).toContain('sdError: 4 · length, checksum, charset, no-encoder');
  });

  it('keeps the fake QR encoder to its fixture', () => {
    const matrix = QR_FIXTURE_ENCODER.encode(QR_FIXTURE_VALUE, { format: 'qr_code', errorCorrection: 'M' });
    expect(matrix).toHaveSize(21);
    expect(matrix.every(row => row.length === 21)).toBeTrue();
    // Ba finder pattern 7 × 7 ở góc trên trái, trên phải, dưới trái.
    expect(matrix[0].slice(0, 7).every(Boolean)).toBeTrue();
    expect(matrix[0].slice(14).every(Boolean)).toBeTrue();
    expect(matrix[20].slice(0, 7).every(Boolean)).toBeTrue();
    expect(() => QR_FIXTURE_ENCODER.encode('OTHER', { format: 'qr_code', errorCorrection: 'M' })).toThrow();
    expect(() => QR_FIXTURE_ENCODER.encode(QR_FIXTURE_VALUE, { format: 'qr_code', errorCorrection: 'H' })).toThrow();
  });
});
