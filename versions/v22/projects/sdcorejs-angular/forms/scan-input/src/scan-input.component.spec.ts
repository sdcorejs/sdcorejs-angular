import { ComponentFixture, TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

import { SdScanInput } from './scan-input.component';
import { SD_SCAN_DECODER } from './scan-input.decoder';
import { ScanHostComponent, deferredValidate, scan } from './scan-input.testing';

describe('SdScanInput', () => {
  let fixture: ComponentFixture<ScanHostComponent>;
  let host: ScanHostComponent;
  const root = (): HTMLElement => fixture.nativeElement;
  const field = (): HTMLInputElement => root().querySelector('[data-autoid="forms-scan-input-t"]')!;
  const statusRegion = (): HTMLElement => root().querySelector('[role="status"]')!;
  const alertRegion = (): HTMLElement => root().querySelector('[role="alert"]')!;
  const feedback = (): HTMLElement => root().querySelector('.sd-scan-input__feedback')!;
  const box = (): HTMLElement => root().querySelector('.sd-scan-input__box')!;
  const component = (): SdScanInput => fixture.debugElement.query(By.directive(SdScanInput)).componentInstance;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ScanHostComponent],
      providers: [provideNoopAnimations(), { provide: SD_SCAN_DECODER, useValue: null }],
    });
    fixture = TestBed.createComponent(ScanHostComponent);
    host = fixture.componentInstance;
  });

  afterEach(() => {
    document.querySelectorAll('[data-spec-dialog]').forEach(element => element.remove());
  });

  function render(): void {
    fixture.detectChanges();
    tick();
    fixture.detectChanges();
  }

  function settle(): void {
    tick();
    fixture.detectChanges();
  }

  describe('anatomy', () => {
    it('renders a real label, a mono field with the scan attributes and the localized placeholder', fakeAsync(() => {
      render();
      const label = root().querySelector('label.sd-scan-input__float-label') as HTMLLabelElement;
      expect(label.htmlFor).toBe(field().id);
      expect(label.textContent).toContain('Parcel code');
      expect(field().getAttribute('autocomplete')).toBe('off');
      expect(field().getAttribute('spellcheck')).toBe('false');
      expect(field().getAttribute('inputmode')).toBeNull();
      expect(field().placeholder).toBe('Quét hoặc nhập mã rồi nhấn Enter');
      expect(root().querySelector('sd-scan-input')!.getAttribute('data-size')).toBe('md');
      flush();
    }));

    it('virtualKeyboard=false sets inputmode none; no label names the field by its placeholder', fakeAsync(() => {
      const direct = TestBed.createComponent(SdScanInput);
      direct.componentRef.setInput('virtualKeyboard', false);
      direct.detectChanges();
      const input = direct.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.getAttribute('inputmode')).toBe('none');
      expect(input.getAttribute('aria-label')).toBe('Quét hoặc nhập mã rồi nhấn Enter');
      flush();
    }));

    it('labelPlacement top renders sd-label above the field', fakeAsync(() => {
      const direct = TestBed.createComponent(SdScanInput);
      direct.componentRef.setInput('label', 'Waybill');
      direct.componentRef.setInput('labelPlacement', 'top');
      direct.detectChanges();
      const label = direct.nativeElement.querySelector('sd-label label') as HTMLLabelElement;
      expect(label.textContent).toContain('Waybill');
      expect(label.htmlFor).toBe(direct.nativeElement.querySelector('input').id);
      expect(direct.nativeElement.querySelector('.sd-scan-input__float-label')).toBeNull();
      flush();
    }));

    it('sm hides the chip and the history; md and lg show them', fakeAsync(() => {
      host.size = 'sm';
      render();
      expect(root().querySelector('.sd-scan-input__chip')).toBeNull();
      expect(root().querySelector('.sd-scan-input__history')).toBeNull();

      host.size = 'lg';
      fixture.detectChanges();
      expect(root().querySelector('.sd-scan-input__chip')).not.toBeNull();
      expect(root().querySelector('[data-autoid="forms-scan-input-t-history"]')).not.toBeNull();
      flush();
    }));

    it('shows the empty history, then the newest scan on top', fakeAsync(() => {
      render();
      expect(root().querySelector('.sd-scan-input__history-empty')!.textContent).toContain('Chưa có lượt quét nào trong phiên này.');
      const headers = Array.from(root().querySelectorAll('th')).map(cell => cell.textContent!.trim());
      expect(headers).toEqual(['Giờ', 'Mã', 'Kết quả']);

      scan(field(), 'H-1');
      settle();
      scan(field(), 'H-2');
      settle();
      const rows = Array.from(root().querySelectorAll('tbody tr[data-code]')).map(row => row.getAttribute('data-code'));
      expect(rows).toEqual(['H-2', 'H-1']);
      expect(root().querySelector('.sd-scan-input__history-time')!.textContent).toMatch(/^\d{2}:\d{2}:\d{2}$/);
      flush();
    }));

    it('keeps at most historySize rows and clamps 51 to 50 with a dev warning', fakeAsync(() => {
      host.historySize = 2;
      render();
      for (const code of ['A', 'B', 'C']) {
        scan(field(), code);
        settle();
      }
      expect(root().querySelectorAll('tbody tr[data-code]').length).toBe(2);

      const warn = spyOn(console, 'warn');
      host.historySize = 51;
      fixture.detectChanges();
      settle();
      expect(warn).toHaveBeenCalledWith(jasmine.stringContaining('clamped to 50'));
      flush();
    }));

    it('shows "Sẵn sàng quét" on focus until a first result', fakeAsync(() => {
      render();
      field().focus();
      fixture.detectChanges();
      expect(feedback().textContent).toContain('Sẵn sàng quét');
      expect(feedback().getAttribute('data-state')).toBe('ready');
      expect(host.focuses).toBe(1);
      flush();
    }));
  });

  describe('feedback', () => {
    it('[SCN-U-10] accepted: in role="status" with code, "Đã nhận" and the message', fakeAsync(() => {
      host.validate = () => Promise.resolve({ status: 'accepted', message: 'Kiện 12/40' });
      render();
      scan(field(), '8935049500124');
      settle();

      const text = statusRegion().textContent!;
      expect(statusRegion().getAttribute('aria-live')).toBe('polite');
      expect(text).toContain('8935049500124');
      expect(text).toContain('Đã nhận');
      expect(text).toContain('Kiện 12/40');
      expect(text).toContain('8935049500124: Đã nhận. Kiện 12/40');
      expect(alertRegion().textContent!.trim()).toBe('');
      expect(feedback().getAttribute('data-tone')).toBe('success');
      flush();
    }));

    it('[SCN-U-11] rejected and duplicate: role="alert" with an icon and words', fakeAsync(() => {
      host.validate = code =>
        Promise.resolve(code === 'R-1' ? { status: 'rejected', message: 'Không thuộc chuyến này' } : { status: 'duplicate' });
      render();
      scan(field(), 'R-1');
      settle();

      expect(alertRegion().textContent).toContain('R-1');
      expect(alertRegion().textContent).toContain('Bị từ chối');
      expect(alertRegion().textContent).toContain('Không thuộc chuyến này');
      expect(alertRegion().querySelector('sd-icon')).not.toBeNull();
      expect(statusRegion().textContent!.trim()).toBe('');
      expect(host.errors).toEqual([{ code: 'R-1', reason: 'rejected' }]);

      scan(field(), 'D-1');
      settle();
      expect(alertRegion().textContent).toContain('D-1');
      expect(alertRegion().textContent).toContain('Trùng');
      expect(alertRegion().querySelector('sd-icon')).not.toBeNull();
      expect(feedback().getAttribute('data-tone')).toBe('warning');
      flush();
    }));

    /** Answers `prefers-reduced-motion` with `reduce()`, whatever the machine running the specs is set to. */
    function motion(reduce: () => boolean): void {
      const matchMedia = window.matchMedia.bind(window);
      spyOn(window, 'matchMedia').and.callFake((query: string) =>
        query.includes('prefers-reduced-motion') ? ({ matches: reduce() } as MediaQueryList) : matchMedia(query)
      );
    }

    it('[SCN-U-12] flashes with the token classes, but not under prefers-reduced-motion', fakeAsync(() => {
      let reduce = false;
      motion(() => reduce);
      render();
      scan(field(), 'F-1');
      settle();
      expect(box().classList).toContain('sd-scan-input__box--flash-success');
      tick(700);
      fixture.detectChanges();
      expect(box().classList).not.toContain('sd-scan-input__box--flash-success');

      reduce = true;
      scan(field(), 'F-2');
      settle();
      expect(box().className).not.toContain('flash');
      expect(box().getAttribute('data-flash-cycle')).toBeNull();
      flush();
    }));

    it('rejected scans flash with the error token class', fakeAsync(() => {
      motion(() => false);
      host.validate = () => Promise.resolve({ status: 'rejected' });
      render();
      scan(field(), 'F-3');
      settle();
      expect(box().classList).toContain('sd-scan-input__box--flash-error');
      flush();
    }));

    it('vibrates and beeps only when feedback asks for it', fakeAsync(() => {
      const direct = TestBed.createComponent(SdScanInput);
      direct.detectChanges();
      tick();
      direct.detectChanges();
      const vibrate = spyOn(navigator, 'vibrate').and.returnValue(true);
      const input = direct.nativeElement.querySelector('input') as HTMLInputElement;
      scan(input, 'V-1');
      tick();
      expect(vibrate).not.toHaveBeenCalled();

      direct.componentRef.setInput('feedback', { vibrate: true, sound: true });
      direct.detectChanges();
      scan(input, 'V-2');
      tick();
      expect(vibrate).toHaveBeenCalledTimes(1);
      expect(vibrate.calls.mostRecent().args[0] as unknown).toBe(40);
      flush();
    }));
  });

  describe('undo', () => {
    it('[SCN-U-16] Undo emits sdUndo with the event and removes the history row', fakeAsync(() => {
      host.undoable = true;
      render();
      expect(root().querySelector('[data-autoid="forms-scan-input-t-undo"]')).toBeNull();
      scan(field(), 'U-1');
      settle();
      scan(field(), 'U-2');
      settle();

      const undo = root().querySelector('[data-autoid="forms-scan-input-t-undo"] button') as HTMLButtonElement;
      expect(undo).not.toBeNull();
      undo.click();
      settle();

      expect(host.undos.length).toBe(1);
      expect(host.undos[0]).toBe(host.scans[1]);
      expect(host.undos[0].code).toBe('U-2');
      const rows = Array.from(root().querySelectorAll('tbody tr[data-code]')).map(row => row.getAttribute('data-code'));
      expect(rows).toEqual(['U-1']);
      expect(root().querySelector('[data-autoid="forms-scan-input-t-undo"]')).toBeNull();
      expect(document.activeElement).toBe(field());
      flush();
    }));

    it('an undone scan no longer counts as a duplicate', fakeAsync(() => {
      host.undoable = true;
      host.duplicate = 'block';
      render();
      scan(field(), 'U-3');
      settle();
      (root().querySelector('[data-autoid="forms-scan-input-t-undo"] button') as HTMLButtonElement).click();
      settle();
      scan(field(), 'U-3');
      settle();
      expect(host.scans.map(event => event.result.status)).toEqual(['accepted', 'accepted']);
      flush();
    }));

    it('no Undo after a rejection', fakeAsync(() => {
      host.undoable = true;
      host.validate = () => Promise.resolve({ status: 'rejected' });
      render();
      scan(field(), 'U-4');
      settle();
      expect(root().querySelector('[data-autoid="forms-scan-input-t-undo"]')).toBeNull();
      flush();
    }));
  });

  describe('keep focus', () => {
    it('[SCN-U-17] returns the focus to the field when it fell to <body> after a scan', fakeAsync(() => {
      const pending = deferredValidate();
      host.validate = pending.validate;
      host.keepFocus = true;
      render();
      field().focus();
      scan(field(), 'K-1');
      settle();
      field().blur();
      expect(document.activeElement).toBe(document.body);
      pending.resolveNext();
      settle();

      expect(document.activeElement).toBe(field());
      flush();
    }));

    it('[SCN-U-17] a click on an empty part of the page sends the focus back to the field', fakeAsync(() => {
      host.keepFocus = true;
      render();
      field().focus();
      field().blur();
      tick();
      expect(document.activeElement).toBe(field());
      flush();
    }));

    it('[SCN-U-18] leaves the focus in an open modal dialog, and on another control', fakeAsync(() => {
      const pending = deferredValidate();
      host.validate = pending.validate;
      host.keepFocus = true;
      render();
      field().focus();
      scan(field(), 'K-2');
      settle();

      const dialog = document.createElement('div');
      dialog.setAttribute('role', 'dialog');
      dialog.setAttribute('aria-modal', 'true');
      dialog.setAttribute('data-spec-dialog', '');
      const button = document.createElement('button');
      dialog.appendChild(button);
      document.body.appendChild(dialog);
      button.focus();
      pending.resolveNext();
      settle();
      expect(document.activeElement).toBe(button);

      // Focus on <body> while the dialog is open: still not taken.
      button.blur();
      scan(field(), 'K-3');
      settle();
      pending.resolveNext();
      settle();
      expect(document.activeElement).not.toBe(field());
      flush();
    }));

    it('[SCN-U-18] an open sd-modal (a Material dialog, without aria-modal) keeps the focus too', fakeAsync(() => {
      host.keepFocus = true;
      render();
      field().focus();
      const overlay = document.createElement('div');
      overlay.className = 'cdk-overlay-container';
      overlay.setAttribute('data-spec-dialog', '');
      const dialog = document.createElement('div');
      dialog.setAttribute('role', 'dialog');
      overlay.appendChild(dialog);
      document.body.appendChild(overlay);

      field().blur();
      settle();
      expect(document.activeElement).toBe(document.body);

      overlay.remove();
      scan(field(), 'K-4');
      field().blur();
      settle();
      expect(document.activeElement).withContext('dialog gone: the field takes the focus back').toBe(field());
      flush();
    }));

    it('[SCN-U-19] the chip toggles keepFocus and aria-pressed', fakeAsync(() => {
      render();
      const chip = root().querySelector('[data-autoid="forms-scan-input-t-mode"]') as HTMLButtonElement;
      expect(chip.getAttribute('aria-pressed')).toBe('false');
      expect(chip.textContent).toContain('Máy quét · giữ focus');

      chip.click();
      fixture.detectChanges();
      expect(host.keepFocus).toBeTrue();
      expect(chip.getAttribute('aria-pressed')).toBe('true');
      expect(document.activeElement).withContext('turning it on moves the focus to the field').toBe(field());

      chip.click();
      fixture.detectChanges();
      expect(host.keepFocus).toBeFalse();
      expect(chip.getAttribute('aria-pressed')).toBe('false');
      flush();
    }));
  });

  describe('methods and disabled', () => {
    it('clear() empties the value, the field and the feedback line, and keeps the history', fakeAsync(() => {
      render();
      scan(field(), 'CL-1');
      settle();
      field().value = 'partial';
      component().clear();
      fixture.detectChanges();

      expect(host.value).toBeNull();
      expect(host.changes).toEqual(['CL-1', null]);
      expect(field().value).toBe('');
      expect(feedback().getAttribute('data-state')).toBe('idle');
      expect(root().querySelectorAll('tbody tr[data-code]').length).toBe(1);
      flush();
    }));

    it('focus() focuses the field', fakeAsync(() => {
      render();
      component().focus();
      expect(document.activeElement).toBe(field());
      flush();
    }));

    it('disabled: field, chip locked, keys ignored', fakeAsync(() => {
      host.disabled = true;
      render();
      expect(field().disabled).toBeTrue();
      expect((root().querySelector('.sd-scan-input__chip') as HTMLButtonElement).disabled).toBeTrue();
      expect(box().classList).toContain('sd-scan-input__box--disabled');
      field().value = 'X';
      field().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
      tick();
      expect(host.scans).toEqual([]);
      flush();
    }));
  });
});
