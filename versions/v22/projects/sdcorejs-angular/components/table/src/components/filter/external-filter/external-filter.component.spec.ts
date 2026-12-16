import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal, TemplateRef, viewChild } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flush } from '@angular/core/testing';
import { AbstractControl } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { SdButton } from '@sdcorejs/angular/components/button';
import { SdDate } from '@sdcorejs/angular/forms/date';
import { I18nService } from '@sdcorejs/angular/i18n';
import { BehaviorSubject } from 'rxjs';
import { ExternalFilterComponent, ExternalFilterRow } from './external-filter.component';
import {
  SdTableExternalFilter,
  SdTableOptionFilter,
  TableFilterConfiguration,
  TableFilterRegister,
  TableFilterValue,
} from '../../../services/table-filter/table-filter.model';
import { SdTableFilterService } from '../../../services/table-filter/table-filter.service';

/**
 * Tạo mock TableFilterRegister với observer dùng BehaviorSubject — emit ĐỒNG BỘ giá trị
 * hiện tại ngay khi subscribe (giống service thật). Đây chính là điều kiện
 * kích hoạt OOM loop trước đây.
 *
 * `value.externalFilter = undefined` để component chạy `val.externalFilter || {}` → tạo
 * object ref mới mỗi emit (mấu chốt khiến effect rerun nếu externalFilter bị track).
 *
 * Spy đếm số lần subscribe vào value.observer — nếu effect loop, count sẽ tăng vô hạn.
 */
function createMockRegister() {
  const valueSubject = new BehaviorSubject<TableFilterValue>({ externalFilter: undefined });
  const cfgSubject = new BehaviorSubject<TableFilterConfiguration>({ inlineExternal: {} });

  const valueSubscribeSpy = jasmine
    .createSpy('value.subscribe')
    .and.callFake((...args: any[]) => valueSubject.subscribe(...(args as [any])));
  const cfgSubscribeSpy = jasmine.createSpy('cfg.subscribe').and.callFake((...args: any[]) => cfgSubject.subscribe(...(args as [any])));

  const register: TableFilterRegister = {
    configuration: {
      get: () => cfgSubject.value,
      set: (c: any) => c,
      remove: () => {},
      observer: { subscribe: cfgSubscribeSpy } as any,
    },
    value: {
      get: () => valueSubject.value,
      set: (v: any) => v,
      remove: () => {},
      observer: { subscribe: valueSubscribeSpy } as any,
    },
  };

  return { register, valueSubject, cfgSubject, valueSubscribeSpy, cfgSubscribeSpy };
}

describe('ExternalFilterComponent — OOM regression (effect + emit đồng bộ)', () => {
  let fixture: ComponentFixture<ExternalFilterComponent>;
  let component: ExternalFilterComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ExternalFilterComponent] });
    fixture = TestBed.createComponent(ExternalFilterComponent);
    component = fixture.componentInstance;
  });

  it('subscribe value.observer ĐÚNG 1 lần — không loop vô hạn khi externalFilter undefined', fakeAsync(() => {
    const { register, valueSubscribeSpy, cfgSubscribeSpy } = createMockRegister();

    fixture.componentRef.setInput('filterRegister', register);
    fixture.detectChanges();
    flush();

    // Nếu effect bị track externalFilter → rerun → resubscribe nhiều lần.
    // Fix untracked() đảm bảo mỗi observer chỉ subscribe 1 lần.
    expect(valueSubscribeSpy).toHaveBeenCalledTimes(1);
    expect(cfgSubscribeSpy).toHaveBeenCalledTimes(1);
  }));

  it('emit lại value (externalFilter undefined) KHÔNG gây resubscribe', fakeAsync(() => {
    const { register, valueSubject, valueSubscribeSpy } = createMockRegister();

    fixture.componentRef.setInput('filterRegister', register);
    fixture.detectChanges();
    flush();
    expect(valueSubscribeSpy).toHaveBeenCalledTimes(1);

    // Emit thêm vài lần với externalFilter undefined (mỗi lần component tạo {} ref mới).
    valueSubject.next({ externalFilter: undefined });
    valueSubject.next({ externalFilter: undefined });
    flush();

    // Vẫn 1 subscribe — effect không rerun do externalFilter không bị track.
    expect(valueSubscribeSpy).toHaveBeenCalledTimes(1);
    // externalFilter signal cập nhật bình thường từ emit.
    expect(component.externalFilter()).toEqual({});
  }));

  it('đổi filterRegister input → resubscribe đúng 1 lần cho register mới', fakeAsync(() => {
    const first = createMockRegister();
    fixture.componentRef.setInput('filterRegister', first.register);
    fixture.detectChanges();
    flush();
    expect(first.valueSubscribeSpy).toHaveBeenCalledTimes(1);

    const second = createMockRegister();
    fixture.componentRef.setInput('filterRegister', second.register);
    fixture.detectChanges();
    flush();

    // Register mới subscribe 1 lần; register cũ không subscribe thêm.
    expect(second.valueSubscribeSpy).toHaveBeenCalledTimes(1);
    expect(first.valueSubscribeSpy).toHaveBeenCalledTimes(1);
  }));

  it('opts string, number, date and datetime controls into clearable behavior', () => {
    component.isMobileOrTablet = false;
    const filters = [
      { field: 'name', title: 'Name', type: 'string' as const },
      { field: 'age', title: 'Age', type: 'number' as const },
      { field: 'birthday', title: 'Birthday', type: 'date' as const },
      { field: 'createdAt', title: 'Created at', type: 'datetime' as const },
    ];
    fixture.componentRef.setInput('filter', {});
    fixture.componentRef.setInput('externalFilters', filters);
    component.inlineExternal.set(Object.fromEntries(filters.map(item => [item.field, true])));
    fixture.detectChanges();

    for (const selector of ['sd-input', 'sd-input-number', 'sd-date', 'sd-datetime']) {
      const control = fixture.debugElement.query(By.css(selector));
      expect(control).withContext(`${selector} rendered`).toBeTruthy();
      expect(control.componentInstance.clearable()).withContext(`${selector} opts into clear`).toBeTrue();
    }
  });
});

