import { DOCUMENT } from '@angular/common';
import { InjectionToken, inject } from '@angular/core';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdConfirmService } from '@sdcorejs/angular/services/confirm';
import { ɵsdAskUnsavedChanges } from './unsaved-changes.dialog';
import { SdUnsavedChangesConfirmationAdapter, SdUnsavedChangesDecision, SdUnsavedChangesPromptContext } from './unsaved-changes.model';

export interface SdUnsavedChangesWindow {
  addEventListener(type: 'beforeunload', listener: (event: BeforeUnloadEvent) => void): void;
  removeEventListener(type: 'beforeunload', listener: (event: BeforeUnloadEvent) => void): void;
  /** @deprecated No longer called: the default prompt is the Core dialog. Provide `SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER` to drive the prompt in tests. */
  confirm?(message?: string): boolean;
}

export const SD_UNSAVED_CHANGES_WINDOW = new InjectionToken<SdUnsavedChangesWindow | null>('SD_UNSAVED_CHANGES_WINDOW', {
  factory: () => inject(DOCUMENT).defaultView as SdUnsavedChangesWindow | null,
});

/**
 * Asks before unsaved changes are dropped. The default opens the themed Core confirm dialog (`SdConfirmService`) with
 * translated texts: "Stay / Discard changes", plus "Save and leave" when the context can save (`canSave`). Closing
 * without a choice stays.
 */
export const SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER = new InjectionToken<SdUnsavedChangesConfirmationAdapter>(
  'SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER',
  {
    factory: () => {
      // why: window.confirm cũ không theo theme, nút OK/Cancel theo ngôn ngữ trình duyệt và chặn cả luồng JS.
      // Dialog của Core dùng cùng chuỗi i18n với phần còn lại của app.
      const confirmService = inject(SdConfirmService);
      const i18n = inject(I18nService);
      return {
        confirm: (context: SdUnsavedChangesPromptContext): Promise<SdUnsavedChangesDecision> =>
          ɵsdAskUnsavedChanges(confirmService, context, {
            title: i18n.t('core.service.unsaved-changes.title'),
            message: context.message || i18n.t('core.service.unsaved-changes.message'),
            stay: i18n.t('core.service.unsaved-changes.stay'),
            discard: i18n.t('core.service.unsaved-changes.discard'),
            save: i18n.t('core.service.unsaved-changes.save'),
          }),
      };
    },
  }
);
