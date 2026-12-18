import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flush, flushMicrotasks, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { SdQueryBar } from '@sdcorejs/angular/components/query-bar';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdViewportService } from '@sdcorejs/angular/services/viewport';
import { Filter, PagingReq } from '@sdcorejs/utils/models';
import { SD_TABLE_CONFIGURATION } from './configurations';
import { SdTableSearchRightDefDirective } from './directives/sd-table-search-right-def.directive';
import { SdTableOption } from './models/table-option.model';
import { SdConvertToPagingReq, SdTableFilterRequest } from './services/table-filter/table-filter.model';
import { SdTable } from './table.component';

// sd-table `filter.mode: 'query-bar'`: one input that holds every condition and the search term. It edits the same filter
// values as the search bar: reads, cache, required filters and callbacks behave the same.

interface Order {
  id: number;
  code: string;
  total: number;
  status: string;
}

type ServerOption = Extract<SdTableOption<Order>, { type: 'server' }>;

const STATUSES = [
  { id: 'new', name: 'Mới' },
  { id: 'paid', name: 'Đã trả' },
];
const WAREHOUSES = [
  { id: 'hn', name: 'Hà Nội' },
  { id: 'hcm', name: 'Hồ Chí Minh' },
];

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdTable, SdTableSearchRightDefDirective],
  template: `<sd-table [option]="option" autoId="orders">
    <ng-template sdTableSearchRightDef><button type="button" class="consumer-action">Xuất</button></ng-template>
  </sd-table>`,
})
class QueryBarHost {
  option!: ServerOption;
}

