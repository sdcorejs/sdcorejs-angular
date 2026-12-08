import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdBarcode } from './barcode.component';
import { BARCODE_LINEAR_ENCODERS } from './barcode.layout';
import type { SdBarcodeError, SdBarcodeFormat } from './barcode.model';

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdBarcode],
  // why: `{{ errors.length }}` đứng trước sd-barcode để dev-mode checkNoChanges bắt được nếu `sdError` phát muộn trong
  // cùng lượt change detection mà host không được kiểm lại.
  template: `
    <span class="error-count">{{ errors.length }}</span>
    <sd-barcode
      [value]="value"
      [format]="format"
      [height]="height"
      [moduleWidth]="moduleWidth"
      [showText]="showText"
      [ariaLabel]="ariaLabel"
      [autoId]="autoId"
      (sdError)="errors.push($event)"></sd-barcode>
  `,
})
class HostComponent {
  value: string | null | undefined = 'ABC-123';
  format: SdBarcodeFormat = 'code_128';
  height = 48;
  moduleWidth: number | null = null;
  showText = true;
  ariaLabel: string | null = null;
  autoId: string | null = null;
  errors: SdBarcodeError[] = [];
}

describe('SdBarcode', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  function create(patch: Partial<HostComponent> = {}): void {
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    Object.assign(host, patch);
    fixture.detectChanges();
  }

  function update(patch: Partial<HostComponent>): void {
    Object.assign(host, patch);
    fixture.detectChanges();
  }

  const root = (): HTMLElement => fixture.nativeElement.querySelector('sd-barcode');
  const svg = (): SVGSVGElement | null => root().querySelector('svg');
  const errorBlock = (): HTMLElement | null => root().querySelector('.sd-barcode__error');
  const texts = (): string[] => Array.from(root().querySelectorAll('text')).map(text => text.textContent ?? '');
  const viewBox = (): number[] => (svg()?.getAttribute('viewBox') ?? '').split(' ').map(Number);
  /** Các hình chữ nhật của path: [x, y, rộng, cao]. */
  const rects = (): number[][] =>
    [...(root().querySelector('path')?.getAttribute('d') ?? '').matchAll(/M([\d.]+) ([\d.]+)h([\d.]+)v([\d.]+)h-[\d.]+z/g)].map(match =>
      match.slice(1).map(Number)
    );

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HostComponent] });
  });

  afterEach(() => document.documentElement.removeAttribute('data-sd-theme'));

  it('[BC-C-01] labels the SVG as an image in vi and en, and ariaLabel wins', () => {
    create();
    expect(svg()?.getAttribute('role')).toBe('img');
    expect(svg()?.getAttribute('aria-label')).toBe('Mã vạch Code 128: ABC-123');

    update({ ariaLabel: 'Nhãn kiện 1' });
    expect(svg()?.getAttribute('aria-label')).toBe('Nhãn kiện 1');

    TestBed.inject(I18nService).setLanguage('en', { reload: false });
    update({ ariaLabel: null });
    expect(svg()?.getAttribute('aria-label')).toBe('Code 128 barcode: ABC-123');
  });

  it('[BC-C-02] uses module units in the viewBox: 132 for Code 128 ABC-123, 113 for EAN-13', () => {
    create();
    expect(viewBox()[0]).toBe(0);
    expect(viewBox()[2]).toBe(132);

    update({ value: '590123412345', format: 'ean_13' });
    expect(viewBox()[2]).toBe(113);
  });

  it('[BC-C-02] keeps the quiet zones: 10 + 10 modules (Code 128), 11 + 7 (EAN-13)', () => {
    create();
    let bars = rects();
    expect(bars[0][0]).toBe(10);
    expect(bars.at(-1)![0] + bars.at(-1)![2]).toBe(132 - 10);

    update({ value: '590123412345', format: 'ean_13' });
    bars = rects();
    expect(bars[0][0]).toBe(11);
    expect(bars.at(-1)![0] + bars.at(-1)![2]).toBe(113 - 7);
  });

  it('draws the EAN-13 guard bars longer than the data bars and reads the 13 digits', () => {
    create({ value: '590123412345', format: 'ean_13' });
    const bars = rects();
    const guardHeight = bars[0][3];
    const dataHeight = bars[2][3];
    expect(guardHeight).toBeGreaterThan(dataHeight);
    // Guard đầu 2 vạch + guard giữa 2 + guard cuối 2 = 6 vạch dài.
    expect(bars.filter(bar => bar[3] === guardHeight)).toHaveSize(6);
    expect(svg()?.getAttribute('aria-label')).toBe('Mã vạch EAN-13: 5901234123457');
  });

  it('[BC-C-03] shows the charset error once across re-renders, then the code once the value is valid', () => {
    create({ value: 'VD-2026-01Đ' });
    fixture.detectChanges();
    fixture.detectChanges();
    fixture.detectChanges();

    expect(svg()).toBeNull();
    expect(errorBlock()?.textContent?.trim()).toBe('"VD-2026-01Đ" có ký tự ngoài Code 128');
    expect(errorBlock()?.getAttribute('data-reason')).toBe('charset');
    expect(host.errors).toEqual([
      { value: 'VD-2026-01Đ', format: 'code_128', reason: 'charset', message: '"VD-2026-01Đ" có ký tự ngoài Code 128' },
    ]);
    expect(fixture.nativeElement.querySelector('.error-count').textContent).toBe('1');

    update({ value: 'VD-2026-0141' });
    expect(errorBlock()).toBeNull();
    expect(svg()).not.toBeNull();
    expect(host.errors).toHaveSize(1);
  });

  it('emits again for a new erroneous value, and for the same value after it was fixed', () => {
    create({ value: 'A\tB' });
    update({ value: 'é' });
    expect(host.errors.map(error => error.value)).toEqual(['A\tB', 'é']);

    update({ value: 'AB' });
    update({ value: 'é' });
    expect(host.errors.map(error => error.value)).toEqual(['A\tB', 'é', 'é']);
  });

  it('reports EAN-13 length, charset and checksum errors with their sentences', () => {
    create({ value: '89350495001', format: 'ean_13' });
    expect(errorBlock()?.textContent?.trim()).toBe('Không tạo được mã EAN-13 từ "89350495001" (cần 12–13 chữ số)');

    update({ value: '59012341234A' });
    expect(errorBlock()?.textContent?.trim()).toBe('Không tạo được mã EAN-13 từ "59012341234A" (cần 12–13 chữ số)');

    update({ value: '5901234123458' });
    expect(errorBlock()?.textContent?.trim()).toBe('Số kiểm của "5901234123458" không đúng, số đúng là 7');
    expect(host.errors.map(error => error.reason)).toEqual(['length', 'charset', 'checksum']);
  });

  it('[BC-C-04] draws nothing and reports nothing for an empty value', () => {
    for (const value of ['', null, undefined]) {
      create({ value });
      expect(svg()).withContext(String(value)).toBeNull();
      expect(errorBlock()).withContext(String(value)).toBeNull();
      expect(host.errors).withContext(String(value)).toEqual([]);
    }
  });

  it('[BC-C-05] renders human-readable text as SVG text: none when showText is false, 1 + 6 + 6 for EAN-13', () => {
    create();
    expect(texts()).toEqual(['ABC-123']);

    update({ showText: false });
    expect(root().querySelectorAll('text')).toHaveSize(0);

    update({ showText: true, value: '590123412345', format: 'ean_13' });
    expect(texts()).toEqual(['5', '901234', '123457']);
  });

  it('[BC-C-06] sizes the SVG in mm from moduleWidth: 33mm for ABC-123, 37.29mm for EAN-13', () => {
    create();
    expect(svg()?.getAttribute('width')).toBe('33mm');

    update({ moduleWidth: 0.5 });
    expect(svg()?.getAttribute('width')).toBe('66mm');

    update({ moduleWidth: null, value: '590123412345', format: 'ean_13' });
    expect(svg()?.getAttribute('width')).toBe('37.29mm');
  });

  it('keeps the bar height in CSS px: 48px = 12.7mm of bars', () => {
    create({ showText: false });
    // 48px × 25,4 / 96 = 12,7 mm; không có chữ thì SVG chỉ có vạch.
    expect(svg()?.getAttribute('height')).toBe('12.7mm');

    update({ height: 96 });
    expect(svg()?.getAttribute('height')).toBe('25.4mm');
  });

  it('[BC-C-07] keeps black bars on white in the dark theme', () => {
    document.documentElement.setAttribute('data-sd-theme', 'dark');
    create();
    expect(getComputedStyle(root().querySelector('path')!).fill).toBe('rgb(0, 0, 0)');
    expect(getComputedStyle(root().querySelector('text')!).fill).toBe('rgb(0, 0, 0)');
    expect(getComputedStyle(svg()!).backgroundColor).toBe('rgb(255, 255, 255)');
  });

  it('[BC-C-08] does not re-encode when change detection runs without input changes; one path per code', () => {
    const encode = spyOn(BARCODE_LINEAR_ENCODERS, 'code_128').and.callThrough();
    create();
    for (let run = 0; run < 5; run++) fixture.detectChanges();
    expect(encode).toHaveBeenCalledTimes(1);
    expect(root().querySelectorAll('path')).toHaveSize(1);
    expect(root().querySelectorAll('rect')).toHaveSize(0);

    update({ moduleWidth: 0.3, height: 60, showText: false });
    expect(encode).withContext('size changes only lay the code out again').toHaveBeenCalledTimes(1);
  });

  it('marks the host with data-autoid only when autoId is set', () => {
    create();
    expect(root().hasAttribute('data-autoid')).toBeFalse();
    update({ autoId: 'parcel' });
    expect(root().getAttribute('data-autoid')).toBe('components-barcode-parcel');
  });

  it('falls back to the defaults for invalid sizes', () => {
    create({ moduleWidth: -1, height: 0 });
    expect(svg()?.getAttribute('width')).toBe('33mm');
    update({ showText: false });
    expect(svg()?.getAttribute('height')).toBe('12.7mm');
  });
});
