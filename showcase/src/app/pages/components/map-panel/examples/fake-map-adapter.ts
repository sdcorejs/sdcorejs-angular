import type {
  SdMapPanelAdapter,
  SdMapPanelContext,
  SdMapPanelHandle,
  SdMapPanelMarker,
} from '@sdcorejs/angular/components/map-panel';

// A fake map adapter for the Showcase: it draws the markers in an SVG of its own, from their coordinates, with a grid
// and a few streets. No engine, no tile, no network request. A real application writes the same adapter around the
// map engine it installs (see sd-map-panel.md, "Adapter contract").

const SVG = 'http://www.w3.org/2000/svg';
/** World units per degree (equirectangular projection). */
const SCALE = 1000;
/** Marker radius in screen pixels, at any zoom. */
const RADIUS = 14;

export type FakeMapMode = 'ready' | 'loading' | 'fail-once' | 'fail';

export interface FakeMapAdapterOptions {
  /** `ready`: draws after `delay`; `loading`: never finishes; `fail-once`: the first mount rejects; `fail`: always. */
  readonly mode?: FakeMapMode;
  readonly delay?: number;
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The fake adapter; one instance per configuration, since the panel mounts each adapter once. */
export class DemoFakeMapAdapter implements SdMapPanelAdapter {
  #attempts = 0;

  constructor(private readonly options: FakeMapAdapterOptions = {}) {}

