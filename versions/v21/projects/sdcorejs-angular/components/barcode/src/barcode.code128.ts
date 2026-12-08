/**
 * Bộ mã hoá Code 128 (ISO/IEC 15417), giới hạn ở set B (ASCII 32–126) và set C (cặp chữ số). Set A (ký tự điều khiển)
 * và FNC1/GS1-128 ngoài phạm vi.
 *
 * Nội bộ entry point: không export ra public API.
 */

/**
 * Độ rộng 6 phần tử (vạch, khoảng, vạch, khoảng, vạch, khoảng) của giá trị 0–105; mỗi ký hiệu 11 module.
 * Đối chiếu bảng ký hiệu ISO/IEC 15417 (bản chép trên trang Wikipedia "Code 128", oldid 1380899430) trong spec.
 */
export const CODE128_PATTERNS: readonly string[] = (
  '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 ' +
  '221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 ' +
  '221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 ' +
  '212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 ' +
  '231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 ' +
  '231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 ' +
  '314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 ' +
  '112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 ' +
  '111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 ' +
  '214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 ' +
  '114131 311141 411131 211412 211214 211232'
).split(' ');

/** Ký hiệu stop: 7 phần tử, 13 module (gồm vạch kết 2 module). */
export const CODE128_STOP_PATTERN = '2331112';

export const CODE128_CODE_C = 99;
export const CODE128_CODE_B = 100;
export const CODE128_START_B = 104;
export const CODE128_START_C = 105;
/** Vùng trống tối thiểu mỗi bên, theo module. */
export const CODE128_QUIET_ZONE = 10;

export type Code128Result =
  | {
      readonly ok: true;
      /** Start + ký hiệu dữ liệu (kể cả Code B / Code C), chưa gồm số kiểm và stop. */
      readonly symbols: readonly number[];
      readonly checksum: number;
      /** Vạch của cả mã (start → stop, không gồm vùng trống); `'1'` = module tối. */
      readonly modules: string;
    }
  | { readonly ok: false; readonly reason: 'charset' };

const isDigit = (code: number): boolean => code >= 48 && code <= 57;

/** Số chữ số liên tiếp bắt đầu từ `from`. */
function digitRun(value: string, from: number): number {
  let index = from;
  while (index < value.length && isDigit(value.charCodeAt(index))) index++;
  return index - from;
}

/** Mở rộng chuỗi độ rộng thành module, phần tử đầu là vạch. */
function widthsToModules(widths: string): string {
  let modules = '';
  for (let index = 0; index < widths.length; index++) {
    modules += (index % 2 === 0 ? '1' : '0').repeat(Number(widths[index]));
  }
  return modules;
}

/**
 * Mã hoá `value` với ít ký hiệu nhất theo phụ lục E của ISO/IEC 15417, giới hạn ở B/C:
 * - bắt đầu C khi chuỗi chỉ có 2 chữ số hoặc mở đầu bằng ≥ 4 chữ số, ngược lại bắt đầu B;
 * - bắt đầu C với số chữ số đầu lẻ: chèn Code B trước chữ số cuối của đoạn;
 * - đang ở B gặp ≥ 4 chữ số liên tiếp: chèn Code C (số chẵn: trước chữ số đầu; số lẻ: sau chữ số đầu);
 * - đang ở C gặp ký tự không phải cặp chữ số: chèn Code B.
 *
 * Ký tự ngoài ASCII 32–126 (chữ có dấu, tab, xuống dòng) trả `reason: 'charset'`. Không trim hay sửa dữ liệu.
 */
export function encodeCode128(value: string): Code128Result {
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index);
    if (code < 32 || code > 126) return { ok: false, reason: 'charset' };
  }

  const lead = digitRun(value, 0);
  let setC = (lead === 2 && value.length === 2) || lead >= 4;
  const symbols: number[] = [setC ? CODE128_START_C : CODE128_START_B];
  let index = 0;
  while (index < value.length) {
    const run = digitRun(value, index);
    if (setC) {
      if (run >= 2) {
        symbols.push(Number(value.slice(index, index + 2)));
        index += 2;
      } else {
        symbols.push(CODE128_CODE_B);
        setC = false;
      }
      continue;
    }
    if (run >= 4) {
      if (run % 2 === 1) {
        symbols.push(value.charCodeAt(index) - 32);
        index++;
      }
      symbols.push(CODE128_CODE_C);
      setC = true;
      continue;
    }
    symbols.push(value.charCodeAt(index) - 32);
    index++;
  }

  let sum = symbols[0];
  for (let position = 1; position < symbols.length; position++) sum += position * symbols[position];
  const checksum = sum % 103;

  let modules = '';
  for (const symbol of [...symbols, checksum]) modules += widthsToModules(CODE128_PATTERNS[symbol]);
  modules += widthsToModules(CODE128_STOP_PATTERN);
  return { ok: true, symbols, checksum, modules };
}
