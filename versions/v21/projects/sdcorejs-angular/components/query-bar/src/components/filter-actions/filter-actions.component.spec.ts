import { OverlayContainer } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdConfirmService } from '@sdcorejs/angular/services/confirm';
import { SdNotifyService } from '@sdcorejs/angular/services/notify';

import { ɵSdFilterActions } from './filter-actions.component';
import type { ɵSdFilterActionsHost, ɵSdSavedFiltersSource } from './filter-actions.model';

interface Saved {
  id: string;
  name: string;
  query: string;
}

const STORAGE = 'filter-actions-spec:orders';

class Source implements ɵSdSavedFiltersSource<Saved> {
  readonly storageKey = STORAGE;
  current = 'state=new';
  readonly apply = jasmine.createSpy('apply');
  isRecord(value: Record<string, unknown>): boolean {
    return typeof value['query'] === 'string';
  }
  content(): Pick<Saved, 'query'> {
    return { query: this.current };
  }
}

class State implements ɵSdFilterActionsHost {
  readonly applyOn = signal<'commit' | 'search'>('commit');
  readonly active = signal(false);
  readonly canClear = signal(false);
  readonly pending = signal(false);
  readonly valid = signal(true);
  readonly clearable = signal(true);
  readonly saved = signal<Source | undefined>(undefined);
  readonly submit = jasmine.createSpy('submit');
  readonly clear = jasmine.createSpy('clear');
}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ɵSdFilterActions],
  template: `
    <div style="display: flex">
      <sd-filter-actions
        [actions]="state"
        [clearInBox]="clearInBox()"
        [menuOnHover]="menuOnHover"
        autoId="orders"
        (focusLost)="focusLost()" />
    </div>
  `,
})
class Host {
  readonly state = new State();
  readonly clearInBox = signal(false);
  readonly menuOnHover = signal(true);
  readonly focusLost = jasmine.createSpy('focusLost');
}

