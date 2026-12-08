import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, NgZone, signal } from '@angular/core';
import { TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { FakeResizeObserver } from '../../../testing/schedule-testing';
import { SdMapPanel } from './map-panel.component';
import type { SdMapPanelItem, SdMapPanelSelectEvent } from './map-panel.model';
import {
  SdMapPanelDetailTemplateDirective,
  SdMapPanelEmptyTemplateDirective,
  SdMapPanelItemTemplateDirective,
} from './map-panel.templates';
import { FakeMapAdapter, SAMPLE_LAYERS, type Unit, createMapPanel, key, sampleItems } from './map-panel.testing';

const text = (element: Element | null | undefined): string => (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
const FRAME = 16;

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  styles: [':host { display: block; width: 1200px; height: 560px; }'],
  imports: [SdMapPanel, SdMapPanelItemTemplateDirective, SdMapPanelDetailTemplateDirective, SdMapPanelEmptyTemplateDirective],
  template: `
    <sd-map-panel [items]="items()" [adapter]="adapter" [staleAfter]="600000" [(selectedId)]="selected" autoId="fleet" ariaLabel="Đội xe">
      <input sdMapPanelToolbar aria-label="Lọc" />
      <ng-template [sdMapPanelItemTemplate]="items()" let-item let-selected="selected" let-stale="stale" let-hasPosition="hasPosition">
        <span class="custom-item" [attr.data-selected]="selected" [attr.data-stale]="stale" [attr.data-has-position]="hasPosition">{{
          item.data.code
        }}</span>
      </ng-template>
      <ng-template [sdMapPanelDetailTemplate]="items()" let-item let-close="close">
        <p class="custom-detail">{{ item.data.code }}</p>
        <button type="button" class="custom-close" (click)="close()">Đóng thẻ</button>
      </ng-template>
      <ng-template sdMapPanelEmptyTemplate><p class="custom-empty">Không có xe</p></ng-template>
    </sd-map-panel>
  `,
})
class TemplateHost {
  readonly adapter = new FakeMapAdapter();
  readonly items = signal<readonly SdMapPanelItem<Unit>[]>(sampleItems());
  readonly selected = signal<string | null>(null);
}

