import { Injectable } from '@angular/core';
import type { AutoidScannedElement } from '../models/autoid-element.model';

const ATTR = 'data-sd-autoid-highlight';
const PRIMARY = 'var(--sd-primary, #005cbb)';
const MARKERS = {
  ok: { color: 'var(--sd-success, #2e7d32)', background: 'var(--sd-success-light, #d8f0d3)', style: 'solid' },
  duplicate: { color: 'var(--sd-error, #ba1a1a)', background: 'var(--sd-error-light, #ffdad6)', style: 'solid' },
  missing: { color: 'var(--sd-warning, #a66300)', background: 'var(--sd-warning-light, #ffddb0)', style: 'dashed' },
} as const;
type Marker = keyof typeof MARKERS;

@Injectable()
export class SdAutoidHighlightService {
  readonly #restore = new Map<HTMLElement, () => void>();
  #active?: { node: HTMLElement; restore: () => void };

  apply(rows: readonly AutoidScannedElement[]): void {
    this.clear();
    const markers = new Map<HTMLElement, Marker>();
    for (const { element, node, root } of rows) {
      const host = element.missingAutoid ? node : this.#target(node, root);
      const marker = element.duplicate ? 'duplicate' : element.missingAutoid ? 'missing' : 'ok';
      const previous = markers.get(host);
      if (!previous || marker === 'duplicate') markers.set(host, marker);
    }
    for (const [node, marker] of markers) this.#paint(node, marker);
  }

  applyActive(node: HTMLElement): void {
    if (this.#active?.node === node) return;
    this.clearActive();
    const { outline, outlineOffset, boxShadow } = node.style;
    this.#active = { node, restore: () => Object.assign(node.style, { outline, outlineOffset, boxShadow }) };
    node.style.outline = `2px solid ${PRIMARY}`;
    node.style.outlineOffset = '2px';
    node.style.boxShadow = `0 0 0 5px color-mix(in srgb, ${PRIMARY} 18%, transparent)`;
  }

  clearActive(): void {
    this.#active?.restore();
    this.#active = undefined;
  }

  clear(): void {
    this.clearActive();
    for (const restore of this.#restore.values()) restore();
    this.#restore.clear();
  }

  #target(node: HTMLElement, root: HTMLElement): HTMLElement {
    for (let current: HTMLElement | null = node; current && current !== root; current = current.parentElement) {
      if (current.tagName.toLowerCase().startsWith('sd-')) return current;
    }
    return node;
  }

  #paint(node: HTMLElement, marker: Marker): void {
    const { outline, outlineOffset, backgroundColor, borderRadius } = node.style;
    const previous = node.getAttribute(ATTR);
    this.#restore.set(node, () => {
      Object.assign(node.style, { outline, outlineOffset, backgroundColor, borderRadius });
      if (previous === null) node.removeAttribute(ATTR);
      else node.setAttribute(ATTR, previous);
    });
    const { color, style, background } = MARKERS[marker];
    node.style.outline = `2px ${style} ${color}`;
    node.style.outlineOffset = '2px';
    node.style.backgroundColor = background;
    if (!node.style.borderRadius) node.style.borderRadius = '6px';
    node.setAttribute(ATTR, marker);
  }
}
