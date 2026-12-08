import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  isDevMode,
  output,
  untracked,
} from '@angular/core';
import { I18nService, type I18nParams } from '@sdcorejs/angular/i18n';
import {
  BARCODE_DEFAULT_MODULE_WIDTH,
  BARCODE_FORMAT_NAME,
  BARCODE_LINEAR_ENCODERS,
  type BarcodeDrawing,
  drawLinear,
  drawMatrix,
  isSquareMatrix,
} from './barcode.layout';
import {
  SD_BARCODE_ENCODER,
  type SdBarcodeError,
  type SdBarcodeErrorReason,
  type SdBarcodeFormat,
  type SdBarcodeMatrix,
  type SdBarcodeQrErrorCorrection,
} from './barcode.model';

const FORMATS: readonly SdBarcodeFormat[] = ['code_128', 'ean_13', 'qr_code'];
const ERROR_CORRECTIONS: readonly SdBarcodeQrErrorCorrection[] = ['L', 'M', 'Q', 'H'];
const DEFAULT_HEIGHT = 48;

/** Kết quả mã hoá, chưa có kích thước. */
type BarcodeSymbol =
  | { readonly kind: 'empty' }
  | {
      readonly kind: 'error';
      readonly value: string;
      readonly format: SdBarcodeFormat;
      readonly reason: SdBarcodeErrorReason;
      readonly key: string;
      readonly params?: I18nParams;
    }
  | { readonly kind: 'linear'; readonly format: 'code_128' | 'ean_13'; readonly data: string; readonly modules: string }
  | { readonly kind: 'matrix'; readonly data: string; readonly matrix: SdBarcodeMatrix };

const KEY = 'core.component.barcode';

/** Số dương hữu hạn, ngược lại `null` (dùng mặc định). */
function positive(value: unknown): number | null {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  return typeof number === 'number' && Number.isFinite(number) && number > 0 ? number : null;
}

/**
 * Mã Code 128, EAN-13 hoặc QR dạng SVG đen trên trắng, đúng kích thước khi in (`moduleWidth` mm mỗi module).
 *
 * Code 128 và EAN-13 mã hoá sẵn trong Core UI. QR cần ứng dụng cung cấp `SD_BARCODE_ENCODER`.
 */
@Component({
  selector: 'sd-barcode',
  standalone: true,
  templateUrl: './barcode.component.html',
  styleUrl: './barcode.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'sd-barcode',
    '[attr.data-autoid]': "autoId() ? 'components-barcode-' + autoId() : null",
  },
})
export class SdBarcode {
  /** Dữ liệu cần mã hoá. Không tự trim hay sửa. `null`, `undefined`, `''` thì không vẽ gì. */
  readonly value = input<string | null | undefined>();
  readonly format = input<SdBarcodeFormat, SdBarcodeFormat | null | undefined>('code_128', {
    transform: value => (value && FORMATS.includes(value) ? value : 'code_128'),
  });
  /** Chiều cao vạch 1D, px (1px = 1/96 in khi in). QR bỏ qua. */
  readonly height = input<number, number | string | null | undefined>(DEFAULT_HEIGHT, {
    transform: value => positive(value) ?? DEFAULT_HEIGHT,
  });
  /** Bề ngang một module, mm. Bỏ trống: 0,25 (Code 128), 0,33 (EAN-13), 0,5 (QR). */
  readonly moduleWidth = input<number | null, number | string | null | undefined>(null, { transform: positive });
  readonly showText = input(true, { transform: booleanAttribute });
  /** Mức sửa lỗi QR, chuyển nguyên cho encoder. Định dạng khác bỏ qua. */
  readonly errorCorrection = input<SdBarcodeQrErrorCorrection, SdBarcodeQrErrorCorrection | null | undefined>('M', {
    transform: value => (value && ERROR_CORRECTIONS.includes(value) ? value : 'M'),
  });
  /** Thay nhãn mặc định "Mã vạch {format}: {value}" của SVG. */
  readonly ariaLabel = input<string | null | undefined>();
  readonly autoId = input<string | null | undefined>();

  /** Một lần cho mỗi cặp (`value`, `format`) lỗi; không phát lại khi chỉ render lại. */
  readonly sdError = output<SdBarcodeError>();

  readonly #encoder = inject(SD_BARCODE_ENCODER, { optional: true });
  readonly #i18n = inject(I18nService);
  #emittedError: string | null = null;

