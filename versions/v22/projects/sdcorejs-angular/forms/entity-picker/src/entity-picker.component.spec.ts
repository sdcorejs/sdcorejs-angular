import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormGroup } from '@angular/forms';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { PagingReq } from '@sdcorejs/utils/models';
import { LayoutTestTheme } from '../../../testing/layout-theme.spec';
import { SdQuery } from '@sdcorejs/angular/components/query-bar';
import { SdTableFilterRequest } from '@sdcorejs/angular/components/table';
import {
  SdEntityPicker,
  SdEntityPickerDataProvider,
  SdEntityPickerRequest,
  SdEntityPickerSelectedTemplateDirective,
} from './entity-picker.component';

interface User {
  id: number;
  name: string;
}

const USERS: User[] = [
  { id: 1, name: 'Ada' },
  { id: 2, name: 'Grace' },
];

describe('SdEntityPicker', () => {
  let fixture: ComponentFixture<SdEntityPicker<User, number>>;
  let component: SdEntityPicker<User, number>;
  let provider: SdEntityPickerDataProvider<User, number>;

  beforeEach(async () => {
    localStorage.setItem('sd-core.language', 'vi');
    provider = {
      load: jasmine.createSpy('load').and.resolveTo({ items: USERS, total: USERS.length }),
      hydrate: jasmine
        .createSpy('hydrate')
        .and.callFake((keys: readonly number[]) => Promise.resolve(USERS.filter(user => keys.includes(user.id)))),
    };
    await TestBed.configureTestingModule({ imports: [NoopAnimationsModule, SdEntityPicker] }).compileComponents();
    fixture = TestBed.createComponent(SdEntityPicker<User, number>);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('provider', provider);
    fixture.componentRef.setInput('valueField', 'id');
    fixture.componentRef.setInput('displayField', 'name');
  });

  it('hydrates off-page initial keys and exposes their selected display values', async () => {
    fixture.componentRef.setInput('model', 2);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(provider.hydrate).toHaveBeenCalledWith([2], jasmine.any(AbortSignal));
    expect(component.selectedEntities()).toEqual([USERS[1]]);
    expect(component.displayText()).toBe('Grace');
  });

  it('leaves filtering to its own query bar: the table has no filter of its own', () => {
    fixture.detectChanges();
    expect(component.tableOption().filter).toEqual({ hideInlineFilter: true });
  });

  it('sends the query of the bar to the provider, and goes back to the first page in one read when it changes', async () => {
    const requests: SdEntityPickerRequest<User>[] = [];
    provider.load = request => {
      requests.push(request);
      return { items: USERS, total: 100 };
    };
    const settle = async () => {
      fixture.detectChanges();
      await new Promise(resolve => setTimeout(resolve, 900));
      await fixture.whenStable();
      fixture.detectChanges();
    };
    fixture.detectChanges();
    component.open();
    await settle();
    expect(requests.map(request => request.query)).toEqual([{ filters: [], logic: 'AND', search: '' }]);

    component.table()!.paginator()!.nextPage();
    await settle();
    expect(requests.at(-1)!.pageIndex).toBe(1);

    requests.length = 0;
    const filters: SdQuery<User>['filters'] = [{ field: 'name', operator: 'CONTAIN', data: 'Ada' }];
    component.onQueryChange({ filters, logic: 'OR', search: 'ad' });
    await settle();
    expect(requests.map(({ query, pageIndex }) => ({ query, pageIndex }))).toEqual([
      { query: { filters, logic: 'OR', search: 'ad' }, pageIndex: 0 },
    ]);

    component.onQueryChange({ filters: [], logic: 'AND' });
    await settle();
    expect(requests.at(-1)!.query).withContext('the keyword is always text').toEqual({ filters: [], logic: 'AND', search: '' });
  });

  it('applies stable-key single and multiple selection without retaining stale page objects', () => {
    fixture.componentRef.setInput('multiple', true);
    fixture.componentRef.setInput('model', [1]);
    fixture.detectChanges();
    component.open();

    component.onTableSelect(USERS[1], [USERS[0], USERS[1]]);
    component.applySelection();

    expect(component.model()).toEqual([1, 2]);

    fixture.componentRef.setInput('multiple', false);
    fixture.componentRef.setInput('model', 1);
    fixture.detectChanges();
    component.open();
    component.onTableSelect(USERS[1], [USERS[1]]);
    component.applySelection();

    expect(component.model()).toBe(2);
  });

  it('applies select-all to the visible page while preserving off-page keys', () => {
    fixture.componentRef.setInput('multiple', true);
    fixture.componentRef.setInput('model', [99]);
    fixture.detectChanges();
    component.open();

    component.onTableSelectAll([USERS[1]], USERS);
    expect(component.draftKeys()).toEqual([99, 2]);

    component.onTableSelectAll([], USERS);
    expect(component.draftKeys()).toEqual([99]);
  });

  it('clears a previous hydration error after a later hydration succeeds', async () => {
    let hydrationCount = 0;
    provider.load = () => new Promise(() => undefined);
    provider.hydrate = () => (hydrationCount++ === 0 ? Promise.reject(new Error('hydrate failed')) : Promise.resolve([USERS[1]]));
    fixture.componentRef.setInput('model', 1);
    fixture.detectChanges();
    await Promise.resolve();
    await Promise.resolve();

    expect(component.loadErrorState()).toEqual(jasmine.any(Error));

    fixture.componentRef.setInput('model', 2);
    fixture.detectChanges();
    await Promise.resolve();
    await Promise.resolve();

    expect(component.loadErrorState()).toBeNull();
  });

  it('aborts the previous server request and ignores stale request errors', async () => {
    const requests: SdEntityPickerRequest<User>[] = [];
    const deferreds = [deferred<{ items: User[]; total: number }>(), deferred<{ items: User[]; total: number }>()];
    provider.load = request => {
      requests.push(request);
      return deferreds[requests.length - 1].promise;
    };
    fixture.detectChanges();

    const first = component.loadPage(filterRequest(), pagingReq(0));
    const second = component.loadPage(filterRequest(), pagingReq(1));

    expect(requests[0].signal.aborted).toBeTrue();
    deferreds[1].resolve({ items: [USERS[0]], total: 1 });
    expect(await second).toEqual({ items: [USERS[0]], total: 1 });
    deferreds[0].reject(new Error('stale failure'));
    expect(await first).toEqual({ items: [], total: 0 });
    expect(component.loadErrorState()).toBeNull();
  });

  it('registers with the parent form and honors disabled/viewed presentation', () => {
    const form = new FormGroup({});
    fixture.componentRef.setInput('form', form);
    fixture.componentRef.setInput('name', 'ownerId');
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();

    expect(form.get('ownerId')).toBe(component.formControl);
    expect(component.formControl.disabled).toBeTrue();
    expect((fixture.nativeElement.querySelector('[data-entity-picker-trigger]') as HTMLButtonElement).disabled).toBeTrue();

    fixture.componentRef.setInput('disabled', false);
    fixture.componentRef.setInput('viewed', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-entity-picker-trigger]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[data-entity-picker-view]')).not.toBeNull();
  });

  it('shows the view label without the required mark in viewed mode, like the other controls', () => {
    fixture.componentRef.setInput('label', 'Owner');
    fixture.componentRef.setInput('required', true);
    fixture.componentRef.setInput('viewed', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.sd-view-label')?.textContent?.trim()).toBe('Owner');
    expect(fixture.nativeElement.querySelector('sd-label')).toBeNull();
  });

  describe('accessible name and readonly', () => {
    function trigger(): HTMLButtonElement {
      return fixture.nativeElement.querySelector('[data-entity-picker-trigger]');
    }

    function accessibleName(element: HTMLElement): string {
      const ids = element.getAttribute('aria-labelledby')?.split(' ') ?? [];
      return ids.map(id => document.getElementById(id)?.textContent?.trim() ?? '').join(' ');
    }

    beforeEach(() => document.body.appendChild(fixture.nativeElement));
    afterEach(() => fixture.nativeElement.remove());

    it('shows the label and names the trigger with label and selected value', async () => {
      fixture.componentRef.setInput('label', 'Owner');
      fixture.componentRef.setInput('model', 2);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('sd-label')?.textContent).toContain('Owner');
      expect(trigger().hasAttribute('aria-label')).toBeFalse();
      expect(accessibleName(trigger())).toBe('Owner Grace');
    });

    it('uses ariaLabel as the name part while still reading the value', async () => {
      fixture.componentRef.setInput('ariaLabel', 'Project owner');
      fixture.componentRef.setInput('model', 1);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('sd-label')).toBeNull();
      expect(accessibleName(trigger())).toBe('Project owner Ada');
    });

    it('leaves the name to the trigger content when there is neither label nor ariaLabel', () => {
      fixture.detectChanges();
      expect(trigger().hasAttribute('aria-labelledby')).toBeFalse();
      expect(trigger().hasAttribute('aria-label')).toBeFalse();
    });

    it('keeps a readonly trigger focusable but does not open the picker', () => {
      fixture.componentRef.setInput('readonly', true);
      fixture.componentRef.setInput('model', 1);
      fixture.detectChanges();

      expect(trigger().disabled).toBeFalse();
      expect(trigger().getAttribute('aria-disabled')).toBe('true');
      trigger().focus();
      expect(document.activeElement).toBe(trigger());

      trigger().click();
      expect(component.modal()?.isOpened()).toBeFalsy();
      expect(fixture.nativeElement.querySelector('.sd-entity-picker__clear')).toBeNull();
    });

    for (const input of ['readonly', 'disabled', 'viewed'] as const) {
      it(`does not apply the draft when the picker turns ${input} while the modal is open`, () => {
        fixture.componentRef.setInput('model', 1);
        fixture.detectChanges();
        const changed = jasmine.createSpy('sdChange');
        component.sdChange.subscribe(changed);
        component.open();
        component.onTableSelect(USERS[1], [USERS[1]]);

        fixture.componentRef.setInput(input, true);
        fixture.detectChanges();
        component.applySelection();

        expect(component.model()).toBe(1);
        expect(component.formControl.value).toBe(1);
        expect(component.formControl.dirty).toBeFalse();
        expect(changed).not.toHaveBeenCalled();
      });
    }
  });

  // why: RED trước fix — `[required]` đã nối Validators.required nhưng template chỉ render
  // `loadError`, không có bất kỳ surface báo lỗi validation nào. Picker bắt buộc bỏ trống
  // làm form submit fail hoàn toàn im lặng: người dùng không thấy trường nào sai.
  describe('validation message', () => {
    it('stays hidden while the control is untouched, even though it is already invalid', () => {
      fixture.componentRef.setInput('required', true);
      fixture.detectChanges();

      expect(component.formControl.hasError('required')).toBeTrue();
      expect(fixture.nativeElement.querySelector('[data-entity-picker-error]')).toBeNull();
    });

    it('renders the required message and wires aria-invalid/aria-describedby once touched', () => {
      fixture.componentRef.setInput('required', true);
      fixture.detectChanges();

      component.formControl.markAsTouched();
      fixture.detectChanges();

      const error = fixture.nativeElement.querySelector('[data-entity-picker-error]') as HTMLElement | null;
      const trigger = fixture.nativeElement.querySelector('[data-entity-picker-trigger]') as HTMLButtonElement;
      expect(error).not.toBeNull();
      expect(error!.textContent?.trim()).toBe('Vui lòng nhập thông tin');
      expect(trigger.getAttribute('aria-invalid')).toBe('true');
      expect(trigger.getAttribute('aria-describedby')).toBe(error!.id);
    });

    it('clears the message once a value is selected', () => {
      fixture.componentRef.setInput('required', true);
      fixture.detectChanges();
      component.formControl.markAsTouched();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('[data-entity-picker-error]')).not.toBeNull();

      component.formControl.setValue(1);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('[data-entity-picker-error]')).toBeNull();
    });

    it('renders a component-local inlineError message', () => {
      fixture.componentRef.setInput('inlineError', 'Người dùng không còn hoạt động');
      fixture.detectChanges();
      component.formControl.markAsTouched();
      fixture.detectChanges();

      const error = fixture.nativeElement.querySelector('[data-entity-picker-error]') as HTMLElement | null;
      expect(error).not.toBeNull();
      expect(error!.textContent?.trim()).toBe('Người dùng không còn hoạt động');
    });
  });

  it('restores focus to the trigger after the modal closes', async () => {
    fixture.detectChanges();
    const trigger = fixture.nativeElement.querySelector('[data-entity-picker-trigger]') as HTMLButtonElement;
    component.onModalClosed();
    await Promise.resolve();

    expect(document.activeElement).toBe(trigger);
  });
});

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdEntityPicker, SdEntityPickerSelectedTemplateDirective],
  template: `
    <sd-entity-picker [provider]="provider" valueField="id" displayField="name" [model]="1">
      <ng-template sdEntityPickerSelected let-entities="entities">Selected {{ entities[0]?.name }}</ng-template>
    </sd-entity-picker>
  `,
})
class EntityPickerTemplateHost {
  provider: SdEntityPickerDataProvider<User, number> = {
    load: () => ({ items: USERS, total: USERS.length }),
    hydrate: () => [USERS[0]],
  };
}

