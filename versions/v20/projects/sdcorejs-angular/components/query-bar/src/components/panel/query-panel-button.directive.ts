import { afterRenderEffect, computed, DestroyRef, Directive, effect, inject, input } from '@angular/core';
import { SdButton } from '@sdcorejs/angular/components/button';

import { ɵSdQueryPanelDirective } from './query-panel';

/**
 * `sd-button` mở một menu `ɵSdQueryPanelDirective`: nút bộ lọc đã lưu của `sd-query-bar` và của hàng lọc `sd-table`. Trạng
 * thái menu, tiêu điểm và sự kiện đặt trên thẻ `button` gốc bên trong: host của `sd-button` không nhận tiêu điểm và không có
 * role. Phần tử thường thì dùng `ɵSdQueryPanelTriggerDirective`.
 *
 * Nội bộ (`ɵ`): không thuộc SemVer.
 */
@Directive({
  selector: 'sd-button[sdQueryPanelButton]',
  standalone: true,
})
export class ɵSdQueryPanelButtonDirective {
  readonly panel = input.required<ɵSdQueryPanelDirective>({ alias: 'sdQueryPanelButton' });

  readonly #host = inject(SdButton);
  readonly #button = computed(() => this.#host.trigger()?.nativeElement);
  readonly #expanded = computed(() => {
    const button = this.#button();
    return !!button && this.panel().isOpen() && this.panel().origin() === button;
  });
  #pointer = false;

  constructor() {
    // why: click của thẻ button chứ không phải output `click` của sd-button, vì output đó bỏ qua lần bấm thứ hai trong 300ms.
    effect(onCleanup => {
      const button = this.#button();
      if (!button) return;
      const onPointerDown = () => (this.#pointer = true);
      const onClick = () => {
        // why: Enter và Space trên <button> phát click mà không có pointerdown đi trước.
        const keyboard = !this.#pointer;
        this.#pointer = false;
        const panel = this.panel();
        if (this.#expanded()) panel.close('close');
        else panel.open(button, { keyboard });
      };
      button.addEventListener('pointerdown', onPointerDown);
      button.addEventListener('click', onClick);
      onCleanup(() => {
        button.removeEventListener('pointerdown', onPointerDown);
        button.removeEventListener('click', onClick);
      });
    });
    // why: ghi sau lượt render — binding của chính sd-button cũng đặt ba thuộc tính này trong lần vẽ đầu.
    afterRenderEffect({
      write: () => {
        const button = this.#button();
        if (!button) return;
        const expanded = this.#expanded();
        button.setAttribute('aria-haspopup', 'menu');
        button.setAttribute('aria-expanded', `${expanded}`);
        if (expanded) button.setAttribute('aria-controls', this.panel().controlledId());
        else button.removeAttribute('aria-controls');
      },
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.#expanded()) this.panel().close('detach');
    });
  }
}
