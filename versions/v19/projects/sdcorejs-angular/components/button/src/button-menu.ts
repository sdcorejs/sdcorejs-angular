import type { Signal } from '@angular/core';

/**
 * Menu mà `sd-button` mở. Nút giữ toàn bộ cách mở và đóng (bấm, rê chuột, phím, ARIA); menu chỉ biết mở, đóng và đặt tiêu
 * điểm. Menu tự đóng được (Esc, bấm ra ngoài, chọn mục): nút đọc `opened`.
 *
 * Nội bộ (`ɵ`): không thuộc SemVer.
 */
export interface ɵSdButtonMenu {
  readonly opened: Signal<boolean>;
  /** `aria-controls` của phần mở menu. */
  readonly id: Signal<string>;
  /** `false`: rê chuột không mở, chỉ bấm hoặc phím. Nút hỏi lúc con trỏ vào, không theo dõi. */
  hoverable(): boolean;
  open(trigger: HTMLButtonElement, focus: 'first' | 'last' | 'none'): void;
  focus(target: 'first' | 'last'): void;
  close(restoreFocus?: boolean): void;
}

/** Chỗ để một menu gắn bằng `SdButton.ɵattachMenu()` báo lại cho nút. */
export interface ɵSdButtonMenuHandle {
  /** Con trỏ vào hoặc rời menu. */
  pointer(inside: boolean): void;
  /** Tiêu điểm đã vào menu: menu thôi tự đóng khi con trỏ rời đi. */
  retain(): void;
  /** Gỡ menu khỏi nút; menu đang mở thì đóng. */
  detach(): void;
}
