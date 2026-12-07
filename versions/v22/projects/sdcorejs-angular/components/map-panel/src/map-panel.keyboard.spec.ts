import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, signal } from '@angular/core';
import { TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { FakeResizeObserver } from '../../../testing/schedule-testing';
import { SdMapPanel } from './map-panel.component';
import { FakeMapAdapter, SAMPLE_LAYERS, createMapPanel, key, sampleItems } from './map-panel.testing';

const idOf = (element: Element | null): string | null => {
  const token = element?.getAttribute('data-map-panel-option');
  return token ? decodeURIComponent(token) : null;
};

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  styles: [':host { display: block; width: 1200px; height: 560px; }'],
  imports: [SdMapPanel],
  template: `
    <sd-map-panel [items]="items" [adapter]="adapter" [layers]="layers" [(selectedId)]="selected">
      <input sdMapPanelToolbar class="toolbar-filter" aria-label="Lọc theo tên" />
    </sd-map-panel>
  `,
})
class TabHost {
  readonly items = sampleItems();
  readonly layers = SAMPLE_LAYERS;
  readonly adapter = new FakeMapAdapter();
  readonly selected = signal<string | null>('02');
}

describe('SdMapPanel · keyboard', () => {
  let restore: () => void = () => undefined;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideNoopAnimations()] });
    restore = FakeResizeObserver.install();
  });
  afterEach(() => restore());

  it('[MP-K-01] arrows, Home and End move the focus with one tab stop; the marker follows', fakeAsync(() => {
    const adapter = new FakeMapAdapter();
    const panel = createMapPanel({ items: sampleItems(), adapter });
    panel.settle();
    const listbox = panel.host.querySelector('[role="listbox"]')!;
    const tabStops = (): (string | null)[] =>
      panel
        .options()
        .filter(option => option.tabIndex === 0)
        .map(option => idOf(option));

    expect(tabStops()).toEqual(['01']);
    panel.option('01')!.focus();
    panel.settle();

    const visited: (string | null)[] = [];
    for (const name of ['ArrowDown', 'ArrowDown', 'Home', 'End', 'ArrowUp']) {
      const event = key(document.activeElement!, name);
      expect(event.defaultPrevented).withContext(name).toBeTrue();
      panel.settle();
      tick(16);
      visited.push(idOf(document.activeElement));
      expect(tabStops()).toEqual([idOf(document.activeElement)]);
    }
    expect(visited).toEqual(['02', '03', '01', '09', '08']);
    expect(listbox.contains(document.activeElement)).toBeTrue();
    expect(adapter.last('highlight')?.id).toBe('08');
    expect(adapter.count('focus')).withContext('moving does not pan').toBe(0);
    expect(panel.panel.selectedId()).withContext('moving does not select').toBeNull();

    // Edges do not wrap.
    key(document.activeElement!, 'End');
    panel.settle();
    key(document.activeElement!, 'ArrowDown');
    panel.settle();
    expect(idOf(document.activeElement)).toBe('09');

    key(document.activeElement!, ' ');
    panel.settle();
    expect(panel.panel.selectedId()).toBe('09');
    expect(adapter.last('focus')?.id).toBe('09');
    panel.fixture.destroy();
    flush();
  }));

  it('[MP-K-02] Esc closes the card first, then clears the selection', fakeAsync(() => {
    const panel = createMapPanel({ items: sampleItems(), adapter: new FakeMapAdapter() });
    panel.settle();
    const option = panel.option('04')!;
    option.focus();
    key(option, 'Enter');
    panel.settle();
    expect(panel.detail()).not.toBeNull();

    expect(key(option, 'Escape').defaultPrevented).toBeTrue();
    panel.settle();
    expect(panel.detail()).toBeNull();
    expect(panel.panel.selectedId()).toBe('04');
    expect(option.getAttribute('aria-selected')).toBe('true');

    key(option, 'Escape');
    panel.settle();
    expect(panel.panel.selectedId()).toBeNull();
    expect(option.getAttribute('aria-selected')).toBe('false');
    expect(key(option, 'Escape').defaultPrevented).withContext('nothing left to close').toBeFalse();

    // Esc inside the card closes it and puts the focus back on the option.
    key(option, 'Enter');
    panel.settle();
    const close = panel.detail()!.querySelector<HTMLButtonElement>('.sd-map-panel__detail-close')!;
    expect(close.getAttribute('aria-label')).toBe('Đóng');
    close.focus();
    key(close, 'Escape');
    panel.settle();
    expect(panel.detail()).toBeNull();
    expect(document.activeElement).toBe(option);
    panel.fixture.destroy();
    flush();
  }));

  it('[MP-K-03] Tab order: toolbar, list, layers, Fit, detail card', fakeAsync(() => {
    const fixture = TestBed.createComponent(TabHost);
    fixture.detectChanges();
    tick();
    fixture.detectChanges();
    tick();
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    const stops = Array.from(host.querySelectorAll<HTMLElement>('input, button, select, textarea, a[href], [tabindex]'))
      .filter(element => element.tabIndex >= 0 && !(element as HTMLButtonElement).disabled && element.getClientRects().length > 0)
      .map(element => {
        if (element.matches('.toolbar-filter')) return 'toolbar';
        if (element.matches('[role="option"]')) return `option:${idOf(element)}`;
        if (element.closest('.sd-map-panel__layers')) return 'layer';
        if (element.closest('.sd-map-panel__fit')) return 'fit';
        if (element.closest('.sd-map-panel__detail')) return 'detail';
        return `other:${element.tagName.toLowerCase()}.${element.className}`;
      });
    expect(stops).toEqual(['toolbar', 'option:02', 'layer', 'layer', 'layer', 'fit', 'detail']);
    fixture.destroy();
    flush();
  }));
});
