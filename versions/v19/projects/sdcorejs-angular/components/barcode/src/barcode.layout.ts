/**
 * Hình học SVG của `sd-barcode`: hàm thuần, không đo DOM. Đơn vị `viewBox` là module (cả hai trục, để chữ không bị
 * kéo méo); `width`/`height` theo mm. Nội bộ entry point: không export ra public API.
 */
import { CODE128_QUIET_ZONE, encodeCode128 } from './barcode.code128';
import { EAN13_GUARDS, EAN13_QUIET_LEFT, EAN13_QUIET_RIGHT, encodeEan13 } from './barcode.ean13';
import type { SdBarcodeFormat, SdBarcodeMatrix } from './barcode.model';

/** Bộ mã hoá 1D theo định dạng. Gọi qua object (không gọi hàm trực tiếp) để spec đếm được số lần mã hoá. */
export const BARCODE_LINEAR_ENCODERS = { code_128: encodeCode128, ean_13: encodeEan13 };

/** `moduleWidth` mặc định (mm): 2 điểm ở máy in nhiệt 203 dpi; kích thước danh nghĩa GS1; module QR. */
export const BARCODE_DEFAULT_MODULE_WIDTH: Readonly<Record<SdBarcodeFormat, number>> = {
  code_128: 0.25,
  ean_13: 0.33,
  qr_code: 0.5,
};

/** Tên riêng của định dạng trong câu chữ; không dịch. */
export const BARCODE_FORMAT_NAME: Readonly<Record<SdBarcodeFormat, string>> = {
  code_128: 'Code 128',
  ean_13: 'EAN-13',
  qr_code: 'QR',
};

/** Vùng trống QR mỗi cạnh (ISO/IEC 18004). */
export const QR_QUIET_ZONE = 4;

/** CSS px là đơn vị tuyệt đối khi in: 1px = 1/96 in. */
const MM_PER_PX = 25.4 / 96;
/** Bề ngang một ký tự của font monospace, theo em (Courier New, Liberation Mono: 0,6; Consolas: 0,55). */
const CHAR_ADVANCE = 0.6;
/** Cỡ chữ người đọc, theo module. */
const FONT_SIZE: Readonly<Record<SdBarcodeFormat, number>> = { code_128: 10, ean_13: 9, qr_code: 5 };
/** Guard bar EAN-13 dài hơn vạch dữ liệu 5 module. */
const EAN13_GUARD_EXTENSION = 5;
/** Chữ người đọc của QR xuống dòng theo bề ngang mã, tối đa số dòng này; phần dư thành "…". */
const QR_MAX_TEXT_LINES = 3;

export interface BarcodeText {
  readonly x: number;
  readonly y: number;
  readonly anchor: 'start' | 'middle' | 'end';
  readonly content: string;
}

export interface BarcodeDrawing {
  readonly viewBox: string;
  /** Kích thước in, vd `33mm`. */
  readonly width: string;
  readonly height: string;
  /** Mọi module tối trong một `<path>`. */
  readonly path: string;
  readonly fontSize: number;
  readonly texts: readonly BarcodeText[];
}

/** Làm tròn 3 chữ số thập phân để thuộc tính SVG không mang đuôi dấu phẩy động (113 × 0,33 = 37,290000000000006). */
const round = (value: number): number => Math.round(value * 1000) / 1000;

function drawing(
  widthModules: number,
  heightModules: number,
  moduleWidth: number,
  path: string,
  fontSize: number,
  texts: BarcodeText[]
): BarcodeDrawing {
  return {
    viewBox: `0 0 ${round(widthModules)} ${round(heightModules)}`,
    width: `${round(widthModules * moduleWidth)}mm`,
    height: `${round(heightModules * moduleWidth)}mm`,
    path,
    fontSize: round(fontSize),
    texts,
  };
}

