import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, signal, viewChild } from '@angular/core';
import { outputToObservable } from '@angular/core/rxjs-interop';
import { ComponentFixture, TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { MatTooltip } from '@angular/material/tooltip';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdButton, SdButtonItem } from '../index';

/** `(hover: none)` of the device; every other query keeps the real answer. */
class FakeHover {
  readonly #listeners = new Set<(event: MediaQueryListEvent) => void>();
  none = false;

  install(): void {
    const real = window.matchMedia.bind(window);
    spyOn(window, 'matchMedia').and.callFake((query: string) => (query === '(hover: none)' ? this.#list(query) : real(query)));
  }

  set(none: boolean): void {
    this.none = none;
    for (const listener of this.#listeners) listener({ matches: none } as MediaQueryListEvent);
  }

  #list(media: string): MediaQueryList {
    const listeners = this.#listeners;
    const matches = () => this.none;
    return {
      media,
      get matches() {
        return matches();
      },
      addEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) => listeners.delete(listener),
    } as unknown as MediaQueryList;
  }
}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdButton, SdButtonItem],
  template: `<form (submit)="submit($event)">
    @if (bound()) {
      <sd-button
        autoId="save"
        [title]="title()"
        [tooltip]="tooltip()"
        prefixIcon="save"
        [htmlType]="htmlType()"
        [openOnHover]="hover()"
        [disabled]="disabled()"
        [loading]="loading()"
        [type]="type()"
        [indicator]="indicator()"
        indicatorLabel="Đang có bộ lọc"
        (click)="run($event)">
        @if (items()) {
          <sd-button-item (click)="pick('a')">A</sd-button-item>
          <sd-button-item (click)="pick('b')">B</sd-button-item>
        }
      </sd-button>
    } @else {
      <sd-button
        autoId="save"
        [title]="title()"
        [tooltip]="tooltip()"
        prefixIcon="save"
        [htmlType]="htmlType()"
        [openOnHover]="hover()"
        [disabled]="disabled()"
        [loading]="loading()"
        [type]="type()">
        @if (items()) {
          <sd-button-item (click)="pick('a')">A</sd-button-item>
          <sd-button-item (click)="pick('b')">B</sd-button-item>
        }
      </sd-button>
    }
  </form>`,
})
class Host {
  readonly button = viewChild.required(SdButton);
  readonly bound = signal(true);
  readonly items = signal(true);
  readonly hover = signal(false);
  readonly disabled = signal(false);
  readonly loading = signal(false);
  readonly title = signal<string | undefined>('Lưu');
  readonly tooltip = signal<string | undefined>(undefined);
  readonly htmlType = signal<'button' | 'submit'>('button');
  readonly type = signal<'fill' | 'light' | 'outline' | 'text'>('light');
  readonly indicator = signal(false);
  readonly run = jasmine.createSpy('run');
  readonly pick = jasmine.createSpy('pick');
  readonly outside = jasmine.createSpy('outside');
  readonly submit = jasmine.createSpy('submit').and.callFake((event: Event) => event.preventDefault());
}

