import { OverlayContainer } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdConfirmService } from '@sdcorejs/angular/services/confirm';
import { SdNotifyService } from '@sdcorejs/angular/services/notify';

import { ɵSdQueryPanelTriggerDirective } from '../panel/query-panel';
import { ɵSdSavedFiltersLead, ɵSdSavedFiltersPanel } from './saved-filters-panel.component';

interface Note {
  id: string;
  name: string;
  value: string;
}

const STORAGE = 'saved-filters-panel-spec:notes';

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ɵSdSavedFiltersPanel, ɵSdQueryPanelTriggerDirective],
  template: `
    <button class="open" type="button" [sdQueryPanelTrigger]="filters.panel()">Open</button>
    <sd-saved-filters-panel
      #filters
      [storageKey]="storageKey()"
      [isRecord]="isRecord"
      [content]="content"
      [canSave]="canSave()"
      [autoId]="autoId()"
      [label]="label()"
      [lead]="lead()"
      (apply)="applied.push($event); order.push('apply:' + filters.panel().isOpen())"
      (clear)="order.push('clear:' + filters.panel().isOpen())">
    </sd-saved-filters-panel>
  `,
})
class Host {
  readonly filters = viewChild.required<ɵSdSavedFiltersPanel<Note>>('filters');
  readonly storageKey = signal<string | undefined>(STORAGE);
  readonly canSave = signal(true);
  readonly autoId = signal<string | undefined>(undefined);
  readonly label = signal<string | undefined>(undefined);
  readonly lead = signal<ɵSdSavedFiltersLead | undefined>(undefined);
  readonly isRecord = (record: Record<string, unknown>): boolean => typeof record['value'] === 'string';
  current = 'first';
  readonly content = (): Pick<Note, 'value'> => ({ value: this.current });
  readonly applied: Note[] = [];
  readonly order: string[] = [];
}

