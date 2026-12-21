import { TestBed } from '@angular/core/testing';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdConfirmService } from '@sdcorejs/angular/services/confirm';
import { SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER, SD_UNSAVED_CHANGES_WINDOW } from './unsaved-changes.tokens';
import { SdUnsavedChangesPromptContext } from './unsaved-changes.model';

describe('SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER default', () => {
  let confirm: jasmine.Spy;
  let withActions: jasmine.Spy;
  let windowConfirm: jasmine.Spy;

  const context = (message = '', canSave = false): SdUnsavedChangesPromptContext => ({
    reason: 'navigation',
    message,
    watchers: [],
    canSave,
  });

  beforeEach(() => {
    confirm = jasmine.createSpy('confirm');
    withActions = jasmine.createSpy('withActions');
    windowConfirm = jasmine.createSpy('window.confirm').and.returnValue(true);
    TestBed.configureTestingModule({
      providers: [
        { provide: SdConfirmService, useValue: { confirm, withActions } },
        {
          provide: SD_UNSAVED_CHANGES_WINDOW,
          useValue: { addEventListener: () => undefined, removeEventListener: () => undefined, confirm: windowConfirm },
        },
      ],
    });
  });

  it('asks with the themed Core confirm dialog instead of window.confirm', async () => {
    confirm.and.resolveTo(undefined);
    const adapter = TestBed.inject(SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER);

    expect(await adapter.confirm(context('Đơn hàng chưa lưu.'))).toBe('discard');
    expect(windowConfirm).not.toHaveBeenCalled();
    const i18n = TestBed.inject(I18nService);
    expect(confirm).toHaveBeenCalledOnceWith(
      'Đơn hàng chưa lưu.',
      jasmine.objectContaining({
        title: i18n.t('core.service.unsaved-changes.title'),
        yesTitle: i18n.t('core.service.unsaved-changes.discard'),
        noTitle: i18n.t('core.service.unsaved-changes.stay'),
        yesButtonColor: 'warning',
        enableBackdropClose: true,
      })
    );
    expect(withActions).not.toHaveBeenCalled();
  });

  it('offers "save and leave" when every changed part can save', async () => {
    withActions.and.resolveTo('save');
    const adapter = TestBed.inject(SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER);
    expect(await adapter.confirm(context('Đơn hàng chưa lưu.', true))).toBe('save');
    expect(confirm).not.toHaveBeenCalled();

    const i18n = TestBed.inject(I18nService);
    const [message, option] = withActions.calls.mostRecent().args;
    expect(message).toBe('Đơn hàng chưa lưu.');
    expect(option.title).toBe(i18n.t('core.service.unsaved-changes.title'));
    expect(option.enableBackdropClose).toBeTrue();
    expect(option.actions.map((action: { value: string }) => action.value)).toEqual(['cancel', 'discard', 'save']);
    expect(option.actions.map((action: { title: string }) => action.title)).toEqual([
      i18n.t('core.service.unsaved-changes.stay'),
      i18n.t('core.service.unsaved-changes.discard'),
      i18n.t('core.service.unsaved-changes.save'),
    ]);
  });

  it('stays when the three-way dialog is dismissed', async () => {
    withActions.and.rejectWith('CANCEL');
    const adapter = TestBed.inject(SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER);
    expect(await adapter.confirm(context('', true))).toBe('cancel');
  });

  it('falls back to the translated default message', async () => {
    confirm.and.resolveTo(undefined);
    const adapter = TestBed.inject(SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER);
    await adapter.confirm(context());
    expect(confirm.calls.mostRecent().args[0]).toBe(TestBed.inject(I18nService).t('core.service.unsaved-changes.message'));
  });

  it('stays on the page when the dialog is cancelled or dismissed', async () => {
    confirm.and.rejectWith('CANCEL');
    const adapter = TestBed.inject(SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER);
    expect(await adapter.confirm(context())).toBe('cancel');
  });
});
