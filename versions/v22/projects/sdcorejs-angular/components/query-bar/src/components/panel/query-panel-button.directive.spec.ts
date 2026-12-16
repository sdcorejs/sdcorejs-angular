import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SdButton } from '@sdcorejs/angular/components/button';

import { ɵSdQueryPanelDirective } from './query-panel';
import { ɵSdQueryPanelButtonDirective } from './query-panel-button.directive';

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdButton, ɵSdQueryPanelDirective, ɵSdQueryPanelButtonDirective],
  template: `
    @if (shown()) {
      <sd-button [type]="type()" prefixIcon="keyboard_arrow_down" tooltip="Tuỳ chọn lọc" [sdQueryPanelButton]="panel"></sd-button>
    }
    <ng-template sdQueryPanel="menu" #panel="sdQueryPanel">
      <div class="sd-query-panel" role="menu">
        <button type="button" role="menuitem" class="first" disabled>Một</button>
        <button type="button" role="menuitem" class="second">Hai</button>
      </div>
    </ng-template>
    <button type="button" class="elsewhere">Khác</button>
  `,
})
class HostComponent {
  readonly shown = signal(true);
  readonly type = signal<'light' | 'text'>('light');
}

describe('ɵSdQueryPanelButtonDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  const trigger = () => fixture.nativeElement.querySelector('sd-button button.c-button') as HTMLButtonElement;
  const menu = () => document.querySelector<HTMLElement>('.sd-query-panel[role="menu"]');
  const attributes = () => ['aria-haspopup', 'aria-expanded', 'aria-controls'].map(name => trigger().getAttribute(name));
  const render = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
  };
  /** Chuột thật có pointerdown đi trước click; Enter và Space trên <button> chỉ phát click. */
  const press = async (pointer: boolean) => {
    if (pointer) trigger().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    trigger().focus();
    trigger().click();
    await render();
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [HostComponent] });
    fixture = TestBed.createComponent(HostComponent);
    await render();
  });
  afterEach(() => fixture.destroy());

  it('puts the menu state on the real button, not on the sd-button host', async () => {
    expect(attributes()).toEqual(['menu', 'false', null]);
    const host = fixture.nativeElement.querySelector('sd-button') as HTMLElement;
    expect([host.hasAttribute('aria-haspopup'), host.hasAttribute('tabindex')]).toEqual([false, false]);

    await press(true);
    expect(attributes()).toEqual(['menu', 'true', menu()!.id]);
    expect(trigger().getAttribute('aria-label')).toBe('Tuỳ chọn lọc');

    await press(true);
    expect(menu()).withContext('a second press closes it').toBeNull();
    expect(attributes()).toEqual(['menu', 'false', null]);
  });

  it('opens on every press, faster than the 300ms between two clicks of sd-button', async () => {
    for (const open of [true, false, true]) {
      await press(true);
      expect(!!menu()).toBe(open);
    }
  });

  it('the keyboard enters at the first enabled item, the mouse at the menu; Escape gives the focus back', async () => {
    await press(false);
    expect(document.activeElement).toBe(menu()!.querySelector('.second'));
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await render();
    expect(menu()).toBeNull();
    expect(document.activeElement).toBe(trigger());

    await press(true);
    expect(document.activeElement).toBe(menu());
  });

  it('follows the button when sd-button draws another one', async () => {
    const previous = trigger();
    fixture.componentInstance.type.set('text');
    await render();
    expect(trigger()).not.toBe(previous);
    expect(attributes()).toEqual(['menu', 'false', null]);
    await press(true);
    expect(attributes()[1]).toBe('true');
  });

  it('closes the menu when the button goes away', async () => {
    await press(true);
    fixture.componentInstance.shown.set(false);
    await render();
    expect(menu()).toBeNull();
  });
});
