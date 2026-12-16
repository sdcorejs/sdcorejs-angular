import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdViewportService } from '@sdcorejs/angular/services/viewport';
import { BrowserUtilities } from '@sdcorejs/utils/fns';
import { LayoutTestTheme } from '../../../testing/layout-theme.spec';
import { SdTableQuickSearchRightDefDirective } from './directives/sd-table-quick-search-right-def.directive';
import { SdTableColumn } from './models/table-column.model';
import { SdTableOption } from './models/table-option.model';
import { SdTableExternalFilter, SdTableOptionFilter, SdTableOptionQuickSearch } from './services/table-filter/table-filter.model';
import { SdTable } from './table.component';

interface Row {
  id: number;
  name: string;
}

const STATUSES = [
  { id: 'new', name: 'Mới' },
  { id: 'done', name: 'Xong' },
];
const STATUS_OPTION = { items: STATUSES, valueField: 'id', displayField: 'name' };

const externals = (): SdTableExternalFilter[] => [
  { field: 'note', title: 'Ghi chú', type: 'string' },
  { field: 'status', title: 'Trạng thái', type: 'values', option: STATUS_OPTION },
];

const quickSearch = (): SdTableOptionQuickSearch => ({
  containFields: ['name'],
  filters: [{ field: 'kind', title: 'Loại', type: 'values', option: STATUS_OPTION }],
});

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdTable, SdTableQuickSearchRightDefDirective, LayoutTestTheme],
  template: `
    <sd-layout-test-theme />
    <div [style.width.px]="width()">
      <sd-table [option]="option()" autoId="row">
        @if (right()) {
          <ng-template sdTableQuickSearchRightDef
            ><button type="button" class="consumer-right" style="height: 32px">Tạo</button></ng-template
          >
        }
      </sd-table>
    </div>
  `,
})
class RowHost {
  readonly width = signal(1200);
  readonly right = signal(false);
  readonly loader = jasmine.createSpy('items').and.callFake(() => ({ items: [{ id: 1, name: 'Đơn 1' }], total: 1 }));
  readonly option = signal<SdTableOption<Row>>({
    type: 'server',
    items: this.loader,
    columns: [{ field: 'name', type: 'string', title: 'Tên' }],
  });
}