  // why: chỉ phụ thuộc (`value`, `format`, và `errorCorrection` khi là QR); kích thước nằm ở `drawing` nên đổi
  // `moduleWidth`/`height`/`showText` không mã hoá lại, và change detection vì lý do khác không chạm tới đây.
  readonly #symbol = computed<BarcodeSymbol>(() => {
    const value = this.value();
    if (value === null || value === undefined || value === '') return { kind: 'empty' };
    const format = this.format();
    if (format === 'qr_code') return this.#encodeMatrix(value);

    const result = BARCODE_LINEAR_ENCODERS[format](value);
    if (result.ok) {
      return { kind: 'linear', format, data: 'digits' in result ? result.digits : value, modules: result.modules };
    }
    if (result.reason === 'checksum') {
      return {
        kind: 'error',
        value,
        format,
        reason: 'checksum',
        key: `${KEY}.error.checksum`,
        params: { value, expected: result.expected },
      };
    }
    if (format === 'ean_13') return { kind: 'error', value, format, reason: result.reason, key: `${KEY}.error.ean`, params: { value } };
    return {
      kind: 'error',
      value,
      format,
      reason: result.reason,
      key: `${KEY}.error.charset`,
      params: { value, format: BARCODE_FORMAT_NAME[format] },
    };
  });

  protected readonly drawing = computed<BarcodeDrawing | null>(() => {
    const symbol = this.#symbol();
    if (symbol.kind !== 'linear' && symbol.kind !== 'matrix') return null;
    const format = symbol.kind === 'matrix' ? 'qr_code' : symbol.format;
    const moduleWidth = this.moduleWidth() ?? BARCODE_DEFAULT_MODULE_WIDTH[format];
    return symbol.kind === 'matrix'
      ? drawMatrix(symbol.data, symbol.matrix, moduleWidth, this.showText())
      : drawLinear(symbol.format, symbol.data, symbol.modules, moduleWidth, this.height(), this.showText());
  });

  protected readonly error = computed<SdBarcodeError | null>(() => {
    const symbol = this.#symbol();
    if (symbol.kind !== 'error') return null;
    return { value: symbol.value, format: symbol.format, reason: symbol.reason, message: this.#i18n.t(symbol.key, symbol.params) };
  });

  protected readonly label = computed(() => {
    const custom = this.ariaLabel();
    if (custom) return custom;
    const symbol = this.#symbol();
    if (symbol.kind !== 'linear' && symbol.kind !== 'matrix') return null;
    return this.#i18n.t(`${KEY}.aria`, { format: BARCODE_FORMAT_NAME[this.format()], value: symbol.data });
  });

  constructor() {
    effect(() => {
      const error = this.error();
      if (!error) {
        this.#emittedError = null;
        return;
      }
      // why: catalog i18n nạp lười trả '' cho tới khi sẵn sàng; chờ có câu rồi mới phát để payload giống chữ trên màn.
      if (!error.message) return;
      const key = `${error.format}\u0000${error.value}`;
      if (key === this.#emittedError) return;
      this.#emittedError = key;
      untracked(() => this.sdError.emit(error));
    });
  }

  #encodeMatrix(value: string): BarcodeSymbol {
    const fail = (reason: 'no-encoder' | 'encoder'): BarcodeSymbol =>
      reason === 'no-encoder'
        ? { kind: 'error', value, format: 'qr_code', reason, key: `${KEY}.error.no-qr-encoder` }
        : { kind: 'error', value, format: 'qr_code', reason, key: `${KEY}.error.encoder`, params: { format: BARCODE_FORMAT_NAME.qr_code } };
    const encoder = this.#encoder;
    if (!encoder) return fail('no-encoder');
    const errorCorrection = this.errorCorrection();
    let matrix: SdBarcodeMatrix;
    try {
      // why: encoder là code ứng dụng; không để nó đọc signal mà vô tình thành phụ thuộc của computed.
      matrix = untracked(() => encoder.encode(value, { format: 'qr_code', errorCorrection }));
    } catch {
      return fail('encoder');
    }
    if (!isSquareMatrix(matrix)) {
      if (isDevMode()) console.warn('[sd-barcode] SD_BARCODE_ENCODER returned an empty or non-square matrix.', matrix);
      return fail('encoder');
    }
    return { kind: 'matrix', data: value, matrix };
  }
}
