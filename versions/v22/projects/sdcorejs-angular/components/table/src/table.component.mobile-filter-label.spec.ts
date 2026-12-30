import { OverlayContainer } from '@angular/cdk/overlay';
import { signal } from '@angular/core';
import { ComponentFixture, fakeAsync, flush, flushMicrotasks, TestBed, tick } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { I18N_STORAGE_KEY, I18nCatalog, I18nService, provideSdI18n, SD_I18N_PRELOADED } from '@sdcorejs/angular/i18n';
import { EN_MESSAGES } from '@sdcorejs/angular/i18n/locales/en';
import { VI_MESSAGES } from '@sdcorejs/angular/i18n/locales/vi';
import { SdViewportService } from '@sdcorejs/angular/services/viewport';
import { SdTableOption } from './models/table-option.model';
import { SdTable } from './table.component';

describe('SdTable mobile filter opener', () => {
  const mobile = signal(true);
  beforeEach(() => {
    mobile.set(true);
    localStorage.removeItem(I18N_STORAGE_KEY);
    TestBed.configureTestingModule({
      imports: [SdTable],
      providers: [
        provideNoopAnimations(),
        { provide: SdViewportService, useValue: { isMobile: mobile } },
        { provide: SD_I18N_PRELOADED, useValue: null },
      ],
    });
  });
  afterEach(() => localStorage.removeItem(I18N_STORAGE_KEY));

  function open(cards: boolean, disabled = false, value?: string) {
    const fixture = TestBed.createComponent(SdTable<{ code: string }>);
    fixture.componentRef.setInput('autoId', 'orders');
    fixture.componentRef.setInput('option', {
      type: 'local',
      rowKey: 'code',
      items: () => [{ code: 'A1' }],
      columns: [{ field: 'code', title: 'Code', type: 'string', filter: { default: value } }],
      filter: { disabled },
      mobile: { template: cards ? { data: () => ({ title: 'code' }) } : false },
    } satisfies SdTableOption<{ code: string }>);
    fixture.detectChanges();
    const opener = () =>
      (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
        cards ? 'button[data-autoid$="-mobile-filter"]' : 'button[data-autoid$="-mobile-filter-open"]'
      );
    return { fixture, opener };
  }

  for (const cards of [false, true]) {
    it(`keeps the ${cards ? 'card chip' : 'table icon'} named while loading and switching languages`, fakeAsync(() => {
      let release!: (messages: I18nCatalog) => void;
      const pending = new Promise<I18nCatalog>(resolve => (release = resolve));
      TestBed.configureTestingModule({
        providers: [provideSdI18n({ defaultLanguage: 'vi', loaders: { vi: () => pending, en: async () => EN_MESSAGES } })],
      });
      const { fixture, opener } = open(cards);
      tick(200); // Advance the table's debounce while the catalog promise is still pending.
      fixture.detectChanges();
      const trigger = opener()!;
      const i18n = TestBed.inject(I18nService);
      const label = () => trigger.getAttribute('aria-label');
      expect(label()).withContext('pending catalog').toBe('Filter');
      trigger.focus();
      release(VI_MESSAGES);
      flushMicrotasks();
      fixture.detectChanges();
      for (const lang of ['vi', 'en'] as const) {
        if (lang === 'en') {
          void i18n.setLanguage('en', { reload: false });
          flushMicrotasks();
          fixture.detectChanges();
        }
        const title = i18n.t('core.component.table.filter');
        expect(opener()).toBe(trigger);
        expect(document.activeElement).toBe(trigger);
        expect(label()).toBe(cards ? i18n.t('core.component.table.mobile.filter-open', { count: 0 }) : title);
        if (cards) expect(trigger.textContent).toContain(title);
        else expect(trigger.textContent).not.toContain(title);
      }
      fixture.destroy();
    }));
  }

  /** Opens a sheet while the catalog is pending; `release` lets it arrive. */
  function openSheet(cards: boolean, trigger: string, value = 'A1') {
    // why: real pushState / go would leave history entries and late popstate events for the next spec.
    spyOn(history, 'pushState');
    spyOn(history, 'go').and.callFake(() => window.dispatchEvent(new PopStateEvent('popstate')));
    let resolve!: (messages: I18nCatalog) => void;
    const pending = new Promise<I18nCatalog>(done => (resolve = done));
    TestBed.configureTestingModule({
      providers: [provideSdI18n({ defaultLanguage: 'vi', loaders: { vi: () => pending, en: async () => EN_MESSAGES } })],
    });
    const { fixture } = open(cards, false, value);
    tick(200);
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(`button[data-autoid$="${trigger}"]`)!.click();
    settle(fixture);
    const release = () => {
      resolve(VI_MESSAGES);
      settle(fixture);
    };
    return { fixture, release, overlay: TestBed.inject(OverlayContainer).getContainerElement() };
  }

  function settle(fixture: ComponentFixture<unknown>) {
    fixture.detectChanges();
    tick(500);
    flush();
    fixture.detectChanges();
  }

  /** Accessible names of the buttons of a sheet, in DOM order, without the rows of the filter list. */
  const names = (overlay: HTMLElement) =>
    Array.from(overlay.querySelectorAll<HTMLButtonElement>('.sd-mobile-sheet-head button, .sd-mobile-sheet-footer button')).map(
      button => button.getAttribute('aria-label') || button.textContent!.trim()
    );

  it('opens the filter sheet with a focused title and named buttons before the catalog arrives', fakeAsync(() => {
    const { fixture, overlay, release } = openSheet(false, '-mobile-filter-open');
    const title = overlay.querySelector<HTMLElement>('h2.sd-mobile-sheet-title')!;
    expect(title?.textContent?.trim()).toBe('Filter');
    expect(document.activeElement).toBe(title);
    expect(names(overlay)).toEqual(['Clear all', 'Cancel', 'Apply']);

    release();
    expect(overlay.querySelector('h2.sd-mobile-sheet-title')).toBe(title);
    expect(title.textContent?.trim()).toBe(VI_MESSAGES['core.component.table.filter']);
    expect(document.activeElement).toBe(title);
    expect(names(overlay)).toEqual([
      VI_MESSAGES['core.component.query-bar.clear'],
      VI_MESSAGES['core.common.cancel'],
      VI_MESSAGES['core.component.table.apply'],
    ]);
    fixture.destroy();
  }));

  for (const cards of [false, true]) {
    it(`keeps the value input labelled in the ${cards ? 'card sheet' : 'filter page'} as the catalog changes`, fakeAsync(() => {
      const { fixture, overlay, release } = openSheet(cards, cards ? '-mobile-filter-code' : '-mobile-filter-open', '');
      if (!cards) {
        overlay.querySelector<HTMLButtonElement>('.sd-mobile-filter-row')!.click();
        settle(fixture);
      }
      const field = () => overlay.querySelector<HTMLInputElement>('input[data-autoid$="-code-value"]')!;
      const input = field();
      input.focus();
      const label = input.labels?.item(0);
      expect(label?.textContent?.trim()).withContext('pending catalog').toBe('Value');
      if (cards) {
        input.value = 'A2';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        settle(fixture);
      }
      release();
      for (const messages of [VI_MESSAGES, EN_MESSAGES]) {
        if (messages === EN_MESSAGES) {
          void TestBed.inject(I18nService).setLanguage('en', { reload: false });
          settle(fixture);
        }
        expect(field()).toBe(input);
        expect(document.activeElement).toBe(input);
        expect(input.value).toBe(cards ? 'A2' : '');
        expect(input.labels?.item(0)).toBe(label);
        expect(label?.textContent?.trim()).toBe(messages['core.component.table.mobile.value']);
      }
      fixture.destroy();
    }));
  }

  it('names the buttons of a filter page before the catalog arrives', fakeAsync(() => {
    const { fixture, overlay, release } = openSheet(false, '-mobile-filter-open');
    overlay.querySelector<HTMLButtonElement>('.sd-mobile-filter-row')!.click();
    settle(fixture);
    expect(names(overlay)).toEqual(['Clear', 'Back', 'Apply']);
    release();
    expect(names(overlay)).toEqual([
      VI_MESSAGES['core.component.table.mobile.clear-field'],
      VI_MESSAGES['core.common.back'],
      VI_MESSAGES['core.component.table.apply'],
    ]);
    fixture.destroy();
  }));

  it('names the buttons of the sheet of one filter before the catalog arrives', fakeAsync(() => {
    const { fixture, overlay, release } = openSheet(true, '-mobile-filter-code');
    expect(overlay.querySelector('h2.sd-mobile-sheet-title')?.textContent?.trim()).toBe('Code');
    expect(names(overlay)).toEqual(['Clear', 'Cancel', 'Apply']);
    release();
    expect(names(overlay)).toEqual([
      VI_MESSAGES['core.component.table.mobile.clear-field'],
      VI_MESSAGES['core.common.cancel'],
      VI_MESSAGES['core.component.table.apply'],
    ]);
    fixture.destroy();
  }));

  it('names the table icon without a host initializer and hides it on desktop', async () => {
    const { fixture, opener } = open(false);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(opener()!.getAttribute('aria-label')).toBe(VI_MESSAGES['core.component.table.filter']);
    mobile.set(false);
    fixture.detectChanges();
    expect(opener()).toBeNull();
  });

  it('does not render either opener when filters are disabled', async () => {
    for (const cards of [false, true]) {
      const { fixture, opener } = open(cards, true);
      await fixture.whenStable();
      fixture.detectChanges();
      expect(opener()).toBeNull();
      fixture.destroy();
    }
  });
});
