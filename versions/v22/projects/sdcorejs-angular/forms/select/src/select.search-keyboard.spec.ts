import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { SdSearchReq } from '@sdcorejs/angular/forms/models';
import { SdSelectFooterActionDirective } from './select-footer-action.directive';
import { SdSelect } from './select.component';

// #220, #228: the keyboard in the search box of the panel. Real timers: the box takes focus 100ms after the panel opens
// and CDK virtual scroll measures the DOM.

const ITEMS = Array.from({ length: 30 }, (_, i) => ({ id: `id-${i}`, name: `Item ${i}`, disabled: i === 20 }));

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdSelect, SdSelectFooterActionDirective],
  template: `<sd-select
    [items]="items"
    valueField="id"
    displayField="name"
    disabledField="disabled"
    [multiple]="multiple"
    [showSelectAll]="showSelectAll"
    [virtualScroll]="virtual"
    [(model)]="model">
    @if (footer) {
      <ng-template sdSelectFooterAction when="always"><button type="button" class="footer-button">Add</button></ng-template>
    }
  </sd-select>`,
})
class Host {
  readonly select = viewChild.required(SdSelect);
  items: any = ITEMS;
  multiple = false;
  virtual = false;
  showSelectAll = false;
  footer = false;
  model: any = null;
}

const KEY_CODES: Record<string, number> = {
  ArrowDown: 40,
  ArrowUp: 38,
  PageDown: 34,
  PageUp: 33,
  Home: 36,
  End: 35,
  Enter: 13,
  Escape: 27,
  Tab: 9,
  ' ': 32,
};

function press(target: Element, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, composed: true, ...init });
  Object.defineProperty(event, 'keyCode', { get: () => KEY_CODES[key] ?? key.toUpperCase().charCodeAt(0) });
  target.dispatchEvent(event);
  return event;
}

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
const search = () => document.querySelector<HTMLInputElement>('input.c-search-input')!;
const active = () => document.getElementById(search()?.getAttribute('aria-activedescendant') ?? '-')?.textContent?.trim() ?? '';