describe('ɵSdFilterActions', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  let state: State;
  let i18n: I18nService;
  let withInput: jasmine.Spy;
  let touch: boolean;
  const block = () => fixture.nativeElement.querySelector('sd-filter-actions') as HTMLElement;
  const native = (name: string) => block().querySelector<HTMLButtonElement>(`.c-${name} button.c-button`);
  /** The parts the user sees, left to right, as `class:icon`. */
  const visible = () =>
    Array.from(block().querySelectorAll<HTMLElement>('button.c-button'))
      .filter(button => getComputedStyle(button).visibility !== 'hidden')
      .map(button => `${button.closest('sd-button')!.className.match(/c-(clear|search|menu)(?= |$)/)![1]}:${icon(button)}`);
  const icon = (button: Element) => button.querySelector('sd-icon')!.textContent!.trim();
  const menu = () => TestBed.inject(OverlayContainer).getContainerElement().querySelector<HTMLElement>('.c-saved-filters-menu');
  const item = (name: string) => menu()!.querySelector<HTMLButtonElement>(`.c-sf-${name}`)!;
  const dot = () => !!block().querySelector('.sd-button__indicator');
  /** Hidden texts of the button, without the hint of the menu. */
  const described = (button: HTMLElement) =>
    (button.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .filter(id => id.includes('indicator'))
      .map(id => document.getElementById(id)!.textContent!.trim())
      .join();
  const render = () => fixture.detectChanges();
  const set = (values: Partial<Record<'active' | 'canClear' | 'pending' | 'valid' | 'clearable', boolean>>) => {
    for (const [name, value] of Object.entries(values)) state[name as 'active'].set(value);
    render();
  };
  const press = (button: HTMLButtonElement) => {
    button.focus();
    button.click();
    render();
  };
  const hover = (button: HTMLElement, type: 'pointerenter' | 'pointerleave') => {
    for (const target of [button.closest('sd-button')!, button]) target.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse' }));
    render();
  };
  const t = (key: string) => i18n.t(`core.component.query-bar.${key}`);

  beforeEach(() => {
    localStorage.removeItem(STORAGE);
    touch = false;
    const real = window.matchMedia.bind(window);
    spyOn(window, 'matchMedia').and.callFake((query: string) =>
      query === '(hover: none)'
        ? ({
            matches: touch,
            media: query,
            addEventListener: () => undefined,
            removeEventListener: () => undefined,
          } as unknown as MediaQueryList)
        : real(query)
    );
    withInput = jasmine.createSpy('withInput');
    TestBed.configureTestingModule({
      imports: [Host, NoopAnimationsModule],
      providers: [
        { provide: SdConfirmService, useValue: { withInput } },
        { provide: SdNotifyService, useValue: { info: () => undefined, error: () => undefined } },
      ],
    });
    i18n = TestBed.inject(I18nService);
  });

  const create = (init: (state: State) => void = () => undefined) => {
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    state = host.state;
    init(state);
    render();
  };

  afterEach(() => {
    fixture.destroy();
    localStorage.removeItem(STORAGE);
  });

  describe('which buttons there are (R-011, R-015)', () => {
    type Case = readonly [
      name: string,
      state: { applyOn: 'commit' | 'search'; saved: boolean; clearInBox?: boolean; clearable?: boolean; active: boolean },
      buttons: string[],
    ];
    const CASES: readonly Case[] = [
      ['commit, saved filters', { applyOn: 'commit', saved: true, active: false }, ['menu:bookmark_border']],
      ['commit, saved filters, filtering', { applyOn: 'commit', saved: true, active: true }, ['menu:bookmark_border']],
      ['search, saved filters', { applyOn: 'search', saved: true, active: false }, ['search:search']],
      ['search, saved filters, filtering', { applyOn: 'search', saved: true, active: true }, ['search:search']],
      ['commit alone', { applyOn: 'commit', saved: false, active: false }, []],
      ['commit alone, filtering', { applyOn: 'commit', saved: false, active: true }, ['clear:cleaning_services']],
      ['commit alone, Clear in the box', { applyOn: 'commit', saved: false, clearInBox: true, active: true }, []],
      ['search alone', { applyOn: 'search', saved: false, active: false }, ['search:search']],
      ['search alone, filtering', { applyOn: 'search', saved: false, active: true }, ['clear:close', 'search:search']],
      [
        'search alone, Clear in the box',
        { applyOn: 'search', saved: false, clearInBox: true, active: true },
        ['clear:close', 'search:search'],
      ],
      ['search alone, no Clear', { applyOn: 'search', saved: false, clearable: false, active: true }, ['search:search']],
      ['commit alone, no Clear', { applyOn: 'commit', saved: false, clearable: false, active: true }, []],
    ];
    for (const [name, values, buttons] of CASES) {
      it(name, () => {
        create(next => {
          next.applyOn.set(values.applyOn);
          next.saved.set(values.saved ? new Source() : undefined);
          next.clearable.set(values.clearable ?? true);
          next.active.set(values.active);
          next.canClear.set(values.active);
        });
        host.clearInBox.set(!!values.clearInBox);
        render();
        expect(visible()).toEqual(buttons);
        for (const button of Array.from(block().querySelectorAll<HTMLElement>('button.c-button'))) {
          expect(button.offsetHeight).withContext('32px high').toBe(32);
          expect(button.classList.contains('mat-primary')).toBeTrue();
        }
      });
    }

    it('takes no room in the row when it has no button at all', () => {
      create();
      host.clearInBox.set(true);
      render();
      expect(getComputedStyle(block()).display).toBe('none');
    });

    it('keeps the place of Clear while there is nothing to clear, so the row does not move', () => {
      create(next => next.applyOn.set('search'));
      const width = block().offsetWidth;
      set({ canClear: true });
      expect(block().offsetWidth).toBe(width);
      expect(getComputedStyle(native('search')!).borderTopLeftRadius).toBe('0px');
      set({ canClear: false });
      expect(block().querySelector('.c-joined-start')).toBeNull();
    });

    it('has an arrow only with Search on a touch device (R-003)', () => {
      touch = true;
      create(next => {
        next.applyOn.set('search');
        next.saved.set(new Source());
      });
      expect(visible()).toEqual(['search:search', 'search:keyboard_arrow_down']);
      state.applyOn.set('commit');
      render();
      expect(visible()).toEqual(['menu:bookmark_border']);
    });

    it('names the arrow after Search', () => {
      touch = true;
      create(next => {
        next.applyOn.set('search');
        next.saved.set(new Source());
      });
      const buttons = Array.from(block().querySelectorAll('button.c-button'));
      expect(buttons.map(button => button.getAttribute('data-autoid'))).toEqual([
        'components-button-orders-submit',
        'components-button-orders-submit-menu',
      ]);
    });

    it('gives every button its data-autoid', () => {
      const ids = () => Array.from(block().querySelectorAll('sd-button')).map(button => button.getAttribute('data-autoid'));
      create(next => next.applyOn.set('search'));
      expect(ids()).toEqual(['orders-clear', 'orders-submit']);
      state.saved.set(new Source());
      render();
      expect(ids()).toEqual(['orders-submit']);
      state.applyOn.set('commit');
      render();
      expect(ids()).toEqual(['orders-options']);
    });
  });

  describe('dot and fill (R-012, R-013)', () => {
    for (const applyOn of ['commit', 'search'] as const) {
      it(`${applyOn}: a red dot and a hidden text while filtering`, () => {
        create(next => {
          next.applyOn.set(applyOn);
          next.saved.set(new Source());
        });
        const button = () => native(applyOn === 'search' ? 'search' : 'menu')!;
        expect([dot(), described(button())]).toEqual([false, '']);
        set({ active: true });
        expect([dot(), described(button())]).toEqual([true, t('active')]);
        expect(block().querySelector<HTMLElement>('.sd-button__indicator')!.dataset['color']).toBe('error');
      });
    }

    it('Search is filled while something is not applied, keeps its focus and says so', () => {
      create(next => {
        next.applyOn.set('search');
        next.saved.set(new Source());
        next.active.set(true);
      });
      const button = native('search')!;
      button.focus();
      const look = () => ['c-light', 'c-fill'].filter(name => button.classList.contains(name)).join();
      expect(look()).toBe('c-light');
      set({ pending: true });
      expect(native('search')).toBe(button);
      expect(look()).toBe('c-fill');
      expect(document.activeElement).toBe(button);
      expect(described(button)).toBe(`${t('active')}. ${t('pending')}`);
      expect(button.getAttribute('aria-label')).toBe(t('search'));
      set({ pending: false });
      expect(look()).toBe('c-light');
      expect(described(button)).toBe(t('active'));
    });

    it('says it in the name of Search when only a required field changed: there is no dot then', () => {
      create(next => {
        next.applyOn.set('search');
        next.pending.set(true);
      });
      expect(dot()).toBeFalse();
      expect(native('search')!.getAttribute('aria-label')).toBe(`${t('search')}. ${t('pending')}`);
    });

    it('is locked while a required field is empty', () => {
      create(next => {
        next.applyOn.set('search');
        next.valid.set(false);
      });
      expect(native('search')!.disabled).toBeTrue();
      press(native('search')!);
      expect(state.submit).not.toHaveBeenCalled();
      set({ valid: true });
      press(native('search')!);
      expect(state.submit).toHaveBeenCalledTimes(1);
    });
  });

  describe('menu (R-014)', () => {
    const seed = (...names: string[]) =>
      localStorage.setItem(
        STORAGE,
        JSON.stringify([...names.map(name => ({ id: name, name, query: `q-${name}` })), { id: 'x', name: 'Other shape' }])
      );

    it('commit: a press opens it; Clear and Save are locked until something is filtered', () => {
      seed('A');
      create(next => next.saved.set(new Source()));
      press(native('menu')!);
      expect([item('clear').disabled, item('save').disabled]).toEqual([true, true]);
      expect(document.activeElement).withContext('first item that can be used').toBe(item('apply'));
      set({ active: true, canClear: true });
      expect([item('clear').disabled, item('save').disabled]).toEqual([false, false]);
      item('clear').click();
      render();
      expect(state.clear).toHaveBeenCalledTimes(1);
      expect(menu()).toBeNull();
      expect(document.activeElement).toBe(native('menu'));
    });

    it('Save follows `active`, Clear follows `canClear`', () => {
      create(next => {
        next.saved.set(new Source());
        next.active.set(true);
      });
      press(native('menu')!);
      expect([item('clear').disabled, item('save').disabled]).toEqual([true, false]);
      set({ clearable: false });
      expect(menu()!.querySelector('.c-sf-clear')).toBeNull();
    });

    it('lists the records of the owner, applies the picked one and saves what is on screen after the name was given', async () => {
      seed('A', 'B');
      const source = new Source();
      create(next => {
        next.saved.set(source);
        next.active.set(true);
      });
      press(native('menu')!);
      const rows = Array.from(menu()!.querySelectorAll<HTMLButtonElement>('.c-sf-apply'));
      expect(rows.map(row => row.querySelector('.c-sf-name')!.textContent)).toEqual(['A', 'B']);
      rows[1].click();
      render();
      expect(source.apply).toHaveBeenCalledOnceWith({ id: 'B', name: 'B', query: 'q-B' });

      withInput.and.callFake(() => {
        source.current = 'state=done';
        return Promise.resolve('C');
      });
      press(native('menu')!);
      item('save').click();
      await fixture.whenStable();
      const stored = JSON.parse(localStorage.getItem(STORAGE)!) as Saved[];
      expect(stored.map(({ name, query }) => `${name}=${query}`)).toEqual(['A=q-A', 'B=q-B', 'C=state=done']);
    });

    it('search: a press searches and never opens it; hovering or ↓ does', fakeAsync(() => {
      create(next => {
        next.applyOn.set('search');
        next.saved.set(new Source());
      });
      const button = native('search')!;
      press(button);
      expect(state.submit).toHaveBeenCalledTimes(1);
      expect(menu()).toBeNull();
      hover(button, 'pointerenter');
      tick(250);
      render();
      expect(menu()).not.toBeNull();
      hover(button, 'pointerleave');
      tick(200);
      expect(menu()).toBeNull();
      button.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
      render();
      expect(menu()).not.toBeNull();
      expect(state.submit).toHaveBeenCalledTimes(1);
      flush();
    }));

    it('does not open on hover while the owner edits a value (BND-005)', fakeAsync(() => {
      create(next => next.saved.set(new Source()));
      host.menuOnHover.set(false);
      render();
      hover(native('menu')!, 'pointerenter');
      tick(400);
      expect(menu()).toBeNull();
      host.menuOnHover.set(true);
      render();
      hover(native('menu')!, 'pointerleave');
      hover(native('menu')!, 'pointerenter');
      tick(0);
      expect(menu()).not.toBeNull();
      flush();
    }));
  });

  describe('focus when Clear hides', () => {
    it('goes to Search', async () => {
      create(next => {
        next.applyOn.set('search');
        next.canClear.set(true);
      });
      state.clear.and.callFake(() => state.canClear.set(false));
      press(native('clear')!);
      await fixture.whenStable();
      expect(document.activeElement).toBe(native('search'));
      expect(host.focusLost).not.toHaveBeenCalled();
    });

    it('is handed to the owner without a Search button that can take it, also when Clear ends late', async () => {
      create(next => next.canClear.set(true));
      press(native('clear')!);
      await fixture.whenStable();
      expect(host.focusLost).not.toHaveBeenCalled();
      set({ canClear: false });
      await fixture.whenStable();
      expect(host.focusLost).toHaveBeenCalledTimes(1);
    });

    it('stays where it is when Clear did not have it', async () => {
      create(next => next.canClear.set(true));
      set({ canClear: false });
      await fixture.whenStable();
      expect(host.focusLost).not.toHaveBeenCalled();
    });
  });
});
