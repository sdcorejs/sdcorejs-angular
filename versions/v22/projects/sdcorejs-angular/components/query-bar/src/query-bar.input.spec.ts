import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { OverlayContainer } from '@angular/cdk/overlay';
import { Component, computed, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { I18nService } from '@sdcorejs/angular/i18n';
import { Filter } from '@sdcorejs/utils/models';

import { ɵSdFilterActionsHost } from './components/filter-actions/filter-actions.model';
import { SdQueryBar } from './query-bar.component';
import { SdQuery, SdQueryBarOption, SdQueryField } from './query-bar.model';

const AREA = {
  key: 'area',
  label: 'Khu vực',
  type: 'values',
  option: { items: [{ id: 'north' }, { id: 'south' }], valueField: 'id', displayField: 'id' },
} as unknown as SdQueryField;
const CUSTOMER = { key: 'customer', label: 'Khách hàng', type: 'string' } as SdQueryField;
const CODE = { key: 'code', label: 'Mã đơn', type: 'string' } as SdQueryField;
const TOTAL = { key: 'total', label: 'Tổng tiền', type: 'number', operators: ['EQUAL'] } as SdQueryField;
const TENANT = { ...AREA, key: 'tenant', label: 'Kho', required: true } as SdQueryField;
const VIP = { key: 'vip', label: 'VIP', type: 'boolean' } as SdQueryField;
const KEY = 'qb-input';
const STORAGE = `sd-query-bar:savedFilters:${KEY}`;

const contains = (field: string, data: unknown): Filter => ({ field, operator: 'CONTAIN', data }) as unknown as Filter;
const isIn = (field: string, ...data: string[]): Filter => ({ field, operator: 'IN', data }) as unknown as Filter;

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdQueryBar],
  // The frame of the box takes its border from the theme, which specs do not load.
  styles: ':host { --sd-border: #ccc; }',
  template: `
    <div [style.width]="width()">
      <sd-query-bar
        [option]="option()"
        [ɵactions]="actions()"
        [(filters)]="filters"
        [(search)]="search"
        (searchChange)="searches.push($event); log.push('search')"
        (filtersChange)="log.push('filters')"
        (queryChange)="queries.push($event)"
        (apply)="applied.push($event); log.push('apply')" />
    </div>
    <button type="button" class="elsewhere">Khác</button>
  `,
})
class HostComponent {
  readonly width = signal('900px');
  readonly option = signal<SdQueryBarOption>({ autoId: 'qb', fields: [AREA, CUSTOMER, CODE, TOTAL], showSearch: true });
  readonly actions = signal<ɵSdFilterActionsHost | undefined>(undefined);
  readonly filters = signal<Filter[]>([]);
  readonly search = signal('');
  readonly searches: string[] = [];
  readonly queries: SdQuery[] = [];
  readonly applied: SdQuery[] = [];
  readonly log: string[] = [];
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

describe('SdQueryBar one input (R-007 to R-010)', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const el = (): HTMLElement => fixture.nativeElement;
  const overlay = (): HTMLElement => TestBed.inject(OverlayContainer).getContainerElement();
  const bar = (): SdQueryBar => fixture.debugElement.query(By.directive(SdQueryBar)).componentInstance;
  const main = (): HTMLElement => el().querySelector<HTMLElement>('.c-query-bar__main')!;
  const box = (): HTMLElement => el().querySelector<HTMLElement>('.c-query-bar__box')!;
  const input = (): HTMLInputElement => el().querySelector<HTMLInputElement>('input[role="combobox"]')!;
  const list = (): HTMLElement | null => overlay().querySelector<HTMLElement>('.c-field-picker-menu');
  const rows = (): string[] => Array.from(list()?.querySelectorAll('.c-field-item-label') ?? []).map(row => row.textContent!.trim());
  const active = (): string | undefined => {
    const id = input().getAttribute('aria-activedescendant');
    return id ? document.getElementById(id)?.querySelector('.c-field-item-label')?.textContent?.trim() : undefined;
  };
  const term = (): HTMLElement | null => el().querySelector<HTMLElement>('sd-query-term-chip');
  const termText = (): string | undefined => term()?.querySelector('.c-term-label')?.textContent?.trim();
  const searchButton = (): HTMLButtonElement => el().querySelector<HTMLButtonElement>('.c-search button.c-button')!;
  const blockClear = (): HTMLButtonElement => el().querySelector<HTMLButtonElement>('sd-filter-actions .c-clear button')!;
  const shown = (element: Element | null): boolean => !!element && getComputedStyle(element).visibility === 'visible';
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
  const type = async (text: string): Promise<void> => {
    input().focus();
    input().value = text;
    input().dispatchEvent(new Event('input', { bubbles: true }));
    await render();
  };
  const press = async (key: string, init: KeyboardEventInit = {}): Promise<KeyboardEvent> => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    document.activeElement!.dispatchEvent(event);
    await render();
    return event;
  };
  /** Thả phím: rơi vào phần tử đang giữ focus lúc đó, không phải phần tử lúc nhấn xuống. */
  const release = async (key: string): Promise<void> => {
    document.activeElement!.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true }));
    await render();
  };
  /** Gõ rồi Enter như người dùng: dòng Tìm đang được trỏ nên Enter chọn nó. */
  const enter = async (text: string): Promise<void> => {
    await type(text);
    await press('Enter');
  };
  const clickInput = async (): Promise<void> => {
    input().focus();
    input().click();
    await render();
  };

  beforeEach(async () => {
    deviceCanHover();
    localStorage.removeItem(STORAGE);
    TestBed.configureTestingModule({ imports: [HostComponent, NoopAnimationsModule] });
    TestBed.inject(I18nService).setLanguage('vi', { reload: false });
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    document.body.appendChild(fixture.nativeElement);
    await render();
  });
  afterEach(() => {
    fixture.destroy();
    localStorage.removeItem(STORAGE);
  });

  describe('AC-006 one box', () => {
    for (const mode of ['popover', 'inline'] as const) {
      for (const showSearch of [true, false]) {
        it(`${mode}, showSearch ${showSearch}: one text input, no separate search box, Add condition box or + button`, async () => {
          await setOption({ mode, showSearch });
          expect(el().querySelectorAll('input').length).toBe(1);
          expect(el().querySelector('sd-search-field, .c-add-condition, .c-add-filter')).toBeNull();
          expect(box().querySelector('sd-icon')!.textContent!.trim()).toBe('filter_alt');
        });
      }

      it(`${mode}: one row is 32px compact and 40px comfortable, with chips too`, async () => {
        const height = (): number => box().getBoundingClientRect().height;
        await setOption({ mode });
        expect(height()).toBe(32);
        await hostWrites(contains('customer', 'An'), isIn('area', 'north'));
        host.search.set('phát');
        await render();
        expect(height()).withContext('compact, two chips and a term').toBe(32);
        await setOption({ density: 'comfortable' });
        expect(height()).withContext('comfortable').toBe(40);
      });
    }

    it('wraps many chips and keeps the action block on the first row', async () => {
      host.width.set('420px');
      const fields = Array.from(
        { length: 8 },
        (_, index) => ({ key: `f${index}`, label: `Điều kiện ${index}`, type: 'string' }) as SdQueryField
      );
      await setOption({ fields });
      await hostWrites(...fields.map(field => contains(field.key as string, 'giá trị')));
      expect(box().getBoundingClientRect().height).toBeGreaterThan(60);
      const block = el().querySelector('sd-filter-actions')!.getBoundingClientRect();
      expect(block.top).toBeCloseTo(box().getBoundingClientRect().top, 0);
      expect(block.height).toBe(32);
    });

    it('placeholder: search or add, add only without showSearch, the option wins, none next to chips', async () => {
      const i18n = TestBed.inject(I18nService);
      expect(input().placeholder).toBe(i18n.t('core.component.query-bar.placeholder.search-or-add'));
      await setOption({ showSearch: false });
      expect(input().placeholder).toBe(i18n.t('core.component.query-bar.placeholder.add'));
      await setOption({ showSearch: true, searchPlaceholder: 'Mã đơn, khách hàng' });
      expect(input().placeholder).toBe('Mã đơn, khách hàng');
      await hostWrites(contains('customer', 'An'));
      expect(input().placeholder).toBe('');
      expect(input().getAttribute('aria-label')).withContext('the name stays').toBe('Mã đơn, khách hàng');
    });

    it('is a combobox that controls the list', async () => {
      const attributes = (): (string | null)[] =>
        ['aria-expanded', 'aria-haspopup', 'aria-autocomplete'].map(name => input().getAttribute(name));
      expect(attributes()).toEqual(['false', 'listbox', 'list']);
      await clickInput();
      expect(attributes()).toEqual(['true', 'listbox', 'list']);
      expect(input().getAttribute('aria-controls')).toBe(list()!.querySelector('[role="listbox"]')!.id);
      expect(input().getAttribute('data-autoid')).toBe('qb-search');
    });
  });

  describe('AC-007 term', () => {
    it('Enter turns the text into the only term chip and applies once each time', async () => {
      await enter('an phát');
      expect(termText()).toBe('an phát');
      expect(input().value).toBe('');
      expect(host.searches).toEqual(['an phát']);
      expect(host.applied.map(query => query.search)).toEqual(['an phát']);

      await enter('  bình minh ');
      expect(el().querySelectorAll('sd-query-term-chip').length).toBe(1);
      expect(termText()).toBe('bình minh');
      expect(host.searches).toEqual(['an phát', 'bình minh']);
      expect(host.applied.map(query => query.search)).toEqual(['an phát', 'bình minh']);
      expect(host.queries.length).toBe(2);
    });

    it('typing changes neither the model nor the state of the block', async () => {
      await type('an');
      expect(host.searches).toEqual([]);
      expect(bar().pending()).toBeFalse();
      expect(el().querySelector('sd-filter-actions .sd-button__indicator')).toBeNull();
    });

    it('a click on the chip edits it in place; Enter replaces it once', async () => {
      await enter('an phát');
      term()!.querySelector<HTMLButtonElement>('.c-term-text')!.click();
      await render();
      expect(term()).toBeNull();
      expect(input().value).toBe('an phát');
      expect(document.activeElement).toBe(input());
      expect(host.searches).withContext('nothing written yet').toEqual(['an phát']);

      await enter('an phát 2');
      expect(termText()).toBe('an phát 2');
      expect(host.searches).toEqual(['an phát', 'an phát 2']);
      expect(host.applied.length).toBe(2);
    });

    it('Escape or leaving the box gives the edited chip back', async () => {
      await enter('an phát');
      const edit = async (): Promise<void> => {
        term()!.querySelector<HTMLButtonElement>('.c-term-text')!.click();
        await render();
      };
      await edit();
      await press('Escape');
      expect(termText()).toBe('an phát');
      expect(input().value).toBe('');

      await edit();
      el().querySelector<HTMLButtonElement>('.elsewhere')!.focus();
      await render();
      expect(termText()).toBe('an phát');
      expect(input().value).toBe('');
      expect(host.applied.length).withContext('nothing applied').toBe(1);
    });

    it('an edit emptied with Enter removes the term', async () => {
      await enter('an phát');
      term()!.querySelector<HTMLButtonElement>('.c-term-text')!.click();
      await render();
      await enter('');
      expect(term()).toBeNull();
      expect(host.applied.map(query => query.search)).toEqual(['an phát', '']);
    });

    it('Search takes the text that was not entered; leaving the box does nothing', async () => {
      await type('minh');
      el().querySelector<HTMLButtonElement>('.elsewhere')!.focus();
      await render();
      expect(host.applied).toEqual([]);
      expect(input().value).toBe('minh');

      searchButton().click();
      await render();
      expect(termText()).toBe('minh');
      expect(host.applied.map(query => query.search)).toEqual(['minh']);
    });

    it('Enter applies the waiting chips too', async () => {
      bar().addFilter(CUSTOMER);
      await render();
      bar().updateFilterData(0, 'An');
      await render();
      expect(host.applied).toEqual([]);
      await enter('minh');
      expect(host.applied.length).toBe(1);
      expect(host.applied[0].filters.length).toBe(1);
      expect(host.applied[0].search).toBe('minh');
    });

    it('with an empty required field the text becomes a chip but is not applied', async () => {
      await setOption({ fields: [TENANT, CUSTOMER] });
      await enter('minh');
      expect(termText()).toBe('minh');
      expect(host.applied).toEqual([]);
      expect(bar().pending()).toBeTrue();
      await hostWrites(isIn('tenant', 'north'));
      await press('Enter');
      expect(host.applied.map(query => query.search)).toEqual(['minh']);
    });

    it('Enter while an input method composes is ignored', async () => {
      await type('안녕');
      await press('Enter', { isComposing: true });
      expect(host.applied).toEqual([]);
      const legacy = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      Object.defineProperty(legacy, 'keyCode', { value: 229 });
      input().dispatchEvent(legacy);
      await render();
      expect(term()).toBeNull();
    });

    it('is last: new conditions come before it, in the page and for the keyboard', async () => {
      await enter('minh');
      await hostWrites(contains('customer', 'An'));
      const order = Array.from(main().querySelectorAll('sd-query-popover-chip, sd-query-term-chip, input')).map(node => node.tagName);
      expect(order).toEqual(['SD-QUERY-POPOVER-CHIP', 'SD-QUERY-TERM-CHIP', 'INPUT']);
    });

    it('× removes it: waits for Search, applies at once with commit', async () => {
      const remove = async (): Promise<void> => {
        term()!.querySelector<HTMLButtonElement>('.c-term-remove')!.click();
        await render();
      };
      await enter('minh');
      await remove();
      expect(term()).toBeNull();
      expect(host.searches).toEqual(['minh', '']);
      expect(host.applied.length).toBe(1);
      expect(bar().pending()).toBeTrue();

      await setOption({ applyOn: 'commit' });
      await enter('minh');
      await remove();
      expect(host.applied.map(query => query.search)).toEqual(['minh', 'minh', '']);
    });

    it('names its buttons and puts ids on them', async () => {
      await enter('minh');
      const [edit, remove] = Array.from(term()!.querySelectorAll('button'));
      expect([edit, remove].map(button => button.getAttribute('aria-label'))).toEqual(['Sửa từ khoá minh', 'Xoá từ khoá']);
      expect([edit, remove].map(button => button.getAttribute('data-autoid'))).toEqual(['qb-term', 'qb-term-clear']);
    });

    it('a term without showSearch shows no chip', async () => {
      await setOption({ showSearch: false });
      host.search.set('minh');
      await render();
      expect(term()).toBeNull();
    });
  });

  describe('AC-008 list of conditions', () => {
    it('Tab does not open it; a click, typing and ↓ do', async () => {
      input().focus();
      await render();
      expect(list()).toBeNull();
      await clickInput();
      expect(rows()).toEqual(['Khu vực', 'Khách hàng', 'Mã đơn', 'Tổng tiền']);
      await press('Escape');
      expect(list()).toBeNull();
      await press('ArrowDown');
      expect(active()).toBe('Khu vực');
      await press('Escape');
      await type('k');
      expect(list()).not.toBeNull();
    });

    for (const mode of ['popover', 'inline'] as const) {
      it(`${mode}: a click on the empty part of the box opens it`, async () => {
        await setOption({ mode });
        main().click();
        await render();
        expect(document.activeElement).toBe(input());
        expect(list()).not.toBeNull();
      });
    }

    it('lists Find “text” first and pointed at, then the conditions whose name matches without accents', async () => {
      const find = (text: string): string => TestBed.inject(I18nService).t('core.component.query-bar.search-for', { term: text });
      await type('khu');
      expect(rows()).toEqual([find('khu'), 'Khu vực']);
      expect(active()).toBe(find('khu'));
      expect(list()!.querySelector('kbd')!.textContent!.trim()).toBe('Enter');
      await type('KHACH');
      expect(rows()).toEqual([find('KHACH'), 'Khách hàng']);
    });

    it('popover: ↓ Enter adds the condition and opens its popover; focus comes back to the box', async () => {
      await type('khach');
      await press('ArrowDown');
      expect(active()).toBe('Khách hàng');
      await press('Enter');
      expect(list()).toBeNull();
      expect(input().value).toBe('');
      expect(overlay().querySelector('.sd-query-panel--form')).not.toBeNull();
      expect(overlay().contains(document.activeElement)).toBeTrue();
      expect(host.applied).toEqual([]);

      await press('Escape');
      expect(document.activeElement).toBe(input());
    });

    it('inline: ↓ Enter opens the value editor in the box', async () => {
      await setOption({ mode: 'inline' });
      await type('khach');
      await press('ArrowDown');
      await press('Enter');
      const editor = main().querySelector<HTMLInputElement>('sd-query-build-chip input')!;
      expect(document.activeElement).toBe(editor);
      expect(input().value).toBe('');
    });

    for (const [name, operators] of [
      ['one operator', ['CONTAIN']],
      ['a choice of operators', ['CONTAIN', 'EQUAL']],
    ] as const) {
      it(`inline, ${name}: the Enter that picked is released in the new editor, which waits for a value`, async () => {
        await setOption({ mode: 'inline', fields: [{ ...CUSTOMER, operators: [...operators] } as SdQueryField] });
        await type('khach');
        await press('ArrowDown');
        await press('Enter');
        if (operators.length > 1) {
          bar().pickBuildOperator('EQUAL');
          await render();
        }
        const editor = document.activeElement as HTMLInputElement;
        expect(editor.closest('sd-query-build-chip')).not.toBeNull();
        await release('Enter');
        expect(document.activeElement).withContext('still entering').toBe(editor);

        editor.value = 'An';
        editor.dispatchEvent(new Event('input', { bubbles: true }));
        await press('Enter');
        await release('Enter');
        expect(host.filters().map(filter => (filter as { data: unknown }).data)).toEqual(['An']);
        expect(document.activeElement).toBe(input());
      });
    }

    it('a click on a row picks it', async () => {
      await type('minh');
      list()!.querySelector<HTMLElement>('.c-field-item--search')!.click();
      await render();
      expect(termText()).toBe('minh');
      expect(host.applied.length).toBe(1);
      expect(document.activeElement).toBe(input());
    });

    it('without showSearch there is no Find row and Enter picks the first match', async () => {
      await setOption({ showSearch: false });
      await type('k');
      expect(rows()).toEqual(['Khu vực', 'Khách hàng']);
      await press('Enter');
      expect(host.filters().map(filter => (filter as { field: string }).field)).toEqual(['area']);
      expect(host.searches).toEqual([]);
    });

    it('leaves out the conditions that have a chip', async () => {
      await hostWrites(contains('customer', 'An'));
      await clickInput();
      expect(rows()).toEqual(['Khu vực', 'Mã đơn', 'Tổng tiền']);
    });

    it('opens nothing when every condition has its chip and there is no text', async () => {
      await setOption({ fields: [CUSTOMER] });
      await hostWrites(contains('customer', 'An'));
      await clickInput();
      expect(list()).toBeNull();
      await type('x');
      expect(rows().length).toBe(1);
      await type('');
      expect(list()).toBeNull();
    });

    it('closing it never clears the text', async () => {
      await type('khu');
      await press('Escape');
      expect(input().value).toBe('khu');
      await press('ArrowDown');
      document.body.click();
      await render();
      expect(list()).toBeNull();
      expect(input().value).toBe('khu');
      input().focus();
      await press('Enter');
      expect(termText()).withContext('Enter with the list closed still searches').toBe('khu');
    });

    it('Escape with the list closed clears the text; on an empty box it is left to the page', async () => {
      await type('khu');
      await press('Escape');
      const second = await press('Escape');
      expect(input().value).toBe('');
      expect(second.defaultPrevented).toBeTrue();
      expect((await press('Escape')).defaultPrevented).toBeFalse();
    });

    it('Enter on an empty box applies what waits; an empty required field blocks it', async () => {
      input().focus();
      await press('Enter');
      expect(host.applied.length).toBe(1);
      await setOption({ fields: [TENANT] });
      input().focus();
      await press('Enter');
      expect(host.applied.length).toBe(1);
    });
  });

  it('inline: finishing a build while its editor has the focus renders once, without changing a checked binding', async () => {
    await setOption({ mode: 'inline' });
    bar().openField('customer');
    await render();
    expect(document.activeElement!.closest('sd-query-build-chip')).not.toBeNull();
    bar().commitBuildValue('An');
    expect(() => fixture.detectChanges()).not.toThrow();
    await render();
    expect(host.filters().length).toBe(1);
  });

  describe('× of a chip', () => {
    for (const mode of ['popover', 'inline'] as const) {
      it(`${mode}: gives the focus to the input, without opening the list`, async () => {
        await setOption({ mode });
        await hostWrites(contains('customer', 'An'));
        const remove = main().querySelector<HTMLButtonElement>('.c-chip-remove, .c-seamless__x')!;
        remove.focus();
        remove.click();
        await render();
        expect(host.filters()).toEqual([]);
        expect(document.activeElement).toBe(input());
        expect(list()).toBeNull();
      });
    }

    it('leaves the focus where it is when the host removes a chip', async () => {
      await hostWrites(contains('customer', 'An'));
      const elsewhere = el().querySelector<HTMLButtonElement>('.elsewhere')!;
      elsewhere.focus();
      bar().removeFilter(0);
      await render();
      expect(document.activeElement).toBe(elsewhere);
    });
  });

  describe('AC-009 Backspace on an empty box', () => {
    const selected = (): Element | null => main().querySelector('.c-selected');
    const status = (): string => el().querySelector('.c-query-bar [role="status"]')!.textContent!.trim();

    for (const mode of ['popover', 'inline'] as const) {
      it(`${mode}: the first press selects the last chip, the second removes it`, async () => {
        await setOption({ mode });
        await hostWrites(isIn('area', 'north'), contains('customer', 'An'));
        input().focus();
        await press('Backspace');
        expect(selected()).toBe(main().querySelectorAll('sd-query-popover-chip, sd-query-inline-chip, sd-query-inline-value-chip')[1]);
        expect(host.filters().length).toBe(2);
        expect(document.activeElement).toBe(input());
        expect(status()).toBe(TestBed.inject(I18nService).t('core.component.query-bar.chip-selected', { label: 'Khách hàng' }));
        await press('Backspace');
        expect(host.filters().map(filter => (filter as { field: string }).field)).toEqual(['area']);
        expect(selected()).toBeNull();
        expect(status()).toBe('');
        expect(document.activeElement).toBe(input());
      });
    }

    it('takes the term first', async () => {
      await hostWrites(contains('customer', 'An'));
      await enter('minh');
      await press('Backspace');
      expect(selected()).toBe(term());
      expect(status()).toContain('minh');
      await press('Backspace');
      expect(host.search()).toBe('');
      expect(host.filters().length).toBe(1);
    });

    it('typing, another key and leaving the box cancel the selection', async () => {
      await hostWrites(contains('customer', 'An'));
      input().focus();
      await press('Backspace');
      await type('a');
      expect(selected()).toBeNull();
      await type('');
      await press('Backspace');
      await press('ArrowLeft');
      expect(selected()).toBeNull();
      await press('Backspace');
      el().querySelector<HTMLButtonElement>('.elsewhere')!.focus();
      await render();
      expect(selected()).toBeNull();
      expect(host.filters().length).toBe(1);
    });

    it('never selects nor removes a required or pinned chip', async () => {
      await setOption({ fields: [TENANT, { ...CUSTOMER, pinned: true } as SdQueryField] });
      await hostWrites(isIn('tenant', 'north'), contains('customer', 'An'));
      input().focus();
      await press('Backspace');
      await press('Backspace');
      expect(selected()).toBeNull();
      expect(host.filters().length).toBe(2);
    });

    it('with text in the box it edits the text', async () => {
      await hostWrites(contains('customer', 'An'));
      await type('ab');
      expect((await press('Backspace')).defaultPrevented).toBeFalse();
      expect(selected()).toBeNull();
    });
  });

  describe('Clear', () => {
    const boxClear = (): HTMLButtonElement | null => el().querySelector<HTMLButtonElement>('.c-query-bar__clear');

    it('applies once, with the term, the chips, the text and a half built chip gone', async () => {
      await setOption({ mode: 'inline', fields: [CUSTOMER, VIP] });
      await hostWrites(contains('customer', 'An'));
      await enter('minh');
      bar().beginBuild(VIP);
      await render();
      await type('còn gõ');
      host.applied.length = 0;
      blockClear().click();
      await render();
      expect(host.filters()).toEqual([]);
      expect(host.search()).toBe('');
      expect(input().value).toBe('');
      expect(bar().building()).toBeNull();
      expect(host.applied).toEqual([{ filters: [], logic: 'AND', search: '' }]);
    });

    it('commit without saved filters: a close button inside the box, keeping its place', async () => {
      await setOption({ applyOn: 'commit' });
      expect(el().querySelector('sd-filter-actions button')).toBeNull();
      expect(shown(boxClear())).toBeFalse();
      // why: đo theo khung, vì focus có thể cuộn trang.
      const right = (): number => box().getBoundingClientRect().right - input().getBoundingClientRect().right;
      const before = right();
      await enter('minh');
      expect(shown(boxClear())).toBeTrue();
      expect(boxClear()!.getAttribute('aria-label')).toBe('Bỏ lọc');
      expect(boxClear()!.getAttribute('data-autoid')).toBe('qb-clear');
      expect(right()).toBeCloseTo(before, 0);

      boxClear()!.focus();
      boxClear()!.click();
      await render();
      expect(host.applied.map(query => query.search)).toEqual(['minh', '']);
      expect(document.activeElement).toBe(input());
    });

    it('has no close button in the box next to Search, with saved filters, or with showClearAll off', async () => {
      expect(boxClear()).toBeNull();
      await setOption({ applyOn: 'commit', showSavedFilters: true, savedFiltersKey: KEY });
      expect(boxClear()).toBeNull();
      await setOption({ applyOn: 'commit', showSavedFilters: false, showClearAll: false });
      expect(boxClear()).toBeNull();
    });
  });

  describe('menu of the block', () => {
    beforeEach(async () => {
      await setOption({ showSavedFilters: true, savedFiltersKey: KEY });
    });
    const hover = async (): Promise<void> => {
      const target = searchButton();
      for (const node of [target.closest('sd-button')!, target]) {
        for (const name of ['pointerenter', 'mouseenter']) node.dispatchEvent(new PointerEvent(name, { pointerType: 'mouse' }));
      }
      await new Promise(resolve => setTimeout(resolve, 300));
      await render();
    };
    const menu = (): Element | null => overlay().querySelector('.c-saved-filters-menu');

    it('opened by hover closes the list and leaves focus in the box', async () => {
      await type('khu');
      await hover();
      expect(menu()).not.toBeNull();
      expect(list()).toBeNull();
      expect(document.activeElement).toBe(input());
      expect(input().value).toBe('khu');
    });

    it('does not open by hover while a value editor is open', async () => {
      await setOption({ mode: 'inline' });
      await hostWrites(contains('customer', 'An'));
      main().querySelector<HTMLInputElement>('sd-query-inline-value-chip input')!.focus();
      await render();
      await hover();
      expect(menu()).toBeNull();
    });
  });

  describe('[ɵactions]: the table owns the values', () => {
    let calls: string[];
    const valid = signal(true);
    const makeActions = (applyOn: 'commit' | 'search'): ɵSdFilterActionsHost => ({
      applyOn: signal(applyOn),
      active: computed(() => host.filters().length > 0 || !!host.search()),
      canClear: computed(() => host.filters().length > 0 || !!host.search()),
      pending: signal(false),
      valid,
      clearable: signal(true),
      saved: signal(undefined),
      submit: () => void host.log.push('submit'),
      clear: () => void host.log.push('clear'),
    });
    beforeEach(async () => {
      calls = host.log;
      valid.set(true);
      host.actions.set(makeActions('search'));
      await render();
      calls.length = 0;
    });

    it('Enter writes the term, then submits once; the bar itself applies nothing', async () => {
      await enter('minh');
      expect(calls).toEqual(['search', 'submit']);
      await enter('minh');
      expect(calls).withContext('the same term again only submits').toEqual(['search', 'submit', 'submit']);
    });

    it('an invalid draft keeps the chip and does not submit', async () => {
      valid.set(false);
      await enter('minh');
      expect(calls).toEqual(['search']);
    });

    it('Search confirms the open chip editor and the text first', async () => {
      await hostWrites(contains('customer', 'An'));
      bar().openField('customer');
      await render();
      const editor = overlay().querySelector<HTMLInputElement>('.sd-query-panel--form sd-input input')!;
      editor.value = 'Bình';
      editor.dispatchEvent(new Event('input', { bubbles: true }));
      await render();
      input().value = 'minh';
      input().dispatchEvent(new Event('input', { bubbles: true }));
      calls.length = 0;
      searchButton().click();
      await render();
      expect(calls[calls.length - 1]).toBe('submit');
      expect(calls.filter(call => call === 'submit').length).toBe(1);
      expect((host.filters()[0] as { data: unknown }).data).toBe('Bình');
      expect(host.search()).toBe('minh');
    });

    it('Clear drops what the bar alone knows, then calls clear once and writes nothing', async () => {
      await hostWrites(contains('customer', 'An'));
      await type('còn gõ');
      calls.length = 0;
      blockClear().click();
      await render();
      expect(calls).toEqual(['clear']);
      expect(input().value).toBe('');
    });

    it('ignores applyOn, saved filters, onClearAll and clearDisabled of its option', async () => {
      const onClearAll = jasmine.createSpy('onClearAll');
      await setOption({ applyOn: 'commit', showSavedFilters: true, savedFiltersKey: KEY, onClearAll, clearDisabled: true });
      await hostWrites(contains('customer', 'An'));
      expect(searchButton()).not.toBeNull();
      expect(shown(blockClear())).toBeTrue();
      blockClear().click();
      await render();
      expect(onClearAll).not.toHaveBeenCalled();
      expect(calls).toContain('clear');
    });

    it('tells the table which writes one submit follows', async () => {
      const followed: [string, boolean][] = [];
      bar().search.subscribe(() => followed.push(['search', bar().ɵsubmitting]));
      bar().filters.subscribe(() => followed.push(['filters', bar().ɵsubmitting]));
      host.actions.set(makeActions('commit'));
      await hostWrites(contains('customer', 'An'));
      await enter('minh');
      el().querySelector<HTMLButtonElement>('.c-chip-remove')!.click();
      term()!.querySelector<HTMLButtonElement>('.c-term-remove')!.click();
      await render();
      expect(followed).toEqual([
        ['search', true],
        ['filters', false],
        ['search', false],
      ]);
    });

    it('names its menu button like the search bar of the table does', async () => {
      const source = { storageKey: STORAGE, isRecord: () => true, content: () => ({}), apply: () => undefined };
      host.actions.set({ ...makeActions('commit'), saved: signal(source) } as ɵSdFilterActionsHost);
      await render();
      expect(el().querySelector('.c-menu')!.getAttribute('data-autoid')).toBe('qb-options');
    });

    it('commit: removing a chip or the term only writes; the table applies it', async () => {
      host.actions.set(makeActions('commit'));
      await hostWrites(contains('customer', 'An'));
      await enter('minh');
      calls.length = 0;
      el().querySelector<HTMLButtonElement>('.c-chip-remove')!.click();
      await render();
      expect(calls).toEqual(['filters']);
      term()!.querySelector<HTMLButtonElement>('.c-term-remove')!.click();
      await render();
      expect(calls).toEqual(['filters', 'search']);
    });
  });
});
