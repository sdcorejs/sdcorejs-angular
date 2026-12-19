import { sdCompleteTimeDigits, sdNormalizeTime, sdParseTime, sdTimeToMinutes, sdValidateTime } from './time-value';

describe('time-only value contract', () => {
  describe('parsing and normalization', () => {
    const validCases: readonly (readonly [string, string, number])[] = [
      ['00:00', '00:00', 0],
      ['9:05', '09:05', 545],
      ['23:59', '23:59', 1439],
    ];

    for (const [input, normalized, minutes] of validCases) {
      it(`normalizes ${input} to ${normalized}`, () => {
        expect(sdNormalizeTime(input)).toBe(normalized);
        expect(sdTimeToMinutes(input)).toBe(minutes);
      });
    }

    for (const input of ['24:00', '12:60', '12', '12:3', 'abc', '09:05:00']) {
      it(`rejects invalid time ${input}`, () => {
        expect(sdParseTime(input)).toBeNull();
        expect(sdNormalizeTime(input)).toBeNull();
      });
    }
  });

  describe('boundaries and step', () => {
    it('accepts inclusive min/max boundaries', () => {
      expect(sdValidateTime('08:30', { min: '08:30', max: '17:30' })).toBeNull();
      expect(sdValidateTime('17:30', { min: '08:30', max: '17:30' })).toBeNull();
    });

    it('reports min and max violations without changing the input', () => {
      expect(sdValidateTime('08:29', { min: '08:30' })).toBe('min');
      expect(sdValidateTime('17:31', { max: '17:30' })).toBe('max');
    });

    it('anchors step validation to min when present and midnight otherwise', () => {
      expect(sdValidateTime('08:45', { min: '08:30', step: 15 })).toBeNull();
      expect(sdValidateTime('08:40', { min: '08:30', step: 15 })).toBe('step');
      expect(sdValidateTime('00:10', { step: 10 })).toBeNull();
    });

    it('treats empty values as optional and malformed constraints as non-restrictive', () => {
      expect(sdValidateTime('', { min: 'invalid', max: 'invalid', step: 0 })).toBeNull();
      expect(sdValidateTime(null, { min: '08:00' })).toBeNull();
    });

    it('reports malformed non-empty values as time errors', () => {
      expect(sdValidateTime('25:00')).toBe('time');
    });
  });

  describe('digits typed without ":" (phone numeric keyboards)', () => {
    it('completes four digits while typing', () => {
      expect(sdCompleteTimeDigits('0905')).toBe('09:05');
      expect(sdCompleteTimeDigits('2359')).toBe('23:59');
    });

    it('waits for more digits while typing fewer than four', () => {
      expect(sdCompleteTimeDigits('9')).toBeNull();
      expect(sdCompleteTimeDigits('930')).toBeNull();
    });

    it('reads three digits as H:mm and one or two digits as a whole hour on commit', () => {
      expect(sdCompleteTimeDigits('930', true)).toBe('09:30');
      expect(sdCompleteTimeDigits('9', true)).toBe('09:00');
      expect(sdCompleteTimeDigits('17', true)).toBe('17:00');
    });

    it('leaves text that is not digits only, or not a valid time, alone', () => {
      expect(sdCompleteTimeDigits('09:05', true)).toBeNull();
      expect(sdCompleteTimeDigits('2460', true)).toBeNull();
      expect(sdCompleteTimeDigits('99', true)).toBeNull();
      expect(sdCompleteTimeDigits('ab', true)).toBeNull();
      expect(sdCompleteTimeDigits('', true)).toBeNull();
    });
  });
});
