import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { SdBarcode, type SdBarcodeError } from '@sdcorejs/angular/components/barcode';
import { DemoPageComponent, DemoSectionComponent } from '../../../shared/demo-page.component';
import { DemoQrFixtureEncoderDirective, QR_FIXTURE_VALUE } from './examples/qr-fixture';

@Component({
  selector: 'app-barcode-demo',
  standalone: true,
  imports: [DemoPageComponent, DemoSectionComponent, SdBarcode, DemoQrFixtureEncoderDirective],
  template: `
    <demo-page
      #demoPage
      title="Barcode"
      description="SdBarcode – mã Code 128, EAN-13 và QR dạng SVG đen trên trắng, đúng kích thước khi in. Dữ liệu mẫu hư cấu.">
      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-code-128') {
        <demo-section
          heading="Code 128"
          [props]="[
            { name: 'format', value: 'code_128' },
            { name: 'moduleWidth', value: '0.25 mm' },
          ]"
          note="Set B cho chữ, set C cho cặp chữ số, tự chọn để mã ngắn nhất. Vùng trống 10 module mỗi bên.">
          <div class="codes">
            @for (value of code128Values; track value) {
              <figure>
                <sd-barcode [value]="value" [autoId]="'code128-' + $index"></sd-barcode>
                <figcaption>{{ value }}</figcaption>
              </figure>
            }
          </div>
        </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-ean-13') {
        <demo-section
          heading="EAN-13"
          [props]="[
            { name: 'format', value: 'ean_13' },
            { name: 'moduleWidth', value: '0.33 mm' },
          ]"
          note="12 chữ số thì tự thêm số kiểm; 13 chữ số thì kiểm số kiểm. Guard bar dài hơn vạch dữ liệu.">
          <div class="codes">
            <figure>
              <sd-barcode value="590123412345" format="ean_13" autoId="ean-12"></sd-barcode>
              <figcaption>590123412345 (12 số, tự thêm số kiểm)</figcaption>
            </figure>
            <figure>
              <sd-barcode value="4006381333931" format="ean_13" autoId="ean-13"></sd-barcode>
              <figcaption>4006381333931 (13 số hợp lệ)</figcaption>
            </figure>
          </div>
        </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-qr') {
        <demo-section
          heading="QR"
          [props]="[
            { name: 'format', value: 'qr_code' },
            { name: 'SD_BARCODE_ENCODER', value: 'fixture' },
          ]"
          note="Core UI không bundle thuật toán QR. Trang này dùng encoder giả trả ma trận tính sẵn cho một giá trị cố định; ứng dụng thật cung cấp SD_BARCODE_ENCODER bọc thư viện QR tự chọn.">
          <div class="codes" demoQrFixtureEncoder>
            <figure>
              <sd-barcode [value]="qrValue" format="qr_code" autoId="qr"></sd-barcode>
              <figcaption>{{ qrValue }} · mức sửa lỗi M</figcaption>
            </figure>
          </div>
        </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-loi-du-lieu') {
        <demo-section
          heading="Lỗi dữ liệu"
          [props]="[{ name: 'sdError', value: 'SdBarcodeError' }]"
          note="Dữ liệu sai hiện khối lỗi thay cho mã và phát sdError một lần cho mỗi cặp (value, format).">
          <div class="codes codes--errors">
            <sd-barcode value="89350495001" format="ean_13" autoId="error-length" (sdError)="record($event)"></sd-barcode>
            <sd-barcode value="5901234123458" format="ean_13" autoId="error-checksum" (sdError)="record($event)"></sd-barcode>
            <sd-barcode value="VD-2026-01Đ" autoId="error-charset" (sdError)="record($event)"></sd-barcode>
            <sd-barcode [value]="qrValue" format="qr_code" autoId="error-no-encoder" (sdError)="record($event)"></sd-barcode>
          </div>
          <p class="error-log" data-error-log>sdError: {{ errors().length }} · {{ reasons() }}</p>
        </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-kich-thuoc-in') {
        <demo-section
          heading="Kích thước in"
          [props]="[
            { name: 'moduleWidth', value: '0.25 / 0.33 / 0.5 mm' },
            { name: '@media print', value: 'mm' },
          ]"
          note="Trên màn hình mã co theo khung hẹp; khi in giữ đúng kích thước mm. ABC-123 ở 0,25 mm rộng 33 mm, EAN-13 ở 0,33 mm rộng 37,29 mm.">
          <div class="codes" demoQrFixtureEncoder>
            <figure>
              <sd-barcode value="ABC-123" [moduleWidth]="0.25" autoId="print-code128"></sd-barcode>
              <figcaption>Code 128 · 0,25 mm · 33 mm</figcaption>
            </figure>
            <figure>
              <sd-barcode value="590123412345" format="ean_13" [moduleWidth]="0.33" autoId="print-ean13"></sd-barcode>
              <figcaption>EAN-13 · 0,33 mm · 37,29 mm</figcaption>
            </figure>
            <figure>
              <sd-barcode [value]="qrValue" format="qr_code" [moduleWidth]="0.5" autoId="print-qr"></sd-barcode>
              <figcaption>QR 21 × 21 · 0,5 mm · 14,5 mm</figcaption>
            </figure>
          </div>
          <button type="button" class="print-button" (click)="print()">In thử</button>
        </demo-section>
      }
    </demo-page>
  `,
  styles: [
    `
      .codes {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 24px;
        max-width: 100%;
      }
      .codes--errors {
        flex-direction: column;
        gap: 12px;
      }
      figure {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
        max-width: 100%;
        margin: 0;
      }
      figcaption,
      .error-log {
        color: var(--sd-text-secondary);
        font-size: var(--sd-font-size-12, 12px);
        overflow-wrap: anywhere;
      }
      .print-button {
        margin-top: 16px;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarcodeDemoComponent {
  protected readonly code128Values = ['ABC-123', '12345678', '1234567', 'VD-2026-0141'];
  protected readonly qrValue = QR_FIXTURE_VALUE;
  protected readonly errors = signal<SdBarcodeError[]>([]);
  protected readonly reasons = (): string =>
    this.errors()
      .map(error => error.reason)
      .join(', ');

  protected record(error: SdBarcodeError): void {
    this.errors.update(errors => [...errors, error]);
  }

  protected print(): void {
    window.print();
  }
}