/** Vạch 1D: mỗi đoạn module tối liền nhau là một hình chữ nhật trong cùng một path. */
export function drawLinear(
  format: 'code_128' | 'ean_13',
  data: string,
  modules: string,
  moduleWidth: number,
  heightPx: number,
  showText: boolean
): BarcodeDrawing {
  const ean = format === 'ean_13';
  const quietLeft = ean ? EAN13_QUIET_LEFT : CODE128_QUIET_ZONE;
  const width = quietLeft + modules.length + (ean ? EAN13_QUIET_RIGHT : CODE128_QUIET_ZONE);
  const barHeight = (heightPx * MM_PER_PX) / moduleWidth;
  const guardHeight = barHeight + EAN13_GUARD_EXTENSION;

  let path = '';
  for (let start = 0; start < modules.length; ) {
    if (modules[start] !== '1') {
      start++;
      continue;
    }
    let end = start;
    while (end < modules.length && modules[end] === '1') end++;
    const guard = ean && EAN13_GUARDS.some(([from, to]) => start >= from && start < to);
    const length = end - start;
    path += `M${quietLeft + start} 0h${length}v${round(guard ? guardHeight : barHeight)}h-${length}z`;
    start = end;
  }

  let fontSize = FONT_SIZE[format];
  const texts: BarcodeText[] = [];
  if (showText) {
    if (ean) {
      const y = round(barHeight + fontSize);
      texts.push(
        { x: quietLeft - 1, y, anchor: 'end', content: data[0] },
        { x: quietLeft + 24, y, anchor: 'middle', content: data.slice(1, 7) },
        { x: quietLeft + 71, y, anchor: 'middle', content: data.slice(7) }
      );
    } else {
      // why: thu nhỏ đều (không nén chữ) khi chuỗi số rất dài rộng hơn mã; set C chỉ có 5,5 module mỗi chữ số.
      fontSize = Math.min(fontSize, width / (CHAR_ADVANCE * data.length));
      texts.push({ x: width / 2, y: round(barHeight + fontSize), anchor: 'middle', content: data });
    }
  }
  const height = showText ? barHeight + fontSize * 1.25 : ean ? guardHeight : barHeight;
  return drawing(width, height, moduleWidth, path, fontSize, texts);
}

/** Ma trận vuông, không rỗng. */
export function isSquareMatrix(matrix: unknown): matrix is SdBarcodeMatrix {
  if (!Array.isArray(matrix) || matrix.length === 0) return false;
  return matrix.every(row => Array.isArray(row) && row.length === matrix.length);
}

/** Chia chữ người đọc thành dòng vừa bề ngang mã; quá số dòng thì dòng cuối kết bằng "…". */
function wrap(data: string, perLine: number): string[] {
  const characters = Array.from(data);
  const lines: string[] = [];
  for (let index = 0; index < characters.length; index += perLine) lines.push(characters.slice(index, index + perLine).join(''));
  if (lines.length <= QR_MAX_TEXT_LINES) return lines;
  const kept = lines.slice(0, QR_MAX_TEXT_LINES);
  kept[QR_MAX_TEXT_LINES - 1] =
    Array.from(kept[QR_MAX_TEXT_LINES - 1])
      .slice(0, -1)
      .join('') + '…';
  return kept;
}

/** QR: mỗi đoạn module tối liền nhau của một hàng là một hình chữ nhật cao 1 module, cùng một path. */
export function drawMatrix(data: string, matrix: SdBarcodeMatrix, moduleWidth: number, showText: boolean): BarcodeDrawing {
  const size = matrix.length + 2 * QR_QUIET_ZONE;
  let path = '';
  matrix.forEach((row, y) => {
    for (let start = 0; start < row.length; ) {
      if (!row[start]) {
        start++;
        continue;
      }
      let end = start;
      while (end < row.length && row[end]) end++;
      path += `M${QR_QUIET_ZONE + start} ${QR_QUIET_ZONE + y}h${end - start}v1h-${end - start}z`;
      start = end;
    }
  });

  const fontSize = FONT_SIZE.qr_code;
  const texts: BarcodeText[] = [];
  if (showText) {
    const perLine = Math.max(1, Math.floor(size / (CHAR_ADVANCE * fontSize)));
    wrap(data, perLine).forEach((content, line) =>
      texts.push({ x: size / 2, y: round(size + fontSize * (0.8 + 1.2 * line)), anchor: 'middle', content })
    );
  }
  return drawing(size, size + fontSize * 1.2 * texts.length, moduleWidth, path, fontSize, texts);
}