describe('SdSelect search box keyboard', () => {
  let fixture: ComponentFixture<Host>;
  const host = () => fixture.componentInstance;
  const select = () => host().select() as SdSelect<any>;
  const trigger = () => fixture.nativeElement.querySelector('mat-select') as HTMLElement;
  const isOpen = () => !!select().selectRef()?.panelOpen;

  async function settle(ms = 30): Promise<void> {
    fixture.detectChanges();
    await wait(ms);
    fixture.detectChanges();
  }

  async function open(options: Partial<Host> = {}): Promise<void> {
    fixture = TestBed.createComponent(Host);
    Object.assign(host(), options);
    await settle();
    select().open();
    await settle(160);
    expect(document.activeElement).withContext('the search box takes the focus').toBe(search());
  }

  async function type(text: string): Promise<void> {
    search().value = text;
    search().dispatchEvent(new Event('input', { bubbles: true }));
    await settle(60);
    await settle(60);
  }

  beforeEach(() => TestBed.configureTestingModule({ imports: [Host, NoopAnimationsModule] }));
  afterEach(() => {
    select().selectRef()?.close();
    fixture.destroy();
  });

  for (const virtual of [false, true]) {
    for (const multiple of [false, true]) {
      describe(`virtualScroll=${virtual}, multiple=${multiple}`, () => {
        const mode = { virtual, multiple };
        const chosen = (id: string) => (multiple ? [id] : id);

        it('leaves the characters to the search box, also when the panel sits inside the trigger (#220)', async () => {
          await open(mode);
          // why: from Material 21 the panel is a popover inside the trigger. Moving the pane there gives v19 the same event path.
          trigger().appendChild(search().closest('.cdk-overlay-pane')!);
          search().focus();
          for (const key of ['6', '.', '1', ' ', 'a']) expect(press(search(), key).defaultPrevented).withContext(key).toBeFalse();
          expect(isOpen()).toBeTrue();
          expect(host().model).toBeNull();
        });

        it('moves through the rows with the arrows and chooses with Enter', async () => {
          await open(mode);
          await type('item');
          expect(active()).toBe('Item 0');
          expect(press(search(), 'ArrowDown').defaultPrevented).toBeTrue();
          press(search(), 'ArrowDown');
          press(search(), 'ArrowUp');
          await settle();
          expect(active()).toBe('Item 1');

          expect(press(search(), 'Enter').defaultPrevented).toBeTrue();
          await settle(60);
          expect(host().model).toEqual(chosen('id-1'));
          expect(isOpen()).toBe(multiple);
          expect(document.activeElement).toBe(multiple ? search() : trigger());
        });

        it('starts from the first result after typing, past a selected row that is only pinned', async () => {
          await open({ ...mode, model: chosen('id-3') });
          await type('Item 27');
          expect(active()).toBe('Item 27');
          press(search(), 'Enter');
          await settle(60);
          expect(host().model).toEqual(multiple ? ['id-3', 'id-27'] : 'id-27');
        });

        it('chooses nothing when no row matches or the matching row is disabled', async () => {
          await open(mode);
          await type('nothing like this');
          expect(press(search(), 'Enter').defaultPrevented).toBeTrue();
          await type('Item 20');
          press(search(), 'Enter');
          await settle(60);
          expect(host().model).toBeNull();
          expect(isOpen()).toBeTrue();
        });

        it('leaves Enter, the arrows and Escape to an input method that is composing', async () => {
          await open(mode);
          await type('item');
          for (const key of ['Enter', 'ArrowDown', 'Escape']) {
            expect(press(search(), key, { isComposing: true }).defaultPrevented)
              .withContext(key)
              .toBeFalse();
          }
          await settle(60);
          expect(active()).toBe('Item 0');
          expect(host().model).toBeNull();
          expect(isOpen()).toBeTrue();
        });

        it('closes with Escape, keeps the value and hides the key from the dialog around it', async () => {
          await open({ ...mode, model: chosen('id-3') });
          await type('27');
          const outside = jasmine.createSpy('document keydown');
          document.addEventListener('keydown', outside);
          press(search(), 'Escape');
          document.removeEventListener('keydown', outside);
          await settle(60);
          expect(isOpen()).toBeFalse();
          expect(outside).not.toHaveBeenCalled();
          expect(document.activeElement).toBe(trigger());
          expect(host().model).toEqual(chosen('id-3'));
        });

        for (const shiftKey of [false, true]) {
          it(`closes with ${shiftKey ? 'Shift+Tab' : 'Tab'} and lets the browser move on from the trigger`, async () => {
            await open({ ...mode, model: chosen('id-3') });
            await type('27');
            const event = press(search(), 'Tab', { shiftKey });
            expect(event.defaultPrevented).toBeFalse();
            expect(document.activeElement).toBe(trigger());
            await settle(60);
            expect(isOpen()).toBeFalse();
            expect(host().model).toEqual(chosen('id-3'));
          });
        }

        it('reaches a footer action with Tab, and its keys do not choose a row', async () => {
          await open({ ...mode, footer: true });
          await type('item');
          expect(press(search(), 'Tab').defaultPrevented).toBeTrue();
          const button = document.querySelector<HTMLButtonElement>('.footer-button')!;
          expect(document.activeElement).toBe(button);
          expect(press(button, 'Enter').defaultPrevented).toBeFalse();
          press(button, 'Tab');
          await settle(60);
          expect(isOpen()).toBeFalse();
          expect(host().model).toBeNull();
        });
      });
    }

    it(`closes from the "Select all" row with Escape and Tab (virtualScroll=${virtual})`, async () => {
      for (const key of ['Escape', 'Tab']) {
        await open({ virtual, multiple: true, showSelectAll: true });
        press(search(), 'Tab');
        const row = document.querySelector<HTMLElement>('.sd-select-all-row')!;
        expect(document.activeElement).withContext('Tab reaches the row from the search box').toBe(row);
        press(row, key);
        await settle(60);
        expect(isOpen()).withContext(key).toBeFalse();
        expect(document.activeElement).withContext(key).toBe(trigger());
        if (key === 'Escape') fixture.destroy();
      }
    });
  }

  it('keeps Home and End for the caret in a list that is not virtual', async () => {
    await open();
    await type('item');
    expect(press(search(), 'Home').defaultPrevented).toBeFalse();
    expect(press(search(), 'End').defaultPrevented).toBeFalse();
    expect(active()).toBe('Item 0');
  });

  it('shows the active row below the sticky search box when moving up', async () => {
    await open();
    await type('item');
    press(search(), 'PageDown');
    press(search(), 'PageDown');
    for (let i = 0; i < 14; i++) press(search(), 'ArrowUp');
    await settle();
    const row = document.getElementById(search().getAttribute('aria-activedescendant')!)!.getBoundingClientRect();
    expect(row.top).toBeGreaterThanOrEqual(document.querySelector('.c-filter-input-container')!.getBoundingClientRect().bottom - 1);
  });

  it('does not choose a row of the previous search while the server answers', async () => {
    let answer!: (items: unknown[]) => void;
    const items = (req: SdSearchReq) =>
      req.type === 'SEARCH' && req.searchText === 'late' ? new Promise<unknown[]>(resolve => (answer = resolve)) : Promise.resolve(ITEMS);
    await open({ items });
    await settle(400);
    await type('late');
    press(search(), 'Enter');
    await settle(400);
    expect(host().model).toBeNull();
    answer([{ id: 'late', name: 'Found by code' }]);
    await settle(60);
    await settle();
    expect(active()).toBe('Found by code');
    press(search(), 'Enter');
    await settle(60);
    expect(host().model).toBe('late');
  });
});

