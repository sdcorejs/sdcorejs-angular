import { Injector, runInInjectionContext, signal } from '@angular/core';
import type { RouterStateSnapshot } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import type { SdUnsavedChangesPromptContext, SdUnsavedChangesWatcher } from './unsaved-changes.model';
import { SdUnsavedChangesService } from './unsaved-changes.service';
import { createSdUnsavedChangesCloseGuard } from './unsaved-changes.adapters';
import { ɵSD_UNSAVED_CHANGES_OWNER, type ɵSdUnsavedChangesOwner } from './unsaved-changes.owner';
import { SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER, SD_UNSAVED_CHANGES_WINDOW } from './unsaved-changes.tokens';

// why: sd-tab-router-outlet giữ trang của tab khác sống. Rời một trang không làm mất thay đổi của trang nền, nên prompt
// điều hướng không được hỏi về, lưu hay bỏ thay đổi của chúng.
describe('SdUnsavedChangesService — pages kept alive in the background', () => {
  let service: SdUnsavedChangesService;
  let contexts: SdUnsavedChangesPromptContext[];
  let answer: 'save' | 'discard' | 'cancel' | Promise<'save' | 'discard' | 'cancel'>;

  beforeEach(() => {
    contexts = [];
    answer = 'cancel';
    TestBed.configureTestingModule({
      providers: [
        { provide: SD_UNSAVED_CHANGES_WINDOW, useValue: null },
        {
          provide: SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER,
          useValue: { confirm: (context: SdUnsavedChangesPromptContext) => (contexts.push(context), answer) },
        },
      ],
    });
    service = TestBed.inject(SdUnsavedChangesService);
  });

  const inOwner = <T>(owner: ɵSdUnsavedChangesOwner, run: () => T): T =>
    runInInjectionContext(
      Injector.create({ providers: [{ provide: ɵSD_UNSAVED_CHANGES_OWNER, useValue: owner }], parent: TestBed.inject(Injector) }),
      run
    );
  const registerIn = (active: (() => boolean) | ɵSdUnsavedChangesOwner, watcher: SdUnsavedChangesWatcher) =>
    inOwner(typeof active === 'function' ? { active } : active, () => service.register(watcher));
  const askedIds = () => contexts.map(context => context.watchers.map(watcher => watcher.id));

  it('leaves the page without asking when only a background page has changes', async () => {
    const save = jasmine.createSpy('save');
    const discard = jasmine.createSpy('discard');
    registerIn(() => false, { id: 'background', isDirty: signal(true), save, discard });

    expect(await service.confirmLeave({ reason: 'navigation' })).toBeTrue();
    expect(contexts).toEqual([]);
    expect(save).not.toHaveBeenCalled();
    expect(discard).not.toHaveBeenCalled();
  });

  it('asks about, and saves, only the page being left', async () => {
    const backgroundSave = jasmine.createSpy('backgroundSave');
    const openSave = jasmine.createSpy('openSave').and.returnValue(true);
    registerIn(() => false, { id: 'background', isDirty: signal(true), save: backgroundSave });
    registerIn(() => true, { id: 'open', isDirty: signal(true), save: openSave });
    // Registered outside any tab (no owner): always part of the page being left.
    service.register({ id: 'shell', isDirty: signal(false) });

    answer = 'save';
    expect(await service.confirmLeave({ reason: 'navigation' })).toBeTrue();
    expect(contexts[0].watchers.map(watcher => watcher.id)).toEqual(['open']);
    expect(contexts[0].canSave).toBeTrue();
    expect(openSave).toHaveBeenCalledTimes(1);
    expect(backgroundSave).not.toHaveBeenCalled();
  });

  it('does not let a background page without save hide "save and leave" for the open page', async () => {
    registerIn(() => false, { id: 'background', isDirty: signal(true) });
    registerIn(() => true, { id: 'open', isDirty: signal(true), save: () => true });

    await service.confirmLeave({ reason: 'navigation' });
    expect(contexts[0].canSave).toBeTrue();
  });

  it('keeps every page in a close or manual prompt and in hasChanges', async () => {
    registerIn(() => false, { id: 'background', isDirty: signal(true) });

    expect(service.hasChanges()).toBeTrue();
    await service.confirmLeave({ reason: 'close' });
    await service.confirmLeave();
    expect(contexts.map(context => context.watchers.map(watcher => watcher.id))).toEqual([['background'], ['background']]);
  });

  it('registers outside an injection context, as part of every prompt', async () => {
    service.register({ id: 'late', isDirty: signal(true) });
    await service.confirmLeave({ reason: 'navigation' });
    expect(contexts[0].watchers.map(watcher => watcher.id)).toEqual(['late']);
  });

  it('discards only the page being left', async () => {
    const backgroundDiscard = jasmine.createSpy('backgroundDiscard');
    const openDiscard = jasmine.createSpy('openDiscard');
    registerIn(() => false, { id: 'background', isDirty: signal(true), discard: backgroundDiscard });
    registerIn(() => true, { id: 'open', isDirty: signal(true), discard: openDiscard });

    answer = 'discard';
    expect(await service.confirmLeave({ reason: 'navigation' })).toBeTrue();
    expect(openDiscard).toHaveBeenCalledTimes(1);
    expect(backgroundDiscard).not.toHaveBeenCalled();
  });

  // why: màn mẫu đăng ký id cố định; hai bản ghi mở thành hai tab phải có hai registration.
  it('keeps one registration per page when two tabs of the same screen register the same id', async () => {
    const first = registerIn(() => false, { id: 'product-update', isDirty: signal(true) });
    const second = registerIn(() => true, { id: 'product-update', isDirty: signal(true) });

    expect(second).not.toBe(first);
    expect(service.registrations().length).toBe(2);
    second.destroy();
    expect(first.destroyed()).toBeFalse();
    expect(service.hasChanges()).toBeTrue();
  });

  it('still returns the existing registration for the same id inside one page', () => {
    const owner = { active: () => true };
    const first = registerIn(owner, { id: 'form', isDirty: signal(true) });
    expect(registerIn(owner, { id: 'form', isDirty: signal(true) })).toBe(first);
  });

  it('asks a close guard created in a page about that page and about watchers outside any page only', async () => {
    const page = { active: () => false };
    registerIn(page, { id: 'closing', isDirty: signal(true) });
    registerIn(() => true, { id: 'other-tab', isDirty: signal(true) });
    service.register({ id: 'shell', isDirty: signal(true) });
    const guard = inOwner(page, () => createSdUnsavedChangesCloseGuard(service));

    answer = 'discard';
    expect(await guard()).toBeTrue();
    expect(askedIds()).toEqual([['closing', 'shell']]);
    expect(contexts[0].reason).toBe('close');
    expect(
      service
        .registrations()
        .find(ref => ref.id === 'other-tab')!
        .dirty()
    ).toBeTrue();
  });

  it('asks a close guard created outside any page about every watcher, as before', async () => {
    registerIn(() => false, { id: 'background', isDirty: signal(true) });
    registerIn(() => true, { id: 'open', isDirty: signal(true) });

    await createSdUnsavedChangesCloseGuard(service)();
    expect(askedIds()).toEqual([['background', 'open']]);
  });

  // why: prompt điều hướng chỉ hỏi tab đang mở; prompt đóng đến trong lúc đó cần cả tab nền nên không được dùng lại câu
  // trả lời kia.
  it('asks again about the rest when a wider prompt arrives while a narrower one is open', async () => {
    let answerFirst!: (decision: 'discard') => void;
    answer = new Promise(resolve => (answerFirst = resolve));
    const openDirty = signal(true);
    registerIn(() => false, { id: 'background', isDirty: signal(true) });
    registerIn(() => true, { id: 'open', isDirty: openDirty, discard: () => openDirty.set(false) });

    const navigation = service.confirmLeave({ reason: 'navigation' });
    const close = service.confirmLeave({ reason: 'close' });
    const sameNavigation = service.confirmLeave({ reason: 'navigation' });
    answerFirst('discard');
    answer = 'cancel';

    expect(await navigation).toBeTrue();
    expect(await sameNavigation).toBeTrue();
    expect(await close).toBeFalse();
    expect(askedIds()).toEqual([['open'], ['background']]);
  });

  // why: câu trả lời chỉ áp cho phần đã hỏi; phần đổi trong lúc dialog mở được hỏi thêm, không bị coi là đã xử lý.
  it('asks once more about a watcher that only changed while the prompt was open', async () => {
    let answerPrompt!: (decision: 'save') => void;
    answer = new Promise(resolve => (answerPrompt = resolve));
    const laterSave = jasmine.createSpy('laterSave');
    const askedDirty = signal(true);
    service.register({ id: 'asked', isDirty: askedDirty, save: () => askedDirty.set(false) });
    const laterDirty = signal(false);
    service.register({ id: 'later', isDirty: laterDirty, save: laterSave });

    const result = service.confirmLeave({ reason: 'navigation' });
    const reused = service.confirmLeave({ reason: 'navigation' });
    laterDirty.set(true);
    answer = 'cancel';
    answerPrompt('save');

    expect(await result).toBeFalse();
    expect(await reused)
      .withContext('a caller that reused the prompt waits for the second one too')
      .toBeFalse();
    expect(askedIds()).toEqual([['asked'], ['later']]);
    expect(laterSave).not.toHaveBeenCalled();
  });

  it('does not ask again about a watcher already answered, asks once more at most, then stays for what is left', async () => {
    let answerPrompt!: (decision: 'discard') => void;
    answer = new Promise(resolve => (answerPrompt = resolve));
    // discard không xoá nguồn bẩn của nó: vẫn bẩn sau câu trả lời.
    const stickyDiscard = jasmine.createSpy('stickyDiscard').and.returnValue(true);
    service.register({ id: 'sticky', isDirty: signal(true), discard: stickyDiscard });
    const laterDirty = signal(false);
    const evenLaterDirty = signal(false);
    const laterDiscard = jasmine.createSpy('laterDiscard').and.callFake(() => evenLaterDirty.set(true));
    service.register({ id: 'later', isDirty: laterDirty, discard: laterDiscard });
    service.register({ id: 'even-later', isDirty: evenLaterDirty });

    const result = service.confirmLeave({ reason: 'navigation' });
    laterDirty.set(true);
    answerPrompt('discard');
    answer = 'discard';

    // even-later đổi sau lần hỏi thêm và chưa ai hỏi: rời trang thì mất nó.
    expect(await result).toBeFalse();
    expect(askedIds()).toEqual([['sticky'], ['later']]);
    expect(stickyDiscard).toHaveBeenCalledTimes(1);
    expect(laterDiscard).toHaveBeenCalledTimes(1);
  });

  it('stays, for every caller of the prompt, when a watcher changes while the follow-up prompt is open', async () => {
    let answerFirst!: (decision: 'discard') => void;
    answer = new Promise(resolve => (answerFirst = resolve));
    const a = signal(true);
    const b = signal(false);
    const c = signal(false);
    service.register({ id: 'a', isDirty: a, discard: () => a.set(false) });
    service.register({ id: 'b', isDirty: b, discard: () => b.set(false) });
    service.register({ id: 'c', isDirty: c, discard: () => c.set(false) });
    const adapter = TestBed.inject(SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER);
    const ask = adapter.confirm.bind(adapter);
    adapter.confirm = context => {
      const decision = ask(context);
      // C changes while the follow-up prompt about B is open.
      if (contexts.length === 2) c.set(true);
      return decision;
    };

    const result = service.confirmLeave({ reason: 'navigation' });
    const reused = service.confirmLeave({ reason: 'navigation' });
    b.set(true);
    answer = 'discard';
    answerFirst('discard');

    expect(await result).toBeFalse();
    expect(await reused).toBeFalse();
    expect(askedIds()).toEqual([['a'], ['b']]);
    expect([a(), b(), c()]).toEqual([false, false, true]);
  });

  it('keeps the page when reading a watcher throws, instead of throwing from the guard', async () => {
    service.register({
      id: 'broken',
      isDirty: () => {
        throw new Error('boom');
      },
    });
    await expectAsync(service.confirmLeave({ reason: 'navigation' })).toBeResolvedTo(false);
  });

  it('leaves a clean page when a background page fails to read, and stays when the prompt covers that page', async () => {
    registerIn(() => false, {
      id: 'background',
      isDirty: () => {
        throw new Error('boom');
      },
    });
    registerIn(() => true, { id: 'open', isDirty: signal(false) });

    await expectAsync(service.confirmLeave({ reason: 'navigation' })).toBeResolvedTo(true);
    await expectAsync(service.confirmLeave({ reason: 'close' })).toBeResolvedTo(false);
    expect(contexts).toEqual([]);
  });

  it('asks about background pages when the navigation removes their container', async () => {
    const next = {} as RouterStateSnapshot;
    let kept = true;
    registerIn(
      { active: () => false, keptAlive: target => (expect(target).toBe(next), kept) },
      { id: 'background', isDirty: signal(true) }
    );
    registerIn(() => true, { id: 'open', isDirty: signal(true) });

    await service.ɵconfirmNavigation(next);
    kept = false;
    await service.ɵconfirmNavigation(next);
    // Without a target (a custom guard calling confirmLeave) the container is assumed to stay.
    await service.confirmLeave({ reason: 'navigation' });
    expect(askedIds()).toEqual([['open'], ['background', 'open'], ['open']]);
  });
});
