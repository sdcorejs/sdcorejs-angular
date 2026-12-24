import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnDestroy,
  TemplateRef,
  booleanAttribute,
  computed,
  afterRenderEffect,
  inject,
  input,
  output,
  signal,
  ViewEncapsulation,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatBottomSheet, MatBottomSheetModule, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { BrowserUtilities } from '@sdcorejs/utils/fns';
import { Color, Size } from '@sdcorejs/utils/models';
import { I18nService, SdTranslatePipe } from '@sdcorejs/angular/i18n';
import { SdIcon } from '@sdcorejs/angular/modules/icon';
import { Observable } from 'rxjs';

let nextModalTitleId = 0;

export type SdModalBeforeClose = () => boolean | Promise<boolean>;

interface SdModalDismissRef {
  backdropClick?: () => Observable<MouseEvent>;
  keydownEvents?: () => Observable<KeyboardEvent>;
}

// Writes only on change; an empty value removes the attribute.
function syncAttribute(element: Element, name: string, value: string | undefined): void {
  if (!value) element.removeAttribute(name);
  else if (element.getAttribute(name) !== value) element.setAttribute(name, value);
}

@Component({
  selector: 'sd-modal',
  templateUrl: './modal.component.html',
  styleUrl: './modal.component.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [SdIcon, SdTranslatePipe, CommonModule, MatBottomSheetModule, MatDialogModule, MatDividerModule, MatButtonModule],
})
export class SdModal implements OnDestroy {
  static index = signal(0);
  protected readonly titleId = `sd-modal-title-${nextModalTitleId++}`;

  templateRef = viewChild.required<TemplateRef<any>>('templateRef');
  modal = viewChild<ElementRef>('modal');

  // autoId prefix `modal-`. Lưu ý: footer/body buttons render qua <ng-content> nên consumer phải
  // tự đặt [attr.data-autoId] cho các nút đó. Component chỉ tự bind autoId cho NÚT ĐÓNG (X icon).
  readonly autoIdInput = input<string | undefined | null>(undefined, { alias: 'autoId' });
  readonly autoId = computed(() => (this.autoIdInput() ? `components-modal-${this.autoIdInput()}` : undefined));
  readonly closeButtonAutoId = computed(() => (this.autoId() ? `${this.autoId()}-close` : undefined));
  readonly dataOpened = computed(() => (this.isOpened() ? 'true' : 'false'));

  title = input<string, string | null | undefined>('', { transform: v => v ?? '' });
  /**
   * Accessible name of the dialog while it shows no title or `sdHeaderLeft` heading with text (for example no `title`
   * with `hideClose`). A visible title or heading names it instead. Without either, a translated "Dialog" names it.
   */
  readonly ariaLabel = input<string | null | undefined>(undefined);
  color = input<Color, Color | null | undefined>('primary', { transform: v => v ?? 'primary' });
  width = input<Size | string, Size | string | null | undefined>('md', { transform: v => v ?? 'md' });
  height = input<string, string | null | undefined>('auto', { transform: v => v ?? 'auto' });
  view = input<'dialog' | 'bottom-sheet' | undefined, 'dialog' | 'bottom-sheet' | null | undefined>(undefined, {
    transform: v => v ?? undefined,
  });
  modalClass = input<string | string[] | Record<string, boolean>, string | string[] | Record<string, boolean> | null | undefined>('', {
    transform: v => v ?? '',
  });
  lazyLoadContent = input(true, { transform: booleanAttribute });
  hideClose = input<boolean, boolean | ''>(false, { transform: booleanAttribute });
  /**
   * Allow closing by a backdrop click. Not passed (`undefined`/`null`): `disableBackdropClose` decides. When passed, it
   * decides; `false` also blocks the Esc key. A bare attribute means `true`. With `beforeClose`, an allowed close still
   * goes through the guard.
   */
  enableBackdropClose = input<boolean | undefined, boolean | '' | null | undefined>(undefined, {
    // why: phải giữ được trạng thái "không truyền" nên không dùng booleanAttribute trực tiếp (nó ép undefined thành false).
    transform: v => (v === undefined || v === null ? undefined : booleanAttribute(v)),
  });
  /**
   * Block closing by a backdrop click. Default `true` to keep backward compatibility.
   * @deprecated Use `enableBackdropClose` (the opposite meaning). Only applies when `enableBackdropClose` is not passed.
   */
  disableBackdropClose = input<boolean, boolean | ''>(true, { transform: booleanAttribute });
  /**
   * Block closing by the Esc key. Default `false`: Esc closes the modal (through `beforeClose` when set), as the WAI-ARIA
   * dialog pattern expects. Same name as `sd-window`. `enableBackdropClose` set to `false` also blocks Esc.
   */
  disableEscapeClose = input<boolean, boolean | ''>(false, { transform: booleanAttribute });
  beforeClose = input<SdModalBeforeClose | undefined>(undefined);
  /**
   * Close when the browser history changes (Back, a route change). `false` lets the content handle Back itself, e.g.
   * a sheet with pages. Same name as `MatDialogConfig.closeOnNavigation`.
   */
  closeOnNavigation = input<boolean, boolean | ''>(true, { transform: booleanAttribute });

