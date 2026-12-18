import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, signal, TemplateRef, viewChild, type Signal, type WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AbstractControl, FormControl, FormGroup, Validators } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { SdButton } from '@sdcorejs/angular/components/button';
import { SdDate } from '@sdcorejs/angular/forms/date';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdDateTimeService } from '@sdcorejs/angular/services/date-time';
import { LayoutTestTheme } from '../../../../../../testing/layout-theme.spec';
import { tableFilterState, type TableFilterState, type TableFilterView } from '../../../services/table-filter/table-filter-place.util';
import { SdTableFilterSession } from '../../../services/table-filter/table-filter-session';
import { SdTableOptionFilter, TableFilterRegister } from '../../../services/table-filter/table-filter.model';
import { SdTableFilterService } from '../../../services/table-filter/table-filter.service';
import { SdTableSearchFilter } from '../../../services/table-filter/table-search.model';
import { TableSearchBarComponent } from './search-bar.component';

const OPTION = { items: [{ id: 'a', name: 'A' }], valueField: 'id', displayField: 'name' };
const LAZY_OPTION = { ...OPTION, items: async () => OPTION.items };
const item = (value: Record<string, unknown>): SdTableSearchFilter => ({ type: 'string', title: value['field'], ...value }) as never;
const NAME = item({ field: 'name', title: 'Name' });
const STATUS = item({ field: 'status', title: 'Status', type: 'values', option: OPTION });

/** Mọi nhánh của template mà người dùng chọn giá trị, không gõ. */
const CHOICES: readonly { name: string; filter: SdTableSearchFilter; selector: string; prefix: string; value: unknown }[] = [
  ...[
    { name: 'boolean', type: 'boolean', option: undefined },
    { name: 'values', type: 'values', option: OPTION },
    ...['MULTIPLE', 'AUTOCOMPLETE', 'MULTIPLEAUTOCOMPLETE'].map(selection => ({
      name: `values ${selection}`,
      type: 'values',
      option: { ...OPTION, selection },
    })),
    { name: 'lazy-values', type: 'lazy-values', option: LAZY_OPTION },
    { name: 'lazy-values MULTIPLE', type: 'lazy-values', option: { ...LAZY_OPTION, selection: 'MULTIPLE' } },
  ].map(({ name, type, option }) => ({
    name,
    filter: item({ field: 'f', title: 'F', type, option }),
    selector: 'sd-select',
    prefix: 'forms-select',
    value: type === 'boolean' ? true : name.includes('MULTIPLE') ? ['a'] : 'a',
  })),
  ...[
    { type: 'date', tag: 'date', value: '2026/01/02' },
    { type: 'datetime', tag: 'datetime', value: '2026/01/02 10:00:00' },
    { type: 'daterange', tag: 'date-range', value: { from: '2026/01/02', to: '2026/01/05' } },
  ].map(({ type, tag, value }) => ({
    name: type,
    filter: item({ field: 'f', title: 'F', type }),
    selector: `sd-${tag}`,
    prefix: `forms-${tag}`,
    value,
  })),
];

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [TableSearchBarComponent, LayoutTestTheme],
  template: `
    <sd-layout-test-theme />
    <ng-template #custom let-form="form" let-filters="filters" let-autoId="autoId">
      <input
        class="custom"
        [attr.data-autoid]="autoId"
        [value]="filters['other'] ?? ''"
        (input)="filters['other'] = $any($event.target).value" />
    </ng-template>
    <ng-template #right><button class="consumer" style="height: 32px">Export</button></ng-template>
    <div [style.width.px]="width()">
      <sd-table-search-bar
        autoId="t"
        requiredHintId="hint"
        [session]="session()"
        [mobile]="mobile()"
        [rightTemplate]="hasRight() ? right : undefined" />
    </div>
  `,
})
class Host {
  readonly session = signal<SdTableFilterSession>(undefined!);
  readonly mobile = signal(false);
  readonly hasRight = signal(false);
  readonly width = signal(1200);
  readonly custom = viewChild.required<TemplateRef<unknown>>('custom');
}

let nextTable = 0;

