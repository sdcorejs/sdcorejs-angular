import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AbstractControl } from '@angular/forms';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { SdAutocomplete } from '@sdcorejs/angular/forms/autocomplete';
import { SdDate } from '@sdcorejs/angular/forms/date';
import { SdDatetime } from '@sdcorejs/angular/forms/datetime';
import { SdEntityPicker } from '@sdcorejs/angular/forms/entity-picker';
import { SdTime } from '@sdcorejs/angular/forms/time';
import { SdTimeRange } from '@sdcorejs/angular/forms/time-range';
import { SdTreeSelect } from '@sdcorejs/angular/forms/tree-select';

// #227: a validator added while the field is on screen changes `errors` without an event. The message must follow anyway.

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdDate, SdDatetime, SdTime, SdTimeRange, SdAutocomplete, SdTreeSelect, SdEntityPicker],
  template: `
    @switch (type()) {
      @case ('sd-date') {
        <sd-date #field label="Field" [required]="required()" [inlineError]="error()" />
      }
      @case ('sd-datetime') {
        <sd-datetime #field label="Field" [required]="required()" [inlineError]="error()" />
      }
      @case ('sd-time') {
        <sd-time #field label="Field" [required]="required()" [inlineError]="error()" />
      }
      @case ('sd-time-range') {
        <sd-time-range #field label="Field" [required]="required()" [inlineError]="error()" />
      }
      @case ('sd-autocomplete') {
        <sd-autocomplete #field label="Field" [items]="[]" [required]="required()" [inlineError]="error()" />
      }
      @case ('sd-tree-select') {
        <sd-tree-select #field label="Field" [required]="required()" [inlineError]="error()" />
      }
      @case ('sd-entity-picker') {
        <sd-entity-picker #field label="Field" [required]="required()" [inlineError]="error()" />
      }
    }
  `,
})
class Host {
  readonly field = viewChild.required<{ formControl: AbstractControl }>('field');
  readonly type = signal('sd-date');
  readonly required = signal(false);
  readonly error = signal<string | undefined>(undefined);
}

describe('Error message of a validator added at runtime', () => {
  async function create(type: string) {
    const fixture = TestBed.configureTestingModule({ imports: [Host, NoopAnimationsModule] }).createComponent(Host);
    const host = fixture.componentInstance;
    host.type.set(type);
    const settle = async () => {
      fixture.detectChanges();
      await new Promise(resolve => setTimeout(resolve));
      fixture.detectChanges();
    };
    await settle();
    host.field().formControl.markAsTouched();
    await settle();
    const element = fixture.nativeElement as HTMLElement;
    return {
      host,
      settle,
      text: () => element.textContent ?? '',
      // why: matInput leaves aria-invalid out of an empty required field, where aria-required already says it.
      invalid: () => !!element.querySelector('[aria-invalid="true"], .mat-form-field-invalid'),
      // What a screen reader gets: the description of the input, or the alert of sd-time-range, which has two inputs.
      described: () =>
        Array.from(element.querySelectorAll('[aria-describedby]'))
          .flatMap(target => target.getAttribute('aria-describedby')!.split(' '))
          .map(id => document.getElementById(id))
          .concat(Array.from(element.querySelectorAll<HTMLElement>('[role="alert"]')))
          .map(target => target?.textContent ?? '')
          .join(' '),
    };
  }

  for (const type of ['sd-date', 'sd-datetime', 'sd-time', 'sd-time-range', 'sd-autocomplete', 'sd-tree-select', 'sd-entity-picker']) {
    it(`${type} shows, changes and removes an inlineError assigned after the field was left`, async () => {
      const { host, settle, text, invalid, described } = await create(type);
      expect(invalid()).toBeFalse();

      host.error.set('Máy chủ từ chối giá trị này');
      await settle();
      expect(text()).toContain('Máy chủ từ chối giá trị này');
      expect(described()).toContain('Máy chủ từ chối giá trị này');
      expect(invalid()).toBeTrue();

      host.error.set('Giá trị đã được dùng');
      await settle();
      expect(text()).toContain('Giá trị đã được dùng');
      expect(text()).not.toContain('Máy chủ từ chối giá trị này');

      host.error.set(undefined);
      await settle();
      expect(text()).not.toContain('Giá trị đã được dùng');
      expect(invalid()).toBeFalse();
    });

    it(`${type} shows and removes the message when required is switched on and off for an empty field`, async () => {
      const { host, settle, described, invalid } = await create(type);
      host.required.set(true);
      await settle();
      expect(described()).toMatch(/Vui lòng/);
      expect(invalid()).toBeTrue();

      host.required.set(false);
      await settle();
      expect(described()).not.toMatch(/Vui lòng/);
      expect(invalid()).toBeFalse();
    });
  }
});
