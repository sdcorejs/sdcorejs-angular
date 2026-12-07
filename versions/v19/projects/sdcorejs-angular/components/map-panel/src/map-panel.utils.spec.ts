import { SAMPLE_LAYERS, sampleItems } from './map-panel.testing';
import {
  mapPanelAgo,
  mapPanelChipText,
  mapPanelIsStale,
  mapPanelLayerCounts,
  mapPanelMarkers,
  mapPanelNoPositionCount,
  mapPanelPosition,
  mapPanelStaleIds,
  mapPanelUnique,
  mapPanelVisibleItems,
} from './map-panel.utils';

describe('sd-map-panel utils', () => {
  const NOW = Date.UTC(2026, 11, 7, 3, 0, 0);

  it('[MP-U-01] marks a position stale only when strictly older than staleAfter, and reads ISO strings', () => {
    const staleAfter = 600_000;
    expect(mapPanelIsStale(new Date(NOW - 600_001), staleAfter, NOW)).toBeTrue();
    expect(mapPanelIsStale(new Date(NOW - 600_000), staleAfter, NOW))
      .withContext('equal is not stale yet')
      .toBeFalse();
    expect(mapPanelIsStale(undefined, staleAfter, NOW))
      .withContext('no updatedAt')
      .toBeFalse();
    expect(mapPanelIsStale(new Date(NOW - 600_001).toISOString(), staleAfter, NOW))
      .withContext('ISO string')
      .toBeTrue();
    expect(mapPanelIsStale(new Date(NOW - 599_000).toISOString(), staleAfter, NOW)).toBeFalse();
    expect(mapPanelIsStale('not a date', staleAfter, NOW)).toBeFalse();
    expect(mapPanelIsStale(new Date(NOW - 10_000_000), undefined, NOW))
      .withContext('no staleAfter')
      .toBeFalse();
    expect(mapPanelIsStale(new Date(NOW - 10_000_000), null, NOW)).toBeFalse();
  });

  it('[MP-U-02] treats null, out-of-range and non-finite coordinates as no position', () => {
    expect(mapPanelPosition(null)).toBeNull();
    expect(mapPanelPosition({ lat: 91, lng: 0 })).toBeNull();
    expect(mapPanelPosition({ lat: 0, lng: -181 })).toBeNull();
    expect(mapPanelPosition({ lat: Number.NaN, lng: 10 })).toBeNull();
    expect(mapPanelPosition({ lat: 10, lng: Number.POSITIVE_INFINITY })).toBeNull();
    expect(mapPanelPosition({ lat: '10' as unknown as number, lng: 10 })).toBeNull();
    const valid = { lat: -90, lng: 180 };
    expect(mapPanelPosition(valid)).toBe(valid);
    expect(mapPanelPosition({ lat: 10.78, lng: 106.7 })).toEqual({ lat: 10.78, lng: 106.7 });
  });

  it('[MP-U-03] filters by layer and counts markers per layer; an item without a layer stays', () => {
    const items = sampleItems(NOW);
    expect(items).toHaveSize(9);
    const counts = mapPanelLayerCounts(items, SAMPLE_LAYERS);
    // 03 has no position, so the vehicle layer has 2 markers for 3 items.
    expect([...counts.entries()]).toEqual([
      ['vehicle', 2],
      ['drop', 3],
      ['depot', 2],
    ]);

    const shown = mapPanelVisibleItems(items, SAMPLE_LAYERS, ['vehicle', 'drop']);
    expect(shown.map(item => item.id)).toEqual(['01', '02', '03', '04', '05', '06', '09']);
    const markers = mapPanelMarkers(shown, new Set());
    expect(markers.map(marker => marker.id)).toEqual(['01', '02', '04', '05', '06', '09']);
    expect(mapPanelNoPositionCount(shown)).toBe(1);
    // Counts do not depend on the shown layers.
    expect(mapPanelLayerCounts(items, SAMPLE_LAYERS).get('depot')).toBe(2);

    expect(mapPanelVisibleItems(items, SAMPLE_LAYERS, null)).toBe(items);
    expect(mapPanelVisibleItems(items, SAMPLE_LAYERS, []).map(item => item.id)).toEqual(['09']);
    // A layer that is not declared has no checkbox: always shown.
    const stray = [{ ...items[0], id: 'x', layer: 'unknown' }];
    expect(mapPanelVisibleItems(stray, SAMPLE_LAYERS, ['drop'])).toHaveSize(1);
  });

  it('builds markers with their stale flag and the valid position only', () => {
    const items = sampleItems(NOW);
    const stale = mapPanelStaleIds(items, 90_000, NOW);
    expect([...stale]).toEqual(['02']);
    const markers = mapPanelMarkers(items, stale);
    expect(markers.find(marker => marker.id === '02')?.stale).toBeTrue();
    expect(markers.find(marker => marker.id === '01')?.stale).toBeFalse();
    expect(markers.some(marker => marker.id === '03')).toBeFalse();
    expect(markers[0].data).toBe(items[0].data);
  });

  it('keeps the first item of a duplicated id', () => {
    const items = sampleItems(NOW);
    const { items: unique, duplicates } = mapPanelUnique([...items, { ...items[1], title: 'Copy' }]);
    expect(unique).toHaveSize(9);
    expect(unique[1].title).toBe('Xe 02');
    expect(duplicates).toEqual(['02']);
  });

  it('formats the chip and the relative time', () => {
    expect(mapPanelChipText(sampleItems(NOW)[0])).toBe('01');
    expect(mapPanelChipText({ id: 'a', title: 'kho trung tâm', position: null, data: null })).toBe('KT');
    expect(mapPanelAgo(NOW - 18 * 60_000, NOW, 'vi-VN')).toBe('18 phút trước');
    expect(mapPanelAgo(NOW - 18 * 60_000, NOW, 'en-US')).toBe('18 minutes ago');
    expect(mapPanelAgo(NOW - 20_000, NOW, 'en-US')).toBe('1 minute ago');
    expect(mapPanelAgo(NOW - 3 * 3_600_000, NOW, 'en-US')).toBe('3 hours ago');
    expect(mapPanelAgo(NOW - 2 * 86_400_000, NOW, 'en-US')).toBe('2 days ago');
  });
});