  sdClosed = output<void>();
  sdCloseError = output<unknown>();

  isOpened = signal(false);
  alreadyOpened = signal(false);

  #isMobile = false;
  #resolvedWidth = 'md';
  #bottomSheetRef!: MatBottomSheetRef<any>;
  #dialogRef!: MatDialogRef<any>;
  #closeRequest?: Promise<boolean>;

  #dialog = inject(MatDialog);
  #bottomSheet = inject(MatBottomSheet);
  #destroyRef = inject(DestroyRef);
  readonly #i18n = inject(I18nService);

  constructor() {
    this.#isMobile = BrowserUtilities.isMobile();
    // Material names the container only at open (dialog: `ariaLabelledBy`, bottom sheet: `ariaLabel`). Name the real
    // container from the live header instead: a title or `sdHeaderLeft` heading with text links it; without one,
    // `ariaLabel` or a translated fallback names it. The header comes and goes with `title` / `hideClose`, and a custom
    // `sdHeaderLeft` may swap its heading (a sheet with pages), so the binding follows those DOM changes.
    // Material applies its initial ARIA bindings during rendering, after a normal component effect.
    afterRenderEffect(onCleanup => {
      const root = this.modal()?.nativeElement as HTMLElement | undefined;
      const container = root?.closest('[role="dialog"]');
      if (!root || !container) return;
      const explicit = this.ariaLabel()?.trim();
      const name = explicit || this.#i18n.t('core.component.modal.label');
      let left: HTMLElement | null | undefined;
      const observer = typeof MutationObserver === 'undefined' ? undefined : new MutationObserver(() => bind());
      const bind = (): void => {
        const current = root.querySelector<HTMLElement>(':scope > .sd-modal-header > .sd-modal-header-left');
        if (observer && current !== left) {
          // why: header vào / ra là con trực tiếp của root; ngoài nó chỉ theo dõi ô trái, không theo dõi cả thân modal.
          // characterData: chữ của heading có thể tới sau (binding đổi nội dung text node); id: heading đổi hay mất id.
          observer.disconnect();
          observer.observe(root, { childList: true });
          if (current) observer.observe(current, { childList: true, subtree: true, characterData: true, attributeFilter: ['id'] });
        }
        left = current;
        const labelledBy = current ? this.#labelOf(current, !!explicit) : undefined;
        syncAttribute(container, 'aria-labelledby', labelledBy);
        syncAttribute(container, 'aria-label', labelledBy ? undefined : name);
      };
      bind();
      onCleanup(() => observer?.disconnect());
    });
  }

