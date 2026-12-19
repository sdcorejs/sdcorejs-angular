import { InjectionToken, inject } from '@angular/core';
import type { RouterStateSnapshot } from '@angular/router';

// why: tách khỏi unsaved-changes.tokens.ts (adapter mặc định dùng SdConfirmService) cho rõ ranh giới. Tab-router vẫn import
// cả entry `services/unsaved-changes`; phần confirm chỉ rơi khỏi bundle nhờ tree-shaking khi app không dùng nó.

/**
 * Where a watcher was registered: a container that keeps pages alive while another one is shown (the tabs of
 * `sd-tab-router-outlet`). Internal: shape may change without notice.
 */
export interface ɵSdUnsavedChangesOwner {
  /** The page is the one on screen: a navigation prompt asks about it. Pages in the background keep their changes. */
  active(): boolean;
  /** The container is still rendered in `next`, so its background pages keep their changes. Unknown: assume it is. */
  keptAlive?(next: RouterStateSnapshot): boolean;
}

/** Provided per page by keep-alive containers; read when a watcher registers or a close guard is created. Internal. */
export const ɵSD_UNSAVED_CHANGES_OWNER = new InjectionToken<ɵSdUnsavedChangesOwner>('ɵSD_UNSAVED_CHANGES_OWNER');

// why: register() và createSdUnsavedChangesCloseGuard thường chạy trong field initializer của trang (có injection
// context) nên đọc được owner do container cấp. Gọi ở chỗ khác (ngOnInit, callback) thì không có context: kết quả là
// null và watcher / guard thuộc mọi prompt như trước.
export function ɵcaptureSdUnsavedChangesOwner(): ɵSdUnsavedChangesOwner | null {
  try {
    return inject(ɵSD_UNSAVED_CHANGES_OWNER, { optional: true });
  } catch {
    return null;
  }
}
