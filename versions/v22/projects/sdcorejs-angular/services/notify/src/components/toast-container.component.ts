import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, computed, inject, OnDestroy, signal, WritableSignal } from '@angular/core';
import { SdViewportService } from '@sdcorejs/angular/services/viewport';
import { SD_NOTIFY_CONFIGURATION } from '../notify.configuration';
import { ToastData } from '../notify.model';
import { ToastComponent } from './toast/toast.component';

/** Độ trễ giữa lúc xoá và lúc ghi lại một region, để screen reader nhận ra nội dung thay đổi. */
const ANNOUNCE_DELAY_MS = 100;

// why: `min()` và `max()` không nhận số 0 không đơn vị; `offset: { inline: '0' }` vẫn phải chạy như trong CSS thường.
const cssLength = (value: string | undefined): string | undefined => (value?.trim() === '0' ? '0px' : value);

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  selector: 'toast-container',
  standalone: true,
  imports: [ToastComponent],
  template: `
    <div
      class="toast-container"
      [attr.data-position]="position()"
      [style.--sd-notify-offset-block]="offsetBlock()"
      [style.--sd-notify-offset-inline]="offsetInline()">
      @for (toast of toasts(); track toast.id) {
        <toast [data]="toast"> </toast>
      }
    </div>
    <!-- why: a live region must be in the DOM BEFORE its content changes for screen readers to announce
         it reliably; a new toast that carries aria-live itself is often skipped. Both regions live as long
         as the container (D-027). -->
    <div class="toast-live-region" role="status" aria-live="polite" aria-atomic="true" data-autoid="services-notify-live-polite">
      {{ politeMessage() }}
    </div>
    <div class="toast-live-region" role="alert" aria-live="assertive" aria-atomic="true" data-autoid="services-notify-live-assertive">
      {{ assertiveMessage() }}
    </div>
  `,
  styles: [
    `
      .toast-container {
        /* why: khoảng cách ngang lớn là cho màn rộng; ở màn hẹp nó nhường chỗ để toast 350px không bị ép lại. */
        --sd-notify-inline: min(var(--sd-notify-offset-inline, 20px), max(20px, 100vw - 370px));
        --sd-toast-max-width: calc(100vw - var(--sd-notify-inline) - 20px);
        position: fixed;
        top: var(--sd-notify-offset-block, 20px);
        right: var(--sd-notify-inline);
        z-index: var(--sd-z-overlay, 9999);
        display: flex;
        flex-direction: column;
        pointer-events: none; /* Cho phép click xuyên qua vùng trống */
      }
      .toast-container[data-position$='-left'] {
        --sd-toast-enter-x: -100%;
        right: auto;
        left: var(--sd-notify-inline);
      }
      .toast-container[data-position$='-center'] {
        --sd-notify-inline: 20px;
        --sd-toast-enter-x: 0;
        --sd-toast-enter-y: -100%;
        right: 0;
        left: 0;
        align-items: center;
      }
      .toast-container[data-position^='bottom-'] {
        top: auto;
        bottom: max(var(--sd-notify-offset-block, 20px), env(safe-area-inset-bottom, 0px));
        /* why: danh sách để toast mới đứng đầu; đảo chiều thì toast mới nằm sát mép dưới. */
        flex-direction: column-reverse;
      }
      .toast-container[data-position^='bottom-'] toast {
        margin: 12px 0 0;
      }
      .toast-container[data-position='bottom-center'] {
        --sd-toast-enter-y: 100%;
      }
      /* why: the old "sd-toast" selector matched nothing (the element is <toast>). */
      toast {
        pointer-events: auto; /* Bật lại click cho toast */
      }
      .toast-live-region {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        padding: 0;
        overflow: hidden;
        clip: rect(0 0 0 0);
        white-space: nowrap;
        border: 0;
      }
    `,
  ],
})
export class ToastContainerComponent implements OnDestroy {
  readonly #configuration = inject(SD_NOTIFY_CONFIGURATION, { optional: true });
  readonly #viewport = inject(SdViewportService);
  readonly #mobile = computed(() => (this.#viewport.isMobile() ? this.#configuration?.mobile : undefined));
  protected readonly position = computed(() => this.#mobile()?.position ?? this.#configuration?.position ?? 'top-right');
  protected readonly offsetBlock = computed(() => cssLength(this.#mobile()?.offset?.block ?? this.#configuration?.offset?.block));
  protected readonly offsetInline = computed(() => cssLength(this.#mobile()?.offset?.inline ?? this.#configuration?.offset?.inline));
  toasts: WritableSignal<ToastData[]> = signal([]);
  readonly politeMessage = signal('');
  readonly assertiveMessage = signal('');
  readonly #timers = new Set<ReturnType<typeof setTimeout>>();

  /**
   * Đọc `text` qua region tương ứng. Region được xoá trước rồi mới ghi lại sau một nhịp ngắn, để hai
   * thông báo giống hệt nhau liên tiếp vẫn được đọc.
   */
  announce(politeness: 'polite' | 'assertive', text: string): void {
    const region = politeness === 'assertive' ? this.assertiveMessage : this.politeMessage;
    region.set('');
    const timer = setTimeout(() => {
      this.#timers.delete(timer);
      region.set(text);
    }, ANNOUNCE_DELAY_MS);
    this.#timers.add(timer);
  }

  ngOnDestroy(): void {
    this.#timers.forEach(timer => clearTimeout(timer));
    this.#timers.clear();
  }
}
