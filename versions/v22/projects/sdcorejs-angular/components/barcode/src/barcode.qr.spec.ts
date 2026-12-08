import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SdBarcode } from './barcode.component';
import {
  SD_BARCODE_ENCODER,
  type SdBarcodeEncoder,
  type SdBarcodeError,
  type SdBarcodeMatrix,
  type SdBarcodeQrErrorCorrection,
} from './barcode.model';

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdBarcode],
  template: `
    <span class="error-count">{{ errors.length }}</span>
    <sd-barcode
      format="qr_code"
      [value]="value"
      [showText]="showText"
      [errorCorrection]="errorCorrection"
      (sdError)="errors.push($event)"></sd-barcode>
  `,
})
class HostComponent {
  value: string | null = 'LOC-A-01';
  showText = false;
  errorCorrection: SdBarcodeQrErrorCorrection = 'M';
  errors: SdBarcodeError[] = [];
}

/** Ma trận giả n×n: module tối theo một mẫu cố định, đủ để đọc lại path. */
const matrix = (rows: number, columns = rows): SdBarcodeMatrix =>
  Array.from({ length: rows }, (_, y) => Array.from({ length: columns }, (_, x) => (x + y) % 3 === 0 || y === 0));

describe('SdBarcode · QR', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  const root = (): HTMLElement => fixture.nativeElement.querySelector('sd-barcode');
  const svg = (): SVGSVGElement | null => root().querySelector('svg');
  const errorText = (): string | undefined => root().querySelector('.sd-barcode__error')?.textContent?.trim();

  function create(encoder?: SdBarcodeEncoder, patch: Partial<HostComponent> = {}): void {
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: encoder ? [{ provide: SD_BARCODE_ENCODER, useValue: encoder }] : [],
    });
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    Object.assign(host, patch);
    fixture.detectChanges();
  }

  function update(patch: Partial<HostComponent>): void {
    Object.assign(host, patch);
    fixture.detectChanges();
  }

  it('[BC-U-12] shows "no QR encoder" without throwing when no SD_BARCODE_ENCODER is provided', () => {
    expect(() => create()).not.toThrow();
    fixture.detectChanges();
    fixture.detectChanges();

    expect(svg()).toBeNull();
    expect(errorText()).toBe('Chưa cấu hình bộ mã QR');
    expect(host.errors).toEqual([{ value: 'LOC-A-01', format: 'qr_code', reason: 'no-encoder', message: 'Chưa cấu hình bộ mã QR' }]);
  });

  it('[BC-U-12] draws nothing for an empty value even without an encoder', () => {
    create(undefined, { value: '' });
    expect(root().children).toHaveSize(0);
    expect(host.errors).toEqual([]);
  });

  it('[BC-U-13] calls the encoder with qr_code + M, adds a 4-module quiet zone, and calls it again for a new errorCorrection', () => {
    const encoder = jasmine.createSpyObj<SdBarcodeEncoder>('encoder', ['encode']);
    encoder.encode.and.returnValue(matrix(21));
    create(encoder);
    for (let run = 0; run < 5; run++) fixture.detectChanges();

    expect(encoder.encode).toHaveBeenCalledOnceWith('LOC-A-01', { format: 'qr_code', errorCorrection: 'M' });
    expect(svg()?.getAttribute('viewBox')).toBe('0 0 29 29');
    expect(svg()?.getAttribute('width')).toBe('14.5mm');
    expect(svg()?.getAttribute('height')).toBe('14.5mm');
    expect(svg()?.getAttribute('aria-label')).toBe('Mã vạch QR: LOC-A-01');
    expect(root().querySelectorAll('path')).toHaveSize(1);
    // Hàng đầu toàn module tối: một đoạn 21 module, bắt đầu sau vùng trống 4.
    expect(root().querySelector('path')?.getAttribute('d')?.startsWith('M4 4h21v1h-21z')).toBeTrue();

    update({ errorCorrection: 'H' });
    expect(encoder.encode).toHaveBeenCalledTimes(2);
    expect(encoder.encode.calls.mostRecent().args).toEqual(['LOC-A-01', { format: 'qr_code', errorCorrection: 'H' }]);
    expect(host.errors).toEqual([]);
  });

  it('puts the human-readable text under the code without changing its width, wrapping long values', () => {
    const encoder: SdBarcodeEncoder = { encode: () => matrix(21) };
    create(encoder, { showText: true });
    const [x, y, width, height] = (svg()?.getAttribute('viewBox') ?? '').split(' ').map(Number);
    expect([x, y, width]).toEqual([0, 0, 29]);
    expect(height).toBeGreaterThan(29);
    expect(Array.from(root().querySelectorAll('text')).map(text => text.textContent)).toEqual(['LOC-A-01']);

    update({ value: 'https://example.com/shipments/2026/0001/labels' });
    const lines = Array.from(root().querySelectorAll('text')).map(text => text.textContent ?? '');
    expect(lines).toHaveSize(3);
    expect(lines.at(-1)!.endsWith('…')).toBeTrue();
    expect(svg()?.getAttribute('viewBox')?.split(' ')[2]).toBe('29');
  });

  it('[BC-U-14] reports "encoder" when the encoder throws', () => {
    create({
      encode: () => {
        throw new Error('data too long');
      },
    });
    expect(errorText()).toBe('Không tạo được mã QR từ dữ liệu này');
    expect(host.errors.map(error => error.reason)).toEqual(['encoder']);
  });

  for (const [name, result] of [
    ['an empty matrix', []],
    ['a 21×20 matrix', matrix(21, 20)],
  ] as const) {
    it(`[BC-U-14] reports "encoder" and warns in dev mode for ${name}`, () => {
      const warn = spyOn(console, 'warn');
      create({ encode: () => result });
      expect(errorText()).toBe('Không tạo được mã QR từ dữ liệu này');
      expect(host.errors.map(error => error.reason)).toEqual(['encoder']);
      expect(warn).toHaveBeenCalledWith(jasmine.stringContaining('[sd-barcode]'), result);
    });
  }
});
