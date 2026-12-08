import { NgZone } from '@angular/core';
import { ComponentFixture, TestBed, flushMicrotasks } from '@angular/core/testing';
import { SdMapPanel } from './map-panel.component';
import type { SdMapPanelAdapter, SdMapPanelContext, SdMapPanelHandle, SdMapPanelItem, SdMapPanelMarker } from './map-panel.model';

// Spec fixtures of sd-map-panel: a fake adapter that records every call. Spec-only, not exported by the entry point.

export type FakeMapCall =
  | { readonly method: 'mount'; readonly host: HTMLElement }
  | { readonly method: 'setItems'; readonly ids: readonly string[]; readonly markers: readonly SdMapPanelMarker<unknown>[] }
  | { readonly method: 'highlight'; readonly id: string | null }
  | { readonly method: 'focus'; readonly id: string }
  | { readonly method: 'fitBounds'; readonly ids: readonly string[] | undefined }
  | { readonly method: 'resize' }
  | { readonly method: 'destroy'; readonly handle: number };

export interface FakeMapAdapterOptions {
  /** `'resolve'` (default) resolves at once; `'pending'` waits for `resolve()` / `reject()`; `'reject'` rejects. */
  readonly mode?: 'resolve' | 'pending' | 'reject';
  readonly error?: unknown;
  /** Makes one handle method throw. */
  readonly throwOn?: 'setItems' | 'highlight' | 'focus' | 'fitBounds' | 'resize';
}

/** A fake adapter: records calls, remembers the context and the host, and records whether calls ran in the zone. */
export class FakeMapAdapter implements SdMapPanelAdapter {
  readonly calls: FakeMapCall[] = [];
  /** `NgZone.isInAngularZone()` at each adapter call. */
  readonly inZone: boolean[] = [];
  context: SdMapPanelContext | null = null;
  host: HTMLElement | null = null;
  #handles = 0;
  #pending: { resolve: (handle: SdMapPanelHandle<unknown>) => void; reject: (error: unknown) => void } | null = null;
  mode: 'resolve' | 'pending' | 'reject';

  constructor(private readonly options: FakeMapAdapterOptions = {}) {
    this.mode = options.mode ?? 'resolve';
  }

  mount<T>(host: HTMLElement, context: SdMapPanelContext): Promise<SdMapPanelHandle<T>> {
    this.#record({ method: 'mount', host });
    this.context = context;
    this.host = host;
    const handle = this.#handle() as SdMapPanelHandle<T>;
    if (this.mode === 'reject') return Promise.reject(this.options.error ?? new Error('mount failed'));
    if (this.mode === 'pending') {
      return new Promise<SdMapPanelHandle<T>>((resolve, reject) => {
        this.#pending = { resolve: value => resolve(value as SdMapPanelHandle<T>), reject };
      });
    }
    return Promise.resolve(handle);
  }

  /** Resolves a pending mount with a new handle. */
  resolve(): void {
    this.#pending?.resolve(this.#handle());
    this.#pending = null;
  }

  reject(error: unknown): void {
    this.#pending?.reject(error);
    this.#pending = null;
  }

  count(method: FakeMapCall['method']): number {
    return this.calls.filter(call => call.method === method).length;
  }

  last<M extends FakeMapCall['method']>(method: M): Extract<FakeMapCall, { method: M }> | undefined {
    return [...this.calls].reverse().find(call => call.method === method) as Extract<FakeMapCall, { method: M }> | undefined;
  }

  of<M extends FakeMapCall['method']>(method: M): Extract<FakeMapCall, { method: M }>[] {
    return this.calls.filter(call => call.method === method) as Extract<FakeMapCall, { method: M }>[];
  }

  #handle(): SdMapPanelHandle<unknown> {
    const number = ++this.#handles;
    const throwOn = this.options.throwOn;
    const guard = (method: string): void => {
      if (throwOn === method) throw new Error(`${method} failed`);
    };
    return {
      setItems: markers => {
        this.#record({ method: 'setItems', ids: markers.map(marker => marker.id), markers });
        guard('setItems');
      },
      highlight: id => {
        this.#record({ method: 'highlight', id });
        guard('highlight');
      },
      focus: id => {
        this.#record({ method: 'focus', id });
        guard('focus');
      },
      fitBounds: ids => {
        this.#record({ method: 'fitBounds', ids });
        guard('fitBounds');
      },
      resize: () => {
        this.#record({ method: 'resize' });
        guard('resize');
      },
      destroy: () => this.#record({ method: 'destroy', handle: number }),
    };
  }

  #record(call: FakeMapCall): void {
    this.calls.push(call);
    this.inZone.push(NgZone.isInAngularZone());
  }
}

