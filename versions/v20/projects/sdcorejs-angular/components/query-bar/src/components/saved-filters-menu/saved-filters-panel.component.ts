import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

import { I18nService } from '@sdcorejs/angular/i18n';
import { SdIcon } from '@sdcorejs/angular/modules/icon';
import { SdConfirmService } from '@sdcorejs/angular/services/confirm';
import { SdNotifyService } from '@sdcorejs/angular/services/notify';

import { ɵSdQueryPanelDirective } from '../panel/query-panel';
import { ɵSD_SAVED_FILTERS_MAX, ɵSdSavedFilterRecord, ɵSdSavedFiltersRead, ɵsdReadSavedFilters } from './saved-filters-storage';

let nextHeadingId = 0;

/** First item of the menu, in the error colour: Clear of the owner (`sd-table`, `sd-query-bar`). */
export interface ɵSdSavedFiltersLead {
  label: string;
  icon: string;
  disabled?: boolean;
  /** Whole `data-autoid` of the item. */
  autoId?: string | null;
}

/**
 * The menu of the filter actions without its trigger, shared by `sd-query-bar` and `sd-table`: Clear, "Save current
 * filter", then the saved filters with their count. Owns the list, localStorage, the limit of 10, the name prompt, delete
 * with Undo and the keyboard. It knows records as `{ id, name, … }` only; what else a record holds is up to the owner
 * (`isRecord`, `content`). The owner binds its own button to `panel()`.
 *
 * Internal (`ɵ`): not part of SemVer.
 */
@Component({
  selector: 'sd-saved-filters-panel',
  templateUrl: './saved-filters-panel.component.html',
  styleUrl: './saved-filters-panel.component.scss',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdIcon, ɵSdQueryPanelDirective],
})
export class ɵSdSavedFiltersPanel<T extends ɵSdSavedFilterRecord> {
  readonly #i18n = inject(I18nService);
  readonly #confirm = inject(SdConfirmService);
  readonly #notify = inject(SdNotifyService);
  readonly #cdr = inject(ChangeDetectorRef);

