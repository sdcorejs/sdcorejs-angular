import { Signal } from '@angular/core';

export type SdUnsavedChangesMaybeAsync<T> = T | PromiseLike<T>;
export type SdUnsavedChangesDirtySource = boolean | Signal<boolean> | (() => boolean);
export type SdUnsavedChangesDecision = 'save' | 'discard' | 'cancel';
export type SdUnsavedChangesReason = 'navigation' | 'close' | 'manual';

export interface SdUnsavedChangesWatcher {
  readonly id: string;
  readonly scope?: unknown;
  readonly isDirty: SdUnsavedChangesDirtySource;
  readonly message?: string;
  readonly save?: () => SdUnsavedChangesMaybeAsync<void | boolean>;
  /**
   * `save` stores the changes, so the prompt may offer "Save and leave". Default: `true` when `save` is set. Set
   * `false` when `save` only accepts the current value as saved (the page saves through its own button). Ignored
   * without `save`: nothing can be stored then.
   */
  readonly canSave?: boolean;
  readonly reset?: () => SdUnsavedChangesMaybeAsync<void | boolean>;
  readonly discard?: () => SdUnsavedChangesMaybeAsync<void | boolean>;
  readonly cleanup?: () => void;
}

export interface SdUnsavedChangesPromptContext {
  readonly reason: SdUnsavedChangesReason;
  readonly scope?: unknown;
  readonly message: string;
  readonly watchers: readonly SdUnsavedChangesRegistration[];
  /** Every changed watcher can save (`canSave`), so answering `'save'` stores all of them. Otherwise `'save'` stays. */
  readonly canSave?: boolean;
}

export interface SdUnsavedChangesConfirmationAdapter {
  confirm(context: SdUnsavedChangesPromptContext): SdUnsavedChangesMaybeAsync<SdUnsavedChangesDecision | boolean>;
}

export interface SdUnsavedChangesRegistration {
  readonly id: string;
  readonly scope?: unknown;
  readonly message?: string;
  readonly destroyed: Signal<boolean>;
  readonly dirty: Signal<boolean>;
  markDirty(): void;
  markPristine(): void;
  save(): Promise<boolean>;
  reset(): Promise<boolean>;
  discard(): Promise<boolean>;
  destroy(): void;
}

export interface SdUnsavedChangesConfirmOptions {
  readonly scope?: unknown;
  readonly reason?: SdUnsavedChangesReason;
  /** Asks with this adapter for this call only, instead of `SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER`. */
  readonly adapter?: SdUnsavedChangesConfirmationAdapter;
}