describe('SdEntityPicker templates', () => {
  it('renders the custom selected-value template after hydration', async () => {
    await TestBed.configureTestingModule({ imports: [NoopAnimationsModule, EntityPickerTemplateHost] }).compileComponents();
    const fixture = TestBed.createComponent(EntityPickerTemplateHost);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Selected Ada');
  });
});

function filterRequest(): SdTableFilterRequest<User> {
  return {
    columnOperator: {},
    rawColumnFilter: {},
    pageNumber: 0,
    pageSize: 10,
    visibledColumns: [],
  } as unknown as SdTableFilterRequest<User>;
}

function pagingReq(pageNumber: number): PagingReq<User> {
  return { pageNumber, pageSize: 10 } as PagingReq<User>;
}

function deferred<T>(): { promise: Promise<T>; resolve(value: T): void; reject(error: unknown): void } {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdEntityPicker, LayoutTestTheme],
  template: `
    <sd-layout-test-theme />
    <sd-entity-picker [provider]="provider" valueField="id" displayField="name" />
    <sd-entity-picker [provider]="provider" valueField="id" displayField="name" [viewed]="true" [model]="1" />
    <sd-entity-picker [provider]="provider" valueField="id" displayField="name" [disabled]="true" />
  `,
})
class EntityPickerControlTokensHost {
  provider: SdEntityPickerDataProvider<User, number> = {
    load: () => ({ items: USERS, total: USERS.length }),
    hydrate: () => [USERS[0]],
  };
}

