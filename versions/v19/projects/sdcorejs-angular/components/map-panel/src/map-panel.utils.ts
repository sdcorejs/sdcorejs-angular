import type { SdMapPanelItem, SdMapPanelLayer, SdMapPanelMarker, SdMapPanelPosition } from './map-panel.model';

// Pure helpers of sd-map-panel. Not exported from the entry point; the specs import them by path.

/** The item's position when it is a finite `lat` in [-90, 90] and `lng` in [-180, 180]; otherwise `null`. */
export function mapPanelPosition(position: SdMapPanelPosition | null | undefined): SdMapPanelPosition | null {
  if (!position || typeof position !== 'object') return null;
  const { lat, lng } = position;
  if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180 ? position : null;
}

/** `updatedAt` in epoch ms; `null` when missing or not a valid date. */
export function mapPanelTime(updatedAt: Date | string | null | undefined): number | null {
  if (updatedAt === null || updatedAt === undefined || updatedAt === '') return null;
  const time = updatedAt instanceof Date ? updatedAt.getTime() : Date.parse(updatedAt);
  return Number.isFinite(time) ? time : null;
}

/** Stale when older than `staleAfter` ms at `now` (exactly `staleAfter` is not stale yet). No time or no threshold: never. */
export function mapPanelIsStale(updatedAt: Date | string | null | undefined, staleAfter: number | null | undefined, now: number): boolean {
  if (typeof staleAfter !== 'number' || !Number.isFinite(staleAfter) || staleAfter < 0) return false;
  const time = mapPanelTime(updatedAt);
  return time !== null && now - time > staleAfter;
}

/** Ids of the stale items. */
export function mapPanelStaleIds(
  items: readonly SdMapPanelItem<unknown>[],
  staleAfter: number | null | undefined,
  now: number
): ReadonlySet<string> {
  const ids = new Set<string>();
  if (typeof staleAfter !== 'number') return ids;
  for (const item of items) if (mapPanelIsStale(item.updatedAt, staleAfter, now)) ids.add(item.id);
  return ids;
}

export function mapPanelSameSet(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  if (a === b) return true;
  if (a.size !== b.size) return false;
  for (const value of a) if (!b.has(value)) return false;
  return true;
}

/** First item of every id, in order, and the ids seen more than once. */
export function mapPanelUnique<T>(items: readonly SdMapPanelItem<T>[]): {
  items: readonly SdMapPanelItem<T>[];
  duplicates: readonly string[];
} {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  const unique: SdMapPanelItem<T>[] = [];
  for (const item of items) {
    if (seen.has(item.id)) {
      duplicates.add(item.id);
      continue;
    }
    seen.add(item.id);
    unique.push(item);
  }
  return { items: unique, duplicates: [...duplicates] };
}

/**
 * Whether the item is shown for `visibleLayers` (`null`: every layer). An item without `layer`, or with a layer
 * that is not one of `layers` (it has no checkbox), is always shown.
 */
export function mapPanelInLayer(
  item: SdMapPanelItem<unknown>,
  layers: readonly SdMapPanelLayer[],
  visibleLayers: readonly string[] | null | undefined
): boolean {
  if (!visibleLayers || item.layer === undefined || item.layer === null) return true;
  if (!layers.some(layer => layer.id === item.layer)) return true;
  return visibleLayers.includes(item.layer);
}

/** The items of the shown layers. */
export function mapPanelVisibleItems<T>(
  items: readonly SdMapPanelItem<T>[],
  layers: readonly SdMapPanelLayer[],
  visibleLayers: readonly string[] | null | undefined
): readonly SdMapPanelItem<T>[] {
  return visibleLayers ? items.filter(item => mapPanelInLayer(item, layers, visibleLayers)) : items;
}

/** Markers of every layer: the items with a valid position, shown or not. */
export function mapPanelLayerCounts(
  items: readonly SdMapPanelItem<unknown>[],
  layers: readonly SdMapPanelLayer[]
): ReadonlyMap<string, number> {
  const counts = new Map<string, number>(layers.map(layer => [layer.id, 0]));
  for (const item of items) {
    if (item.layer === undefined || !counts.has(item.layer) || !mapPanelPosition(item.position)) continue;
    counts.set(item.layer, counts.get(item.layer)! + 1);
  }
  return counts;
}

/** Shown items without a valid position. */
export function mapPanelNoPositionCount(items: readonly SdMapPanelItem<unknown>[]): number {
  return items.reduce((count, item) => (mapPanelPosition(item.position) ? count : count + 1), 0);
}

/** What the adapter receives: the shown items with a valid position, with their stale flag. */
export function mapPanelMarkers<T>(items: readonly SdMapPanelItem<T>[], staleIds: ReadonlySet<string>): readonly SdMapPanelMarker<T>[] {
  const markers: SdMapPanelMarker<T>[] = [];
  for (const item of items) {
    const position = mapPanelPosition(item.position);
    if (position) markers.push({ ...item, position, stale: staleIds.has(item.id) });
  }
  return markers;
}

/** Up to two characters for the chip when the item has no `label`: the first letter of the first two words. */
export function mapPanelChipText(item: SdMapPanelItem<unknown>): string {
  if (item.label) return item.label;
  const words = item.title.trim().split(/\s+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map(word => Array.from(word)[0] ?? '')
    .join('')
    .toLocaleUpperCase();
}

const UNITS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ['day', 86_400_000],
  ['hour', 3_600_000],
  ['minute', 60_000],
];

/** "18 phút trước" in `locale`: minutes under an hour, hours under a day, then days; under a minute counts as one. */
export function mapPanelAgo(time: number, now: number, locale: string): string {
  const elapsed = Math.max(0, now - time);
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'always' });
  for (const [unit, size] of UNITS) {
    if (elapsed >= size || unit === 'minute') return format.format(-Math.max(1, Math.floor(elapsed / size)), unit);
  }
  return '';
}
