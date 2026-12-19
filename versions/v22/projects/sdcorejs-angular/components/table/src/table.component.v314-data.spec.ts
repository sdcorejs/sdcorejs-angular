import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { Router, provideRouter } from '@angular/router';
import { SD_CORE_CONFIGURATION } from '@sdcorejs/angular/configurations';
import { SdViewportService } from '@sdcorejs/angular/services/viewport';
import { SdTableOption } from './models/table-option.model';
import {
  V314_SAVED_KEY,
  V314_SAVED_RESULTS,
  V314_STORAGE_CASES,
  V314_STORAGE_RESULTS,
  V314_URL_RESULTS,
  fromV314Table,
  sortedConditions,
  type V314StorageCase,
} from './services/table-filter/table-filter-v314.testing';
import { SdTableOptionFilter } from './services/table-filter/table-filter.model';
import { SdTableSearchFilter } from './services/table-filter/table-search.model';
import { SdTable } from './table.component';

type Row = Record<string, unknown>;

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdTable],
  template: `<sd-table [option]="option" [syncQueryParams]="sync" autoId="orders" />`,
})
class DataHost {
  readonly loader = jasmine.createSpy('items').and.callFake(() => ({ items: [{ code: 'A' }], total: 1 }));
  option!: SdTableOption<Row>;
  sync = false;
}

/**
 * AC-026: trình duyệt của người dùng còn dữ liệu do bản 3.14 ghi khi ứng dụng lên bản này. Fixture là dữ liệu thật của
 * 3.14; bảng phải đọc lần đầu bằng đúng các điều kiện 3.14 sẽ gửi. Từng định dạng đã kiểm ở
 * `services/table-filter/table-filter-v314.util.spec.ts`; ở đây là đường đi qua bảng thật.
 */
