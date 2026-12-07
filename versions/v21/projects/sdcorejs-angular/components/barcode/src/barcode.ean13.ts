/**
 * Bộ mã hoá EAN-13 (GS1 General Specifications §5.2). Nội bộ entry point: không export ra public API.
 */

/** Bảng L (số lẻ) của chữ số 0–9; R là phần bù của L, G là R đảo chiều. */
const L_CODES = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const R_CODES = L_CODES.map(code => [...code].map(bit => (bit === '1' ? '0' : '1')).join(''));
const G_CODES = R_CODES.map(code => [...code].reverse().join(''));

/** Chữ số đầu chọn bảng L/G cho 6 chữ số nửa trái; nó không có vạch riêng. */
const LEFT_PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

const START_GUARD = '101';
const CENTER_GUARD = '01010';
const END_GUARD = '101';

/** Số module của mã, không gồm vùng trống. */
export const EAN13_MODULES = 95;
/** Vùng trống tối thiểu (GS1): trái 11, phải 7 module. */
export const EAN13_QUIET_LEFT = 11;
export const EAN13_QUIET_RIGHT = 7;
/** Khoảng module của ba guard bar (đầu, giữa, cuối), `[from, to)`. */
export const EAN13_GUARDS: readonly (readonly [number, number])[] = [
  [0, 3],
  [45, 50],
  [92, 95],
];

export type Ean13Result =
  | {
      readonly ok: true;
      /** 13 chữ số, đã gồm số kiểm. */
      readonly digits: string;
      /** 95 module; `'1'` = module tối. */
      readonly modules: string;
    }
  | { readonly ok: false; readonly reason: 'charset' | 'length' }
  | { readonly ok: false; readonly reason: 'checksum'; readonly expected: number };

/** Số kiểm của 12 chữ số đầu: trọng số 1, 3 xen kẽ từ trái. */
export function ean13CheckDigit(twelveDigits: string): number {
  let sum = 0;
  for (let index = 0; index < 12; index++) sum += Number(twelveDigits[index]) * (index % 2 === 0 ? 1 : 3);
  return (10 - (sum % 10)) % 10;
}

/**
 * 12 chữ số → tự thêm số kiểm. 13 chữ số → kiểm số kiểm. Có ký tự không phải chữ số ASCII → `charset`; độ dài khác →
 * `length`. Không trim hay sửa dữ liệu.
 */
export function encodeEan13(value: string): Ean13Result {
  if (!/^[0-9]*$/.test(value)) return { ok: false, reason: 'charset' };
  if (value.length !== 12 && value.length !== 13) return { ok: false, reason: 'length' };
  const expected = ean13CheckDigit(value);
  if (value.length === 13 && Number(value[12]) !== expected) return { ok: false, reason: 'checksum', expected };

  const digits = value.slice(0, 12) + expected;
  const parity = LEFT_PARITY[Number(digits[0])];
  let modules = START_GUARD;
  for (let index = 1; index <= 6; index++) {
    const digit = Number(digits[index]);
    modules += parity[index - 1] === 'L' ? L_CODES[digit] : G_CODES[digit];
  }
  modules += CENTER_GUARD;
  for (let index = 7; index <= 12; index++) modules += R_CODES[Number(digits[index])];
  modules += END_GUARD;
  return { ok: true, digits, modules };
}
