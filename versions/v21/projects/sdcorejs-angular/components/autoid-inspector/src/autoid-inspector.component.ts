import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRouteSnapshot, Router } from '@angular/router';
import { SdButton } from '@sdcorejs/angular/components/button';
import { SdIcon } from '@sdcorejs/angular/modules/icon';
import type { SdTabInfo } from '@sdcorejs/angular/components/tab-router';
import { ɵSdSearchField, ɵSdSearchFieldInputDirective } from '@sdcorejs/angular/forms/directives';
import { SdSegmentedComponent, SdSegmentedModel } from '@sdcorejs/angular/forms/segmented';
import type { AutoidScannedElement, AutoidScanResult } from './models/autoid-element.model';
import type { AutoidBundle, AutoidExportFormat, AutoidExportMeta, AutoidStep } from './models/autoid-export-format.model';
import {
  AUTOID_DEFAULT_REQUIRE_SELECTORS,
  SD_AUTOID_INSPECTOR_CONFIGURATION,
  SdAutoidInspectorConfiguration,
} from './models/autoid-inspector-config.model';
import { SdAutoidAuditService } from './services/autoid-audit.service';
import {
  AUTOID_EXPORT_FORMATS,
  SdAutoidExportService,
  autoidConstraints,
  autoidStates,
  autoidValue,
} from './services/autoid-export.service';
import { SdAutoidHighlightService } from './services/autoid-highlight.service';
import { SdAutoidScannerService } from './services/autoid-scanner.service';
import { AutoidScope, SdAutoidScopeService } from './services/autoid-scope.service';

const STORAGE_KEY = 'sd-autoid-inspector.steps';
const FORMATS = [
  { value: 'md', label: 'Markdown cho AI' },
  { value: 'json', label: 'JSON' },
  { value: 'csv', label: 'CSV' },
] as const;
const GROUP_ICONS = { overlay: 'web_asset', page: 'web', table: 'table_chart', shell: 'dock_to_left' };

@Component({
  selector: 'sd-autoid-inspector',
  templateUrl: './autoid-inspector.component.html',
  styleUrl: './autoid-inspector.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [SdIcon, SdButton, ɵSdSearchField, ɵSdSearchFieldInputDirective, SdSegmentedComponent, MatTooltipModule],
  providers: [SdAutoidHighlightService, SdAutoidScopeService],
})
export class SdAutoidInspector implements OnDestroy {
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly config = input<SdAutoidInspectorConfiguration | undefined>(undefined);

