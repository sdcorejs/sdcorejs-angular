import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdConfirmService } from '@sdcorejs/angular/services/confirm';
import {
  type SdUnsavedChangesConfirmationAdapter,
  SdUnsavedChangesService,
  ɵsdAskUnsavedChanges,
} from '@sdcorejs/angular/services/unsaved-changes';

/**
 * Guard rời trang của `sd-page-form`: còn thay đổi chưa lưu (watcher của `SdUnsavedChangesService`, thường đăng ký
 * bằng `registerSdUnsavedChangesForm(..., { dirty: 'value' })`) thì hỏi bằng dialog xác nhận của Core: "Ở lại / Rời trang",
 * thêm "Lưu và rời" khi mọi phần đang sửa có save thật (`canSave`).
 *
 * why: adapter của service là của cả app (mặc định dialog xác nhận chung của Core); guard này truyền adapter riêng cho
 * lần hỏi này để dùng chữ của trang ("Rời trang" / "Ở lại") mà không đổi adapter app đã cấu hình.
 */
export const sdPageFormLeaveGuard: CanDeactivateFn<unknown> = (_component, _route, _state, next) => {
  const confirmService = inject(SdConfirmService);
  const i18n = inject(I18nService);
  const adapter: SdUnsavedChangesConfirmationAdapter = {
    confirm: context => {
      // why: khi có "Lưu và rời", câu "Thay đổi chưa lưu sẽ bị mất." sai và nút "Rời trang" dễ nhầm với nút lưu; dùng
      // câu và nhãn trung tính của service ("Bỏ thay đổi").
      const saving = !!context.canSave;
      const fallbackMessage = saving ? 'core.service.unsaved-changes.message' : 'core.module.layout.page.leave.message';
      return ɵsdAskUnsavedChanges(confirmService, context, {
        title: i18n.t('core.module.layout.page.leave.title'),
        message: context.watchers.find(watcher => watcher.message)?.message ?? i18n.t(fallbackMessage),
        stay: i18n.t('core.module.layout.page.leave.stay'),
        discard: i18n.t(saving ? 'core.service.unsaved-changes.discard' : 'core.module.layout.page.leave.leave'),
        save: i18n.t('core.service.unsaved-changes.save'),
      });
    },
  };
  return inject(SdUnsavedChangesService).ɵconfirmNavigation(next, { adapter });
};