describe('TableSearchBarComponent', () => {
  let fixture: ComponentFixture<Host>;
  let filter: WritableSignal<SdTableOptionFilter | undefined>;
  let session: SdTableFilterSession;
  let register: TableFilterRegister;
  let writes: { filters: Record<string, unknown>; term: string; read: boolean }[];

  const t = (key: string) => TestBed.inject(I18nService).t(key);
  const row = (): HTMLElement => fixture.nativeElement.querySelector('sd-table-search-bar');
  const component = (): TableSearchBarComponent => fixture.debugElement.query(By.directive(TableSearchBarComponent)).componentInstance;
  const fields = (): HTMLElement[] => Array.from(row().querySelectorAll<HTMLElement>('.sd-search-bar-field'));
  const term = (): HTMLInputElement => row().querySelector<HTMLInputElement>('[data-autoid="t-search-term"]')!;
  const button = (name: string) => row().querySelector<HTMLButtonElement>(`[data-autoid="t-filter-${name}"] button`);
  const sdButton = (name: string) =>
    fixture.debugElement.queryAll(By.directive(SdButton)).find(entry => entry.nativeElement.contains(button(name)))!
      .componentInstance as SdButton;
  const buttons = (): string[] =>
    Array.from(row().querySelectorAll<HTMLElement>('sd-filter-actions button.c-button'))
      .filter(entry => getComputedStyle(entry).visibility === 'visible')
      .map(entry => entry.closest('sd-button')!.getAttribute('data-autoid')!.replace('t-filter-', ''));
  const dot = () => row().querySelector<HTMLElement>('.sd-button__indicator');
  const reads = () => writes.filter(write => write.read);
  const applied = (): Record<string, unknown> => session.applied().search.filters;

  const field = (selector: string) => {
    const control = fixture.debugElement.query(By.css(`.sd-search-bar-field ${selector}`));
    expect(control).withContext(`${selector} rendered`).toBeTruthy();
    return control;
  };
  /** Chọn một giá trị như control thật: ghi model rồi phát sdChange. */
  const choose = (selector: string, value: unknown): void => {
    field(selector).triggerEventHandler('modelChange', value);
    field(selector).triggerEventHandler('sdChange', value);
    fixture.detectChanges();
  };
  const type = (input: HTMLInputElement, value: string): void => {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const typeName = (value: string): void => type(row().querySelector<HTMLInputElement>('sd-input input')!, value);
  const enter = (init: KeyboardEventInit = {}): void => {
    term().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...init }));
    fixture.detectChanges();
  };

  const render = (
    option: SdTableOptionFilter,
    at: { values?: Partial<TableFilterState['search']>; right?: boolean; view?: TableFilterView } = {}
  ): void => {
    fixture = TestBed.createComponent(Host);
    const host = fixture.componentInstance;
    filter = signal<SdTableOptionFilter | undefined>(option);
    writes = [];
    session = TestBed.runInInjectionContext(
      () =>
        new SdTableFilterSession({
          filter,
          columns: signal([]),
          view: signal(at.view ?? 'search-bar'),
          shownColumn: signal(() => true) as Signal<(field: string) => boolean>,
          filterDefs: signal(new Set<string>()),
          dates: TestBed.inject(SdDateTimeService),
          onDropped: () => undefined,
        })
    );
    register = TestBed.inject(SdTableFilterService).register(option, { id: `search-bar-${++nextTable}`, columns: [] });
    if (at.values) register.value.set({ search: { term: '', filters: {}, ...at.values } });
    session.connect(register);
    session.restore();
    register.value.observer.subscribe(value => {
      const { search } = tableFilterState(value);
      writes.push({ ...search, read: !value.notReload });
    });
    writes.length = 0;
    host.session.set(session);
    host.mobile.set(at.view === 'mobile');
    host.hasRight.set(!!at.right);
    fixture.detectChanges();
    writes.length = 0;
  };
  const width = (value: number): void => {
    fixture.componentInstance.width.set(value);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({ imports: [Host], providers: [SdTableFilterService] });
    // why: nhãn và aria-label so với bản dịch thật; chờ catalog nạp xong để t() không trả chuỗi rỗng.
    await TestBed.inject(I18nService).initialize();
  });
  afterEach(() => {
    fixture?.destroy();
    localStorage.clear();
    sessionStorage.clear();
  });

  describe('layout (R-021)', () => {
    it('is one search landmark: the filters, the keyword, the buttons, then the right slot', () => {
      render({ applyOn: 'search', search: { filters: [NAME, STATUS] } }, { right: true });
      expect(row().getAttribute('role')).toBe('search');
      expect(row().getAttribute('aria-label')).toBe(t('core.component.table.filter'));
      expect(row().textContent).withContext('the name is not shown').not.toContain(t('core.component.table.filter'));
      expect(fields().map(entry => entry.dataset['field'])).toEqual(['name', 'status']);
      expect(fields()[0].querySelector('sd-input')).not.toBeNull();
      expect(fields()[1].querySelector('sd-select')).not.toBeNull();
      const lefts = [...fields(), row().querySelector('.sd-search-bar-keyword')!, button('submit')!, row().querySelector('.consumer')!].map(
        entry => entry.getBoundingClientRect().left
      );
      expect(lefts).toEqual([...lefts].sort((a, b) => a - b));
      expect(getComputedStyle(row()).padding).toBe('12px 16px');
      expect(getComputedStyle(row()).borderBottomWidth).toBe('0px');
    });

    it('filters are 220px, the keyword up to 360px, the buttons stay on the right of the first line', () => {
      render({ applyOn: 'search', search: { filters: [NAME, STATUS] } });
      for (const entry of fields()) expect(entry.getBoundingClientRect().width).toBeCloseTo(220, 0);
      expect(row().querySelector('.sd-search-bar-keyword')!.getBoundingClientRect().width).toBeCloseTo(360, 0);
      expect(button('submit')!.getBoundingClientRect().right).toBeCloseTo(row().getBoundingClientRect().right - 16, 0);

      width(760);
      const tops = fields().map(entry => entry.getBoundingClientRect().top);
      const keyword = row().querySelector('.sd-search-bar-keyword')!.getBoundingClientRect();
      expect(keyword.top).withContext('wraps under the filters').toBeGreaterThan(tops[0]);
      expect(button('submit')!.getBoundingClientRect().bottom).toBeLessThan(keyword.top);
    });

    it('keeps the box of every kind of filter, the keyword, the buttons and the right slot level', () => {
      const types = ['string', 'number', 'boolean', 'date', 'datetime', 'daterange'];
      render(
        { applyOn: 'search', search: { filters: [...types.map(kind => item({ field: kind, type: kind })), STATUS] } },
        { right: true }
      );
      width(2600);
      const boxes = Array.from(
        row().querySelectorAll<HTMLElement>(
          '.sd-search-bar-field .mat-mdc-text-field-wrapper, sd-search-field, .c-search button, .consumer'
        )
      );
      expect(boxes.length).toBe(types.length + 1 + 3);
      const top = boxes[0].getBoundingClientRect().top;
      for (const box of boxes) {
        const bounds = box.getBoundingClientRect();
        expect(Math.abs(bounds.top - top))
          .withContext(box.className)
          .toBeLessThan(0.5);
        // why: sd-date-range cỡ sm tự cao 34px, hơn các control khác 2px.
        expect(bounds.height)
          .withContext(box.className)
          .toBe(box.closest('sd-date-range') ? 34 : 32);
      }
    });

    it('stacks at 550px and below: full width, buttons under the filters on the right, right slot last', () => {
      render({ applyOn: 'search', search: { filters: [NAME, STATUS] } }, { right: true });
      width(500);
      const inner = 500 - 32;
      for (const entry of [...fields(), row().querySelector('.sd-search-bar-keyword')!, row().querySelector('.sd-search-bar-right')!]) {
        expect(entry.getBoundingClientRect().width).toBeCloseTo(inner, 0);
      }
      const keyword = row().querySelector('sd-search-field')!.getBoundingClientRect();
      const submit = button('submit')!.getBoundingClientRect();
      expect(keyword.height).withContext('touch size').toBe(44);
      expect(getComputedStyle(term()).fontSize).toBe('16px');
      expect(submit.top).toBeGreaterThanOrEqual(keyword.bottom);
      expect(submit.right).toBeCloseTo(row().getBoundingClientRect().right - 16, 0);
      expect(row().querySelector('.sd-search-bar-right')!.getBoundingClientRect().top).toBeGreaterThanOrEqual(submit.bottom);
    });

    it('draws a divider between the buttons and the right slot only while a button is visible, without moving the slot', () => {
      render({ search: { filters: [NAME] } }, { right: true });
      const slot = (): HTMLElement => row().querySelector('.sd-search-bar-right')!;
      const divided = (): boolean => getComputedStyle(slot(), '::before').content !== 'none';
      const before = slot().getBoundingClientRect().left;
      expect([buttons(), divided()]).toEqual([[], false]);
      typeName('Lan');
      expect([buttons(), divided()]).toEqual([['clear'], true]);
      expect(slot().getBoundingClientRect().left).toBe(before);
    });

    it('follows the filters shown in the settings, hidden filters and hideKeyword', () => {
      const hidden = signal(false);
      render({
        savedFilters: { key: 's' },
        search: {
          filters: [NAME, item({ field: 'code', invisible: true }), item({ field: 'tenant', hidden, required: true, default: 't1' })],
        },
      });
      expect(fields().map(entry => entry.dataset['field'])).toEqual(['name', 'tenant']);
      hidden.set(true);
      session.configure({ visible: { code: true, name: false } });
      fixture.detectChanges();
      expect(fields().map(entry => entry.dataset['field'])).toEqual(['code']);
      filter.update(option => ({ ...option, search: { ...option!.search, hideKeyword: true } }));
      fixture.detectChanges();
      expect(term()).toBeNull();
    });

    it('on a phone keeps the keyword, the required choices and the right slot, without buttons', () => {
      render(
        { applyOn: 'search', search: { filters: [NAME, STATUS, item({ ...STATUS, field: 'tenant', required: true, default: 'a' })] } },
        { view: 'mobile', right: true }
      );
      expect(fields().map(entry => entry.dataset['field'])).toEqual(['tenant']);
      expect(term()).not.toBeNull();
      expect(row().querySelector('sd-filter-actions')).toBeNull();
      expect(row().querySelector('.consumer')).not.toBeNull();
      choose('sd-select', null);
      expect(term().disabled).toBeTrue();
      expect(term().getAttribute('aria-describedby')).toBe('hint');
    });

    it('keeps the autoIds of every kind of filter, the keyword and the buttons', () => {
      render({ applyOn: 'search', savedFilters: { key: 's' }, search: {} });
      const items = [
        NAME,
        item({ field: 'age', type: 'number' }),
        ...CHOICES.map((choice, index) => item({ ...choice.filter, field: `c${index}` })),
        item({ field: 'other', type: 'custom', filterDef: fixture.componentInstance.custom() }),
      ];
      filter.update(option => ({ ...option, search: { filters: items } }));
      fixture.detectChanges();
      const has = (id: string) =>
        expect(row().querySelectorAll(`[data-autoid="${id}"]`).length)
          .withContext(id)
          .toBe(1);
      has('forms-input-t-search-name');
      has('forms-input-number-t-search-age');
      CHOICES.forEach((choice, index) => has(`${choice.prefix}-t-search-c${index}`));
      has('t-search-other');
      has('t-search-term');
      has('t-filter-submit');
      filter.update(option => ({ ...option, applyOn: 'commit' }));
      fixture.detectChanges();
      has('t-filter-options');
    });
  });

  describe('editing', () => {
    for (const { name, filter: choice, selector, value } of CHOICES) {
      it(`${name}: choosing applies at once with commit and waits with search, onChange runs both times`, () => {
        for (const applyOn of ['commit', 'search'] as const) {
          const onChange = jasmine.createSpy('onChange');
          render({ applyOn, search: { filters: [item({ ...choice, onChange })] } });
          choose(selector, value);
          expect(reads().map(write => write.filters['f']))
            .withContext(applyOn)
            .toEqual(applyOn === 'commit' ? [value] : []);
          expect(session.draft().search.filters['f']).toEqual(value);
          expect(onChange).withContext(applyOn).toHaveBeenCalledOnceWith(value);
          fixture.destroy();
        }
      });
    }

    for (const [kind, selector, value] of [
      ['string', 'sd-input', 'x'],
      ['number', 'sd-input-number', 5],
    ] as const) {
      for (const applyOn of ['commit', 'search'] as const) {
        it(`${kind}, ${applyOn}: typing waits, Enter reads once`, () => {
          render({ applyOn, search: { filters: [item({ field: 'f', type: kind })] } });
          field(selector).triggerEventHandler('modelChange', value);
          expect(writes).toEqual([]);
          expect(session.pending()).toBeTrue();
          field(selector).triggerEventHandler('keyupEnter', null);
          expect(writes).toEqual([{ term: '', filters: { f: value }, read: true }]);
          expect(session.pending()).toBeFalse();
        });
      }
    }

    it('leaving a text filter stores its value without a read (commit), and the clear button of the box reads', () => {
      render({ search: { filters: [NAME] } });
      field('sd-input').triggerEventHandler('modelChange', 'Lan');
      field('sd-input').triggerEventHandler('sdBlur', null);
      expect(writes).toEqual([{ term: '', filters: { name: 'Lan' }, read: false }]);
      writes.length = 0;
      field('sd-input').triggerEventHandler('modelChange', null);
      field('sd-input').triggerEventHandler('cleared', null);
      expect(writes).toEqual([{ term: '', filters: { name: null }, read: true }]);
    });

    it('text, number, date and datetime boxes can be cleared', () => {
      const types = ['string', 'number', 'date', 'datetime'];
      render({ search: { filters: types.map(kind => item({ field: kind, type: kind })) } });
      for (const selector of ['sd-input', 'sd-input-number', 'sd-date', 'sd-datetime']) {
        expect(field(selector).componentInstance.clearable()).withContext(selector).toBeTrue();
      }
    });

    it('a day chosen again in the format of the picker is not a change', () => {
      render(
        { applyOn: 'search', search: { filters: [item({ field: 'day', type: 'date' })] } },
        { values: { filters: { day: '2026-01-02' } } }
      );
      const pick = (day: Date): void => {
        (field('sd-date').componentInstance as SdDate).formControl.setValue(day);
        fixture.detectChanges();
      };
      pick(new Date(2026, 0, 3));
      expect(session.draft().search.filters['day']).withContext('what sd-date writes').toBe('2026/01/03');
      expect(session.pending()).toBeTrue();
      pick(new Date(2026, 0, 2));
      expect(session.pending()).withContext('back to the applied day').toBeFalse();
    });

    it('shows values written from outside, and a disabled filter cannot be edited', () => {
      const disabled = signal(false);
      render({ search: { filters: [item({ field: 'name', disabled })] } });
      session.set({ search: { filters: { name: 'Lan' }, term: 'kho' } });
      disabled.set(true);
      fixture.detectChanges();
      const input = row().querySelector<HTMLInputElement>('sd-input input')!;
      expect([input.value, input.disabled, term().value]).toEqual(['Lan', true, 'kho']);
    });

    it('a template of the application edits the values in place and gets its autoId', () => {
      render({ applyOn: 'search', search: {} });
      filter.update(option => ({
        ...option,
        search: { filters: [item({ field: 'other', type: 'custom', filterDef: fixture.componentInstance.custom() })] },
      }));
      fixture.detectChanges();
      type(row().querySelector<HTMLInputElement>('.custom')!, 'x');
      button('submit')!.click();
      expect(applied()['other']).toBe('x');
    });
  });

  describe('keyword', () => {
    it('is a keyword after Enter only, trimmed; ✕ clears it and keeps the focus', () => {
      render({ search: { filters: [NAME] } }, { values: { filters: { name: 'Lan' } } });
      type(term(), '  kho ');
      expect(writes).toEqual([]);
      enter({ isComposing: true });
      expect(writes).withContext('an input method is composing').toEqual([]);
      enter();
      expect(writes).toEqual([{ term: 'kho', filters: { name: 'Lan' }, read: true }]);
      expect(term().value).toBe('kho');
      writes.length = 0;
      row().querySelector<HTMLButtonElement>('.sd-search-field__clear')!.click();
      fixture.detectChanges();
      expect(writes).toEqual([{ term: '', filters: { name: 'Lan' }, read: true }]);
      expect(document.activeElement).toBe(term());
    });

    it('commit: choosing a filter keeps the typed text out of the read and in the box', () => {
      render({ search: { filters: [STATUS] } }, { values: { term: 'Alice' } });
      type(term(), 'Carol');
      choose('sd-select', 'a');
      expect(writes).toEqual([{ term: 'Alice', filters: { status: 'a' }, read: true }]);
      expect(term().value).toBe('Carol');
    });

    it('search: Enter applies everything that was entered', () => {
      render({ applyOn: 'search', search: { filters: [STATUS] } });
      choose('sd-select', 'a');
      type(term(), 'kho');
      enter();
      expect(writes).toEqual([{ term: 'kho', filters: { status: 'a' }, read: true }]);
    });

    it('has the placeholder, the hint of Enter and its name', () => {
      render({ search: { placeholder: 'Name or email' } });
      expect(term().placeholder).toBe('Name or email');
      expect(term().getAttribute('aria-label')).toBe(t('core.component.table.search'));
      expect(document.getElementById(term().getAttribute('aria-describedby')!)!.textContent!.trim()).toBe(
        t('core.component.table.quick-search.enter')
      );
      expect(row().querySelector('.sd-search-bar-enter')!.textContent!.trim()).toBe('↵');
      expect(row().querySelector('.sd-search-field__clear')).toBeNull();
      type(term(), 'a');
      expect(row().querySelector('.sd-search-field__clear')!.getAttribute('aria-label')).toBe(t('core.component.table.quick-search.clear'));
      filter.update(option => ({ ...option, search: {} }));
      fixture.detectChanges();
      expect(term().placeholder).toBe(t('core.component.table.quick-search.placeholder'));
    });

    it('is locked while a required filter is empty, and points to the hint of the table', () => {
      render({ search: { filters: [item({ ...STATUS, required: true })] } });
      expect(term().disabled).toBeTrue();
      expect(term().getAttribute('aria-describedby')).toBe('hint');
      const height = row().getBoundingClientRect().height;
      choose('sd-select', 'a');
      expect(term().disabled).toBeFalse();
      expect(row().getBoundingClientRect().height).withContext('the row does not move').toBe(height);
    });
  });

  describe('required filters and input errors', () => {
    it('search: Enter on an incomplete row applies nothing and shows every error', () => {
      render({ applyOn: 'search', search: { filters: [item({ field: 'name', required: true }), item({ field: 'age', type: 'number' })] } });
      const controls = Object.values(component().form.controls) as AbstractControl[];
      expect(controls.map(control => control.touched)).toEqual([false, false]);
      expect(button('submit')!.disabled).toBeTrue();
      field('sd-input').triggerEventHandler('keyupEnter', null);
      expect(writes).toEqual([]);
      expect(controls.map(control => control.touched)).toEqual([true, true]);
      typeName('Lan');
      expect(button('submit')!.disabled).toBeFalse();
      button('submit')!.click();
      expect(reads().length).toBe(1);
    });

    it('a filter with an input error waits: commit applies the others, search applies nothing', async () => {
      for (const applyOn of ['commit', 'search'] as const) {
        render({ applyOn, search: { filters: [NAME, STATUS] } });
        (component().form as FormGroup).get('search:name')!.setErrors({ format: true });
        (component().form as FormGroup).updateValueAndValidity();
        fixture.detectChanges();
        await fixture.whenStable();
        session.values.search.filters['name'] = 'bad';
        session.touch();
        field('sd-input').triggerEventHandler('keyupEnter', null);
        choose('sd-select', 'a');
        if (applyOn === 'search') enter();
        expect(writes.map(write => write.filters))
          .withContext(applyOn)
          .toEqual(applyOn === 'commit' ? [jasmine.objectContaining({ status: 'a' })] : []);
        expect(applied()['name']).toBeUndefined();
        expect(session.valid()).toBeFalse();
        fixture.destroy();
      }
    });

    it('an invalid control registered by a template locks Search', () => {
      render({ applyOn: 'search', search: {} });
      filter.update(option => ({
        ...option,
        search: { filters: [item({ field: 'other', type: 'custom', filterDef: fixture.componentInstance.custom() })] },
      }));
      fixture.detectChanges();
      const control = new FormControl('', Validators.required);
      (component().form as FormGroup).addControl('other', control);
      fixture.detectChanges();
      expect(button('submit')!.disabled).toBeTrue();
      control.setValue('x');
      fixture.detectChanges();
      expect(button('submit')!.disabled).toBeFalse();
    });
  });

  describe('buttons', () => {
    it('commit: one clear button that only shows while filtering and always keeps its place', () => {
      render({ search: { hideKeyword: true, filters: Array.from({ length: 5 }, (_, index) => item({ field: `f${index}` })) } });
      width(5 * 220 + 4 * 12 + 12 + 32 + 32);
      const places = (): number[][] => fields().map(entry => [entry.getBoundingClientRect().left, entry.getBoundingClientRect().top]);
      const before = [places(), row().getBoundingClientRect().height];
      expect(buttons()).toEqual([]);
      typeName('x');
      expect(buttons()).toEqual(['clear']);
      expect([places(), row().getBoundingClientRect().height]).toEqual(before);
      expect(sdButton('clear').prefixIcon()).toBe('cleaning_services');
      button('clear')!.click();
      fixture.detectChanges();
      expect(buttons()).toEqual([]);
      expect(writes.length).toBe(1);
    });

    it('search: the red dot says a filter is active, entered or applied, until it is cleared', () => {
      render({ applyOn: 'search', search: { filters: [NAME] } });
      expect([dot(), sdButton('submit').type()]).toEqual([null, 'light']);
      typeName('Lan');
      expect(dot()!.getAttribute('data-color')).toBe('error');
      expect(sdButton('submit').type()).withContext('something to apply').toBe('fill');
      button('submit')!.click();
      fixture.detectChanges();
      expect(dot()).withContext('applied').not.toBeNull();
      expect(sdButton('submit').type()).toBe('light');
      button('clear')!.click();
      fixture.detectChanges();
      expect(dot()).toBeNull();
      expect(applied()).toEqual({ name: undefined });
    });

    it('gives the focus back after Clear: to Search when it can be used, else to the first filter that can', async () => {
      const press = async (): Promise<void> => {
        button('clear')!.focus();
        button('clear')!.click();
        fixture.detectChanges();
        await fixture.whenStable();
      };
      render({ applyOn: 'search', search: { filters: [NAME] } }, { values: { filters: { name: 'x' } } });
      await press();
      expect(document.activeElement).toBe(button('submit'));
      fixture.destroy();

      render({ search: { filters: [item({ field: 'code', disabled: true }), NAME] } }, { values: { filters: { name: 'x' } } });
      await press();
      expect(document.activeElement).toBe(fields()[1].querySelector('input'));
    });

    it('drops what nobody applied when the table opens again', () => {
      render({ applyOn: 'search', search: { filters: [NAME] } }, { values: { filters: { name: 'An' } } });
      typeName('Lan');
      expect(register.value.get().search!.filters['name']).toBe('An');
      const next = TestBed.runInInjectionContext(
        () =>
          new SdTableFilterSession({
            filter,
            columns: signal([]),
            view: signal('search-bar'),
            shownColumn: signal(() => true) as Signal<(field: string) => boolean>,
            filterDefs: signal(new Set<string>()),
            dates: TestBed.inject(SdDateTimeService),
            onDropped: () => undefined,
          })
      );
      next.connect(register);
      fixture.componentInstance.session.set(next);
      fixture.detectChanges();
      expect(row().querySelector<HTMLInputElement>('sd-input input')!.value).toBe('An');
      expect(next.pending()).toBeFalse();
    });
  });
});
