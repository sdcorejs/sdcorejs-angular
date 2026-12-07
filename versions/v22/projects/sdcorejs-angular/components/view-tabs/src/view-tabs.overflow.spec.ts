import { OverlayContainer } from '@angular/cdk/overlay';
import { TestBed } from '@angular/core/testing';
import type { SdViewTab } from './view-tabs.model';
import { ɵsdViewTabsSplit } from './view-tabs.overflow';
import { createViewTabs, status, type Order } from './view-tabs.testing';

const ten: readonly SdViewTab<Order>[] = Array.from({ length: 10 }, (_, index) => ({
  id: `v${index + 1}`,
  label: `Kho ${index + 1}`,
  query: status(`s${index + 1}`),
  scope: 'system' as const,
}));
const ids = ten.map(view => view.id);

describe('sd-view-tabs overflow', () => {
  afterEach(() => TestBed.inject(OverlayContainer).ngOnDestroy());

  it('[VTB-U-19] 10 views, maxVisible 6, the 9th open: "More (4)" and the 9th stays on the strip', async () => {
    const t = await createViewTabs(host => {
      host.views.set(ten);
      host.selectedId.set('v9');
    });
    expect(t.ids()).toEqual(['v1', 'v2', 'v3', 'v4', 'v5', 'v9']);
    expect(t.selected()).toBe('v9');
    const more = t.by('more')!;
    expect(more.textContent).toContain('Thêm (4)');
    more.querySelector('button')!.click();
    await t.stable();
    const items = Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).map(item => item.getAttribute('data-autoid'));
    expect(items).toEqual(['v6', 'v7', 'v8', 'v10'].map(id => `components-view-tabs-orders-more-${id}`));
  });

  it('[VTB-U-19] picking a view from the menu opens it and brings its tab out', async () => {
    const t = await createViewTabs(host => host.views.set(ten));
    t.host.changes.length = 0;
    t.by('more')!.querySelector('button')!.click();
    await t.stable();
    document.querySelector<HTMLElement>('[data-autoid="components-view-tabs-orders-more-v8"]')!.click();
    await t.stable();
    expect(t.host.changes.map(view => view.id)).toEqual(['v8']);
    expect(t.selected()).toBe('v8');
    expect(t.ids()).toEqual(['v1', 'v2', 'v3', 'v4', 'v5', 'v8']);
    expect(document.activeElement).toBe(t.tab('v8'));
  });

  it('[VTB-U-20] "More (n)" is outside the tablist, with aria-haspopup="menu"', async () => {
    const t = await createViewTabs(host => host.views.set(ten));
    const list = t.root().querySelector('[role="tablist"]')!;
    const more = t.by('more')!;
    expect(list.contains(more)).toBeFalse();
    expect(more.querySelector('button')!.getAttribute('aria-haspopup')).toBe('menu');
    expect(Array.from(list.children).every(child => child.getAttribute('role') === 'tab')).toBeTrue();
  });

  it('moves tabs that do not fit into "More (n)" without ever hiding the open one', async () => {
    const wide = ten.map(view => ({ ...view, label: `Kho trung chuyển khu vực ${view.id}` }));
    const t = await createViewTabs(host => {
      host.views.set(wide);
      host.maxVisible.set(10);
      host.width.set(700);
      host.selectedId.set('v10');
    });
    // Measured on the next frame.
    await new Promise(resolve => requestAnimationFrame(resolve));
    await t.stable();
    const shown = t.ids();
    expect(shown.length).toBeLessThan(10);
    expect(shown).toContain('v10');
    const strip = t.root().querySelector<HTMLElement>('.sd-view-tabs__tabs')!;
    const right = strip.getBoundingClientRect().right;
    for (const tab of t.tabs()) expect(tab.getBoundingClientRect().right).toBeLessThanOrEqual(right + 1);
    expect(t.by('more')!.textContent).toContain(`Thêm (${10 - shown.length})`);
  });

  describe('ɵsdViewTabsSplit', () => {
    it('keeps the order and swaps the selected tab into the last place', () => {
      expect(ɵsdViewTabsSplit({ ids, selectedId: 'v9', maxVisible: 6 })).toEqual({
        visible: ['v1', 'v2', 'v3', 'v4', 'v5', 'v9'],
        hidden: ['v6', 'v7', 'v8', 'v10'],
      });
      expect(ɵsdViewTabsSplit({ ids, selectedId: 'v2', maxVisible: 6 }).visible).toEqual(['v1', 'v2', 'v3', 'v4', 'v5', 'v6']);
      expect(ɵsdViewTabsSplit({ ids: ids.slice(0, 3), selectedId: null, maxVisible: 6 })).toEqual({
        visible: ['v1', 'v2', 'v3'],
        hidden: [],
      });
      expect(ɵsdViewTabsSplit({ ids, selectedId: null, maxVisible: 0 }).visible).toEqual(['v1']);
    });

    it('drops tabs that do not fit, reserving room for "More (n)", never the selected one', () => {
      const widths = new Map(ids.map(id => [id, 100]));
      expect(ɵsdViewTabsSplit({ ids, selectedId: 'v2', maxVisible: 10, widths, available: 1000, moreWidth: 80 }).hidden).toEqual([]);
      expect(ɵsdViewTabsSplit({ ids, selectedId: 'v2', maxVisible: 10, widths, available: 990, moreWidth: 80 }).visible).toEqual(
        ids.slice(0, 9)
      );
      const narrow = ɵsdViewTabsSplit({ ids, selectedId: 'v6', maxVisible: 10, widths, available: 330, moreWidth: 80 });
      expect(narrow.visible).toEqual(['v1', 'v6']);
      expect(ɵsdViewTabsSplit({ ids, selectedId: 'v6', maxVisible: 10, widths, available: 50, moreWidth: 80 }).visible).toEqual(['v6']);
      // Everything fits: no room kept for the button.
      expect(
        ɵsdViewTabsSplit({ ids: ids.slice(0, 3), selectedId: null, maxVisible: 6, widths, available: 300, moreWidth: 80 }).hidden
      ).toEqual([]);
    });
  });
});
