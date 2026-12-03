import { Injectable } from '@angular/core';
import type {
  AutoidElement,
  AutoidElementState,
  AutoidRegion,
  AutoidScannedElement,
  AutoidScanResult,
  AutoidScanRoot,
} from '../models/autoid-element.model';

@Injectable({ providedIn: 'root' })
export class SdAutoidScannerService {
  scan(roots: readonly AutoidScanRoot[], requireSelectors: readonly string[] = []): AutoidScanResult {
    const rows: AutoidScannedElement[] = [];
    const regions: AutoidRegion[] = [];
    const counts = new Map<string, number>();
    const selectors = requireSelectors.join(',');

    for (const root of roots) {
      const groups = new Map<string, AutoidScannedElement[]>([[root.region.id, []]]);
      const regionByTable = new Map<HTMLElement, AutoidRegion>();
      const tablesByScope = new Map<string, number>();
      regions.push(root.region);
      const add = (node: HTMLElement, autoid: string) => {
        let region = root.region;
        const table = root.region.kind === 'shell' || node.matches('sd-table') ? null : node.closest<HTMLElement>('sd-table');
        const tableScope = table?.getAttribute('data-autoid');
        if (table && tableScope && root.el.contains(table)) {
          const existing = regionByTable.get(table);
          if (existing) {
            region = existing;
          } else {
            const ordinal = (tablesByScope.get(tableScope) ?? 0) + 1;
            tablesByScope.set(tableScope, ordinal);
            region = { id: `${root.region.id}:table:${tableScope}:${ordinal}`, title: 'Bảng', kind: 'table', scope: tableScope };
            regionByTable.set(table, region);
            regions.push(region);
            groups.set(region.id, []);
          }
        }
        const tag = node.tagName.toLowerCase();
        const element: AutoidElement = {
          region: region.id,
          visible: node.checkVisibility?.({ checkOpacity: false, checkVisibilityCSS: true }) ?? node.getClientRects().length > 0,
          stt: 0,
          name: this.resolveName(node, root.el),
          autoid,
          tag: autoid ? this.resolveSdTag(node, root.el) : tag,
          text: this.resolveText(node),
          xpath: autoid ? `//*[@data-autoid="${autoid}"]` : this.fallbackXpath(node, tag),
          duplicate: false,
          state: this.readState(node),
          tableScope: region.scope,
        };
        if (autoid) {
          counts.set(autoid, (counts.get(autoid) ?? 0) + 1);
        } else {
          element.missingAutoid = true;
          element.warning = 'Thiếu data-autoid — dùng xpath fallback theo tag (dev nên bổ sung autoid)';
        }
        groups.get(region.id)?.push({ element, node, root: root.el });
      };
      const inScope = (node: HTMLElement) =>
        !node.closest('sd-autoid-inspector') && !root.excluded?.some(excluded => excluded.contains(node));
      for (const node of root.el.querySelectorAll<HTMLElement>('[data-autoid]')) {
        const autoid = node.getAttribute('data-autoid');
        if (autoid && inScope(node)) add(node, autoid);
      }
      if (selectors) {
        for (const node of root.el.querySelectorAll<HTMLElement>(selectors)) {
          if (inScope(node) && !node.hasAttribute('data-autoid') && !node.querySelector('[data-autoid]')) add(node, '');
        }
      }
      for (const group of groups.values()) rows.push(...group);
    }

    rows.forEach(({ element }, index) => {
      element.stt = index + 1;
      element.duplicate = (counts.get(element.autoid) ?? 0) > 1;
    });
    return { rows, regions };
  }

  /** XPath theo vị trí thẻ trong document, vd `(//sd-button)[2]`, khi không có autoid. */
  private fallbackXpath(node: HTMLElement, tag: string): string {
    const index = [...node.ownerDocument.querySelectorAll(tag)].indexOf(node);
    return `(//${tag})[${Math.max(0, index) + 1}]`;
  }

  private readState(node: HTMLElement): AutoidElementState {
    const get = (n: string): string | undefined => {
      const v = node.getAttribute(n);
      return v === null ? undefined : v;
    };
    return {
      disabled: get('data-disabled'),
      loading: get('data-loading'),
      empty: get('data-empty'),
      invalid: get('data-invalid'),
      opened: get('data-opened'),
      count: get('data-count'),
      dataValue: get('data-value'),
      required: get('data-required'),
      maxlength: get('data-maxlength'),
      minlength: get('data-minlength'),
      pattern: get('data-pattern'),
      errorMessage: get('data-error-message'),
      type: get('data-type'),
      title: get('data-title'),
      message: get('data-message'),
    };
  }

  private resolveName(node: HTMLElement, root: HTMLElement): string {
    if (node.id) {
      // CSS.escape phòng id chứa ký tự đặc biệt làm vỡ selector.
      const sel = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(node.id) : node.id;
      const label = root.querySelector(`label[for="${sel}"]`);
      const text = label?.textContent?.trim();
      if (text) return text;
    }
    return node.getAttribute('aria-label')?.trim() ?? node.getAttribute('placeholder')?.trim() ?? node.getAttribute('title')?.trim() ?? '';
  }

  private resolveSdTag(node: HTMLElement, root: HTMLElement): string {
    let cur: HTMLElement | null = node;
    while (cur && cur !== root) {
      const tag = cur.tagName.toLowerCase();
      if (tag.startsWith('sd-')) return tag;
      cur = cur.parentElement;
    }
    return node.tagName.toLowerCase();
  }

  private resolveText(node: HTMLElement): string {
    const input = node as HTMLInputElement;
    if (typeof input.value === 'string' && input.value) return input.value;
    return (node.textContent ?? '').trim().slice(0, 80);
  }
}
