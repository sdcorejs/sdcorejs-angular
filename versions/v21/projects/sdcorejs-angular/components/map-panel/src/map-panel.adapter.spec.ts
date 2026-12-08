import { TestBed, fakeAsync, flush, flushMicrotasks } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { FakeResizeObserver } from '../../../testing/schedule-testing';
import { SD_MAP_PANEL_ADAPTER } from './map-panel.model';
import { FakeMapAdapter, SAMPLE_LAYERS, createMapPanel, sampleItems } from './map-panel.testing';

describe('SdMapPanel · adapter lifecycle', () => {
  let restore: () => void = () => undefined;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideNoopAnimations()] });
    restore = FakeResizeObserver.install();
  });
  afterEach(() => restore());

  it('[MP-C-01] mounts once into the map slot outside the zone; new items only call setItems again', fakeAsync(() => {
    const adapter = new FakeMapAdapter();
    const panel = createMapPanel({ items: sampleItems(), adapter });
    panel.settle();

    expect(adapter.count('mount')).toBe(1);
    expect(adapter.host).toBe(panel.slot());
    expect(panel.slot()?.getAttribute('role')).toBe('region');
    expect(adapter.count('setItems')).toBe(1);
    expect(adapter.last('setItems')?.ids).toEqual(['01', '02', '04', '05', '06', '07', '08', '09']);

    for (const count of [8, 6, 4]) panel.set('items', sampleItems().slice(0, count));
    expect(adapter.count('mount')).toBe(1);
    expect(adapter.count('setItems')).toBe(4);
    expect(adapter.last('setItems')?.ids).toEqual(['01', '02', '04']);
    expect(adapter.inZone.every(inZone => !inZone))
      .withContext('every adapter call runs outside the Angular zone')
      .toBeTrue();
    expect(adapter.count('destroy')).toBe(0);

    panel.fixture.destroy();
    expect(adapter.count('destroy')).toBe(1);
    flush();
  }));

  it('[MP-C-02] destroys the handle on a new adapter (then mounts it), on mapState disabled, and once on destroy', fakeAsync(() => {
    const first = new FakeMapAdapter();
    const second = new FakeMapAdapter();
    const panel = createMapPanel({ items: sampleItems(), adapter: first });
    panel.settle();

    panel.set('adapter', second);
    expect(first.count('destroy')).toBe(1);
    expect(second.count('mount')).toBe(1);
    expect(second.host).toBe(panel.slot());
    expect(second.count('setItems')).toBe(1);

    panel.set('mapState', 'disabled');
    expect(second.count('destroy')).toBe(1);
    expect(panel.slot()).toBeNull();

    panel.set('mapState', 'auto');
    expect(second.count('mount')).toBe(2);

    panel.fixture.destroy();
    expect(second.count('destroy')).toBe(2);
    expect(first.count('destroy')).toBe(1);
    flush();
  }));

  it('[MP-C-02] destroys a handle that arrives after the panel was destroyed', fakeAsync(() => {
    const adapter = new FakeMapAdapter({ mode: 'pending' });
    const panel = createMapPanel({ items: sampleItems(), adapter });
    panel.settle();
    expect(adapter.count('mount')).toBe(1);

    panel.fixture.destroy();
    expect(adapter.count('destroy')).toBe(0);
    adapter.resolve();
    flushMicrotasks();
    expect(adapter.count('destroy')).toBe(1);
    expect(adapter.count('setItems')).toBe(0);
    flush();
  }));

  it('[MP-C-02] destroys a late handle of a replaced adapter and ignores its context', fakeAsync(() => {
    const slow = new FakeMapAdapter({ mode: 'pending' });
    const next = new FakeMapAdapter();
    const panel = createMapPanel({ items: sampleItems(), adapter: slow });
    panel.settle();
    panel.set('adapter', next);
    slow.resolve();
    flushMicrotasks();
    expect(slow.count('destroy')).toBe(1);
    expect(slow.count('setItems')).toBe(0);
    slow.context?.select('01');
    panel.settle();
    expect(panel.panel.selectedId()).toBeNull();
    expect(next.count('setItems')).toBe(1);
    panel.fixture.destroy();
    flush();
  }));

  it('uses SD_MAP_PANEL_ADAPTER, and the input wins over it', fakeAsync(() => {
    const provided = new FakeMapAdapter();
    const bound = new FakeMapAdapter();
    TestBed.overrideProvider(SD_MAP_PANEL_ADAPTER, { useValue: provided });
    const panel = createMapPanel({ items: sampleItems() });
    panel.settle();
    expect(provided.count('mount')).toBe(1);

    panel.set('adapter', bound);
    expect(provided.count('destroy')).toBe(1);
    expect(bound.count('mount')).toBe(1);

    panel.set('adapter', null);
    expect(bound.count('destroy')).toBe(1);
    expect(provided.count('mount')).toBe(2);
    panel.fixture.destroy();
    flush();
  }));

  it('[MP-C-08] mapState disabled: no mount, the info banner, the list takes the panel', fakeAsync(() => {
    const adapter = new FakeMapAdapter();
    const panel = createMapPanel({ items: sampleItems(), adapter, mapState: 'disabled' });
    panel.settle();

    expect(adapter.count('mount')).toBe(0);
    const inform = panel.host.querySelector('sd-inform');
    expect(inform?.textContent).toContain('Bản đồ chưa bật cho môi trường này. Danh sách vẫn dùng đầy đủ.');
    expect(panel.host.querySelector('.sd-map-panel__stage')).toBeNull();
    expect(panel.host.querySelector('.sd-map-panel')?.classList).toContain('sd-map-panel--map-off');
    expect(panel.options()).toHaveSize(9);
    panel.fixture.destroy();
    flush();
  }));

  it('[MP-C-08] without adapter nor token: handled as disabled, with a dev-mode warning', fakeAsync(() => {
    const warn = spyOn(console, 'warn');
    const panel = createMapPanel({ items: sampleItems() });
    panel.settle();
    expect(panel.host.querySelector('sd-inform')?.textContent).toContain('Bản đồ chưa bật');
    expect(panel.slot()).toBeNull();
    expect(warn).toHaveBeenCalledWith(jasmine.stringMatching(/\[sd-map-panel\] No adapter/));
    panel.fixture.destroy();
    flush();
  }));

  it('[MP-C-09] shows the loading overlay while mount is pending; the list still selects', fakeAsync(() => {
    const adapter = new FakeMapAdapter({ mode: 'pending' });
    const panel = createMapPanel({ items: sampleItems(), adapter });
    panel.settle();

    const overlay = panel.host.querySelector('.sd-map-panel__overlay');
    expect(overlay?.querySelector('[data-state="loading"]')?.textContent).toContain('Đang tải bản đồ…');
    panel.option('02')!.click();
    panel.settle();
    expect(panel.panel.selectedId()).toBe('02');
    expect(panel.detail()?.textContent).toContain('Xe 02');
    expect(adapter.count('focus')).toBe(0);

    adapter.resolve();
    panel.settle();
    expect(panel.host.querySelector('.sd-map-panel__overlay')).toBeNull();
    // The selection made while loading is panned to once the map is there.
    expect(adapter.of('focus').map(call => call.id)).toEqual(['02']);
    panel.fixture.destroy();
    flush();
  }));

  it('[MP-C-10] mount rejects: error overlay and sdMapError with the original error; Retry mounts again', fakeAsync(() => {
    const error = new Error('engine unavailable');
    const adapter = new FakeMapAdapter({ mode: 'reject', error });
    const panel = createMapPanel({ items: sampleItems(), adapter });
    const errors: unknown[] = [];
    panel.panel.sdMapError.subscribe(value => errors.push(value));
    panel.settle();

    const overlay = panel.host.querySelector('.sd-map-panel__overlay [data-state="error"]');
    expect(overlay?.textContent).toContain('Không tải được bản đồ. Danh sách vẫn dùng được.');
    expect(errors).toEqual([error]);
    expect(panel.options()).toHaveSize(9);

    adapter.mode = 'resolve';
    overlay!.querySelector<HTMLButtonElement>('[data-state-retry] button')!.click();
    panel.settle();
    expect(adapter.count('mount')).toBe(2);
    expect(panel.host.querySelector('.sd-map-panel__overlay')).toBeNull();
    expect(adapter.count('setItems')).toBe(1);
    panel.fixture.destroy();
    flush();
  }));

  it('[MP-C-10] reportError after mount destroys the handle and shows the error; retryMap() recovers', fakeAsync(() => {
    const adapter = new FakeMapAdapter();
    const panel = createMapPanel({ items: sampleItems(), adapter });
    const errors: unknown[] = [];
    panel.panel.sdMapError.subscribe(value => errors.push(value));
    panel.settle();

    const lost = { code: 'connection-lost' };
    adapter.context!.reportError(lost);
    panel.settle();
    expect(errors).toEqual([lost]);
    expect(adapter.count('destroy')).toBe(1);
    expect(panel.host.querySelector('.sd-map-panel__overlay [data-state="error"]')).not.toBeNull();
    // The destroyed handle is no longer called.
    panel.set('items', sampleItems().slice(0, 3));
    expect(adapter.count('setItems')).toBe(1);

    panel.panel.retryMap();
    panel.settle();
    expect(adapter.count('mount')).toBe(2);
    expect(adapter.count('setItems')).toBe(2);
    expect(panel.host.querySelector('.sd-map-panel__overlay')).toBeNull();
    panel.fixture.destroy();
    expect(adapter.count('destroy')).toBe(2);
    flush();
  }));

  it('[MP-C-10] a handle method that throws is a map error', fakeAsync(() => {
    const adapter = new FakeMapAdapter({ throwOn: 'fitBounds' });
    const panel = createMapPanel({ items: sampleItems(), adapter });
    const errors: unknown[] = [];
    panel.panel.sdMapError.subscribe(value => errors.push(value));
    panel.settle();

    panel.panel.fitBounds();
    panel.settle();
    expect(adapter.last('fitBounds')?.ids).toEqual(['01', '02', '04', '05', '06', '07', '08', '09']);
    expect(errors).toHaveSize(1);
    expect((errors[0] as Error).message).toBe('fitBounds failed');
    expect(adapter.count('destroy')).toBe(1);
    expect(panel.host.querySelector('[data-map-status="error"]')).not.toBeNull();
    panel.fixture.destroy();
    flush();
  }));

  it('fits the shown markers from the round Fit button', fakeAsync(() => {
    const adapter = new FakeMapAdapter();
    const panel = createMapPanel({ items: sampleItems(), adapter, layers: SAMPLE_LAYERS, visibleLayers: ['drop'] });
    panel.settle();
    const fit = panel.host.querySelector<HTMLButtonElement>('.sd-map-panel__fit button');
    expect(fit?.getAttribute('aria-label')).toBe('Vừa khung');
    fit!.click();
    panel.settle();
    expect(adapter.last('fitBounds')?.ids).toEqual(['04', '05', '06', '09']);
    panel.fixture.destroy();
    flush();
  }));
});
