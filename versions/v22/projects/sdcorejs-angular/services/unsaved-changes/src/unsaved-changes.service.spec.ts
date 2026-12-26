import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER, SD_UNSAVED_CHANGES_WINDOW, SdUnsavedChangesWindow } from './unsaved-changes.tokens';
import { SdUnsavedChangesConfirmationAdapter } from './unsaved-changes.model';
import { SdUnsavedChangesService } from './unsaved-changes.service';

class FakeWindow implements SdUnsavedChangesWindow {
  readonly listeners = new Set<(event: BeforeUnloadEvent) => void>();
  addCount = 0;
  removeCount = 0;

  addEventListener(_type: 'beforeunload', listener: (event: BeforeUnloadEvent) => void): void {
    this.addCount += 1;
    this.listeners.add(listener);
  }

  removeEventListener(_type: 'beforeunload', listener: (event: BeforeUnloadEvent) => void): void {
    this.removeCount += 1;
    this.listeners.delete(listener);
  }
}

describe('SdUnsavedChangesService', () => {
  let service: SdUnsavedChangesService;
  let windowRef: FakeWindow;
  let adapter: SdUnsavedChangesConfirmationAdapter;
  let confirm: jasmine.Spy;

  beforeEach(() => {
    windowRef = new FakeWindow();
    confirm = jasmine.createSpy('confirm').and.resolveTo('cancel');
    adapter = { confirm } as SdUnsavedChangesConfirmationAdapter;
    TestBed.configureTestingModule({
      providers: [
        { provide: SD_UNSAVED_CHANGES_WINDOW, useValue: windowRef },
        { provide: SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER, useValue: adapter },
      ],
    });
    service = TestBed.inject(SdUnsavedChangesService);
  });

  afterEach(() => TestBed.resetTestingModule());

  it('tracks multiple scoped watchers and returns an idempotent registration ref', () => {
    const firstDirty = signal(true);
    const secondDirty = signal(false);
    const first = service.register({ id: 'editor', scope: 'page-a', isDirty: firstDirty });
    const duplicate = service.register({ id: 'editor', scope: 'page-a', isDirty: firstDirty });
    service.register({ id: 'settings', scope: 'page-b', isDirty: secondDirty });

    expect(duplicate).toBe(first);
    expect(service.registrations()).toHaveSize(2);
    expect(service.hasChanges()).toBeTrue();
    expect(service.hasChanges('page-a')).toBeTrue();
    expect(service.hasChanges('page-b')).toBeFalse();

    first.destroy();
    first.destroy();
    expect(service.registrations()).toHaveSize(1);
  });

  it('namespaces idempotent registration ids by scope', () => {
    const first = service.register({ id: 'editor', scope: 'page-a', isDirty: signal(true) });
    const second = service.register({ id: 'editor', scope: 'page-b', isDirty: signal(false) });

    expect(second).not.toBe(first);
    expect(service.registrations()).toHaveSize(2);
    expect(service.hasChanges('page-a')).toBeTrue();
    expect(service.hasChanges('page-b')).toBeFalse();
  });

  it('coalesces overlapping prompts and applies save, discard and cancel decisions', async () => {
    const dirty = signal(true);
    const save = jasmine.createSpy('save').and.callFake(() => dirty.set(false));
    service.register({ id: 'editor', isDirty: dirty, save });
    const pending = deferred<'save' | 'discard' | 'cancel'>();
    confirm.and.returnValue(pending.promise);

    const first = service.confirmLeave({ reason: 'navigation' });
    const second = service.confirmLeave({ reason: 'close' });

    // why: mỗi caller nhận promise riêng (mỗi caller có thể cần hỏi thêm phần của nó), nhưng chỉ một dialog và cùng kết quả.
    expect(confirm).toHaveBeenCalledTimes(1);
    pending.resolve('save');
    expect(await first).toBeTrue();
    expect(await second).toBeTrue();
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledTimes(1);

    dirty.set(true);
    confirm.and.resolveTo('cancel');
    expect(await service.confirmLeave()).toBeFalse();
    expect(dirty()).toBeTrue();

    const discard = jasmine.createSpy('discard').and.callFake(() => dirty.set(false));
    service.register({ id: 'discardable', isDirty: dirty, discard });
    confirm.and.resolveTo('discard');
    expect(await service.confirmLeave()).toBeTrue();
    expect(discard).toHaveBeenCalledTimes(1);
  });

  // why: save lạc quan xoá cờ bẩn trước khi gửi; điều hướng khác đến lúc đó mà rời trang thì lỗi lưu sau đó mất.
  it('stays when another navigation arrives while "save and leave" is still saving', async () => {
    const dirty = signal(true);
    const started = deferred<void>();
    const stored = deferred<boolean>();
    service.register({
      id: 'editor',
      isDirty: dirty,
      // Clears its flag before the request and sets it again when the request fails.
      save: async () => {
        dirty.set(false);
        started.resolve();
        if (await stored.promise) return true;
        dirty.set(true);
        return false;
      },
    });
    confirm.and.resolveTo('save');

    const leaving = service.confirmLeave({ reason: 'navigation' });
    await started.promise;
    expect(await service.confirmLeave({ reason: 'navigation' })).toBeFalse();
    stored.resolve(false);

    expect(await leaving).toBeFalse();
    expect(dirty()).toBeTrue();
    expect(confirm).toHaveBeenCalledTimes(1);
  });

  // why: lưu xong tự sang trang chi tiết là cách viết quen; form chỉ hết bẩn khi save trả về, nên lần điều hướng trong save
  // từng chờ chính lần hỏi đang chạy save đó. Hai bên chờ nhau: trang không rời được và mọi lần hỏi sau cũng treo.
  it('does not deadlock when "save and leave" runs a save that navigates and waits for it', async () => {
    const dirty = signal(true);
    const nested: boolean[] = [];
    service.register({
      id: 'editor',
      isDirty: dirty,
      save: async () => {
        nested.push(await service.confirmLeave({ reason: 'navigation' }));
        dirty.set(false);
      },
    });
    confirm.and.resolveTo('save');

    const timeout = new Promise<'timeout'>(resolve => setTimeout(() => resolve('timeout'), 200));
    expect(await Promise.race([service.confirmLeave({ reason: 'navigation' }), timeout])).toBe(true);
    // The save can still fail at that point, so the inner navigation stays.
    expect(nested).toEqual([false]);
    expect(confirm).toHaveBeenCalledTimes(1);

    // The scope is free again: a later change is asked about.
    dirty.set(true);
    confirm.and.resolveTo('cancel');
    expect(await Promise.race([service.confirmLeave(), timeout])).toBe(false);
    expect(confirm).toHaveBeenCalledTimes(2);
  });

  it('stays when another navigation arrives while a dirty form is still being saved', async () => {
    const dirty = signal(true);
    const started = deferred<void>();
    const stored = deferred<void>();
    service.register({
      id: 'editor',
      isDirty: dirty,
      save: async () => {
        started.resolve();
        await stored.promise;
        dirty.set(false);
      },
    });
    confirm.and.resolveTo('save');

    const leaving = service.confirmLeave({ reason: 'navigation' });
    await started.promise;
    expect(await service.confirmLeave({ reason: 'navigation' })).toBeFalse();
    stored.resolve();

    expect(await leaving).toBeTrue();
    expect(confirm).toHaveBeenCalledTimes(1);
  });

  it('asks the adapter passed to confirmLeave instead of the provided one', async () => {
    const dirty = signal(true);
    service.register({ id: 'editor', isDirty: dirty, message: 'Đơn hàng chưa lưu.', discard: () => dirty.set(false) });
    const own = jasmine.createSpy('own').and.resolveTo('discard');

    expect(await service.confirmLeave({ reason: 'navigation', adapter: { confirm: own } })).toBeTrue();
    expect(own).toHaveBeenCalledOnceWith(jasmine.objectContaining({ reason: 'navigation', message: 'Đơn hàng chưa lưu.' }));
    expect(confirm).not.toHaveBeenCalled();
    expect(dirty()).toBeFalse();
  });

  it('does not share pending prompt results between different scopes', async () => {
    const firstDirty = signal(true);
    const secondDirty = signal(true);
    service.register({ id: 'editor', scope: 'page-a', isDirty: firstDirty, discard: () => firstDirty.set(false) });
    service.register({ id: 'editor', scope: 'page-b', isDirty: secondDirty, discard: () => secondDirty.set(false) });
    const firstDecision = deferred<'discard' | 'cancel'>();
    const secondDecision = deferred<'discard' | 'cancel'>();
    confirm.and.returnValues(firstDecision.promise, secondDecision.promise);

    const first = service.confirmLeave({ scope: 'page-a' });
    const second = service.confirmLeave({ scope: 'page-b' });

    expect(second).not.toBe(first);
    expect(confirm).toHaveBeenCalledTimes(2);
    firstDecision.resolve('discard');
    secondDecision.resolve('cancel');
    expect(await first).toBeTrue();
    expect(await second).toBeFalse();
    expect(firstDirty()).toBeFalse();
    expect(secondDirty()).toBeTrue();
  });

  it('runs watcher cleanup once on destroy and cleans ignored duplicate registrations', () => {
    const firstCleanup = jasmine.createSpy('firstCleanup');
    const duplicateCleanup = jasmine.createSpy('duplicateCleanup');
    const first = service.register({ id: 'editor', scope: 'page-a', isDirty: false, cleanup: firstCleanup });
    const duplicate = service.register({ id: 'editor', scope: 'page-a', isDirty: false, cleanup: duplicateCleanup });

    expect(duplicate).toBe(first);
    expect(duplicateCleanup).toHaveBeenCalledTimes(1);
    first.destroy();
    first.destroy();
    expect(firstCleanup).toHaveBeenCalledTimes(1);
  });

  it('does not clean up the active resource when the same watcher object is registered twice', () => {
    const cleanup = jasmine.createSpy('cleanup');
    const watcher = { id: 'editor', isDirty: false, cleanup };

    const first = service.register(watcher);
    expect(service.register(watcher)).toBe(first);
    expect(cleanup).not.toHaveBeenCalled();

    first.destroy();
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it('fails closed when confirmation or watcher actions throw', async () => {
    const dirty = signal(true);
    service.register({ id: 'editor', isDirty: dirty, save: () => Promise.reject(new Error('save failed')) });

    confirm.and.rejectWith(new Error('prompt failed'));
    expect(await service.confirmLeave()).toBeFalse();

    confirm.and.resolveTo('save');
    expect(await service.confirmLeave()).toBeFalse();
  });

  it('supports explicit save, reset and discard operations for dirty watchers', async () => {
    const dirty = signal(true);
    const save = jasmine.createSpy('save').and.callFake(() => dirty.set(false));
    const reset = jasmine.createSpy('reset').and.callFake(() => dirty.set(false));
    const discard = jasmine.createSpy('discard').and.callFake(() => dirty.set(false));
    service.register({ id: 'editor', isDirty: dirty, save, reset, discard });

    expect(await service.saveAll()).toBeTrue();
    dirty.set(true);
    expect(await service.resetAll()).toBeTrue();
    dirty.set(true);
    expect(await service.discardAll()).toBeTrue();
    expect(save).toHaveBeenCalledTimes(1);
    expect(reset).toHaveBeenCalledTimes(1);
    expect(discard).toHaveBeenCalledTimes(1);
  });

  for (const brokenFirst of [false, true]) {
    it(`keeps one beforeunload listener when a throwing watcher is registered ${brokenFirst ? 'first' : 'last'}`, () => {
      const fails = signal(true);
      const addBroken = () =>
        service.register({
          id: 'broken',
          isDirty: () => {
            if (fails()) throw new Error('dirty check error');
            return false;
          },
        });
      const addEditor = () => service.register({ id: 'editor', isDirty: true, message: 'Unsaved editor' });
      const first = brokenFirst ? addBroken() : addEditor();
      expect(() => TestBed.flushEffects()).not.toThrow();
      const second = brokenFirst ? addEditor() : addBroken();
      const editor = brokenFirst ? second : first;
      const broken = brokenFirst ? first : second;

      const expectProtected = () => {
        expect(() => TestBed.flushEffects()).not.toThrow();
        expect(service.dirty()).toBeTrue();
        expect(windowRef.listeners.size).toBe(1);
        const event = { preventDefault: jasmine.createSpy(), returnValue: '' } as unknown as BeforeUnloadEvent;
        expect(() => windowRef.listeners.forEach(listener => listener(event))).not.toThrow();
        expect(event.preventDefault).toHaveBeenCalledTimes(1);
        expect(event.returnValue).toBeTruthy();
        return event.returnValue;
      };
      expect(expectProtected()).toBe('Unsaved editor');
      editor.destroy();
      expectProtected();
      expect(service.hasChanges()).toBeTrue();
      expect(service.hasChanges('other')).toBeFalse();

      fails.set(false);
      TestBed.flushEffects();
      expect(windowRef.listeners.size).toBe(0);
      fails.set(true);
      expectProtected();
      broken.destroy();
      TestBed.flushEffects();
      expect(windowRef.listeners.size).toBe(0);
      expect(windowRef.addCount).toBe(windowRef.removeCount);
    });
  }

  it('protects the unload event when a dirty getter starts throwing before the next effect', () => {
    const fails = signal(false);
    service.register({
      id: 'editor',
      isDirty: () => {
        if (fails()) throw new Error('dirty check error');
        return true;
      },
    });
    TestBed.flushEffects();
    fails.set(true);
    const event = { preventDefault: jasmine.createSpy(), returnValue: '' } as unknown as BeforeUnloadEvent;
    expect(() => windowRef.listeners.forEach(listener => listener(event))).not.toThrow();
    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(event.returnValue).toBeTruthy();
  });

  for (const decision of ['cancel', 'save', 'discard'] as const) {
    it(`shares a synchronously re-entered prompt and applies ${decision} once per registration`, async () => {
      const actions = ['editor', 'settings'].map(id => {
        const save = jasmine.createSpy('save');
        const discard = jasmine.createSpy('discard');
        service.register({ id, isDirty: true, save, discard });
        return { save, discard };
      });
      let nested: Promise<boolean> | undefined;
      confirm.and.callFake(() => {
        if (confirm.calls.count() === 1) nested = service.confirmLeave({ reason: 'navigation' });
        return decision;
      });
      const outer = service.confirmLeave({ reason: 'navigation' });
      expect(nested).toBeDefined();
      expect(await outer).toBe(decision !== 'cancel');
      expect(await nested).toBe(decision !== 'cancel');
      expect(confirm).toHaveBeenCalledTimes(1);
      for (const { save, discard } of actions) {
        expect(save).toHaveBeenCalledTimes(decision === 'save' ? 1 : 0);
        expect(discard).toHaveBeenCalledTimes(decision === 'discard' ? 1 : 0);
      }
      confirm.and.returnValue('cancel');
      expect(await service.confirmLeave()).toBeFalse();
      expect(confirm).toHaveBeenCalledTimes(2);
    });
  }

  it('clears a re-entered prompt after a synchronous throw and keeps a nested scope independent', async () => {
    service.register({ id: 'editor', scope: 'a', isDirty: true });
    service.register({ id: 'editor', scope: 'b', isDirty: true });
    let nested: Promise<boolean> | undefined;
    let other: Promise<boolean> | undefined;
    confirm.and.callFake(({ scope }: { scope: string }) => {
      if (scope === 'b') return 'discard';
      if (confirm.calls.count() === 1) {
        nested = service.confirmLeave({ scope: 'a' });
        other = service.confirmLeave({ scope: 'b' });
      }
      throw new Error('prompt failed');
    });
    expect(await service.confirmLeave({ scope: 'a' })).toBeFalse();
    expect(await nested).toBeFalse();
    expect(await other).toBeTrue();
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(service.hasChanges('a')).toBeTrue();
    expect(service.hasChanges('b')).toBeFalse();
    confirm.and.returnValue('discard');
    expect(await service.confirmLeave({ scope: 'a' })).toBeTrue();
    expect(confirm).toHaveBeenCalledTimes(3);
  });

  it('registers beforeunload only while dirty and cleans it up on destroy', () => {
    const dirty = signal(false);
    service.register({ id: 'editor', isDirty: dirty, message: 'Editor has changes' });
    TestBed.flushEffects();
    expect(windowRef.addCount).toBe(0);

    dirty.set(true);
    TestBed.flushEffects();
    expect(windowRef.addCount).toBe(1);
    expect(windowRef.listeners.size).toBe(1);

    const event = { preventDefault: jasmine.createSpy('preventDefault'), returnValue: '' } as unknown as BeforeUnloadEvent;
    windowRef.listeners.values().next().value?.(event);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(event.returnValue).toBe('Editor has changes');

    dirty.set(false);
    TestBed.flushEffects();
    expect(windowRef.removeCount).toBe(1);
    expect(windowRef.listeners.size).toBe(0);

    dirty.set(true);
    TestBed.flushEffects();
    TestBed.resetTestingModule();
    expect(windowRef.removeCount).toBe(2);
  });

  it('is SSR-safe when no browser window is available', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: SD_UNSAVED_CHANGES_WINDOW, useValue: null },
        { provide: SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER, useValue: adapter },
      ],
    });
    service = TestBed.inject(SdUnsavedChangesService);
    service.register({ id: 'server', isDirty: signal(true) });

    expect(() => TestBed.flushEffects()).not.toThrow();
    expect(service.hasChanges()).toBeTrue();
  });
});

function deferred<T>(): { promise: Promise<T>; resolve(value: T): void } {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(res => (resolve = res));
  return { promise, resolve };
}