  /**
   * Id of the element that names the modal: the default title, or the first heading of a custom `sdHeaderLeft`. Only
   * without a heading does the whole left cell (with its buttons) name it. None while that text is blank.
   */
  #labelOf(left: HTMLElement, hasExplicitLabel: boolean): string | undefined {
    const heading = left.querySelector<HTMLElement>('.sd-modal-title, h1, h2, h3, h4, h5, h6, [role="heading"]');
    const target = heading ?? (hasExplicitLabel ? null : left);
    if (!target?.textContent?.trim()) return undefined;
    // Transfer only our own generated id when a plain header gains a heading.
    if (target !== left && left.id === this.titleId) left.removeAttribute('id');
    if (!target.id) target.id = this.titleId;
    return target.id;
  }

  // why: PHẢI là ngOnDestroy, KHÔNG phải #destroyRef.onDestroy. Angular chạy executeOnDestroys
  // (ngOnDestroy) TRƯỚC processCleanups (mọi callback DestroyRef.onDestroy). `sdClosed = output()`
  // tự đăng ký một DestroyRef.onDestroy trong constructor của OutputEmitterRef ngay lúc khởi tạo
  // field — tức TRƯỚC hook nào đăng ký trong constructor của component. Đăng ký ở constructor thì
  // tới lượt mình chạy, emitter đã `destroyed = true` và `emit()` chỉ log cảnh báo rồi thoát.
  ngOnDestroy(): void {
    // why: overlay của MatDialog/MatBottomSheet sống trong CDK overlay container ở <body>,
    // KHÔNG nằm trong view của <sd-modal>. Host bị destroy (điều hướng route, @if tắt nhánh…)
    // mà không close ref thì overlay + backdrop ở lại mồ côi, che và chặn click cả trang.
    // Dùng forceClose (không qua beforeClose) vì đã destroy thì không thể huỷ việc đóng.
    //
    // Emit TRƯỚC khi forceClose: afterClosed()/afterDismissed() bắn BẤT ĐỒNG BỘ, mà subscription
    // của chúng dùng takeUntilDestroyed(#destroyRef) nên đã bị gỡ trước khi tới lượt. Không emit
    // ở đây thì destroy một modal đang mở sẽ đóng overlay mà KHÔNG bao giờ báo (sdClosed).
    this.#markClosed();
    this.forceClose();
  }

  // why: idempotent — chốt trên isOpened(). Đường destroy emit trước, nếu sau đó
  // afterClosed()/afterDismissed() vẫn kịp bắn thì lần thứ hai là no-op, không double-emit.
  #markClosed = (): void => {
    if (!this.isOpened()) return;
    this.isOpened.set(false);
    this.#closeRequest = undefined;
    this.sdClosed.emit();
  };

  // why: một chỗ duy nhất quyết định nền có được đóng hay không; cùng công thức với SdConfirmService — có truyền
  // enableBackdropClose thì theo nó, không thì theo cờ cũ.
  #backdropCloseAllowed(): boolean {
    return this.enableBackdropClose() ?? !this.disableBackdropClose();
  }

  // why: Esc tách khỏi cờ nền. Trước đây cả hai đi chung `disableClose` của Material nên mặc định (nền bị chặn) Esc
  // cũng không đóng được, trái mẫu dialog của WAI-ARIA. Chỉ khi consumer chủ động truyền enableBackdropClose=false
  // (tài liệu cũ hứa "chặn cả hai") mới chặn Esc theo.
  #escapeCloseAllowed(): boolean {
    return !this.disableEscapeClose() && this.enableBackdropClose() !== false;
  }

  #resolveWidth(): string {
    const w = this.width() || '80vw';
    if (this.#isMobile) return w;
    switch (w) {
      case 'lg':
        return '80vw';
      case 'md':
        return '60vw';
      case 'sm':
        return '40vw';
      case 'sx':
        return '20vw';
      default:
        return w;
    }
  }

  open = (): void => {
    if (this.isOpened()) {
      return;
    }
    this.alreadyOpened.set(true);
    this.isOpened.set(true);
    this.#resolvedWidth = this.#resolveWidth();

    if ((!this.view() && this.#isMobile) || this.view() === 'bottom-sheet') {
      this.#bottomSheetRef = this.#bottomSheet.open(this.templateRef(), {
        panelClass: this.#resolvePanelClass('sd-modal-bottom-sheet-panel'),
        ariaLabel: this.title() || undefined,
        // why: Material không bao giờ tự đóng: nó không xét Esc đã được control con xử lý (defaultPrevented) và bỏ qua
        // beforeClose. Modal tự nghe nền và Esc trong #bindDismiss.
        disableClose: true,
        closeOnNavigation: this.closeOnNavigation(),
      });
      this.#bindDismiss(this.#bottomSheetRef);
      this.#bottomSheetRef.afterDismissed().pipe(takeUntilDestroyed(this.#destroyRef)).subscribe(this.#markClosed);
    } else {
      this.#dialogRef = this.#dialog.open(this.templateRef(), {
        width: this.#resolvedWidth,
        maxWidth: 'calc(100vw - 32px)',
        panelClass: this.#resolvePanelClass('sd-modal-panel'),
        ariaLabelledBy: this.title() ? this.titleId : undefined,
        // why: Material không bao giờ tự đóng: nó không xét Esc đã được control con xử lý (defaultPrevented) và bỏ qua
        // beforeClose. Modal tự nghe nền và Esc trong #bindDismiss.
        disableClose: true,
        closeOnNavigation: this.closeOnNavigation(),
      });
      this.#bindDismiss(this.#dialogRef);
      this.#dialogRef.afterClosed().pipe(takeUntilDestroyed(this.#destroyRef)).subscribe(this.#markClosed);
    }
  };

  close = (): void => {
    if (this.beforeClose()) {
      void this.requestClose();
      return;
    }
    this.forceClose();
  };

  requestClose = (): Promise<boolean> => {
    const guard = this.beforeClose();
    if (!guard) {
      this.forceClose();
      return Promise.resolve(true);
    }
    if (this.#closeRequest) return this.#closeRequest;

    const request = Promise.resolve()
      .then(() => guard())
      .then(canClose => {
        if (!canClose) return false;
        this.forceClose();
        return true;
      })
      .catch((error: unknown) => {
        this.sdCloseError.emit(error);
        return false;
      });

    this.#closeRequest = request;
    void request.finally(() => {
      if (this.#closeRequest === request) this.#closeRequest = undefined;
    });
    return request;
  };

  forceClose = (): void => {
    this.#bottomSheetRef?.dismiss();
    this.#dialogRef?.close();
  };

  // why: luôn nghe, xét cờ lúc sự kiện tới chứ không lúc mở — consumer đổi `disableEscapeClose` / cờ nền khi modal đang
  // mở (vd khoá trong lúc lưu) thì lần Esc / bấm nền kế tiếp theo giá trị mới, cả hai chiều, như `sd-window`.
  #bindDismiss(ref: MatDialogRef<any> | MatBottomSheetRef<any>): void {
    const dismissRef = ref as SdModalDismissRef;
    dismissRef
      .backdropClick?.()
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe(() => {
        if (this.#backdropCloseAllowed()) this.close();
      });
    dismissRef
      .keydownEvents?.()
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe((event: KeyboardEvent) => {
        // why: control con (combobox, editor…) đã xử lý Esc thì gọi preventDefault; tổ hợp phím có modifier
        // không phải lệnh đóng — cùng điều kiện với xử lý Esc có sẵn của Material.
        if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (!this.#escapeCloseAllowed()) return;
        event.preventDefault();
        this.close();
      });
  }

  #resolvePanelClass(baseClass: string): string[] {
    const customClass = this.modalClass();
    const classes = [baseClass];

    if (typeof customClass === 'string') {
      classes.push(...customClass.split(/\s+/).filter(Boolean));
      return classes;
    }

    if (Array.isArray(customClass)) {
      classes.push(...customClass.filter(Boolean));
      return classes;
    }

    if (customClass && typeof customClass === 'object') {
      Object.entries(customClass).forEach(([className, enabled]) => {
        if (enabled) classes.push(className);
      });
    }

    return classes;
  }
}