  readonly #document = inject(DOCUMENT);
  readonly #inspectorElement = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #router = inject(Router, { optional: true });
  readonly #injectedConfig = inject(SD_AUTOID_INSPECTOR_CONFIGURATION, { optional: true });
  readonly #scopeService = inject(SdAutoidScopeService);
  readonly #scanner = inject(SdAutoidScannerService);
  readonly #auditService = inject(SdAutoidAuditService);
  readonly #highlight = inject(SdAutoidHighlightService);
  readonly #export = inject(SdAutoidExportService);
  readonly #effectiveConfig = computed(() => {
    const local = this.config();
    const global = this.#injectedConfig;
    return {
      root: local?.root ?? global?.root,
      extraRequireSelectors: [...(global?.extraRequireSelectors ?? []), ...(local?.extraRequireSelectors ?? [])],
      includeOverlays: local?.includeOverlays ?? global?.includeOverlays ?? true,
      includeShell: local?.includeShell ?? global?.includeShell ?? false,
    };
  });

  readonly open = signal(false);
  readonly highlightOn = signal(true);
  protected readonly view = signal<'list' | 'export'>('list');
  protected readonly dismissed = signal(false);
  protected readonly filter = signal('');
  protected readonly issuesOnly = signal(false);
  protected readonly picking = signal(false);
  protected readonly toast = signal('');
  protected readonly format = signal<AutoidExportFormat>('md');
  protected readonly selected = signal<HTMLElement | undefined>(undefined);
  protected readonly activeLabel = signal<{ text: string; top: number; left: number; above: boolean } | undefined>(undefined);
  protected readonly scope = signal<AutoidScope>({ roots: [], tabName: '', tabIcon: 'tab', path: '', inactiveTabs: 0 });
  readonly #scan = signal<AutoidScanResult>({ rows: [], regions: [] });
  readonly elements = computed(() => this.#scan().rows.map(row => row.element));
  readonly audit = computed(() => this.#auditService.audit(this.#scan().rows));
  readonly #collapsed = signal(new Set<string>());
  readonly #excluded = signal(new Set<string>());
  readonly #generatedAt = signal(new Date().toISOString());
  protected readonly listElement = viewChild<ElementRef<HTMLElement>>('list');
  readonly #restored = this.#loadBundle();
  readonly #steps = signal<AutoidStep[]>(this.#restored.steps);
  readonly steps = this.#steps.asReadonly();
  protected readonly requirement = signal(this.#restored.requirement);
  protected readonly stepTotal = computed(() => this.steps().reduce((count, step) => count + step.elements.length, 0));
  protected readonly stepSummary = computed(() =>
    this.steps().length ? `${this.steps().length} bước · ${this.stepTotal()} phần tử` : 'Gói trống'
  );
  protected readonly stepLabel = computed(() => {
    const { tabName, roots } = this.scope();
    const overlay = roots.find(root => root.region.kind === 'overlay');
    return overlay ? `${tabName} · ${overlay.region.title}` : tabName;
  });
  protected readonly canAddCurrentStep = computed(() => !this.steps().some(step => step.label === this.stepLabel()));
  protected readonly output = computed(() => this.#export.serialize(this.#bundle(), this.format()));
  protected readonly outputSize = computed(() => {
    const contents = this.output();
    return `${contents.split('\n').length} dòng · ${(new Blob([contents]).size / 1024).toFixed(1)} KB`;
  });
  protected readonly formats = FORMATS;
  protected readonly groupIcons = GROUP_ICONS;
  protected readonly autoidConstraints = autoidConstraints;
  protected readonly autoidValue = autoidValue;
  protected readonly issueSummary = computed(() => {
    const { missingCount, duplicateCount } = this.audit();
    return [missingCount ? `${missingCount} thiếu autoid` : '', duplicateCount ? `${duplicateCount} autoid trùng` : '']
      .filter(Boolean)
      .join(' · ');
  });
  protected readonly filtered = computed(() => {
    const text = this.filter().trim().toLowerCase();
    return this.#scan().rows.filter(({ element }) => {
      if (this.issuesOnly() && !element.duplicate && !element.missingAutoid) return false;
      return !text || [element.name, element.autoid, element.tag].some(value => value.toLowerCase().includes(text));
    });
  });
  readonly #rowsByNode = computed(() => new Map(this.#scan().rows.map(row => [row.node, row])));
  protected readonly groups = computed(() => {
    const rowsByRegion = new Map<string, AutoidScannedElement[]>();
    for (const row of this.filtered()) {
      const id = row.element.region;
      const group = rowsByRegion.get(id);
      if (group) group.push(row);
      else rowsByRegion.set(id, [row]);
    }
    return this.#scan().regions.flatMap(region => {
      const rows = rowsByRegion.get(region.id);
      return rows ? [{ ...region, rows, collapsed: this.#collapsed().has(region.id), included: !this.#excluded().has(region.id) }] : [];
    });
  });

  #tabInfo?: SdTabInfo;
  #refreshTimer?: ReturnType<typeof setTimeout>;
  #toastTimer?: ReturnType<typeof setTimeout>;
  #scrollFrame?: number;
  #scanned = false;
  #lastCursor = '';
  #sequence = 0;
  readonly #observeStop = this.#scopeService.observeOverlays(() => {
    if (this.#effectiveConfig().includeOverlays) this.#scheduleRefresh();
  });
  readonly #tabSubscription = this.#scopeService.tabInfoChanges.subscribe(info => {
    this.#tabInfo = info;
    this.#scheduleRefresh();
  });

  constructor() {
    effect(() => {
      const disabled = this.disabled();
      this.#effectiveConfig();
      untracked(() => {
        if (!disabled) this.#scheduleRefresh();
        else {
          clearTimeout(this.#refreshTimer);
          this.closePanel();
          this.#highlight.clear();
          this.#scanned = false;
        }
      });
    });
  }

  togglePanel = (): void => {
    if (this.open()) this.closePanel();
    else this.openPanel();
  };

  openPanel = (): void => {
    if (this.disabled()) return;
    this.view.set('list');
    this.open.set(true);
    this.refresh();
  };

  closePanel = (): void => {
    this.stopPick();
    this.clearActive();
    this.open.set(false);
  };

  refresh = (): void => {
    clearTimeout(this.#refreshTimer);
    this.clearActive();
    this.#highlight.clear();
    const config = this.#effectiveConfig();
    const scope = this.#scopeService.resolve(config, this.#inspectorElement.nativeElement, this.#tabInfo);
    this.scope.set(scope);
    const selectors = [...new Set([...AUTOID_DEFAULT_REQUIRE_SELECTORS, ...config.extraRequireSelectors])];
    const scan = this.#scanner.scan(scope.roots, selectors);
    this.#scan.set(scan);
    if (!scan.rows.some(row => row.node === this.selected())) this.selected.set(undefined);
    this.#scanned = true;
    if (this.highlightOn() && !this.disabled()) this.#highlight.apply(scan.rows);
  };

  toggleHighlight = (): void => {
    this.highlightOn.update(value => !value);
    if (this.highlightOn()) this.refresh();
    else {
      this.clearActive();
      this.#highlight.clear();
    }
  };

  copyXpath = async (autoid: string): Promise<void> => this.#copy(`//*[@data-autoid="${autoid}"]`, `Đã copy XPath · ${autoid}`);

  captureStep = (label?: string): AutoidStep => {
    this.refresh();
    const selectedRows = this.#scan().rows.filter(row => !this.#excluded().has(row.element.region));
    const regionIds = new Set(selectedRows.map(row => row.element.region));
    const used = new Set(this.steps().map(step => step.label));
    const base = label?.trim() || this.stepLabel() || 'Trang';
    let unique = base;
    for (let suffix = 2; used.has(unique); suffix++) unique = `${base} (${suffix})`;
    const step: AutoidStep = {
      id: this.#document.defaultView?.crypto?.randomUUID?.() ?? `${Date.now()}-${++this.#sequence}`,
      label: unique,
      tabName: this.scope().tabName,
      meta: this.#meta(),
      regions: this.#scan().regions.filter(region => regionIds.has(region.id)),
      elements: selectedRows.map(row => row.element),
    };
    this.#steps.update(steps => [...steps, step]);
    this.#saveBundle();
    this.#flash(`Đã thêm bước ${this.steps().length} · ${step.elements.length} phần tử`);
    return step;
  };

  removeStep = (id: string): void => {
    this.#steps.update(steps => steps.filter(step => step.id !== id));
    this.#saveBundle();
  };

  clearSteps = (): void => {
    this.#steps.set([]);
    this.#saveBundle();
  };

  copyBundle = async (format: AutoidExportFormat): Promise<void> => {
    if (!this.steps().length) return;
    await this.#copy(
      this.#export.serialize(this.#bundle(), format),
      `Đã copy ${AUTOID_EXPORT_FORMATS[format].label} · ${this.stepSummary()}`
    );
  };

  exportBundle = (format: AutoidExportFormat): void => {
    if (!this.steps().length) return;
    const { mime, extension } = AUTOID_EXPORT_FORMATS[format];
    const slug = this.#document.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/gu, '-')
      .replace(/^-|-$/gu, '');
    this.#export.download(this.#export.serialize(this.#bundle(), format), `${slug || 'autoid'}-${Date.now()}.${extension}`, mime);
  };

  startPick = (): void => {
    if (this.disabled() || !this.open() || this.view() !== 'list' || this.picking()) return;
    const root = this.#document.documentElement;
    this.#lastCursor = root.style.cursor;
    root.style.cursor = 'crosshair';
    this.picking.set(true);
    this.#document.addEventListener('mouseover', this.#pickHover, true);
    this.#document.addEventListener('click', this.#pickClick, true);
    this.#document.addEventListener('keydown', this.#pickEscape, true);
  };

  stopPick = (): void => {
    if (!this.picking()) return;
    this.picking.set(false);
    this.#document.documentElement.style.cursor = this.#lastCursor;
    this.#document.removeEventListener('mouseover', this.#pickHover, true);
    this.#document.removeEventListener('click', this.#pickClick, true);
    this.#document.removeEventListener('keydown', this.#pickEscape, true);
    this.clearActive();
  };

  ngOnDestroy(): void {
    this.stopPick();
    this.#highlight.clear();
    this.#tabSubscription.unsubscribe();
    this.#observeStop();
    clearTimeout(this.#refreshTimer);
    clearTimeout(this.#toastTimer);
    if (this.#scrollFrame !== undefined) this.#document.defaultView?.cancelAnimationFrame(this.#scrollFrame);
  }

  @HostListener('window:keydown.escape')
  protected onEscape(): void {
    if (this.open()) this.closePanel();
  }

  @HostListener('window:resize')
  protected clearActive(): void {
    this.#highlight.clearActive();
    this.activeLabel.set(undefined);
  }

  protected dismissFab(event: Event): void {
    event.stopPropagation();
    this.dismissed.set(true);
    this.closePanel();
  }

  protected openExport(): void {
    this.stopPick();
    if (!this.steps().length) this.captureStep();
    this.#generatedAt.set(new Date().toISOString());
    this.view.set('export');
  }

  protected setFormat(value: SdSegmentedModel<AutoidExportFormat>): void {
    if (value === 'md' || value === 'json' || value === 'csv') this.format.set(value);
  }

  protected setRequirement(value: string): void {
    this.requirement.set(value);
    this.#saveBundle();
  }

  protected toggleGroup(id: string): void {
    this.#collapsed.update(set => this.#toggleMembership(set, id));
  }

  protected toggleExportGroup(id: string): void {
    this.#excluded.update(set => this.#toggleMembership(set, id));
  }

  protected rowStates(row: AutoidScannedElement): string[] {
    return autoidStates(
      row.element,
      Object.hasOwn(this.audit().duplicates, row.element.autoid) ? this.audit().duplicates[row.element.autoid] : undefined
    );
  }

  protected selectRow(row: AutoidScannedElement): void {
    this.selected.update(selected => (selected === row.node ? undefined : row.node));
  }

  protected hoverRow(row: AutoidScannedElement): void {
    if (!row.node.isConnected || !row.element.visible) return;
    this.#highlight.applyActive(row.node);
    const rect = row.node.getBoundingClientRect();
    const above = rect.top >= 24;
    this.activeLabel.set({
      text: row.element.autoid || row.element.xpath,
      top: above ? rect.top - 6 : rect.bottom + 6,
      left: Math.max(4, rect.left),
      above,
    });
  }

  protected copyRow(row: AutoidScannedElement): Promise<void> {
    return row.element.autoid ? this.copyXpath(row.element.autoid) : this.#copy(row.element.xpath, 'Đã copy XPath dự phòng');
  }

  #pickHover = (event: MouseEvent): void => {
    const row = this.#findPickRow(event.target);
    if (row) this.hoverRow(row);
    else this.clearActive();
  };

  #pickClick = (event: MouseEvent): void => {
    const row = this.#findPickRow(event.target);
    if (!row) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    this.stopPick();
    this.filter.set('');
    this.issuesOnly.set(false);
    this.#collapsed.update(set => new Set([...set].filter(id => id !== row.element.region)));
    this.selected.set(row.node);
    this.#scrollFrame = this.#document.defaultView?.requestAnimationFrame(() => {
      this.#scrollFrame = undefined;
      const list = this.listElement()?.nativeElement;
      const button = list?.querySelector<HTMLButtonElement>(`[data-stt="${row.element.stt}"]`);
      if (!list || !button) return;
      list.scrollTop += button.getBoundingClientRect().top - list.getBoundingClientRect().top - 36;
      button.focus({ preventScroll: true });
    });
  };

  #pickEscape = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    this.stopPick();
  };

  #findPickRow(target: EventTarget | null): AutoidScannedElement | undefined {
    if (!(target instanceof Element) || target.closest('sd-autoid-inspector')) return undefined;
    const rows = this.#rowsByNode();
    for (let node: Element | null = target; node; node = node.parentElement) {
      const row = node instanceof HTMLElement ? rows.get(node) : undefined;
      if (row) return row;
    }
    return undefined;
  }

  #scheduleRefresh(): void {
    clearTimeout(this.#refreshTimer);
    if (this.disabled() || !this.#scanned || !(this.open() || this.highlightOn())) return;
    this.#refreshTimer = setTimeout(() => this.refresh(), 150);
  }

  #toggleMembership(set: ReadonlySet<string>, id: string): Set<string> {
    const changed = new Set(set);
    if (changed.has(id)) changed.delete(id);
    else changed.add(id);
    return changed;
  }

  #bundle(): AutoidBundle {
    return {
      steps: this.steps(),
      requirement: this.requirement(),
      generatedAt: this.#generatedAt(),
      origin: this.#document.location?.origin ?? '',
    };
  }

  #loadBundle(): { steps: AutoidStep[]; requirement: string } {
    try {
      const value = JSON.parse(this.#document.defaultView?.sessionStorage.getItem(STORAGE_KEY) ?? 'null');
      if (
        value?.version === 2 &&
        Array.isArray(value.steps) &&
        value.steps.every(
          (step: AutoidStep) =>
            typeof step?.id === 'string' &&
            typeof step.label === 'string' &&
            step.meta &&
            Array.isArray(step.regions) &&
            Array.isArray(step.elements)
        )
      ) {
        return { steps: value.steps, requirement: typeof value.requirement === 'string' ? value.requirement : '' };
      }
    } catch {
      // A portal can disable browser storage. The current inspector still works in memory.
    }
    return { steps: [], requirement: '' };
  }

  #saveBundle(): void {
    try {
      this.#document.defaultView?.sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ version: 2, steps: this.steps(), requirement: this.requirement() })
      );
    } catch {
      // Storage quotas do not prevent copy or export.
    }
  }

  #meta(): AutoidExportMeta {
    const { href = '', pathname = '', search = '' } = this.#document.location ?? {};
    const params: Record<string, string> = {};
    let route: ActivatedRouteSnapshot | null | undefined = this.#router?.routerState.snapshot.root;
    while (route) {
      Object.assign(params, route.params);
      route = route.firstChild;
    }
    return {
      pageUrl: pathname + search,
      pageTitle: this.#document.title || 'Trang',
      timestamp: new Date().toISOString(),
      url: href,
      pathname,
      search,
      queryParams: this.#export.parseQueryParams(search),
      params: Object.keys(params).length ? params : undefined,
    };
  }

  async #copy(contents: string, message: string): Promise<void> {
    try {
      await this.#export.copyToClipboard(contents);
      this.#flash(message);
    } catch {
      this.#flash('Không thể ghi vào clipboard');
    }
  }

  #flash(message: string): void {
    clearTimeout(this.#toastTimer);
    this.toast.set(message);
    this.#toastTimer = setTimeout(() => this.toast.set(''), 1800);
  }
}
