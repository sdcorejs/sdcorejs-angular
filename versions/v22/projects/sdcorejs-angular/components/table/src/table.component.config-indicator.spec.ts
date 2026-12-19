import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flush, flushMicrotasks, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { SdConfirmService } from '@sdcorejs/angular/services/confirm';
import { SdViewportService } from '@sdcorejs/angular/services/viewport';
import { ConfigComponent } from './components/config/config.component';
import { SD_TABLE_CONFIGURATION } from './configurations';
import { SdTableOption } from './models/table-option.model';
import { SdTable } from './table.component';

// The settings button of the table footer carries a red dot (the default indicator color) while the table uses a setup of its own
// (handoff table-settings, "Đánh dấu nút Thiết lập").

interface Order {
  id: number;
  code: string;
  total: number;
  status: string;
  phone?: string;
}

type LocalOption = Extract<SdTableOption<Order>, { type: 'local' }>;

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdTable],
  template: `<sd-table [option]="option" autoId="orders" />`,
})
class SettingsHost {
  option!: LocalOption;
}

describe('SdTable settings button indicator', () => {
  let fixture: ComponentFixture<SettingsHost>;
  let table: SdTable<Order>;
  let key: string;
  const mobile = signal(false);

  const buildOption = (overrides: Partial<LocalOption> = {}): LocalOption => ({
    type: 'local',
    key,
    items: () => [{ id: 1, code: 'DH-1', total: 100, status: 'new' }],
    config: { visible: true, resizable: true },
    columns: [
      { field: 'code', title: 'Mã đơn', type: 'string', width: '120px' },
      { field: 'total', title: 'Tổng tiền', type: 'number', width: '140px' },
      { field: 'status', title: 'Trạng thái', type: 'string' },
    ],
    filter: {
      search: {
        filters: [
          { field: 'status', title: 'Trạng thái', type: 'string' },
          { field: 'note', title: 'Ghi chú', type: 'string', invisible: true },
        ],
      },
    },
    ...overrides,
  });

  const configure = (isMobile = false) => {
    mobile.set(isMobile);
    TestBed.configureTestingModule({
      imports: [SettingsHost, NoopAnimationsModule],
      providers: [
        { provide: SdViewportService, useValue: { isMobile: mobile } },
        // why: Khôi phục mặc định hỏi xác nhận trước; spec bấm "đồng ý" ngay.
        { provide: SdConfirmService, useValue: { confirm: () => Promise.resolve() } },
      ],
    });
  };

  const settle = () => {
    fixture.detectChanges();
    tick(900);
    flush();
    fixture.detectChanges();
  };

  const mount = (option: LocalOption) => {
    fixture = TestBed.createComponent(SettingsHost);
    fixture.componentInstance.option = option;
    settle();
    table = fixture.debugElement.query(By.directive(SdTable)).componentInstance;
  };

  const button = (): HTMLButtonElement | null =>
    fixture.nativeElement.querySelector('[data-autoid="components-button-components-table-orders-config"]');
  const indicator = (): HTMLElement | null => button()?.closest('sd-button')?.querySelector('.sd-button__indicator') ?? null;
  const config = (): ConfigComponent => fixture.debugElement.query(By.directive(ConfigComponent)).componentInstance;

  /** Opens the settings modal, applies `edit` to it and presses Apply. */
  const apply = (edit: (component: ConfigComponent) => void = () => undefined) => {
    config().open();
    settle();
    edit(config());
    config().onSave();
    settle();
  };

  const restoreDefaults = () => {
    config().open();
    settle();
    config().onReset();
    flushMicrotasks();
    settle();
  };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem('sd-core.language', 'vi');
    key = `indicator-spec-${Math.random().toString(36).slice(2)}`;
  });

  afterEach(() => {
    fixture?.destroy();
    document.body.querySelectorAll('.cdk-overlay-container').forEach(el => (el.innerHTML = ''));
    localStorage.clear();
    sessionStorage.clear();
  });

  describe('desktop', () => {
    beforeEach(() => configure());

    it('is off with the default setup', fakeAsync(() => {
      mount(buildOption());
      expect(button()).not.toBeNull();
      expect(indicator()).toBeNull();
      expect(table.hasCustomSetup()).toBe(false);
    }));

    it('stays off after Apply without a change', fakeAsync(() => {
      mount(buildOption());
      apply();
      expect(indicator()).toBeNull();
    }));

    it('turns on after Apply with a change, as a red dot with a screen-reader label', fakeAsync(() => {
      mount(buildOption());
      apply(component => component.setShown('total', false));
      const dot = indicator();
      expect(dot).not.toBeNull();
      expect(dot!.classList).toContain('sd-button__indicator--dot');
      expect(dot!.getAttribute('data-color')).toBe('error');
      const label = button()!.closest('sd-button')!.querySelector<HTMLElement>('.sd-button__indicator-label')!;
      expect(label.textContent!.trim()).toBe('Đang dùng thiết lập riêng');
      expect(button()!.getAttribute('aria-describedby')!.split(' ')).toContain(label.id);
    }));

    it('turns on after a column is resized on the table', fakeAsync(() => {
      mount(buildOption());
      table.onColumnResize('code', '260px');
      settle();
      expect(indicator()).not.toBeNull();
    }));

    it('turns on when the filters shown on the search bar differ from the option', fakeAsync(() => {
      mount(buildOption());
      table.filterRegister!.configuration.set({ visible: { status: true, note: true } });
      settle();
      expect(indicator()).not.toBeNull();
    }));

    it('turns off right after Restore defaults, filters of the search bar included', fakeAsync(() => {
      mount(buildOption());
      apply(component => component.setTitle('code', 'Mã'));
      table.filterRegister!.configuration.set({ visible: { status: false, note: true } });
      settle();
      expect(indicator()).not.toBeNull();

      restoreDefaults();
      expect(indicator()).toBeNull();
      expect(table.filterRegister!.configuration.get().visible).toEqual({ status: true, note: false });
    }));

    it('does not turn on when a column is added to the option', fakeAsync(() => {
      mount(buildOption());
      apply();
      const columns = buildOption().columns;
      fixture.componentInstance.option = buildOption({
        columns: [columns[0], { field: 'phone', title: 'Điện thoại', type: 'string' }, ...columns.slice(1)],
      });
      settle();
      expect(indicator()).toBeNull();
    }));

    it('keeps the dot after a reload when the option has a key', fakeAsync(() => {
      mount(buildOption());
      apply(component => component.setFixed('total', true));
      fixture.destroy();
      mount(buildOption());
      expect(indicator()).not.toBeNull();
    }));

    it('turns on when the stored filter mode differs from the option, and off when it matches', fakeAsync(() => {
      mount(buildOption());
      table.filterRegister!.configuration.set({ mode: 'query-bar' });
      settle();
      expect(indicator()).not.toBeNull();
      table.filterRegister!.configuration.set({ mode: 'search-bar' });
      settle();
      expect(indicator()).toBeNull();
    }));

    it('follows the session storage when the option has no key', fakeAsync(() => {
      mount(buildOption({ key: undefined }));
      expect(indicator()).toBeNull();
      table.onColumnResize('total', '200px');
      settle();
      expect(indicator()).not.toBeNull();
    }));
  });

  // The filter mode the user picks in the settings modal wins over filter.mode, unless filter.modeSelectable is false.
  describe('stored filter mode', () => {
    const mode = () => (fixture.nativeElement.querySelector('sd-table') as HTMLElement).getAttribute('data-filter-mode');

    it('wins over the option, and follows the option again when cleared', fakeAsync(() => {
      configure();
      mount(buildOption());
      table.filterRegister!.configuration.set({ mode: 'query-bar' });
      settle();
      expect(mode()).toBe('query-bar');
      expect(fixture.nativeElement.querySelector('sd-query-bar')).not.toBeNull();
      table.filterRegister!.configuration.set({ mode: undefined });
      settle();
      expect(mode()).toBe('search-bar');
    }));

    it('is read back after a reload when the filter has a key', fakeAsync(() => {
      configure();
      const withKey = () => buildOption({ filter: { ...buildOption().filter, key } });
      mount(withKey());
      table.filterRegister!.configuration.set({ mode: 'query-bar' });
      settle();
      fixture.destroy();
      mount(withKey());
      expect(mode()).toBe('query-bar');
    }));

    it('is cleared by Restore defaults', fakeAsync(() => {
      configure();
      mount(buildOption({ filter: { ...buildOption().filter, mode: 'query-bar' } }));
      table.filterRegister!.configuration.set({ mode: 'search-bar' });
      settle();
      expect(mode()).toBe('search-bar');
      expect(indicator()).not.toBeNull();

      restoreDefaults();
      expect(mode()).toBe('query-bar');
      expect(table.filterRegister!.configuration.get().mode).toBeUndefined();
      expect(indicator()).toBeNull();
    }));

    it('is ignored with filter.modeSelectable false', fakeAsync(() => {
      configure();
      mount(buildOption({ filter: { ...buildOption().filter, modeSelectable: false } }));
      table.filterRegister!.configuration.set({ mode: 'query-bar' });
      settle();
      expect(mode()).toBe('search-bar');
      expect(indicator()).toBeNull();
    }));

    it('takes filter.modeSelectable from SD_TABLE_CONFIGURATION, and the option wins', fakeAsync(() => {
      mobile.set(false);
      TestBed.configureTestingModule({
        imports: [SettingsHost, NoopAnimationsModule],
        providers: [
          { provide: SdViewportService, useValue: { isMobile: mobile } },
          { provide: SD_TABLE_CONFIGURATION, useValue: { filter: { modeSelectable: false } } },
        ],
      });
      mount(buildOption({ filter: { ...buildOption().filter, key } }));
      table.filterRegister!.configuration.set({ mode: 'query-bar' });
      settle();
      expect(mode()).toBe('search-bar');
      fixture.destroy();
      mount(buildOption({ filter: { ...buildOption().filter, key, modeSelectable: true } }));
      expect(mode()).toBe('query-bar');
    }));

    it('keeps the search bar on mobile', fakeAsync(() => {
      configure(true);
      mount(buildOption());
      table.filterRegister!.configuration.set({ mode: 'query-bar' });
      settle();
      expect(mode()).toBe('search-bar');
    }));
  });

  // The "Bộ lọc" tab of the settings modal: the table hands it the filter setup and stores what Apply sends back.
  describe('filter tab', () => {
    const mode = () => (fixture.nativeElement.querySelector('sd-table') as HTMLElement).getAttribute('data-filter-mode');

    it('hands the modal the filter forms and the filters of the search bar', fakeAsync(() => {
      configure();
      const option = buildOption();
      option.filter!.search!.filters!.push({ field: 'area', title: 'Khu vực', type: 'custom' });
      mount(option);
      expect(config().filterSetup()).toEqual({
        mode: 'search-bar',
        storedMode: undefined,
        modeSelectable: true,
        filters: [
          { field: 'status', title: 'Trạng thái', required: false, shown: true },
          { field: 'note', title: 'Ghi chú', required: false, shown: false },
          { field: 'area', title: 'Khu vực', required: false, shown: true },
        ],
        barBlockedBy: [],
      });
    }));

    it('names the required filters the bar cannot show', fakeAsync(() => {
      configure();
      const option = buildOption();
      option.filter!.search!.filters!.push({ field: 'area', title: 'Khu vực', type: 'custom', required: true });
      mount(option);
      expect(config().filterSetup()!.barBlockedBy).toEqual(['Khu vực']);
    }));

    it('stores what Apply sends, and the table follows it', fakeAsync(() => {
      configure();
      mount(buildOption({ filter: { ...buildOption().filter, key } }));
      apply(component => {
        component.selectTab('filters');
        component.setFilterShown('note', true);
      });
      expect(fixture.nativeElement.querySelector('.sd-search-bar-field[data-field="note"]')).not.toBeNull();
      expect(table.filterRegister!.configuration.get()).toEqual({ visible: { status: true, note: true } });
      apply(component => {
        component.selectTab('filters');
        component.pickMode('query-bar');
      });
      expect(mode()).toBe('query-bar');
      expect(table.filterRegister!.configuration.get()).toEqual({ visible: { status: true, note: true }, mode: 'query-bar' });
      expect(indicator()).not.toBeNull();

      restoreDefaults();
      expect(mode()).toBe('search-bar');
      expect(table.filterRegister!.configuration.get()).toEqual({ visible: { status: true, note: false } });
    }));

    it('gives the modal no filter tab with filter.disabled or without any filter', fakeAsync(() => {
      configure();
      mount(buildOption({ filter: { ...buildOption().filter, disabled: true } }));
      expect(config().filterSetup()).toBeUndefined();
      fixture.destroy();
      mount(
        buildOption({
          columns: buildOption().columns.map(column => ({ ...column, filter: { disabled: true } })) as LocalOption['columns'],
          filter: {},
        })
      );
      expect(config().filterSetup()).toBeUndefined();
    }));

    it('gives the modal no filter tab with modeSelectable false and no filter on the search bar', fakeAsync(() => {
      configure();
      mount(buildOption({ filter: { modeSelectable: false } }));
      expect(config().filterSetup()).toBeUndefined();
      fixture.destroy();
      mount(buildOption({ filter: { ...buildOption().filter, modeSelectable: false } }));
      expect(config().filterSetup()?.modeSelectable).toBeFalse();
    }));

    it('gives the modal no filter tab on mobile', fakeAsync(() => {
      configure(true);
      mount(buildOption());
      expect(config().filterSetup()).toBeUndefined();
    }));
  });

  describe('mobile', () => {
    beforeEach(() => configure(true));

    it('shows no dot on mobile', fakeAsync(() => {
      mount(buildOption());
      table.onColumnResize('code', '260px');
      settle();
      expect(table.hasCustomSetup()).toBe(true);
      expect(indicator()).toBeNull();
    }));
  });
});
