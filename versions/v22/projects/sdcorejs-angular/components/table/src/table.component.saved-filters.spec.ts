import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdConfirmService } from '@sdcorejs/angular/services/confirm';
import { SdNotifyService } from '@sdcorejs/angular/services/notify';
import { SdViewportService } from '@sdcorejs/angular/services/viewport';
import { LayoutTestTheme } from '../../../testing/layout-theme.spec';
import { SD_TABLE_CONFIGURATION } from './configurations/table.configuration';
import { SdTableColumn } from './models/table-column.model';
import { SdTableOption } from './models/table-option.model';
import { SdTableExternalFilter, SdTableOptionFilter, SdTableOptionQuickSearch } from './services/table-filter/table-filter.model';
import { SdTable } from './table.component';

interface Row {
  id: number;
  name: string;
}

const KEY = 'sd-table:savedFilters:orders';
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
  imports: [SdTable, LayoutTestTheme],
  template: `
    <sd-layout-test-theme />
    <div style="width: 1200px"><sd-table [option]="option()" autoId="saved" /></div>
  `,
})
class SavedHost {
  readonly loader = jasmine.createSpy('items').and.callFake(() => ({ items: [{ id: 1, name: 'Đơn 1' }], total: 100 }));
  readonly option = signal<SdTableOption<Row>>({
    type: 'server',
    items: this.loader,
    columns: [{ field: 'name', type: 'string', title: 'Tên' }],
  });
}