describe('SdButton with a menu and a (click)', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  let device: FakeHover;
  const element = () => fixture.nativeElement.querySelector('sd-button') as HTMLElement;
  const parts = () => Array.from(element().querySelectorAll<HTMLButtonElement>('button.c-button'));
  const main = () => parts()[0];
  const arrow = () => parts()[1] as HTMLButtonElement | undefined;
  const menu = () => document.querySelector<HTMLElement>('.sd-action-popover[role="menu"]');
  const rows = () => Array.from(menu()!.querySelectorAll<HTMLButtonElement>('.sd-action-item'));
  const render = () => fixture.detectChanges();
  const key = (target: HTMLElement, name: string) => {
    const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    render();
    return event;
  };
  const press = (target: HTMLElement) => {
    target.click();
    render();
  };
  const pointer = (type: 'pointerenter' | 'pointerleave', pointerType = 'mouse') => {
    for (const target of type === 'pointerenter' ? [element(), main()] : [main(), element()])
      target.dispatchEvent(new PointerEvent(type, { pointerType }));
    render();
  };
  const described = (button: HTMLElement) =>
    (button.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .filter(Boolean)
      .map(id => document.getElementById(id)?.textContent?.trim());
  const t = (name: string, params?: Record<string, string>) => TestBed.inject(I18nService).t(name, params);

  beforeEach(() => {
    device = new FakeHover();
    device.install();
    TestBed.configureTestingModule({ imports: [Host, NoopAnimationsModule] });
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    render();
    fixture.nativeElement.querySelector('form').addEventListener('click', host.outside);
  });
  afterEach(() => fixture.destroy());

  describe('where the arrow is (R-001, R-002, R-003)', () => {
    const CASES: readonly [bound: boolean, hover: boolean, touch: boolean, arrow: boolean][] = [
      [false, false, false, false],
      [false, false, true, false],
      [false, true, false, false],
      [false, true, true, false],
      [true, false, false, true],
      [true, false, true, true],
      [true, true, false, false],
      [true, true, true, true],
    ];
    for (const [bound, hover, touch, expected] of CASES) {
      it(`${bound ? 'with' : 'without'} (click), openOnHover ${hover}, ${touch ? 'touch' : 'mouse'}: ${expected ? 'arrow' : 'no arrow'}`, () => {
        host.bound.set(bound);
        host.hover.set(hover);
        device.set(touch);
        render();
        expect(parts().length).toBe(expected ? 2 : 1);
        // expand_more stays inside a labelled button that only opens its menu.
        expect(!!main().querySelector('.c-action-indicator')).toBe(!bound);
        const owner = expected ? arrow()! : main();
        expect(owner.getAttribute('aria-haspopup')).toBe('menu');
        expect(owner.getAttribute('aria-expanded')).toBe('false');
        if (expected) {
          expect(arrow()!.textContent).toContain('keyboard_arrow_down');
          expect(['aria-haspopup', 'aria-expanded', 'aria-controls'].some(name => main().hasAttribute(name))).toBeFalse();
        }
      });
    }

    it('has no arrow without items', () => {
      host.items.set(false);
      render();
      expect(parts().length).toBe(1);
      press(main());
      expect(host.run).toHaveBeenCalledTimes(1);
    });

    it('counts every way of listening to click, and stops counting when the listener goes away', () => {
      host.bound.set(false);
      render();
      const button = host.button();
      const heard = jasmine.createSpy('heard');
      const subscription = button.click.subscribe(heard);
      render();
      expect(parts().length).withContext('subscribe()').toBe(2);
      subscription.unsubscribe();
      subscription.unsubscribe();
      render();
      expect(parts().length).toBe(1);

      const stream = outputToObservable(button.click).subscribe(heard);
      render();
      expect(parts().length).withContext('outputToObservable()').toBe(2);
      const event = new Event('click');
      button.click.emit(event);
      expect(heard).toHaveBeenCalledOnceWith(event);
      stream.unsubscribe();
      render();
      expect(parts().length).toBe(1);
    });
  });

  describe('main part and arrow (AC-002)', () => {
    beforeEach(() => {
      host.htmlType.set('submit');
      render();
    });

    it('the main part runs (click) once, submits and opens nothing', () => {
      expect(parts().map(part => part.type)).toEqual(['submit', 'button']);
      press(main());
      expect(host.run).toHaveBeenCalledTimes(1);
      expect(host.run.calls.mostRecent().args[0]).toBeInstanceOf(Event);
      expect(host.submit).toHaveBeenCalledTimes(1);
      expect(host.outside).withContext('the native click stays inside').not.toHaveBeenCalled();
      expect(menu()).toBeNull();
    });

    it('the arrow toggles the menu and neither clicks, submits nor bubbles', () => {
      press(arrow()!);
      expect(menu()).not.toBeNull();
      expect(document.activeElement).toBe(rows()[0]);
      expect([arrow()!.getAttribute('aria-expanded'), arrow()!.getAttribute('aria-controls')]).toEqual(['true', menu()!.id]);
      press(arrow()!);
      expect(menu()).toBeNull();
      expect(document.activeElement).toBe(arrow()!);
      press(arrow()!);
      expect(menu()).withContext('the 300ms limit is for (click) only').not.toBeNull();
      press(rows()[1]);
      expect(host.pick).toHaveBeenCalledOnceWith('b');
      expect(menu()).toBeNull();
      expect([host.run, host.submit, host.outside].map(spy => spy.calls.count())).toEqual([0, 0, 0]);
    });

    it('pressing the main part closes a menu opened by the arrow', () => {
      press(arrow()!);
      press(main());
      expect(menu()).toBeNull();
      expect(host.run).toHaveBeenCalledTimes(1);
    });

    it('a menu button without (click) never submits', () => {
      host.bound.set(false);
      render();
      expect(main().type).toBe('button');
      press(main());
      expect(menu()).not.toBeNull();
      expect(host.submit).not.toHaveBeenCalled();
    });

    for (const state of ['disabled', 'loading'] as const) {
      it(`${state} locks both parts and closes the menu`, () => {
        press(arrow()!);
        host[state].set(true);
        render();
        expect(menu()).toBeNull();
        for (const part of parts()) {
          press(part);
          key(part, 'ArrowDown');
        }
        expect(menu()).toBeNull();
        expect([host.run, host.submit, host.outside].map(spy => spy.calls.count())).toEqual([0, 0, 0]);
        if (state === 'disabled') expect(parts().every(part => part.disabled)).toBeTrue();
      });
    }

    it('joins the two parts and keeps the footprint of the main part', () => {
      // The theme is not loaded here: give both button generations of Material their pill shape.
      for (const name of ['--mdc-filled-button-container-shape', '--mat-button-filled-container-shape'])
        element().style.setProperty(name, '16px');
      const width = main().offsetWidth;
      const [left, right] = parts().map(part => part.getBoundingClientRect());
      expect([left.height, right.height]).toEqual([32, 32]);
      expect(right.left - left.right).toBeLessThanOrEqual(1);
      expect(right.width).toBeCloseTo(26, 0);
      const radius = (part: HTMLElement) => {
        const style = getComputedStyle(part);
        return [style.borderTopLeftRadius, style.borderTopRightRadius].map(value => parseFloat(value) > 0);
      };
      expect(parts().map(radius)).toEqual([
        [true, false],
        [false, true],
      ]);
      host.hover.set(true);
      render();
      expect(main().offsetWidth).toBe(width);
      expect(radius(main())).toEqual([true, true]);
    });

    it('names the arrow and its data-autoid after the button', () => {
      expect(arrow()!.getAttribute('aria-label')).toBe(t('core.component.button.menu-of', { label: 'Lưu' }));
      expect(parts().map(part => part.getAttribute('data-autoid'))).toEqual(['components-button-save', 'components-button-save-menu']);
      host.title.set(undefined);
      render();
      expect(arrow()!.getAttribute('aria-label')).toBe(t('core.component.button.menu'));
      host.tooltip.set('Lưu đơn');
      render();
      expect(arrow()!.getAttribute('aria-label')).toBe(t('core.component.button.menu-of', { label: 'Lưu đơn' }));
    });
  });

  describe('opening on hover (AC-001, AC-003)', () => {
    beforeEach(() => {
      host.hover.set(true);
      render();
    });

    it('with (click): waits 200ms, a press runs (click), closes the menu and keeps it closed until the pointer comes back', fakeAsync(() => {
      pointer('pointerenter');
      tick(60);
      expect(menu()).toBeNull();
      pointer('pointerleave');
      tick(400);
      expect(menu()).withContext('passing by').toBeNull();

      pointer('pointerenter');
      tick(250);
      render();
      expect(menu()).not.toBeNull();
      expect(main().getAttribute('aria-expanded')).toBe('true');
      press(main());
      expect(host.run).toHaveBeenCalledTimes(1);
      expect(menu()).toBeNull();
      // A button that was disabled for a moment gets pointerenter again although the pointer never left.
      main().dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
      main().dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
      tick(400);
      expect(menu()).withContext('the pointer is still on the button').toBeNull();

      pointer('pointerleave');
      pointer('pointerenter');
      tick(250);
      expect(menu()).not.toBeNull();
      pointer('pointerleave');
      tick(151);
      expect(menu()).toBeNull();
      flush();
    }));

    it('with (click): a press before the menu opens cancels it', fakeAsync(() => {
      pointer('pointerenter');
      tick(100);
      press(main());
      tick(400);
      expect(host.run).toHaveBeenCalledTimes(1);
      expect(menu()).toBeNull();
      flush();
    }));

    it('with (click) on a touch device: the arrow opens the menu, hover does not', fakeAsync(() => {
      device.set(true);
      render();
      pointer('pointerenter', 'touch');
      pointer('pointerenter');
      tick(400);
      expect(menu()).toBeNull();
      press(arrow()!);
      expect(menu()).not.toBeNull();
      expect(host.run).not.toHaveBeenCalled();
      device.set(false);
      render();
      expect(menu()).withContext('the part that opened it is gone').toBeNull();
      flush();
    }));

    it('without (click): opens at once; the first press keeps it open, the second closes it', fakeAsync(() => {
      host.bound.set(false);
      render();
      pointer('pointerenter');
      expect(menu()).not.toBeNull();
      press(main());
      expect(menu()).withContext('first press').not.toBeNull();
      pointer('pointerleave');
      tick(400);
      expect(menu()).withContext('kept open by the press').not.toBeNull();
      press(main());
      expect(menu()).withContext('second press').toBeNull();
      flush();
    }));

    it('keeps the focus where it is while the menu follows the pointer', fakeAsync(() => {
      main().focus();
      pointer('pointerenter');
      tick(200);
      expect(menu()).not.toBeNull();
      expect(document.activeElement).toBe(main());
      pointer('pointerleave');
      tick(100);
      menu()!.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
      tick(400);
      expect(menu()).withContext('pointer in the menu').not.toBeNull();
      rows()[0].focus();
      menu()!.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
      tick(400);
      expect(menu()).withContext('focus in the menu').not.toBeNull();
      key(rows()[0], 'Escape');
      expect(menu()).toBeNull();
      flush();
    }));

    it('drops a pending opening when the button locks, loses its items or goes away', fakeAsync(() => {
      for (const block of [() => host.disabled.set(true), () => host.items.set(false), () => host.hover.set(false)]) {
        pointer('pointerenter');
        tick(100);
        block();
        render();
        tick(400);
        expect(menu()).toBeNull();
        host.disabled.set(false);
        host.items.set(true);
        host.hover.set(true);
        render();
        pointer('pointerleave');
      }
      pointer('pointerenter');
      fixture.destroy();
      tick(400);
      expect(menu()).toBeNull();
    }));
  });

  describe('keyboard and screen reader (R-005, AC-004)', () => {
    for (const bound of [true, false]) {
      for (const hover of [true, false]) {
        it(`${bound ? 'with' : 'without'} (click), openOnHover ${hover}: arrow keys open, Escape returns to the part that opened`, () => {
          host.bound.set(bound);
          host.hover.set(hover);
          render();
          for (const part of parts()) {
            part.focus();
            expect(key(part, 'ArrowDown').defaultPrevented).toBeTrue();
            expect(document.activeElement).toBe(rows()[0]);
            key(rows()[0], 'Escape');
            expect(menu()).toBeNull();
            expect(document.activeElement).toBe(part);
            key(part, 'ArrowUp');
            expect(document.activeElement).toBe(rows()[1]);
            key(rows()[1], 'Escape');
          }
          // Enter and Space reach a <button> as a click.
          press(main());
          expect(host.run).toHaveBeenCalledTimes(bound ? 1 : 0);
          expect(!!menu()).toBe(!bound);
          if (!bound) expect(document.activeElement).toBe(rows()[0]);
        });

        it(`${bound ? 'with' : 'without'} (click), openOnHover ${hover}: says that ↓ opens the menu only without an arrow`, () => {
          host.bound.set(bound);
          host.hover.set(hover);
          render();
          const split = bound && !hover;
          expect(described(main())).toEqual(split ? [] : [t('core.component.button.menu-hint')]);
          if (split) expect(described(arrow()!)).toEqual([]);
        });
      }
    }

    it('reads the indicator and the menu hint, and drops both when there is nothing to say', () => {
      host.hover.set(true);
      host.indicator.set(true);
      render();
      expect(described(main())).toEqual(['Đang có bộ lọc', t('core.component.button.menu-hint')]);
      host.items.set(false);
      render();
      expect(described(main())).toEqual(['Đang có bộ lọc']);
      host.indicator.set(false);
      render();
      expect(main().hasAttribute('aria-describedby')).toBeFalse();
    });

    it('hides its tooltip while the menu is open', () => {
      host.tooltip.set('Lưu đơn');
      render();
      const tooltip = () => fixture.debugElement.query(By.css('sd-button button.c-button')).injector.get(MatTooltip);
      expect([tooltip().message, tooltip().disabled]).toEqual(['Lưu đơn', false]);
      press(arrow()!);
      expect(tooltip().disabled).toBeTrue();
      press(arrow()!);
      expect(tooltip().disabled).toBeFalse();
    });

    it('keeps the native button and its focus between light and fill', () => {
      const button = main();
      button.focus();
      for (const type of ['fill', 'light', 'fill'] as const) {
        host.type.set(type);
        render();
        expect(main()).toBe(button);
        expect(document.activeElement).toBe(button);
        expect(parts().map(part => [part.classList.contains('c-fill'), part.classList.contains('c-light')])).toEqual([
          [type === 'fill', type === 'light'],
          [type === 'fill', type === 'light'],
        ]);
      }
      for (const type of ['outline', 'text'] as const) {
        host.type.set(type);
        render();
        expect(parts().map(part => part.classList.contains(`c-${type}`))).toEqual([true, true]);
        press(arrow()!);
        expect(menu()).not.toBeNull();
        press(arrow()!);
      }
    });
  });
});