describe('ɵSdSavedFiltersPanel', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  let withInput: jasmine.Spy;
  let notify: { info: jasmine.Spy; error: jasmine.Spy };
  let i18n: I18nService;

  const note = (id: string): Note => ({ id, name: id.toUpperCase(), value: `value-${id}` });
  const seed = (...items: unknown[]): void => localStorage.setItem(STORAGE, JSON.stringify(items));
  const stored = (): Note[] => JSON.parse(localStorage.getItem(STORAGE)!);
  const overlay = (): HTMLElement => TestBed.inject(OverlayContainer).getContainerElement();
  const menu = (): HTMLElement | null => overlay().querySelector<HTMLElement>('.c-saved-filters-menu');
  const item = (selector: string): HTMLButtonElement => menu()!.querySelector<HTMLButtonElement>(selector)!;
  const applyButtons = (): HTMLButtonElement[] => Array.from(menu()!.querySelectorAll<HTMLButtonElement>('.c-sf-apply'));
  const trigger = (): HTMLButtonElement => fixture.nativeElement.querySelector('.open');
  const open = (pointer = false): void => {
    if (pointer) trigger().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    trigger().click();
    fixture.detectChanges();
  };
  const key = (value: string): void => {
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true }));
    fixture.detectChanges();
  };
  const LEAD: ɵSdSavedFiltersLead = { label: 'Clear it', icon: 'cleaning_services', autoId: 'orders-clear' };

  beforeEach(() => {
    localStorage.removeItem(STORAGE);
    withInput = jasmine.createSpy('withInput');
    notify = { info: jasmine.createSpy('info'), error: jasmine.createSpy('error') };
    TestBed.configureTestingModule({
      imports: [Host, NoopAnimationsModule],
      providers: [
        { provide: SdConfirmService, useValue: { withInput } },
        { provide: SdNotifyService, useValue: notify },
      ],
    });
    i18n = TestBed.inject(I18nService);
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
  });

  afterEach(() => {
    fixture.destroy();
    localStorage.removeItem(STORAGE);
  });

  it('renders nothing next to its trigger: the host takes no room', () => {
    fixture.detectChanges();
    expect(getComputedStyle(fixture.nativeElement.querySelector('sd-saved-filters-panel')).display).toBe('none');
  });

  it('lists the records of any shape, drops the ones isRecord refuses and emits the whole record', () => {
    seed(note('a'), { id: 'x', name: 'No value' }, { id: 'y', value: 'No name' }, null, note('b'));
    fixture.detectChanges();
    open();
    expect(applyButtons().map(button => button.querySelector('.c-sf-name')!.textContent)).toEqual(['A', 'B']);
    applyButtons()[1].click();
    expect(host.applied).toEqual([note('b')]);
    // Menu đóng (trả focus) trước khi nơi dùng nhận bản ghi.
    expect(host.order).toEqual(['apply:false']);
    expect(document.activeElement).toBe(trigger());
  });

  it('saves the content read after the name was given, under the given key', async () => {
    fixture.detectChanges();
    withInput.and.callFake(() => {
      host.current = 'second';
      return Promise.resolve('  Mine ');
    });
    await host.filters().promptSave();
    expect(stored().map(({ name, value }) => ({ name, value }))).toEqual([{ name: 'Mine', value: 'second' }]);
    expect(stored()[0].id).toBeTruthy();
  });

  it('reads the other list when the storage key changes, and nothing without a key', () => {
    seed(note('a'));
    fixture.detectChanges();
    expect(host.filters().savedFilters()).toEqual([note('a')]);
    host.storageKey.set(undefined);
    fixture.detectChanges();
    expect(host.filters().savedFilters()).toEqual([]);
    open();
    expect(item('.c-sf-save').disabled).toBeTrue();
  });

  describe('lead item', () => {
    it('has none by default: the heading names the menu', () => {
      fixture.detectChanges();
      open();
      expect(menu()!.querySelector('.c-sf-clear')).toBeNull();
      expect(menu()!.querySelectorAll('.c-sf-divider').length).toBe(1);
      expect(menu()!.getAttribute('aria-labelledby')).toBe(menu()!.querySelector('.c-sf-heading')!.id);
      expect(menu()!.hasAttribute('aria-label')).toBeFalse();
    });

    it('comes first, before "Save current filter" and the list, in the error colour while it can be used', () => {
      seed(note('a'));
      host.lead.set(LEAD);
      host.label.set('Filter options');
      fixture.detectChanges();
      open();
      expect(Array.from(menu()!.children).map(child => child.className.split(' ')[0])).toEqual([
        'c-sf-clear',
        'c-sf-save',
        'c-sf-divider',
        'c-sf-heading',
        'c-sf-row',
      ]);
      const lead = item('.c-sf-clear');
      expect(lead.getAttribute('role')).toBe('menuitem');
      expect(lead.getAttribute('data-autoid')).toBe('orders-clear');
      expect(lead.querySelector('span')!.textContent!.trim()).toBe('Clear it');
      menu()!.style.setProperty('--sd-error', 'rgb(1, 2, 3)');
      const colours = () => [lead, lead.querySelector('sd-icon')!].map(element => getComputedStyle(element).color);
      expect(colours()).toEqual(['rgb(1, 2, 3)', 'rgb(1, 2, 3)']);
      host.lead.set({ ...LEAD, disabled: true });
      fixture.detectChanges();
      expect(colours()).not.toContain('rgb(1, 2, 3)');
      expect(menu()!.getAttribute('aria-label')).toBe('Filter options');
      expect(menu()!.hasAttribute('aria-labelledby')).toBeFalse();
    });

    it('emits (clear) once the menu is closed', () => {
      host.lead.set(LEAD);
      fixture.detectChanges();
      open();
      item('.c-sf-clear').click();
      expect(host.order).toEqual(['clear:false']);
      expect(menu()).toBeNull();
      expect(document.activeElement).toBe(trigger());
    });

    it('takes part in the arrow ring, first in it', () => {
      seed(note('a'));
      host.lead.set(LEAD);
      fixture.detectChanges();
      open();
      expect(document.activeElement).toBe(item('.c-sf-clear'));
      key('ArrowDown');
      expect(document.activeElement).toBe(item('.c-sf-save'));
      key('End');
      expect(document.activeElement).toBe(applyButtons()[0]);
      key('ArrowDown');
      expect(document.activeElement).toBe(item('.c-sf-clear'));
      key('ArrowUp');
      expect(document.activeElement).toBe(applyButtons()[0]);
      key('Home');
      expect(document.activeElement).toBe(item('.c-sf-clear'));
      // Các phím của hàng không áp dụng cho mục này.
      key('ArrowRight');
      key('Delete');
      expect(document.activeElement).toBe(item('.c-sf-clear'));
      expect(host.filters().savedFilters()).toEqual([note('a')]);
    });

    it('is skipped while disabled, also when the menu opens from the keyboard', () => {
      seed(note('a'));
      host.lead.set({ ...LEAD, disabled: true });
      host.canSave.set(false);
      fixture.detectChanges();
      open();
      expect(item('.c-sf-clear').disabled).toBeTrue();
      expect(item('.c-sf-save').disabled).toBeTrue();
      expect(document.activeElement).toBe(applyButtons()[0]);
      key('ArrowUp');
      expect(document.activeElement).toBe(applyButtons()[0]);
      item('.c-sf-clear').click();
      expect(host.order).toEqual([]);
    });
  });

  describe('limit of ten', () => {
    const notes = (count: number): Note[] => Array.from({ length: count }, (_, index) => note(`n${index}`));
    const count = (): string => menu()!.querySelector('.c-sf-count')!.textContent!.trim();

    it('counts the filters in the heading and in the name of the menu', () => {
      seed(...notes(3));
      fixture.detectChanges();
      open();
      expect(count()).toBe('3/10');
      expect(menu()!.querySelector('.c-sf-count-text')!.textContent!.trim()).toBe(
        i18n.t('core.component.query-bar.saved-filters.count', { count: '3', max: '10' })
      );
      expect(item('.c-sf-save').disabled).toBeFalse();
      expect(menu()!.querySelector('.c-sf-full')).toBeNull();
      host.filters().remove(0);
      fixture.detectChanges();
      expect(count()).toBe('2/10');
    });

    it('locks saving at ten and says why; deleting one unlocks it', () => {
      seed(...notes(10));
      fixture.detectChanges();
      open();
      expect(count()).toBe('10/10');
      expect(item('.c-sf-save').disabled).toBeTrue();
      expect(item('.c-sf-full').textContent!.trim()).toBe(i18n.t('core.component.query-bar.saved-filters.full', { max: '10' }));
      host.filters().removeAt(9);
      fixture.detectChanges();
      expect(item('.c-sf-save').disabled).toBeFalse();
      expect(menu()!.querySelector('.c-sf-full')).toBeNull();
    });

    it('keeps a longer list of an older version: every filter is there and can be picked', () => {
      seed(...notes(12));
      fixture.detectChanges();
      open();
      expect(count()).toBe('12/10');
      expect(applyButtons().length).toBe(12);
      expect(item('.c-sf-save').disabled).toBeTrue();
      applyButtons()[11].click();
      expect(host.applied).toEqual([note('n11')]);
      expect(stored().length).toBe(12);
    });

    it('does not pass ten when another tab saved while the name was asked', async () => {
      seed(...notes(9));
      fixture.detectChanges();
      withInput.and.callFake(() => {
        seed(...notes(10));
        return Promise.resolve('Mine');
      });
      await host.filters().promptSave();
      expect(stored().length).toBe(10);
      expect(host.filters().savedFilters().length).toBe(10);
      expect(notify.error).toHaveBeenCalledOnceWith(i18n.t('core.component.query-bar.saved-filters.full', { max: '10' }));
    });
  });

  it('checks for a touch screen every time it opens', () => {
    let coarse = false;
    const matchMedia = window.matchMedia.bind(window);
    spyOn(window, 'matchMedia').and.callFake((query: string) =>
      query === '(pointer: coarse)' ? ({ matches: coarse, media: query } as MediaQueryList) : matchMedia(query)
    );
    seed(note('a'));
    fixture.detectChanges();
    open(true);
    expect(getComputedStyle(item('.c-sf-del')).opacity).toBe('0');
    key('Escape');
    expect(document.activeElement).toBe(trigger());
    coarse = true;
    open(true);
    expect(getComputedStyle(item('.c-sf-del')).opacity).toBe('1');
  });

  it('shows the trash in the error colour as soon as it shows', () => {
    seed(note('a'));
    fixture.detectChanges();
    open();
    menu()!.style.setProperty('--sd-error', 'rgb(1, 2, 3)');
    applyButtons()[0].focus();
    expect(getComputedStyle(item('.c-sf-del')).opacity).toBe('1');
    expect(getComputedStyle(item('.c-sf-del')).color).toBe('rgb(1, 2, 3)');
  });

  it('shows the read error for broken JSON, and puts the list back with a toast when a write fails', async () => {
    localStorage.setItem(STORAGE, '{broken');
    fixture.detectChanges();
    open();
    expect(menu()!.querySelector('.c-sf-state--error span')!.textContent!.trim()).toBe(
      i18n.t('core.component.query-bar.saved-filters.read-error')
    );
    withInput.and.resolveTo('A');
    await host.filters().promptSave();
    expect(stored().map(saved => saved.name)).toEqual(['A']);

    spyOn(Storage.prototype, 'setItem').and.throwError('QuotaExceededError');
    host.filters().remove(0);
    expect(
      host
        .filters()
        .savedFilters()
        .map(saved => saved.name)
    ).toEqual(['A']);
    expect(notify.error).toHaveBeenCalledOnceWith(i18n.t('core.component.query-bar.saved-filters.write-error'));
    expect(notify.info).not.toHaveBeenCalled();
  });

  it('Undo puts a deleted record back where it was, unless the list is another one by then', () => {
    seed(note('a'), note('b'), note('c'));
    fixture.detectChanges();
    host.filters().remove(1);
    const undo = notify.info.calls.mostRecent().args[1].onAction as () => void;
    undo();
    expect(stored().map(saved => saved.id)).toEqual(['a', 'b', 'c']);

    host.filters().remove(1);
    const late = notify.info.calls.mostRecent().args[1].onAction as () => void;
    host.storageKey.set(`${STORAGE}:other`);
    fixture.detectChanges();
    late();
    expect(host.filters().savedFilters()).toEqual([]);
    expect(stored().map(saved => saved.id)).toEqual(['a', 'c']);
  });

  it('saves, deletes and undoes on the list stored by then, so a change of another tab or page is kept', async () => {
    seed(note('a'), note('b'));
    fixture.detectChanges();
    const names = () => stored().map(filter => filter.name);

    seed(note('a'), note('b'), note('c'));
    withInput.and.resolveTo('D');
    await host.filters().promptSave();
    expect(names()).toEqual(['A', 'B', 'C', 'D']);

    seed(...stored(), note('e'));
    host.filters().remove(0);
    expect(names()).toEqual(['B', 'C', 'D', 'E']);

    // Trang đã rời đi nhưng toast còn: Hoàn tác không được ghi lại danh sách cũ của panel đã huỷ.
    fixture.destroy();
    seed(...stored(), note('f'));
    notify.info.calls.mostRecent().args[1].onAction();
    expect(names()).toEqual(['A', 'B', 'C', 'D', 'E', 'F']);
  });

  it('builds the autoIds from the prefix', () => {
    seed(note('a'));
    host.autoId.set('orders-external');
    fixture.detectChanges();
    open();
    expect(menu()!.getAttribute('data-autoid')).toBe('orders-external-panel-saved-filters');
    expect(applyButtons()[0].getAttribute('data-autoid')).toBe('orders-external-saved-filter-0');
    expect(item('.c-sf-del').getAttribute('data-autoid')).toBe('orders-external-saved-filter-0-delete');
    expect(item('.c-sf-save').getAttribute('data-autoid')).toBe('orders-external-saved-filters-save');
  });
});