/**
 * Register "sống": `value.set` / `value.remove` phát lại qua observer như service thật, để kiểm tra bản đã áp dụng
 * và số lần áp dụng.
 */
function createLiveRegister(externalFilter: Record<string, unknown> = {}, inlineExternal: Record<string, boolean> = {}) {
  const valueSubject = new BehaviorSubject<TableFilterValue>({ externalFilter });
  const cfgSubject = new BehaviorSubject<TableFilterConfiguration>({ inlineExternal });
  const register: TableFilterRegister = {
    configuration: {
      get: () => cfgSubject.value,
      set: (c: Partial<TableFilterConfiguration>) => {
        const next = { ...cfgSubject.value, ...c };
        cfgSubject.next(next);
        return next;
      },
      remove: () => cfgSubject.next({ inlineExternal }),
      observer: cfgSubject.asObservable(),
    },
    value: {
      get: () => valueSubject.value,
      set: (v: Partial<TableFilterValue>) => {
        const next = { ...valueSubject.value, ...v };
        valueSubject.next(next);
        return next;
      },
      remove: () => valueSubject.next({ externalFilter: {} }),
      observer: valueSubject.asObservable(),
    },
  };
  const set = spyOn(register.value, 'set').and.callThrough();
  const remove = spyOn(register.value, 'remove').and.callThrough();
  return { register, valueSubject, set, remove };
}

/** Trạng thái và thao tác của hàng, trong ứng dụng do bảng cấp; `storageKey` có giá trị là bật bộ lọc đã lưu. */
function createRow(options: { changed?: boolean; filled?: boolean; storageKey?: string } = {}) {
  return {
    changed: signal(!!options.changed),
    filled: signal(!!options.filled),
    storageKey: signal(options.storageKey),
    clear: jasmine.createSpy('clear'),
    snapshot: jasmine.createSpy('snapshot').and.returnValue('{}'),
    apply: jasmine.createSpy('apply'),
  } satisfies ExternalFilterRow;
}
const STORAGE_KEY = 'sd-table:savedFilters:external-filter-spec';

const OPTION = { items: [{ id: 'a', name: 'A' }], valueField: 'id', displayField: 'name' };
const LAZY_OPTION = { ...OPTION, items: async () => OPTION.items };

/** Mọi nhánh của template áp dụng bằng (sdChange). */
const CHOICES: readonly { name: string; filter: SdTableExternalFilter; selector: string; prefix: string; value: unknown }[] = [
  ...[
    { name: 'boolean', type: 'boolean', option: undefined },
    { name: 'values', type: 'values', option: OPTION },
    ...['MULTIPLE', 'AUTOCOMPLETE', 'MULTIPLEAUTOCOMPLETE'].map(selection => ({
      name: `values ${selection}`,
      type: 'values',
      option: { ...OPTION, selection },
    })),
    { name: 'lazy-values', type: 'lazy-values', option: LAZY_OPTION },
    { name: 'lazy-values MULTIPLE', type: 'lazy-values', option: { ...LAZY_OPTION, selection: 'MULTIPLE' } },
  ].map(({ name, type, option }) => ({
    name,
    filter: { field: 'f', title: 'F', type, option } as SdTableExternalFilter,
    selector: 'sd-select',
    prefix: 'forms-select',
    value: type === 'boolean' ? true : name.includes('MULTIPLE') ? ['a'] : 'a',
  })),
  ...[
    { type: 'date', tag: 'date', value: '2026/01/02' },
    { type: 'datetime', tag: 'datetime', value: '2026/01/02 10:00:00' },
    { type: 'daterange', tag: 'date-range', value: { from: '2026/01/02', to: '2026/01/05' } },
  ].map(({ type, tag, value }) => ({
    name: type,
    filter: { field: 'f', title: 'F', type } as SdTableExternalFilter,
    selector: `sd-${tag}`,
    prefix: `forms-${tag}`,
    value,
  })),
];

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  template: `<ng-template #template let-autoId="autoId"><span [attr.data-autoid]="autoId"></span></ng-template>`,
})
class CustomFieldHolderComponent {
  readonly template = viewChild.required<TemplateRef<unknown>>('template');
}

