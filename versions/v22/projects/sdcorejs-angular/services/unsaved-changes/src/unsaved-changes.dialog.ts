import type { SdConfirmService } from '@sdcorejs/angular/services/confirm';
import type { SdUnsavedChangesDecision, SdUnsavedChangesPromptContext } from './unsaved-changes.model';

/** Texts of the leave prompt. Internal: shape may change without notice. */
export interface ɵSdUnsavedChangesDialogText {
  readonly title: string;
  readonly message: string;
  readonly stay: string;
  readonly discard: string;
  readonly save: string;
}

/**
 * Asks with the Core confirm dialog: "Stay / Discard / Save and leave" when the context can save, else "Stay / Discard".
 * Closing without a choice (Esc, a click on the backdrop) stays. Internal: used by the default adapter and the leave guard of `sd-page-form`.
 */
export async function ɵsdAskUnsavedChanges(
  confirm: SdConfirmService,
  context: SdUnsavedChangesPromptContext,
  text: ɵSdUnsavedChangesDialogText
): Promise<SdUnsavedChangesDecision> {
  try {
    if (context.canSave) {
      return await confirm.withActions<SdUnsavedChangesDecision>(text.message, {
        title: text.title,
        enableBackdropClose: true,
        // Ở lại đứng đầu nên nhận focus: Enter không làm mất dữ liệu.
        actions: [
          { value: 'cancel', title: text.stay, color: 'secondary' },
          { value: 'discard', title: text.discard, color: 'warning' },
          { value: 'save', title: text.save, color: 'primary' },
        ],
      });
    }
    await confirm.confirm(text.message, {
      title: text.title,
      yesTitle: text.discard,
      noTitle: text.stay,
      yesButtonColor: 'warning',
      enableBackdropClose: true,
    });
    return 'discard';
  } catch {
    return 'cancel';
  }
}
