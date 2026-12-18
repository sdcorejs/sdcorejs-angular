import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  contentChildren,
  effect,
  ElementRef,
  HostBinding,
  inject,
  Injector,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { MatTabGroup, MatTabsModule } from '@angular/material/tabs';
import { Color } from '@sdcorejs/utils/models';
import { SdTab } from './tab.component';
import { SdIcon } from '@sdcorejs/angular/modules/icon';
import { SdTranslatePipe } from '@sdcorejs/angular/i18n';
import { ɵsdQueryParamState } from '@sdcorejs/angular/services/query-params';

export interface SdTabClosedEvent {
  index: number;
  tab: SdTab;
}

export type SdTabRegionStyle = Readonly<Record<string, string | number | null | undefined>>;

@Component({
  selector: 'sd-tab-group',
  standalone: true,
  imports: [SdIcon, MatTabsModule, NgTemplateOutlet, SdTranslatePipe],
  templateUrl: './tab-group.component.html',
  styleUrl: './tab-group.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SdTabGroup {
  /** Keep visited tab bodies in the DOM so form controls retain their rendered state while inactive. */
  preserveContent = input(false, { transform: booleanAttribute });
  tabs = contentChildren(SdTab);

  selectedIndex = model<number>(0);
  // why: visual style preset. 'line' = Material default (underline ink-bar);
  // 'pills' = rounded pill, active light (good for nested tab groups + filter bars);
  // 'segmented' = single bordered container, iOS-style.
  variant = input<'line' | 'pills' | 'segmented'>('line');
  // why: drives the active/indicator color via Core CSS vars (--sd-<color>, --sd-<color>-light).
  // Same palette consumers use on <sd-badge>, <sd-button>, etc — keeps theming consistent.
  color = input<Color>('primary');
  headerPosition = input<'above' | 'below'>('above');
  headerClass = input<string | null>();
  headerStyle = input<SdTabRegionStyle | null>();
  bodyClass = input<string | null>();
  bodyStyle = input<SdTabRegionStyle | null>();
  alignTabs = input<'start' | 'center' | 'end'>('start');
  // why: mat-tab-group defaults stretchTabs=true, which makes labels fill the row
  // and overrides alignTabs. Expose this so consumers can opt out and let alignTabs take effect.
  stretchTabs = input(true, { transform: booleanAttribute });
  animationDuration = input<string>('500ms');
  disableRipple = input(false, { transform: booleanAttribute });
  dynamicHeight = input(false, { transform: booleanAttribute });
  autoId = input<string | undefined>(undefined);
  /**
   * Ghi tab đang chọn lên query param `tab-<autoId>` và chọn lại tab đó khi mở link, để copy link giữ đúng tab. Cần
   * `autoId`. Về tab ban đầu thì param bị xoá. Mặc định tắt.
   */
  syncQueryParams = input(false, { transform: booleanAttribute });

  tabClosed = output<SdTabClosedEvent>();
  #initialIndex: number | undefined;

  readonly #closeRequests = new WeakMap<SdTab, Promise<boolean>>();
  readonly #document = inject(DOCUMENT);
  readonly #injector = inject(Injector);
  /** Tab đang hiện và vị trí của nó, để giữ đúng tab đó khi một tab đứng trước đến hay đi. */
  #shown: { tab: SdTab; index: number } | undefined;
  /** Danh sách tab đã render xong — input của từng tab đã được gán. */
  readonly #renderedTabs = signal<readonly SdTab[]>([]);

  protected matTabGroup = viewChild(MatTabGroup);
  private readonly matTabElement = viewChild(MatTabGroup, { read: ElementRef<HTMLElement> });

  @HostBinding('attr.data-autoId') get autoIdAttr(): string | null {
    return this.autoId() ?? null;
  }

  @HostBinding('class.sd-tab-group--pills') get isPills(): boolean {
    return this.variant() === 'pills';
  }
  @HostBinding('class.sd-tab-group--segmented') get isSegmented(): boolean {
    return this.variant() === 'segmented';
  }

  // why: bind Core color CSS vars onto the host so the existing --sd-tab-* CSS vars
  // pick up the chosen color. Fallback hex matches the values in autoid-inspector
  // for environments where the global Core SCSS isn't loaded (e.g. lib-only tests).
  @HostBinding('style.--sd-tab-indicator-color') get cssIndicator(): string {
    return `var(--sd-${this.color()})`;
  }
  @HostBinding('style.--sd-tab-label-active-color') get cssActive(): string {
    return `var(--sd-${this.color()})`;
  }
  @HostBinding('style.--sd-tab-badge-bg') get cssBadgeBg(): string {
    return `var(--sd-${this.color()}-light)`;
  }
  @HostBinding('style.--sd-tab-badge-color') get cssBadgeColor(): string {
    return `var(--sd-${this.color()})`;
  }

  constructor() {
    // why: Material không có input style cho hai vùng; chỉ chọn con trực tiếp để không chạm group lồng nhau.
    afterRenderEffect(onCleanup => {
      const element = this.matTabElement()?.nativeElement;
      const headerClass = this.headerClass();
      const headerStyle = this.headerStyle();
      const bodyClass = this.bodyClass();
      const bodyStyle = this.bodyStyle();
      if (!element) return;
      const restoreHeader = this.#customizeRegion(element.querySelector(':scope > mat-tab-header'), headerClass, headerStyle);
      const restoreBody = this.#customizeRegion(element.querySelector(':scope > .mat-mdc-tab-body-wrapper'), bodyClass, bodyStyle);
      onCleanup(() => {
        restoreHeader();
        restoreBody();
      });
    });
    // why: MatTabGroup giữ tab đang chọn khi một tab đứng trước nó đến hay đi, nhưng không phát
    // selectedIndexChange — selectedIndex của owner vẫn trỏ vị trí cũ, tức một tab khác với tab đang hiện. Báo vị trí
    // mới của chính tab đó. Khi tab đang chọn bị gỡ, tab ở cùng vị trí được hiện; vị trí vượt cuối thì về tab cuối.
    effect(() => {
      const tabs = this.tabs();
      const index = this.selectedIndex();
      untracked(() => {
        const shown = this.#shown;
        const moved = shown && shown.index === index ? tabs.indexOf(shown.tab) : -1;
        if (shown && moved >= 0 && moved !== index) {
          this.#shown = { tab: shown.tab, index: moved };
          this.selectedIndex.set(moved);
          return;
        }
        if (tabs.length > 0 && index >= tabs.length) {
          this.selectedIndex.set(tabs.length - 1);
          return;
        }
        const tab = tabs[index];
        this.#shown = tab ? { tab, index } : undefined;
      });
    });
    // why: tab đến từ `@for` có mặt trong query trước khi input `disabled` của nó được gán. Link chỉ được áp dụng
    // sau khi tab render xong, nếu không nó mở được tab bị khoá.
    afterRenderEffect(() => {
      const tabs = this.tabs();
      untracked(() => this.#renderedTabs.set(tabs));
    });
    ɵsdQueryParamState({
      selector: 'sd-tab-group',
      prefix: 'tab',
      enabled: this.syncQueryParams,
      autoId: this.autoId,
      ready: () => this.tabs().length > 0 && this.#renderedTabs() === this.tabs(),
      state: () => {
        const index = this.selectedIndex();
        this.#initialIndex ??= index;
        return index === this.#initialIndex ? null : String(index);
      },
      apply: value => {
        const index = /^\d+$/.test(value) ? Number(value) : -1;
        // Tab chưa render (nội dung `@for`/`@if` đến sau): giữ param, chọn khi tab xuất hiện.
        if (index >= this.tabs().length) return false;
        const tab = this.tabs()[index];
        if (tab && !tab.disabled()) this.selectTab(index);
        return undefined;
      },
    });
  }

  #customizeRegion(
    element: HTMLElement | null,
    classes: string | null | undefined,
    styles: SdTabRegionStyle | null | undefined
  ): () => void {
    if (!element) return () => {};
    const addedClasses = [...new Set(classes?.split(/\s+/).filter(Boolean) ?? [])].filter(name => !element.classList.contains(name));
    addedClasses.forEach(name => element.classList.add(name));
    const previousStyles = new Map<string, { value: string; priority: string }>();
    for (const [key, value] of Object.entries(styles ?? {})) {
      if (value == null) continue;
      const property = key.startsWith('--') ? key : key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
      if (!previousStyles.has(property)) {
        previousStyles.set(property, {
          value: element.style.getPropertyValue(property),
          priority: element.style.getPropertyPriority(property),
        });
      }
      element.style.setProperty(property, String(value));
    }
    return () => {
      addedClasses.forEach(name => element.classList.remove(name));
      for (const [property, previous] of previousStyles) {
        if (previous.value) element.style.setProperty(property, previous.value, previous.priority);
        else element.style.removeProperty(property);
      }
    };
  }

  selectTab(index: number): void {
    const len = this.tabs().length;
    if (len === 0) {
      this.selectedIndex.set(0);
      return;
    }
    const next = Math.max(0, Math.min(index, len - 1));
    this.selectedIndex.set(next);
    // Force the native input as well: its own header may have changed the index while
    // the controlled Angular binding still remembers the previously accepted value.
    const group = this.matTabGroup();
    if (group) group.selectedIndex = next;
  }

  realignInkBar(): void {
    this.matTabGroup()?.realignInkBar();
  }

  protected onClose(tab: SdTab, index: number, event: MouseEvent): void {
    event.stopPropagation();
    if (tab.disabled()) return;
    if (!tab.beforeClose()) {
      tab.forceClose();
      this.tabClosed.emit({ index, tab });
      this.#keepFocus();
      return;
    }
    if (this.#closeRequests.has(tab)) return;

    const request = tab.requestClose();
    this.#closeRequests.set(tab, request);
    void request.then(closed => {
      if (!closed) return;
      this.tabClosed.emit({ index, tab });
      this.#keepFocus();
    });
    void request.finally(() => this.#closeRequests.delete(tab));
  }

  /**
   * why: nút đóng nằm trong tab bị gỡ, nên focus rơi về `<body>` — người dùng bàn phím phải Tab lại từ đầu trang.
   * Sau lần render kế tiếp, nếu focus đã mất thì đưa nó về tab đang chọn của chính group này.
   */
  #keepFocus(): void {
    afterNextRender(
      () => {
        const active = this.#document.activeElement;
        if (active && active !== this.#document.body && active.isConnected) return;
        const group: HTMLElement | undefined = this.matTabElement()?.nativeElement;
        const header = group?.querySelector(':scope > mat-tab-header');
        const tab =
          header?.querySelector<HTMLElement>('[role=tab][aria-selected=true]') ?? header?.querySelector<HTMLElement>('[role=tab]');
        tab?.focus();
      },
      { injector: this.#injector }
    );
  }
}
