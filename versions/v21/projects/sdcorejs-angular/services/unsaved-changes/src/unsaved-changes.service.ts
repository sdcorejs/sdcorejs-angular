import { DestroyRef, Injectable, computed, effect, inject, isSignal, signal } from '@angular/core';
import type { RouterStateSnapshot } from '@angular/router';
import { I18nService } from '@sdcorejs/angular/i18n';
import {
  SdUnsavedChangesConfirmOptions,
  SdUnsavedChangesDecision,
  SdUnsavedChangesRegistration,
  SdUnsavedChangesWatcher,
} from './unsaved-changes.model';
import { ɵcaptureSdUnsavedChangesOwner, type ɵSdUnsavedChangesOwner } from './unsaved-changes.owner';
import { SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER, SD_UNSAVED_CHANGES_WINDOW } from './unsaved-changes.tokens';

interface RegistryEntry {
  readonly watcher: SdUnsavedChangesWatcher;
  readonly owner: ɵSdUnsavedChangesOwner | null;
  readonly dirtyOverride: ReturnType<typeof signal<boolean | undefined>>;
  readonly destroyed: ReturnType<typeof signal<boolean>>;
  readonly dirty: ReturnType<typeof computed<boolean>>;
  readonly ref: SdUnsavedChangesRegistration;
}

@Injectable({ providedIn: 'root' })
export class SdUnsavedChangesService {
  readonly #adapter = inject(SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER);
  readonly #window = inject(SD_UNSAVED_CHANGES_WINDOW);
  readonly #i18n = inject(I18nService);
  readonly #destroyRef = inject(DestroyRef);
  readonly #entries = signal<readonly RegistryEntry[]>([]);
  readonly #pendingPrompts = new Map<unknown, { readonly entries: readonly RegistryEntry[]; readonly asked: Promise<boolean> }>();