describe('SdTable data of 3.14', () => {
  let fixture: ComponentFixture<DataHost>;
  let host: DataHost;
  let table: SdTable<Row>;
  const oldKey = V314_SAVED_RESULTS.key;
  const newKey = `sd-table:savedFilters:${V314_SAVED_KEY}`;

  const el = () => fixture.nativeElement.querySelector('sd-table') as HTMLElement;
  const settle = () => {
    fixture.detectChanges();
    tick(900);
    flush();
    fixture.detectChanges();
  };
  const caseOf = (name: string): V314StorageCase => V314_STORAGE_CASES.find(item => item.name === name)!;
  const restore = (name: string) => {
    for (const [key, value] of Object.entries(V314_STORAGE_RESULTS[name].local)) localStorage.setItem(key, value);
  };
  /** Mở bảng như một lần tải trang. */
  const open = (item: V314StorageCase, filter: SdTableOptionFilter = {}, sync = false) => {
    fixture?.destroy();
    fixture = TestBed.createComponent(DataHost);
    host = fixture.componentInstance;
    host.sync = sync;
    const { columns, search } = fromV314Table(item.table);
    search.filters = search.filters?.map(entry =>
      item.signalDefaults?.includes(entry.field) ? ({ ...entry, default: signal(entry.default) } as unknown as SdTableSearchFilter) : entry
    );
    host.option = {
      type: 'server',
      items: host.loader,
      // why: liên kết chỉ mang được sort của cột `sortable`.
      columns: columns.map(entry => ({ ...entry, sortable: true })),
      paginate: { pageSize: 50, pages: [50, 100] },
      sort: { enable: true },
      filter: { key: item.filterKey, cacheable: item.cacheable, search, ...filter },
    } as SdTableOption<Row>;
    settle();
    table = fixture.debugElement.query(By.directive(SdTable)).componentInstance;
  };
  const conditions = () => sortedConditions(host.loader.calls.mostRecent().args[1].filters);
  const shownFields = () => Array.from(el().querySelectorAll<HTMLElement>('.sd-search-bar-field')).map(entry => entry.dataset['field']);

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [DataHost, NoopAnimationsModule],
      providers: [
        // why: không có route nào thì bảng coi như ứng dụng không dùng router và bỏ qua liên kết.
        provideRouter([{ path: '', children: [] }]),
        { provide: SD_CORE_CONFIGURATION, useValue: { timeZone: 'Asia/Ho_Chi_Minh' } },
        { provide: SdViewportService, useValue: { isMobile: signal(false) } },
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

  describe('filter values and settings', () => {
    for (const name of ['quick search and external filters', 'external filters only', 'four values filters in both lists', 'tenant hn']) {
      it(`${name}: the first read and the next visit send what 3.14 sent`, fakeAsync(() => {
        restore(name);
        for (const visit of ['first', 'second']) {
          open(caseOf(name));
          expect(host.loader).withContext(visit).toHaveBeenCalledTimes(1);
          expect(conditions()).withContext(visit).toEqual(sortedConditions(V314_STORAGE_RESULTS[name].filters));
        }
        for (const [key, value] of Object.entries(V314_STORAGE_RESULTS[name].local)) {
          expect(localStorage.getItem(key)).withContext('the record of 3.14 is not touched').toBe(value);
        }
      }));
    }

    it('opens on the form and the filters the user had chosen', fakeAsync(() => {
      const name = 'quick search and external filters';
      restore(name);
      open(caseOf(name));
      expect(el().getAttribute('data-filter-mode')).toBe('query-bar');
      table.onConfigFilterApplied({ mode: 'search-bar' });
      settle();
      expect(el().getAttribute('data-filter-mode')).toBe('search-bar');
      // Ô "status" đã bị tắt ở 3.14 nhưng đang có giá trị, nên vẫn hiện để người dùng thấy bảng đang lọc theo nó.
      expect(shownFields()).toEqual(['status', 'note', 'createdAt', 'warehouse']);
    }));

    it('what the user clears stays cleared on the next visit', fakeAsync(() => {
      const name = 'external filters only';
      restore(name);
      open(caseOf(name));
      table.clearFilter();
      settle();
      const cleared = conditions();
      expect(cleared).not.toEqual(sortedConditions(V314_STORAGE_RESULTS[name].filters));
      open(caseOf(name));
      expect(conditions()).toEqual(cleared);
    }));
  });

  it('a link of 3.14 opens the same rows, and the table rewrites it in the current form', fakeAsync(() => {
    const expected = V314_URL_RESULTS['everything'];
    const router = TestBed.inject(Router);
    void router.navigateByUrl(`/?table-orders=${encodeURIComponent(expected.param)}`);
    flush();
    open({ ...caseOf('quick search and external filters'), filterKey: undefined }, {}, true);
    expect(host.loader).toHaveBeenCalledTimes(1);
    expect(conditions()).toEqual(sortedConditions(expected.filters));
    const request = host.loader.calls.mostRecent().args[0];
    expect([request.pageNumber, request.pageSize, request.orderBy]).toEqual([expected.pageIndex, expected.pageSize, 'total']);

    table.setFilter({ search: { filters: { note: 'later' } }, columnFilter: { total: 5 } });
    settle();
    const written = JSON.parse(router.parseUrl(router.url).queryParamMap.get('table-orders')!);
    expect(written.e).toBeUndefined();
    expect(written.q.f.note).toBe('later');
  }));

  describe('filters saved from the query bar', () => {
    const item = { ...caseOf('quick search and external filters'), filterKey: 'saved-v314', cacheable: false };
    const list = () => JSON.parse(localStorage.getItem(newKey)!) as { id: string; name: string }[];
    const openMenu = () => {
      const trigger = el().querySelector<HTMLButtonElement>('sd-filter-actions .c-menu button.c-button')!;
      trigger.focus();
      trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
      fixture.detectChanges();
      return document.querySelector<HTMLElement>('.sd-query-panel[role="menu"]')!;
    };

    for (const mode of ['search-bar', 'query-bar'] as const) {
      it(`are in the menu of the ${mode} and send the same conditions`, fakeAsync(() => {
        localStorage.setItem(oldKey, V314_SAVED_RESULTS.raw);
        open(item, { mode, savedFilters: { key: V314_SAVED_KEY } });
        for (const [index, id] of ['saved-1', 'saved-2'].entries()) {
          const menu = openMenu();
          expect(Array.from(menu.querySelectorAll('.c-sf-apply')).map(entry => entry.querySelector('.c-sf-name')!.textContent)).toEqual([
            'Everything',
            'No code',
          ]);
          host.loader.calls.reset();
          menu.querySelectorAll<HTMLButtonElement>('.c-sf-apply')[index].click();
          settle();
          expect(host.loader).withContext(id).toHaveBeenCalledTimes(1);
          expect(conditions()).withContext(id).toEqual(sortedConditions(V314_SAVED_RESULTS.applied[id].filters));
        }
      }));
    }

    it('are copied once: a deleted one does not come back, and the list of 3.14 stays', fakeAsync(() => {
      localStorage.setItem(oldKey, V314_SAVED_RESULTS.raw);
      const filter: SdTableOptionFilter = { savedFilters: { key: V314_SAVED_KEY } };
      open(item, filter);
      expect(list().map(entry => entry.id)).toEqual(['saved-1', 'saved-2']);
      openMenu().querySelector<HTMLButtonElement>('.c-sf-del')!.click();
      settle();
      expect(list().map(entry => entry.id)).toEqual(['saved-2']);
      open(item, filter);
      expect(list().map(entry => entry.id)).toEqual(['saved-2']);
      expect(localStorage.getItem(oldKey)).toBe(V314_SAVED_RESULTS.raw);
    }));
  });
});
