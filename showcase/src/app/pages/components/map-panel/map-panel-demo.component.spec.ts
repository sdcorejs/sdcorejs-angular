import { TestBed } from '@angular/core/testing';
import { MapPanelDemoComponent } from './map-panel-demo.component';
import { DemoFakeMapAdapter } from './examples/fake-map-adapter';
import { demoFleet, demoLargeFleet } from './examples/map-panel-demo.data';

describe('MapPanelDemoComponent', () => {
  it('renders the five sections and draws the fleet with the fake adapter', async () => {
    await TestBed.configureTestingModule({ imports: [MapPanelDemoComponent] }).compileComponents();
    const fixture = TestBed.createComponent(MapPanelDemoComponent);
    // The headless window is narrower than the 900px breakpoint: give the page a desktop width so the map mounts.
    Object.assign((fixture.nativeElement as HTMLElement).style, { display: 'block', width: '1400px' });
    fixture.detectChanges();
    await fixture.whenStable();
    // The fake adapter draws after 150ms.
    await new Promise(resolve => setTimeout(resolve, 300));
    fixture.detectChanges();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const panel = (autoId: string): HTMLElement | null => element.querySelector(`[data-autoid="components-map-panel-${autoId}"]`);
    expect(element.querySelectorAll('demo-section')).toHaveSize(5);
    for (const autoId of ['fleet', 'states', 'empty', 'narrow', 'large']) expect(panel(autoId)).withContext(autoId).not.toBeNull();

    const fleet = panel('fleet')!;
    expect(fleet.querySelectorAll('[role="option"]')).toHaveSize(15);
    expect(fleet.querySelector('.sd-map-panel__summary')?.textContent).toContain('1 chưa có vị trí');
    expect(fleet.querySelectorAll('svg[data-fake-map] [data-marker-id]')).toHaveSize(14);
    expect(fleet.querySelectorAll('svg[data-fake-map] [data-stale="true"]')).toHaveSize(2);
    expect(panel('empty')?.querySelector('[data-state="empty"]')).not.toBeNull();
    fixture.destroy();
  });

  it('keeps the sample data and the fake adapter offline and deterministic', async () => {
    const fleet = demoFleet(Date.UTC(2026, 0, 1));
    expect(fleet).toHaveSize(15);
    expect(fleet.filter(item => item.position === null).map(item => item.id)).toEqual(['xe-04']);
    expect(demoLargeFleet(500)).toHaveSize(500);

    const host = document.createElement('div');
    const selected: string[] = [];
    const handle = await new DemoFakeMapAdapter({ delay: 0 }).mount(host, { select: id => selected.push(id), reportError: () => undefined });
    handle.setItems(
      fleet
        .filter(item => item.position)
        .map(item => ({ ...item, position: item.position!, stale: false }))
    );
    host.querySelector<SVGElement>('[data-marker-id="xe-01"] circle')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(selected).toEqual(['xe-01']);
    handle.destroy();
    expect(host.querySelector('svg')).toBeNull();
    await expectAsync(new DemoFakeMapAdapter({ mode: 'fail', delay: 0 }).mount(host, { select: () => undefined, reportError: () => undefined })).toBeRejected();
  });
});
