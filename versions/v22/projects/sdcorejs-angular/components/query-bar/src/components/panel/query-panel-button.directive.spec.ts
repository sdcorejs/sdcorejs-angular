import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, signal } from '@angular/core';
import { ComponentFixture, fakeAsync, flush, TestBed, tick } from '@angular/core/testing';
import { MatTooltip } from '@angular/material/tooltip';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { SdButton } from '@sdcorejs/angular/components/button';

import { ɵSdQueryPanelDirective } from './query-panel';
import { ɵSdQueryPanelButtonDirective } from './query-panel-button.directive';

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdButton, ɵSdQueryPanelDirective, ɵSdQueryPanelButtonDirective],
  template: `
    @if (shown()) {
      @if (bound()) {
        <sd-button
          autoId="filters"
          [type]="type()"
          prefixIcon="search"
          tooltip="Tìm kiếm"
          [openOnHover]="hover()"
          [disabled]="disabled()"
          [sdQueryPanelButton]="panel"
          [sdQueryPanelButtonHover]="hoverable"
          (click)="run()" />
      } @else {
        <sd-button
          autoId="filters"
          [type]="type()"
          prefixIcon="bookmark_border"
          tooltip="Tuỳ chọn lọc"
          [openOnHover]="hover()"
          [disabled]="disabled()"
          [sdQueryPanelButton]="panel"
          [sdQueryPanelButtonHover]="hoverable" />
      }
    }
    <ng-template sdQueryPanel="menu" #panel="sdQueryPanel" (closed)="closed($event)">
      <div class="sd-query-panel" role="menu">
        <button type="button" role="menuitem" class="first" disabled>Một</button>
        <button type="button" role="menuitem" class="second">Hai</button>
        <button type="button" role="menuitem" class="third">Ba</button>
      </div>
    </ng-template>
    <button type="button" class="elsewhere">Khác</button>
  `,
})
class HostComponent {
  readonly shown = signal(true);
  readonly bound = signal(false);
  readonly hover = signal(false);
  readonly hoverable = signal(true);
  readonly disabled = signal(false);
  readonly type = signal<'light' | 'fill' | 'text'>('light');
  readonly run = jasmine.createSpy('run');
  readonly closed = jasmine.createSpy('closed');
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

// Cùng các ca của button-split-menu.spec.ts: menu là một panel thì nút vẫn phải cư xử y như với sd-button-item.
describe('ɵSdQueryPanelButtonDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  const element = () => fixture.nativeElement.querySelector('sd-button') as HTMLElement;
  const parts = () => Array.from(element().querySelectorAll<HTMLButtonElement>('button.c-button'));
  const main = () => parts()[0];
  const arrow = () => parts()[1] as HTMLButtonElement | undefined;
  const menu = () => document.querySelector<HTMLElement>('.sd-query-panel[role="menu"]');
  const item = (name: string) => menu()!.querySelector<HTMLButtonElement>(`.${name}`)!;
  const attributes = (button: HTMLElement) => ['aria-haspopup', 'aria-expanded', 'aria-controls'].map(name => button.getAttribute(name));
  const render = () => fixture.detectChanges();
  const set = (state: { bound?: boolean; hover?: boolean; hoverable?: boolean }) => {
    for (const [name, value] of Object.entries(state)) host[name as keyof typeof state].set(value);
    render();
  };
  const press = (button: HTMLButtonElement) => {
    button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
    button.focus();
    button.click();
    render();
  };
  const key = (target: HTMLElement, name: string) => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
    render();
  };
  const pointer = (type: 'pointerenter' | 'pointerleave', target?: HTMLElement) => {
    const targets = target ? [target] : type === 'pointerenter' ? [element(), main()] : [main(), element()];
    for (const each of targets) each.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse' }));
    render();
  };

  beforeEach(() => {
    deviceCanHover();
    TestBed.configureTestingModule({ imports: [HostComponent, NoopAnimationsModule] });
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    render();
  });
  afterEach(() => fixture.destroy());

  it('puts the menu state on the real button, not on the sd-button host', () => {
    expect(attributes(main())).toEqual(['menu', 'false', null]);
    expect([element().hasAttribute('aria-haspopup'), element().hasAttribute('tabindex')]).toEqual([false, false]);

    press(main());
    expect(attributes(main())).toEqual(['menu', 'true', menu()!.id]);
    expect(main().getAttribute('aria-label')).toBe('Tuỳ chọn lọc');

    press(main());
    expect(menu()).withContext('a second press closes it').toBeNull();
    expect(attributes(main())).toEqual(['menu', 'false', null]);
    expect(document.activeElement).toBe(main());
  });

  it('opens on every press, faster than the 300ms between two clicks of sd-button', () => {
    for (const open of [true, false, true]) {
      press(main());
      expect(!!menu()).toBe(open);
    }
  });

  it('a press and ↓ enter at the first enabled item, ↑ at the last; Escape gives the focus back', () => {
    press(main());
    expect(document.activeElement).toBe(item('second'));
    key(item('second'), 'Escape');
    expect(menu()).toBeNull();
    expect(document.activeElement).toBe(main());

    key(main(), 'ArrowDown');
    expect(document.activeElement).toBe(item('second'));
    key(item('second'), 'Escape');
    key(main(), 'ArrowUp');
    expect(document.activeElement).toBe(item('third'));
    expect(host.run).not.toHaveBeenCalled();
  });