  readonly registrations = computed(() => this.#entries().map(entry => entry.ref));
  readonly dirty = computed(() => this.#dirtyEntries().length > 0);

  constructor() {
    effect(onCleanup => {
      if (!this.#window || !this.dirty()) return;
      const listener = (event: BeforeUnloadEvent): void => {
        const message = this.#dirtyEntries()[0]?.watcher.message ?? this.#i18n.t('core.service.unsaved-changes.message');
        event.preventDefault();
        event.returnValue = message;
      };
      this.#window.addEventListener('beforeunload', listener);
      onCleanup(() => this.#window?.removeEventListener('beforeunload', listener));
    });

    this.#destroyRef.onDestroy(() => {
      for (const entry of this.#entries()) {
        if (entry.destroyed()) continue;
        entry.destroyed.set(true);
        this.#runCleanup(entry.watcher);
      }
      this.#entries.set([]);
      this.#pendingPrompts.clear();
    });
  }

  register(watcher: SdUnsavedChangesWatcher): SdUnsavedChangesRegistration {
    // why: hai tab của cùng một màn (vd `product/1/update` và `product/2/update`) đăng ký cùng id; mỗi tab cần registration
    // riêng, nếu không tab sau dùng chung ref của tab trước và đóng tab sau là huỷ bảo vệ của tab trước.
    const owner = ɵcaptureSdUnsavedChangesOwner();
    const existing = this.#entries().find(
      entry => entry.watcher.id === watcher.id && Object.is(entry.watcher.scope, watcher.scope) && entry.owner === owner
    );
    if (existing) {
      if (existing.watcher !== watcher) this.#runCleanup(watcher);
      return existing.ref;
    }

    const dirtyOverride = signal<boolean | undefined>(undefined);
    const destroyed = signal(false);
    const dirty = computed(() => !destroyed() && (dirtyOverride() ?? readDirty(watcher.isDirty)));
    const entry = {} as RegistryEntry;
    const ref: SdUnsavedChangesRegistration = {
      id: watcher.id,
      scope: watcher.scope,
      message: watcher.message,
      destroyed: destroyed.asReadonly(),
      dirty,
      markDirty: () => dirtyOverride.set(true),
      markPristine: () => dirtyOverride.set(false),
      save: () => this.#runEntryAction(entry, 'save'),
      reset: () => this.#runEntryAction(entry, 'reset'),
      discard: () => this.#runEntryAction(entry, 'discard'),
      destroy: () => this.#destroyEntry(entry),
    };
    Object.assign(entry, { watcher, owner, dirtyOverride, destroyed, dirty, ref });
    this.#entries.update(entries => [...entries, entry]);
    return ref;
  }

  hasChanges(scope?: unknown): boolean {
    return this.#dirtyEntries(scope).length > 0;
  }

  confirmLeave(options: SdUnsavedChangesConfirmOptions = {}): Promise<boolean> {
    return this.#confirm(options, options.reason === 'navigation' ? leavesPage() : () => true);
  }

  /**
   * Navigation prompt that knows the target state, so pages kept alive in the background are asked about when the
   * navigation removes their container. Internal, used by `sdUnsavedChangesGuard` and `sdPageFormLeaveGuard`.
   */
  ɵconfirmNavigation(
    next: RouterStateSnapshot | undefined,
    options: Omit<SdUnsavedChangesConfirmOptions, 'reason'> = {}
  ): Promise<boolean> {
    return this.#confirm({ ...options, reason: 'navigation' }, leavesPage(next));
  }

  /**
   * Close prompt of one page kept alive by a container (a tab of `sd-tab-router-outlet`): asks about the watchers of that
   * page and those registered outside any page, not about the other tabs. Internal, used by
   * `createSdUnsavedChangesCloseGuard`.
   */
  ɵconfirmClose(owner: ɵSdUnsavedChangesOwner | null, options: Omit<SdUnsavedChangesConfirmOptions, 'reason'> = {}): Promise<boolean> {
    const include = owner ? (entry: RegistryEntry) => entry.owner === null || entry.owner === owner : () => true;
    return this.#confirm({ ...options, reason: 'close' }, include);
  }

  #confirm(options: SdUnsavedChangesConfirmOptions, include: (entry: RegistryEntry) => boolean, followUp = false): Promise<boolean> {
    const reason = options.reason ?? 'manual';
    let entries: RegistryEntry[];
    try {
      entries = this.#dirtyEntries(options.scope).filter(include);
    } catch {
      // Watcher hay owner ném lỗi lúc đọc: giữ trang lại (fail closed) như callback của watcher.
      return Promise.resolve(false);
    }
    if (!entries.length) return Promise.resolve(true);
    const promptKey = options.scope;
    const existingPrompt = this.#pendingPrompts.get(promptKey);
    if (existingPrompt) {
      // why: prompt đang mở chỉ trả lời cho những phần nó đã hỏi. Prompt sau cần thêm phần khác (vd đóng tab nền trong lúc
      // prompt điều hướng của tab đang mở chưa đóng) thì hỏi tiếp phần còn lại sau khi prompt trước cho đi; trước giữ lại
      // thì sau cũng giữ.
      const asked = existingPrompt.entries;
      if (!entries.every(entry => asked.includes(entry))) {
        return existingPrompt.asked.then(
          allowed => allowed && this.#confirm(options, entry => include(entry) && !asked.includes(entry), followUp)
        );
      }
      return this.#askRest(existingPrompt.asked, options, include, asked, followUp);
    }

    const watchers = entries.map(entry => entry.ref);
    // why: registration.save() luôn chạy được, kể cả khi watcher không có save (chỉ đánh dấu đã lưu). Chỉ cho chọn
    // "Lưu và rời" khi mọi phần đang sửa có save thật, nếu không phần còn lại bị bỏ mà người dùng tưởng đã lưu.
    const canSave = entries.every(entry => entry.watcher.canSave ?? typeof entry.watcher.save === 'function');
    const message = watchers.find(watcher => watcher.message)?.message ?? this.#i18n.t('core.service.unsaved-changes.message');
    const adapter = options.adapter ?? this.#adapter;
    const run = async (): Promise<boolean> => {
      try {
        const rawDecision = await Promise.resolve(adapter.confirm({ reason, scope: options.scope, message, watchers, canSave }));
        const decision: SdUnsavedChangesDecision = typeof rawDecision === 'boolean' ? (rawDecision ? 'discard' : 'cancel') : rawDecision;
        // Chỉ những phần đã hỏi và vẫn còn thay đổi sau khi người dùng trả lời.
        const answered = entries.filter(entry => entry.dirty());
        if (decision === 'save') return this.#runEntries('save', answered);
        if (decision === 'discard') return this.#runEntries('discard', answered);
        return false;
      } catch {
        return false;
      }
    };

    const asked: Promise<boolean> = run().finally(() => {
      if (this.#pendingPrompts.get(promptKey)?.asked === asked) this.#pendingPrompts.delete(promptKey);
    });
    this.#pendingPrompts.set(promptKey, { entries, asked });
    return this.#askRest(asked, options, include, entries, followUp);
  }

  // why: câu trả lời chỉ áp cho phần đã hỏi. Phần có thay đổi trong lúc dialog mở thì hỏi thêm đúng một lần, chỉ về phần
  // đó (trang bị huỷ sau khi rời thì thay đổi ấy mất mà không ai hỏi); phần đã trả lời không bị hỏi lại.
  #askRest(
    asked: Promise<boolean>,
    options: SdUnsavedChangesConfirmOptions,
    include: (entry: RegistryEntry) => boolean,
    answered: readonly RegistryEntry[],
    followUp: boolean
  ): Promise<boolean> {
    if (followUp) return asked;
    return asked.then(allowed => (allowed ? this.#confirm(options, entry => include(entry) && !answered.includes(entry), true) : false));
  }

  saveAll(scope?: unknown): Promise<boolean> {
    return this.#runAll('save', scope);
  }

  resetAll(scope?: unknown): Promise<boolean> {
    return this.#runAll('reset', scope);
  }

  discardAll(scope?: unknown): Promise<boolean> {
    return this.#runAll('discard', scope);
  }

  async #runAll(action: 'save' | 'reset' | 'discard', scope?: unknown): Promise<boolean> {
    return this.#runEntries(action, this.#dirtyEntries(scope));
  }

  async #runEntries(action: 'save' | 'reset' | 'discard', entries: readonly RegistryEntry[]): Promise<boolean> {
    for (const entry of entries) {
      if (!(await this.#runEntryAction(entry, action))) return false;
    }
    return true;
  }

  async #runEntryAction(entry: RegistryEntry, action: 'save' | 'reset' | 'discard'): Promise<boolean> {
    if (entry.destroyed()) return true;
    try {
      const callback = entry.watcher[action];
      const result = callback ? await Promise.resolve(callback()) : undefined;
      if (result === false) return false;
      // A callback owns its underlying dirty source (for example FormGroup
      // marks itself pristine). Only synthesize pristine state when there is
      // no callback capable of updating that source.
      entry.dirtyOverride.set(callback ? undefined : false);
      return true;
    } catch {
      return false;
    }
  }

  #dirtyEntries(scope?: unknown): RegistryEntry[] {
    return this.#entries().filter(entry => (scope === undefined || Object.is(entry.watcher.scope, scope)) && entry.dirty());
  }

