import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { registerSdUnsavedChangesForm } from './unsaved-changes.adapters';
import type { SdUnsavedChangesPromptContext } from './unsaved-changes.model';
import { SdUnsavedChangesService } from './unsaved-changes.service';
import { SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER, SD_UNSAVED_CHANGES_WINDOW } from './unsaved-changes.tokens';

// why: registration.save() luôn tồn tại; watcher không có save thì nó chỉ đánh dấu "đã lưu". Hỏi "Lưu và rời" khi
// không có save thật sẽ bỏ thay đổi mà người dùng tưởng đã lưu.
describe('SdUnsavedChangesPromptContext.canSave', () => {
  let service: SdUnsavedChangesService;
  let contexts: SdUnsavedChangesPromptContext[];

  beforeEach(() => {
    contexts = [];
    TestBed.configureTestingModule({
      providers: [
        { provide: SD_UNSAVED_CHANGES_WINDOW, useValue: null },
        {
          provide: SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER,
          useValue: { confirm: (context: SdUnsavedChangesPromptContext) => (contexts.push(context), 'cancel') },
        },
      ],
    });
    service = TestBed.inject(SdUnsavedChangesService);
  });

  const ask = async () => {
    await service.confirmLeave({ reason: 'navigation' });
    return contexts.at(-1)!;
  };

  it('is true when every dirty watcher has a save callback', async () => {
    service.register({ id: 'a', isDirty: signal(true), save: () => true });
    service.register({ id: 'b', isDirty: signal(true), save: async () => undefined });
    service.register({ id: 'clean', isDirty: signal(false) });
    expect((await ask()).canSave).toBeTrue();
  });

  it('is false when one dirty watcher has no save callback, or opts out with canSave: false', async () => {
    const withoutSave = service.register({ id: 'a', isDirty: signal(true), save: () => true });
    const other = service.register({ id: 'b', isDirty: signal(true) });
    expect((await ask()).canSave).toBeFalse();

    other.destroy();
    service.register({ id: 'c', isDirty: signal(true), save: () => true, canSave: false });
    expect((await ask()).canSave).toBeFalse();
    withoutSave.destroy();
  });

  it('is false for a watcher that sets canSave without a save callback', async () => {
    service.register({ id: 'a', isDirty: signal(true), canSave: true });
    expect((await ask()).canSave).toBeFalse();
  });

  // why: adapter riêng có thể vẫn trả 'save' khi context không lưu được; khi đó không được đánh dấu đã lưu rồi rời.
  it('stays without saving or marking saved when the adapter answers save although the prompt cannot save', async () => {
    const save = jasmine.createSpy('save').and.returnValue(true);
    const withoutSave = service.register({ id: 'a', isDirty: signal(true), canSave: true });
    const optedOut = service.register({ id: 'b', isDirty: signal(true), save, canSave: false });
    TestBed.inject(SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER).confirm = () => 'save';

    expect(await service.confirmLeave({ reason: 'navigation' })).toBeFalse();
    expect(save).not.toHaveBeenCalled();
    expect(withoutSave.dirty()).toBeTrue();
    expect(optedOut.dirty()).toBeTrue();

    // saveAll() is not a prompt: it still runs every save and marks a watcher without one saved.
    expect(await service.saveAll()).toBeTrue();
    expect(save).toHaveBeenCalledTimes(1);
    expect(withoutSave.dirty()).toBeFalse();
  });

  it('stays, instead of throwing, when reading canSave or save throws', async () => {
    const brokenCanSave = service.register({
      id: 'a',
      isDirty: signal(true),
      save: () => true,
      get canSave(): boolean {
        throw new Error('boom');
      },
    });
    await expectAsync(service.confirmLeave({ reason: 'navigation' })).toBeResolvedTo(false);
    brokenCanSave.destroy();

    service.register({
      id: 'b',
      isDirty: signal(true),
      get save(): () => boolean {
        throw new Error('boom');
      },
    });
    await expectAsync(service.confirmLeave({ reason: 'navigation' })).toBeResolvedTo(false);
    expect(contexts).toEqual([]);
  });

  it('rechecks every save before starting any writes when the adapter answers', async () => {
    const save = jasmine.createSpy('save');
    let allowed = true;
    service.register({ id: 'first', isDirty: true, save });
    service.register({
      id: 'second',
      isDirty: true,
      save,
      get canSave() {
        return allowed;
      },
    });
    TestBed.inject(SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER).confirm = context => {
      expect(context.canSave).toBeTrue();
      allowed = false;
      return 'save';
    };
    expect(await service.confirmLeave()).toBeFalse();
    expect(save).not.toHaveBeenCalled();
  });

  it('runs the save callbacks when the adapter answers save', async () => {
    const save = jasmine.createSpy('save').and.returnValue(true);
    service.register({ id: 'a', isDirty: signal(true), save });
    TestBed.inject(SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER).confirm = () => 'save';
    expect(await service.confirmLeave()).toBeTrue();
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('a FormGroup registration can save only when it was given a save option', async () => {
    const form = new FormGroup({ name: new FormControl('A') });
    const ref = registerSdUnsavedChangesForm(service, form, { id: 'plain' });
    form.controls.name.setValue('B');
    form.markAsDirty();
    expect((await ask()).canSave).toBeFalse();
    ref.destroy();

    const saving = registerSdUnsavedChangesForm(service, form, { id: 'saving', save: () => true });
    form.controls.name.setValue('C');
    form.markAsDirty();
    expect((await ask()).canSave).toBeTrue();
    saving.destroy();
  });
});
