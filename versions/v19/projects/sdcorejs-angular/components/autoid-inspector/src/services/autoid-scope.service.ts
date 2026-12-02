import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { of, startWith, switchMap } from 'rxjs';
import { SdTabRouterService } from '@sdcorejs/angular/components/tab-router';
import type { SdTabInfo } from '@sdcorejs/angular/components/tab-router';
import type { AutoidScanRoot } from '../models/autoid-element.model';
import type { SdAutoidInspectorConfiguration } from '../models/autoid-inspector-config.model';

const OUTLET = 'sd-tab-router-outlet';
const OVERLAY_CONTAINER = '.cdk-overlay-container';
const OVERLAY_PANE = '.cdk-overlay-pane';
const TITLE = '[mat-dialog-title], .mat-mdc-dialog-title, .sd-modal-title, .sd-side-drawer-title, [cdk-dialog-title]';

export interface AutoidScope {
  roots: AutoidScanRoot[];
  tabName: string;
  tabIcon: string;
  path: string;
  inactiveTabs: number;
}

@Injectable()
export class SdAutoidScopeService {
  readonly #document = inject(DOCUMENT);
  readonly #router = inject(SdTabRouterService, { optional: true });
  readonly #ids = new WeakMap<HTMLElement, number>();
  #sequence = 0;

  readonly tabInfoChanges =
    this.#router?.currentTabChanges.pipe(switchMap(tab => (tab ? tab.tabInfoChanges.pipe(startWith(undefined)) : of(undefined)))) ??
    of(undefined);

  resolve(config: SdAutoidInspectorConfiguration, inspector: HTMLElement, info?: SdTabInfo): AutoidScope {
    const doc = this.#document;
    const tab = this.#router?.currentTab;
    const candidate = tab && doc.getElementById(tab.key);
    const activePane = candidate?.closest(OUTLET) ? candidate : doc.querySelector<HTMLElement>(`${OUTLET} .tab-router__pane.active`);
    const outlet = activePane?.closest(OUTLET);
    const overlayContainers = [...doc.querySelectorAll<HTMLElement>(OVERLAY_CONTAINER)];
    const title = info?.name || doc.title || 'Trang';
    const page = activePane ?? config.root ?? doc.body;
    const excluded = [inspector, ...overlayContainers];
    const roots: AutoidScanRoot[] = [];

    if (config.includeOverlays ?? true) {
      const panes = overlayContainers.flatMap(container => [...container.querySelectorAll<HTMLElement>(OVERLAY_PANE)]).reverse();
      for (const pane of panes) {
        if (
          !pane.childElementCount ||
          pane.matches('[hidden], [aria-hidden="true"]') ||
          pane.querySelector('mat-tooltip-component, [role="tooltip"]')
        )
          continue;
        const id = this.#id(pane);
        const label = this.#overlayTitle(pane) || `Lớp nổi ${roots.length + 1}`;
        roots.push({ el: pane, region: { id: `overlay:${id}`, kind: 'overlay', title: label }, excluded: [inspector] });
      }
    }

    if (page) {
      const inactive = [...page.querySelectorAll<HTMLElement>(`${OUTLET} .tab-router__pane:not(.active)`)];
      roots.push({
        el: page,
        region: { id: `page:${this.#id(page)}`, kind: 'page', title: 'Trang' },
        excluded: [...excluded, ...inactive],
      });
    }
    if (config.includeShell && doc.body && page !== doc.body) {
      roots.push({
        el: doc.body,
        region: { id: 'shell', kind: 'shell', title: 'Khung app' },
        excluded: [...excluded, ...(outlet ? [outlet as HTMLElement] : [page])],
      });
    }
    return {
      roots,
      tabName: title,
      tabIcon: info?.icon ?? 'tab',
      path: (doc.location?.pathname ?? '') + (doc.location?.search ?? ''),
      inactiveTabs: outlet?.querySelectorAll('.tab-router__pane:not(.active)').length ?? 0,
    };
  }

  observeOverlays(onChange: () => void): () => void {
    const doc = this.#document;
    if (!doc.body || typeof MutationObserver === 'undefined') return () => undefined;
    let observed = new Set<Element>();
    const sync = () => {
      const next = new Set<Element>([doc.body, ...doc.querySelectorAll(`${OVERLAY_CONTAINER}, ${OVERLAY_CONTAINER} ${OVERLAY_PANE}`)]);
      if (next.size === observed.size && [...next].every(node => observed.has(node))) return false;
      observer.disconnect();
      for (const node of next) observer.observe(node, { childList: true });
      observed = next;
      return true;
    };
    const observer = new MutationObserver(records => {
      const changedRoots = sync();
      if (changedRoots || records.some(record => record.target !== doc.body)) onChange();
    });
    sync();
    return () => observer.disconnect();
  }

  #id(el: HTMLElement): number {
    const existing = this.#ids.get(el);
    if (existing !== undefined) return existing;
    const id = ++this.#sequence;
    this.#ids.set(el, id);
    return id;
  }

  #overlayTitle(pane: HTMLElement): string | undefined {
    const dialog = pane.querySelector('[role="dialog"], [role="alertdialog"]');
    const labelledBy = dialog?.getAttribute('aria-labelledby')?.trim().split(/\s+/u) ?? [];
    const title = labelledBy
      .map(id => this.#document.getElementById(id)?.textContent?.trim())
      .filter(Boolean)
      .join(' ');
    return (
      title ||
      pane.querySelector(TITLE)?.textContent?.trim() ||
      dialog?.getAttribute('aria-label')?.trim() ||
      pane.querySelector('[data-autoid]')?.getAttribute('data-autoid') ||
      undefined
    );
  }
}