  it('with (click): the main part runs it, the arrow opens the panel', () => {
    set({ bound: true });
    expect(parts().map(part => part.getAttribute('data-autoid'))).toEqual(['components-button-filters', 'components-button-filters-menu']);
    expect([attributes(main()), attributes(arrow()!)]).toEqual([
      [null, null, null],
      ['menu', 'false', null],
    ]);
    press(main());
    expect(host.run).toHaveBeenCalledTimes(1);
    expect(menu()).toBeNull();

    press(arrow()!);
    expect(attributes(arrow()!)).toEqual(['menu', 'true', menu()!.id]);
    expect(document.activeElement).toBe(item('second'));
    key(item('second'), 'Escape');
    expect(document.activeElement).toBe(arrow()!);

    press(arrow()!);
    press(arrow()!);
    expect(menu()).toBeNull();
    expect(host.run).toHaveBeenCalledTimes(1);
  });

  it('with (click) and openOnHover: waits 200ms, does not take the focus, a press runs (click) and closes the panel', fakeAsync(() => {
    set({ bound: true, hover: true });
    expect(parts().length).toBe(1);
    const elsewhere = fixture.nativeElement.querySelector('.elsewhere') as HTMLButtonElement;
    elsewhere.focus();
    pointer('pointerenter');
    tick(150);
    expect(menu()).toBeNull();
    tick(100);
    render();
    expect(menu()).not.toBeNull();
    expect(attributes(main())).toEqual(['menu', 'true', menu()!.id]);
    expect(document.activeElement).toBe(elsewhere);

    press(main());
    expect(host.run).toHaveBeenCalledTimes(1);
    expect(menu()).toBeNull();
    tick(400);
    expect(menu()).toBeNull();
    pointer('pointerleave');
    pointer('pointerenter');
    tick(250);
    expect(menu()).not.toBeNull();
    flush();
  }));

  it('Escape closes a panel opened by hover without moving the focus', fakeAsync(() => {
    set({ hover: true });
    const elsewhere = fixture.nativeElement.querySelector('.elsewhere') as HTMLButtonElement;
    elsewhere.focus();
    pointer('pointerenter');
    key(elsewhere, 'Escape');
    expect(menu()).toBeNull();
    expect(document.activeElement).toBe(elsewhere);

    pointer('pointerleave');
    pointer('pointerenter');
    key(main(), 'ArrowDown');
    expect(document.activeElement).toBe(item('second'));
    key(item('second'), 'Escape');
    expect(document.activeElement).withContext('the focus was inside').toBe(main());
    flush();
  }));

  it('follows the pointer between the button and the panel, and stays once the focus is inside', fakeAsync(() => {
    set({ hover: true });
    pointer('pointerenter');
    expect(menu()).withContext('no (click): at once').not.toBeNull();
    pointer('pointerleave');
    tick(100);
    pointer('pointerenter', menu()!);
    tick(400);
    expect(menu()).not.toBeNull();
    pointer('pointerleave', menu()!);
    tick(151);
    expect(menu()).withContext('left both').toBeNull();
    expect(host.closed).withContext('the focus did not move').toHaveBeenCalledOnceWith('switch');

    pointer('pointerenter');
    press(main());
    expect(menu()).withContext('the first press keeps it').not.toBeNull();
    expect(document.activeElement).toBe(item('second'));
    pointer('pointerleave');
    tick(400);
    expect(menu()).not.toBeNull();
    press(main());
    expect(menu()).toBeNull();
    flush();
  }));

  it('does not open on hover while sdQueryPanelButtonHover is false; a press still opens it', fakeAsync(() => {
    set({ hover: true, hoverable: false });
    pointer('pointerenter');
    tick(400);
    expect(menu()).toBeNull();
    press(main());
    expect(menu()).not.toBeNull();
    flush();
  }));

  it('hides the tooltip of the button while the panel is open', () => {
    const tooltip = () => fixture.debugElement.query(By.css('sd-button button.c-button')).injector.get(MatTooltip);
    expect(tooltip().disabled).toBeFalse();
    press(main());
    expect(tooltip().disabled).toBeTrue();
  });

  it('keeps the native button and its focus between light and fill, and works on another type', () => {
    const button = main();
    button.focus();
    for (const type of ['fill', 'light'] as const) {
      host.type.set(type);
      render();
      expect(main()).toBe(button);
      expect(document.activeElement).toBe(button);
    }
    host.type.set('text');
    render();
    expect(main()).not.toBe(button);
    expect(attributes(main())).toEqual(['menu', 'false', null]);
    press(main());
    expect(attributes(main())[1]).toBe('true');
  });

  it('closes the panel when the button is disabled or goes away', () => {
    press(main());
    host.disabled.set(true);
    render();
    expect(menu()).toBeNull();
    host.disabled.set(false);
    render();
    press(main());
    host.shown.set(false);
    render();
    expect(menu()).toBeNull();
  });
});
