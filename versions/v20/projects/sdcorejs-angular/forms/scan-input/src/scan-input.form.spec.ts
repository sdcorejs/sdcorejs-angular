import { ComponentFixture, TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

import { SdScanInput } from './scan-input.component';
import { SD_SCAN_DECODER } from './scan-input.decoder';
import { ScanHostComponent, scan } from './scan-input.testing';

describe('sd-scan-input form contract', () => {
  let fixture: ComponentFixture<ScanHostComponent>;
  let host: ScanHostComponent;
  const root = (): HTMLElement => fixture.nativeElement;
  const field = (): HTMLInputElement => root().querySelector('[data-autoid="forms-scan-input-t"]')!;
  const component = (): SdScanInput => fixture.debugElement.query(By.directive(SdScanInput)).componentInstance;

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

  it('[SCN-U-25] [(model)] takes the accepted code; a model write from outside reaches the control', fakeAsync(() => {
    render();
    scan(field(), 'M-1');
    tick();
    fixture.detectChanges();
    expect(host.value).toBe('M-1');
    expect(host.changes).toEqual(['M-1']);
    expect(component().formControl.value).toBe('M-1');

    host.value = 'M-2';
    fixture.detectChanges();
    tick();
    expect(component().formControl.value).toBe('M-2');
    flush();
  }));

  it('[SCN-U-25] a rejected scan leaves the model alone', fakeAsync(() => {
    host.validate = () => Promise.resolve({ status: 'rejected' });
    render();
    scan(field(), 'NO-1');
    tick();
    expect(host.value).toBeNull();
    expect(host.changes).toEqual([]);
    flush();
  }));

  it('[SCN-U-26] [form] + name: the control is added, follows scans and is removed on destroy', fakeAsync(() => {
    const form = new FormGroup<Record<string, FormControl<string | null>>>({});
    host.form = form;
    render();
    expect(form.contains('code')).toBeTrue();

    scan(field(), 'F-1');
    tick();
    expect(form.value).toEqual({ code: 'F-1' });
    expect(form.dirty).toBeTrue();

    form.get('code')!.setValue('F-2');
    tick();
    fixture.detectChanges();
    expect(host.value).toBe('F-2');
    expect(host.changes).toContain('F-2');

    fixture.destroy();
    expect(form.contains('code')).toBeFalse();
    flush();
  }));

  it('[SCN-U-27] required: no message until touched, then the message, aria-invalid and aria-describedby', fakeAsync(() => {
    host.required = true;
    render();
    expect(field().getAttribute('aria-required')).toBe('true');
    expect(root().querySelector('.sd-scan-input__error')).toBeNull();
    expect(field().getAttribute('aria-invalid')).toBeNull();

    field().dispatchEvent(new FocusEvent('focus'));
    field().dispatchEvent(new FocusEvent('blur'));
    fixture.detectChanges();

    const error = root().querySelector('.sd-scan-input__error') as HTMLElement;
    expect(error.textContent).toContain('Vui lòng nhập thông tin');
    expect(field().getAttribute('aria-invalid')).toBe('true');
    expect(field().getAttribute('aria-describedby')).toBe(error.id);

    scan(field(), 'R-1');
    tick();
    fixture.detectChanges();
    expect(root().querySelector('.sd-scan-input__error')).toBeNull();
    expect(field().getAttribute('aria-invalid')).toBeNull();
    flush();
  }));

  it('[SCN-U-27] hideInlineError keeps the message for screen readers and shows an icon', fakeAsync(() => {
    host.required = true;
    host.hideInlineError = true;
    render();
    field().dispatchEvent(new FocusEvent('blur'));
    fixture.detectChanges();

    expect(root().querySelector('.sd-scan-input__error')).toBeNull();
    const hidden = root().querySelector('.sd-visually-hidden[id$="-error"]') as HTMLElement;
    expect(hidden.textContent).toContain('Vui lòng nhập thông tin');
    expect(field().getAttribute('aria-describedby')).toBe(hidden.id);
    expect(root().querySelector('.sd-scan-input__error-icon')).not.toBeNull();
    flush();
  }));

  it('[SCN-U-28] disabled: the field and the chip are disabled, the form control too', fakeAsync(() => {
    const form = new FormGroup<Record<string, FormControl<string | null>>>({});
    host.form = form;
    host.disabled = true;
    render();
    expect(field().disabled).toBeTrue();
    expect((root().querySelector('.sd-scan-input__chip') as HTMLButtonElement).disabled).toBeTrue();
    expect(form.get('code')!.disabled).toBeTrue();
    flush();
  }));

  it('[SCN-U-28] viewed shows the last accepted code as read-only text', fakeAsync(() => {
    host.value = 'V-1';
    host.viewed = true;
    render();
    expect(root().querySelector('input')).toBeNull();
    const view = root().querySelector('sd-view') as HTMLElement;
    expect(view).not.toBeNull();
    expect(view.textContent).toContain('V-1');
    expect(view.textContent).toContain('Parcel code');
    flush();
  }));

  it('[SCN-U-28] sdFocus has no payload; sdBlur carries the current value', fakeAsync(() => {
    render();
    scan(field(), 'B-1');
    tick();
    field().dispatchEvent(new FocusEvent('focus'));
    field().dispatchEvent(new FocusEvent('blur'));
    expect(host.focuses).toBe(1);
    expect(host.blurs).toEqual(['B-1']);
    flush();
  }));

  it('the helper text describes the field when there is no error', fakeAsync(() => {
    const direct = TestBed.createComponent(SdScanInput);
    direct.componentRef.setInput('helperText', 'Scan the label on the parcel.');
    direct.detectChanges();
    tick();
    direct.detectChanges();
    const input = direct.nativeElement.querySelector('input') as HTMLInputElement;
    const helper = direct.nativeElement.querySelector('.sd-scan-input__helper') as HTMLElement;
    expect(helper.textContent).toContain('Scan the label on the parcel.');
    expect(input.getAttribute('aria-describedby')).toBe(helper.id);
    flush();
  }));

  it('reValidate() re-runs the validators', fakeAsync(() => {
    render();
    const control = component().formControl;
    let runs = 0;
    control.addValidators(() => {
      runs++;
      return null;
    });
    component().reValidate();
    expect(runs).toBe(1);
    flush();
  }));
});
