import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';

/** Thiết bị có rê chuột được hay không: một câu trả lời cho mọi nút, đổi theo thiết bị (cắm chuột vào máy tính bảng). */
@Injectable({ providedIn: 'root' })
export class SdHoverCapability {
  // why: không có matchMedia (SSR, môi trường test) thì coi là rê được.
  readonly #query = inject(DOCUMENT).defaultView?.matchMedia?.('(hover: none)');
  readonly #none = signal(!!this.#query?.matches);
  /** `true`: không rê được, ví dụ màn hình cảm ứng. */
  readonly none = this.#none.asReadonly();

  constructor() {
    const update = (event: MediaQueryListEvent) => this.#none.set(event.matches);
    this.#query?.addEventListener?.('change', update);
    inject(DestroyRef).onDestroy(() => this.#query?.removeEventListener?.('change', update));
  }
}