describe('ExternalFilterComponent — filter row', () => {
  let fixture: ComponentFixture<ExternalFilterComponent>;
  let component: ExternalFilterComponent;
  const host = () => fixture.nativeElement as HTMLElement;
  const t = (key: string) => TestBed.inject(I18nService).t(key);
  const button = (name: string) => host().querySelector<HTMLButtonElement>(`[data-autoid="components-button-t-external-${name}"]`);
  const sdButton = (name: string) =>
    fixture.debugElement.queryAll(By.directive(SdButton)).find(entry => entry.nativeElement.contains(button(name)))!
      .componentInstance as SdButton;
  /** Các nút nhìn thấy được của khối, theo thứ tự; nút Bỏ lọc ẩn vẫn nằm trong DOM để giữ chỗ. */
  const actions = () =>
    Array.from(host().querySelectorAll<HTMLElement>('.sd-external-filter-actions button.c-button'))
      .filter(entry => getComputedStyle(entry).visibility === 'visible')
      .map(entry => entry.getAttribute('data-autoid')!.replace('components-button-t-external-', ''));
  const indicator = () => button('submit')?.closest('sd-button')?.querySelector<HTMLElement>('.sd-button__indicator') ?? null;
  const field = (selector: string) => {
    const control = fixture.debugElement.query(By.css(`.sd-external-filter-field ${selector}`));
    expect(control).withContext(`${selector} rendered`).toBeTruthy();
    return control;
  };
  /** Chọn một giá trị như control thật: ghi model rồi phát sdChange, đi qua đúng binding của template. */
  const choose = (selector: string, value: unknown) => {
    field(selector).triggerEventHandler('modelChange', value);
    field(selector).triggerEventHandler('sdChange', value);
  };
  const type = (value: string) => {
    const input = host().querySelector<HTMLInputElement>('sd-input input')!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };

  const filters = [
    { field: 'name', title: 'Name', type: 'string' as const },
    {
      field: 'status',
      title: 'Status',
      type: 'values' as const,
      option: { items: [{ id: 'a', name: 'A' }], valueField: 'id', displayField: 'name' },
    },
  ];

  const render = (
    filter: SdTableOptionFilter,
    options: {
      externalFilter?: Record<string, unknown>;
      externalFilters?: SdTableExternalFilter[];
      mobile?: boolean;
      register?: TableFilterRegister;
      row?: ExternalFilterRow;
    } = {}
  ) => {
    const items = options.externalFilters ?? filters;
    const live = createLiveRegister(options.externalFilter ?? {}, Object.fromEntries(items.map(item => [item.field, true])));
    component.isMobileOrTablet = !!options.mobile;
    fixture.componentRef.setInput('autoId', 't');
    fixture.componentRef.setInput('filter', filter);
    fixture.componentRef.setInput('externalFilters', items);
    fixture.componentRef.setInput('row', options.row ?? createRow());
    fixture.componentRef.setInput('filterRegister', options.register ?? live.register);
    fixture.detectChanges();
    return live;
  };

  beforeEach(async () => {
    localStorage.removeItem(STORAGE_KEY);
    TestBed.configureTestingModule({ imports: [ExternalFilterComponent] });
    // why: nhãn, tooltip và aria-label so với bản dịch thật; chờ catalog nạp xong để t() không trả chuỗi rỗng.
    await TestBed.inject(I18nService).initialize();
    fixture = TestBed.createComponent(ExternalFilterComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => fixture.destroy());

  describe('row (AC-001, AC-009)', () => {
    it('is a search landmark row with one field element per visible filter, without sd-section, title or collapse', () => {
      render({});
      expect(host().getAttribute('role')).toBe('search');
      expect(host().getAttribute('aria-label')).toBe(t('core.component.table.filter'));
      expect(host().querySelector('sd-section, .sd-section-header, .sd-section-collapse-toggle')).toBeNull();
      expect(host().querySelector('.row, [class*="col-"]')).toBeNull();
      const fields = Array.from(host().querySelectorAll<HTMLElement>('.sd-external-filter-fields > .sd-external-filter-field'));
      expect(fields.length).toBe(2);
      expect(fields[0].querySelector('sd-input')).not.toBeNull();
      expect(fields[1].querySelector('sd-select')).not.toBeNull();
      // Tên "Bộ lọc" chỉ còn ở aria-label, không còn chữ hiển thị.
      expect(host().textContent).not.toContain(t('core.component.table.filter'));
    });

    it('keeps every field shown and 220px wide whatever the deprecated collapse and per-row options say', () => {
      render({ collapsible: true, externalFilterCollapsed: true, externalFilterPerRow: 4 });
      host().style.width = '1200px';
      const fields = Array.from(host().querySelectorAll<HTMLElement>('.sd-external-filter-field'));
      expect(fields.length).toBe(2);
      for (const field of fields) expect(field.getBoundingClientRect().width).toBeCloseTo(220, 0);
    });

    it('stacks the fields at 100% and puts the actions under them, aligned right, when the row is 550px or narrower', () => {
      render({ applyOn: 'search' });
      host().style.width = '500px';
      const row = host().getBoundingClientRect();
      const style = getComputedStyle(host());
      const content = row.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const fields = Array.from(host().querySelectorAll<HTMLElement>('.sd-external-filter-field'));
      for (const field of fields) expect(field.getBoundingClientRect().width).toBeCloseTo(content, 0);
      const actions = host().querySelector<HTMLElement>('.sd-external-filter-actions')!.getBoundingClientRect();
      expect(actions.top).toBeGreaterThanOrEqual(fields[1].getBoundingClientRect().bottom);
      expect(actions.right).toBeCloseTo(row.right - parseFloat(style.paddingRight), 0);
    });

    it('renders nothing and no landmark when the filter is disabled, has no external filters or runs on a phone', () => {
      render({ disabled: true });
      expect(component.rowVisible()).toBeFalse();
      expect(host().hasAttribute('role')).toBeFalse();
      expect(host().querySelector('.sd-external-filter-field')).toBeNull();

      fixture.componentRef.setInput('filter', {});
      fixture.componentRef.setInput('externalFilters', []);
      fixture.detectChanges();
      expect(component.rowVisible()).toBeFalse();
      expect(host().hasAttribute('role')).toBeFalse();
      expect(getComputedStyle(host()).display).toBe('none');

      fixture.componentRef.setInput('externalFilters', filters);
      component.isMobileOrTablet = true;
      fixture.detectChanges();
      expect(component.rowVisible()).toBeFalse();
      expect(host().querySelector('.sd-external-filter-field')).toBeNull();

      component.isMobileOrTablet = false;
      fixture.detectChanges();
      expect(component.rowVisible()).toBeTrue();
      expect(host().getAttribute('role')).toBe('search');
    });

    it('renders no row while no field is shown and there is no button, and follows the fields shown in the settings', () => {
      const { register } = render({});
      const expectRow = (visible: boolean, context: string) => {
        fixture.detectChanges();
        expect(component.rowVisible()).withContext(context).toBe(visible);
        expect(getComputedStyle(host()).display)
          .withContext(context)
          .toBe(visible ? 'flex' : 'none');
        expect(host().getAttribute('role'))
          .withContext(context)
          .toBe(visible ? 'search' : null);
        expect(host().hasAttribute('aria-label')).withContext(context).toBe(visible);
        expect(host().querySelectorAll('.sd-external-filter-fields').length)
          .withContext(context)
          .toBe(visible ? 1 : 0);
      };
      expectRow(true, 'both fields');
      register.configuration.set({ inlineExternal: { name: false, status: true } });
      expectRow(true, 'one field');
      register.configuration.set({ inlineExternal: { name: false, status: false } });
      expectRow(false, 'last field hidden');
      register.configuration.set({ inlineExternal: { removedField: true } });
      expectRow(false, 'only a field the option no longer has');
      register.configuration.set({ inlineExternal: { name: true, status: false } });
      expectRow(true, 'first field shown');
    });

    for (const [name, filter, row] of [
      ['submit', { applyOn: 'search' }, createRow()],
      ['options', {}, createRow({ storageKey: STORAGE_KEY })],
    ] as const) {
      it(`keeps the row for its ${name} button while no field is shown`, () => {
        const { register } = render(filter, { row });
        register.configuration.set({ inlineExternal: {} });
        fixture.detectChanges();
        expect(component.rowVisible()).toBeTrue();
        expect(host().getAttribute('role')).toBe('search');
        expect(host().querySelector('.sd-external-filter-field')).toBeNull();
        expect(button(name)).not.toBeNull();
      });
    }

    it('does not keep the row for the clear button alone', () => {
      const { register } = render({}, { row: createRow({ changed: true }) });
      expect(actions()).toEqual(['clear']);
      register.configuration.set({ inlineExternal: {} });
      fixture.detectChanges();
      expect(component.rowVisible()).toBeFalse();
      expect(button('clear')).toBeNull();
    });

    it('embedded: hides the host, renders no row and still exposes both templates', () => {
      fixture.componentRef.setInput('embedded', true);
      render({ applyOn: 'search' });
      expect(component.rowVisible()).toBeTrue();
      expect(getComputedStyle(host()).display).toBe('none');
      expect(host().hasAttribute('role')).toBeFalse();
      expect(host().querySelector('.sd-external-filter-fields, .sd-external-filter-actions')).toBeNull();
      expect(component.fieldsTemplate()).toBeInstanceOf(TemplateRef);
      expect(component.actionsTemplate()).toBeInstanceOf(TemplateRef);
    });
  });

  describe('actions (AC-004, AC-005, AC-007)', () => {
    it('shows no button by default and applies a selected value at once (applyOn commit)', () => {
      const { set } = render({});
      expect(component.hasActions()).toBeFalse();
      expect(actions()).toEqual([]);
      expect([button('setting'), button('submit'), button('options')]).toEqual([null, null, null]);

      choose('sd-select', 'a');
      expect(set).toHaveBeenCalledOnceWith({ externalFilter: { status: 'a' } });
    });

    it('shows the clear button only while the row is changed, and keeps its place so no field moves', () => {
      const row = createRow();
      const items = Array.from({ length: 5 }, (_, index) => ({ field: `f${index}`, title: `F${index}`, type: 'string' as const }));
      render({}, { row, externalFilters: items });
      // 5 ô 220px và 4 khoảng 12px vừa đủ khi không chừa chỗ cho nút: nút chiếm chỗ lúc hiện ra thì ô cuối sẽ nhảy dòng.
      host().style.width = `${5 * 220 + 4 * 12 + 32}px`;
      const places = () =>
        Array.from(host().querySelectorAll<HTMLElement>('.sd-external-filter-field')).map(entry => {
          const { left, top } = entry.getBoundingClientRect();
          return [left, top];
        });
      const before = places();
      const height = host().getBoundingClientRect().height;
      expect(actions()).toEqual([]);

      row.changed.set(true);
      fixture.detectChanges();
      expect(actions()).toEqual(['clear']);
      expect(component.hasActions()).withContext('not a button that keeps the row').toBeFalse();
      expect(places()).toEqual(before);
      expect(host().getBoundingClientRect().height).toBe(height);

      row.changed.set(false);
      fixture.detectChanges();
      expect(actions()).toEqual([]);
    });

    it('the clear button is a light primary icon named "Bỏ lọc" that calls the row once', () => {
      const row = createRow({ changed: true });
      const { remove } = render({}, { row });
      const clear = sdButton('clear');
      expect([clear.prefixIcon(), clear.type(), clear.color(), clear.title()]).toEqual(['close', 'light', 'primary', undefined]);
      expect(button('clear')!.getAttribute('aria-label')).toBe(t('core.component.table.filter-clear'));
      expect(button('clear')!.disabled).toBeFalse();

      button('clear')!.click();
      expect(row.clear).toHaveBeenCalledTimes(1);
      expect(remove).withContext('the table clears, not this component').not.toHaveBeenCalled();
    });

    it('joins clear to the left of search as one 32px block, and search never moves', () => {
      const row = createRow();
      render({ applyOn: 'search' }, { row });
      host().style.width = '1200px';
      const box = (name: string) => button(name)!.getBoundingClientRect();
      const search = box('submit');
      expect(actions()).toEqual(['submit']);

      row.changed.set(true);
      fixture.detectChanges();
      expect(actions()).toEqual(['clear', 'submit']);
      expect(box('submit')).toEqual(search);
      expect(box('clear').height).toBe(32);
      expect(box('submit').left - box('clear').right)
        .withContext('only the 1px divider between them')
        .toBeCloseTo(1, 1);
    });

    it('moves the focus from the clear button to search, else to the first field', async () => {
      const row = createRow({ changed: true });
      row.clear.and.callFake(() => row.changed.set(false));
      render({ applyOn: 'search' }, { row });
      const press = async () => {
        button('clear')!.focus();
        button('clear')!.click();
        fixture.detectChanges();
        await fixture.whenStable();
      };
      await press();
      expect(document.activeElement).toBe(button('submit'));

      row.changed.set(true);
      fixture.componentRef.setInput('filter', {});
      fixture.detectChanges();
      await press();
      expect(document.activeElement).toBe(host().querySelector('.sd-external-filter-field input'));

      // Ô đầu tiên bắt buộc và đang trống: nút Tìm kiếm bị khoá nên tiêu điểm về ô.
      row.changed.set(true);
      fixture.componentRef.setInput('filter', { applyOn: 'search' });
      fixture.componentRef.setInput('externalFilters', [{ field: 'name', title: 'Name', type: 'string', required: true }]);
      fixture.detectChanges();
      expect(button('submit')!.disabled).toBeTrue();
      await press();
      expect(document.activeElement).toBe(host().querySelector('.sd-external-filter-field input'));
    });

    it('savedFilters: joins the menu button to the right of search, or shows one round bookmark button', () => {
      const row = createRow({ changed: true, storageKey: STORAGE_KEY });
      render({ applyOn: 'search' }, { row });
      expect(actions()).withContext('clear is in the menu').toEqual(['submit', 'options']);
      expect(sdButton('options').prefixIcon()).toBe('keyboard_arrow_down');
      const search = button('submit')!.getBoundingClientRect();
      const options = button('options')!.getBoundingClientRect();
      expect(options.left - search.right).toBeCloseTo(1, 1);
      expect([options.width, options.height, options.top]).toEqual([24, 32, search.top]);

      fixture.componentRef.setInput('filter', {});
      fixture.detectChanges();
      expect(component.hasActions()).toBeTrue();
      expect(actions()).toEqual(['options']);
      expect(sdButton('options').prefixIcon()).toBe('bookmark_border');
      const { width, height } = button('options')!.getBoundingClientRect();
      expect([width, height]).toEqual([32, 32]);
      expect(button('options')!.getAttribute('aria-label')).toBe(t('core.component.table.filter-options'));
    });

    it('savedFilters: the menu clears, applies and saves through the row, and locks what does nothing', () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([{ id: '1', name: 'Đơn gấp', value: '{"e":{"name":"gấp"}}' }]));
      const row = createRow({ storageKey: STORAGE_KEY });
      render({ applyOn: 'search' }, { row });
      const menu = () => document.querySelector<HTMLElement>('.sd-query-panel[role="menu"]');
      const item = (selector: string) => menu()!.querySelector<HTMLButtonElement>(selector)!;
      const open = () => {
        button('options')!.click();
        fixture.detectChanges();
      };
      open();
      expect(menu()!.getAttribute('aria-label')).toBe(t('core.component.table.filter-options'));
      expect(menu()!.getAttribute('data-autoid')).toBe('t-external-panel-saved-filters');
      expect(Array.from(menu()!.querySelectorAll('button')).map(entry => entry.getAttribute('data-autoid'))).toEqual([
        't-external-clear',
        't-external-saved-filter-0',
        't-external-saved-filter-0-delete',
        't-external-saved-filters-save',
      ]);
      expect(item('.c-sf-clear').textContent).toContain(t('core.component.table.filter-clear'));
      expect(item('.c-sf-clear sd-icon').textContent!.trim()).toBe('cleaning_services');
      expect([item('.c-sf-clear').disabled, item('.c-sf-save').disabled]).toEqual([true, true]);

      row.changed.set(true);
      row.filled.set(true);
      fixture.detectChanges();
      expect([item('.c-sf-clear').disabled, item('.c-sf-save').disabled]).toEqual([false, false]);
      item('.c-sf-clear').click();
      fixture.detectChanges();
      expect(row.clear).toHaveBeenCalledTimes(1);
      expect(menu()).toBeNull();
      expect(document.activeElement).toBe(button('options'));

      open();
      item('.c-sf-apply').click();
      fixture.detectChanges();
      expect(row.apply).toHaveBeenCalledOnceWith('{"e":{"name":"gấp"}}');
      expect(menu()).toBeNull();
    });

    it('search is a light primary icon button, locked while the form is invalid, and applies once per click', () => {
      const required = [{ field: 'name', title: 'Name', type: 'string' as const, required: true }];
      const { set } = render({ applyOn: 'search' }, { externalFilters: required });
      const search = sdButton('submit');
      expect(search.type()).toBe('light');
      expect(search.color()).toBe('primary');
      expect(search.prefixIcon()).toBe('search');
      expect(search.title()).toBeFalsy();
      expect(button('submit')!.getAttribute('aria-label')).toBe(t('core.component.table.search'));
      expect(button('submit')!.disabled).toBeTrue();

      type('Lan');
      expect(button('submit')!.disabled).toBeFalse();
      button('submit')!.click();
      expect(set).toHaveBeenCalledOnceWith({ externalFilter: { name: 'Lan' } });
    });

    it('applyOn search: a selected value waits for the search button or Enter', () => {
      const { set } = render({ applyOn: 'search' });
      choose('sd-select', 'a');
      expect(set).not.toHaveBeenCalled();

      field('sd-input').triggerEventHandler('keyupEnter', null);
      expect(set).toHaveBeenCalledOnceWith({ externalFilter: { status: 'a' } });
    });

    for (const { name, filter, selector, value } of CHOICES) {
      it(`${name}: (sdChange) applies at once with applyOn commit and waits with applyOn search`, () => {
        const onChange = jasmine.createSpy('onChange');
        const item = { ...filter, onChange } as SdTableExternalFilter;
        const { set } = render({}, { externalFilters: [item] });
        choose(selector, value);
        expect(set).toHaveBeenCalledOnceWith({ externalFilter: { f: value } });
        expect(onChange).toHaveBeenCalledOnceWith(value);

        set.calls.reset();
        fixture.componentRef.setInput('filter', { applyOn: 'search' });
        fixture.detectChanges();
        choose(selector, value);
        expect(set).not.toHaveBeenCalled();
        expect(onChange).toHaveBeenCalledTimes(2);
      });
    }

    for (const [kind, selector] of [
      ['string', 'sd-input'],
      ['number', 'sd-input-number'],
    ] as const) {
      for (const applyOn of ['commit', 'search'] as const) {
        it(`${kind}: (keyupEnter) applies once with applyOn ${applyOn}`, () => {
          const { set } = render({ applyOn }, { externalFilters: [{ field: 'f', title: 'F', type: kind }] });
          field(selector).triggerEventHandler('modelChange', 5);
          expect(set).not.toHaveBeenCalled();
          field(selector).triggerEventHandler('keyupEnter', null);
          expect(set).toHaveBeenCalledOnceWith({ externalFilter: { f: 5 } });
        });
      }
    }

    it('Enter on an invalid form applies nothing and marks every control touched', () => {
      const { set } = render(
        { applyOn: 'search' },
        {
          externalFilters: [
            { field: 'name', title: 'Name', type: 'string', required: true },
            { field: 'age', title: 'Age', type: 'number' },
          ],
        }
      );
      const controls = Object.values(component.form.controls) as AbstractControl[];
      expect(controls.length).toBe(2);
      expect(controls.map(control => control.touched)).toEqual([false, false]);

      field('sd-input').triggerEventHandler('keyupEnter', null);
      expect(set).not.toHaveBeenCalled();
      expect(controls.map(control => control.touched)).toEqual([true, true]);
    });

    it('keeps the autoId of every field type and of every action', () => {
      const holder = TestBed.createComponent(CustomFieldHolderComponent);
      holder.detectChanges();
      const items = [
        { field: 'name', title: 'Name', type: 'string' },
        { field: 'age', title: 'Age', type: 'number' },
        ...CHOICES.map((choice, index) => ({ ...choice.filter, field: `c${index}` })),
        { field: 'other', title: 'Other', type: 'custom', filterDef: holder.componentInstance.template() },
      ] as SdTableExternalFilter[];
      const row = createRow({ changed: true });
      render({ applyOn: 'search' }, { externalFilters: items, row });
      const has = (id: string) =>
        expect(host().querySelectorAll(`[data-autoid="${id}"]`).length)
          .withContext(id)
          .toBe(1);
      has('forms-input-t-external-name');
      has('forms-input-number-t-external-age');
      CHOICES.forEach((choice, index) => has(`${choice.prefix}-t-external-c${index}`));
      has('t-external-other');
      for (const action of ['clear', 'submit']) has(`components-button-t-external-${action}`);
      row.storageKey.set(STORAGE_KEY);
      fixture.detectChanges();
      for (const action of ['submit', 'options']) has(`components-button-t-external-${action}`);
      expect(button('clear')).withContext('in the menu now').toBeNull();
      holder.destroy();
    });
  });

  describe('unapplied changes (AC-006)', () => {
    const touch = () => {
      component.form.updateValueAndValidity();
      fixture.detectChanges();
    };

    it('shows a red dot described by the pending label after a change and hides it after search', () => {
      render({ applyOn: 'search' });
      expect(component.dirty()).toBeFalse();
      expect(indicator()).toBeNull();

      type('Lan');
      expect(component.dirty()).toBeTrue();
      expect(indicator()).not.toBeNull();
      expect(indicator()!.getAttribute('data-color')).toBe('error');
      const describedBy = button('submit')!.getAttribute('aria-describedby')!;
      expect(host().querySelector(`[id="${describedBy}"]`)!.textContent!.trim()).toBe(t('core.component.table.filter-pending'));

      button('submit')!.click();
      fixture.detectChanges();
      expect(component.dirty()).toBeFalse();
      expect(indicator()).toBeNull();
    });

    it('hides the dot when the value goes back to the applied one, and after clear', () => {
      const row = createRow({ changed: true });
      const { register } = render({ applyOn: 'search' }, { externalFilter: { name: 'An' }, row });
      row.clear.and.callFake(() => register.value.remove());
      type('Lan');
      expect(indicator()).not.toBeNull();
      type('An');
      expect(component.dirty()).toBeFalse();
      expect(indicator()).toBeNull();

      type('Lan');
      expect(indicator()).not.toBeNull();
      button('clear')!.click();
      fixture.detectChanges();
      expect(component.dirty()).toBeFalse();
      expect(indicator()).toBeNull();
    });

    it('treats empty forms as equal, compares dates by instant and arrays in order', () => {
      const { valueSubject } = render(
        { applyOn: 'search' },
        { externalFilter: { name: '', tags: ['a', 'b'], at: '2026-01-02T03:04:05.000Z', range: { from: null, to: null } } }
      );
      const value = component.externalFilter();

      value['name'] = undefined;
      value['range'] = { from: undefined, to: '' };
      value['extra'] = [];
      value['at'] = new Date('2026-01-02T03:04:05.000Z');
      touch();
      expect(component.dirty()).withContext('empty forms and Date vs ISO of the same instant').toBeFalse();

      value['tags'] = ['b', 'a'];
      touch();
      expect(component.dirty()).withContext('array order').toBeTrue();
      value['tags'] = ['a', 'b'];
      touch();
      expect(component.dirty()).toBeFalse();

      value['at'] = new Date('2026-01-02T03:04:06.000Z');
      touch();
      expect(component.dirty()).withContext('another instant').toBeTrue();

      // Mọi lần register phát đều là bản đã áp dụng.
      valueSubject.next({ externalFilter: { ...value } });
      fixture.detectChanges();
      expect(component.dirty()).toBeFalse();
    });

    it('treats a day written with - or / as the same day, so going back to the applied date hides the dot', () => {
      render(
        { applyOn: 'search' },
        {
          externalFilter: { day: '2026-01-02', range: { from: '2026-01-02', to: '2026-01-05' } },
          externalFilters: [
            { field: 'day', title: 'Day', type: 'date' },
            { field: 'range', title: 'Range', type: 'daterange' },
          ],
        }
      );
      const pick = (day: Date) => {
        (field('sd-date').componentInstance as SdDate).formControl.setValue(day);
        fixture.detectChanges();
      };
      expect(indicator()).withContext('on open').toBeNull();
      pick(new Date(2026, 0, 3));
      expect(component.externalFilter()['day']).withContext('what sd-date writes').toBe('2026/01/03');
      expect(indicator()).not.toBeNull();
      pick(new Date(2026, 0, 2));
      expect(component.externalFilter()['day']).toBe('2026/01/02');
      expect(indicator()).withContext('back to the applied day').toBeNull();

      const value = component.externalFilter();
      value['range'] = { from: '2026/01/02', to: '2026/01/05' };
      touch();
      expect(component.dirty()).withContext('range ends').toBeFalse();
      value['range'] = { from: '2026/01/02', to: '2026/01/06' };
      touch();
      expect(component.dirty()).withContext('another end').toBeTrue();
    });

    it('changes the separator of whole date-only text only', () => {
      render({ applyOn: 'search' }, { externalFilter: { code: 'A-1', at: '2026-01-02 10:00' } });
      const value = component.externalFilter();
      value['code'] = 'A/1';
      touch();
      expect(component.dirty()).toBeTrue();
      value['code'] = 'A-1';
      value['at'] = '2026/01/02 10:00';
      touch();
      expect(component.dirty()).toBeTrue();
    });

    it('keeps the applied copy apart from the object the fields edit in place', () => {
      render({ applyOn: 'search' }, { externalFilter: { name: 'An' } });
      component.externalFilter()['name'] = 'Lan';
      touch();
      expect(component.dirty()).toBeTrue();
    });

    it('accepts a custom value that points back to itself', () => {
      const root: Record<string, unknown> = { id: 'root' };
      const leaf = { id: 'leaf', parent: root };
      root['children'] = [leaf];
      const { set } = render({ applyOn: 'search' });
      expect(() => set({ externalFilter: { node: leaf } })).not.toThrow();
      fixture.detectChanges();
      expect(component.externalFilter()['node']).toEqual(leaf);
      expect(component.dirty()).toBeFalse();
    });

    it('drops an edit nobody applied: the next instance on the same register shows the applied value, without the dot', () => {
      const register = TestBed.runInInjectionContext(() => new SdTableFilterService()).register(undefined, {
        id: `remount-${Math.random()}`,
        columns: [],
        externalFilters: filters,
        filterDefs: [],
      });
      register.value.set({ externalFilter: { name: 'An', status: undefined } });
      let emitted: TableFilterValue | undefined;
      const subscription = register.value.observer.subscribe(value => (emitted = value));
      const name = () => host().querySelector<HTMLInputElement>('sd-input input')!.value;

      render({ applyOn: 'search' }, { register });
      type('Lan');
      expect(indicator()).not.toBeNull();
      expect(emitted!.externalFilter!['name']).withContext('what the table holds as applied').toBe('An');

      fixture.destroy();
      fixture = TestBed.createComponent(ExternalFilterComponent);
      component = fixture.componentInstance;
      render({ applyOn: 'search' }, { register });
      expect(name()).toBe('An');
      expect(component.dirty()).toBeFalse();
      expect(indicator()).toBeNull();
      subscription.unsubscribe();
    });

    it('counts updateFilter (notReload) as applied', () => {
      const { set } = render({ applyOn: 'search' });
      type('Lan');
      expect(component.dirty()).toBeTrue();
      component.updateFilter();
      fixture.detectChanges();
      expect(set).toHaveBeenCalledOnceWith({ externalFilter: { name: 'Lan' }, notReload: true });
      expect(component.dirty()).toBeFalse();
    });
  });
});

