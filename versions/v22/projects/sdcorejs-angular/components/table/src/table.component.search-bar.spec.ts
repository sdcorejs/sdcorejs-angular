import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdViewportService } from '@sdcorejs/angular/services/viewport';
import { LayoutTestTheme } from '../../../testing/layout-theme.spec';
import { SdTableSearchRightDefDirective } from './directives/sd-table-search-right-def.directive';
import { SdTableOption } from './models/table-option.model';
import { TableExportService } from './services/table-export/table-export.service';
import { SdTableOptionFilter } from './services/table-filter/table-filter.model';
import { SdTableOptionSearch, SdTableSearchFilter } from './services/table-filter/table-search.model';
import { SdTable } from './table.component';

interface Row {
  id: number;
  name: string;
  tenantId?: number;
}

const STATUS_OPTION = {
  items: [
    { id: 'new', name: 'Mới' },
    { id: 'done', name: 'Xong' },
  ],
  valueField: 'id',
  displayField: 'name',
};
const TENANTS = [
  { id: 0, name: 'Zero' },
  { id: 1, name: 'One' },
];
const TENANT_OPTION = { items: TENANTS, valueField: 'id', displayField: 'name' };
const ROWS: Row[] = [
  { id: 1, name: 'Alice', tenantId: 0 },
  { id: 2, name: 'Bob', tenantId: 1 },
  { id: 3, name: 'Carol', tenantId: 1 },
];

const NOTE: SdTableSearchFilter = { field: 'note', title: 'Ghi chú', type: 'string' };
const STATUS: SdTableSearchFilter = { field: 'status', title: 'Trạng thái', type: 'values', option: STATUS_OPTION };
const search = (...filters: SdTableSearchFilter[]): SdTableOptionSearch => ({
  containFields: ['name'],
  filters: filters.length ? filters : [NOTE, STATUS],
});

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdTable, SdTableSearchRightDefDirective, LayoutTestTheme],
  template: `
    <sd-layout-test-theme />
    <div [style.width.px]="width()">
      <sd-table [option]="option()" autoId="orders">
        @if (right()) {
          <ng-template sdTableSearchRightDef><button type="button" class="consumer-right">Tạo</button></ng-template>
        }
      </sd-table>
    </div>
  `,
})
class SearchBarHost {
  readonly width = signal(1200);
  readonly right = signal(false);
  readonly loader = jasmine.createSpy('items').and.callFake(() => ({ items: ROWS, total: ROWS.length }));
  readonly option = signal<SdTableOption<Row>>({
    type: 'server',
    items: this.loader,
    columns: [{ field: 'name', type: 'string', title: 'Tên' }],
  });
}