describe('SdMapPanel · selection, data and templates', () => {
  let restore: () => void = () => undefined;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideNoopAnimations()] });
    restore = FakeResizeObserver.install();
  });
  afterEach(() => restore());

  it('[MP-C-03] hover and focus highlight the marker, leaving and blur clear it', fakeAsync(() => {
    const adapter = new FakeMapAdapter();
    const panel = createMapPanel({ items: sampleItems(), adapter });
    panel.settle();
    const option = panel.option('02')!;

    option.dispatchEvent(new MouseEvent('mouseenter'));
    tick(FRAME);
    option.dispatchEvent(new MouseEvent('mouseleave'));
    tick(FRAME);
    option.focus();
    panel.settle();
    tick(FRAME);
    option.blur();
    panel.settle();
    tick(FRAME);

    expect(adapter.of('highlight').map(call => call.id)).toEqual(['02', null, '02', null]);
    expect(adapter.count('focus')).withContext('focus does not pan').toBe(0);
    expect(adapter.count('setItems')).toBe(1);
    panel.fixture.destroy();
    flush();
  }));

  it('[MP-C-04] Enter and click select, pan, open the card and emit sdSelect from the list; focus stays on the option', fakeAsync(() => {
    const adapter = new FakeMapAdapter();
    const panel = createMapPanel({ items: sampleItems(), adapter });
    const events: SdMapPanelSelectEvent<Unit>[] = [];
    panel.panel.sdSelect.subscribe(event => events.push(event));
    panel.settle();

    const second = panel.option('02')!;
    second.focus();
    panel.settle();
    key(second, 'Enter');
    panel.settle();
    expect(panel.panel.selectedId()).toBe('02');
    expect(second.getAttribute('aria-selected')).toBe('true');
    expect(adapter.of('focus').map(call => call.id)).toEqual(['02']);
    expect(text(panel.detail()?.querySelector('.sd-map-panel__detail-title'))).toBe('Xe 02');
    expect(document.activeElement).toBe(second);

    const fourth = panel.option('04')!;
    // A real press focuses the option (tabindex -1) before the click; a synthetic click does not.
    fourth.focus();
    fourth.click();
    panel.settle();
    expect(panel.panel.selectedId()).toBe('04');
    expect(adapter.of('focus').map(call => call.id)).toEqual(['02', '04']);
    expect(document.activeElement).toBe(fourth);
    expect(text(panel.detail()?.querySelector('.sd-map-panel__detail-title'))).toBe('Drop 04');

    // An item without a position is selected but not panned to.
    panel.option('03')!.click();
    panel.settle();
    expect(panel.panel.selectedId()).toBe('03');
    expect(adapter.count('focus')).toBe(2);
    expect(panel.detail()?.textContent).toContain('Chưa có vị trí');

    expect(events.map(event => [event.item.id, event.source])).toEqual([
      ['02', 'list'],
      ['04', 'list'],
      ['03', 'list'],
    ]);
    expect(events[0].item.data).toEqual({ code: 'V02' });
    panel.fixture.destroy();
    flush();
  }));

  it('[MP-C-05] context.select from outside the zone selects, opens the card and announces, without moving focus', fakeAsync(() => {
    const adapter = new FakeMapAdapter();
    const panel = createMapPanel({ items: sampleItems(), adapter });
    const events: SdMapPanelSelectEvent<Unit>[] = [];
    panel.panel.sdSelect.subscribe(event => events.push(event));
    panel.settle();
    const first = panel.option('01')!;
    first.focus();
    panel.settle();

    let inZone: boolean | undefined;
    panel.panel.sdSelect.subscribe(() => (inZone = NgZone.isInAngularZone()));
    TestBed.inject(NgZone).runOutsideAngular(() => adapter.context!.select('05'));
    panel.settle();

    expect(inZone).toBeTrue();
    expect(panel.panel.selectedId()).toBe('05');
    expect(panel.option('05')?.getAttribute('aria-selected')).toBe('true');
    expect(text(panel.detail()?.querySelector('.sd-map-panel__detail-title'))).toBe('Drop 05');
    expect(text(panel.status())).toBe('Đã chọn Drop 05');
    expect(events.map(event => [event.item.id, event.source])).toEqual([['05', 'map']]);
    expect(document.activeElement).toBe(first);
    expect(adapter.count('focus')).withContext('the user is already looking at the marker').toBe(0);
    panel.fixture.destroy();
    flush();
  }));

  it('[MP-C-06] lists items without a valid position with a badge and a count, and leaves them out of the map', fakeAsync(() => {
    const warn = spyOn(console, 'warn');
    const adapter = new FakeMapAdapter();
    const items = [...sampleItems(), { id: '10', title: 'Xe 10', position: { lat: 95, lng: 106 }, data: { code: 'V10' } }];
    const panel = createMapPanel({ items, adapter });
    panel.settle();

    expect(panel.options()).toHaveSize(10);
    expect(text(panel.option('03')?.querySelector('sd-badge'))).toBe('Chưa có vị trí');
    expect(text(panel.option('10')?.querySelector('sd-badge'))).toBe('Chưa có vị trí');
    expect(text(panel.host.querySelector('.sd-map-panel__summary'))).toBe('2 chưa có vị trí');
    expect(adapter.last('setItems')?.ids).toEqual(['01', '02', '04', '05', '06', '07', '08', '09']);
    expect(panel.slot()?.getAttribute('aria-label')).toBe('Bản đồ, 8 mục có vị trí');
    expect(warn).toHaveBeenCalledWith(jasmine.stringMatching(/Item "10" has an invalid position/));

    panel.set(
      'items',
      sampleItems().filter(item => item.id !== '03')
    );
    expect(panel.host.querySelector('.sd-map-panel__summary')).toBeNull();
    panel.fixture.destroy();
    flush();
  }));

  it('[MP-C-07] turns stale over time: checked every 30s, setItems only when a flag changes', fakeAsync(() => {
    const adapter = new FakeMapAdapter();
    const updatedAt = new Date(Date.now() - 9 * 60_000);
    const items: SdMapPanelItem<Unit>[] = [
      { id: 'a', title: 'Xe A', label: 'A', position: { lat: 10.7, lng: 106.6 }, updatedAt, data: { code: 'A' } },
      { id: 'b', title: 'Xe B', label: 'B', position: { lat: 10.8, lng: 106.7 }, updatedAt: new Date(), data: { code: 'B' } },
    ];
    const panel = createMapPanel({ items, adapter, staleAfter: 10 * 60_000 });
    panel.settle();
    const staleBadge = (): Element | null => panel.option('a')!.querySelector('sd-badge');
    expect(adapter.count('setItems')).toBe(1);
    expect(adapter.last('setItems')?.markers.map(marker => marker.stale)).toEqual([false, false]);

    tick(30_000);
    panel.settle();
    expect(staleBadge()).toBeNull();
    tick(30_000);
    panel.settle();
    expect(staleBadge()).withContext('exactly 10 minutes is not stale yet').toBeNull();
    expect(adapter.count('setItems')).toBe(1);

    tick(30_000);
    panel.settle();
    expect(text(staleBadge())).toBe('Vị trí cũ · cập nhật 10 phút trước');
    expect(panel.option('a')?.getAttribute('data-stale')).toBe('true');
    expect(adapter.count('setItems')).toBe(2);
    expect(adapter.last('setItems')?.markers.map(marker => marker.stale)).toEqual([true, false]);

    // The relative time follows; the markers are not sent again.
    tick(60_000);
    panel.settle();
    expect(text(staleBadge())).toBe('Vị trí cũ · cập nhật 11 phút trước');
    expect(adapter.count('setItems')).toBe(2);

    // Without staleAfter nothing is stale and the timer stops.
    panel.set('staleAfter', undefined);
    expect(staleBadge()).toBeNull();
    expect(adapter.count('setItems')).toBe(3);
    tick(120_000);
    panel.settle();
    expect(adapter.count('setItems')).toBe(3);
    panel.fixture.destroy();
    flush();
  }));

  it('[MP-C-11] layer checkboxes count markers and filter the list and the map both ways', fakeAsync(() => {
    const adapter = new FakeMapAdapter();
    const panel = createMapPanel({ items: sampleItems(), adapter, layers: SAMPLE_LAYERS });
    const changes: (readonly string[] | null)[] = [];
    panel.panel.visibleLayers.subscribe(value => changes.push(value));
    panel.settle();

    const card = panel.host.querySelector('.sd-map-panel__stage .sd-map-panel__layers')!;
    expect(text(card.querySelector('.sd-map-panel__layers-title'))).toBe('Lớp');
    const boxes = Array.from(card.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));
    expect(boxes.map(box => text(box.closest('.sd-map-panel__layer')))).toEqual(['Vehicles (2)', 'Drops (3)', 'Depots (2)']);
    expect(boxes.map(box => box.checked)).toEqual([true, true, true]);

    boxes[2].click();
    panel.settle();
    expect(changes).toEqual([['vehicle', 'drop']]);
    expect(adapter.last('setItems')?.ids).toEqual(['01', '02', '04', '05', '06', '09']);
    expect(panel.options().map(option => decodeURIComponent(option.dataset['mapPanelOption']!))).toEqual([
      '01',
      '02',
      '03',
      '04',
      '05',
      '06',
      '09',
    ]);

    panel.set('visibleLayers', ['depot']);
    const updated = Array.from(card.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));
    expect(updated.map(box => box.checked)).toEqual([false, false, true]);
    expect(adapter.last('setItems')?.ids).toEqual(['07', '08', '09']);
    expect(panel.options()).toHaveSize(3);
    panel.fixture.destroy();
    flush();
  }));

  it('[MP-P-01] hovering 20 options in one frame calls highlight once and setItems never', fakeAsync(() => {
    const adapter = new FakeMapAdapter();
    const items: SdMapPanelItem<Unit>[] = Array.from({ length: 20 }, (_, index) => ({
      id: `v${index}`,
      title: `Xe ${index}`,
      position: { lat: 10 + index / 100, lng: 106 },
      data: { code: `${index}` },
    }));
    const panel = createMapPanel({ items, adapter });
    panel.settle();
    const setItems = adapter.count('setItems');

    for (const option of panel.options()) {
      option.dispatchEvent(new MouseEvent('mouseenter'));
      option.dispatchEvent(new MouseEvent('mouseleave'));
    }
    panel.options()[19].dispatchEvent(new MouseEvent('mouseenter'));
    expect(adapter.count('highlight')).toBe(0);
    tick(FRAME);
    expect(adapter.of('highlight').map(call => call.id)).toEqual(['v19']);
    expect(adapter.count('setItems')).toBe(setItems);
    panel.fixture.destroy();
    flush();
  }));

  it('clears selectedId when the item leaves items, and keeps the first of a duplicated id', fakeAsync(() => {
    const warn = spyOn(console, 'warn');
    const adapter = new FakeMapAdapter();
    const items = sampleItems();
    const panel = createMapPanel({ items: [...items, { ...items[0], title: 'Bản sao' }], adapter, selectedId: '02' });
    panel.settle();
    expect(panel.options()).toHaveSize(9);
    expect(text(panel.option('01'))).toContain('Xe 01');
    expect(warn).toHaveBeenCalledWith(jasmine.stringMatching(/Duplicate item id "01"/));
    expect(panel.detail()).not.toBeNull();
    expect(adapter.of('focus').map(call => call.id))
      .withContext('a given selection is panned to after mount')
      .toEqual(['02']);

    panel.set(
      'items',
      items.filter(item => item.id !== '02')
    );
    expect(panel.panel.selectedId()).toBeNull();
    expect(panel.detail()).toBeNull();
    panel.fixture.destroy();
    flush();
  }));

  it('renders the item, detail and empty templates with their context, and data-autoid', fakeAsync(() => {
    const fixture = TestBed.createComponent(TemplateHost);
    const settle = (): void => {
      fixture.detectChanges();
      tick();
      fixture.detectChanges();
    };
    settle();
    const host = fixture.nativeElement as HTMLElement;
    const option = (id: string): HTMLElement => host.querySelector<HTMLElement>(`[data-map-panel-option="${id}"]`)!;

    expect(host.querySelector('section.sd-map-panel')?.getAttribute('data-autoid')).toBe('components-map-panel-fleet');
    expect(host.querySelector('[role="listbox"]')?.getAttribute('aria-label')).toBe('Đội xe');
    expect(host.querySelector('.sd-map-panel__toolbar input[sdMapPanelToolbar]')).not.toBeNull();
    expect(text(option('01').querySelector('.custom-item'))).toBe('V01');
    expect(option('03').querySelector('.custom-item')?.getAttribute('data-has-position')).toBe('false');
    expect(option('01').querySelector('.custom-item')?.getAttribute('data-stale')).toBe('false');
    expect(option('03').querySelector('sd-badge')).withContext('Core keeps the position badges').not.toBeNull();

    option('01').click();
    settle();
    expect(fixture.componentInstance.selected()).toBe('01');
    expect(option('01').querySelector('.custom-item')?.getAttribute('data-selected')).toBe('true');
    expect(text(host.querySelector('.custom-detail'))).toBe('V01');
    host.querySelector<HTMLButtonElement>('.custom-close')!.click();
    settle();
    expect(host.querySelector('.sd-map-panel__detail')).toBeNull();
    expect(fixture.componentInstance.selected()).withContext('close keeps the selection').toBe('01');

    fixture.componentInstance.items.set([]);
    settle();
    expect(text(host.querySelector('.custom-empty'))).toBe('Không có xe');
    expect(host.querySelector('[role="listbox"]')).toBeNull();
    expect(fixture.componentInstance.adapter.last('setItems')?.ids).toEqual([]);
    fixture.destroy();
    flush();
  }));

  it('shows the default empty state, and warns in dev mode when an item template holds a control', fakeAsync(() => {
    const panel = createMapPanel({ items: [], adapter: new FakeMapAdapter() });
    panel.settle();
    expect(panel.host.querySelector('.sd-map-panel__empty sd-data-state [data-state="empty"]')).not.toBeNull();
    panel.fixture.destroy();

    @Component({
      changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
      standalone: true,
      imports: [SdMapPanel, SdMapPanelItemTemplateDirective],
      template: `<sd-map-panel [items]="items">
        <ng-template sdMapPanelItemTemplate let-item
          ><button type="button">{{ item.title }}</button></ng-template
        >
      </sd-map-panel>`,
    })
    class ControlHost {
      readonly items = sampleItems();
    }
    const warn = spyOn(console, 'warn');
    const fixture = TestBed.createComponent(ControlHost);
    fixture.detectChanges();
    tick();
    fixture.detectChanges();
    expect(warn).toHaveBeenCalledWith(jasmine.stringMatching(/sdMapPanelItemTemplate renders inside a list option/));
    fixture.destroy();
    flush();
  }));
});
