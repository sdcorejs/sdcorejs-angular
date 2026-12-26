import { SD_BUTTON_ENTRY, SdActionPopover } from './action-popover';
import { SdButtonItem } from './button-item.component';
import type { ɵSdButtonMenu, ɵSdButtonMenuHandle } from './button-menu';
import { SdHoverCapability } from './hover-capability';
import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DoCheck,
  ElementRef,
  Injector,
  NgZone,
  OnDestroy,
  OnInit,
  booleanAttribute,
  computed,
  inject,
  input,
  isDevMode,
  output,
  contentChildren,
  viewChild,
  TemplateRef,
  afterRenderEffect,
  signal,
  untracked,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, type Params, type UrlTree } from '@angular/router';
import { Color } from '@sdcorejs/utils/models';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdIcon, type SdIconSet } from '@sdcorejs/angular/modules/icon';
import { Subject, Subscription } from 'rxjs';
import { filter, throttleTime } from 'rxjs/operators';

// Export các Type ra ngoài để tái sử dụng ở file config/interface
export type SdButtonType = 'fill' | 'light' | 'outline' | 'text';
export type SdButtonSize = 'sm' | 'md' | 'lg';
export type SdButtonHtmlType = 'button' | 'submit' | 'reset';
export type SdButtonColor = Color | 'black';
/** Đích của nút, như `routerLink`: đường dẫn, router commands, hoặc `UrlTree` (đã gồm query params và fragment của nó). */
export type SdButtonLink = string | readonly unknown[] | UrlTree;

/** Nút vừa chạy lệnh vừa có menu: rê lướt qua, hoặc rê tới để bấm, không bật menu. */
const HOVER_OPEN_DELAY = 200;
/** Đủ để con trỏ đi qua khe giữa nút và menu. */
const HOVER_CLOSE_DELAY = 150;

/** Thẻ của phần chính: `<a>` khi nút có `link`. */
type ButtonTrigger = HTMLButtonElement | HTMLAnchorElement;

let nextButtonId = 0;

