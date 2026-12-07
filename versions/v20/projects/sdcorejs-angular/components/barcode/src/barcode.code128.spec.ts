import { CODE128_PATTERNS, CODE128_STOP_PATTERN, encodeCode128, type Code128Result } from './barcode.code128';

type Encoded = Extract<Code128Result, { ok: true }>;

function encoded(value: string): Encoded {
  const result = encodeCode128(value);
  if (!result.ok) throw new Error(`"${value}" did not encode: ${result.reason}`);
  return result;
}

/**
 * Vạch tham chiếu sinh ngoài bộ mã hoá này (script Python 3.14 viết riêng khi làm #180): giá trị ký hiệu lấy từ AC-01 của
 * ticket (tính tay theo ISO/IEC 15417 phụ lục E), độ rộng vạch lấy từ bảng ký hiệu trên trang Wikipedia "Code 128"
 * (https://en.wikipedia.org/wiki/Code_128, oldid 1380899430, sửa ngày 2026-10-18). Không có encoder Code 128 độc lập
 * cài sẵn trong repo; thêm dependency chỉ để đối chiếu bị loại theo phạm vi ticket.
 */
const REFERENCE_MODULES = {
  'ABC-123': '1101001000010100011000100010110001000100011010011011100100111001101100111001011001011100101100001001100011101011',
  'VD-2026-0141':
    '110100100001110101100010110001000100110111001011101111011001001110111001001101011110111010011011100101110111101100110110011000100010110111101101100011101011',
  '1234567': '110100111001011001110010001011000111000101101011110111011101101110100011011101100011101011',
} as const;

describe('encodeCode128', () => {
  it('has a symbol table of 106 distinct 11-module patterns with an even bar sum, plus a 13-module stop', () => {
    expect(CODE128_PATTERNS).toHaveSize(106);
    expect(new Set(CODE128_PATTERNS).size).toBe(106);
    for (const [value, pattern] of CODE128_PATTERNS.entries()) {
      const widths = [...pattern].map(Number);
      expect(widths.reduce((sum, width) => sum + width, 0))
        .withContext(`value ${value}`)
        .toBe(11);
      // Code 128: tổng module vạch của mỗi ký hiệu luôn chẵn (kiểm tính chẵn lẻ của bảng).
      expect((widths[0] + widths[2] + widths[4]) % 2)
        .withContext(`value ${value}`)
        .toBe(0);
    }
    expect([...CODE128_STOP_PATTERN].map(Number).reduce((sum, width) => sum + width, 0)).toBe(13);
  });

  it('[BC-U-01] encodes ABC-123 in set B: 104 | 33 34 35 13 17 18 19 | check 70 | stop, 112 modules', () => {
    const result = encoded('ABC-123');
    expect(result.symbols).toEqual([104, 33, 34, 35, 13, 17, 18, 19]);
    expect(result.checksum).toBe(70);
    expect(result.modules).toHaveSize(112);
    expect(result.modules).toBe(REFERENCE_MODULES['ABC-123']);
    expect(result.modules.endsWith('1100011101011')).withContext('stop pattern 2331112').toBeTrue();
  });

  it('[BC-U-02] starts in set C for all-digit data: 12345678, 00123456, 12', () => {
    expect(encoded('12345678').symbols).toEqual([105, 12, 34, 56, 78]);
    expect(encoded('12345678').checksum).toBe(47);
    expect(encoded('00123456').symbols).toEqual([105, 0, 12, 34, 56]);
    expect(encoded('00123456').checksum).toBe(43);
    expect(encoded('12').symbols).toEqual([105, 12]);
    expect(encoded('12').checksum).toBe(14);
  });

  it('[BC-U-03] inserts Code B before the last digit of an odd leading run: 1234567', () => {
    const result = encoded('1234567');
    expect(result.symbols).toEqual([105, 12, 34, 56, 100, 23]);
    expect(result.checksum).toBe(44);
    expect(result.modules).toBe(REFERENCE_MODULES['1234567']);
  });

  it('[BC-U-04] switches B ↔ C inside mixed data: VD-2026-0141, matching the reference bars', () => {
    const result = encoded('VD-2026-0141');
    expect(result.symbols).toEqual([104, 54, 36, 13, 99, 20, 26, 100, 13, 99, 1, 41]);
    expect(result.checksum).toBe(90);
    expect(result.modules).toHaveSize(156);
    expect(result.modules).toBe(REFERENCE_MODULES['VD-2026-0141']);
  });

  it('[BC-U-05] keeps set B for short digit runs: AB12, Wikipedia', () => {
    expect(encoded('AB12').symbols).toEqual([104, 33, 34, 17, 18]);
    expect(encoded('AB12').checksum).toBe(19);
    expect(encoded('Wikipedia').symbols).toEqual([104, 55, 73, 75, 73, 80, 69, 68, 73, 65]);
    expect(encoded('Wikipedia').checksum).toBe(88);
  });

  it('inserts Code C after the first digit of an odd run of four or more in set B, and starts B for three digits', () => {
    expect(encoded('A12345').symbols).toEqual([104, 33, 17, 99, 23, 45]);
    expect(encoded('123').symbols).toEqual([104, 17, 18, 19]);
    expect(encoded('12345').symbols).toEqual([105, 12, 34, 100, 21]);
    expect(encoded(' ~').symbols).toEqual([104, 0, 94]);
  });

  it('[BC-U-11] rejects characters outside ASCII 32–126 without trimming: VD-2026-01Đ, A\\tB, é, a line break', () => {
    for (const value of ['VD-2026-01Đ', 'A\tB', 'é', 'A\nB']) {
      expect(encodeCode128(value)).withContext(JSON.stringify(value)).toEqual({ ok: false, reason: 'charset' });
    }
  });
});