/** `filter.mode: 'search-bar'` trên bảng thật: hàng đầu của card, lần đọc, giá trị dùng chung và ô bắt buộc. */
describe('SdTable search bar', () => {
  let fixture: ComponentFixture<SearchBarHost>;
  let host: SearchBarHost;
  let table: SdTable<Row>;
  const mobile = signal(false);

  const el = () => fixture.nativeElement.querySelector('sd-table') as HTMLElement;
  const query = <E extends HTMLElement = HTMLElement>(selector: string) => el().querySelector<E>(selector);
  const queryAll = (selector: string) => Array.from(el().querySelectorAll<HTMLElement>(selector));
  const surface = () => query('.sd-table-surface')!;
  const row = () => query('sd-table-search-bar');
  const t = (key: string, params?: Record<string, string>) => TestBed.inject(I18nService).t(key, params);
  const landmarks = () => queryAll('[role="search"]');
  const topRadius = () => getComputedStyle(query('.c-container > .c-table')!).borderTopLeftRadius;
  const request = () => host.loader.calls.mostRecent().args[0];
  const paging = () => host.loader.calls.mostRecent().args[1];
  const term = () => query<HTMLInputElement>('input[data-autoid$="-search-term"]')!;
  const note = () => query<HTMLInputElement>('[data-field="note"] input')!;
  const column = () => query<HTMLInputElement>('column-filter input')!;
  const button = (name: 'submit' | 'options' | 'clear') => query<HTMLButtonElement>(`[data-autoid$="-filter-${name}"] button.c-button`);
  const shown = (entry: HTMLElement | null) => !!entry && getComputedStyle(entry).visibility === 'visible';
  const dot = () => query('sd-filter-actions .sd-button__indicator');
  const pending = () => !!query('sd-filter-actions .c-search button.c-fill');

  const settle = () => {
    fixture.detectChanges();
    tick(900);
    flush();
    fixture.detectChanges();
  };
  const mount = (filter: SdTableOptionFilter, setup?: (host: SearchBarHost) => void) => {
    fixture = TestBed.createComponent(SearchBarHost);
    host = fixture.componentInstance;
    host.option().filter = filter;
    setup?.(host);
    settle();
    table = fixture.debugElement.query(By.directive(SdTable)).componentInstance;
  };
  const type = (input: HTMLInputElement, value: string) => {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    return input;
  };
  const enter = (input: HTMLInputElement, init: KeyboardEventInit = {}) => {
    for (const event of ['keydown', 'keyup'])
      input.dispatchEvent(new KeyboardEvent(event, { key: 'Enter', bubbles: true, cancelable: true, ...init }));
    settle();
  };
  const choose = (field: string, value: unknown) => {
    const control = fixture.debugElement.query(By.css(`sd-table-search-bar [data-field="${field}"] sd-select`));
    control.triggerEventHandler('modelChange', value);
    control.triggerEventHandler('sdChange', value);
    settle();
  };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    mobile.set(false);
    TestBed.configureTestingModule({
      imports: [SearchBarHost, NoopAnimationsModule],
      // why: khung Karma hẹp hơn breakpoint điện thoại; ghim desktop.
      providers: [{ provide: SdViewportService, useValue: { isMobile: mobile } }],
    });
  });
  afterEach(() => {
    fixture?.destroy();
    localStorage.clear();
    sessionStorage.clear();
  });

  describe('on the card (R-021)', () => {
    it('is the first row of the card, on one surface with the table and its footer, and the only search landmark', fakeAsync(() => {
      mount({ search: search() });
      const bar = row()!;
      const container = query('.c-container')!;
      expect(surface().firstElementChild).toBe(bar);
      expect(container.parentElement).toBe(surface());
      expect(surface().contains(query('.c-paginator'))).toBeTrue();
      expect(bar.getBoundingClientRect().bottom).toBeLessThanOrEqual(container.getBoundingClientRect().top);
      expect(landmarks()).toEqual([bar]);
      expect(bar.getAttribute('aria-label')).toBe(t('core.component.table.filter'));
      expect(query('sd-section')).toBeNull();
    }));

    it('has the padding, the background and the rounded top of the card; the table under it is square', fakeAsync(() => {
      mount({ search: search() });
      const style = getComputedStyle(row()!);
      expect(style.padding).toBe('12px 16px');
      expect(style.backgroundColor).toBe('rgb(255, 255, 255)');
      expect([style.borderTopLeftRadius, style.borderTopRightRadius]).toEqual(['6px', '6px']);
      expect(topRadius()).toBe('0px');
    }));

    it('stays white with the footer when the application gives its surfaces another colour', fakeAsync(() => {
      mount({ search: search() });
      el().style.setProperty('--sd-surface', 'rgb(248, 250, 252)');
      expect(getComputedStyle(row()!).backgroundColor).toBe('rgb(255, 255, 255)');
      expect(getComputedStyle(query('.c-paginator')!).backgroundColor).toBe('rgb(255, 255, 255)');
    }));

    it('renders the template of the application at the end of the row', fakeAsync(() => {
      mount({ search: search() }, entry => entry.right.set(true));
      expect(query('.sd-search-bar-right .consumer-right')!.textContent).toBe('Tạo');
    }));
  });

  describe('without a row', () => {
    const expectNoRow = () => {
      expect(queryAll('.sd-search-bar-field, sd-filter-actions, .sd-search-bar-keyword')).toEqual([]);
      expect(landmarks()).toEqual([]);
      expect(topRadius()).withContext('the table keeps the corners of the card').toBe('6px');
      expect(query('.c-container')!.getBoundingClientRect().top).toBe(surface().getBoundingClientRect().top);
    };

    it('no filter at all', fakeAsync(() => {
      mount({});
      expectNoRow();
    }));

    it('filter.disabled', fakeAsync(() => {
      mount({ search: search(), savedFilters: { key: 'search-bar-spec' }, disabled: true });
      expectNoRow();
    }));

    it('phone cards, which keep the filters in the filter sheet', fakeAsync(() => {
      mobile.set(true);
      mount({ search: { filters: [NOTE], hideTerm: true } }, entry => {
        entry.option().mobile = { template: { data: item => ({ title: { text: item.name } }) } };
      });
      expect(query('sd-table-mobile-cards')).not.toBeNull();
      expect(row()).toBeNull();
      expect(query('mobile-filter')).not.toBeNull();
    }));

    it('every filter off and no keyword, until the user shows one', fakeAsync(() => {
      mount({ search: { hideTerm: true, filters: [NOTE, STATUS].map(item => ({ ...item, invisible: true })) } });
      expectNoRow();

      table.filterRegister!.configuration.set({ visible: { note: true } });
      settle();
      expect(queryAll('.sd-search-bar-field').length).toBe(1);
      expect(landmarks()).toEqual([row()!]);
      expect(topRadius()).toBe('0px');

      table.filterRegister!.configuration.set({ visible: { note: false } });
      settle();
      expectNoRow();
    }));
  });

  describe('keyword', () => {
    for (const applyOn of ['commit', 'search'] as const) {
      it(`applyOn ${applyOn}: reads on Enter only, and not on the Enter that ends a composition`, fakeAsync(() => {
        mount({ search: search(), applyOn });
        host.loader.calls.reset();
        type(term(), 'Alice');
        tick(900);
        enter(term(), { isComposing: true });
        expect(host.loader).not.toHaveBeenCalled();
        enter(term());
        expect(host.loader).toHaveBeenCalledTimes(1);
        expect(request().search.term).toBe('Alice');
        expect(paging().filters).toEqual([{ operator: 'OR', data: [{ field: 'name', operator: 'CONTAIN', data: 'Alice' }] }]);
      }));
    }

    it('its ✕ clears the keyword alone, in one read', fakeAsync(() => {
      mount({ search: search() });
      enter(type(note(), 'gấp'));
      enter(type(term(), 'Alice'));
      host.loader.calls.reset();
      query<HTMLButtonElement>('.sd-search-bar-keyword .sd-search-field__clear')!.click();
      settle();
      expect(host.loader).toHaveBeenCalledTimes(1);
      expect(request().search.term).toBe('');
      expect(request().search.filters.note).toBe('gấp');
    }));

    it('a term without fields reaches the server in the request and makes no condition', fakeAsync(() => {
      mount({ search: { placeholder: 'Cú pháp riêng' } });
      table.setFilter({ search: { term: 'a:b' } });
      settle();
      expect(request().search).toEqual({ term: 'a:b', filters: {} });
      expect(paging().filters).toEqual([]);
      expect(term().value).toBe('a:b');
    }));
  });

  describe('reads', () => {
    it('applyOn commit: a chosen value reads at once and leaves the typed keyword waiting', fakeAsync(() => {
      mount({ search: search() });
      enter(type(term(), 'Alice'));
      type(term(), 'Carol');
      host.loader.calls.reset();
      choose('status', 'new');
      expect(host.loader).toHaveBeenCalledTimes(1);
      expect(request().search.term).toBe('Alice');
      expect(request().search.filters.status).toBe('new');
      expect(term().value).toBe('Carol');
    }));

    it('applyOn search: the row and the column filters wait, then one press applies all of it in one read', fakeAsync(() => {
      mount({ search: search(), applyOn: 'search' });
      host.loader.calls.reset();
      type(note(), 'gấp');
      choose('status', 'new');
      type(column(), 'An').dispatchEvent(new Event('blur'));
      type(term(), 'Đơn');
      settle();
      expect(host.loader).not.toHaveBeenCalled();
      expect(pending()).toBeTrue();
      button('submit')!.click();
      settle();
      expect(host.loader).toHaveBeenCalledTimes(1);
      expect(request().search).toEqual({ term: 'Đơn', filters: { note: 'gấp', status: 'new' } });
      expect(request().rawColumnFilter.name).toBe('An');
      expect(pending()).toBeFalse();
      expect(dot()).withContext('the table is filtered').not.toBeNull();
    }));

    it('applyOn search: sorting uses the applied values', fakeAsync(() => {
      mount({ search: search(), applyOn: 'search' }, entry => {
        entry.option().sort = { enable: true };
        entry.option().columns[0].sortable = true;
      });
      type(note(), 'gấp');
      host.loader.calls.reset();
      query('th .sd-table-sort-header')!.click();
      settle();
      expect(host.loader).toHaveBeenCalledTimes(1);
      expect(request().search.filters.note).toBeFalsy();
      expect(note().value).toBe('gấp');
      expect(pending()).toBeTrue();
    }));

    for (const applyOn of ['commit', 'search'] as const) {
      it(`applyOn ${applyOn}: the Reload button applies what is on the screen, in one read`, fakeAsync(() => {
        mount({ search: search(), applyOn }, entry => (entry.option().reload = { visible: true }));
        type(note(), 'gấp');
        host.loader.calls.reset();
        query('.c-action button[data-autoid$="-reload"]')!.click();
        settle();
        expect(host.loader).toHaveBeenCalledTimes(1);
        expect(request().search.filters.note).toBe('gấp');
        expect(pending()).toBeFalse();
      }));
    }

    for (const applyOn of ['commit', 'search'] as const) {
      it(`applyOn ${applyOn}: the Reload button goes to the first page when the filters changed, and stays otherwise`, fakeAsync(() => {
        // why: host chỉ có sau mount; đặt tổng 500 trong setup để lần đọc đầu đã có 500 dòng (chạy độc lập, không dựa
        // vào host của spec trước).
        mount({ search: search(), applyOn }, entry => {
          entry.option().reload = { visible: true };
          entry.loader.and.callFake(() => ({ items: ROWS, total: 500 }));
        });
        const reload = query('.c-action button[data-autoid$="-reload"]')!;
        table.paginator()!.pageIndex = 4;
        reload.click();
        settle();
        expect(request().pageNumber).toBe(4);

        type(note(), 'gấp').dispatchEvent(new Event('blur'));
        reload.click();
        settle();
        expect(request().search.filters.note).toBe('gấp');
        expect(request().pageNumber).toBe(0);
        expect(table.paginator()!.pageIndex).toBe(0);

        table.paginator()!.pageIndex = 3;
        reload.click();
        settle();
        expect(request().pageNumber).toBe(3);
      }));
    }

    it('applyOn search: reload() reads with the applied values and keeps the rest waiting', fakeAsync(() => {
      mount({ search: search(), applyOn: 'search' });
      type(note(), 'gấp');
      host.loader.calls.reset();
      table.reload();
      settle();
      expect(host.loader).toHaveBeenCalledTimes(1);
      expect(request().search.filters.note).toBeFalsy();
      expect(pending()).toBeTrue();
    }));

    for (const applyOn of ['commit', 'search'] as const) {
      it(`applyOn ${applyOn}: leaving a column filter right after Enter keeps the read that Enter asked for`, fakeAsync(() => {
        mount({ search: search(), applyOn });
        host.loader.calls.reset();
        const input = type(column(), 'An');
        input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
        input.dispatchEvent(new Event('blur'));
        settle();
        expect(host.loader).toHaveBeenCalledTimes(1);
        expect(request().rawColumnFilter.name).toBe('An');
      }));
    }

    it('exports with the applied values', fakeAsync(() => {
      mount({ search: search(), applyOn: 'search' });
      enter(type(term(), 'Alice'));
      type(term(), 'đang gõ');
      type(note(), 'gấp');
      const service = fixture.debugElement.query(By.directive(SdTable)).injector.get(TableExportService);
      spyOn(service, 'exportCSV').and.callFake(async context => {
        await context.fetchChunk(0, 100);
      });
      void table.exportCSV();
      tick();
      flush();
      expect(request().isExported).toBeTrue();
      expect(request().search.term).toBe('Alice');
      expect(request().search.filters.note).toBeFalsy();
    }));
  });

  describe('clear (R-016)', () => {
    const clear = () => button('clear')!;

    for (const applyOn of ['commit', 'search'] as const) {
      it(`applyOn ${applyOn}: puts everything back to its default in one read, with one onClearFilter and no onChange`, fakeAsync(() => {
        const onClearFilter = jasmine.createSpy('onClearFilter');
        const onChange = jasmine.createSpy('onChange');
        mount({ applyOn, onClearFilter, search: search({ ...NOTE, default: 'mặc định', onChange } as SdTableSearchFilter, STATUS) });
        expect(shown(clear())).withContext('a default is nothing to clear').toBeFalse();
        type(note(), 'gấp');
        choose('status', 'new');
        type(column(), 'An');
        enter(column());
        enter(type(term(), 'Đơn'));
        expect(request().search).toEqual({ term: 'Đơn', filters: { note: 'gấp', status: 'new' } });
        expect(request().rawColumnFilter.name).toBe('An');
        type(term(), 'đang gõ dở');
        onChange.calls.reset();
        host.loader.calls.reset();

        clear().focus();
        clear().click();
        settle();
        expect(host.loader).toHaveBeenCalledTimes(1);
        expect(request().search).toEqual({ term: '', filters: { note: 'mặc định', status: undefined } });
        expect(request().rawColumnFilter.name).toBeFalsy();
        expect([note().value, term().value, column().value]).toEqual(['mặc định', '', '']);
        expect(onClearFilter).toHaveBeenCalledTimes(1);
        expect(onChange).not.toHaveBeenCalled();
        expect(shown(clear())).toBeFalse();
        expect(dot()).toBeNull();
        expect(row()!.contains(document.activeElement)).withContext('the focus stays on the row').toBeTrue();
      }));
    }

    it('leaves required filters and the values the application keeps', fakeAsync(() => {
      mount(
        {
          search: search(
            { ...STATUS, required: true, default: 'new' } as SdTableSearchFilter,
            { field: 'tenant', title: 'Đơn vị', type: 'values', option: TENANT_OPTION, disabled: true },
            NOTE
          ),
        },
        entry => {
          entry.option().columns = [
            { field: 'name', type: 'string', title: 'Tên', filter: { disabled: true } },
            { field: 'id', type: 'number', title: 'Mã', hidden: true },
          ];
        }
      );
      table.setFilter({ search: { filters: { status: 'done', tenant: 1 } }, columnFilter: { name: 'An', id: 1 } });
      settle();
      expect(shown(clear())).withContext('nothing the user can clear').toBeFalse();
      enter(type(note(), 'gấp'));
      expect(shown(clear())).toBeTrue();
      clear().click();
      settle();
      expect(request().search.filters).toEqual({ status: 'done', tenant: 1, note: undefined });
      expect(request().rawColumnFilter).toEqual(jasmine.objectContaining({ name: 'An', id: 1 }));
    }));

    it('a column filter reports the same value again after it was cleared', fakeAsync(() => {
      const onChange = jasmine.createSpy('onChange');
      mount({ search: search() }, entry => {
        entry.option().columns = [{ field: 'name', type: 'string', title: 'Tên', filter: { onChange } }];
      });
      enter(type(column(), 'An'));
      onChange.calls.reset();
      clear().click();
      settle();
      column().dispatchEvent(new Event('blur'));
      settle();
      expect(onChange).not.toHaveBeenCalled();
      enter(type(column(), 'An'));
      expect(onChange).toHaveBeenCalledTimes(1);
    }));

    it('clearFilter() also resets required filters to their default and calls no onClearFilter', fakeAsync(() => {
      const onClearFilter = jasmine.createSpy('onClearFilter');
      mount({ onClearFilter, search: search({ ...STATUS, required: true, default: 'new' } as SdTableSearchFilter, NOTE) });
      choose('status', 'done');
      type(term(), 'đang gõ dở');
      host.loader.calls.reset();
      table.clearFilter();
      settle();
      expect(host.loader).toHaveBeenCalledTimes(1);
      expect(request().search).toEqual({ term: '', filters: { status: 'new', note: undefined } });
      expect(term().value).toBe('');
      expect(onClearFilter).not.toHaveBeenCalled();
    }));
  });

  // Đơn vị, kho: ô bắt buộc lấy giá trị từ một signal dùng chung của ứng dụng.
  describe('a required filter with a shared default', () => {
    const tenant = signal<number | null>(0);
    const hidden = signal(false);
    let changed: jasmine.Spy;
    const mountTenant = (setup?: (host: SearchBarHost) => void, extra: Record<string, unknown> = {}) =>
      mount(
        {
          search: search({
            field: 'tenantId',
            title: 'Đơn vị',
            type: 'values',
            option: TENANT_OPTION,
            required: true,
            default: tenant,
            hidden,
            onChange: changed,
            ...extra,
          } as SdTableSearchFilter),
        },
        setup
      );
    beforeEach(() => {
      tenant.set(0);
      hidden.set(false);
      changed = jasmine.createSpy('onChange').and.callFake((value: number | null) => tenant.set(value));
    });

    it('is in the first request, zero included, and opening the table is not a change', fakeAsync(() => {
      mountTenant();
      expect(host.loader).toHaveBeenCalledTimes(1);
      expect(request().search.filters).toEqual({ tenantId: 0 });
      expect(paging().filters).toEqual([{ field: 'tenantId', operator: 'EQUAL', data: 0 }]);
      expect(changed).not.toHaveBeenCalled();
    }));

    it('also for lazy-values, whose list loads later', fakeAsync(() => {
      const items = jasmine.createSpy('tenants').and.callFake(async () => TENANTS);
      mountTenant(undefined, { type: 'lazy-values', option: { ...TENANT_OPTION, items } });
      expect(items).toHaveBeenCalled();
      expect(request().search.filters).toEqual({ tenantId: 0 });
      expect(changed).not.toHaveBeenCalled();
    }));

    it('follows the application, hidden too, and keeps what the user is entering', fakeAsync(() => {
      mountTenant();
      type(term(), 'đang gõ');
      host.loader.calls.reset();
      tenant.set(1);
      hidden.set(true);
      settle();
      expect(host.loader).toHaveBeenCalledTimes(1);
      expect(request().search).toEqual({ term: '', filters: { tenantId: 1 } });
      expect(paging().filters).toContain({ field: 'tenantId', operator: 'EQUAL', data: 1 });
      expect(query('[data-field="tenantId"]')).toBeNull();
      expect(term().value).toBe('đang gõ');
      expect(changed).not.toHaveBeenCalled();
    }));

    it('runs onChange once when the user picks a value, which the application may share at once', fakeAsync(() => {
      mountTenant();
      host.loader.calls.reset();
      choose('tenantId', 1);
      expect(changed).toHaveBeenCalledOnceWith(1);
      expect(tenant()).toBe(1);
      expect(host.loader).toHaveBeenCalledTimes(1);
    }));

    it('while empty nothing is read, the keyword is off and the empty block names it; the row keeps its height', fakeAsync(() => {
      tenant.set(null);
      mountTenant();
      expect(host.loader).not.toHaveBeenCalled();
      const hint = query('.c-no-data-row .sd-table-required-hint')!;
      expect(hint.textContent!.trim()).toBe(t('core.component.query-bar.required', { label: 'Đơn vị' }));
      expect(term().disabled).toBeTrue();
      expect(term().getAttribute('aria-describedby')).toBe(hint.id);
      const height = row()!.getBoundingClientRect().height;

      tenant.set(1);
      settle();
      expect(host.loader).toHaveBeenCalledTimes(1);
      expect(query('.sd-table-required-hint')).toBeNull();
      expect(row()!.getBoundingClientRect().height).toBe(height);
      const enterHint = document.getElementById(term().getAttribute('aria-describedby')!);
      expect(enterHint?.textContent?.trim()).toBe(t('core.component.table.quick-search.enter'));
    }));

    it('still blocks the read and is named when it is hidden', fakeAsync(() => {
      mountTenant();
      host.loader.calls.reset();
      tenant.set(null);
      hidden.set(true);
      settle();
      expect(host.loader).not.toHaveBeenCalled();
      expect(table.dataItems).toEqual([]);
      expect(query('.sd-table-required-hint')!.textContent!.trim()).toBe(t('core.component.query-bar.required', { label: 'Đơn vị' }));
    }));

    it('a local table loads once the value is there, then filters its rows', fakeAsync(() => {
      tenant.set(null);
      const items = jasmine.createSpy('local items').and.returnValue(ROWS);
      mountTenant(entry => entry.option.update(option => ({ ...option, type: 'local', items }) as SdTableOption<Row>));
      expect(items).not.toHaveBeenCalled();
      tenant.set(1);
      settle();
      expect(items).toHaveBeenCalledTimes(1);
      expect(table.dataItems.map(item => item.id)).toEqual([2, 3]);
    }));

    it('clearFilter() takes the latest shared value', fakeAsync(() => {
      mountTenant();
      type(term(), 'đang gõ');
      tenant.set(1);
      settle();
      table.clearFilter();
      settle();
      expect(term().value).toBe('');
      expect(request().search).toEqual({ term: '', filters: { tenantId: 1 } });
      expect(changed).not.toHaveBeenCalled();
    }));
  });

  describe('other changes of the application', () => {
    it('a shared default that changes does not apply or drop what waits for Search', fakeAsync(() => {
      const kind = signal('new');
      mount({ applyOn: 'search', search: search({ ...STATUS, default: kind } as SdTableSearchFilter, NOTE) });
      type(note(), 'gấp');
      host.loader.calls.reset();
      kind.set('done');
      settle();
      expect(host.loader).toHaveBeenCalledTimes(1);
      expect(request().search.filters).toEqual({ status: 'done', note: undefined });
      expect(note().value).toBe('gấp');
      expect(pending()).toBeTrue();
    }));

    it('follows an option that adds or drops filters and the keyword', fakeAsync(() => {
      const code: SdTableSearchFilter = { field: 'code', title: 'Mã', type: 'string', required: true, default: 'A1' };
      const parts = () => [queryAll('.sd-search-bar-field').length, !!term()];
      mount({ search: { hideTerm: true, filters: [code] } });
      expect(parts()).toEqual([1, false]);
      const swap = (filter: SdTableOptionFilter) => {
        host.loader.calls.reset();
        host.option.update(current => ({ ...current, filter }));
        settle();
      };
      swap({ search: search(code, STATUS) });
      expect(parts()).toEqual([2, true]);
      expect(host.loader).toHaveBeenCalledTimes(1);
      expect(request().search.filters.code).toBe('A1');

      host.loader.calls.reset();
      type(query<HTMLInputElement>('[data-field="code"] input')!, '');
      choose('status', 'new');
      expect(host.loader).withContext('a required box is empty').not.toHaveBeenCalled();

      swap({ search: search(STATUS) });
      expect(parts()).toEqual([1, true]);
      expect(host.loader).toHaveBeenCalledTimes(1);
      expect('code' in request().search.filters).toBeFalse();
      swap({});
      expect(row()).toBeNull();
    }));
  });
});