describe('SdTable filter.mode query-bar', () => {
  let fixture: ComponentFixture<QueryBarHost>;
  let table: SdTable<Order>;
  let loader: jasmine.Spy;
  let reads: ((page: { items: Order[]; total: number }) => void)[];
  const mobile = signal(false);
  const spies = {
    column: jasmine.createSpy('column onChange'),
    status: jasmine.createSpy('status onChange'),
    warehouse: jasmine.createSpy('warehouse onChange'),
    operator: jasmine.createSpy('operatorChange'),
    clear: jasmine.createSpy('onClearFilter'),
    onFilter: jasmine.createSpy('onFilter'),
  };

  const buildOption = (filter: Partial<NonNullable<ServerOption['filter']>> = {}): ServerOption => ({
    type: 'server',
    items: loader,
    onFilter: spies.onFilter,
    columns: [
      {
        field: 'code',
        title: 'Mã đơn',
        type: 'string',
        filter: { onChange: spies.column, operator: { enable: true, default: 'CONTAIN', list: ['CONTAIN', 'EQUAL'] } },
      },
      { field: 'total', title: 'Tổng tiền', type: 'number', align: 'right' },
      { field: 'status', title: 'Trạng thái', type: 'values', option: { items: STATUSES, valueField: 'id', displayField: 'name' } },
    ],
    filter: {
      mode: 'query-bar',
      search: {
        containFields: ['code'],
        placeholder: 'Mã đơn…',
        filters: [
          {
            field: 'warehouseId',
            title: 'Kho xuất',
            type: 'values',
            option: { items: WAREHOUSES, valueField: 'id', displayField: 'name' },
            onChange: spies.warehouse,
          },
          {
            field: 'status',
            title: 'Trạng thái',
            type: 'values',
            option: { items: STATUSES, valueField: 'id', displayField: 'name', selection: 'MULTIPLE' },
            onChange: spies.status,
          },
          { field: 'note', title: 'Ghi chú', type: 'string', invisible: true },
        ],
      },
      operatorChange: spies.operator,
      onClearFilter: spies.clear,
      ...filter,
      // why: `commit` và các spec chip bên dưới đi qua popover của chip; spec của editor mặc định (inline) nằm trong
      // describe 'chip editor' và bỏ ghim này.
      queryBar: { editor: 'popover', ...filter.queryBar },
    } as ServerOption['filter'],
  });

  const configure = (isMobile = false) => {
    mobile.set(isMobile);
    TestBed.configureTestingModule({
      imports: [QueryBarHost, NoopAnimationsModule],
      providers: [{ provide: SdViewportService, useValue: { isMobile: mobile } }],
    });
  };

  const settle = () => {
    fixture.detectChanges();
    tick(900);
    flush();
    fixture.detectChanges();
  };

  const mount = (option: ServerOption) => {
    fixture = TestBed.createComponent(QueryBarHost);
    fixture.componentInstance.option = option;
    settle();
    table = fixture.debugElement.query(By.directive(SdTable)).componentInstance;
  };

  const bar = (): SdQueryBar => fixture.debugElement.query(By.directive(SdQueryBar))?.componentInstance;
  const el = (): HTMLElement => fixture.nativeElement.querySelector('sd-table');
  const indexOf = (key: string) =>
    bar()
      .filters()
      .findIndex(filter => (filter as { field?: string }).field === key);
  const chipOf = (key: string) => bar().filters()[indexOf(key)];
  const chipKeys = () =>
    bar()
      .filters()
      .map(filter => (filter as { field: string }).field);
  const filterOf = (option: ServerOption, field: string) => option.filter!.search!.filters!.find(item => item.field === field)!;

  /** The one input of the bar. Enter there takes the text as the search term. */
  const input = () => el().querySelector('sd-query-bar input[role="combobox"]') as HTMLInputElement;
  const term = () => el().querySelector('sd-query-bar sd-query-term-chip .c-term-label')?.textContent?.trim();
  const type = (text: string) => {
    input().focus();
    input().value = text;
    input().dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
  };
  const press = (key: string) => {
    input().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    settle();
  };

  const searchButton = () => el().querySelector('sd-query-bar .c-search button.c-button') as HTMLButtonElement;
  /** ✕ at the end of the input, or the Clear button next to Search with `applyOn: 'search'`. */
  const clearButton = () =>
    el().querySelector('sd-query-bar .c-query-bar__clear, sd-query-bar sd-filter-actions .c-clear button') as HTMLButtonElement;
  const clearShown = () => getComputedStyle(clearButton()).visibility === 'visible';
  /** The Search button is filled while something is not applied yet. */
  const pending = () => searchButton().classList.contains('c-fill');

  /** Commits a popover edit of `key` the way the chip popover does when it closes. */
  const commit = (key: string, next: Partial<Filter>) => {
    let index = indexOf(key);
    if (index < 0) {
      bar().openField(key);
      fixture.detectChanges();
      index = indexOf(key);
    }
    bar().openChipPopover(index);
    bar().onChipPopoverCommit({ ...bar().filters()[index], ...next } as Filter);
    settle();
  };

  const pagingOf = (call: jasmine.CallInfo<jasmine.Func>): PagingReq => call.args[1];

  beforeEach(() => {
    reads = [];
    loader = jasmine.createSpy('items').and.callFake(() => Promise.resolve({ items: [], total: 0 }));
    Object.values(spies).forEach(spy => spy.calls.reset());
  });

  afterEach(() => fixture?.destroy());

  describe('rendering', () => {
    beforeEach(() => configure());

    it('shows the search bar when filter.mode is not set', fakeAsync(() => {
      mount(buildOption({ mode: undefined }));
      expect(el().getAttribute('data-filter-mode')).toBe('search-bar');
      expect(el().querySelector('sd-query-bar')).toBeNull();
      expect(el().querySelector('sd-table-search-bar')).not.toBeNull();
      expect(el().querySelector('thead column-filter')).not.toBeNull();
    }));

    it('replaces the search bar and the column filters with one query bar', fakeAsync(() => {
      mount(buildOption());
      expect(el().getAttribute('data-filter-mode')).toBe('query-bar');
      expect(el().querySelector('sd-table-search-bar')).toBeNull();
      expect(el().querySelector('thead column-filter')).toBeNull();
      expect(el().querySelector('.c-filter-header')).toBeNull();
      const queryBar = el().querySelector('.sd-table-surface > sd-query-bar') as HTMLElement;
      expect(queryBar).not.toBeNull();
      expect(queryBar.getAttribute('role')).toBe('search');
      expect(queryBar.getAttribute('aria-label')).toBe(TestBed.inject(I18nService).t('core.component.table.filter'));
      expect(queryBar.getAttribute('data-autoid')).toBe('components-table-orders-query-bar');
      expect(queryBar.querySelector('.c-query-bar.c-appearance-flush')).not.toBeNull();
      expect(queryBar.querySelector('.consumer-action')).not.toBeNull();
      expect(queryBar.querySelectorAll('input').length).withContext('one input').toBe(1);
      expect(input().placeholder).toBe('Mã đơn…');
      expect(input().getAttribute('data-autoid')).toBe('components-table-orders-query-bar-search');
    }));

    it('starts empty and lists every condition, the filters of the search bar first', fakeAsync(() => {
      mount(buildOption());
      expect(chipKeys()).toEqual([]);
      const keys = bar()
        .pickerFields()
        .map(field => field.key);
      // why: cột "Trạng thái" trùng field với một ô của filter.search nên chỉ có một điều kiện. Trên Query bar `invisible`
      // không có tác dụng: "Ghi chú" vẫn nằm trong danh sách.
      expect(keys).toEqual(['search:warehouseId', 'search:status', 'search:note', 'column:code', 'column:total']);
    }));

    it('keeps the chips of queryBar.pinned on the bar, also empty', fakeAsync(() => {
      mount(buildOption({ queryBar: { pinned: ['note', 'code'] } }));
      expect(chipKeys()).toEqual(['search:note', 'column:code']);
      commit('column:code', { data: 'DH' });
      table.clearFilter();
      settle();
      expect(chipKeys()).toEqual(['search:note', 'column:code']);
      expect(chipOf('column:code').operator).toBe('CONTAIN');
    }));

    it('lists the columns in the order the user gave them, and drops a column they hide unless it filters', fakeAsync(() => {
      mount(buildOption());
      const config = table.configuration()!;
      const [code, total, status] = config.firstColumns;
      const show = (...columns: (typeof config.firstColumns)[number][]) => {
        const fields = new Set(config.firstColumns.map(column => column.field));
        const ids = (all: string[]) => [...columns.map(column => column.field), ...all.filter(id => !fields.has(id))];
        table.configuration.set({
          ...config,
          firstColumns: columns,
          firstHeaders: ids(config.firstHeaders),
          displayedColumns: ids(config.displayedColumns),
        });
        settle();
      };
      show(total, code, status);
      const listed = () =>
        [
          ...chipKeys(),
          ...bar()
            .pickerFields()
            .map(field => field.key),
        ].filter(key => key.startsWith('column:'));
      expect(listed()).toEqual(['column:total', 'column:code']);
      commit('column:total', { data: 5 });
      show(status);
      expect(listed()).withContext('total still filters, so its chip stays').toEqual(['column:total']);
      bar().removeFilter(indexOf('column:total'));
      settle();
      expect(listed()).toEqual([]);
    }));

    it('sends the same request as the search bar for the same edits', fakeAsync(() => {
      mount(buildOption());
      commit('search:warehouseId', { data: 'hn' });
      commit('search:status', { data: ['new', 'paid'] });
      commit('column:code', { operator: 'EQUAL', data: 'DH-1' });
      const option = table.tableOption()!;
      const expected = SdConvertToPagingReq(
        {
          search: { term: '', filters: { warehouseId: 'hn', status: ['new', 'paid'] } },
          columnOperator: { code: 'EQUAL' },
          rawColumnFilter: { code: 'DH-1' },
          pageNumber: 0,
          pageSize: 20,
        } as SdTableFilterRequest,
        { columns: option.columns, search: option.filter!.search }
      );
      expect(pagingOf(loader.calls.mostRecent()).filters).toEqual(expected.filters);
    }));

    it('keeps the search bar on mobile', fakeAsync(() => {
      mobile.set(true);
      mount(buildOption());
      expect(el().getAttribute('data-filter-mode')).toBe('search-bar');
      expect(el().querySelector('sd-query-bar')).toBeNull();
      expect(el().querySelector('sd-table-search-bar')).not.toBeNull();
    }));

    it('switches with the viewport and keeps the applied values', fakeAsync(() => {
      mount(buildOption());
      commit('column:total', { data: 5 });
      mobile.set(true);
      settle();
      expect(el().querySelector('sd-query-bar')).toBeNull();
      expect(table.getFilterRequest().rawColumnFilter).toEqual(jasmine.objectContaining({ total: 5 }));
      mobile.set(false);
      settle();
      expect(chipOf('column:total')).toEqual(jasmine.objectContaining({ data: 5 }));
    }));

    it('takes filter.mode and filter.queryBar from SD_TABLE_CONFIGURATION', fakeAsync(() => {
      TestBed.resetTestingModule();
      mobile.set(false);
      TestBed.configureTestingModule({
        imports: [QueryBarHost, NoopAnimationsModule],
        providers: [
          { provide: SdViewportService, useValue: { isMobile: mobile } },
          { provide: SD_TABLE_CONFIGURATION, useValue: { filter: { mode: 'query-bar', queryBar: { pinned: ['note'] } } } },
        ],
      });
      mount(buildOption({ mode: undefined }));
      expect(el().getAttribute('data-filter-mode')).toBe('query-bar');
      expect(chipKeys()).toEqual(['search:note']);
    }));
  });

  // The bar of sd-table edits chips on the bar by default; `queryBar.editor: 'popover'` keeps the popover chips.
  describe('chip editor', () => {
    const inlineChips = () => el().querySelectorAll('sd-query-bar sd-query-inline-value-chip, sd-query-bar sd-query-inline-chip');
    /** `buildOption` without the popover pin: the editor comes from the table default or SD_TABLE_CONFIGURATION. */
    const defaultEditor = (option = buildOption()) => {
      delete option.filter!.queryBar!.editor;
      return option;
    };

    it('edits chips on the bar by default', fakeAsync(() => {
      configure();
      mount(defaultEditor(buildOption({ queryBar: { pinned: ['status'] } })));
      expect(table.queryBarOption()!.mode).toBe('inline');
      expect(bar().resolvedMode()).toBe('inline');
      expect(bar().filters().length).toBe(1);
      expect(inlineChips().length).toBe(bar().filters().length);
      expect(bar().popoverChips().length).toBe(0);
    }));

    it('keeps the popover chips with queryBar.editor popover', fakeAsync(() => {
      configure();
      mount(buildOption({ queryBar: { editor: 'popover', pinned: ['status'] } }));
      expect(bar().resolvedMode()).toBe('popover');
      expect(bar().filters().length).toBe(1);
      expect(inlineChips().length).toBe(0);
      expect(bar().popoverChips().length).toBe(bar().filters().length);
    }));

    it('takes queryBar.editor from SD_TABLE_CONFIGURATION, and the option wins', fakeAsync(() => {
      mobile.set(false);
      TestBed.configureTestingModule({
        imports: [QueryBarHost, NoopAnimationsModule],
        providers: [
          { provide: SdViewportService, useValue: { isMobile: mobile } },
          { provide: SD_TABLE_CONFIGURATION, useValue: { filter: { queryBar: { editor: 'popover' } } } },
        ],
      });
      mount(defaultEditor());
      expect(bar().resolvedMode()).toBe('popover');
      fixture.destroy();
      mount(buildOption({ queryBar: { editor: 'inline' } }));
      expect(bar().resolvedMode()).toBe('inline');
    }));

    it('marks an empty required chip invalid and points it at the hint', fakeAsync(() => {
      configure();
      const option = defaultEditor();
      filterOf(option, 'warehouseId').required = true;
      mount(option);
      const control = inlineChips()[indexOf('search:warehouseId')].querySelector('[aria-invalid="true"]') as HTMLElement;
      const hint = el().querySelector('.sd-table-required-hint') as HTMLElement;
      expect(control).not.toBeNull();
      expect(control.getAttribute('aria-describedby')!.split(' ')).toContain(hint.id);
    }));

    it('reads once when an inline chip commits a change, and not when nothing changed', fakeAsync(() => {
      configure();
      mount(defaultEditor(buildOption({ queryBar: { pinned: ['status'] } })));
      loader.calls.reset();
      bar().onInlineCommit(indexOf('search:status'), ['new']);
      settle();
      expect(loader).toHaveBeenCalledTimes(1);
      expect(table.getFilterRequest().search?.filters).toEqual(jasmine.objectContaining({ status: ['new'] }));
      bar().onInlineCommit(indexOf('search:status'), ['new']);
      settle();
      expect(loader).toHaveBeenCalledTimes(1);
    }));

    it('focuses the chip of a column from its header filter icon, which opens no popup', fakeAsync(() => {
      configure();
      mount(defaultEditor(buildOption({ queryBar: { pinned: ['status'] } })));
      const trigger = el().querySelector('[data-autoid="components-table-orders-filter-trigger-status"]') as HTMLButtonElement;
      expect(trigger.hasAttribute('aria-haspopup')).toBeFalse();
      trigger.click();
      fixture.detectChanges();
      tick();
      fixture.detectChanges();
      expect(inlineChips()[indexOf('search:status')].contains(document.activeElement)).toBeTrue();
    }));

    it('declares the menu the header filter icon opens for a column without a chip', fakeAsync(() => {
      configure();
      mount(defaultEditor());
      const trigger = el().querySelector('[data-autoid="components-table-orders-filter-trigger-code"]') as HTMLButtonElement;
      const total = el().querySelector('[data-autoid="components-table-orders-filter-trigger-total"]') as HTMLButtonElement;
      expect(indexOf('column:code')).toBe(-1);
      expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
      expect(total.hasAttribute('aria-haspopup')).withContext('one operator: the value is typed into the new chip').toBeFalse();
      trigger.click();
      fixture.detectChanges();
      tick();
      fixture.detectChanges();
      expect(bar().building()?.field.key).toBe('column:code');
      expect(bar().building()?.step).toBe('operator');
      bar().cancelBuild();
      settle();
    }));
  });

  describe('applying', () => {
    beforeEach(() => configure());

    it('reads once when a popover closes with a change, and not when nothing changed', fakeAsync(() => {
      mount(buildOption());
      loader.calls.reset();
      commit('column:total', { data: 5 });
      expect(loader).toHaveBeenCalledTimes(1);
      commit('column:total', { data: 5 });
      expect(loader).toHaveBeenCalledTimes(1);
    }));

    it('reads once when a chip with a value is removed', fakeAsync(() => {
      mount(buildOption());
      commit('column:total', { data: 5 });
      loader.calls.reset();
      bar().removeFilter(indexOf('column:total'));
      settle();
      expect(loader).toHaveBeenCalledTimes(1);
      expect(table.getFilterRequest().rawColumnFilter['total' as never]).toBeNull();
    }));

    it('does not send the text still being typed when a chip applies', fakeAsync(() => {
      mount(buildOption());
      type('DH');
      loader.calls.reset();
      commit('column:total', { data: 5 });
      expect(loader).toHaveBeenCalledTimes(1);
      expect(table.getFilterRequest().search?.term).toBe('');
      expect(JSON.stringify(pagingOf(loader.calls.mostRecent()).filters)).not.toContain('DH');
      expect(input().value).withContext('the typed text stays in the input').toBe('DH');
    }));

    for (const applyOn of ['commit', 'search'] as const) {
      it(`reads once on Enter in the input, which turns the text into the term chip (${applyOn})`, fakeAsync(() => {
        mount(buildOption({ applyOn }));
        loader.calls.reset();
        type('  DH-9 ');
        press('Enter');
        expect(loader).toHaveBeenCalledTimes(1);
        expect(table.getFilterRequest().search?.term).toBe('DH-9');
        expect(term()).toBe('DH-9');
        expect(input().value).toBe('');

        (el().querySelector('sd-query-term-chip .c-term-remove') as HTMLButtonElement).click();
        settle();
        expect(term()).toBeUndefined();
        expect(loader)
          .withContext('removing the term')
          .toHaveBeenCalledTimes(applyOn === 'commit' ? 2 : 1);
        searchButton()?.click();
        settle();
        expect(table.getFilterRequest().search?.term).toBe('');
        expect(loader).toHaveBeenCalledTimes(2);
      }));
    }

    it('sends the conditions and the term of one Search together, in one read', fakeAsync(() => {
      mount(buildOption({ applyOn: 'search' }));
      commit('column:total', { data: 5 });
      type('DH');
      loader.calls.reset();
      searchButton().click();
      settle();
      expect(loader).toHaveBeenCalledTimes(1);
      const request = table.getFilterRequest();
      expect(request.search?.term).toBe('DH');
      expect(request.rawColumnFilter).toEqual(jasmine.objectContaining({ total: 5 }));
      expect(pending()).toBeFalse();
    }));

    it('stores an operator change on an empty column without reading', fakeAsync(() => {
      mount(buildOption({ queryBar: { pinned: ['code'] } }));
      loader.calls.reset();
      commit('column:code', { operator: 'EQUAL' });
      expect(loader).not.toHaveBeenCalled();
      expect(table.getFilterRequest().columnOperator['code' as never]).toBe('EQUAL');
    }));

    it('waits for the Search button with applyOn search', fakeAsync(() => {
      mount(buildOption({ applyOn: 'search' }));
      loader.calls.reset();
      commit('column:total', { data: 5 });
      commit('search:status', { data: ['new'] });
      expect(loader).not.toHaveBeenCalled();
      searchButton().click();
      settle();
      expect(loader).toHaveBeenCalledTimes(1);
      expect(pagingOf(loader.calls.mostRecent()).filters).toEqual([
        { field: 'status', operator: 'IN', data: ['new'] },
        { field: 'total', operator: 'EQUAL', data: 5 },
      ] as Filter[]);
    }));

    it('runs the filter callbacks like the search bar, and never on init', fakeAsync(() => {
      mount(buildOption());
      expect(spies.column).not.toHaveBeenCalled();
      expect(spies.warehouse).not.toHaveBeenCalled();
      expect(spies.status).not.toHaveBeenCalled();
      expect(spies.operator).not.toHaveBeenCalled();

      commit('search:warehouseId', { data: 'hcm' });
      expect(spies.warehouse).toHaveBeenCalledOnceWith('hcm');

      commit('search:status', { data: ['paid'] });
      expect(spies.status).toHaveBeenCalledOnceWith(['paid']);

      commit('column:code', { operator: 'EQUAL', data: 'DH' });
      const column = table.tableOption()!.columns[0];
      expect(spies.column).toHaveBeenCalledOnceWith('DH', column, table.columnFilter);
      expect(spies.operator).toHaveBeenCalledOnceWith(column, 'EQUAL');
      expect(table.columnFilter['code']).toBe('DH');

      commit('column:code', { operator: 'EQUAL', data: 'DH' });
      expect(spies.column).toHaveBeenCalledTimes(1);
    }));

    it('defers outside changes while a chip popover is open', fakeAsync(() => {
      mount(buildOption({ queryBar: { pinned: ['status'] } }));
      bar().openChipPopover(indexOf('search:status'));
      const before = bar().filters();
      table.setFilter({ columnFilter: { total: 9 } });
      fixture.detectChanges();
      expect(bar().filters()).toBe(before);
      bar().onChipPopoverCommit(chipOf('search:status'));
      settle();
      expect(chipOf('column:total')).toEqual(jasmine.objectContaining({ data: 9 }));
    }));

    it('keeps unapplied edits of other chips when the filter changes from outside (applyOn search)', fakeAsync(() => {
      mount(buildOption({ applyOn: 'search' }));
      commit('column:total', { data: 5 });
      table.filterRegister.value.set({ search: { term: '', filters: { status: ['paid'] } } });
      settle();
      expect(chipOf('search:status')).toEqual(jasmine.objectContaining({ data: ['paid'] }));
      expect(chipOf('column:total')).toEqual(jasmine.objectContaining({ data: 5 }));
      // why: setFilter() của ứng dụng thì ghi đè cả phần đang nhập; không nêu columnFilter là bỏ lọc dưới cột.
      table.setFilter({ search: { filters: { status: ['new'] } } });
      settle();
      expect(chipOf('search:status')).toEqual(jasmine.objectContaining({ data: ['new'] }));
      expect(indexOf('column:total')).toBe(-1);
    }));

    it('shows the chip of a hidden column that filters with NOT_NULL, and Clear', fakeAsync(() => {
      const option = buildOption();
      option.columns[0] = {
        ...option.columns[0],
        invisible: true,
        filter: { operator: { enable: true, default: 'CONTAIN', list: ['CONTAIN', 'EQUAL', 'NOT_NULL'] } },
      } as (typeof option.columns)[number];
      mount(option);
      expect(indexOf('column:code')).toBe(-1);
      table.filterRegister!.value.set({ columnOperator: { code: 'NOT_NULL' }, columnFilter: { code: null } });
      settle();
      expect(indexOf('column:code')).toBeGreaterThanOrEqual(0);
      expect(chipOf('column:code').operator).toBe('NOT_NULL');
      expect(clearShown()).toBeTrue();
    }));

    it('keeps the identity of unchanged chips across reads', fakeAsync(() => {
      mount(buildOption({ queryBar: { pinned: ['warehouseId'] } }));
      const pinned = chipOf('search:warehouseId');
      commit('column:total', { data: 5 });
      expect(chipOf('search:warehouseId')).toBe(pinned);
    }));
  });

  // `filter.applyOn`: the option, then SD_TABLE_CONFIGURATION.filter, then 'commit'.
  describe('filter.applyOn', () => {
    const configureWith = (applyOn: 'commit' | 'search') => {
      mobile.set(false);
      TestBed.configureTestingModule({
        imports: [QueryBarHost, NoopAnimationsModule],
        providers: [
          { provide: SdViewportService, useValue: { isMobile: mobile } },
          { provide: SD_TABLE_CONFIGURATION, useValue: { filter: { applyOn } } },
        ],
      });
    };

    it('applies every commit when applyOn is not set', fakeAsync(() => {
      configure();
      mount(buildOption());
      expect(bar().resolvedApplyOn()).toBe('commit');
      expect(table.tableOption()!.filter!.applyOn).withContext('the default is read, not written into the option').toBeUndefined();
      loader.calls.reset();
      commit('search:status', { data: ['new'] });
      expect(loader).toHaveBeenCalledTimes(1);
    }));

    it('applies every commit with applyOn commit', fakeAsync(() => {
      configure();
      mount(buildOption({ applyOn: 'commit' }));
      expect(bar().resolvedApplyOn()).toBe('commit');
      loader.calls.reset();
      commit('search:status', { data: ['new'] });
      expect(loader).toHaveBeenCalledTimes(1);
    }));

    it('passes applyOn search to the bar', fakeAsync(() => {
      configure();
      mount(buildOption({ applyOn: 'search' }));
      expect(bar().resolvedApplyOn()).toBe('search');
    }));

    it('takes applyOn search from SD_TABLE_CONFIGURATION and waits for the Search button', fakeAsync(() => {
      configureWith('search');
      mount(buildOption());
      expect(bar().resolvedApplyOn()).toBe('search');
      loader.calls.reset();
      commit('search:status', { data: ['new'] });
      expect(loader).not.toHaveBeenCalled();
      searchButton().click();
      settle();
      expect(loader).toHaveBeenCalledTimes(1);
      expect(pagingOf(loader.calls.mostRecent()).filters).toEqual([{ field: 'status', operator: 'IN', data: ['new'] }] as Filter[]);
    }));

    it('lets the option commit win over a configuration search', fakeAsync(() => {
      configureWith('search');
      mount(buildOption({ applyOn: 'commit' }));
      expect(bar().resolvedApplyOn()).toBe('commit');
    }));

    it('lets the option search win over a configuration commit', fakeAsync(() => {
      configureWith('commit');
      mount(buildOption({ applyOn: 'search' }));
      expect(bar().resolvedApplyOn()).toBe('search');
    }));
  });

  describe('required filters', () => {
    beforeEach(() => configure());

    it('blocks the read while a required filter is empty and explains why in the empty block', fakeAsync(() => {
      const option = buildOption();
      filterOf(option, 'warehouseId').required = true;
      mount(option);
      expect(loader).not.toHaveBeenCalled();
      expect(table.requireFiltered()).toBeTrue();
      const chip = el().querySelector('sd-query-bar .c-chip[data-field="search:warehouseId"]') as HTMLElement;
      const hint = el().querySelector('.c-no-data-row .sd-table-required-hint') as HTMLElement;
      const text = TestBed.inject(I18nService).t('core.component.query-bar.required', { label: 'Kho xuất' });
      expect(chip.getAttribute('aria-invalid')).toBe('true');
      // why: matTooltip của chip nối thêm id mô tả của nó vào cùng thuộc tính.
      expect(chip.getAttribute('aria-describedby')!.split(' ')).toContain(hint.id);
      expect(hint.textContent!.trim()).toBe(text);
      // The hint replaces the generic "choose a filter" line, with the filter-required image, and the status region says it.
      expect(el().querySelector('.c-no-data-row img')!.getAttribute('alt')).toBe('filter-required');
      expect(el().querySelector('.c-no-data-row')!.textContent).not.toContain(
        TestBed.inject(I18nService).t('core.component.table.choose-filter-hint')
      );
      expect(el().querySelector('.sd-table-live')!.textContent!.trim()).toBe(text);
      // Nothing sits between the bar and the table, so the table does not move once the value is chosen.
      expect(el().querySelector('sd-query-bar')!.nextElementSibling!.classList).toContain('c-container');

      commit('search:warehouseId', { data: 'hn' });
      expect(loader).toHaveBeenCalledTimes(1);
      expect(el().querySelector('.sd-table-required-hint')).toBeNull();
    }));

    it('names an empty required filter the bar cannot show in the hint', fakeAsync(() => {
      const option = buildOption({ queryBar: { exclude: ['note'] } });
      filterOf(option, 'note').required = true;
      mount(option);
      expect(loader).not.toHaveBeenCalled();
      expect(indexOf('search:note')).toBe(-1);
      const hint = el().querySelector('.sd-table-required-hint') as HTMLElement;
      expect(hint).not.toBeNull();
      expect(hint.textContent!.trim()).toBe(TestBed.inject(I18nService).t('core.component.query-bar.required', { label: 'Ghi chú' }));
    }));

    it('shows the hint, not "no results", when other chips hold values while a required one is empty', fakeAsync(() => {
      const option = buildOption({ queryBar: { exclude: ['note'] } });
      filterOf(option, 'note').required = true;
      mount(option);
      commit('search:status', { data: ['new'] });
      expect(loader).not.toHaveBeenCalled();
      expect(table.isFiltered()).toBeTrue();
      const block = el().querySelector('.c-no-data-row') as HTMLElement;
      expect(block.querySelector('.sd-table-required-hint')).not.toBeNull();
      expect(block.textContent).not.toContain(TestBed.inject(I18nService).t('core.component.table.no-results'));
    }));

    it('reports an empty required filter to onFilter and does not read', fakeAsync(() => {
      const option = buildOption();
      filterOf(option, 'note').required = true;
      mount(option);
      expect(spies.onFilter).toHaveBeenCalled();
      expect(spies.onFilter.calls.mostRecent().args[1]).toEqual({ searchValid: false });
      expect(loader).not.toHaveBeenCalled();
      expect(table.requireFiltered()).toBeTrue();

      commit('search:note', { data: 'gấp' });
      expect(spies.onFilter.calls.mostRecent().args[1]).toEqual({ searchValid: true });
      expect(loader).toHaveBeenCalledTimes(1);
    }));
  });

  describe('clearing', () => {
    beforeEach(() => configure());
    const note = (option: ServerOption) => filterOf(option, 'note');

    for (const applyOn of ['commit', 'search'] as const) {
      it(`puts every condition back to its default, calls onClearFilter once and reads once (${applyOn})`, fakeAsync(() => {
        const option = buildOption({ applyOn });
        note(option).default = 'mặc định';
        mount(option);
        expect(clearShown()).withContext('a default is nothing to clear').toBeFalse();
        commit('column:total', { data: 5 });
        commit('search:warehouseId', { data: 'hn' });
        commit('search:note', { data: 'gấp' });
        type('DH');
        press('Enter');
        expect(clearShown()).toBeTrue();
        loader.calls.reset();

        clearButton().click();
        settle();
        expect(spies.clear).toHaveBeenCalledTimes(1);
        expect(loader).toHaveBeenCalledTimes(1);
        const request = table.getFilterRequest();
        expect(request.rawColumnFilter['total' as never]).toBeUndefined();
        expect(request.search).toEqual({ term: '', filters: jasmine.objectContaining({ note: 'mặc định' }) as never });
        expect(request.search!.filters['warehouseId']).toBeUndefined();
        expect(chipKeys()).toEqual(['search:note']);
        expect(clearShown()).toBeFalse();
      }));
    }

    it('keeps the values of required filters, which are nothing to clear on their own', fakeAsync(() => {
      const option = buildOption();
      filterOf(option, 'warehouseId').required = true;
      filterOf(option, 'status').required = true;
      mount(option);
      commit('search:warehouseId', { data: 'hn' });
      commit('search:status', { data: ['new'] });
      expect(clearShown()).withContext('only required values differ from the defaults').toBeFalse();

      commit('column:total', { data: 5 });
      expect(clearShown()).toBeTrue();
      loader.calls.reset();
      clearButton().click();
      settle();

      expect(spies.clear).toHaveBeenCalledTimes(1);
      expect(loader).toHaveBeenCalledTimes(1);
      const request = table.getFilterRequest();
      expect(request.rawColumnFilter['total' as never]).toBeUndefined();
      expect(request.search!.filters).toEqual(jasmine.objectContaining({ warehouseId: 'hn', status: ['new'] }));
      expect(chipOf('search:warehouseId')).toEqual(jasmine.objectContaining({ data: 'hn' }));
      expect(chipOf('search:status')).toEqual(jasmine.objectContaining({ data: ['new'] }));
      expect(bar().invalidFields()).toEqual([]);
      expect(clearShown()).toBeFalse();
    }));

    it('keeps the value the app gave a hidden filter, which has no chip', fakeAsync(() => {
      const option = buildOption();
      Object.assign(filterOf(option, 'warehouseId'), { required: true, hidden: true });
      mount(option);
      expect(chipKeys()).not.toContain('search:warehouseId');
      table.setFilter({ search: { filters: { warehouseId: 'hn' } } });
      settle();
      expect(chipKeys()).not.toContain('search:warehouseId');
      commit('column:total', { data: 5 });
      clearButton().click();
      settle();
      expect(table.getFilterRequest().rawColumnFilter['total' as never]).toBeUndefined();
      expect(table.getFilterRequest().search!.filters['warehouseId']).toBe('hn');
    }));

    it('clears changes that were not applied yet (applyOn search)', fakeAsync(() => {
      mount(buildOption({ applyOn: 'search' }));
      expect([clearShown(), pending()]).toEqual([false, false]);
      commit('column:total', { data: 5 });
      expect([clearShown(), pending()]).toEqual([true, true]);

      clearButton().click();
      settle();
      expect(indexOf('column:total')).toBe(-1);
      expect(table.getFilterRequest().rawColumnFilter['total' as never]).toBeUndefined();
      expect([clearShown(), pending()]).toEqual([false, false]);
    }));

    it('applies the value the user sees on a required chip (applyOn search)', fakeAsync(() => {
      const option = buildOption({ applyOn: 'search' });
      filterOf(option, 'status').required = true;
      mount(option);
      commit('search:status', { data: ['new'] });
      expect(clearShown()).withContext('a required value is not something to clear').toBeFalse();
      commit('column:total', { data: 5 });
      loader.calls.reset();
      clearButton().click();
      settle();
      expect(loader).toHaveBeenCalledTimes(1);
      expect(chipOf('search:status')).toEqual(jasmine.objectContaining({ data: ['new'] }));
      expect(table.getFilterRequest().search!.filters['status']).toEqual(['new']);
      expect(spies.status).toHaveBeenCalledOnceWith(['new']);
      expect(pending()).withContext('the kept value is applied now').toBeFalse();
    }));

    it('keeps the applied value of a required chip that was emptied (applyOn search)', fakeAsync(() => {
      const option = buildOption({ applyOn: 'search' });
      filterOf(option, 'status').required = true;
      mount(option);
      commit('search:status', { data: ['new'] });
      searchButton().click();
      settle();
      commit('search:status', { data: [] });
      commit('column:total', { data: 5 });
      clearButton().click();
      settle();
      expect(chipOf('search:status')).toEqual(jasmine.objectContaining({ data: ['new'] }));
      expect(table.getFilterRequest().search!.filters['status']).toEqual(['new']);
    }));

    it('leaves nothing pending when an applied chip was removed first (applyOn search)', fakeAsync(() => {
      mount(buildOption({ applyOn: 'search' }));
      commit('column:total', { data: 5 });
      searchButton().click();
      settle();
      expect(pending()).toBeFalse();
      bar().removeFilter(indexOf('column:total'));
      settle();
      expect([clearShown(), pending()]).toEqual([true, true]);

      clearButton().click();
      settle();
      expect(table.getFilterRequest().rawColumnFilter['total' as never]).toBeUndefined();
      expect([clearShown(), pending()]).toEqual([false, false]);
    }));

    for (const applyOn of ['commit', 'search'] as const) {
      it(`clears everything while a chip is half built (${applyOn})`, fakeAsync(() => {
        const option = buildOption({ applyOn, queryBar: { editor: 'inline' } });
        option.filter!.search!.filters!.push({ field: 'vip', title: 'VIP', type: 'boolean' });
        mount(option);
        const pick = (key: string) =>
          bar().onPick(
            bar()
              .pickerFields()
              .find(field => field.key === key)!
          );
        pick('column:total');
        bar().commitBuildValue(5);
        settle();
        pick('search:vip');
        settle();
        expect(bar().building()).not.toBeNull();

        clearButton().click();
        settle();
        expect(bar().building()).toBeNull();
        expect(chipKeys()).toEqual([]);
        expect(table.getFilterRequest().rawColumnFilter['total' as never]).toBeUndefined();
        expect(clearShown()).toBeFalse();
      }));
    }

    it('has nothing to clear on an empty pinned column, whatever its operators', fakeAsync(() => {
      const option = buildOption({ queryBar: { pinned: ['code', 'kind'] } });
      option.columns[0].filter = { operator: { enable: true, list: ['CONTAIN', 'EQUAL'] } } as never;
      option.columns.push({
        field: 'kind',
        title: 'Loại',
        type: 'values',
        option: { items: STATUSES, valueField: 'id', displayField: 'name' },
        filter: { operator: { enable: true, list: ['EQUAL', 'NOT_EQUAL'] } },
      } as never);
      mount(option);
      expect(chipKeys()).toEqual(['column:code', 'column:kind']);
      expect(clearShown()).toBeFalse();
      commit('column:code', { operator: 'EQUAL' });
      expect(clearShown()).withContext('an operator without a value filters nothing').toBeFalse();
    }));
  });

  describe('cache', () => {
    const key = `query-bar-spec-${Date.now()}`;
    beforeEach(() => configure());
    afterEach(() => {
      for (const storage of [localStorage, sessionStorage]) {
        for (const name of Object.keys(storage)) if (name.includes(key)) storage.removeItem(name);
      }
    });

    it('restores chips from the cache, also after switching modes', fakeAsync(() => {
      mount(buildOption({ key, cacheable: true }));
      commit('column:total', { data: 5 });
      fixture.destroy();

      mount(buildOption({ key, cacheable: true, mode: 'search-bar' }));
      expect(table.getFilterRequest().rawColumnFilter).toEqual(jasmine.objectContaining({ total: 5 }));
      fixture.destroy();

      mount(buildOption({ key, cacheable: true }));
      expect(chipOf('column:total')).toEqual(jasmine.objectContaining({ data: 5 }));
      expect(pagingOf(loader.calls.mostRecent()).filters).toContain({ field: 'total', operator: 'EQUAL', data: 5 } as Filter);
    }));
  });

  describe('loading, labels and warnings', () => {
    beforeEach(() => configure());

    it('keeps the bar usable during a refresh', fakeAsync(() => {
      loader.and.callFake(() => new Promise(resolve => reads.push(resolve)));
      mount(buildOption({ queryBar: { pinned: ['warehouseId'] } }));
      reads.shift()!({ items: [{ id: 1, code: 'DH-1', total: 1, status: 'new' }], total: 1 });
      flushMicrotasks();
      settle();
      void table.reload();
      fixture.detectChanges();
      tick(300);
      fixture.detectChanges();
      expect(el().getAttribute('data-loading-view')).toBe('refresh');
      // why: trong full suite, DOM / overlay sót lại của spec khác đẩy fixture ra ngoài viewport hoặc phủ lên nó, và
      // elementFromPoint chỉ thấy phần đang trong khung nhìn — ghim fixture lên trên cùng.
      Object.assign((fixture.nativeElement as HTMLElement).style, {
        position: 'fixed',
        top: '0',
        left: '0',
        width: '960px',
        zIndex: '10000',
      });
      fixture.detectChanges();
      const chip = el().querySelector('sd-query-bar .c-chip') as HTMLElement;
      const box = chip.getBoundingClientRect();
      expect(chip.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))).toBeTrue();
      reads.shift()?.({ items: [], total: 0 });
      flush();
    }));

    it('shows the label of a lazy value restored from the filter state', fakeAsync(() => {
      const search = jasmine.createSpy('search').and.returnValue(Promise.resolve([{ id: 7, name: 'Shopee' }]));
      const option = buildOption();
      option.filter!.search!.filters!.push({
        field: 'channel',
        title: 'Kênh bán',
        type: 'lazy-values',
        option: { items: search, valueField: 'id', displayField: 'name' },
      });
      mount(option);
      table.setFilter({ search: { filters: { channel: 7 } } });
      settle();
      const chip = el().querySelector('sd-query-bar .c-chip[data-field="search:channel"] .c-chip-value') as HTMLElement;
      expect(chip.textContent!.trim()).toBe('Shopee');
      expect(search).toHaveBeenCalledWith({ type: 'VALUE', value: 7 });
    }));

    it('warns once per table about filters the bar cannot show', fakeAsync(() => {
      const warn = spyOn(console, 'warn');
      const option = buildOption();
      option.filter!.search!.filters!.push(
        { field: 'custom', title: 'Custom', type: 'custom' },
        { field: 'tenant', title: 'Tenant', type: 'custom', hidden: true }
      );
      mount(option);
      commit('column:total', { data: 5 });
      table.setFilter({ columnFilter: { total: 6 } });
      settle();
      const calls = warn.calls.all().filter(call => String(call.args[0]).includes('query-bar'));
      expect(calls.length).toBe(1);
      expect(JSON.stringify(calls[0].args)).toContain('search:custom');
      expect(JSON.stringify(calls[0].args)).withContext('the app keeps hidden filters itself').not.toContain('tenant');
    }));
  });

  // Handoff section 8 · spec 15 · 13: the filter icon in a column header opens that field on the bar.
  describe('header filter triggers', () => {
    const t = (key: string, params?: Record<string, string>) => TestBed.inject(I18nService).t(key, params);
    const trigger = (field: string) =>
      el().querySelector(`[data-autoid="components-table-orders-filter-trigger-${field}"]`) as HTMLButtonElement | null;
    const hiddenOpacity = () => (matchMedia('(pointer: coarse)').matches ? '1' : '0');

    beforeEach(() => configure());

    it('adds a trigger to every column on the bar, and to a column covered by a filter of the search bar', fakeAsync(() => {
      mount(buildOption());
      expect(el().querySelectorAll('thead .sd-table-filter-trigger').length).toBe(3);
      const code = trigger('code')!;
      expect(code.getAttribute('aria-label')).toBe(t('core.component.table.filter-by', { title: 'Mã đơn' }));
      expect(code.getAttribute('aria-haspopup')).toBe('dialog');
      expect(code.classList).not.toContain('sd-table-filter-trigger--active');
      expect(getComputedStyle(code).opacity).toBe(hiddenOpacity());
      expect(trigger('status')).not.toBeNull();
    }));

    it('has no trigger with the search bar', fakeAsync(() => {
      mount(buildOption({ mode: undefined }));
      expect(el().querySelector('.sd-table-filter-trigger')).toBeNull();
    }));

    it('stays visible and says so while the column filters by an applied value', fakeAsync(() => {
      mount(buildOption({ applyOn: 'search' }));
      commit('column:total', { data: 5 });
      // why: chỉ giá trị đã áp dụng mới bật icon; nháp chưa bấm Tìm kiếm thì chưa.
      expect(trigger('total')!.classList).not.toContain('sd-table-filter-trigger--active');
      searchButton().click();
      settle();
      const total = trigger('total')!;
      expect(total.classList).toContain('sd-table-filter-trigger--active');
      // why: opacity có transition 120ms; fakeAsync không chạy thời gian CSS nên đọc giữa chừng ra 0.
      total.style.transition = 'none';
      expect(getComputedStyle(total).opacity).toBe('1');
      expect(total.getAttribute('aria-label')).toBe(t('core.component.table.filtering-by', { title: 'Tổng tiền' }));
      commit('search:status', { data: ['new'] });
      settle();
      expect(trigger('status')!.classList).not.toContain('sd-table-filter-trigger--active');
    }));

    it('opens the chip of its field without sorting, adding the chip when needed', fakeAsync(() => {
      const option = buildOption();
      option.sort = { enable: true };
      (option.columns[0] as { sortable?: boolean }).sortable = true;
      mount(option);
      loader.calls.reset();
      trigger('code')!.click();
      fixture.detectChanges();
      tick();
      fixture.detectChanges();
      expect(table.sortState().active).toBe('');
      expect(bar().editingIndex()).toBe(indexOf('column:code'));
      expect(indexOf('column:code')).toBeGreaterThan(-1);
      bar().popoverChips()[indexOf('column:code')].closeMenu();
      settle();
      expect(loader).not.toHaveBeenCalled();
    }));

    it('opens the chip that covers its column', fakeAsync(() => {
      mount(buildOption());
      trigger('status')!.click();
      fixture.detectChanges();
      tick();
      fixture.detectChanges();
      expect(bar().editingIndex()).toBe(indexOf('search:status'));
      bar().popoverChips()[indexOf('search:status')].closeMenu();
      settle();
    }));

    it('gives focus back to the trigger when the popover closes', fakeAsync(() => {
      mount(buildOption());
      const total = trigger('total')!;
      total.focus();
      total.click();
      fixture.detectChanges();
      tick();
      fixture.detectChanges();
      bar().popoverChips()[indexOf('column:total')].closeMenu();
      settle();
      expect(document.activeElement).toBe(total);
    }));

    it('puts the trigger before the title of a right-aligned column', fakeAsync(() => {
      mount(buildOption());
      const total = trigger('total')!;
      expect(getComputedStyle(total.parentElement!).flexDirection).toBe('row-reverse');
      expect(getComputedStyle(trigger('code')!.parentElement!).flexDirection).toBe('row');
      expect(total.parentElement!.querySelector('.c-header-title')).not.toBeNull();
    }));

    it('places the trigger in the leaf cell of a grouped header', fakeAsync(() => {
      const option = buildOption();
      option.columns = [
        option.columns[0],
        { field: 'money', title: 'Tiền', type: 'children', children: [option.columns[1] as never] },
      ] as ServerOption['columns'];
      mount(option);
      expect(el().querySelector('tr.c-second-header [data-autoid="components-table-orders-filter-trigger-total"]')).not.toBeNull();
      expect(el().querySelector('tr.c-first-header [data-autoid="components-table-orders-filter-trigger-money"]')).toBeNull();
    }));
  });
});
