import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, TemplateRef, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { Router, provideRouter } from '@angular/router';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdNotifyService } from '@sdcorejs/angular/services/notify';
import { SdViewportService } from '@sdcorejs/angular/services/viewport';
import { SdTableColumn } from './models/table-column.model';
import { SdTableOption } from './models/table-option.model';
import { SdTableOptionFilter } from './services/table-filter/table-filter.model';
import { SdTableSearchFilter } from './services/table-filter/table-search.model';
import { SdTable } from './table.component';

interface Row {
  id: number;
  name: string;
}

const STATUS_OPTION = {
  items: [
    { id: 'new', name: 'Mới' },
    { id: 'done', name: 'Xong' },
  ],
  valueField: 'id',
  displayField: 'name',
};

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdTable],
  template: `
    <ng-template #extra let-filters="filters">
      <input class="extra" [value]="filters.extra ?? ''" (input)="filters.extra = $any($event.target).value" />
    </ng-template>
    @if (option(); as _option) {
      <sd-table [option]="_option" [syncQueryParams]="sync()" autoId="orders" />
    }
  `,
})
class ModesHost {
  readonly loader = jasmine.createSpy('items').and.callFake(() => ({ items: [{ id: 1, name: 'Đơn 1' }], total: 1 }));
  readonly option = signal<SdTableOption<Row> | undefined>(undefined);
  readonly extra = viewChild.required<TemplateRef<unknown>>('extra');
  readonly sync = signal(false);
}

/**
 * Hai dạng lọc dùng chung một bộ giá trị (R-022, R-024, R-025): đổi dạng giữ điều kiện dạng mới hiện được; điều kiện
 * không còn chỗ hiện thì về mặc định và được nêu tên, để bảng không lọc theo thứ người dùng không nhìn thấy.
 */