  mount<T>(host: HTMLElement, context: SdMapPanelContext): Promise<SdMapPanelHandle<T>> {
    const attempt = ++this.#attempts;
    const mode = this.options.mode ?? 'ready';
    return new Promise((resolve, reject) => {
      if (mode === 'loading') return;
      setTimeout(() => {
        if (mode === 'fail' || (mode === 'fail-once' && attempt === 1)) reject(new Error('The demo map could not start.'));
        else resolve(fakeMap<T>(host, context));
      }, this.options.delay ?? 150);
    });
  }
}

const x = (lng: number): number => (lng + 180) * SCALE;
const y = (lat: number): number => (90 - lat) * SCALE;

function fakeMap<T>(host: HTMLElement, context: SdMapPanelContext): SdMapPanelHandle<T> {
  const svg = document.createElementNS(SVG, 'svg');
  // The list is the accessible equivalent of the map: the drawing itself is hidden from assistive technology.
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.setAttribute('data-fake-map', '');
  Object.assign(svg.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' });
  const ground = document.createElementNS(SVG, 'g');
  const layer = document.createElementNS(SVG, 'g');
  svg.append(ground, layer);
  host.append(svg);

  let markers: readonly SdMapPanelMarker<T>[] = [];
  let highlighted: string | null = null;
  let focused: string | null = null;
  let view: Box = { x: x(106.6), y: y(10.86), width: 200, height: 140 };

  const onClick = (event: MouseEvent): void => {
    const id = (event.target as Element).closest('[data-marker-id]')?.getAttribute('data-marker-id');
    if (id) context.select(id);
  };
  svg.addEventListener('click', onClick);

  const bounds = (ids?: readonly string[]): Box | null => {
    const shown = ids ? markers.filter(marker => ids.includes(marker.id)) : markers;
    if (!shown.length) return null;
    const xs = shown.map(marker => x(marker.position.lng));
    const ys = shown.map(marker => y(marker.position.lat));
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const width = Math.max(Math.max(...xs) - minX, 20);
    const height = Math.max(Math.max(...ys) - minY, 20);
    return { x: minX - width * 0.15, y: minY - height * 0.15, width: width * 1.3, height: height * 1.3 };
  };

  const drawGround = (): void => {
    ground.replaceChildren();
    const area = document.createElementNS(SVG, 'rect');
    Object.entries({ x: view.x - view.width, y: view.y - view.height, width: view.width * 3, height: view.height * 3 }).forEach(([name, value]) =>
      area.setAttribute(name, String(value))
    );
    area.style.fill = 'var(--sd-surface-muted)';
    ground.append(area);
    // Streets every 0.02°, and a "river" across the area.
    const step = 20;
    const lines = document.createElementNS(SVG, 'path');
    let d = '';
    for (let gx = Math.floor((view.x - view.width) / step) * step; gx < view.x + view.width * 2; gx += step) {
      d += `M${gx} ${view.y - view.height}V${view.y + view.height * 2}`;
    }
    for (let gy = Math.floor((view.y - view.height) / step) * step; gy < view.y + view.height * 2; gy += step) {
      d += `M${view.x - view.width} ${gy}H${view.x + view.width * 2}`;
    }
    lines.setAttribute('d', d);
    lines.setAttribute('vector-effect', 'non-scaling-stroke');
    Object.assign(lines.style, { stroke: 'var(--sd-border)', strokeWidth: '1', fill: 'none' });
    const river = document.createElementNS(SVG, 'path');
    river.setAttribute('d', `M${x(106.6)} ${y(10.84)} C ${x(106.68)} ${y(10.8)}, ${x(106.7)} ${y(10.77)}, ${x(106.78)} ${y(10.73)}`);
    river.setAttribute('vector-effect', 'non-scaling-stroke');
    Object.assign(river.style, { stroke: 'var(--sd-info-light)', strokeWidth: '10', fill: 'none', strokeLinecap: 'round' });
    ground.append(lines, river);
  };

  const draw = (): void => {
    svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.width} ${view.height}`);
    drawGround();
    const pixels = Math.max(host.clientWidth, 1);
    const ratio = Math.max(view.width / pixels, view.height / Math.max(host.clientHeight, 1));
    const stale = getComputedStyle(host).getPropertyValue('--sd-map-panel-marker-stale').trim() || 'gray';
    layer.replaceChildren(
      ...markers.map(marker => {
        const group = document.createElementNS(SVG, 'g');
        group.setAttribute('data-marker-id', marker.id);
        group.setAttribute('data-stale', String(marker.stale));
        group.setAttribute('transform', `translate(${x(marker.position.lng)} ${y(marker.position.lat)}) scale(${ratio})`);
        group.style.cursor = 'pointer';
        const color = marker.color ?? 'secondary';
        if (marker.id === highlighted || marker.id === focused) {
          const ring = document.createElementNS(SVG, 'circle');
          ring.setAttribute('r', String(RADIUS + 6));
          Object.assign(ring.style, { fill: 'none', stroke: 'var(--sd-focus-ring-color)', strokeWidth: marker.id === focused ? '4' : '3' });
          group.append(ring);
        }
        const dot = document.createElementNS(SVG, 'circle');
        dot.setAttribute('r', String(RADIUS));
        Object.assign(dot.style, {
          fill: marker.stale ? stale : `var(--sd-${color})`,
          stroke: 'var(--sd-surface)',
          strokeWidth: '2',
        });
        const label = document.createElementNS(SVG, 'text');
        label.textContent = marker.label ?? marker.title.slice(0, 2);
        label.setAttribute('text-anchor', 'middle');
        label.setAttribute('dominant-baseline', 'central');
        Object.assign(label.style, {
          fill: marker.stale ? 'var(--sd-surface)' : `var(--sd-${color}-contrast)`,
          fontSize: '10px',
          fontWeight: '600',
          fontFamily: 'inherit',
          pointerEvents: 'none',
        });
        group.append(dot, label);
        return group;
      })
    );
  };

  const fit = (ids?: readonly string[]): void => {
    view = bounds(ids) ?? view;
    draw();
  };

  return {
    setItems: next => {
      const first = !markers.length;
      markers = next;
      if (first) fit();
      else draw();
    },
    highlight: id => {
      highlighted = id;
      draw();
    },
    focus: id => {
      const marker = markers.find(candidate => candidate.id === id);
      if (!marker) return;
      focused = id;
      // Pan without animation: the centre moves to the marker at the current zoom.
      view = { ...view, x: x(marker.position.lng) - view.width / 2, y: y(marker.position.lat) - view.height / 2 };
      draw();
    },
    fitBounds: ids => fit(ids),
    resize: () => draw(),
    destroy: () => {
      svg.removeEventListener('click', onClick);
      svg.remove();
    },
  };
}
