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

interface PendingPrompt {
  readonly entries: readonly RegistryEntry[];
  readonly asked: Promise<boolean>;
  /** Watchers whose save / discard the answer is running. */
  readonly acting: readonly RegistryEntry[];
  /** A successful callback can intentionally leave its dirty source set. Never run it twice for the same answer. */
  readonly stillDirty: ReadonlySet<RegistryEntry>;
}

@Injectable({ providedIn: 'root' })
export class SdUnsavedChangesService {
  readonly #adapter = inject(SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER);
  readonly #window = inject(SD_UNSAVED_CHANGES_WINDOW);
  readonly #i18n = inject(I18nService);
  readonly #destroyRef = inject(DestroyRef);
  readonly #entries = signal<readonly RegistryEntry[]>([]);
  readonly #pendingPrompts = new Map<unknown, PendingPrompt>();

  readonly registrations = computed(() => this.#entries().map(entry => entry.ref));
  // why: watcher ném lỗi lúc đọc isDirty thì không biết trang còn thay đổi hay không; coi như còn (fail safe) để effect
  // beforeunload không ném lỗi và vẫn chặn rời trang. Prompt vẫn đọc cờ qua #dirtyEntries và giữ trang lại khi lỗi.
  readonly dirty = computed(() => this.hasChanges());

  constructor() {
    effect(onCleanup => {
      if (!this.#window || !this.dirty()) return;
      const listener = (event: BeforeUnloadEvent): void => {
        event.preventDefault();
        event.returnValue = this.#unloadMessage();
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
    return this.#entries().some(entry => (scope === undefined || Object.is(entry.ref.scope, scope)) && dirtyOrUnknown(entry));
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
    const promptKey = options.scope;
    const existingPrompt = this.#pendingPrompts.get(promptKey);
    let entries: RegistryEntry[];
    let canSave: boolean;
    try {
      entries = this.#dirtyEntries(options.scope, include);
      // why: save / discard của câu trả lời trước còn chạy thì chưa biết kết quả (save có thể xoá cờ bẩn trước rồi mới thất
      // bại); rời trang lúc đó thì lỗi ấy mất. Không chờ nó: save tự điều hướng (lưu xong sang trang chi tiết) sẽ chờ chính
      // lần hỏi này. Giữ trang lại, dù form còn bẩn (cờ thường chỉ được xoá sau khi save xong) hay không.
      if (existingPrompt?.acting.some(include)) return Promise.resolve(false);
      if (!entries.length) return Promise.resolve(true);
      // why: registration.save() luôn chạy được, kể cả khi watcher không có save (chỉ đánh dấu đã lưu). Chỉ cho chọn
      // "Lưu và rời" khi mọi phần đang sửa có save thật, nếu không phần còn lại bị bỏ mà người dùng tưởng đã lưu.
      canSave = entries.every(entry => savesChanges(entry.watcher));
    } catch {
      // Watcher (isDirty, canSave, save) hay owner ném lỗi lúc đọc: giữ trang lại (fail closed) như callback của watcher.
      return Promise.resolve(false);
    }
    if (existingPrompt) {
      // why: prompt đang mở chỉ trả lời cho những phần nó đã hỏi. Prompt sau cần thêm phần khác (vd đóng tab nền trong lúc
      // prompt điều hướng của tab đang mở chưa đóng) thì hỏi tiếp phần còn lại sau khi prompt trước cho đi; trước giữ lại
      // thì sau cũng giữ. Lần hỏi thêm thì không mở thêm prompt nào (xem #askRest).
      const asked = existingPrompt.entries;
      if (!followUp && !entries.every(entry => asked.includes(entry))) {
        return existingPrompt.asked.then(
          allowed => allowed && this.#confirm(options, entry => include(entry) && !existingPrompt.stillDirty.has(entry), followUp)
        );
      }
      return this.#askRest(existingPrompt, options, include, followUp);
    }

    const watchers = entries.map(entry => entry.ref);
    const message = watchers.find(watcher => watcher.message)?.message ?? this.#i18n.t('core.service.unsaved-changes.message');
    const adapter = options.adapter ?? this.#adapter;
    const acting: RegistryEntry[] = [];
    const stillDirty = new Set<RegistryEntry>();
    const run = async (): Promise<boolean> => {
      try {
        const rawDecision = await Promise.resolve(adapter.confirm({ reason, scope: options.scope, message, watchers, canSave }));
        const decision: SdUnsavedChangesDecision = typeof rawDecision === 'boolean' ? (rawDecision ? 'discard' : 'cancel') : rawDecision;
        // Chỉ những phần đã hỏi và vẫn còn thay đổi sau khi người dùng trả lời.
        const answered = entries.filter(entry => entry.dirty());
        // why: adapter riêng có thể trả 'save' dù context không lưu được; save của phần không lưu được chỉ đánh dấu đã lưu
        // rồi rời, nên giữ trang lại.
        if (decision !== 'save' && decision !== 'discard') return false;
        if (decision === 'save' && (!canSave || !answered.every(entry => savesChanges(entry.watcher)))) return false;
        acting.push(...answered);
        for (const entry of answered) {
          if (!(await this.#runEntryAction(entry, decision, true))) return false;
          // An edit made after A was saved, while B was saving, needs its own decision.
          if (entry.dirty()) stillDirty.add(entry);
        }
        return true;
      } catch {
        return false;
      }
    };

    // why: adapter được gọi đồng bộ trong run(); nó (hay code nó gọi) có thể hỏi lại ngay cùng scope. Ghi prompt trước khi
    // gọi để lần hỏi đó dùng chung prompt này thay vì mở prompt thứ hai và chạy save / discard hai lần.
    let settle!: (allowed: boolean) => void;
    const asked = new Promise<boolean>(resolve => (settle = resolve));
    const prompt: PendingPrompt = { entries, asked, acting, stillDirty };
    this.#pendingPrompts.set(promptKey, prompt);
    const finish = (allowed: boolean): void => {
      if (this.#pendingPrompts.get(promptKey) === prompt) this.#pendingPrompts.delete(promptKey);
      settle(allowed);
    };
    void run().then(finish, () => finish(false));
    return this.#askRest(prompt, options, include, followUp);
  }

  // why: câu trả lời chỉ áp cho phần đã hỏi. Phần có thay đổi trong lúc dialog mở thì hỏi thêm đúng một lần, chỉ về phần
  // đó (trang bị huỷ sau khi rời thì thay đổi ấy mất mà không ai hỏi); phần đã trả lời không bị hỏi lại, kể cả khi
  // callback của nó để nó vẫn bẩn. Sau lần hỏi thêm mà vẫn còn phần chưa ai hỏi có thay đổi (đổi trong lúc prompt hỏi thêm
  // mở, hay do save / discard của phần khác) thì giữ trang lại thay vì rời mà không hỏi.
  #askRest(
    prompt: PendingPrompt,
    options: SdUnsavedChangesConfirmOptions,
    include: (entry: RegistryEntry) => boolean,
    followUp: boolean
  ): Promise<boolean> {
    const rest = (entry: RegistryEntry): boolean => include(entry) && !prompt.stillDirty.has(entry);
    return prompt.asked.then(allowed => {
      if (!allowed) return false;
      if (!followUp) return this.#confirm(options, rest, true);
      try {
        return !this.#dirtyEntries(options.scope, rest).length;
      } catch {
        return false;
      }
    });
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
    for (const entry of this.#dirtyEntries(scope)) {
      if (!(await this.#runEntryAction(entry, action))) return false;
    }
    return true;
  }

  async #runEntryAction(entry: RegistryEntry, action: 'save' | 'reset' | 'discard', fromPrompt = false): Promise<boolean> {
    if (entry.destroyed()) return true;
    try {
      const callback = entry.watcher[action];
      // A previous async callback may have changed the next watcher's ability to save.
      if (fromPrompt && action === 'save' && (typeof callback !== 'function' || entry.watcher.canSave === false)) return false;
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

  // why: lọc phần prompt hỏi trước khi đọc cờ bẩn: watcher ném lỗi của trang nền mà prompt không hỏi tới không được chặn
  // rời trang đang mở.
  #dirtyEntries(scope?: unknown, include: (entry: RegistryEntry) => boolean = () => true): RegistryEntry[] {
    return this.#entries().filter(
      entry => (scope === undefined || Object.is(entry.watcher.scope, scope)) && include(entry) && entry.dirty()
    );
  }

  // Message of the first registration known to have changes, like the prompt; one whose isDirty throws has none.
  #unloadMessage(): string {
    for (const entry of this.#entries()) {
      try {
        if (entry.dirty() && entry.ref.message) return entry.ref.message;
      } catch {
        // Unknown state: protected by `dirty`, named by the fallback.
      }
    }
    return this.#i18n.t('core.service.unsaved-changes.message');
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

// `canSave: true` without `save` stores nothing either.
function savesChanges(watcher: SdUnsavedChangesWatcher): boolean {
  return typeof watcher.save === 'function' && watcher.canSave !== false;
}

function dirtyOrUnknown(entry: RegistryEntry): boolean {
  try {
    return entry.dirty();
  } catch {
    return true;
  }
}

function readDirty(source: SdUnsavedChangesWatcher['isDirty']): boolean {
  if (typeof source === 'boolean') return source;
  if (isSignal(source)) return !!source();
  return !!source();
}
