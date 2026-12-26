import { ɵsdReadNumberText } from './sd-number-text';

describe('ɵsdReadNumberText', () => {
  for (const [text, comma, point] of [
    ['1234567', '1234567', '1234567'],
    ['1.234.567,89', '1234567.89', '1234567.89'],
    ['1,234,567.89', '1234567.89', '1234567.89'],
    ['1 234 567', '1234567', '1234567'],
    ['49.5', '49.5', '49.5'],
    ['49,5', '49.5', '49.5'],
    ['-49.5', '-49.5', '-49.5'],
    ['3.1415', '3.1415', '3.1415'],
    // Một dấu trước ba chữ số có hai cách đọc: định dạng đang dùng quyết định.
    ['1.234', '1234', '1.234'],
    ['1,234', '1.234', '1234'],
    // Nhóm nghìn không mở đầu bằng 0.
    ['0.125', '0.125', '0.125'],
    ['0,125', '0.125', '0.125'],
    ['007', '007', '007'],
  ] as const) {
    it(`reads ${text}`, () => {
      expect(ɵsdReadNumberText(text, ',')).withContext('decimal ,').toBe(comma);
      expect(ɵsdReadNumberText(text, '.')).withContext('decimal .').toBe(point);
    });
  }

  for (const text of ['', '-', '.', ',5', '5,', 'abc', '12abc', '1e3', '1.2.3', '1,2,3', '12,34,567', '1.234,56.78', '--1', '1-2']) {
    it(`refuses ${JSON.stringify(text)}`, () => {
      expect(ɵsdReadNumberText(text, ',')).withContext('decimal ,').toBeUndefined();
      expect(ɵsdReadNumberText(text, '.')).withContext('decimal .').toBeUndefined();
    });
  }
});
