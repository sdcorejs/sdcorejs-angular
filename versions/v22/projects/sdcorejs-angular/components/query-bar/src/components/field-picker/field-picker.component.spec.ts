import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { OverlayContainer } from '@angular/cdk/overlay';
import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { I18nService } from '@sdcorejs/angular/i18n';

import { SdQueryField } from '../../query-bar.model';
import { SdQueryFieldPicker } from './field-picker.component';

const FEW: SdQueryField[] = [
  { key: 'a', label: 'A', type: 'string' } as SdQueryField,
  { key: 'b', label: 'B', type: 'number' } as SdQueryField,
  { key: 'c', label: 'C', type: 'date', disabled: true } as SdQueryField,
  { key: 'd', label: 'D', type: 'boolean' } as SdQueryField,
];

const GROUPED: SdQueryField[] = [
  { key: 'code', label: 'Mã đơn', type: 'string', group: 'Bộ lọc' },
  { key: 'customer', label: 'Khách hàng', type: 'string', group: 'Bộ lọc', disabled: true },
  { key: 'total', label: 'Tổng tiền', type: 'number', group: 'Cột' },
  { key: 'region', label: 'Khu vực', type: 'string', group: 'Cột' },
] as SdQueryField[];

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdQueryFieldPicker],
  template: `
    <input #box type="text" />
    <sd-query-field-picker
      #picker
      [fields]="fields()"
      [searchable]="searchable()"
      [autoId]="autoId()"
      (pick)="events.push($any($event).key)"
      (search)="events.push('search')"
      (closed)="closed.push($event)" />
  `,
})
class Host {
  readonly fields = signal<SdQueryField[]>(FEW);
  readonly searchable = signal(true);
  readonly autoId = signal<string | undefined>(undefined);
  readonly events: string[] = [];
  readonly closed: string[] = [];
  readonly picker = viewChild.required(SdQueryFieldPicker);
}