  readonly headingLabel = computed(() => this.#i18n.t('core.component.query-bar.saved-filters.heading'));
  readonly emptyLabel = computed(() => this.#i18n.t('core.component.query-bar.saved-filters.empty'));
  readonly readErrorLabel = computed(() => this.#i18n.t('core.component.query-bar.saved-filters.read-error'));
  readonly saveLabel = computed(() => this.#i18n.t('core.component.query-bar.saved-filters.save'));
  /** `3/10`: what the heading shows. */
  readonly countLabel = computed(() => `${this.savedFilters().length}/${ɵSD_SAVED_FILTERS_MAX}`);
  /** The count in words, for the name of the menu. */
  readonly countText = computed(() =>
    this.#i18n.t('core.component.query-bar.saved-filters.count', {
      count: `${this.savedFilters().length}`,
      max: `${ɵSD_SAVED_FILTERS_MAX}`,
    })
  );
  readonly full = computed(() => this.savedFilters().length >= ɵSD_SAVED_FILTERS_MAX);
  readonly fullLabel = computed(() => this.#i18n.t('core.component.query-bar.saved-filters.full', { max: `${ɵSD_SAVED_FILTERS_MAX}` }));
  readonly headingId = `sd-query-saved-filters-heading-${nextHeadingId++}`;

  /** Whole localStorage key of the list. `undefined`: empty list, saving is off. */
  readonly storageKey = input<string | undefined>(undefined);

  /** Whether a stored entry, whose `id` and `name` were checked already, is a record of the owner. Others are dropped. */
  readonly isRecord = input.required<(record: ɵSdSavedFilterRecord & Record<string, unknown>) => boolean>();

  /** What a new record holds next to `id` and `name`; called when the user has given the name. */
  readonly content = input.required<() => Omit<T, 'id' | 'name'>>();

  /** `false` disables "Save current filter": there is nothing to save. */
  readonly canSave = input(true, { transform: booleanAttribute });

  /** Prefix of `data-autoid` (handoff section 12). */
  readonly autoId = input<string | undefined>(undefined);

  /** Accessible name of the menu; without it the heading names the menu. */
  readonly label = input<string | undefined>(undefined);

  readonly lead = input<ɵSdSavedFiltersLead | undefined>(undefined);

  /** The user picked a saved filter; the menu is closed already. */
  readonly apply = output<T>();

  /** The user picked the `lead` item; the menu is closed already. */
  readonly clear = output<void>();

  readonly savedFilters = signal<T[]>([]);
  /** The stored list could not be read (broken JSON, not an array, storage blocked). Saving replaces it. */
  readonly readError = signal(false);
  /** Delete buttons always shown at touch size (`pointer: coarse`), read when the panel opens. */
  readonly coarse = signal(false);

  readonly panel = viewChild.required<ɵSdQueryPanelDirective>('panel');

  constructor() {
    // why: reload whenever the storage key changes (e.g. host switches user/context).
    effect(() => {
      const read = this.#read();
      this.savedFilters.set(read.filters);
      this.readError.set(read.error);
    });

    // why: phát trước khi nội dung panel vẽ — màn hình chạm thấy nút xoá ngay, không cần rê chuột. Nghe ở panel chứ không ở
    // nút mở, vì nút mở do nơi dùng tự dựng.
    effect(onCleanup => {
      const opening = this.panel().ɵopening.subscribe(() => {
        this.coarse.set(typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches);
      });
      onCleanup(() => opening.unsubscribe());
    });
  }

  deleteLabel(name: string): string {
    return this.#i18n.t('core.component.query-bar.saved-filters.delete', { name });
  }

  autoIdOf(role: string): string | null {
    const base = this.autoId();
    return base ? `${base}-${role}` : null;
  }

  /** Prompts for a name and appends a record with the current content. What is on screen does not change. */
  async promptSave(): Promise<void> {
    if (!this.storageKey()) return;
    // why: window.prompt chặn UI thread, không style/i18n được và bị vô hiệu trong vài môi trường (iframe sandbox) —
    // dialog withInput dùng chung hạ tầng confirm của lib.
    let name: string | undefined;
    try {
      name = await this.#confirm.withInput(this.#i18n.t('core.component.query-bar.saved-filters.name-label'), {
        title: this.#i18n.t('core.component.query-bar.saved-filters.save'),
        required: true,
      });
    } catch {
      return; // user huỷ dialog
    }
    if (!name?.trim()) return;
    const list = this.#stored();
    // why: tab khác có thể đã lưu thêm trong lúc hộp thoại hỏi tên đang mở.
    if (list.length >= ɵSD_SAVED_FILTERS_MAX) {
      this.savedFilters.set(list);
      this.#notify.error(this.fullLabel());
      return;
    }
    const record = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      name: name.trim(),
      ...this.content()(),
    } as unknown as T;
    this.#write([...list, record]);
  }

  pick(filter: T): void {
    this.panel().close('select');
    this.apply.emit(filter);
  }

  onClear(): void {
    this.panel().close('select');
    this.clear.emit();
  }

  onSave(): void {
    this.panel().close('select');
    void this.promptSave();
  }

