import { signal } from '@angular/core';
import { fakeAsync, flushMicrotasks, TestBed, tick } from '@angular/core/testing';
import { MatPaginator, MatPaginatorIntl } from '@angular/material/paginator';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { I18N_STORAGE_KEY, I18nCatalog, I18nService, provideSdI18n, SD_I18N_PRELOADED } from '@sdcorejs/angular/i18n';
import { EN_MESSAGES } from '@sdcorejs/angular/i18n/locales/en';
import { VI_MESSAGES } from '@sdcorejs/angular/i18n/locales/vi';
import { SdViewportService } from '@sdcorejs/angular/services/viewport';
import { SdTableUnknownTotalPaginator } from './components/unknown-total-paginator/unknown-total-paginator.component';
import { SdTableOption } from './models/table-option.model';
import { SdTable } from './table.component';

describe('SdTable paginator i18n', () => {
  beforeEach(() => {
    localStorage.removeItem(I18N_STORAGE_KEY);
    TestBed.configureTestingModule({
      imports: [SdTable, NoopAnimationsModule],
      providers: [
        // Opt out of the suite's eager catalogs, including in the bare-host case.
        { provide: SD_I18N_PRELOADED, useValue: null },
        { provide: SdViewportService, useValue: { isMobile: signal(false) } },
      ],
    });
  });

  afterEach(() => localStorage.removeItem(I18N_STORAGE_KEY));

  function delayCatalog() {
    let release!: (catalog: I18nCatalog) => void;
    const pending = new Promise<I18nCatalog>(resolve => (release = resolve));
    TestBed.configureTestingModule({
      providers: [provideSdI18n({ defaultLanguage: 'vi', loaders: { vi: () => pending, en: async () => EN_MESSAGES } })],
    });
    return () => release(VI_MESSAGES);
  }

  function open(unknown = false) {
    const f = TestBed.createComponent(SdTable<{ name: string }>);
    const items = [{ name: 'A' }, { name: 'B' }];
    f.componentRef.setInput('option', {
      type: 'server',
      items: async () => (unknown ? { items, hasMore: true } : { items, total: 1234 }),
      columns: [{ field: 'name', type: 'string', title: 'Name' }],
      paginate: { pageSize: 2, pages: [2, 5], showFirstLastButtons: true, total: unknown ? 'unknown' : undefined },
    } satisfies SdTableOption<{ name: string }>);
    f.detectChanges();
    const intl = f.debugElement.injector.get(MatPaginatorIntl);
    const changes = jasmine.createSpy('changes');
    intl.changes.subscribe(changes);
    const pager = (): HTMLElement =>
      f.debugElement.query(By.directive(unknown ? SdTableUnknownTotalPaginator : MatPaginator)).nativeElement;
    return { f, intl, changes, pager, i18n: TestBed.inject(I18nService) };
  }

  function expectLabels(pager: HTMLElement, labels: MatPaginatorIntl, unknown = false) {
    const expected = [labels.firstPageLabel, labels.previousPageLabel, labels.nextPageLabel];
    if (!unknown) expected.push(labels.lastPageLabel);
    const buttons = Array.from(pager.getElementsByTagName('button'));
    expect(buttons.map(button => button.getAttribute('aria-label'))).toEqual(expected);
    expect(pager.textContent).toContain(labels.itemsPerPageLabel);
  }

  function translated(messages: I18nCatalog) {
    return Object.assign(new MatPaginatorIntl(), {
      firstPageLabel: messages['core.component.table.paginator.first-page'],
      lastPageLabel: messages['core.component.table.paginator.last-page'],
      previousPageLabel: messages['core.component.table.paginator.previous-page'],
      nextPageLabel: messages['core.component.table.paginator.next-page'],
      itemsPerPageLabel: messages['core.component.table.paginator.items-per-page'],
    });
  }

  it('opens directly without a host initializer and refreshes the same Material paginator', async () => {
    const { f, intl, changes, pager } = open();
    expect(intl.nextPageLabel).toBe(new MatPaginatorIntl().nextPageLabel);
    await f.whenStable();
    f.detectChanges();
    expect(f.debugElement.injector.get(MatPaginatorIntl)).toBe(intl);
    expectLabels(pager(), translated(VI_MESSAGES));
    expect(changes).toHaveBeenCalledTimes(1);
  });

  for (const unknown of [false, true]) {
    it(`keeps the ${unknown ? 'unknown' : 'known'} total controls named while rows arrive before the catalog`, fakeAsync(() => {
      const release = delayCatalog();
      const { f, i18n, changes, pager } = open(unknown);
      // Advance the virtual clock through the table's 200 ms RxJS debounce, not the catalog promise.
      tick(200);
      f.detectChanges();
      expect(f.componentInstance.items().length).toBe(2);
      const element = pager();
      expectLabels(element, new MatPaginatorIntl(), unknown);
      const [, previous, next] = Array.from(element.getElementsByTagName('button'));
      expect(previous.getAttribute('aria-disabled')).toBe('true');
      expect(next.getAttribute('aria-disabled')).not.toBe('true');
      expect(changes).not.toHaveBeenCalled();

      release();
      flushMicrotasks();
      f.detectChanges();
      expect(pager()).toBe(element);
      expectLabels(element, translated(VI_MESSAGES), unknown);
      expect(element.textContent).toContain(unknown ? '1-2' : '1-2/1.234');
      expect(changes).toHaveBeenCalledTimes(1);

      void i18n.setLanguage('en', { reload: false });
      flushMicrotasks();
      f.detectChanges();
      expect(pager()).toBe(element);
      expectLabels(element, translated(EN_MESSAGES), unknown);
      expect(element.textContent).toContain(unknown ? '1-2' : '1-2/1,234');
      expect(changes).toHaveBeenCalledTimes(2);
      f.destroy();
    }));
  }

  it('uses an initialized catalog immediately and follows later selections once per live table', async () => {
    const i18n = TestBed.inject(I18nService);
    await i18n.initialize();
    const destroyed: jasmine.Spy[] = [];
    for (const language of ['en', 'vi', 'en'] as const) {
      const { f, intl, changes, pager } = open();
      expect(intl.nextPageLabel).toBe(i18n.t('core.component.table.paginator.next-page'));
      await f.whenStable();
      f.detectChanges();
      expectLabels(pager(), translated(language === 'en' ? VI_MESSAGES : EN_MESSAGES));
      await i18n.setLanguage(language, { reload: false });
      f.detectChanges();
      expectLabels(pager(), translated(language === 'en' ? EN_MESSAGES : VI_MESSAGES));
      expect(changes).toHaveBeenCalledTimes(1);
      f.destroy();
      destroyed.push(changes);
    }
    for (const changes of destroyed) expect(changes).toHaveBeenCalledTimes(1);
  });

  it('stops before a late resolution and a later language switch, even across recreation', async () => {
    const release = delayCatalog();
    const old = Array.from({ length: 3 }, () => {
      const table = open();
      table.f.destroy();
      return table;
    });
    const live = open();
    release();
    await live.i18n.initialize();
    live.f.detectChanges();
    await live.i18n.setLanguage('en', { reload: false });
    live.f.detectChanges();
    expect(live.changes).toHaveBeenCalledTimes(2);
    for (const { intl, changes } of old) {
      expect(changes).not.toHaveBeenCalled();
      expect(intl.itemsPerPageLabel).toBe(new MatPaginatorIntl().itemsPerPageLabel);
    }
  });
});