describe('SdTable external filter row', () => {
  let fixture: ComponentFixture<RowHost>;
  let table: SdTable<Row>;
  const mobile = signal(false);

  const el = () => fixture.nativeElement.querySelector('sd-table') as HTMLElement;
  const query = <E extends HTMLElement = HTMLElement>(selector: string) => el().querySelector<E>(selector);
  const queryAll = (selector: string) => Array.from(el().querySelectorAll<HTMLElement>(selector));
  const surface = () => query('.sd-table-surface')!;
  const row = () => query('external-filter');
  const t = (key: string) => TestBed.inject(I18nService).t(key);
  const landmarks = () => queryAll('[role="search"]');
  const topRadius = () => getComputedStyle(query('.c-container > .c-table')!).borderTopLeftRadius;
  const request = () => fixture.componentInstance.loader.calls.mostRecent().args[0];

  const settle = () => {
    fixture.detectChanges();
    tick(900);
    flush();
    fixture.detectChanges();
  };

  const mount = (filter: SdTableOptionFilter, setup?: (host: RowHost) => void) => {
    fixture = TestBed.createComponent(RowHost);
    fixture.componentInstance.option().filter = filter;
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
  const enter = (input: HTMLInputElement) => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    mobile.set(false);
    TestBed.configureTestingModule({
      imports: [RowHost, NoopAnimationsModule],
      // why: khung Karma hẹp hơn breakpoint điện thoại; ghim desktop.
      providers: [{ provide: SdViewportService, useValue: { isMobile: mobile } }],
    });
  });

  afterEach(() => {
    fixture?.destroy();
    localStorage.clear();
    sessionStorage.clear();
  });

  describe('on its own', () => {
    it('is the first row of the table card, above the table, and a search landmark without a visible title', fakeAsync(() => {
      mount({ externalFilters: externals() });
      const host = row()!;
      expect(host.parentElement).toBe(surface());
      expect(surface().firstElementChild).toBe(host);
      expect(host.compareDocumentPosition(query('.c-container')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(host.getBoundingClientRect().bottom).toBeLessThanOrEqual(query('.c-container')!.getBoundingClientRect().top);
      expect(host.classList).not.toContain('mb-16');
      expect(getComputedStyle(host).marginBottom).toBe('0px');
      expect(landmarks()).toEqual([host]);
      expect(host.getAttribute('aria-label')).toBe(t('core.component.table.filter'));
      expect(host.textContent).not.toContain(t('core.component.table.filter'));
      expect(query('sd-section, .sd-section-collapse-toggle')).toBeNull();
    }));

    it('joins the table like the quick search row: same padding, white background, rounded top, square corners under it', fakeAsync(() => {
      mount({ externalFilters: externals() });
      const style = getComputedStyle(row()!);
      expect(style.padding).toBe('12px 16px');
      expect(style.backgroundColor).toBe('rgb(255, 255, 255)');
      expect(style.borderTopLeftRadius).withContext('the row carries the corners of the card').toBe('6px');
      expect(style.borderTopRightRadius).toBe('6px');
      expect(topRadius()).toBe('0px');
    }));

    it('keeps 220px fields that wrap, with the buttons on the first line', fakeAsync(() => {
      const many = Array.from({ length: 7 }, (_, index) => ({ field: `f${index}`, title: `F${index}`, type: 'string' as const }));
      mount({ externalFilters: many, applyOn: 'search' });
      const fields = queryAll('external-filter .sd-external-filter-field').map(field => field.getBoundingClientRect());
      expect(fields.length).toBe(7);
      for (const field of fields) expect(field.width).toBeCloseTo(220, 0);
      expect(fields[6].top).toBeGreaterThan(fields[0].top);
      const box = query('.sd-external-filter-field .mat-mdc-text-field-wrapper')!.getBoundingClientRect();
      const button = query('.sd-external-filter-actions button.c-button')!.getBoundingClientRect();
      expect(button.top).toBeCloseTo(box.top, 0);
      expect(button.bottom).toBeCloseTo(box.bottom, 0);
    }));

    it('stacks the fields at 100% in a 500px container, with the buttons under them on the right', fakeAsync(() => {
      mount({ externalFilters: externals(), applyOn: 'search' }, host => host.width.set(500));
      const bounds = row()!.getBoundingClientRect();
      expect(bounds.width).toBe(500);
      const fields = queryAll('external-filter .sd-external-filter-field').map(field => field.getBoundingClientRect());
      for (const field of fields) expect(field.width).toBeCloseTo(468, 0);
      expect(fields[1].top).toBeGreaterThanOrEqual(fields[0].bottom);
      const actions = query('.sd-external-filter-actions')!.getBoundingClientRect();
      expect(actions.top).toBeGreaterThanOrEqual(fields[1].bottom);
      expect(actions.right).toBeCloseTo(bounds.right - 16, 0);
    }));

    it('ignores the deprecated collapse and per-row options', fakeAsync(() => {
      mount({ externalFilters: externals(), collapsible: false, externalFilterCollapsed: true, externalFilterPerRow: 4 });
      const fields = queryAll('external-filter .sd-external-filter-field');
      expect(fields.length).toBe(2);
      for (const field of fields) expect(field.getBoundingClientRect().width).toBeCloseTo(220, 0);
      expect(query('external-filter .sd-section-collapse-toggle')).toBeNull();
    }));
  });

  describe('without a row', () => {
    /** Không có hàng: không landmark, host (nếu có) không chiếm chỗ và card giữ góc bo như bảng không có bộ lọc. */
    const expectNoRow = () => {
      expect(queryAll('.sd-external-filter-field, .sd-external-filter-actions')).toEqual([]);
      if (row()) expect(getComputedStyle(row()!).display).toBe('none');
    };
    const expectPlainCard = () => {
      expect(landmarks()).toEqual([]);
      expect(topRadius()).toBe('6px');
      expect(query('.c-container')!.getBoundingClientRect().top).toBe(surface().getBoundingClientRect().top);
    };

    it('filter.disabled', fakeAsync(() => {
      mount({ externalFilters: externals(), disabled: true });
      expectNoRow();
      expectPlainCard();
    }));

    it('no external filters', fakeAsync(() => {
      mount({ externalFilters: [], applyOn: 'search', savedFilters: { key: 'row-spec' } });
      expectNoRow();
      expectPlainCard();
    }));

    it('query-bar mode', fakeAsync(() => {
      mount({ externalFilters: externals(), mode: 'query-bar' });
      expect(row()).toBeNull();
      expectNoRow();
      expect(landmarks()).toEqual([query('sd-query-bar')!]);
    }));

    it('phone cards, which keep the filters in the mobile filter', fakeAsync(() => {
      mobile.set(true);
      mount(
        { externalFilters: externals() },
        host => (host.option().mobile = { template: { data: item => ({ title: { text: item.name } }) } })
      );
      expect(query('sd-table-mobile-cards')).not.toBeNull();
      expect(row()).toBeNull();
      expectNoRow();
      expect(query('mobile-filter')).not.toBeNull();
    }));

    for (const withQuickSearch of [false, true]) {
      it(`a phone browser with the desktop table${withQuickSearch ? ', quick search on' : ''}`, fakeAsync(() => {
        spyOn(BrowserUtilities, 'isMobile').and.returnValue(true);
        mount({
          externalFilters: externals(),
          applyOn: 'search',
          savedFilters: { key: 'row-spec' },
          ...(withQuickSearch ? { quickSearch: quickSearch() } : {}),
        });
        expectNoRow();
        if (!withQuickSearch) expectPlainCard();
        else expect(landmarks()[0].getAttribute('aria-label')).toBe(t('core.component.table.search'));
      }));
    }

    it('every filter hidden and no button, until a filter is shown', fakeAsync(() => {
      const hidden = externals().map(item => ({ ...item, hidden: true }));
      mount({ externalFilters: hidden });
      expectNoRow();
      expectPlainCard();

      table.filterRegister.configuration.set({ inlineExternal: { note: true } });
      settle();
      expect(queryAll('.sd-external-filter-field').length).toBe(1);
      expect(landmarks()).toEqual([row()!]);
      expect(topRadius()).toBe('0px');

      table.filterRegister.configuration.set({ inlineExternal: { note: false } });
      settle();
      expectNoRow();
      expectPlainCard();
    }));
  });

  it('draws the buttons as one block: round ends, square where they meet', fakeAsync(() => {
    /** Góc trái và góc phải của nút có bo tròn không. */
    const ends = (name: string) => {
      const button = query(`button[data-autoid$="-external-${name}"]`)!;
      const style = getComputedStyle(button);
      const radius = (corner: string) => parseFloat(style.getPropertyValue(`border-${corner}-radius`)) >= 16;
      return [
        [radius('top-left'), radius('bottom-left')],
        [radius('top-right'), radius('bottom-right')],
      ].map(side => (side[0] === side[1] ? side[0] : 'uneven'));
    };
    mount({ externalFilters: externals(), applyOn: 'search' });
    expect(ends('submit')).withContext('search alone').toEqual([true, true]);
    type('.sd-external-filter-field sd-input input', 'gấp');
    expect([...ends('clear'), ...ends('submit')]).toEqual([true, false, false, true]);

    fixture.destroy();
    mount({ externalFilters: externals(), applyOn: 'search', savedFilters: { key: 'row-spec' } });
    expect([...ends('submit'), ...ends('options')]).toEqual([true, false, false, true]);

    fixture.destroy();
    mount({ externalFilters: externals(), savedFilters: { key: 'row-spec' } });
    expect(ends('options')).withContext('one round button').toEqual([true, true]);
  }));

  describe('clear (R-014)', () => {
    const clear = () => query<HTMLButtonElement>('button[data-autoid$="-external-clear"]')!;
    const clearVisible = () => !!clear() && getComputedStyle(clear()).visibility === 'visible';
    const noteInput = () => query<HTMLInputElement>('.sd-external-filter-field sd-input input')!;
    const keyword = () => query<HTMLInputElement>('.sd-quick-search-keyword input')!;
    const columnInput = () => query<HTMLInputElement>('column-filter input')!;
    const columns = (): SdTableOption<Row>['columns'] => [
      { field: 'name', type: 'string', title: 'Tên', filter: { operator: { enable: true } } },
    ];

    for (const applyOn of ['commit', 'search'] as const) {
      it(`applyOn ${applyOn}: puts every filter back to its default in one read, and calls onClearFilter once`, fakeAsync(() => {
        const onClearFilter = jasmine.createSpy('onClearFilter');
        const onChange = jasmine.createSpy('onChange');
        const [note, status] = externals();
        const filters = [{ ...note, default: 'mặc định', onChange }, status] as SdTableExternalFilter[];
        mount(
          { applyOn, externalFilters: filters, quickSearch: quickSearch(), onClearFilter },
          host => (host.option().columns = columns())
        );
        const { loader } = fixture.componentInstance;
        expect(noteInput().value).toBe('mặc định');
        expect(clearVisible()).withContext('a default that is not empty is nothing to clear').toBeFalse();

        type('.sd-external-filter-field sd-input input', 'gấp');
        expect(clearVisible()).withContext('typed, not applied yet').toBeTrue();
        enter(type('.sd-quick-search-keyword input', 'Đơn'));
        const column = type('column-filter input', 'An');
        column.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
        settle();
        expect(request().rawExternalFilter.note).toBe('gấp');
        expect(request().quickSearch.term).toBe('Đơn');
        expect(request().rawColumnFilter.name).toBe('An');

        type('.sd-quick-search-keyword input', 'Đơn đang gõ dở');
        loader.calls.reset();
        clear().focus();
        clear().click();
        settle();
        expect(loader).toHaveBeenCalledTimes(1);
        expect(request().rawExternalFilter.note).toBe('mặc định');
        expect(request().quickSearch.term).toBe('');
        expect(request().rawColumnFilter.name).toBeFalsy();
        expect([noteInput().value, keyword().value, columnInput().value]).toEqual(['mặc định', '', '']);
        expect(onClearFilter).toHaveBeenCalledTimes(1);
        expect(onChange).withContext('clearing is not an edit of the field').not.toHaveBeenCalled();
        expect(clearVisible()).toBeFalse();
        expect(document.activeElement).toBe(applyOn === 'search' ? query('button[data-autoid$="-external-submit"]') : noteInput());
      }));
    }

    it('shows for each kind of filter alone, and hides once the value is back at its default', fakeAsync(() => {
      mount(
        { applyOn: 'search', externalFilters: [{ field: 'period', title: 'Kỳ', type: 'daterange' }], quickSearch: quickSearch() },
        host => (host.option().columns = columns())
      );
      expect(clearVisible()).toBeFalse();

      // sd-date-range phát form trước khi ghi model.
      const range = fixture.debugElement.query(By.css('.sd-external-filter-field sd-date-range')).componentInstance;
      range.control1.setValue(new Date(2026, 0, 2));
      range.control2.setValue(new Date(2026, 0, 5));
      range.onEndChange(null);
      fixture.detectChanges();
      expect(clearVisible()).withContext('date range').toBeTrue();
      clear().click();
      settle();
      expect(clearVisible()).toBeFalse();

      type('.sd-quick-search-keyword input', '   ');
      expect(clearVisible()).withContext('blank keyword').toBeFalse();
      type('.sd-quick-search-keyword input', 'Đơn');
      expect(clearVisible()).withContext('typed keyword').toBeTrue();
      type('.sd-quick-search-keyword input', '');
      expect(clearVisible()).toBeFalse();

      fixture.debugElement.query(By.css('.sd-quick-search-dropdown')).triggerEventHandler('sdChange', 'new');
      settle();
      expect(clearVisible()).withContext('dropdown').toBeTrue();
      clear().click();
      settle();
      expect(clearVisible()).toBeFalse();

      const operator = () => table.filterRegister.value.get().columnOperator!['name'];
      const pick = (value: 'EQUAL' | 'NULL') => {
        table.columnOperator['name'] = value;
        table.onOperatorChange(table.tableOption()!.columns[0] as SdTableColumn, value);
        settle();
      };
      expect(operator()).toBe('CONTAIN');
      pick('EQUAL');
      expect(clearVisible()).withContext('an operator without a value filters nothing').toBeFalse();
      pick('NULL');
      expect(clearVisible()).withContext('NULL filters without a value').toBeTrue();
      for (const round of [1, 2]) {
        clear().click();
        settle();
        expect(operator()).withContext(`round ${round}`).toBe('CONTAIN');
        expect(clearVisible()).toBeFalse();
        pick('NULL');
      }
    }));

    it('calls no onChange, and lets a column filter report the same value again afterwards', fakeAsync(() => {
      const onChange = jasmine.createSpy('column onChange');
      const onQuickChange = jasmine.createSpy('quick onChange');
      const quick = quickSearch();
      quick.filters![0].onChange = onQuickChange;
      mount({ externalFilters: externals(), quickSearch: quick }, host => {
        host.option().columns = [{ field: 'name', type: 'string', title: 'Tên', filter: { onChange } }];
      });
      const commit = (value: string) => {
        type('column-filter input', value).dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
        settle();
      };
      commit('An');
      fixture.debugElement.query(By.css('.sd-quick-search-dropdown')).triggerEventHandler('sdChange', 'new');
      settle();
      expect(onChange).toHaveBeenCalledTimes(1);
      onChange.calls.reset();
      onQuickChange.calls.reset();

      clear().click();
      settle();
      columnInput().dispatchEvent(new Event('blur'));
      settle();
      expect(onChange).withContext('cleared, then left without typing').not.toHaveBeenCalled();
      expect(onQuickChange).not.toHaveBeenCalled();

      commit('An');
      expect(onChange).withContext('the same value as before Clear').toHaveBeenCalledTimes(1);
    }));

    it('leaves what the user cannot change on this screen out of it', fakeAsync(() => {
      const shared = quickSearch();
      shared.filters!.push({ field: 'tenant', title: 'Đơn vị', type: 'values', option: STATUS_OPTION, disabled: true });
      mount({ externalFilters: externals(), quickSearch: shared }, host => {
        host.option().columns = [
          { field: 'name', type: 'string', title: 'Tên', filter: { disabled: true } },
          { field: 'id', type: 'number', title: 'Mã', hidden: true },
        ];
      });
      const value = table.filterRegister.value.get();
      table.filterRegister.value.set({
        columnFilter: { ...value.columnFilter, name: 'An', id: 1 },
        quickSearch: { term: '', filters: { ...value.quickSearch?.filters, tenant: 'done' } },
      });
      settle();
      expect(clearVisible()).toBeFalse();
    }));
  });

  describe('merged with the quick search', () => {
    const merged = (filter: SdTableOptionFilter = {}, setup?: (host: RowHost) => void) =>
      mount({ externalFilters: externals(), quickSearch: quickSearch(), ...filter }, setup);
    const PARTS =
      '.sd-external-filter-field, .sd-quick-search-dropdown, .sd-quick-search-keyword, .sd-external-filter-actions, .consumer-right';
    const order = () =>
      queryAll(PARTS).map(part => Array.from(part.classList).find(name => /^(sd-external|sd-quick|consumer)/.test(name))!);
    const divider = () => getComputedStyle(query('.sd-quick-search-right')!, '::before');

    it('is one row: external fields, dropdowns, keyword, buttons, divider, right slot', fakeAsync(() => {
      merged({ applyOn: 'search' }, host => host.right.set(true));
      expect(order()).toEqual([
        'sd-external-filter-field',
        'sd-external-filter-field',
        'sd-quick-search-dropdown',
        'sd-quick-search-keyword',
        'sd-external-filter-actions',
        'consumer-right',
      ]);
      const controls = query('.sd-quick-search-controls')!;
      for (const part of queryAll('.sd-external-filter-field, .sd-external-filter-actions')) expect(part.parentElement).toBe(controls);
      expect(controls.contains(query('.consumer-right'))).toBeFalse();
      expect(getComputedStyle(row()!).display).toBe('none');
      for (const field of queryAll('.sd-external-filter-field')) expect(field.getBoundingClientRect().width).toBeCloseTo(220, 0);
      expect(getComputedStyle(controls).gap).toBe('12px');
      expect(topRadius()).toBe('0px');
    }));

    it('has one search landmark, named after the filters only while it holds the external filters', fakeAsync(() => {
      merged();
      expect(landmarks()).toEqual([query('.sd-quick-search-controls')!]);
      expect(landmarks()[0].getAttribute('aria-label')).toBe(t('core.component.table.filter'));

      fixture.destroy();
      mount({ quickSearch: quickSearch() });
      expect(landmarks()).toEqual([query('.sd-quick-search-controls')!]);
      expect(landmarks()[0].getAttribute('aria-label')).toBe(t('core.component.table.search'));
    }));

    it('adds nothing while every external filter is hidden and there is no button', fakeAsync(() => {
      merged({ externalFilters: externals().map(item => ({ ...item, hidden: true })) }, host => host.right.set(true));
      expect(order()).toEqual(['sd-quick-search-dropdown', 'sd-quick-search-keyword', 'consumer-right']);
      expect(landmarks().map(item => item.getAttribute('aria-label'))).toEqual([t('core.component.table.search')]);

      table.filterRegister.configuration.set({ inlineExternal: { note: true } });
      settle();
      expect(order()).toEqual([
        'sd-external-filter-field',
        'sd-quick-search-dropdown',
        'sd-quick-search-keyword',
        'sd-external-filter-actions',
        'consumer-right',
      ]);
      expect(landmarks()[0].getAttribute('aria-label')).toBe(t('core.component.table.filter'));
    }));

    it('draws the 1px divider only between visible buttons and the right slot, which never moves', fakeAsync(() => {
      merged({ applyOn: 'search' }, host => host.right.set(true));
      expect(divider().content).not.toBe('none');
      expect(divider().width).toBe('1px');
      const actions = query('.sd-external-filter-actions')!.getBoundingClientRect();
      const slot = query('.sd-quick-search-right')!.getBoundingClientRect();
      expect(slot.left).toBeGreaterThan(actions.right);
      expect(query('.consumer-right')!.getBoundingClientRect().left).toBeGreaterThan(slot.left + 1);

      fixture.destroy();
      merged({}, host => host.right.set(true));
      expect(divider().content).withContext('no button to see').toBe('none');
      const right = query('.consumer-right')!.getBoundingClientRect();
      const input = type('.sd-external-filter-field sd-input input', 'gấp');
      input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
      settle();
      expect(divider().content).withContext('the clear button shows').not.toBe('none');
      expect(query('.consumer-right')!.getBoundingClientRect()).toEqual(right);

      fixture.destroy();
      merged({ applyOn: 'search' });
      expect(query('.sd-quick-search-right')).withContext('no right slot').toBeNull();
    }));

    const BOXES = [
      '.sd-external-filter-field .mat-mdc-text-field-wrapper',
      '.sd-quick-search-dropdown .mat-mdc-text-field-wrapper',
      '.sd-quick-search-field',
      '.sd-external-filter-actions button.c-button',
      '.consumer-right',
    ].join(', ');
    const expectAligned = (boxes: { part: HTMLElement; box: DOMRect }[]) => {
      for (const { part, box } of boxes) {
        expect(Math.abs(box.bottom - boxes[0].box.bottom))
          .withContext(`${part.className} bottom`)
          .toBeLessThan(0.5);
        // why: sd-date-range cỡ sm tự cao 34px, hơn các control khác 2px; trong hàng nó vẫn bám cùng đáy.
        expect(box.height)
          .withContext(`${part.className} height`)
          .toBe(part.closest('sd-date-range') ? 34 : 32);
      }
    };
    const boxes = () => queryAll(BOXES).map(part => ({ part, box: part.getBoundingClientRect() }));

    it('lines up every field type, the dropdown, keyword, buttons and right slot on one line', fakeAsync(() => {
      const types = ['string', 'number', 'boolean', 'date', 'datetime', 'daterange'] as const;
      const typed = types.map(kind => ({ field: kind, title: kind, type: kind }) as SdTableExternalFilter);
      merged({ externalFilters: typed, applyOn: 'search' }, host => {
        host.width.set(2600);
        host.right.set(true);
      });
      expect(boxes().length).toBe(types.length + 1 + 1 + 2 + 1);
      expectAligned(boxes());
    }));

    it('keeps the controls of the last line level when the row wraps', fakeAsync(() => {
      merged({ applyOn: 'search' }, host => {
        host.width.set(900);
        host.right.set(true);
      });
      const all = boxes();
      const keyword = all.find(({ part }) => part.matches('.sd-quick-search-field'))!;
      expect(keyword.box.top).toBeGreaterThan(all[0].box.bottom);
      expectAligned(all.slice(0, 3));
      expectAligned(all.slice(3));
    }));

    it('stacks every part at 100% in a 550px container, buttons on the right and no divider', fakeAsync(() => {
      merged({ applyOn: 'search' }, host => {
        host.width.set(550);
        host.right.set(true);
      });
      const bounds = query('sd-table-quick-search')!.getBoundingClientRect();
      const fields = queryAll('.sd-external-filter-field, .sd-quick-search-dropdown, .sd-quick-search-keyword');
      expect(fields.length).toBe(4);
      for (const field of fields) expect(field.getBoundingClientRect().width).withContext(field.className).toBeCloseTo(518, 0);
      const parts = queryAll(PARTS).map(part => part.getBoundingClientRect());
      for (let index = 1; index < parts.length; index++) expect(parts[index].top).toBeGreaterThanOrEqual(parts[index - 1].bottom);
      expect(query('.sd-external-filter-actions')!.getBoundingClientRect().right).toBeCloseTo(bounds.right - 16, 0);
      expect(query('.consumer-right')!.getBoundingClientRect().left).toBeCloseTo(bounds.left + 16, 0);
      expect(divider().display).toBe('none');
    }));

    it('follows an option that adds or drops the quick search or the external filters', fakeAsync(() => {
      const required: SdTableExternalFilter[] = [{ field: 'code', title: 'Mã', type: 'string', required: true, default: 'A1' }];
      const { option, loader } = (merged({ externalFilters: required }), fixture.componentInstance);
      const swap = (filter: SdTableOptionFilter) => {
        loader.calls.reset();
        option.update(current => ({ ...current, filter }));
        settle();
      };
      const codeInput = () => query<HTMLInputElement>('.sd-external-filter-field sd-input input')!;
      const controls = () => Object.keys(table.externalFilter()!.form.controls).length;
      expect(request().rawExternalFilter.code).toBe('A1');

      swap({ externalFilters: required });
      expect(landmarks()).toEqual([row()!]);
      expect(codeInput().value).toBe('A1');
      expect(controls()).toBe(1);
      expect(request().rawExternalFilter.code).toBe('A1');

      swap({ externalFilters: required, quickSearch: quickSearch() });
      expect(landmarks()).toEqual([query('.sd-quick-search-controls')!]);
      expect(order()).toEqual([
        'sd-external-filter-field',
        'sd-quick-search-dropdown',
        'sd-quick-search-keyword',
        'sd-external-filter-actions',
      ]);
      expect(codeInput().value).toBe('A1');
      expect(controls()).toBe(1);
      expect(request().rawExternalFilter.code).toBe('A1');
      // Ô bắt buộc vẫn chặn đọc sau khi control chuyển sang hàng quick search.
      loader.calls.reset();
      type('.sd-external-filter-field sd-input input', '');
      enter(type('.sd-quick-search-keyword input', 'Đơn'));
      settle();
      expect(loader).not.toHaveBeenCalled();

      swap({ quickSearch: quickSearch() });
      expect(order()).toEqual(['sd-quick-search-dropdown', 'sd-quick-search-keyword']);
      expect(landmarks()[0].getAttribute('aria-label')).toBe(t('core.component.table.search'));
      expect(loader).toHaveBeenCalledTimes(1);
    }));

    it('Enter in the keyword field still applies the keyword', fakeAsync(() => {
      merged();
      const { loader } = fixture.componentInstance;
      loader.calls.reset();
      enter(type('.sd-quick-search-keyword input', 'Đơn'));
      settle();
      expect(loader).toHaveBeenCalledTimes(1);
      expect(request().quickSearch.term).toBe('Đơn');
    }));

    it('Enter in an external field applies it, and Clear empties it again', fakeAsync(() => {
      merged();
      const { loader } = fixture.componentInstance;
      const input = type('.sd-external-filter-field sd-input input', 'gấp');
      loader.calls.reset();
      input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
      settle();
      expect(loader).toHaveBeenCalledTimes(1);
      expect(request().rawExternalFilter.note).toBe('gấp');

      query('[data-autoid$="-external-clear"]')!.click();
      settle();
      expect(request().rawExternalFilter.note).toBeFalsy();
      expect(query<HTMLInputElement>('.sd-external-filter-field sd-input input')!.value).toBe('');
    }));
  });

  describe('pending external values (applyOn search)', () => {
    const pending = (filter: SdTableOptionFilter = {}) =>
      mount({ applyOn: 'search', externalFilters: externals(), quickSearch: quickSearch(), ...filter });
    const noteInput = () => query<HTMLInputElement>('.sd-external-filter-field sd-input input')!;
    const dirtyDot = () => query('.sd-external-filter-actions .sd-button__indicator');

    for (const [name, change] of [
      ['keyword', () => enter(type('.sd-quick-search-keyword input', 'Đơn'))],
      ['dropdown', () => fixture.debugElement.query(By.css('.sd-quick-search-dropdown')).triggerEventHandler('sdChange', 'new')],
    ] as const) {
      it(`a quick search ${name} change applies them together, in one read`, fakeAsync(() => {
        pending();
        const { loader } = fixture.componentInstance;
        type('.sd-external-filter-field sd-input input', 'gấp');
        expect(dirtyDot()).not.toBeNull();
        loader.calls.reset();
        change();
        settle();
        expect(loader).toHaveBeenCalledTimes(1);
        expect(request().rawExternalFilter.note).toBe('gấp');
        expect(name === 'keyword' ? request().quickSearch.term : request().quickSearch.filters.kind).toBe(
          name === 'keyword' ? 'Đơn' : 'new'
        );
        expect(noteInput().value).toBe('gấp');
        expect(dirtyDot()).toBeNull();
      }));
    }

    it('a quick search change still reads nothing while a required external filter is empty', fakeAsync(() => {
      pending({ externalFilters: [...externals(), { field: 'code', title: 'Mã', type: 'string', required: true }] });
      const { loader } = fixture.componentInstance;
      expect(loader).not.toHaveBeenCalled();
      type('.sd-external-filter-field sd-input input', 'gấp');
      enter(type('.sd-quick-search-keyword input', 'Đơn'));
      settle();
      expect(loader).not.toHaveBeenCalled();
      expect(noteInput().value).toBe('gấp');

      const inputs = queryAll('.sd-external-filter-field sd-input input') as HTMLInputElement[];
      inputs[1].value = 'A1';
      inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
      enter(type('.sd-quick-search-keyword input', 'Đơn 1'));
      settle();
      expect(loader).toHaveBeenCalledTimes(1);
      expect(request().rawExternalFilter).toEqual(jasmine.objectContaining({ note: 'gấp', code: 'A1' }));
    }));

    it('a quick search default that changes from outside reloads without applying or dropping them', fakeAsync(() => {
      const tenant = signal('new');
      const shared = quickSearch();
      shared.filters![0].default = tenant;
      pending({ quickSearch: shared });
      const { loader } = fixture.componentInstance;
      type('.sd-external-filter-field sd-input input', 'gấp');
      loader.calls.reset();
      tenant.set('done');
      settle();
      expect(loader).toHaveBeenCalledTimes(1);
      expect(request().quickSearch.filters.kind).toBe('done');
      expect(request().rawExternalFilter.note).toBeFalsy();
      expect(noteInput().value).toBe('gấp');
      expect(dirtyDot()).not.toBeNull();
    }));

    it('leaving a column filter stores the column value without a read and keeps them pending', fakeAsync(() => {
      pending();
      const { loader } = fixture.componentInstance;
      type('.sd-external-filter-field sd-input input', 'gấp');
      loader.calls.reset();
      const column = type('column-filter input', 'An');
      column.dispatchEvent(new Event('blur'));
      settle();
      expect(loader).not.toHaveBeenCalled();
      expect(table.filterRegister.value.get().externalFilter?.['note']).toBeFalsy();
      expect(table.filterRegister.value.get().columnFilter).toEqual(jasmine.objectContaining({ name: 'An' }));
      expect(noteInput().value).toBe('gấp');
      expect(column.value).toBe('An');
      expect(dirtyDot()).withContext('the rows do not match the typed value yet').not.toBeNull();

      enter(type('.sd-quick-search-keyword input', 'Đơn'));
      settle();
      expect(loader).toHaveBeenCalledTimes(1);
      expect(request().rawColumnFilter).toEqual(jasmine.objectContaining({ name: 'An' }));
      expect(request().rawExternalFilter.note).toBe('gấp');
    }));

    it('leaving an unchanged column filter right after Enter keeps the read that Enter asked for', fakeAsync(() => {
      pending();
      const { loader } = fixture.componentInstance;
      loader.calls.reset();
      const column = type('column-filter input', 'An');
      column.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
      column.dispatchEvent(new Event('blur'));
      settle();
      expect(loader).toHaveBeenCalledTimes(1);
      expect(request().rawColumnFilter).toEqual(jasmine.objectContaining({ name: 'An' }));
    }));
  });
});