/** Bảng (OnPush) chèn hai template của external-filter vào hàng khác (gộp với quick search). */
@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ExternalFilterComponent, NgTemplateOutlet],
  template: `
    <external-filter #ef embedded autoId="t" [filter]="filter" [externalFilters]="filters" [filterRegister]="register" [row]="row" />
    <div class="slot" style="display: flex; flex-wrap: wrap; width: 1200px">
      <ng-container [ngTemplateOutlet]="ef.fieldsTemplate()" />
      <ng-container [ngTemplateOutlet]="ef.actionsTemplate()" />
    </div>
  `,
})
class EmbeddedHostComponent {
  filter: SdTableOptionFilter = { applyOn: 'search' };
  filters: SdTableExternalFilter[] = [
    { field: 'name', title: 'Name', type: 'string' },
    { field: 'code', title: 'Code', type: 'string' },
  ];
  register = createLiveRegister({}, { name: true, code: true }).register;
  readonly row = createRow({ changed: true });
}

describe('ExternalFilterComponent — templates inserted into another row', () => {
  it('renders each field as a direct 220px child of the target row, styled by class, followed by the actions', () => {
    const fixture = TestBed.configureTestingModule({ imports: [EmbeddedHostComponent] }).createComponent(EmbeddedHostComponent);
    fixture.detectChanges();
    const slot = fixture.nativeElement.querySelector('.slot') as HTMLElement;
    const children = Array.from(slot.children) as HTMLElement[];
    expect(children.map(child => child.className.split(' ')[0])).toEqual([
      'sd-external-filter-field',
      'sd-external-filter-field',
      'sd-external-filter-actions',
    ]);
    expect(children[0].getBoundingClientRect().width).toBeCloseTo(220, 0);
    expect(
      Array.from(slot.querySelectorAll('.sd-external-filter-actions button.c-button')).map(entry => entry.getAttribute('data-autoid'))
    ).toEqual(['components-button-t-external-clear', 'components-button-t-external-submit']);
    const ef = fixture.nativeElement.querySelector('external-filter') as HTMLElement;
    expect(getComputedStyle(ef).display).toBe('none');
    fixture.destroy();
  });

  it('refreshes the dot, the clear button and the shown fields inside an OnPush row', async () => {
    const fixture = TestBed.configureTestingModule({ imports: [EmbeddedHostComponent] }).createComponent(EmbeddedHostComponent);
    const { register, row } = fixture.componentInstance;
    row.changed.set(false);
    row.clear.and.callFake(() => {
      register.value.remove();
      row.changed.set(false);
    });
    fixture.detectChanges();
    const slot = fixture.nativeElement.querySelector('.slot') as HTMLElement;
    const button = (name: string) => slot.querySelector<HTMLButtonElement>(`[data-autoid="components-button-t-external-${name}"]`)!;
    const dot = () => button('submit').closest('sd-button')!.querySelector('.sd-button__indicator');
    const clearVisible = () => getComputedStyle(button('clear')).visibility === 'visible';
    expect([dot(), clearVisible()]).toEqual([null, false]);

    const input = slot.querySelector('input')!;
    input.value = 'Lan';
    input.dispatchEvent(new Event('input'));
    row.changed.set(true);
    fixture.detectChanges();
    expect(dot()).not.toBeNull();
    expect(clearVisible()).toBeTrue();

    expect(slot.querySelectorAll('.sd-external-filter-field').length).toBe(2);
    register.configuration.set({ inlineExternal: { name: true, code: false } });
    fixture.detectChanges();
    expect(slot.querySelectorAll('.sd-external-filter-field').length).toBe(1);
    expect(slot.querySelector('[data-autoid="forms-input-t-external-code"]')).toBeNull();
    expect(dot()).withContext('the edit is still pending').not.toBeNull();

    button('clear').focus();
    button('clear').click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect([dot(), clearVisible()]).toEqual([null, false]);
    expect(document.activeElement).withContext('found in the row it was inserted into').toBe(button('submit'));
    fixture.destroy();
  });
});