describe('SdTable filter modes', () => {
  let fixture: ComponentFixture<ModesHost>;
  let host: ModesHost;
  let table: SdTable<Row>;
  let notify: jasmine.SpyObj<SdNotifyService>;
  const mobile = signal(false);

  const columns = (): SdTableColumn<Row>[] =>
    [
      { field: 'name', type: 'string', title: 'Tên' },
      { field: 'total', type: 'number', title: 'Tổng' },
      { field: 'at', type: 'time', title: 'Giờ' },
      { field: 'owner', type: 'string', title: 'Người tạo', hidden: true },
    ] as SdTableColumn<Row>[];
  const filters = (extra?: TemplateRef<unknown>): SdTableSearchFilter[] => [
    { field: 'code', title: 'Mã', type: 'string' },
    { field: 'status', title: 'Trạng thái', type: 'values', option: STATUS_OPTION },
    { field: 'extra', title: 'Khác', type: 'custom', filterDef: extra },
    { field: 'plan', title: 'Kế hoạch', type: 'custom', required: true, default: 'p1' },
    { field: 'tenant', title: 'Đơn vị', type: 'string', hidden: true },
  ];
  const AT = new Date(2026, 0, 2, 8, 30);
  /** Giá trị cho mọi bộ lọc của bảng. */
  const EVERYTHING = {
    search: { term: 'Đơn', filters: { code: 'A', status: 'new', extra: 'x', plan: 'p2', tenant: 't1' } },
    columnFilter: { name: 'An', total: 5, at: AT, owner: 'me' },
  };

  const el = () => fixture.nativeElement.querySelector('sd-table') as HTMLElement;
  const t = (key: string, params?: Record<string, string>) => TestBed.inject(I18nService).t(key, params);
  const settle = () => {
    fixture.detectChanges();
    tick(900);
    flush();
    fixture.detectChanges();
  };
  const mount = (filter: SdTableOptionFilter = {}, sync = false) => {
    fixture = TestBed.createComponent(ModesHost);
    host = fixture.componentInstance;
    host.sync.set(sync);
    fixture.detectChanges();
    host.option.set({
      // why: bảng không có `key` băm cả option để lưu thiết lập cột, và `filterDef` là TemplateRef nên không băm được.
      key: 'filter-modes-spec',
      type: 'server',
      items: host.loader,
      columns: columns(),
      filter: { search: { containFields: ['name'], filters: filters(host.extra()) }, ...filter },
    });
    settle();
    table = fixture.debugElement.query(By.directive(SdTable)).componentInstance;
  };
  const request = () => host.loader.calls.mostRecent().args[0];
  const applied = () => ({ ...request().search.filters, ...request().rawColumnFilter });
  const setEverything = () => {
    table.setFilter(structuredClone(EVERYTHING));
    settle();
    host.loader.calls.reset();
    notify.info.calls.reset();
  };
  /** Người dùng chọn dạng trong Thiết lập rồi bấm Áp dụng. */
  const choose = (mode: 'search-bar' | 'query-bar') => {
    table.onConfigFilterApplied({ mode });
    settle();
  };
  const mode = () => el().getAttribute('data-filter-mode');
  const droppedToast = (...titles: string[]) => t('core.component.table.filters-dropped', { titles: titles.join(', ') });
  const bar = () => table.queryBar()!;
  /** Điều kiện theo cột người dùng chọn được trên Query bar: chip đang có và danh sách. */
  const barColumns = () =>
    [
      ...bar()
        .filters()
        .map(filter => (filter as { field: string }).field),
      ...bar()
        .pickerFields()
        .map(field => field.key),
    ].filter(key => key.startsWith('column:'));

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    mobile.set(false);
    notify = jasmine.createSpyObj<SdNotifyService>('SdNotifyService', ['info', 'error', 'success', 'warning']);
    TestBed.configureTestingModule({
      imports: [ModesHost, NoopAnimationsModule],
      providers: [
        // why: không có route nào thì bảng coi như ứng dụng không dùng router và bỏ qua liên kết.
        provideRouter([{ path: '', children: [] }]),
        { provide: SdNotifyService, useValue: notify },
        { provide: SdViewportService, useValue: { isMobile: mobile } },
      ],
    });
    // why: điều kiện không có chỗ trên Query bar được cảnh báo trong console ở dev mode.
    spyOn(console, 'warn');
  });
  afterEach(() => {
    fixture?.destroy();
    localStorage.clear();
    sessionStorage.clear();
  });

  describe('the column filters (R-024, AC-023)', () => {
    for (const hideInlineFilter of [undefined, true, 'auto'] as const) {
      it(`hideInlineFilter ${hideInlineFilter}: the query bar has every column condition and no filter row`, fakeAsync(() => {
        mount({ mode: 'query-bar', hideInlineFilter });
        expect(el().querySelector('column-filter')).toBeNull();
        expect(barColumns()).toEqual(['column:name', 'column:total']);
      }));
    }

    it('the search bar keeps the filter row unless hideInlineFilter is true', fakeAsync(() => {
      mount();
      expect(el().querySelectorAll('thead column-filter').length).toBe(3);
      fixture.destroy();
      mount({ hideInlineFilter: true });
      expect(el().querySelector('column-filter')).toBeNull();
      expect(el().querySelector('sd-table-search-bar')).not.toBeNull();
    }));
  });

  describe('changing the form in the settings (R-025, AC-024)', () => {
    it('to the query bar: what it can show stays, the rest goes back to its default in one read and is named once', fakeAsync(() => {
      mount();
      setEverything();
      choose('query-bar');
      expect(mode()).toBe('query-bar');
      expect(host.loader).toHaveBeenCalledTimes(1);
      expect(request().search.term).toBe('Đơn');
      expect(applied()).toEqual({
        code: 'A',
        status: 'new',
        extra: undefined,
        plan: 'p2',
        tenant: 't1',
        name: 'An',
        total: 5,
        at: undefined,
        owner: 'me',
      });
      expect(notify.info).toHaveBeenCalledOnceWith(droppedToast('Khác', 'Giờ'));
      expect(el().querySelector('sd-query-term-chip .c-term-label')!.textContent!.trim()).toBe('Đơn');
      expect(
        bar()
          .filters()
          .map(filter => (filter as { field: string }).field)
      ).toEqual(jasmine.arrayWithExactContents(['search:code', 'search:status', 'column:name', 'column:total']));
    }));

    it('back to the search bar: everything on the query bar stays and nothing is read', fakeAsync(() => {
      mount({ mode: 'query-bar' });
      table.setFilter({ search: { term: 'Đơn', filters: { code: 'A', plan: 'p1' } }, columnFilter: { name: 'An' } });
      settle();
      host.loader.calls.reset();
      choose('search-bar');
      expect(mode()).toBe('search-bar');
      expect(host.loader).not.toHaveBeenCalled();
      expect(notify.info).not.toHaveBeenCalled();
      expect(el().querySelector<HTMLInputElement>('input[data-autoid$="-search-term"]')!.value).toBe('Đơn');
      expect(el().querySelector<HTMLInputElement>('[data-field="code"] input')!.value).toBe('A');
      expect(el().querySelector<HTMLInputElement>('column-filter input')!.value).toBe('An');
    }));

    it('back to a search bar without a filter row: the columns go', fakeAsync(() => {
      mount({ mode: 'query-bar', hideInlineFilter: true });
      table.setFilter({ search: { filters: { code: 'A', plan: 'p1' } }, columnFilter: { name: 'An', total: 5, owner: 'me' } });
      settle();
      host.loader.calls.reset();
      choose('search-bar');
      expect(host.loader).toHaveBeenCalledTimes(1);
      expect(applied()).toEqual(jasmine.objectContaining({ code: 'A', name: undefined, total: undefined, owner: 'me' }));
      expect(notify.info).toHaveBeenCalledOnceWith(droppedToast('Tên', 'Tổng'));
    }));

    it('a field of queryBar.exclude goes with the change', fakeAsync(() => {
      mount({ queryBar: { exclude: ['status', 'name'] } });
      table.setFilter({ search: { filters: { code: 'A', status: 'new', plan: 'p1' } }, columnFilter: { name: 'An' } });
      settle();
      notify.info.calls.reset();
      choose('query-bar');
      expect(applied()).toEqual(jasmine.objectContaining({ code: 'A', status: undefined, name: undefined }));
      expect(notify.info).toHaveBeenCalledOnceWith(droppedToast('Trạng thái', 'Tên'));
    }));

    it('applyOn search: what is not applied yet stays on the new form and still waits', fakeAsync(() => {
      mount({ applyOn: 'search' });
      const { values } = table['filterSession'];
      values.search.filters['code'] = 'A';
      table['filterSession'].change('search:code', 'blur');
      settle();
      host.loader.calls.reset();
      choose('query-bar');
      expect(host.loader).not.toHaveBeenCalled();
      expect(bar().filters()).toContain(jasmine.objectContaining({ field: 'search:code', data: 'A' }) as never);
      expect(el().querySelector('sd-filter-actions .c-search button.c-fill')).not.toBeNull();
    }));

    it('a phone shows every filter in the sheet, so turning the screen drops nothing', fakeAsync(() => {
      mount({ mode: 'query-bar' });
      table.setFilter({ search: { filters: { code: 'A', plan: 'p1' } }, columnFilter: { name: 'An' } });
      settle();
      host.loader.calls.reset();
      for (const phone of [true, false]) {
        mobile.set(phone);
        settle();
        expect(mode()).toBe(phone ? 'search-bar' : 'query-bar');
      }
      expect(host.loader).not.toHaveBeenCalled();
      expect(notify.info).not.toHaveBeenCalled();
      expect(table.getFilterRequest().rawColumnFilter).toEqual(jasmine.objectContaining({ name: 'An' }));
    }));
  });

  describe('values that arrive with no place to show them', () => {
    it('from the cache: dropped before the first read, and named', fakeAsync(() => {
      mount({ key: 'modes', cacheable: true });
      setEverything();
      fixture.destroy();
      mount({ key: 'modes', cacheable: true, mode: 'query-bar' });
      expect(host.loader).toHaveBeenCalledTimes(1);
      expect(applied()).toEqual(
        jasmine.objectContaining({ code: 'A', extra: undefined, plan: 'p2', tenant: 't1', name: 'An', at: undefined, owner: 'me' })
      );
      expect(notify.info).toHaveBeenCalledOnceWith(droppedToast('Khác', 'Giờ'));
    }));

    it('from a link: dropped before the first read, and named', fakeAsync(() => {
      const state = JSON.stringify({ q: { f: { code: 'A' } }, c: { name: 'An', total: 5 } });
      void TestBed.inject(Router).navigateByUrl(`/?table-orders=${encodeURIComponent(state)}`);
      flush();
      mount({ hideInlineFilter: true }, true);
      expect(host.loader).toHaveBeenCalledTimes(1);
      expect(applied()).toEqual(jasmine.objectContaining({ code: 'A', name: undefined, total: undefined }));
      expect(notify.info).toHaveBeenCalledOnceWith(droppedToast('Tên', 'Tổng'));
    }));

    it('from setFilter(): kept, because the application asked for it', fakeAsync(() => {
      mount({ mode: 'query-bar' });
      table.setFilter(structuredClone(EVERYTHING));
      settle();
      expect(applied()).toEqual(jasmine.objectContaining({ extra: 'x', at: AT }));
      expect(notify.info).not.toHaveBeenCalled();
    }));
  });

  it('a template of the application (filterDef) edits the same values and is on the search bar only', fakeAsync(() => {
    mount();
    const input = el().querySelector<HTMLInputElement>('.extra')!;
    input.value = 'x';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    settle();
    table.reload();
    settle();
    expect(applied()).toEqual(jasmine.objectContaining({ extra: 'x' }));
    choose('query-bar');
    expect(el().querySelector('.extra')).toBeNull();
    expect(applied()).toEqual(jasmine.objectContaining({ extra: undefined }));
  }));
});
