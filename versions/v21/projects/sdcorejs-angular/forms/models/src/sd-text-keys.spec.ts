import { TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { SdDate } from '@sdcorejs/angular/forms/date';
import { SdDatetime } from '@sdcorejs/angular/forms/datetime';
import { ɵsdIsUnusedCharacterKey } from './sd-text-keys';

// #229

const FIELDS = [
  { type: SdDate, name: 'sd-date', used: ['0', '9', '/'], unused: ['a', 'Z', 'ư', '-', '.', ' ', ':', '!', '?'] },
  { type: SdDatetime, name: 'sd-datetime', used: ['0', '9', '/', ':', ' '], unused: ['a', 'Z', 'ư', '-', '.', '!', '?'] },
];

describe('Keys of the date inputs', () => {
  for (const { type, name, used, unused } of FIELDS) {
    describe(name, () => {
      let input: HTMLInputElement;

      beforeEach(() => {
        TestBed.configureTestingModule({ imports: [SdDate, SdDatetime, NoopAnimationsModule] });
        const fixture = TestBed.createComponent<unknown>(type as never);
        fixture.detectChanges();
        input = fixture.nativeElement.querySelector('input');
      });

      function blocked(key: string, init: KeyboardEventInit = {}): boolean {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
        input.dispatchEvent(event);
        return event.defaultPrevented;
      }

      it('takes only the characters of its format', () => {
        for (const key of used) expect(blocked(key)).withContext(key).toBeFalse();
        for (const key of unused) expect(blocked(key)).withContext(key).toBeTrue();
        expect(blocked('A', { shiftKey: true })).toBeTrue();
      });

      it('leaves editing, navigation, function and IME keys to the browser', () => {
        const keys = ['Delete', 'Backspace', 'Insert', 'Home', 'End', 'ArrowLeft', 'ArrowRight', 'Tab', 'F5', 'F12', 'Process'];
        for (const key of keys) expect(blocked(key)).withContext(key).toBeFalse();
      });

      it('leaves the shortcuts with Ctrl, Cmd and Alt to the browser', () => {
        for (const key of ['a', 'c', 'v', 'x', 'z', 'r']) {
          expect(blocked(key, { ctrlKey: true }))
            .withContext(`Ctrl+${key}`)
            .toBeFalse();
          expect(blocked(key, { metaKey: true }))
            .withContext(`Cmd+${key}`)
            .toBeFalse();
        }
        expect(blocked('d', { altKey: true })).toBeFalse();
      });
    });
  }

  it('accepts the keydown without a key that Chrome sends when it fills a field in', () => {
    expect(ɵsdIsUnusedCharacterKey(new Event('keydown') as KeyboardEvent, /\d/)).toBeFalse();
  });
});