  #destroyEntry(entry: RegistryEntry): void {
    if (entry.destroyed()) return;
    entry.destroyed.set(true);
    this.#runCleanup(entry.watcher);
    this.#entries.update(entries => entries.filter(candidate => candidate !== entry));
  }

  #runCleanup(watcher: SdUnsavedChangesWatcher): void {
    try {
      watcher.cleanup?.();
    } catch {
      // Cleanup must never prevent registry teardown.
    }
  }
}

// why: sd-tab-router-outlet giữ trang của tab khác sống; rời trang đang mở không làm mất thay đổi của chúng, nên prompt điều
// hướng chỉ hỏi (và lưu / bỏ) trang đang hiện — "Lưu và rời" không được submit form của tab nền. Trừ khi điều hướng gỡ luôn
// container (vd đăng xuất ra khỏi shell chứa outlet): khi đó trang nền cũng mất và phải được hỏi. Không biết đích (guard
// riêng gọi confirmLeave) thì coi như container còn.
function leavesPage(next?: RouterStateSnapshot): (entry: RegistryEntry) => boolean {
  return ({ owner }) => !owner || owner.active() || (!!next && owner.keptAlive?.(next) === false);
}

function readDirty(source: SdUnsavedChangesWatcher['isDirty']): boolean {
  if (typeof source === 'boolean') return source;
  if (isSignal(source)) return !!source();
  return !!source();
}
