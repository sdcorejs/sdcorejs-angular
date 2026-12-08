import { ChangeDetectionStrategy, Component, Injector, afterNextRender, computed, inject, input, signal, viewChild } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { Utilities } from '@sdcorejs/utils/fns';
import { SdButton } from '@sdcorejs/angular/components/button';
import { SdInform } from '@sdcorejs/angular/components/inform';
import { SdModal } from '@sdcorejs/angular/components/modal';
import { SdCheckbox } from '@sdcorejs/angular/forms/checkbox';
import { SdInput } from '@sdcorejs/angular/forms/input';
import { SdRadio } from '@sdcorejs/angular/forms/radio';
import { I18nService, SdTranslatePipe } from '@sdcorejs/angular/i18n';
import type { SdViewTabShareScope } from './view-tabs.model';

/** What the user filled in the "Save as new…" dialog. `shareScopeId: null` is "Only me". */
export interface ɵSdViewTabDraft {
  readonly name: string;
  readonly shareScopeId: string | null;
  readonly default: boolean;
}

/** Result of a save attempt, as the dialog shows it. */
export type ɵSdViewTabSaveResult = 'saved' | 'name-taken' | 'error';

/** Radio value of "Only me"; never sent to the store. */
const PRIVATE = 'sd-view-tabs:private';

/** "Save as new…" dialog of `sd-view-tabs` (internal). The owner validates nothing: it saves and returns the result. */
@Component({
  selector: 'sd-view-tabs-save-dialog',
  standalone: true,
  imports: [SdModal, SdButton, SdInform, SdInput, SdRadio, SdCheckbox, SdTranslatePipe],
  templateUrl: './view-tabs-save-dialog.component.html',
  styleUrl: './view-tabs-save-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ɵSdViewTabsSaveDialog {
  readonly #i18n = inject(I18nService);
  readonly #injector = inject(Injector);
  #opening = 0;
  /** `data-autoid` of the dialog body, or `null`. */
  readonly autoId = input<string | null>(null);
  readonly shareScopes = input<readonly SdViewTabShareScope[]>([]);
  /** Names in use (any case); checked before `save` is called. */
  readonly takenNames = input<readonly string[]>([]);
  readonly save = input.required<(draft: ɵSdViewTabDraft) => Promise<ɵSdViewTabSaveResult>>();

  protected readonly modal = viewChild.required(SdModal);
  /** Links the body in the overlay container to this instance. */
  protected readonly dialogKey = Utilities.generateUuid();
  protected readonly form = new FormGroup({});
  protected readonly name = signal('');
  protected readonly scope = signal<string>(PRIVATE);
  protected readonly isDefault = signal(false);
  protected readonly submitted = signal(false);
  protected readonly saving = signal(false);
  /** Name the store refused as taken (lower case). */
  readonly #refused = signal<string | null>(null);
  /** Text of the store failure shown in the dialog. */
  protected readonly failure = signal<string | null>(null);

  protected readonly scopeItems = computed(() => [
    { id: PRIVATE, label: this.#i18n.t('core.component.view-tabs.dialog.scope-private') },
    ...this.shareScopes().map(scope => ({ id: scope.id, label: scope.label })),
  ]);
  protected readonly nameError = computed<string | undefined>(() => {
    if (!this.submitted()) return undefined;
    const name = this.name().trim();
    if (!name) return this.#i18n.t('core.component.view-tabs.dialog.name-required');
    const lower = name.toLocaleLowerCase();
    if (this.#refused() === lower || this.takenNames().some(taken => taken.trim().toLocaleLowerCase() === lower)) {
      return this.#i18n.t('core.component.view-tabs.dialog.name-taken', { name });
    }
    return undefined;
  });

  get opened(): boolean {
    return this.modal().isOpened();
  }

  open(): void {
    ++this.#opening;
    // Errors show once a field is touched; a new dialog starts clean.
    this.form.markAsUntouched();
    this.form.markAsPristine();
    this.name.set('');
    this.scope.set(PRIVATE);
    this.isDefault.set(false);
    this.submitted.set(false);
    this.saving.set(false);
    this.#refused.set(null);
    this.failure.set(null);
    this.modal().open();
  }

  close(): void {
    ++this.#opening;
    this.modal().forceClose();
  }

  protected onNameChange(value: unknown): void {
    this.name.set(typeof value === 'string' ? value : '');
    this.failure.set(null);
  }

  protected onScopeChange(value: unknown): void {
    this.scope.set(typeof value === 'string' && value ? value : PRIVATE);
  }

  protected async submit(): Promise<void> {
    if (this.saving()) return;
    this.submitted.set(true);
    this.form.markAllAsTouched();
    if (this.nameError()) {
      this.#focusName();
      return;
    }
    const name = this.name().trim();
    const opening = this.#opening;
    this.saving.set(true);
    this.failure.set(null);
    let result: ɵSdViewTabSaveResult;
    try {
      result = await this.save()({ name, shareScopeId: this.scope() === PRIVATE ? null : this.scope(), default: this.isDefault() });
    } catch {
      result = 'error';
    }
    if (opening !== this.#opening) return;
    this.saving.set(false);
    if (result === 'saved') {
      this.close();
    } else if (result === 'name-taken') {
      this.#refused.set(name.toLocaleLowerCase());
      this.#focusName();
    } else {
      this.failure.set(this.#i18n.t('core.component.view-tabs.save-error', { name }));
    }
  }

  #focusName(): void {
    afterNextRender(
      () => {
        // The dialog lives in the overlay container, not under the host.
        const body = document.querySelector<HTMLElement>(`[data-sd-view-tabs-dialog="${this.dialogKey}"]`);
        body?.querySelector<HTMLInputElement>('input')?.focus();
      },
      { injector: this.#injector }
    );
  }
}
