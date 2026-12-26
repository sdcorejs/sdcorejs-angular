import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { SD_CORE_CONFIGURATION } from '@sdcorejs/angular/configurations';
import { SdInputNumber } from './input-number.component';

// #226: dấu thập phân của định dạng còn lại bị bỏ khi gõ, 49.5 thành 495.
for (const format of ['1.234.567,89', '1,234,567.89'] as const) {
  describe(`SdInputNumber typing (${format})`, () => {
    let fixture: ComponentFixture<SdInputNumber>;
    let comp: SdInputNumber;
    let input: HTMLInputElement;
    const decimal = format === '1.234.567,89' ? ',' : '.';
    const thousand = decimal === ',' ? '.' : ',';
    /** Writes a number the way this format shows it, from its JS text. */
    const shown = (text: string): string => text.replace(/[.,]/g, char => (char === '.' ? decimal : thousand));

    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [SdInputNumber, NoopAnimationsModule],
        providers: [{ provide: SD_CORE_CONFIGURATION, useValue: { format: { number: format } } }],
      }).compileComponents();
      fixture = TestBed.createComponent(SdInputNumber);
      comp = fixture.componentInstance;
      fixture.detectChanges();
      input = fixture.nativeElement.querySelector('input');
      // Focus is what lets Chrome keep a caret in the field.
      input.focus();
    });

    /** What the browser does with one key: ask keydown, then insert the character and report the input. */
    function press(key: string, init: KeyboardEventInit = {}): void {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
      input.dispatchEvent(event);
      if (!event.defaultPrevented) insert(key);
      fixture.detectChanges();
    }

    function insert(text: string): void {
      const start = input.selectionStart ?? input.value.length;
      input.setRangeText(text, start, input.selectionEnd ?? start, 'end');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function type(text: string): void {
      for (const key of text) press(key);
    }

    function backspace(): void {
      input.setRangeText('', input.value.length - 1, input.value.length, 'end');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    }

    for (const [text, value, display] of [
      ['49.5', 49.5, '49.5'],
      ['49,5', 49.5, '49.5'],
      ['-49.5', -49.5, '-49.5'],
      ['-49,5', -49.5, '-49.5'],
      ['.5', 0.5, '0.5'],
      [',5', 0.5, '0.5'],
      ['-.5', -0.5, '-0.5'],
      ['0.125', 0.125, '0.125'],
      ['0,125', 0.125, '0.125'],
      ['1234.5', 1234.5, '1,234.5'],
      ['1234,5', 1234.5, '1,234.5'],
      ['1.234,5', 1234.5, '1,234.5'],
      ['1,234.5', 1234.5, '1,234.5'],
      // Bốn chữ số sau dấu thì không thể là một nhóm nghìn: phần thập phân, cắt theo precision như khi dán.
      ['3.1415', 3.141, '3.141'],
      ['3,1415', 3.141, '3.141'],
      ['1.234.567', 1234567, '1,234,567'],
      ['1,234,567', 1234567, '1,234,567'],
      ['12345678', 12345678, '12,345,678'],
    ] as const) {
      it(`reads ${text} as ${value}`, () => {
        type(text);
        expect(comp.formControl.value).toBe(value);
        expect(comp.valueModel()).toBe(value);
        expect(input.value).toBe(shown(display));
      });
    }

    it('reads a separator before three digits as this format does, like paste', () => {
      type(`1${thousand}234`);
      expect(comp.formControl.value).toBe(1234);
      expect(input.value).toBe(`1${thousand}234`);

      comp.clear();
      fixture.detectChanges();
      type(`1${decimal}234`);
      expect(comp.formControl.value).toBe(1.234);
      expect(input.value).toBe(`1${decimal}234`);
    });

    for (const key of ['.', ',']) {
      it(`takes the decimal key of the numeric keypad (${key}) as the decimal separator`, () => {
        type('1');
        press(key, { code: 'NumpadDecimal' });
        type('234');
        expect(comp.formControl.value).toBe(1.234);
        expect(input.value).toBe(`1${decimal}234`);
      });
    }

    it('puts a separator typed between two digits there and keeps the caret behind it', () => {
      type('495');
      input.setSelectionRange(2, 2);
      press(thousand);
      expect(comp.formControl.value).toBe(49.5);
      expect(input.value).toBe(`49${decimal}5`);
      expect(input.selectionStart).toBe(3);
    });

    it('starts over after a correction: what the field shows is what counts', () => {
      type(`1${thousand}23`);
      expect(input.value).toBe(`1${decimal}23`);
      backspace();
      type('45');
      expect(comp.formControl.value).toBe(1.245);
    });

    it('starts over after the field lost focus', () => {
      type(`1${thousand}23`);
      input.dispatchEvent(new Event('blur'));
      fixture.detectChanges();
      type('4');
      expect(comp.formControl.value).toBe(1.234);
    });

    it('replaces the selected text, also with the same digit', () => {
      type('5');
      input.setSelectionRange(0, 1);
      type('55');
      expect(comp.formControl.value).toBe(55);
    });

    it('reads a separator that arrives without a usable keydown, as Android keyboards send it', () => {
      for (const key of '49') insert(key);
      insert(thousand);
      insert('5');
      expect(comp.formControl.value).toBe(49.5);
      expect(input.value).toBe(`49${decimal}5`);
    });

    it('changes nothing in a readonly field', () => {
      fixture.componentRef.setInput('model', 495);
      fixture.componentRef.setInput('readonly', true);
      fixture.detectChanges();
      input.setSelectionRange(2, 2);
      input.dispatchEvent(new KeyboardEvent('keydown', { key: thousand, bubbles: true, cancelable: true }));
      expect(input.value).toBe('495');
      expect(comp.formControl.value).toBe(495);
    });

    describe('precision 0', () => {
      beforeEach(() => {
        fixture.componentRef.setInput('precision', 0);
        fixture.detectChanges();
      });

      for (const [text, value] of [
        ['49.5', 49],
        ['49,5', 49],
        ['1.234', 1234],
        ['1,234', 1234],
        ['1.234.567', 1234567],
      ] as const) {
        it(`reads ${text} as ${value}, like paste`, () => {
          // Dấu của định dạng này trước ba chữ số là phần thập phân, nên bị cắt.
          const expected = text === `1${decimal}234` ? 1 : value;
          type(text);
          expect(comp.formControl.value).toBe(expected);
        });
      }
    });

    it('pastes 0.125 and 0,125 as 0.125: a group of thousands never starts with 0', () => {
      for (const text of ['0.125', '0,125']) {
        const clipboardData = new DataTransfer();
        clipboardData.setData('text', text);
        input.setSelectionRange(0, input.value.length);
        input.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
        fixture.detectChanges();
        expect(comp.formControl.value).withContext(text).toBe(0.125);
        expect(input.value).toBe(`0${decimal}125`);
      }
    });
  });
}