describe('SdSelect labels instead of internal values (#221)', () => {
  const ID = '7c0fbe52-4b1b-4a8e-9a4f-5a53a0f3c111';

  async function create(options: Partial<Host>) {
    const fixture = TestBed.configureTestingModule({ imports: [Host, NoopAnimationsModule] }).createComponent(Host);
    Object.assign(fixture.componentInstance, options);
    fixture.detectChanges();
    // why: a list from a loader waits for the 500ms search debounce; MatSelect selects the option only after it is rendered.
    await wait(typeof fixture.componentInstance.items === 'function' ? 560 : 20);
    for (let round = 0; round < 3; round++) {
      fixture.detectChanges();
      await wait(20);
    }
    return { fixture, select: fixture.componentInstance.select() as SdSelect<any> };
  }

  for (const virtual of [false, true]) {
    it(`shows only the label in the tooltip of a single select (virtualScroll=${virtual})`, async () => {
      const { select } = await create({ virtual, items: [{ id: ID, name: 'Kilogram' }], model: ID });
      expect(select.tooltip()).toBe('• Kilogram');
    });

    it(`says that a value the server does not know was not found, and keeps the model (virtualScroll=${virtual})`, async () => {
      const { fixture, select } = await create({ virtual, items: () => Promise.resolve([]), model: ID });
      const field = fixture.nativeElement.querySelector('mat-select') as HTMLElement;
      expect(fixture.nativeElement.querySelector('mat-select-trigger').textContent.trim()).toBe('Không tìm thấy');
      expect(select.tooltip()).not.toContain(ID);
      expect(field.getAttribute('data-value')).toContain(ID);
      expect(fixture.componentInstance.model).toBe(ID);
    });

    it(`shows no label while the value is still loading (virtualScroll=${virtual})`, async () => {
      const { select } = await create({ virtual, items: () => new Promise(() => undefined), model: ID });
      expect(select.display()).toBe('');
      expect(select.loading()).toBeTrue();
    });
  }

  it('adds the value to the tooltip on request, and always when the value is the label', async () => {
    const { fixture, select } = await create({ items: [{ id: ID, name: 'Kilogram' }], model: ID });
    expect(select.showTooltipValue()).toBeFalse();
    fixture.destroy();
    TestBed.resetTestingModule();

    const single = TestBed.configureTestingModule({ imports: [SdSelect, NoopAnimationsModule] }).createComponent(SdSelect);
    single.componentRef.setInput('items', [{ id: 'KG', name: 'Kilogram' }]);
    single.componentRef.setInput('valueField', 'id');
    single.componentRef.setInput('displayField', 'name');
    single.componentRef.setInput('model', 'KG');
    single.componentRef.setInput('showTooltipValue', true);
    single.detectChanges();
    await wait(60);
    expect(single.componentInstance.tooltip()).toBe('• KG - Kilogram');
    single.componentRef.setInput('showTooltipValue', false);
    single.componentRef.setInput('displayField', 'id');
    single.detectChanges();
    await wait(60);
    expect(single.componentInstance.tooltip()).toBe('• KG - KG');
  });
});