describe('SdEntityPicker control tokens', () => {
  let fixture: ComponentFixture<EntityPickerControlTokensHost>;
  let controls: HTMLElement[];

  /** The computed value of `property: value` on a probe that inherits the theme of <html>. */
  const resolve = (property: string, value: string): string => {
    const probe = document.createElement('div');
    probe.style.setProperty(property, value);
    document.body.appendChild(probe);
    const computed = getComputedStyle(probe).getPropertyValue(property);
    probe.remove();
    return computed;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [NoopAnimationsModule, EntityPickerControlTokensHost] }).compileComponents();
    fixture = TestBed.createComponent(EntityPickerControlTokensHost);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    controls = Array.from(fixture.nativeElement.querySelectorAll('.sd-entity-picker__control'));
  });

  it('draws the control like a form field: control radius and control border', () => {
    const style = getComputedStyle(controls[0]);
    expect(style.borderTopLeftRadius).toBe('8px');
    expect(style.borderTopColor).toBe(resolve('color', 'var(--sd-control-border)'));
  });

  it('moves focus onto the whole control: focus border plus control ring, no outline on the trigger', () => {
    const trigger = controls[0].querySelector('[data-entity-picker-trigger]') as HTMLButtonElement;
    trigger.focus();
    fixture.detectChanges();
    const style = getComputedStyle(controls[0]);
    expect(style.borderTopColor).toBe(resolve('color', 'var(--sd-control-border-focus)'));
    expect(style.boxShadow).toBe(resolve('box-shadow', 'var(--sd-control-ring)'));
    expect(getComputedStyle(trigger).outlineStyle).toBe('none');
  });

  it('drops the border in viewed mode', () => {
    expect(getComputedStyle(controls[1]).borderTopColor).toBe('rgba(0, 0, 0, 0)');
  });

  it('paints a disabled control with the disabled background and border', () => {
    const style = getComputedStyle(controls[2]);
    expect(style.backgroundColor).toBe(resolve('background-color', 'var(--sd-control-bg-disabled)'));
    expect(style.borderTopColor).toBe(resolve('color', 'var(--sd-control-border-disabled)'));
  });
});
