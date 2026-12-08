import { TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { FakeResizeObserver } from '../../../testing/schedule-testing';
import { FakeMapAdapter, createMapPanel, sampleItems } from './map-panel.testing';

describe('SdMapPanel · narrow layout and density', () => {
  let restore: () => void = () => undefined;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideNoopAnimations()] });
    restore = FakeResizeObserver.install();
  });
  afterEach(() => restore());

  it('[MP-C-12] under 900px of host width: List | Map switch, mount on the first switch, resize when shown again, bottom sheet', fakeAsync(() => {
    const adapter = new FakeMapAdapter();
    const panel = createMapPanel({ items: sampleItems(), adapter }, { width: 899 });
    panel.settle();
    const switcher = (): HTMLElement | null => panel.host.querySelector('.sd-map-panel__switch sd-segmented');
    const choice = (label: string): HTMLElement =>
      Array.from(panel.host.querySelectorAll<HTMLElement>('.sd-map-panel__switch [role="radio"]')).find(radio =>
        radio.textContent?.includes(label)
      )!;
    const listPane = (): HTMLElement => panel.host.querySelector('.sd-map-panel__list-pane')!;
    const stage = (): HTMLElement => panel.host.querySelector('.sd-map-panel__stage')!;

    expect(switcher()).not.toBeNull();
    expect(panel.host.querySelector('.sd-map-panel')?.getAttribute('data-narrow')).toBe('true');
    expect(switcher()!.querySelector<HTMLElement>('[role="radiogroup"]')!.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    expect(listPane().hidden).toBeFalse();
    expect(stage().hidden).toBeTrue();
    expect(adapter.count('mount')).withContext('the map is not shown yet').toBe(0);

    choice('Bản đồ').click();
    panel.settle();
    expect(adapter.count('mount')).toBe(1);
    expect(listPane().hidden).toBeTrue();
    expect(stage().hidden).toBeFalse();
    tick(16);
    const resizes = adapter.count('resize');

    adapter.context!.select('01');
    panel.settle();
    expect(panel.detail()?.classList).toContain('sd-map-panel__detail--sheet');
    const sheet = panel.detail()!.getBoundingClientRect();
    const box = panel.host.querySelector('.sd-map-panel')!.getBoundingClientRect();
    expect(Math.round(sheet.width)).toBe(Math.round(box.width));
    expect(sheet.height).toBeLessThanOrEqual(box.height * 0.6 + 1);

    choice('Danh sách').click();
    panel.settle();
    tick(16);
    expect(stage().hidden).toBeTrue();
    choice('Bản đồ').click();
    panel.settle();
    tick(16);
    expect(adapter.count('resize'))
      .withContext('shown again')
      .toBe(resizes + 1);
    expect(adapter.count('mount')).toBe(1);

    FakeResizeObserver.trigger(900, 560);
    panel.settle();
    tick(16);
    expect(switcher()).toBeNull();
    expect(listPane().hidden).toBeFalse();
    expect(stage().hidden).toBeFalse();
    expect(panel.detail()?.classList).not.toContain('sd-map-panel__detail--sheet');

    FakeResizeObserver.trigger(899, 560);
    panel.settle();
    expect(switcher()).not.toBeNull();
    panel.fixture.destroy();
    expect(FakeResizeObserver.instances.every(observer => observer.disconnected)).toBeTrue();
    flush();
  }));

  it('[MP-C-12] a wide host shows list and map side by side, with the list width', fakeAsync(() => {
    const adapter = new FakeMapAdapter();
    const panel = createMapPanel({ items: sampleItems(), adapter, listWidth: 300 }, { width: 900 });
    panel.settle();
    expect(panel.host.querySelector('.sd-map-panel__switch')).toBeNull();
    expect(adapter.count('mount')).toBe(1);
    expect(Math.round(panel.host.querySelector('.sd-map-panel__list-pane')!.getBoundingClientRect().width)).toBe(300);
    panel.fixture.destroy();
    flush();
  }));

  it('options are at least 56px, 44px with density compact', fakeAsync(() => {
    const panel = createMapPanel({ items: sampleItems(), adapter: new FakeMapAdapter() });
    panel.settle();
    expect(getComputedStyle(panel.option('04')!).minHeight).toBe('56px');
    expect(panel.option('04')!.getBoundingClientRect().height).toBeGreaterThanOrEqual(56);
    panel.set('density', 'compact');
    expect(getComputedStyle(panel.option('04')!).minHeight).toBe('44px');
    panel.fixture.destroy();
    flush();
  }));
});