/** `filter.savedFilters`: menu của hàng external filter trên bảng thật (R-015, R-016, R-017). */
describe('SdTable saved filters of the external filter row', () => {
  let fixture: ComponentFixture<SavedHost>;
  let table: SdTable<Row>;
  let withInput: jasmine.Spy;
  let notify: jasmine.SpyObj<SdNotifyService>;
  let onChange: jasmine.Spy;
  const mobile = signal(false);

  const el = () => fixture.nativeElement as HTMLElement;
  const query = <E extends HTMLElement = HTMLElement>(selector: string) => el().querySelector<E>(selector);
  const t = (key: string) => TestBed.inject(I18nService).t(key);
  const request = () => fixture.componentInstance.loader.calls.mostRecent().args[0];
  const trigger = () => query<HTMLButtonElement>('button[data-autoid$="-external-options"]');
  const menu = () => document.querySelector<HTMLElement>('.sd-query-panel[role="menu"]');
  const item = (selector: string) => menu()!.querySelector<HTMLButtonElement>(selector)!;
  const names = () => Array.from(menu()!.querySelectorAll('.c-sf-name')).map(entry => entry.textContent);
  const stored = () => JSON.parse(localStorage.getItem(KEY) ?? '[]') as { id: string; name: string; value: string }[];
  const valueOf = (index = 0) => JSON.parse(stored()[index].value);
  const store = (...values: unknown[]) =>
    localStorage.setItem(
      KEY,
      JSON.stringify(values.map((value, index) => ({ id: `${index}`, name: `Bộ ${index}`, value: JSON.stringify(value) })))
    );
  const dot = () => query('.sd-external-filter-actions .sd-button__indicator');

  const settle = () => {
    fixture.detectChanges();
    tick(900);
    flush();
    fixture.detectChanges();
  };

  const externals = (): SdTableExternalFilter[] => [
    { field: 'note', title: 'Ghi chú', type: 'string', default: 'mặc định', onChange },
    { field: 'status', title: 'Trạng thái', type: 'values', option: { ...STATUS_OPTION, selection: 'MULTIPLE' }, onChange },
    { field: 'period', title: 'Kỳ', type: 'daterange', onChange },
    { field: 'day', title: 'Ngày', type: 'date', default: new Date(2026, 0, 2), onChange },
  ];
  const quickSearch = (): SdTableOptionQuickSearch => ({
    containFields: ['name'],
    filters: [{ field: 'kind', title: 'Loại', type: 'values', option: STATUS_OPTION, onChange }],
  });
  const columns = (): SdTableOption<Row>['columns'] => [
    { field: 'name', type: 'string', title: 'Tên', sortable: true, filter: { operator: { enable: true }, onChange } },
    { field: 'id', type: 'number', title: 'Mã' },
  ];

  const mount = (filter: SdTableOptionFilter = {}, setup?: (host: SavedHost) => void) => {
    fixture = TestBed.createComponent(SavedHost);
    const { option } = fixture.componentInstance;
    Object.assign(option(), {
      columns: columns(),
      sort: { enable: true },
      paginate: { pageSize: 20, pages: [20, 50] },
      filter: { externalFilters: externals(), quickSearch: quickSearch(), savedFilters: { key: 'orders' }, ...filter },
    });
    setup?.(fixture.componentInstance);
    settle();
    table = fixture.debugElement.query(By.directive(SdTable)).componentInstance;
  };

  const type = (selector: string, value: string) => {
    const input = query<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    return input;
  };
  const choose = (selector: string, value: unknown) => {
    const control = fixture.debugElement.query(By.css(selector));
    control.triggerEventHandler('modelChange', value);
    control.triggerEventHandler('sdChange', value);
    fixture.detectChanges();
  };
  const open = () => {
    trigger()!.click();
    fixture.detectChanges();
  };
  const pick = (index = 0) => {
    open();
    menu()!.querySelectorAll<HTMLButtonElement>('.c-sf-apply')[index].click();
    settle();
  };
  const save = (name: string) => {
    withInput.and.resolveTo(name);
    open();
    item('.c-sf-save').click();
    settle();
  };
  const clear = () => {
    open();
    item('.c-sf-clear').click();
    settle();
  };
  /** Nhập đủ bốn phần của hàng: ô external filter, từ khoá, dropdown, lọc dưới cột có operator. */
  const fill = () => {
    type('.sd-external-filter-field sd-input input', 'gấp');
    choose('.sd-external-filter-field sd-select', ['new', 'done']);
    choose('.sd-external-filter-field sd-date-range', { from: '2026/01/02', to: '2026/01/05' });
    choose('.sd-external-filter-field sd-date', null);
    fixture.debugElement.query(By.css('.sd-quick-search-dropdown')).triggerEventHandler('sdChange', 'done');
    table.columnOperator['name'] = 'START_WITH';
    table.onOperatorChange(table.tableOption()!.columns[0] as SdTableColumn, 'START_WITH');
    type('column-filter input', 'An').dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
    settle();
  };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    mobile.set(false);
    onChange = jasmine.createSpy('onChange');
    withInput = jasmine.createSpy('withInput');
    notify = jasmine.createSpyObj<SdNotifyService>('SdNotifyService', ['info', 'error', 'success', 'warning']);
    TestBed.configureTestingModule({
      imports: [SavedHost, NoopAnimationsModule],
      providers: [
        { provide: SdViewportService, useValue: { isMobile: mobile } },
        { provide: SdConfirmService, useValue: { withInput } },
        { provide: SdNotifyService, useValue: notify },
      ],
    });
  });

  afterEach(() => {
    fixture?.destroy();
    localStorage.clear();
    sessionStorage.clear();
  });

  describe('menu button (AC-018)', () => {
    for (const [applyOn, icon] of [
      ['search', 'keyboard_arrow_down'],
      ['commit', 'bookmark_border'],
    ] as const) {
      it(`applyOn ${applyOn}: one menu button with the icon ${icon}`, fakeAsync(() => {
        mount({ applyOn });
        expect(trigger()!.querySelector('sd-icon')!.textContent!.trim()).toBe(icon);
        expect(trigger()!.getAttribute('aria-label')).toBe(t('core.component.table.filter-options'));
        expect([trigger()!.getAttribute('aria-haspopup'), trigger()!.getAttribute('aria-expanded')]).toEqual(['menu', 'false']);
        expect(query('[data-autoid$="-external-clear"]')).withContext('clear is in the menu').toBeNull();
        open();
        settle();
        expect(trigger()!.getAttribute('aria-expanded')).toBe('true');
        expect(trigger()!.getAttribute('aria-controls')).toBe(menu()!.id);
      }));
    }

    const off: [string, SdTableOptionFilter, ((host: SavedHost) => void)?][] = [
      ['no savedFilters', { savedFilters: undefined }],
      ['an empty key', { savedFilters: { key: '' } }],
      ['filter.mode query-bar', { mode: 'query-bar' }],
      ['no external filters', { externalFilters: [] }],
      ['a disabled filter', { disabled: true }],
      ['phone cards', {}, host => (host.option().mobile = { template: { data: entry => ({ title: { text: entry.name } }) } })],
    ];
    for (const [name, filter, setup] of off) {
      it(`no menu button and no localStorage access with ${name}`, fakeAsync(() => {
        mobile.set(name === 'phone cards');
        const get = spyOn(Storage.prototype, 'getItem').and.callThrough();
        mount({ applyOn: 'search', ...filter }, setup);
        expect(trigger()).toBeNull();
        expect(query('external-filter sd-saved-filters-panel, sd-table-quick-search sd-saved-filters-panel')).toBeNull();
        expect(get.calls.allArgs().filter(([key]) => key.startsWith('sd-table:savedFilters'))).toEqual([]);
      }));
    }

    it('ignores savedFilters from SD_TABLE_CONFIGURATION', fakeAsync(() => {
      TestBed.overrideProvider(SD_TABLE_CONFIGURATION, { useValue: { filter: { savedFilters: { key: 'global' } } } });
      mount({ savedFilters: undefined });
      expect(trigger()).toBeNull();
    }));

    it('keeps the row while every field is hidden', fakeAsync(() => {
      mount({ externalFilters: externals().map(entry => ({ ...entry, hidden: true })) });
      expect(query('.sd-external-filter-field')).toBeNull();
      expect(trigger()).not.toBeNull();
    }));
  });

  describe('save and apply (AC-019)', () => {
    for (const applyOn of ['commit', 'search'] as const) {
      it(`applyOn ${applyOn}: a new table with the same key gets every value back in one read`, fakeAsync(() => {
        mount({ applyOn });
        fill();
        // Từ khoá gõ dở, chưa Enter: bộ lọc giữ những gì đang có trên hàng.
        type('.sd-quick-search-keyword input', '  Đơn ');
        save('Đơn gấp');
        expect(stored().map(({ name }) => name)).toEqual(['Đơn gấp']);
        expect(valueOf().q).toEqual({ t: 'Đơn', f: { kind: 'done' } });
        expect(valueOf().e.day).withContext('emptied, although it has a default').toBeNull();
        expect(valueOf().c).withContext('every column filter, empty ones included').toEqual({ name: 'An', id: null });

        fixture.destroy();
        mount({ applyOn });
        const { loader } = fixture.componentInstance;
        expect(request().rawExternalFilter.note).toBe('mặc định');
        table.paginator()!.pageIndex = 3;
        table.paginator()!.pageSize = 50;
        table.sort()!.sort({ id: 'name', start: 'desc', disableClear: false });
        settle();
        loader.calls.reset();
        onChange.calls.reset();
        pick();

        expect(loader).toHaveBeenCalledTimes(1);
        expect(request().rawExternalFilter).toEqual({
          note: 'gấp',
          status: ['new', 'done'],
          period: { from: '2026/01/02', to: '2026/01/05' },
          day: null,
        });
        expect(request().quickSearch).toEqual({ term: 'Đơn', filters: { kind: 'done' } });
        expect(request().rawColumnFilter).toEqual(jasmine.objectContaining({ name: 'An' }));
        expect(request().columnOperator.name).toBe('START_WITH');
        expect([request().pageNumber, request().pageSize]).withContext('first page, same size').toEqual([0, 50]);
        expect([request().orderBy, request().orderDirection]).toEqual(['name', 'DESC']);

        expect(query<HTMLInputElement>('.sd-external-filter-field sd-input input')!.value).toBe('gấp');
        expect(query<HTMLInputElement>('.sd-quick-search-keyword input')!.value).toBe('Đơn');
        expect(query<HTMLInputElement>('column-filter input')!.value).toBe('An');
        expect(menu()).toBeNull();
        expect(document.activeElement).toBe(trigger());
        expect(dot()).toBeNull();
      }));
    }

    it('gives a saved Date back as a Date, also after the app changed its default', fakeAsync(() => {
      mount();
      type('.sd-external-filter-field sd-input input', 'gấp');
      save('Ngày mặc định cũ');
      fixture.destroy();
      const filters = externals();
      (filters[3] as { default?: Date }).default = new Date(2030, 5, 6);
      mount({ externalFilters: filters });
      expect(request().rawExternalFilter.day).toEqual(new Date(2030, 5, 6));
      pick();
      expect(request().rawExternalFilter.day).toEqual(new Date(2026, 0, 2));
    }));

    it('keeps what is typed and not applied yet, and applying it hides the pending dot', fakeAsync(() => {
      mount({ applyOn: 'search' });
      store({ e: { note: 'đã lưu' } });
      fixture.destroy();
      mount({ applyOn: 'search' });
      type('.sd-external-filter-field sd-input input', 'nhập dở');
      expect(dot()).not.toBeNull();
      expect(trigger()!.closest('sd-button')!.querySelector('.sd-button__indicator')).withContext('never on the menu button').toBeNull();
      save('Nhập dở');
      expect(valueOf(1).e.note).toBe('nhập dở');
      expect(dot()).withContext('saving applies nothing').not.toBeNull();

      pick(0);
      expect(request().rawExternalFilter.note).toBe('đã lưu');
      expect(dot()).toBeNull();
    }));

    it('reports each filter that really changed once, after the write', fakeAsync(() => {
      const operatorChange = jasmine.createSpy('operatorChange');
      store({
        q: { t: '', f: { kind: 'new' } },
        c: { name: 'An', id: null },
        o: { name: 'START_WITH' },
        e: { note: 'gấp', status: null, period: null, day: new Date(2026, 0, 2).toISOString() },
      });
      mount({ operatorChange });
      onChange.calls.reset();
      pick();
      expect(request().rawExternalFilter.day).toEqual(new Date(2026, 0, 2));
      const column = table.tableOption()!.columns[0];
      expect(onChange.calls.allArgs()).toEqual([['gấp'], ['An', column, table.columnFilter], ['new']]);
      expect(operatorChange).toHaveBeenCalledOnceWith(column, 'START_WITH');

      // Rời ô lọc dưới cột mà không sửa gì: giá trị đã báo rồi, không báo lại.
      onChange.calls.reset();
      query('column-filter input')!.dispatchEvent(new Event('blur'));
      settle();
      expect(onChange).not.toHaveBeenCalled();

      pick();
      expect(onChange).withContext('the same filter again changes nothing').not.toHaveBeenCalled();
    }));

    it('leaving an untouched column filter right after a pick neither cancels the read nor drops its answer', fakeAsync(() => {
      store({ c: { name: 'An', created: null }, e: { note: 'gấp' } }, { c: { name: 'Bình', created: null }, e: { note: 'gấp' } });
      mount({}, host => {
        // Cột ngày trống: ô lọc khoảng giữ { from: null, to: null } còn bộ lọc đã lưu ghi null.
        host.option().columns!.push({ field: 'created' as 'name', type: 'date', title: 'Ngày tạo' } as never);
      });
      const { loader } = fixture.componentInstance;
      const pickOnly = (index: number) => {
        open();
        menu()!.querySelectorAll<HTMLButtonElement>('.c-sf-apply')[index].click();
        fixture.detectChanges();
      };
      const leave = () => {
        query('column-filter input')!.dispatchEvent(new Event('blur'));
        fixture.detectChanges();
      };

      loader.calls.reset();
      pickOnly(0);
      leave();
      settle();
      expect(loader).withContext('while the read is waiting').toHaveBeenCalledTimes(1);
      expect(request().rawColumnFilter.name).toBe('An');

      let answer!: (value: { items: Row[]; total: number }) => void;
      loader.and.returnValue(new Promise(resolve => (answer = resolve)) as never);
      pickOnly(1);
      tick(900);
      expect(request().rawColumnFilter.name).toBe('Bình');
      leave();
      answer({ items: [{ id: 2, name: 'Đơn của Bình' }], total: 1 });
      settle();
      expect(query('tbody')!.textContent).withContext('while the request is running').toContain('Đơn của Bình');
      expect(loader).toHaveBeenCalledTimes(2);
    }));

    it('empties a range without taking the { from, to } the app reads', fakeAsync(() => {
      store({ e: { period: null } });
      mount();
      choose('.sd-external-filter-field sd-date-range', { from: '2026/01/02', to: '2026/01/05' });
      settle();
      pick();
      expect(request().rawExternalFilter.period).toEqual({ from: null, to: null });
    }));

    it('never saves or overwrites a filter the user cannot change here', fakeAsync(() => {
      const shared = quickSearch();
      shared.filters!.push({ field: 'tenant', title: 'Đơn vị', type: 'values', option: STATUS_OPTION, disabled: true, default: 'new' });
      store({ q: { t: '', f: { tenant: 'done' } }, c: { secret: 'x', name: 'An' }, e: {} });
      mount({ quickSearch: shared }, host => {
        host.option().columns = [...columns(), { field: 'secret', type: 'string', title: 'Ẩn', filter: { disabled: true } } as never];
      });
      table.filterRegister.value.set({ columnFilter: { secret: 'của ứng dụng' } });
      settle();
      pick();
      expect(request().quickSearch.filters.tenant).toBe('new');
      expect(request().rawColumnFilter).toEqual(jasmine.objectContaining({ secret: 'của ứng dụng', name: 'An' }));

      save('Không có field khoá');
      expect(valueOf(1).q.f).toEqual({ kind: null });
      expect('secret' in valueOf(1).c).toBeFalse();
    }));
  });

  describe('records that do not fit the table any more (AC-020)', () => {
    it('drops a field the table no longer has and keeps the current value of a required one', fakeAsync(() => {
      store({ e: { note: 'gấp', removed: 1, code: null } });
      const required: SdTableExternalFilter = { field: 'code', title: 'Mã', type: 'string', required: true, default: 'A1' };
      mount({ applyOn: 'search', externalFilters: [required, ...externals()] });
      type('.sd-external-filter-field sd-input input', 'B2');
      pick();
      expect(request().rawExternalFilter).toEqual(jasmine.objectContaining({ code: 'B2', note: 'gấp' }));
      expect('removed' in request().rawExternalFilter).toBeFalse();
    }));

    it('does not write a custom value it could not read back', fakeAsync(() => {
      mount({ externalFilters: [...externals(), { field: 'other', title: 'Khác', type: 'custom' } as SdTableExternalFilter] });
      table.externalFilter()!.externalFilter()['other'] = { nested: { deep: 1 } };
      type('.sd-external-filter-field sd-input input', 'gấp');
      save('Có ô lạ');
      expect(valueOf().e.note).toBe('gấp');
      expect('other' in valueOf().e).toBeFalse();
    }));

    it('shows the read error in the menu for broken storage, and the table still works', fakeAsync(() => {
      localStorage.setItem(KEY, '{broken');
      mount();
      expect(fixture.componentInstance.loader).toHaveBeenCalledTimes(1);
      open();
      expect(menu()!.querySelector('.c-sf-state--error')!.textContent).toContain(t('core.component.query-bar.saved-filters.read-error'));
    }));

    it('does nothing for a value that is not a saved filter', fakeAsync(() => {
      localStorage.setItem(KEY, JSON.stringify([{ id: '1', name: 'Hỏng', value: 'không phải JSON' }]));
      mount();
      const { loader } = fixture.componentInstance;
      type('.sd-external-filter-field sd-input input', 'gấp');
      loader.calls.reset();
      onChange.calls.reset();
      pick();
      expect(loader).not.toHaveBeenCalled();
      expect(onChange).not.toHaveBeenCalled();
      expect(query<HTMLInputElement>('.sd-external-filter-field sd-input input')!.value).toBe('gấp');
    }));

    it('puts the list back and shows a toast when the browser refuses to write', fakeAsync(() => {
      mount();
      type('.sd-external-filter-field sd-input input', 'gấp');
      const setItem = Storage.prototype.setItem;
      spyOn(Storage.prototype, 'setItem').and.callFake(function (this: Storage, key: string, value: string) {
        if (key === KEY) throw new DOMException('quota', 'QuotaExceededError');
        setItem.call(this, key, value);
      });
      save('Không ghi được');
      expect(notify.error).toHaveBeenCalledOnceWith(t('core.component.query-bar.saved-filters.write-error'));
      open();
      expect(names()).toEqual([]);
    }));
  });

  describe('menu (AC-017, AC-021)', () => {
    it('locks Clear and Save while there is nothing to clear or save', fakeAsync(() => {
      mount({ externalFilters: externals().map(entry => ({ ...entry, default: undefined }) as SdTableExternalFilter) });
      open();
      expect([item('.c-sf-clear').disabled, item('.c-sf-save').disabled]).toEqual([true, true]);
      item('.c-sf-save').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      fixture.detectChanges();
      type('.sd-external-filter-field sd-input input', 'gấp');
      if (!menu()) open();
      expect([item('.c-sf-clear').disabled, item('.c-sf-save').disabled]).toEqual([false, false]);
    }));

    it('a default that is not empty can be saved but not cleared', fakeAsync(() => {
      mount();
      open();
      expect([item('.c-sf-clear').disabled, item('.c-sf-save').disabled]).toEqual([true, false]);
    }));

    it('Clear puts everything back to the defaults in one read and calls onClearFilter once', fakeAsync(() => {
      const onClearFilter = jasmine.createSpy('onClearFilter');
      mount({ applyOn: 'search', onClearFilter });
      fill();
      const { loader } = fixture.componentInstance;
      loader.calls.reset();
      clear();
      expect(loader).toHaveBeenCalledTimes(1);
      expect(onClearFilter).toHaveBeenCalledTimes(1);
      expect(request().rawExternalFilter).toEqual(
        jasmine.objectContaining({ note: 'mặc định', status: undefined, day: new Date(2026, 0, 2) })
      );
      expect(request().quickSearch.filters.kind).toBeFalsy();
      expect(request().rawColumnFilter.name).toBeFalsy();
      expect(document.activeElement).toBe(trigger());
      open();
      expect(item('.c-sf-clear').disabled).toBeTrue();
    }));

    it('the arrows walk Clear, the filters and Save; Delete removes one and Undo puts it back', fakeAsync(() => {
      store({ e: { note: 'một' } }, { e: { note: 'hai' } });
      mount();
      type('.sd-external-filter-field sd-input input', 'gấp');
      trigger()!.focus();
      open();
      const focused = () => (document.activeElement as HTMLElement).classList[0];
      const press = (key: string) => {
        document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
        fixture.detectChanges();
      };
      expect(focused()).withContext('opened from the keyboard').toBe('c-sf-clear');
      for (const expected of ['c-sf-apply', 'c-sf-apply', 'c-sf-save', 'c-sf-clear']) {
        press('ArrowDown');
        expect(focused()).toBe(expected);
      }
      press('End');
      expect(focused()).toBe('c-sf-save');
      press('Home');
      press('ArrowDown');
      press('ArrowRight');
      expect(focused()).toBe('c-sf-del');
      press('ArrowLeft');
      press('Delete');
      expect(names()).toEqual(['Bộ 1']);
      notify.info.calls.mostRecent().args[1]!.onAction!();
      fixture.detectChanges();
      expect(names()).toEqual(['Bộ 0', 'Bộ 1']);
      press('Escape');
      expect(menu()).toBeNull();
      expect(document.activeElement).toBe(trigger());
    }));
  });
});