@Component({
  selector: 'sd-button',
  templateUrl: './button.component.html',
  styleUrls: ['./button.component.scss', './action-popover.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatProgressSpinnerModule, MatTooltipModule, RouterLink, SdIcon],
  host: {
    '[class.sd-disabled]': 'disabled()',
    '[class.sd-loading]': 'loading()',
    '[class.sd-block]': 'block()',
    '[class.sd-split]': 'split()',
    '[attr.disabled]': 'disabled() ? "true" : null',
  },
})
export class SdButton implements OnInit, DoCheck, OnDestroy {
  readonly entries = contentChildren(SD_BUTTON_ENTRY);
  readonly hasActions = computed(() => this.entries().some(entry => entry.kind === 'item'));
  /** The main part: the whole button, or everything but the arrow when the two are split. */
  readonly trigger = viewChild<ElementRef<ButtonTrigger>, ElementRef<ButtonTrigger>>('trigger', { read: ElementRef });
  protected readonly arrow = viewChild<ElementRef<HTMLButtonElement>, ElementRef<HTMLButtonElement>>('arrow', { read: ElementRef });
  readonly definitions = viewChild.required<ElementRef<HTMLElement>>('definitions');
  readonly projectedLabel = viewChild<ElementRef<HTMLElement>>('projectedLabel');
  readonly #projectedText = signal('');
  readonly hasProjectedLabel = computed(() => !!this.#projectedText());
  readonly isIconOnly = computed(() => !!(this.prefixIcon() || this.suffixIcon()) && !this.title() && !this.hasProjectedLabel());
  readonly menuTemplate = viewChild.required<TemplateRef<unknown>>('actionMenu');
  readonly popover = new SdActionPopover();

  // ==========================================
  // MENU: `sd-button-item` hoặc một panel gắn bằng ɵattachMenu()
  // ==========================================
  readonly #items: ɵSdButtonMenu = {
    opened: this.popover.opened,
    id: signal(this.popover.id),
    hoverable: () => true,
    open: (trigger, focus) => this.popover.open(this.menuTemplate(), trigger, focus === 'last', focus !== 'none'),
    focus: target => this.popover.focus(target === 'last' ? -1 : 0),
    close: restoreFocus => this.popover.close(restoreFocus),
  };
  readonly #attached = signal<ɵSdButtonMenu | undefined>(undefined);
  readonly #menu = computed(() => this.#attached() ?? (this.hasActions() ? this.#items : undefined));
  readonly #listeners = signal(0);
  readonly #hover = inject(SdHoverCapability);
  /** Có menu mà không gắn `(click)` cũng không có `link`: bấm cả nút là mở menu. */
  protected readonly menuOnly = computed(() => !!this.#menu() && !this.#listeners() && !this.isLink());
  /** Nút có cả lệnh riêng (`(click)` hoặc `link`) lẫn menu, và không mở được menu bằng rê chuột: menu có nút mũi tên riêng. */
  readonly split = computed(() => !!this.#menu() && !this.menuOnly() && (!this.openOnHover() || this.#hover.none()));
  /** Phần chính là nơi mở menu, nên mang ARIA của menu. */
  protected readonly triggerHasMenu = computed(() => !!this.#menu() && !this.split());
  protected readonly menuOpened = computed(() => !!this.#menu()?.opened());
  protected readonly menuControls = computed(() => (this.menuOpened() ? this.#menu()!.id() : null));
  #opener?: HTMLElement;
  /** Menu đang mở do rê chuột: tự đóng khi con trỏ rời đi. */
  #openedByHover = false;
  #openTimer?: ReturnType<typeof setTimeout>;
  #closeTimer?: ReturnType<typeof setTimeout>;
  #pointerInside = false;
  /** Vừa bấm `(click)`: thôi mở bằng rê chuột cho tới khi con trỏ rời nút. */
  #hoverPaused = false;

  /** Gắn một menu ngoài (`sdQueryPanelButton`); menu này thắng các `sd-button-item`. */
  ɵattachMenu(menu: ɵSdButtonMenu): ɵSdButtonMenuHandle {
    untracked(() => this.#attached.set(menu));
    return {
      pointer: inside => this.onMenuPointer(inside),
      retain: () => this.onMenuFocus(),
      detach: () => {
        if (menu.opened()) menu.close();
        untracked(() => this.#attached.update(current => (current === menu ? undefined : current)));
      },
    };
  }

  onTriggerPointerEnter(event: PointerEvent): void {
    if (event.pointerType !== 'mouse' || !this.openOnHover() || this.split() || this.#hoverPaused) return;
    this.#stopTimers();
    if (this.menuOnly()) this.#openByHover();
    else this.#openTimer = setTimeout(() => this.#openByHover(), HOVER_OPEN_DELAY);
  }

  onTriggerPointerLeave(): void {
    this.onMenuPointer(false);
  }

  protected onMenuPointer(inside: boolean): void {
    this.#stopTimers();
    if (!inside && this.#openedByHover) this.#closeTimer = setTimeout(() => this.#menu()?.close(), HOVER_CLOSE_DELAY);
  }

  protected onMenuFocus(): void {
    this.#stopTimers();
    this.#openedByHover = false;
  }

  onTriggerKeydown(event: KeyboardEvent): void {
    const menu = this.#usableMenu();
    if (!menu) return;
    if (menu.opened() && (event.key === 'Escape' || event.key === 'Tab')) {
      menu.close(true);
      if (event.key === 'Escape') event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      event.stopPropagation();
      this.#open(menu, event.currentTarget as HTMLElement, event.key === 'ArrowUp' ? 'last' : 'first');
    }
  }

  protected onArrowClick(event: Event): void {
    event.stopPropagation();
    this.#toggle(event.currentTarget as HTMLElement);
  }

  #usableMenu(): ɵSdButtonMenu | undefined {
    return this.disabled() || this.loading() ? undefined : this.#menu();
  }

  #openByHover(): void {
    const menu = this.#usableMenu();
    const trigger = this.trigger()?.nativeElement;
    if (!menu || menu.opened() || !menu.hoverable() || !trigger) return;
    this.#opener = trigger;
    this.#openedByHover = true;
    menu.open(trigger, 'none');
  }

  #open(menu: ɵSdButtonMenu, trigger: HTMLElement, focus: 'first' | 'last'): void {
    this.onMenuFocus();
    if (menu.opened()) return menu.focus(focus);
    this.#opener = trigger;
    menu.open(trigger, focus);
  }

  #toggle(trigger: HTMLElement): void {
    const menu = this.#usableMenu();
    if (!menu) return;
    // Lần bấm đầu lên menu đang mở do rê chuột là để giữ nó lại, không phải để đóng.
    if (menu.opened() && !this.#openedByHover) menu.close(true);
    else this.#open(menu, trigger, 'first');
  }

  #stopTimers(): void {
    clearTimeout(this.#openTimer);
    clearTimeout(this.#closeTimer);
  }

  activateItem(item: SdButtonItem, event: Event): void {
    event.stopPropagation();
    if (item.disabled()) return;
    // Mục bật/tắt giữ menu mở và focus ở mục, cả khi kích hoạt bằng Enter/Space.
    if (item.checked() === undefined) this.popover.close(true);
    item.click.emit(event);
  }

  // ==========================================
  // 1. INJECTS
  // ==========================================
  private el = inject(ElementRef);
  readonly #injector = inject(Injector);
  /** `[routerLink]` đặt thẳng lên `<sd-button>`: cách cũ, thay bằng `link`. */
  readonly #hostRouterLink = inject(RouterLink, { self: true, optional: true });

  // ==========================================
  // 2. SIGNAL INPUTS (Bảo mật 100% với Null/Undefined)
  // ==========================================
  autoIdInput = input<string | undefined | null>(undefined, { alias: 'autoId' });

  type = input<SdButtonType, SdButtonType | undefined | null>('light', {
    transform: value => value || 'light',
  });

  color = input<SdButtonColor, SdButtonColor | undefined | null>('secondary', {
    transform: value => value || 'secondary',
  });

  size = input<SdButtonSize, SdButtonSize | undefined | null>('sm', {
    transform: value => value || 'sm',
  });

  fontSet = input<SdIconSet | undefined, SdIconSet | undefined | null>(undefined, {
    transform: value => value ?? undefined,
  });

  title = input<string | undefined | null>(undefined);
  width = input<string | undefined | null>(undefined);
  tooltip = input<string | undefined | null>(undefined);
  prefixIcon = input<string | undefined | null>(undefined);
  suffixIcon = input<string | undefined | null>(undefined);

  disabled = input(false, { transform: booleanAttribute });
  readonly openOnHover = input(false, { transform: booleanAttribute });
  loading = input(false, { transform: booleanAttribute });
  block = input(false, { transform: booleanAttribute });

  htmlType = input<SdButtonHtmlType, SdButtonHtmlType | undefined | null>('button', {
    transform: value => value || 'button',
  });

  /**
   * Đích đến: nút là một liên kết (`<a>`) cùng kiểu dáng, một điểm dừng Tab, mở được thẻ mới. `(click)` vẫn phát. Khi
   * `disabled` hoặc `loading` thì không có đích.
   */
  readonly link = input<SdButtonLink | undefined | null>(undefined);
  /** Đi cùng `link`. `UrlTree` đã tự mang query params và fragment nên không dùng chung với hai input này. */
  readonly queryParams = input<Params | undefined | null>(undefined);
  /** Phần sau dấu `#`, đi cùng `link`. */
  readonly fragment = input<string | undefined | null>(undefined);
  /** Nơi mở `link`, vd `_blank`. */
  readonly target = input<string | undefined | null>(undefined);
  protected readonly isLink = computed(() => (this.link() ?? null) !== null);

  /**
   * Chấm hoặc số ở góc trên phải (thiết kế đợt 2 · F). `true`: chấm; số > 0: số (làm tròn xuống);
   * `0`, số âm, `NaN`, `false`, `null`: ẩn. Không đổi kích thước hay layout của nút.
   */
  readonly indicator = input<boolean | number | null | undefined>(null);
  /** Màu nền của indicator: `--sd-{color}`, chữ `--sd-{color}-contrast`. */
  readonly indicatorColor = input<Color, Color | undefined | null>('error', { transform: value => value || 'error' });
  /** Vượt ngưỡng thì hiện `{max}+`. */
  readonly indicatorMax = input<number, number | undefined | null>(99, {
    transform: value => (value == null || !Number.isFinite(value) || value < 1 ? 99 : Math.floor(value)),
  });
  /** Văn bản cho screen reader, nối vào `aria-describedby` của nút (không thay `aria-label`). */
  readonly indicatorLabel = input<string | undefined | null>(undefined);

  // ==========================================
  // 3. COMPUTED STATE
  // ==========================================
  autoId = computed(() => (this.autoIdInput() ? `components-button-${this.autoIdInput()}` : undefined));

  protected readonly arrowAutoId = computed(() => (this.autoId() ? `${this.autoId()}-menu` : undefined));

  /**
   * Accessible name of the trigger. Buttons that only open their menu use title/tooltip; icon-only buttons use the tooltip
   * because their icon is `aria-hidden` and they have no visible text.
   */
  readonly ariaLabel = computed(() => {
    if (this.menuOnly()) return this.title() || this.tooltip() || null;
    // why: nút chỉ có icon thì icon bị aria-hidden → không set aria-label là nút không có tên với screen reader.
    return this.isIconOnly() ? this.tooltip() || null : null;
  });

  protected readonly arrowLabel = computed(() => {
    const label = this.title() || this.#projectedText() || this.tooltip();
    return label ? this.#i18n().t('core.component.button.menu-of', { label }) : this.#i18n().t('core.component.button.menu');
  });
  /** Nhãn ẩn cho biết ↓ mở menu; chỉ khi không có mũi tên, vì lúc đó không có gì khác nói ra điều này. */
  protected readonly menuHint = computed(() => (this.triggerHasMenu() ? this.#i18n().t('core.component.button.menu-hint') : null));

  readonly #id = ++nextButtonId;
  protected readonly menuHintId = `sd-button-menu-hint-${this.#id}`;
  protected readonly indicatorId = `sd-button-indicator-${this.#id}`;
  /** Indicator đang hiện: chấm (`text` rỗng) hoặc số đã chặn trên; `null` khi ẩn. */
  protected readonly indicatorView = computed<{ dot: boolean; text: string } | null>(() => {
    const value = this.indicator();
    if (value === true) return { dot: true, text: '' };
    if (typeof value !== 'number' || Number.isNaN(value)) return null;
    const count = Math.floor(value);
    if (count <= 0) return null;
    const max = this.indicatorMax();
    return { dot: false, text: count > max ? `${max}+` : String(count) };
  });
  /** Id của nhãn ẩn khi indicator đang hiện và có `indicatorLabel`. Số đổi không dùng live region. */
  protected readonly indicatorDescribedBy = computed(() => (this.indicatorView() && this.indicatorLabel() ? this.indicatorId : null));

  protected readonly describedBy = computed(
    () => [this.indicatorDescribedBy(), this.menuHint() && this.menuHintId].filter(Boolean).join(' ') || null
  );

  buttonClasses = computed(() => ({ ...this.arrowClasses(), 'c-square': this.isIconOnly() }));
  protected readonly arrowClasses = computed(() => ({
    'c-sm': this.size() === 'sm',
    'c-md': this.size() === 'md',
    'c-lg': this.size() === 'lg',
    'c-black': this.color() === 'black',
    'c-disabled': this.disabled(),
    'c-block': this.block(),
  }));

  // ==========================================
  // 4. OUTPUT & RXJS STREAMS
  // ==========================================
  click = output<Event>();

  #clickSubject = new Subject<Event>();
  #subscription = new Subscription();

  constructor() {
    if (isDevMode() && this.#hostRouterLink) {
      console.warn(
        '[sd-button] [routerLink] on <sd-button> cannot open a new tab and is not a link for screen readers. Use [link] (with [queryParams], [fragment], target) instead.',
        this.el.nativeElement
      );
    }
    this.#countListeners();
    // Projected text can change without changing our content queries or inputs.
    afterRenderEffect(onCleanup => {
      const label = this.trigger()?.nativeElement.querySelector<HTMLElement>('.c-projected-label');
      if (!label) return;
      const update = () => {
        this.#projectedText.set(label.textContent?.trim() ?? '');
        // Entry hosts share this slot (the button has no other), directly or through @if/@for blocks. They must stay where
        // Angular put them (moving them breaks keyed @for moves) and render nothing, so, as for `:empty`, only text or
        // another element gives the label a place in the trigger.
        const hosts = new Set<Node>(untracked(this.entries).map(entry => entry.element.nativeElement));
        const isContent = (node: Node) =>
          node.nodeType === Node.TEXT_NODE ? !!node.nodeValue : node.nodeType === Node.ELEMENT_NODE && !hosts.has(node);
        label.classList.toggle('c-projected-label-empty', !Array.from(label.childNodes).some(isContent));
      };
      update();
      const observer = new MutationObserver(update);
      observer.observe(label, { childList: true, characterData: true, subtree: true });
      onCleanup(() => observer.disconnect());
    });
    afterRenderEffect(() => {
      // Re-run when an input the open menu renders changes, so it moves focus off disabled items and repositions.
      for (const entry of this.entries()) {
        if (entry.kind === 'item') {
          entry.disabled();
          entry.color();
          entry.prefixIcon();
          entry.suffixIcon();
        }
      }
      const menu = this.#usableMenu();
      const attached = this.#attached();
      const hover = this.openOnHover() && !this.split();
      // why: menu còn tự đóng được (Esc, bấm ra ngoài, chọn mục); lần mở sau không được coi là do rê chuột.
      if (!this.menuOpened()) this.#openedByHover = false;
      // Both parts are read so that the effect runs again when one of them is drawn or removed.
      this.trigger();
      this.arrow();
      untracked(() => {
        if (!menu || !hover) this.#stopTimers();
        if (menu !== this.#items) this.popover.close();
        if (attached && (menu !== attached || this.#opener?.isConnected === false || (!hover && this.#openedByHover))) attached.close();
        if (!hover && this.#openedByHover) this.popover.close();
        this.popover.reconcile();
      });
    });
    const element = this.el.nativeElement as HTMLElement;
    // why: chỉ ghi một cờ, không cần change detection; mỗi lần con trỏ lướt qua một nút đừng chạy cả ứng dụng.
    inject(NgZone).runOutsideAngular(() => {
      element.addEventListener('pointerenter', () => (this.#pointerInside = true));
      element.addEventListener('pointerleave', () => (this.#pointerInside = this.#hoverPaused = false));
    });
    // Kỹ thuật Đánh chặn sự kiện (Capture Phase)
    // Tóm sống mọi sự kiện click ngay khi nó vừa chạm vào component
    this.el.nativeElement.addEventListener(
      'click',
      (event: Event) => {
        if (this.disabled() || this.loading()) {
          // Nghiền nát sự kiện, không cho Angular phát (click) ra component cha
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
        }
      },
      { capture: true }
    );
  }

  ngOnInit() {
    this.#subscription.add(
      this.#clickSubject
        .pipe(
          throttleTime(300, undefined, { leading: true, trailing: false }),
          filter(() => !this.disabled() && !this.loading())
        )
        .subscribe(event => {
          this.click.emit(event);
        })
    );
  }

  ngDoCheck(): void {
    // why: RouterLink đặt tabindex="0" lên host mỗi khi đích đổi; host không làm gì khi nhận tiêu điểm, nút bên trong mới làm.
    if (this.#hostRouterLink && this.el.nativeElement.getAttribute('tabindex') === '0') this.el.nativeElement.removeAttribute('tabindex');
  }

  // Nhận click từ thẻ button con bên trong
  onInternalClick(event: Event) {
    event.stopPropagation();

    if (this.disabled() || this.loading()) {
      return;
    }

    if (this.menuOnly()) {
      event.preventDefault();
      this.#toggle(event.currentTarget as HTMLElement);
      return;
    }
    this.#stopTimers();
    this.#hoverPaused = this.#pointerInside;
    if (this.menuOpened()) this.#menu()!.close();
    this.#clickSubject.next(event);
  }

  /**
   * Đếm người nghe của `click`: `(click)` trong template, `subscribe()`, `outputToObservable()`. Nhờ vậy nút biết nó có lệnh
   * riêng hay chỉ để mở menu mà không cần thêm input, và `click` vẫn là `output()` thường.
   */
  #countListeners(): void {
    const subscribe = this.click.subscribe.bind(this.click);
    // why: `(click)` được gắn trong lúc Angular dựng view cha, nơi không được ghi signal nếu không untracked.
    const count = (step: 1 | -1) => untracked(() => this.#listeners.update(value => value + step));
    this.click.subscribe = callback => {
      const subscription = subscribe(callback);
      let active = true;
      count(1);
      return {
        unsubscribe: () => {
          if (active) count(-1);
          active = false;
          subscription.unsubscribe();
        },
      };
    };
  }

  // why: chỉ nút có menu mới cần chữ; nút thường không kéo theo việc tải bộ ngôn ngữ.
  #i18n(): I18nService {
    return untracked(() => this.#injector.get(I18nService));
  }

  ngOnDestroy() {
    this.#stopTimers();
    this.#subscription.unsubscribe();
  }
}