  /** Deletes the filter at `index` at once; the toast offers Undo. */
  remove(index: number): void {
    const removed = this.savedFilters()[index];
    if (!removed || !this.#write(this.#stored().filter(item => item.id !== removed.id))) return;
    const storage = this.storageKey();
    this.#notify.info(removed.name, {
      title: this.#i18n.t('core.component.query-bar.saved-filters.deleted'),
      actionLabel: this.#i18n.t('core.component.query-bar.saved-filters.undo'),
      onAction: () => this.#restore(removed, index, storage),
    });
  }

  /** Delete from the panel: focus moves to the next row, else to "Save current filter", else to the last row. */
  removeAt(index: number): void {
    this.remove(index);
    this.#cdr.detectChanges();
    const root = this.panel().element();
    if (!root) return;
    const next =
      this.#applyButtons(root)[index] ??
      root.querySelector<HTMLButtonElement>('.c-sf-save:not(:disabled)') ??
      this.#applyButtons(root).at(-1);
    (next ?? root).focus();
  }

  /**
   * Arrow keys move over Clear, "Save current filter" and the apply buttons only (handoff section 5.3); → or Tab
   * reach the delete button of the row, ← or Shift+Tab come back; Delete removes the filter of an apply button.
   */
  onKeydown(event: KeyboardEvent): void {
    const root = this.panel().element();
    const target = event.target as HTMLElement;
    if (!root) return;
    // why: nút xoá cũng là menuitem nhưng nằm ngoài vòng mũi tên — chọn theo class, không theo role.
    const items = Array.from(
      root.querySelectorAll<HTMLButtonElement>('.c-sf-clear:not(:disabled), .c-sf-save:not(:disabled), .c-sf-apply:not(:disabled)')
    );
    const row = target.closest<HTMLElement>('.c-sf-row');
    const index = row ? Array.from(root.querySelectorAll('.c-sf-row')).indexOf(row) : -1;
    const onApply = target.classList.contains('c-sf-apply');
    const onDelete = target.classList.contains('c-sf-del');
    const current = onDelete
      ? items.indexOf(row!.querySelector<HTMLButtonElement>('.c-sf-apply')!)
      : items.indexOf(target as HTMLButtonElement);
    const focusItem = (position: number): void => {
      if (items.length) items[(position + items.length) % items.length].focus();
    };
    switch (event.key) {
      case 'ArrowDown':
        focusItem(current + 1);
        break;
      case 'ArrowUp':
        focusItem(current < 0 ? -1 : current - 1);
        break;
      case 'Home':
        focusItem(0);
        break;
      case 'End':
        focusItem(-1);
        break;
      case 'ArrowRight':
        if (!onApply) return;
        row!.querySelector<HTMLButtonElement>('.c-sf-del')!.focus();
        break;
      case 'ArrowLeft':
        if (!onDelete) return;
        row!.querySelector<HTMLButtonElement>('.c-sf-apply')!.focus();
        break;
      case 'Tab':
        // why: Tab ra khỏi panel thì panel tự đóng; chỉ giữ lại hai bước trong cùng một hàng.
        if (onApply && !event.shiftKey) row!.querySelector<HTMLButtonElement>('.c-sf-del')!.focus();
        else if (onDelete && event.shiftKey) row!.querySelector<HTMLButtonElement>('.c-sf-apply')!.focus();
        else return;
        break;
      case 'Delete':
        if (!onApply) return;
        this.removeAt(index);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  #applyButtons(root: HTMLElement): HTMLButtonElement[] {
    return Array.from(root.querySelectorAll<HTMLButtonElement>('.c-sf-apply'));
  }

  #read(): ɵSdSavedFiltersRead<T> {
    const storage = this.storageKey();
    const isRecord = this.isRecord();
    if (!storage) return { filters: [], error: false };
    try {
      return ɵsdReadSavedFilters<T>(localStorage.getItem(storage), isRecord);
    } catch {
      // Storage bị chặn (SecurityError): như dữ liệu đọc không được.
      return { filters: [], error: true };
    }
  }

  /**
   * The list to change: what is stored now, not what was read earlier. Another tab may have written since, and Undo of a
   * toast may run after this panel is gone and a new one has saved.
   */
  #stored(): T[] {
    const { filters, error } = this.#read();
    return error ? this.savedFilters() : filters;
  }

  /** Undo of a delete: back at its old index, clamped to the current length. */
  #restore(filter: T, index: number, storage: string | undefined): void {
    const list = this.#stored();
    if (storage !== this.storageKey() || list.some(item => item.id === filter.id)) return;
    const at = Math.min(index, list.length);
    this.#write([...list.slice(0, at), filter, ...list.slice(at)]);
  }

  /**
   * Shows `next` and writes it. A failing write (quota, blocked storage) puts the previous list back and shows an error
   * toast without the exception text.
   */
  #write(next: T[]): boolean {
    const storage = this.storageKey();
    if (!storage) return false;
    const previous = this.savedFilters();
    this.savedFilters.set(next);
    try {
      localStorage.setItem(storage, JSON.stringify(next));
    } catch {
      this.savedFilters.set(previous);
      this.#notify.error(this.#i18n.t('core.component.query-bar.saved-filters.write-error'));
      return false;
    }
    this.readError.set(false);
    return true;
  }
}
