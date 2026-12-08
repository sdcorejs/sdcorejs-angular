import { ComponentFixture, TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

import { SdScanInput } from './scan-input.component';
import { SD_SCAN_DECODER } from './scan-input.decoder';
import { ScanHostComponent, press, typeKeys } from './scan-input.testing';
import { ɵsdClassifyScanBurst, ɵsdIsPrintableKey } from './scan-input.wedge';

describe('sd-scan-input wedge detection', () => {
  describe('ɵsdClassifyScanBurst', () => {
    it('is a scanner when every gap is shorter than the interval', () => {
      expect(ɵsdClassifyScanBurst([0, 5, 10, 15], 30)).toBe('scanner');
    });

    it('is typing when one gap reaches the interval', () => {
      expect(ɵsdClassifyScanBurst([0, 5, 35, 40], 30)).toBe('keyboard');
      expect(ɵsdClassifyScanBurst([0, 30], 30)).toBe('keyboard');
    });

    it('needs at least two characters', () => {
      expect(ɵsdClassifyScanBurst([], 30)).toBe('keyboard');
      expect(ɵsdClassifyScanBurst([0], 30)).toBe('keyboard');
    });
  });

  describe('ɵsdIsPrintableKey', () => {
    it('accepts one character without Ctrl/Alt/Meta', () => {
      expect(ɵsdIsPrintableKey({ key: 'A', ctrlKey: false, altKey: false, metaKey: false })).toBeTrue();
      expect(ɵsdIsPrintableKey({ key: '7', ctrlKey: false, altKey: false, metaKey: false })).toBeTrue();
    });

    it('rejects named keys and shortcuts', () => {
      expect(ɵsdIsPrintableKey({ key: 'Enter', ctrlKey: false, altKey: false, metaKey: false })).toBeFalse();
      expect(ɵsdIsPrintableKey({ key: 'Shift', ctrlKey: false, altKey: false, metaKey: false })).toBeFalse();
      expect(ɵsdIsPrintableKey({ key: 'v', ctrlKey: true, altKey: false, metaKey: false })).toBeFalse();
    });
  });

  describe('keyboard in the field', () => {
    let fixture: ComponentFixture<ScanHostComponent>;
    let host: ScanHostComponent;
    const field = (): HTMLInputElement => fixture.nativeElement.querySelector('[data-autoid="forms-scan-input-t"]');

    beforeEach(() => {
      TestBed.configureTestingModule({
        imports: [ScanHostComponent],
        providers: [provideNoopAnimations(), { provide: SD_SCAN_DECODER, useValue: null }],
      });
      fixture = TestBed.createComponent(ScanHostComponent);
      host = fixture.componentInstance;
    });

    function render(): void {
      fixture.detectChanges();
      tick();
      fixture.detectChanges();
    }

    it('[SCN-U-02] 13 characters 5ms apart then Enter: one sdScan from the scanner with the code', fakeAsync(() => {
      render();
      typeKeys(field(), '8935049500124', 5);
      const enter = press(field(), 'Enter');
      tick();
      fixture.detectChanges();

      expect(enter.defaultPrevented).toBeTrue();
      expect(host.scans.length).toBe(1);
      expect(host.scans[0].code).toBe('8935049500124');
      expect(host.scans[0].source).toBe('scanner');
      expect(host.scans[0].result.status).toBe('accepted');
      expect(field().value).toBe('');
      expect(host.value).toBe('8935049500124');
      flush();
    }));

    it('[SCN-U-03] 6 characters 120ms apart then Enter: source keyboard', fakeAsync(() => {
      render();
      typeKeys(field(), 'PK-001', 120);
      press(field(), 'Enter');
      tick();

      expect(host.scans.length).toBe(1);
      expect(host.scans[0].source).toBe('keyboard');
      flush();
    }));

    it('[SCN-U-03] a paste is typing, even when fast', fakeAsync(() => {
      render();
      field().value = 'PK-002';
      field().dispatchEvent(new InputEvent('input', { inputType: 'insertFromPaste', bubbles: true }));
      press(field(), 'Enter');
      tick();

      expect(host.scans[0].source).toBe('keyboard');
      flush();
    }));

    it('[SCN-U-04] Tab ends a wedge burst only; after typing it moves the focus and sends nothing', fakeAsync(() => {
      render();
      typeKeys(field(), 'TRK000123', 5);
      const scannerTab = press(field(), 'Tab');
      tick();

      expect(scannerTab.defaultPrevented).withContext('wedge Tab keeps the focus').toBeTrue();
      expect(host.scans.length).toBe(1);
      expect(host.scans[0].source).toBe('scanner');

      typeKeys(field(), 'TRK9', 150);
      const typedTab = press(field(), 'Tab');
      tick();

      expect(typedTab.defaultPrevented).withContext('typed Tab moves the focus').toBeFalse();
      expect(host.scans.length).toBe(1);
      expect(field().value).toBe('TRK9');
      flush();
    }));

    it('[SCN-U-04] Shift+Tab never sends', fakeAsync(() => {
      render();
      typeKeys(field(), 'TRK000123', 5);
      const event = press(field(), 'Tab', { shiftKey: true });
      tick();

      expect(event.defaultPrevented).toBeFalse();
      expect(host.scans.length).toBe(0);
      flush();
    }));

    it('[SCN-U-05] Enter in an empty field, or with only spaces, emits nothing and does not call validate', fakeAsync(() => {
      host.validate = jasmine.createSpy('validate').and.resolveTo({ status: 'accepted' });
      render();
      press(field(), 'Enter');
      typeKeys(field(), '   ', 5);
      press(field(), 'Enter');
      tick();

      expect(host.scans).toEqual([]);
      expect(host.validate).not.toHaveBeenCalled();
      flush();
    }));

    it('Esc clears what is typed and stops there; an empty Esc goes on', fakeAsync(() => {
      render();
      typeKeys(field(), 'ABC', 100);
      const clearing = press(field(), 'Escape');
      expect(clearing.defaultPrevented).toBeTrue();
      expect(field().value).toBe('');

      const passing = press(field(), 'Escape');
      expect(passing.defaultPrevented).toBeFalse();
      flush();
    }));

    it('ignores keys during an IME composition', fakeAsync(() => {
      render();
      field().dispatchEvent(new CompositionEvent('compositionstart'));
      field().value = 'かな';
      press(field(), 'Enter');
      expect(host.scans.length).toBe(0);
      field().dispatchEvent(new CompositionEvent('compositionend'));
      press(field(), 'Enter');
      tick();

      expect(host.scans.length).toBe(1);
      expect(host.scans[0].source).withContext('composed text is typing').toBe('keyboard');
      flush();
    }));

    it('Tab sends nothing when terminators is ["Enter"]', fakeAsync(() => {
      const direct = TestBed.createComponent(SdScanInput);
      direct.componentRef.setInput('terminators', ['Enter']);
      const scans: string[] = [];
      direct.componentInstance.sdScan.subscribe(event => scans.push(event.code));
      direct.detectChanges();
      tick();
      direct.detectChanges();
      const input = direct.nativeElement.querySelector('input') as HTMLInputElement;
      typeKeys(input, 'X123', 5);
      const tab = press(input, 'Tab');
      expect(tab.defaultPrevented).toBeFalse();
      press(input, 'Enter');
      tick();
      expect(scans).toEqual(['X123']);
      flush();
    }));
  });
});
