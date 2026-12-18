import { computed, DestroyRef, Directive, effect, ElementRef, inject, input, untracked } from '@angular/core';
import { SdButton, ɵSdButtonMenu } from '@sdcorejs/angular/components/button';

import { ɵSdQueryPanelDirective } from './query-panel';

/**
 * Cho `sd-button` mở một `ɵSdQueryPanelDirective` thay cho các `sd-button-item`: menu bộ lọc đã lưu có nút xoá từng dòng.
 * Cách mở và đóng (bấm, rê chuột, phím, mũi tên, ARIA) là của `sd-button`; directive chỉ gắn panel vào nút và gỡ ra khi
 * huỷ. Phần tử thường thì dùng `ɵSdQueryPanelTriggerDirective`.
 *
 * Nội bộ (`ɵ`): không thuộc SemVer.
 */
@Directive({
  selector: 'sd-button[sdQueryPanelButton]',
  standalone: true,
})
export class ɵSdQueryPanelButtonDirective {
  readonly panel = input.required<ɵSdQueryPanelDirective>({ alias: 'sdQueryPanelButton' });
  /**
   * Trả về `false`: rê chuột không mở panel dù nút bật `openOnHover`; bấm và phím vẫn mở. Là hàm vì câu trả lời có thể đổi
   * giữa một lượt vẽ: ô đang có tiêu điểm bị gỡ thì trình duyệt báo `focusout` ngay lúc đó.
   */
  readonly hoverable = input<() => boolean>(() => true, { alias: 'sdQueryPanelButtonHover' });

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #menu: ɵSdButtonMenu = {
    // why: cùng một panel có thể đang mở cho một phần tử khác.
    opened: computed(() => this.panel().isOpen() && this.#host.contains(this.panel().origin() ?? null)),
    id: computed(() => this.panel().controlledId()),
    hoverable: () => this.hoverable()(),
    open: (trigger, focus) => this.panel().open(trigger, { focus: focus !== 'none', keyboard: true, last: focus === 'last' }),
    focus: target => this.panel().focusOption(target),
    // why: `switch` là lý do đóng không trả tiêu điểm về nút.
    close: restoreFocus => this.panel().close(restoreFocus ? 'close' : 'switch'),
  };
  readonly #handle = inject(SdButton).ɵattachMenu(this.#menu);

  constructor() {
    effect(onCleanup => {
      const root = this.#menu.opened() ? untracked(this.panel).element() : undefined;
      if (!root) return;
      const enter = () => this.#handle.pointer(true);
      const leave = () => this.#handle.pointer(false);
      const retain = () => this.#handle.retain();
      root.addEventListener('pointerenter', enter);
      root.addEventListener('pointerleave', leave);
      root.addEventListener('focusin', retain);
      onCleanup(() => {
        root.removeEventListener('pointerenter', enter);
        root.removeEventListener('pointerleave', leave);
        root.removeEventListener('focusin', retain);
      });
    });
    inject(DestroyRef).onDestroy(() => this.#handle.detach());
  }
}
