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
import { SdTableOption } from './models/table-option.model';
import { SdTableOptionFilter } from './services/table-filter/table-filter.model';
import { SdTableSearchFilter } from './services/table-filter/table-search.model';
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

/**
 * The menus here open on hover, so these specs need a device that can hover. Headless Chrome on Linux (CI) has no
 * mouse and answers `(hover: none)` with `true`, which makes `sd-button` act as on a touch screen.
 */
function deviceCanHover(): void {
  const real = window.matchMedia.bind(window);
  spyOn(window, 'matchMedia').and.callFake((query: string) =>
    query === '(hover: none)'
      ? ({
          media: query,
          matches: false,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
        } as unknown as MediaQueryList)
      : real(query)
  );
}

/** `filter.savedFilters`: một danh sách cho Search bar và Query bar, trên bảng thật (R-015, R-016, R-017). */
describe('SdTable saved filters', () => {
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
  /** The button that opens the menu: Search with `applyOn: 'search'`, else the bookmark button. */
  const trigger = () => {
    const button = query<HTMLButtonElement>('sd-filter-actions .c-search button.c-button, sd-filter-actions .c-menu button.c-button');
    return button?.getAttribute('aria-haspopup') === 'menu' ? button : null;
  };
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
  const dot = () => query('sd-filter-actions .sd-button__indicator');
  /** Search is filled while something on the row is not applied yet. */
  const pending = () => !!query('sd-filter-actions .c-search button.c-fill');

  const settle = () => {
    fixture.detectChanges();
    tick(900);
    flush();
    fixture.detectChanges();
  };

  const filters = (): SdTableSearchFilter[] => [
    { field: 'note', title: 'Ghi chú', type: 'string', default: 'mặc định', onChange },
    { field: 'status', title: 'Trạng thái', type: 'values', option: { ...STATUS_OPTION, selection: 'MULTIPLE' }, onChange },
    { field: 'period', title: 'Kỳ', type: 'daterange', onChange },
    { field: 'day', title: 'Ngày', type: 'date', default: new Date(2026, 0, 2), onChange },
    { field: 'kind', title: 'Loại', type: 'values', option: STATUS_OPTION, onChange },
  ];
  const search = (list = filters()): NonNullable<SdTableOptionFilter['search']> => ({ containFields: ['name'], filters: list });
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
      filter: { search: search(), savedFilters: { key: 'orders' }, ...filter },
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
    trigger()!.focus();
    trigger()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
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
  /** Nhập đủ các phần: ô lọc các kiểu, lọc dưới cột có operator. */
  const fill = () => {
    type('.sd-search-bar-field sd-input input', 'gấp');
    choose('.sd-search-bar-field sd-select', ['new', 'done']);
    choose('.sd-search-bar-field sd-date-range', { from: '2026/01/02', to: '2026/01/05' });
    choose('.sd-search-bar-field sd-date', null);
    choose('[data-field="kind"] sd-select', 'done');
    table['filterSession'].changeOperator('name', 'START_WITH');
    type('column-filter input', 'An').dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
    settle();
  };

  beforeEach(() => {
    deviceCanHover();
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
      ['search', 'search'],
      ['commit', 'bookmark_border'],
    ] as const) {
      it(`applyOn ${applyOn}: one menu button with the icon ${icon}`, fakeAsync(() => {
        mount({ applyOn });
        expect(trigger()!.querySelector('sd-icon')!.textContent!.trim()).toBe(icon);
        expect(trigger()!.getAttribute('aria-expanded')).toBe('false');
        expect(el().querySelectorAll('sd-filter-actions button.c-button').length).withContext('clear is in the menu').toBe(1);
        open();
        settle();
        expect(trigger()!.getAttribute('aria-expanded')).toBe('true');
        expect(trigger()!.getAttribute('aria-controls')).toBe(menu()!.id);
      }));
    }

    const off: [string, SdTableOptionFilter, ((host: SavedHost) => void)?][] = [
      ['no savedFilters', { savedFilters: undefined }],
      ['an empty key', { savedFilters: { key: '' } }],
      ['a disabled filter', { disabled: true }],
      ['a phone', {}],
      ['phone cards', {}, host => (host.option().mobile = { template: { data: entry => ({ title: { text: entry.name } }) } })],
    ];
    for (const [name, filter, setup] of off) {
      it(`no menu button, and the list is not read, with ${name}`, fakeAsync(() => {
        mobile.set(name.includes('phone'));
        const get = spyOn(Storage.prototype, 'getItem').and.callThrough();
        mount({ applyOn: 'search', ...filter }, setup);
        expect(trigger()).toBeNull();
        expect(query('sd-saved-filters-panel')).toBeNull();
        // why: điện thoại không có menu nhưng danh sách của 3.14 vẫn được chép lúc mở, nên có một lần xem danh sách mới đã có chưa.
        const reads = get.calls.allArgs().filter(([key]) => key.startsWith('sd-table:savedFilters'));
        expect(reads.length).toBe(name.includes('phone') ? 1 : 0);
      }));
    }

    it('ignores savedFilters from SD_TABLE_CONFIGURATION', fakeAsync(() => {
      TestBed.overrideProvider(SD_TABLE_CONFIGURATION, { useValue: { filter: { savedFilters: { key: 'global' } } } });
      mount({ savedFilters: undefined });
      expect(trigger()).toBeNull();
    }));

    it('keeps the row while every field is off and there is no keyword', fakeAsync(() => {
      mount({ search: { hideTerm: true, filters: filters().map(entry => ({ ...entry, invisible: true })) } });
      expect(query('.sd-search-bar-field')).toBeNull();
      expect(trigger()).not.toBeNull();
    }));
  });

  describe('save and apply (AC-019)', () => {
    for (const applyOn of ['commit', 'search'] as const) {
      it(`applyOn ${applyOn}: a new table with the same key gets every value back in one read`, fakeAsync(() => {
        mount({ applyOn });
        fill();
        // Từ khoá gõ dở, chưa Enter: bộ lọc giữ những gì đang có trên hàng.
        type('[data-autoid$="-search-term"]', '  Đơn ');
        save('Đơn gấp');
        expect(stored().map(({ name }) => name)).toEqual(['Đơn gấp']);
        expect(valueOf().q).toEqual({ t: 'Đơn', f: jasmine.objectContaining({ note: 'gấp', kind: 'done' }) });
        expect(valueOf().q.f.day).withContext('emptied, although it has a default').toBeNull();
        expect(valueOf().c).withContext('every column filter, empty ones included').toEqual({ name: 'An', id: null });

        fixture.destroy();
        mount({ applyOn });
        const { loader } = fixture.componentInstance;
        expect(request().search.filters.note).toBe('mặc định');
        table.paginator()!.pageIndex = 3;
        table.paginator()!.pageSize = 50;
        table.sort()!.sort({ id: 'name', start: 'desc', disableClear: false });
        settle();
        loader.calls.reset();
        onChange.calls.reset();
        pick();

        expect(loader).toHaveBeenCalledTimes(1);
        expect(request().search).toEqual({
          term: 'Đơn',
          filters: {
            note: 'gấp',
            status: ['new', 'done'],
            period: { from: '2026/01/02', to: '2026/01/05' },
            day: null,
            kind: 'done',
          },
        });
        expect(request().rawColumnFilter).toEqual(jasmine.objectContaining({ name: 'An' }));
        expect(request().columnOperator.name).toBe('START_WITH');
        expect([request().pageNumber, request().pageSize]).withContext('first page, same size').toEqual([0, 50]);
        expect([request().orderBy, request().orderDirection]).toEqual(['name', 'DESC']);

        expect(query<HTMLInputElement>('.sd-search-bar-field sd-input input')!.value).toBe('gấp');
        expect(query<HTMLInputElement>('[data-autoid$="-search-term"]')!.value).toBe('Đơn');
        expect(query<HTMLInputElement>('column-filter input')!.value).toBe('An');
        expect(menu()).toBeNull();
        expect(document.activeElement).toBe(trigger());
        expect(dot()).withContext('the table is filtered').not.toBeNull();
        expect(pending()).toBeFalse();
      }));
    }

    it('gives a saved Date back as a Date, also after the app changed its default', fakeAsync(() => {
      mount();
      type('.sd-search-bar-field sd-input input', 'gấp');
      save('Ngày mặc định cũ');
      fixture.destroy();
      const list = filters();
      (list[3] as { default?: Date }).default = new Date(2030, 5, 6);
      mount({ search: search(list) });
      expect(request().search.filters.day).toEqual(new Date(2030, 5, 6));
      pick();
      expect(request().search.filters.day).toEqual(new Date(2026, 0, 2));
    }));

    it('saves what is typed and not applied yet, and picking a filter leaves nothing pending', fakeAsync(() => {
      mount({ applyOn: 'search' });
      store({ q: { t: '', f: { note: 'đã lưu' } } });
      fixture.destroy();
      mount({ applyOn: 'search' });
      type('.sd-search-bar-field sd-input input', 'nhập dở');
      expect(pending()).toBeTrue();
      save('Nhập dở');
      expect(valueOf(1).q.f.note).toBe('nhập dở');
      expect(pending()).withContext('saving applies nothing').toBeTrue();
      expect(request().search.filters.note).toBe('mặc định');

      pick(0);
      expect(request().search.filters.note).toBe('đã lưu');
      expect(pending()).toBeFalse();
    }));

    it('reports each filter that really changed once, after the write', fakeAsync(() => {
      const operatorChange = jasmine.createSpy('operatorChange');
      store({
        q: { t: '', f: { note: 'gấp', status: null, period: null, day: new Date(2026, 0, 2).toISOString(), kind: 'new' } },
        c: { name: 'An', id: null },
        o: { name: 'START_WITH' },
      });
      mount({ operatorChange });
      onChange.calls.reset();
      pick();
      expect(request().search.filters.day).toEqual(new Date(2026, 0, 2));
      const column = table.tableOption()!.columns[0];
      expect(onChange.calls.allArgs()).toEqual([['gấp'], ['new'], ['An', column, table.columnFilter]]);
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
      store({ c: { name: 'An', created: null } }, { c: { name: 'Bình', created: null } });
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
      store({ q: { t: '', f: { period: null } } });
      mount();
      choose('.sd-search-bar-field sd-date-range', { from: '2026/01/02', to: '2026/01/05' });
      settle();
      pick();
      expect(request().search.filters.period).toEqual({ from: null, to: null });
    }));

    it('never saves or overwrites a filter the user cannot change here', fakeAsync(() => {
      const shared = search();
      shared.filters!.push({ field: 'tenant', title: 'Đơn vị', type: 'values', option: STATUS_OPTION, disabled: true, default: 'new' });
      store({ q: { t: '', f: { tenant: 'done' } }, c: { secret: 'x', name: 'An' } });
      mount({ search: shared }, host => {
        host.option().columns = [...columns(), { field: 'secret', type: 'string', title: 'Ẩn', filter: { disabled: true } } as never];
      });
      table.filterRegister.value.set({ columnFilter: { secret: 'của ứng dụng' } });
      settle();
      pick();
      expect(request().search.filters.tenant).toBe('new');
      expect(request().rawColumnFilter).toEqual(jasmine.objectContaining({ secret: 'của ứng dụng', name: 'An' }));

      save('Không có field khoá');
      expect(Object.keys(valueOf(1).q.f)).toEqual(['note', 'status', 'period', 'day', 'kind']);
      expect('secret' in valueOf(1).c).toBeFalse();
    }));
  });

  describe('records that do not fit the table any more (AC-020)', () => {
    it('drops a field the table no longer has and keeps the current value of a required one', fakeAsync(() => {
      store({ q: { t: '', f: { note: 'gấp', removed: 1, code: null } } });
      const required: SdTableSearchFilter = { field: 'code', title: 'Mã', type: 'string', required: true, default: 'A1' };
      mount({ applyOn: 'search', search: search([required, ...filters()]) });
      type('.sd-search-bar-field sd-input input', 'B2');
      pick();
      expect(request().search.filters).toEqual(jasmine.objectContaining({ code: 'B2', note: 'gấp' }));
      expect('removed' in request().search.filters).toBeFalse();
    }));

    it('does not write a custom value it could not read back', fakeAsync(() => {
      mount({ search: search([...filters(), { field: 'other', title: 'Khác', type: 'custom' } as SdTableSearchFilter]) });
      table['filterSession'].values.search.filters['other'] = { nested: { deep: 1 } };
      type('.sd-search-bar-field sd-input input', 'gấp');
      save('Có ô lạ');
      expect(valueOf().q.f.note).toBe('gấp');
      expect('other' in valueOf().q.f).toBeFalse();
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
      type('.sd-search-bar-field sd-input input', 'gấp');
      loader.calls.reset();
      onChange.calls.reset();
      pick();
      expect(loader).not.toHaveBeenCalled();
      expect(onChange).not.toHaveBeenCalled();
      expect(query<HTMLInputElement>('.sd-search-bar-field sd-input input')!.value).toBe('gấp');
    }));

    it('puts the list back and shows a toast when the browser refuses to write', fakeAsync(() => {
      mount();
      type('.sd-search-bar-field sd-input input', 'gấp');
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
      mount();
      open();
      expect([item('.c-sf-clear').disabled, item('.c-sf-save').disabled]).toEqual([true, true]);
      item('.c-sf-save').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      fixture.detectChanges();
      type('.sd-search-bar-field sd-input input', 'gấp');
      if (!menu()) open();
      expect([item('.c-sf-clear').disabled, item('.c-sf-save').disabled]).toEqual([false, false]);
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
      expect(request().search.filters).toEqual(
        jasmine.objectContaining({ note: 'mặc định', status: undefined, day: new Date(2026, 0, 2), kind: undefined })
      );
      expect(request().rawColumnFilter.name).toBeFalsy();
      expect(document.activeElement).toBe(trigger());
      open();
      expect(item('.c-sf-clear').disabled).toBeTrue();
    }));

    it('the arrows walk Clear, Save and the filters; Delete removes one and Undo puts it back', fakeAsync(() => {
      store({ q: { t: '', f: { note: 'một' } } }, { q: { t: '', f: { note: 'hai' } } });
      mount();
      type('.sd-search-bar-field sd-input input', 'gấp');
      trigger()!.focus();
      open();
      const focused = () => (document.activeElement as HTMLElement).classList[0];
      const press = (key: string) => {
        document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
        fixture.detectChanges();
      };
      expect(focused()).withContext('opened from the keyboard').toBe('c-sf-clear');
      for (const expected of ['c-sf-save', 'c-sf-apply', 'c-sf-apply', 'c-sf-clear']) {
        press('ArrowDown');
        expect(focused()).toBe(expected);
      }
      press('End');
      expect(focused()).toBe('c-sf-apply');
      press('ArrowUp');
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

  describe('on the query bar (AC-018, AC-019)', () => {
    const chips = () =>
      table
        .queryBar()!
        .filters()
        .map(filter => ({ ...filter }) as { field: string; data?: unknown });

    for (const applyOn of ['commit', 'search'] as const) {
      it(`applyOn ${applyOn}: one list for both forms, whichever one saved it`, fakeAsync(() => {
        mount({ applyOn });
        fill();
        type('[data-autoid$="-search-term"]', 'Đơn').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        settle();
        save('Từ Search bar');
        fixture.destroy();

        mount({ applyOn, mode: 'query-bar' });
        const { loader } = fixture.componentInstance;
        loader.calls.reset();
        pick();
        expect(loader).toHaveBeenCalledTimes(1);
        expect(request().search.term).toBe('Đơn');
        expect(request().rawColumnFilter).toEqual(jasmine.objectContaining({ name: 'An' }));
        expect(chips()).toContain(jasmine.objectContaining({ field: 'search:note', data: 'gấp' }));
        expect(chips()).toContain(jasmine.objectContaining({ field: 'column:name', operator: 'START_WITH', data: 'An' }));
        expect(query('sd-query-term-chip')!.textContent).toContain('Đơn');
        expect(dot()).not.toBeNull();

        clear();
        save('Từ Query bar');
        expect(names().length || stored().length)
          .withContext('nothing to save after Clear')
          .toBe(1);
      }));
    }

    it('reports each filter that changed once, like the search bar', fakeAsync(() => {
      store({ q: { t: '', f: { note: 'gấp', kind: 'new' } }, c: { name: 'An' } });
      mount({ mode: 'query-bar' });
      onChange.calls.reset();
      pick();
      const column = table.tableOption()!.columns[0];
      expect(onChange.calls.allArgs()).toEqual([['gấp'], ['new'], ['An', column, table.columnFilter]]);
    }));
  });
});
