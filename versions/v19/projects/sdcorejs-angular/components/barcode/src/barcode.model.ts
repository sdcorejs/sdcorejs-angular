import { InjectionToken } from '@angular/core';

/**
 * Định dạng mã. Cùng chuỗi với định dạng của W3C `BarcodeDetector` và `SdScanFormat` của `sd-scan-input`, nên giá trị
 * quét được truyền thẳng vào `[format]` khi in lại.
 */
export type SdBarcodeFormat = 'code_128' | 'ean_13' | 'qr_code';

/** Mức sửa lỗi của QR (ISO/IEC 18004): L 7%, M 15%, Q 25%, H 30%. */
export type SdBarcodeQrErrorCorrection = 'L' | 'M' | 'Q' | 'H';

/**
 * - `length`: EAN-13 không có 12 hoặc 13 chữ số.
 * - `charset`: ký tự ngoài bảng mã (Code 128: ngoài ASCII 32–126; EAN-13: không phải chữ số).
 * - `checksum`: EAN-13 13 chữ số có số kiểm sai.
 * - `no-encoder`: QR mà ứng dụng chưa cung cấp `SD_BARCODE_ENCODER`.
 * - `encoder`: encoder QR ném lỗi hoặc trả ma trận rỗng / không vuông.
 */
export type SdBarcodeErrorReason = 'length' | 'charset' | 'checksum' | 'no-encoder' | 'encoder';

/** Payload của `sdError`. */
export interface SdBarcodeError {
  /** Giá trị nhận được, giữ nguyên (không trim). */
  readonly value: string;
  readonly format: SdBarcodeFormat;
  readonly reason: SdBarcodeErrorReason;
  /** Câu lỗi đã dịch, giống chữ hiện trên màn. */
  readonly message: string;
}

/** Ma trận theo hàng; `true` = module tối. Không gồm vùng trống: `sd-barcode` tự thêm 4 module mỗi cạnh. */
export type SdBarcodeMatrix = readonly (readonly boolean[])[];

export interface SdBarcodeEncodeOptions {
  readonly format: 'qr_code';
  readonly errorCorrection: SdBarcodeQrErrorCorrection;
}

/** Bộ mã hoá ma trận do ứng dụng cung cấp (thường bọc một thư viện QR ứng dụng tự cài). */
export interface SdBarcodeEncoder {
  /** Đồng bộ để bản in không phải chờ. Ném lỗi khi không mã hoá được (dữ liệu quá dài…). */
  encode(value: string, options: SdBarcodeEncodeOptions): SdBarcodeMatrix;
}

/**
 * Encoder cho `format="qr_code"`. Core UI không bundle thuật toán QR: ứng dụng tự chọn thư viện và cung cấp token này,
 * giống chính sách chart engine. Không cung cấp thì `sd-barcode` hiện lỗi `no-encoder`.
 */
export const SD_BARCODE_ENCODER = new InjectionToken<SdBarcodeEncoder>('SD_BARCODE_ENCODER');
