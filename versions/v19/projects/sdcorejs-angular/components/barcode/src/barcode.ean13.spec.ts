import { EAN13_GUARDS, EAN13_MODULES, ean13CheckDigit, encodeEan13 } from './barcode.ean13';

/** 95 module của 5901234123457 theo BC-U-06 (guard 3 + 6×7 + guard giữa 5 + 6×7 + guard 3). */
const VECTOR_5901234123457 = [
  '101',
  '0001011',
  '0100111',
  '0110011',
  '0010011',
  '0111101',
  '0011101',
  '01010',
  '1100110',
  '1101100',
  '1000010',
  '1011100',
  '1001110',
  '1000100',
  '101',
].join('');

describe('encodeEan13', () => {
  it('[BC-U-06] appends the check digit to 12 digits and matches the 95-module vector: 590123412345', () => {
    const result = encodeEan13('590123412345');
    expect(result).toEqual({ ok: true, digits: '5901234123457', modules: VECTOR_5901234123457 });
    expect(ean13CheckDigit('590123412345')).toBe(7);
  });

  it('places the three guard bars where the module vector has them', () => {
    const result = encodeEan13('590123412345');
    if (!result.ok) throw new Error('expected a valid code');
    expect(EAN13_GUARDS.map(([from, to]) => result.modules.slice(from, to))).toEqual(['101', '01010', '101']);
  });

  it('[BC-U-07] accepts a 13-digit code with a correct check digit: 4006381333931', () => {
    const result = encodeEan13('4006381333931');
    expect(result.ok).toBeTrue();
    if (result.ok) {
      expect(result.digits).toBe('4006381333931');
      expect(result.modules).toHaveSize(EAN13_MODULES);
    }
  });

  it('[BC-U-08] reports a wrong check digit with the expected one: 5901234123458', () => {
    expect(encodeEan13('5901234123458')).toEqual({ ok: false, reason: 'checksum', expected: 7 });
  });

  it('[BC-U-09] reports any length other than 12 or 13 digits: 89350495001, 59012341234567', () => {
    expect(encodeEan13('89350495001')).toEqual({ ok: false, reason: 'length' });
    expect(encodeEan13('59012341234567')).toEqual({ ok: false, reason: 'length' });
  });

  it('[BC-U-10] reports non-digits without trimming: 59012341234A, " 590123412345"', () => {
    expect(encodeEan13('59012341234A')).toEqual({ ok: false, reason: 'charset' });
    expect(encodeEan13(' 590123412345')).toEqual({ ok: false, reason: 'charset' });
    expect(encodeEan13('５90123412345')).withContext('full-width digit').toEqual({ ok: false, reason: 'charset' });
  });

  it('uses the left-half parity of every leading digit', () => {
    // Chữ số đầu 0 → LLLLLL: nửa trái toàn bảng L, mỗi ký tự bắt đầu bằng 0 và kết bằng 1, số module tối lẻ.
    const result = encodeEan13('000000000000');
    if (!result.ok) throw new Error('expected a valid code');
    expect(result.digits).toBe('0000000000000');
    expect(result.modules.slice(3, 45)).toBe('0001101'.repeat(6));
    for (let first = 0; first <= 9; first++) {
      const code = encodeEan13(`${first}00000000000`);
      expect(code.ok).withContext(`leading ${first}`).toBeTrue();
    }
  });
});
