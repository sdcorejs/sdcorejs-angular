import { InjectionToken } from '@angular/core';
import type { Color } from '@sdcorejs/utils/models';

/** WGS 84 coordinates in degrees. */
export interface SdMapPanelPosition {
  readonly lat: number;
  readonly lng: number;
}

export interface SdMapPanelItem<T = unknown> {
  /** Unique in `items`; a duplicate is left out (dev-mode warning). */
  readonly id: string;
  /** Not empty; the name of the list option and of the detail card. */
  readonly title: string;
  readonly subtitle?: string;
  /** `null`, or `lat` outside [-90, 90], `lng` outside [-180, 180], or a non-finite number: no position. */
  readonly position: SdMapPanelPosition | null;
  /** Id of one of `layers`. Without it, or with a layer not in `layers`, the item is always shown. */
  readonly layer?: string;
  readonly color?: Color;
  /** Short text on the list chip and on the marker: an abbreviation or a number. */
  readonly label?: string;
  /** Time of the position; with `staleAfter`, an older position is marked stale. */
  readonly updatedAt?: Date | string;
  /** The consumer's DTO; the panel never reads it and keeps the same reference. */
  readonly data: T;
}

export interface SdMapPanelLayer {
  readonly id: string;
  readonly label: string;
  readonly color?: Color;
}

/** An item sent to the adapter: only items with a position, in a shown layer. */
export interface SdMapPanelMarker<T = unknown> extends SdMapPanelItem<T> {
  readonly position: SdMapPanelPosition;
  readonly stale: boolean;
}

export interface SdMapPanelContext {
  /** Call when the user picks a marker. The panel runs it again inside the Angular zone. */
  select(id: string): void;
  /** Report an error after `mount` resolved (for example the engine lost its connection). */
  reportError(error: unknown): void;
}

export interface SdMapPanelHandle<T = unknown> {
  setItems(items: readonly SdMapPanelMarker<T>[]): void;
  highlight(id: string | null): void;
  /** Pan to the marker; the user chose it in the list. */
  focus(id: string): void;
  fitBounds(ids?: readonly string[]): void;
  /** Optional: called when the map slot changes size or is shown again. */
  resize?(): void;
  destroy(): void;
}

export interface SdMapPanelAdapter {
  /** Draws the map in `host`. Called outside the Angular zone. */
  mount<T>(host: HTMLElement, context: SdMapPanelContext): Promise<SdMapPanelHandle<T>>;
}

export const SD_MAP_PANEL_ADAPTER = new InjectionToken<SdMapPanelAdapter>('SD_MAP_PANEL_ADAPTER');

export type SdMapPanelSelectSource = 'list' | 'map';

export interface SdMapPanelSelectEvent<T = unknown> {
  readonly item: SdMapPanelItem<T>;
  readonly source: SdMapPanelSelectSource;
}

/** `'disabled'` never mounts the adapter: the list takes the whole panel. */
export type SdMapPanelMapState = 'auto' | 'disabled';

/** List option height: 56px (`default`) or 44px (`compact`). */
export type SdMapPanelDensity = 'default' | 'compact';

export interface SdMapPanelItemTemplateContext<T = unknown> {
  readonly $implicit: SdMapPanelItem<T>;
  readonly item: SdMapPanelItem<T>;
  readonly selected: boolean;
  readonly stale: boolean;
  readonly hasPosition: boolean;
}

export interface SdMapPanelDetailTemplateContext<T = unknown> {
  readonly $implicit: SdMapPanelItem<T>;
  readonly item: SdMapPanelItem<T>;
  /** Closes the detail card; the item stays selected. */
  readonly close: () => void;
}

/** `sdMapPanelEmptyTemplate` has no context. */
export type SdMapPanelEmptyTemplateContext = Record<string, never>;
