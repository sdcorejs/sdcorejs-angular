import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import axe, { type RunOptions } from 'axe-core';
import { FakeResizeObserver } from '../../../testing/schedule-testing';
import { FakeMapAdapter, SAMPLE_LAYERS, createMapPanel, sampleItems, type MapPanelHarness } from './map-panel.testing';

const WCAG_21_AA: RunOptions = { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } };

describe('SdMapPanel · accessibility (axe)', () => {
  let restore: () => void = () => undefined;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideNoopAnimations()] });
    restore = FakeResizeObserver.install();
  });
  afterEach(() => restore());

  async function render(inputs: Record<string, unknown>, width = 1200): Promise<MapPanelHarness> {
    const panel = createMapPanel({ items: sampleItems(), layers: SAMPLE_LAYERS, staleAfter: 90_000, ...inputs }, { width });
    for (let pass = 0; pass < 3; pass++) {
      panel.fixture.detectChanges();
      await panel.fixture.whenStable();
    }
    panel.fixture.detectChanges();
    return panel;
  }

  async function violations(panel: MapPanelHarness): Promise<string[]> {
    const result = await axe.run(panel.host, WCAG_21_AA);
    return result.violations.map(violation => `${violation.id}: ${violation.nodes.map(node => node.target.join(' ')).join(', ')}`);
  }

  const cases: readonly [string, Record<string, unknown>, number?][] = [
    ['default', { adapter: new FakeMapAdapter() }],
    ['selected with the detail card', { adapter: new FakeMapAdapter(), selectedId: '02' }],
    ['map disabled', { adapter: new FakeMapAdapter(), mapState: 'disabled' }],
    ['map error', { adapter: new FakeMapAdapter({ mode: 'reject' }) }],
    ['map loading', { adapter: new FakeMapAdapter({ mode: 'pending' }) }],
    ['empty', { adapter: new FakeMapAdapter(), items: [] }],
    ['narrow, selected', { adapter: new FakeMapAdapter(), selectedId: '01' }, 390],
  ];

  for (const [name, inputs, width] of cases) {
    it(`[MP-A-01] has no WCAG 2.1 AA violation: ${name}`, async () => {
      const panel = await render(inputs, width);
      expect(await violations(panel)).toEqual([]);
      panel.fixture.destroy();
    });
  }

  it('[MP-A-01] names the listbox, its options and the map region', async () => {
    const panel = await render({ adapter: new FakeMapAdapter(), selectedId: '04' });
    const listbox = panel.host.querySelector('[role="listbox"]')!;
    expect(listbox.getAttribute('aria-label')).toBe('Danh sách');
    expect(panel.options().every(option => option.closest('[role="listbox"]') === listbox)).toBeTrue();
    expect(panel.options().map(option => option.getAttribute('aria-selected'))).toEqual(
      ['01', '02', '03', '04', '05', '06', '07', '08', '09'].map(id => String(id === '04'))
    );
    expect(panel.option('02')?.textContent).toContain('Vị trí cũ · cập nhật 2 phút trước');
    expect(panel.slot()?.getAttribute('aria-label')).toBe('Bản đồ, 8 mục có vị trí');
    expect(panel.status()?.getAttribute('aria-live')).toBe('polite');
    panel.fixture.destroy();
  });
});