describe('SdQueryFieldPicker', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  let i18n: I18nService;

  const overlay = (): HTMLElement => TestBed.inject(OverlayContainer).getContainerElement();
  const menu = (): HTMLElement | null => overlay().querySelector<HTMLElement>('.c-field-picker-menu');
  const listbox = (): HTMLElement => menu()!.querySelector<HTMLElement>('[role="listbox"]')!;
  const options = (): HTMLElement[] => Array.from(menu()!.querySelectorAll<HTMLElement>('[role="option"]'));
  const labels = (): string[] => options().map(el => el.querySelector('.c-field-item-label')!.textContent!.trim());
  const option = (label: string): HTMLElement => options()[labels().indexOf(label)];
  const active = (): string | undefined =>
    options()
      .find(el => el.id === host.picker().activeId())
      ?.querySelector('.c-field-item-label')!
      .textContent!.trim();
  const box = (): HTMLInputElement => fixture.nativeElement.querySelector('input');
  const open = (text = ''): void => {
    box().focus();
    host.picker().setQuery(text);
    host.picker().panel().open(box(), { focus: false });
    fixture.detectChanges();
  };
  const query = (text: string): void => {
    host.picker().setQuery(text);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Host, NoopAnimationsModule] }).compileComponents();
    i18n = TestBed.inject(I18nService);
    i18n.setLanguage('vi', { reload: false });
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  it('is a listbox panel named after adding a condition; focus stays in the input', () => {
    host.autoId.set('qb');
    open();
    expect(menu()!.classList).toContain('sd-query-panel--list');
    expect(listbox().id).toBe(host.picker().listId);
    expect(listbox().getAttribute('aria-label')).toBe(i18n.t('core.component.query-bar.add-condition'));
    expect(menu()!.getAttribute('data-autoid')).toBe('qb-panel-field-picker');
    expect(labels()).toEqual(['A', 'B', 'C', 'D']);
    expect(document.activeElement).toBe(box());
    expect(options().every(el => el.tabIndex === -1)).toBeTrue();
  });

  it('a press on a row does not take focus from the input', () => {
    open();
    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    option('A').dispatchEvent(press);
    expect(press.defaultPrevented).toBeTrue();
  });

  it('picking a row closes the panel, then emits its field; a disabled one does nothing', () => {
    open();
    expect(option('C').getAttribute('aria-disabled')).toBe('true');
    option('C').click();
    expect(host.events).toEqual([]);
    expect(menu()).not.toBeNull();
    option('B').click();
    expect(host.events).toEqual(['b']);
    expect(host.closed).toEqual(['select']);
    expect(menu()).toBeNull();
  });

  describe('Find “text”', () => {
    it('is the first row while there is text, above the heading of the conditions', () => {
      open();
      expect(menu()!.querySelector('.c-field-item--search')).toBeNull();
      query('b');
      expect(labels()).toEqual([i18n.t('core.component.query-bar.search-for', { term: 'b' }), 'B']);
      expect(menu()!.querySelector('.c-field-group')!.textContent!.trim()).toBe(i18n.t('core.component.query-bar.add-condition'));
      expect(menu()!.querySelector('.c-field-item--search .c-field-item-key')!.textContent).toBe('Enter');
      query('   ');
      expect(menu()!.querySelector('.c-field-item--search')).toBeNull();
    });

    it('emits search and stays alone when no condition matches', () => {
      open('zzz');
      expect(options().length).toBe(1);
      expect(menu()!.querySelector('.c-field-group')).toBeNull();
      expect(menu()!.querySelector('.c-field-empty')).toBeNull();
      options()[0].click();
      expect(host.events).toEqual(['search']);
      expect(menu()).toBeNull();
    });

    it('does not exist without searchable: the empty line shows instead', () => {
      host.searchable.set(false);
      fixture.detectChanges();
      open('zzz');
      expect(options().length).toBe(0);
      expect(menu()!.querySelector('.c-field-empty')!.textContent!.trim()).toBe(i18n.t('core.component.query-bar.field-empty'));
      query('b');
      expect(labels()).toEqual(['B']);
      expect(menu()!.querySelector('.c-field-group')).toBeNull();
    });
  });

  describe('filter and groups', () => {
    beforeEach(() => {
      host.fields.set(GROUPED);
      host.searchable.set(false);
      fixture.detectChanges();
      open();
    });

    it('filters by name without diacritics or case', () => {
      query('khach');
      expect(labels()).toEqual(['Khách hàng']);
      query('KHU vuc');
      expect(labels()).toEqual(['Khu vực']);
    });

    it('keeps the headings of the groups that still have a row', () => {
      const headings = (): string[] => Array.from(menu()!.querySelectorAll('.c-field-group')).map(el => el.textContent!.trim());
      expect(headings()).toEqual(['Bộ lọc', 'Cột']);
      query('khu');
      expect(headings()).toEqual(['Cột']);
      const group = menu()!.querySelector('[role="group"]')!;
      expect(document.getElementById(group.getAttribute('aria-labelledby')!)!.textContent!.trim()).toBe('Cột');
    });
  });

  describe('active row', () => {
    it('is the first enabled match while there is text, none without', () => {
      host.fields.set(GROUPED);
      host.searchable.set(false);
      fixture.detectChanges();
      open();
      expect(host.picker().activeId()).toBeNull();
      // "Khách hàng" is disabled, so the first match that can be picked is "Khu vực".
      query('kh');
      expect(active()).toBe('Khu vực');
      expect(option('Khu vực').getAttribute('aria-selected')).toBe('true');
      expect(option('Khu vực').classList).toContain('c-field-item--active');
      query('');
      expect(host.picker().activeId()).toBeNull();
    });

    it('moves over the enabled rows, Find “text” included, and wraps', () => {
      open();
      const move = (step: 1 | -1): string | undefined => {
        host.picker().move(step);
        fixture.detectChanges();
        return active();
      };
      expect(move(1)).toBe('A');
      expect(move(1)).toBe('B');
      expect(move(1)).toBe('D');
      expect(move(1)).toBe('A');
      expect(move(-1)).toBe('D');
      query('a');
      const search = i18n.t('core.component.query-bar.search-for', { term: 'a' });
      expect(active()).toBe(search);
      expect(move(1)).toBe('A');
      expect(move(1)).toBe(search);
    });

    it('pickActive picks it and says whether there was one; closing forgets it', () => {
      open();
      expect(host.picker().pickActive()).toBeFalse();
      expect(menu()).not.toBeNull();
      host.picker().move(1);
      expect(host.picker().pickActive()).toBeTrue();
      expect(host.events).toEqual(['a']);
      expect(host.picker().activeId()).toBeNull();
    });

    it('Find “text” wins over a condition with the same name', () => {
      open('b');
      expect(host.picker().pickActive()).toBeTrue();
      expect(host.events).toEqual(['search']);
    });
  });

  describe('rows', () => {
    it('are 36px with 14px text and a 16px icon, without a type label', () => {
      open();
      const row = option('B');
      expect(getComputedStyle(row).minHeight).toBe('36px');
      expect(getComputedStyle(row).fontSize).toBe('14px');
      const icon = row.querySelector<HTMLElement>('.c-field-item-icon')!;
      expect(icon.getBoundingClientRect().width).toBe(16);
      expect(row.textContent!.replace(icon.textContent!, '').trim()).toBe('B');
    });

    it('grow to 44px on a coarse pointer', () => {
      open();
      // why: không giả được media query của CSS — tìm rule (pointer: coarse) áp lên hàng của danh sách.
      const coarse = Array.from(document.styleSheets)
        .flatMap(sheet => {
          try {
            return Array.from(sheet.cssRules);
          } catch {
            return [];
          }
        })
        .filter((rule): rule is CSSMediaRule => rule instanceof CSSMediaRule && rule.conditionText.includes('pointer: coarse'))
        .flatMap(rule => Array.from(rule.cssRules) as CSSStyleRule[])
        .filter(rule => rule.selectorText?.includes('.c-field-item') && rule.style.minHeight === '44px');
      expect(coarse.length).toBeGreaterThan(0);
    });
  });
});
