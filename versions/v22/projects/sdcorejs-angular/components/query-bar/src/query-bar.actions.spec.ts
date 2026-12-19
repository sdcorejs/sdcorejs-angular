import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { OverlayContainer } from '@angular/cdk/overlay';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { I18nService } from '@sdcorejs/angular/i18n';
import { Filter } from '@sdcorejs/utils/models';

import { SdQueryBar } from './query-bar.component';
import { SdQuery, SdQueryBarOption, SdQueryField } from './query-bar.model';

const STATUS = {
  key: 'status',
  label: 'Trạng thái',
  type: 'values',
  option: { items: [{ id: 'new' }, { id: 'done' }], valueField: 'id', displayField: 'id' },
} as unknown as SdQueryField;
const NAME = { key: 'name', label: 'Họ tên', type: 'string' } as SdQueryField;
const TENANT = { ...STATUS, key: 'tenant', label: 'Kho', required: true } as SdQueryField;
const KEY = 'qb-actions';
const STORAGE = `sd-query-bar:savedFilters:${KEY}`;

const nameIs = (data: unknown): Filter => ({ field: 'name', operator: 'CONTAIN', data }) as unknown as Filter;
const statusIn = (...data: string[]): Filter => ({ field: 'status', operator: 'IN', data }) as unknown as Filter;
const tenantIn = (...data: string[]): Filter => ({ field: 'tenant', operator: 'IN', data }) as unknown as Filter;

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdQueryBar],
  template: `<sd-query-bar [option]="option()" [(filters)]="filters" [(logic)]="logic" [(search)]="search" (apply)="applied.push($event)" />
    <button type="button" class="elsewhere">Khác</button>`,
})
class HostComponent {
  readonly option = signal<SdQueryBarOption>({ autoId: 'qb', fields: [STATUS, NAME], showSearch: true });
  readonly filters = signal<Filter[]>([]);
  readonly logic = signal<'AND' | 'OR'>('AND');
  readonly search = signal('');
  readonly applied: SdQuery[] = [];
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

describe('SdQueryBar button block (R-011 to R-016 on the standalone bar)', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let i18n: I18nService;

  const el = (): HTMLElement => fixture.nativeElement;
  const overlay = (): HTMLElement => TestBed.inject(OverlayContainer).getContainerElement();
  const inner = (selector: string): HTMLButtonElement | null => el().querySelector<HTMLButtonElement>(`${selector} button.c-button`);
  const search = (): HTMLButtonElement => inner('.c-search')!;
  /** Bỏ lọc: nút riêng của khối, hoặc ✕ trong ô nhập (`applyOn: 'commit'` không có bộ lọc đã lưu). */
  const clear = (): HTMLButtonElement | null => inner('.c-clear') ?? el().querySelector<HTMLButtonElement>('.c-query-bar__clear');
  const menuButton = (): HTMLButtonElement | null => inner('.c-menu');
  const icon = (button: Element): string => button.querySelector('sd-icon')!.textContent!.trim();
  /** Chấm đỏ: đang lọc. */
  const dot = (): Element | null => el().querySelector('sd-filter-actions .sd-button__indicator');
  /** Nền đậm: có thay đổi chưa áp dụng. */
  const pending = (): boolean => search().classList.contains('c-fill');
  const shown = (element: Element | null): boolean => !!element && getComputedStyle(element).visibility === 'visible';
  const menu = (): HTMLElement => overlay().querySelector<HTMLElement>('.c-saved-filters-menu')!;
  const render = async (): Promise<void> => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const setOption = async (patch: Partial<SdQueryBarOption>): Promise<void> => {
    host.option.update(option => ({ ...option, ...patch }));
    await render();
  };
  const hostWrites = async (...filters: Filter[]): Promise<void> => {
    host.filters.set(filters);
    await render();
  };
  const bar = (): SdQueryBar => fixture.debugElement.query(By.directive(SdQueryBar)).componentInstance;
  const input = (): HTMLInputElement => el().querySelector<HTMLInputElement>('input[role="combobox"]')!;
  const type = async (text: string): Promise<void> => {
    input().value = text;
    input().dispatchEvent(new Event('input', { bubbles: true }));
    await render();
  };
  /** Menu của nút Tìm kiếm mở khi rê chuột; phím ↓ mở ngay, không chờ. */
  const openSearchMenu = async (): Promise<void> => {
    search().focus();
    search().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    await render();
  };
  const removeChip = async (index: number): Promise<void> => {
    el().querySelectorAll<HTMLButtonElement>('.c-chip-remove')[index].click();
    await render();
  };

  beforeEach(async () => {
    deviceCanHover();
    localStorage.removeItem(STORAGE);
    TestBed.configureTestingModule({ imports: [HostComponent, NoopAnimationsModule] });
    i18n = TestBed.inject(I18nService);
    i18n.setLanguage('vi', { reload: false });
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    document.body.appendChild(fixture.nativeElement);
    await render();
  });
  afterEach(() => {
    fixture.destroy();
    localStorage.removeItem(STORAGE);
  });

  describe('layout', () => {
    it('QB-G-01 without saved filters: ✕ then Search, ✕ only while the bar filters', async () => {
      expect(icon(search())).toBe('search');
      expect(shown(clear())).withContext('nothing to clear').toBeFalse();

      await hostWrites(nameIs('An'));
      expect(shown(clear())).toBeTrue();
      expect(icon(clear()!)).toBe('close');
      expect(clear()!.getAttribute('aria-label')).toBe('Bỏ lọc');
      expect(clear()!.compareDocumentPosition(search()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(menuButton()).toBeNull();
    });

    it('QB-G-01 ✕ keeps its place while hidden, so the chips do not move when it shows', async () => {
      const width = (): number => el().querySelector('.c-query-bar__box')!.getBoundingClientRect().width;
      const before = width();
      await hostWrites(nameIs('An'));
      expect(width()).toBeCloseTo(before, 1);
    });

    it('QB-G-02 with saved filters: Search alone carries the menu, Clear is its first item', async () => {
      await setOption({ showSavedFilters: true, savedFiltersKey: KEY });
      expect(clear()).toBeNull();
      expect(menuButton()).toBeNull();
      expect(search().getAttribute('aria-haspopup')).toBe('menu');

      await openSearchMenu();
      const lead = menu().querySelector<HTMLButtonElement>('.c-sf-clear')!;
      expect(lead.textContent).toContain('Bỏ lọc');
      expect(lead.disabled).withContext('nothing to clear').toBeTrue();
      expect(host.applied).withContext('the menu applies nothing').toEqual([]);

      await hostWrites(nameIs('An'));
      expect(lead.disabled).toBeFalse();
    });

    it("QB-G-03 applyOn 'commit' with saved filters: one bookmark button opens the same menu", async () => {
      await setOption({ applyOn: 'commit', showSavedFilters: true, savedFiltersKey: KEY });
      expect(el().querySelectorAll('sd-filter-actions button.c-button').length).toBe(1);
      expect(icon(menuButton()!)).toBe('bookmark_border');
      menuButton()!.click();
      await render();
      expect(menuButton()!.getAttribute('aria-expanded')).toBe('true');
      expect(menu().querySelector('.c-sf-clear')).not.toBeNull();
    });

    it('QB-G-04 showClearAll false: no ✕ and no Clear item', async () => {
      await setOption({ showClearAll: false });
      await hostWrites(nameIs('An'));
      expect(clear()).toBeNull();
      await setOption({ showSavedFilters: true, savedFiltersKey: KEY });
      await openSearchMenu();
      expect(menu().querySelector('.c-sf-clear')).toBeNull();
      expect(menu().querySelector('.c-sf-save')).not.toBeNull();
    });

    it('QB-G-05 showSavedFilters without a key has no menu and keeps ✕', async () => {
      await setOption({ showSavedFilters: true, savedFiltersKey: undefined });
      await hostWrites(nameIs('An'));
      expect(search().hasAttribute('aria-haspopup')).toBeFalse();
      expect(shown(clear())).toBeTrue();
    });

    it('QB-G-06 is 32px high in both densities', async () => {
      await hostWrites(nameIs('An'));
      const heights = (): number[] => [search(), clear()!].map(button => button.getBoundingClientRect().height);
      expect(heights()).toEqual([32, 32]);
      await setOption({ density: 'comfortable' });
      expect(heights()).toEqual([32, 32]);
    });

    it('QB-G-07 data-autoid: Clear and Search, and Clear in the menu or in the box', async () => {
      await hostWrites(nameIs('An'));
      const autoId = (selector: string) => el().querySelector(selector)!.getAttribute('data-autoid');
      expect([autoId('.c-clear'), autoId('.c-search')]).toEqual(['qb-clear', 'qb-submit']);
      await setOption({ applyOn: 'commit' });
      expect(autoId('.c-query-bar__clear')).toBe('qb-clear');
      await setOption({ showSavedFilters: true, savedFiltersKey: KEY });
      expect(autoId('.c-menu')).toBe('qb-saved-filters');
      menuButton()!.click();
      await render();
      expect(menu().querySelector('.c-sf-clear')!.getAttribute('data-autoid')).toBe('qb-clear');
    });
  });

  describe("Clear with applyOn 'search'", () => {
    it('QB-G-08 applies once: the list must not stay filtered by chips that are gone', async () => {
      await hostWrites(nameIs('An'));
      clear()!.click();
      await render();
      expect(host.filters()).toEqual([]);
      expect(host.applied.map(query => query.filters)).toEqual([[]]);
      expect(shown(clear())).toBeFalse();
    });

    it('QB-G-08 from the menu too', async () => {
      await setOption({ showSavedFilters: true, savedFiltersKey: KEY });
      await hostWrites(nameIs('An'));
      await openSearchMenu();
      menu().querySelector<HTMLButtonElement>('.c-sf-clear')!.click();
      await render();
      expect(host.applied.length).toBe(1);
      expect(overlay().querySelector('.c-saved-filters-menu')).toBeNull();
      expect(document.activeElement).withContext('the menu gives focus back to its button').toBe(search());
    });

    it('QB-G-08 drops the term and the text still being typed too', async () => {
      host.search.set('DH');
      await hostWrites(nameIs('An'));
      await type('khác');
      clear()!.click();
      await render();
      expect(host.applied.map(query => query.search)).toEqual(['']);
      expect(host.search()).toBe('');
      expect(input().value).toBe('');
      expect(pending()).toBeFalse();
    });

    it('QB-G-08 does not apply while a required field is empty', async () => {
      await setOption({ fields: [TENANT, NAME] });
      await hostWrites(tenantIn(), nameIs('An'));
      clear()!.click();
      await render();
      expect(host.applied).toEqual([]);
      expect(pending()).withContext('the removed chip is not applied yet').toBeTrue();
      expect(dot()).withContext('the list is still filtered by it').not.toBeNull();
    });

    it('QB-G-09 focus goes to Search when ✕ hides itself, else to the input', async () => {
      await hostWrites(nameIs('An'));
      clear()!.focus();
      clear()!.click();
      await render();
      expect(document.activeElement).toBe(search());

      await setOption({ applyOn: 'commit' });
      await hostWrites(nameIs('An'));
      clear()!.focus();
      clear()!.click();
      await render();
      expect(document.activeElement).toBe(input());
    });

    it('QB-G-09 leaves focus alone when the user is elsewhere', async () => {
      await hostWrites(nameIs('An'));
      const elsewhere = el().querySelector<HTMLButtonElement>('.elsewhere')!;
      elsewhere.focus();
      clear()!.click();
      await render();
      expect(document.activeElement).toBe(elsewhere);
    });

    it('QB-G-09 moves focus also when the host clears later, for example after a confirm dialog', async () => {
      await hostWrites(nameIs('An'));
      let confirmClear!: () => void;
      await setOption({ onClearAll: () => (confirmClear = () => host.filters.set([])) });
      clear()!.focus();
      clear()!.click();
      await render();
      expect(document.activeElement).withContext('nothing cleared yet').toBe(clear());

      confirmClear();
      await render();
      expect(shown(clear())).toBeFalse();
      expect(document.activeElement).toBe(search());
    });

    it('QB-G-08 cancels a chip that is half built', async () => {
      const vip = { key: 'vip', label: 'VIP', type: 'boolean' } as SdQueryField;
      await setOption({ mode: 'inline', fields: [NAME, vip] });
      await hostWrites(nameIs('An'));
      bar().onPick(vip);
      await render();
      expect(bar().building()).not.toBeNull();
      clear()!.click();
      await render();
      expect(bar().building()).toBeNull();
      expect(host.filters()).toEqual([]);
      expect(host.applied.length).toBe(1);
    });

    it('QB-G-12 onClearAll: the chips the host writes next are applied, also where they equal the edit', async () => {
      await setOption({ onClearAll: () => host.filters.set([]) });
      await hostWrites(nameIs('An'));
      await removeChip(0);
      expect(pending()).toBeTrue();
      clear()!.click();
      await render();
      expect(pending()).toBeFalse();
      expect(dot()).toBeNull();
    });

    it('QB-G-12 onClearAll: an edit after a cancelled confirm stays pending', async () => {
      await setOption({ onClearAll: () => undefined });
      await hostWrites(nameIs('An'), statusIn('new'));
      clear()!.click();
      await render();
      await removeChip(0);
      expect(pending()).toBeTrue();
    });
  });

  describe('Search', () => {
    it('QB-G-10 stays usable without chips and text, so an emptied bar can be applied', async () => {
      expect(search().disabled).toBeFalse();
      await hostWrites(nameIs('An'));
      await removeChip(0);
      expect(search().disabled).toBeFalse();
      search().click();
      expect(host.applied.map(query => query.filters)).toEqual([[]]);
    });

    it('QB-G-10 is locked only while a required field is empty', async () => {
      await setOption({ fields: [TENANT, NAME], showSavedFilters: true, savedFiltersKey: KEY });
      expect(search().disabled).toBeTrue();
      await hostWrites(tenantIn('a'));
      expect(search().disabled).toBeFalse();
    });
  });

  describe('dot and solid Search', () => {
    const description = (): string | undefined => {
      const id = search().getAttribute('aria-describedby');
      return id ? el().querySelector(`[id="${id}"]`)?.textContent?.trim() : undefined;
    };

    it('QB-G-11 the dot says the bar filters, solid says something is not applied; both are read out', async () => {
      expect(dot()).toBeNull();
      expect(description()).toBeUndefined();

      await hostWrites(nameIs('An'));
      expect(dot()).withContext('values from the host are applied already').not.toBeNull();
      expect(pending()).toBeFalse();
      expect(description()).toBe('Đang có bộ lọc');

      await removeChip(0);
      expect(pending()).toBeTrue();
      expect(dot()).withContext('the list is still filtered').not.toBeNull();
      expect(description()).toBe('Đang có bộ lọc. Có thay đổi chưa áp dụng');

      search().click();
      await render();
      expect(pending()).toBeFalse();
      expect(dot()).toBeNull();
      expect(description()).toBeUndefined();
    });

    it('QB-G-11 text being typed changes neither; AND / OR only makes Search solid', async () => {
      await type('DH');
      expect(dot()).toBeNull();
      expect(pending()).toBeFalse();
      await type('');

      await setOption({ showLogicToggle: true });
      await hostWrites(nameIs('An'), statusIn('new'));
      const segments = el().querySelectorAll<HTMLButtonElement>('.c-logic-segment');
      segments[1].click();
      await render();
      expect(pending()).toBeTrue();
      segments[0].click();
      await render();
      expect(pending()).toBeFalse();
      expect(dot()).not.toBeNull();
    });

    it('QB-G-11 an empty chip changes nothing in the result, so it is not a pending change', async () => {
      bar().addFilter(NAME);
      await render();
      expect(host.filters().length).toBe(1);
      expect(dot()).toBeNull();
      expect(pending()).toBeFalse();
    });

    it('QB-G-12 a write of the host to one field leaves the edits of the other fields pending', async () => {
      await hostWrites(nameIs('An'));
      await removeChip(0);
      await hostWrites(statusIn('new'));
      expect(pending()).withContext('the removed chip is still not applied').toBeTrue();
      await hostWrites(statusIn('new'), nameIs('An'));
      expect(pending()).toBeFalse();
    });

    it('QB-G-11 the order of the picked values is not a change', async () => {
      await hostWrites(statusIn('new', 'done'));
      bar().updateFilterData(0, ['done', 'new']);
      await render();
      expect(pending()).toBeFalse();
      bar().updateFilterData(0, ['done']);
      await render();
      expect(pending()).toBeTrue();
    });

    it('QB-G-11 a missing end of a range is the same as an empty one', async () => {
      const range = (data: unknown): Filter => ({ field: 'day', operator: 'BETWEEN', data }) as unknown as Filter;
      await setOption({ fields: [{ key: 'day', label: 'Ngày', type: 'date' } as SdQueryField] });
      await hostWrites(range({ from: '2026/01/02' }));
      bar().updateFilterData(0, { from: '2026/01/02', to: null });
      await render();
      expect(pending()).toBeFalse();
      bar().updateFilterData(0, { from: '2026/01/02', to: '2026/01/03' });
      await render();
      expect(pending()).toBeTrue();
    });

    it("QB-G-12 option.filters is the host's value, not an edit", async () => {
      await setOption({ filters: [nameIs('An')] });
      expect(host.filters().length).toBe(1);
      expect(pending()).toBeFalse();
    });
  });
});