export interface Unit {
  readonly code: string;
}

/** Nine items: three layers, one without a position (03), one without a layer (09). */
export function sampleItems(now = Date.now()): SdMapPanelItem<Unit>[] {
  const at = (minutes: number): Date => new Date(now - minutes * 60_000);
  return [
    {
      id: '01',
      title: 'Xe 01',
      subtitle: 'Team A',
      label: '01',
      color: 'primary',
      layer: 'vehicle',
      position: { lat: 10.78, lng: 106.7 },
      updatedAt: at(1),
      data: { code: 'V01' },
    },
    {
      id: '02',
      title: 'Xe 02',
      subtitle: 'Team A',
      label: '02',
      color: 'primary',
      layer: 'vehicle',
      position: { lat: 10.8, lng: 106.66 },
      updatedAt: at(2),
      data: { code: 'V02' },
    },
    {
      id: '03',
      title: 'Xe 03',
      subtitle: 'Team B',
      label: '03',
      color: 'primary',
      layer: 'vehicle',
      position: null,
      data: { code: 'V03' },
    },
    {
      id: '04',
      title: 'Drop 04',
      label: '04',
      color: 'success',
      layer: 'drop',
      position: { lat: 10.76, lng: 106.68 },
      data: { code: 'D04' },
    },
    {
      id: '05',
      title: 'Drop 05',
      label: '05',
      color: 'success',
      layer: 'drop',
      position: { lat: 10.75, lng: 106.71 },
      data: { code: 'D05' },
    },
    {
      id: '06',
      title: 'Drop 06',
      label: '06',
      color: 'success',
      layer: 'drop',
      position: { lat: 10.82, lng: 106.62 },
      data: { code: 'D06' },
    },
    {
      id: '07',
      title: 'Depot 07',
      label: 'K7',
      color: 'warning',
      layer: 'depot',
      position: { lat: 10.85, lng: 106.75 },
      data: { code: 'K07' },
    },
    {
      id: '08',
      title: 'Depot 08',
      label: 'K8',
      color: 'warning',
      layer: 'depot',
      position: { lat: 10.73, lng: 106.6 },
      data: { code: 'K08' },
    },
    { id: '09', title: 'Meeting point 09', label: '09', color: 'info', position: { lat: 10.79, lng: 106.69 }, data: { code: 'P09' } },
  ];
}

export const SAMPLE_LAYERS = [
  { id: 'vehicle', label: 'Vehicles', color: 'primary' },
  { id: 'drop', label: 'Drops', color: 'success' },
  { id: 'depot', label: 'Depots', color: 'warning' },
] as const;

/** A panel created through TestBed, with the inputs set before the first change detection. */
export interface MapPanelHarness {
  readonly fixture: ComponentFixture<SdMapPanel<Unit>>;
  readonly panel: SdMapPanel<Unit>;
  readonly host: HTMLElement;
  /** Change detection, microtasks (the mount promise), change detection again. Call inside `fakeAsync`. */
  settle(): void;
  set(name: string, value: unknown): void;
  slot(): HTMLElement | null;
  options(): HTMLElement[];
  option(id: string): HTMLElement | null;
  detail(): HTMLElement | null;
  status(): HTMLElement | null;
}

/** `width` sizes the host (the panel measures it before mounting); 1200px is the wide layout. */
export function createMapPanel(inputs: Record<string, unknown>, { width = 1200, height = 560 } = {}): MapPanelHarness {
  const fixture = TestBed.createComponent(SdMapPanel<Unit>);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  const host = fixture.nativeElement as HTMLElement;
  host.style.width = `${width}px`;
  host.style.height = `${height}px`;
  const settle = (): void => {
    fixture.detectChanges();
    flushMicrotasks();
    fixture.detectChanges();
    flushMicrotasks();
    fixture.detectChanges();
  };
  return {
    fixture,
    panel: fixture.componentInstance,
    host,
    settle,
    set: (name, value) => {
      fixture.componentRef.setInput(name, value);
      settle();
    },
    slot: () => host.querySelector<HTMLElement>('.sd-map-panel__slot'),
    options: () => Array.from(host.querySelectorAll<HTMLElement>('[role="option"]')),
    option: id => host.querySelector<HTMLElement>(`[data-map-panel-option="${encodeURIComponent(id)}"]`),
    detail: () => host.querySelector<HTMLElement>('.sd-map-panel__detail'),
    status: () => host.querySelector<HTMLElement>('.sd-map-panel__sr-only[role="status"]'),
  };
}

export function key(target: Element, name: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}
