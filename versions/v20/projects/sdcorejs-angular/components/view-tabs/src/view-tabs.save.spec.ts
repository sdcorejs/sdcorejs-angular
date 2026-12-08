import { OverlayContainer } from '@angular/cdk/overlay';
import { TestBed } from '@angular/core/testing';
import { SdViewTabStoreError } from './view-tabs.model';
import { createViewTabs, memoryStore, personal, status, type ViewTabsTest } from './view-tabs.testing';

const KEY = 'orders';

describe('sd-view-tabs saving', () => {
  afterEach(() => TestBed.inject(OverlayContainer).ngOnDestroy());

  const dialog = (): HTMLElement | null => document.querySelector<HTMLElement>('[data-autoid="components-view-tabs-orders-dialog"]');
  const nameField = (): HTMLInputElement => dialog()!.querySelector<HTMLInputElement>('input[type="text"], input:not([type])')!;
  const type = (value: string): void => {
    const field = nameField();
    field.value = value;
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new Event('blur'));
  };
  const submit = (): void =>
    document.querySelector<HTMLElement>('[data-autoid="components-view-tabs-orders-dialog-submit"] button')!.click();
  const openDialog = async (t: ViewTabsTest): Promise<void> => {
    t.by('save-as')!.querySelector('button')!.click();
    await t.stable();
    expect(dialog()).withContext('save dialog').not.toBeNull();
  };

  it('[VTB-U-11] "Filters changed" follows sdViewQueryEquals; "Save" shows only on a personal view', async () => {
    const store = memoryStore([personal('mine', 'Đơn gấp', status('pending'))]);
    const t = await createViewTabs(host => {
      host.store.set(store);
      host.storeKey.set(KEY);
      host.current.set({ filters: [{ field: 'status', operator: 'EQUAL', data: 'pending' }], search: '  ' });
    });
    expect(t.by('modified')).toBeNull();
    expect(t.by('save-as')).toBeNull();

    t.host.current.set(status('shipping'));
    await t.stable();
    expect(t.by('modified')?.textContent).toContain('Đã sửa bộ lọc');
    expect(t.by('modified')?.closest('[role="status"]')).not.toBeNull();
    expect(t.by('save-as')).not.toBeNull();
    expect(t.by('save')).withContext('system view').toBeNull();

    t.tab('mine').click();
    await t.stable();
    expect(t.by('save')).withContext('personal view').not.toBeNull();
    t.by('save')!.querySelector('button')!.click();
    await t.stable();
    expect(store.save).toHaveBeenCalledOnceWith(KEY, jasmine.objectContaining({ id: 'mine', query: status('shipping') }));
    expect(t.by('modified')).toBeNull();
    expect(t.notify.success).toHaveBeenCalledWith('Đã lưu "Đơn gấp"');
  });

  it('only displays and saves personal views for the current store key', async () => {
    const store = memoryStore([personal('mine', 'Đơn gấp', status('pending'))]);
    const t = await createViewTabs(host => {
      host.store.set(store);
      host.storeKey.set(KEY);
      host.current.set(status('shipping'));
    });
    t.tab('mine').click();
    await t.stable();
    expect(t.by('save')).not.toBeNull();

    let finishLoading: (views: typeof store.views) => void = () => undefined;
    store.list.and.returnValue(new Promise<typeof store.views>(resolve => (finishLoading = resolve)));
    t.host.storeKey.set('orders-other');
    t.fixture.detectChanges();
    expect(t.by('save')).toBeNull();
    expect(t.ids()).not.toContain('mine');
    expect(store.save).not.toHaveBeenCalled();

    finishLoading([personal('other', 'Đơn mới', status('pending'))]);
    await t.stable();
    t.tab('other').click();
    await t.stable();
    t.by('save')!.querySelector('button')!.click();
    await t.stable();
    expect(store.save).toHaveBeenCalledOnceWith('orders-other', jasmine.objectContaining({ id: 'other' }));
  });

  it('ignores a pending save result if the store changes under the same key', async () => {
    const store = memoryStore([personal('mine', 'Đơn gấp')]);
    const nextStore = memoryStore([personal('mine', 'Đơn mới')]);
    const t = await createViewTabs(host => {
      host.store.set(store);
      host.storeKey.set(KEY);
      host.current.set(status('shipping'));
    });
    t.tab('mine').click();
    await t.stable();

    let finishSaving: (view: (typeof store.views)[number]) => void = () => undefined;
    store.save.and.returnValue(new Promise<(typeof store.views)[number]>(resolve => (finishSaving = resolve)));
    t.by('save')!.querySelector('button')!.click();
    expect(store.save).toHaveBeenCalledTimes(1);
    t.host.store.set(nextStore);
    t.fixture.detectChanges();
    finishSaving(personal('mine', 'Đơn gấp', status('shipping')));
    await t.stable();
    expect(t.tab('mine').textContent).toContain('Đơn mới');
    expect(t.host.saved).toEqual([]);
  });

  it('[VTB-U-12] requires a name and refuses a name in use (any case) without calling the store', async () => {
    const store = memoryStore();
    const t = await createViewTabs(host => {
      host.store.set(store);
      host.storeKey.set(KEY);
      host.current.set(status('late'));
    });
    await openDialog(t);
    // A valid token (axe autocomplete-valid); the name is free text.
    expect(nameField().getAttribute('autocomplete')).toBe('off');
    submit();
    await t.stable();
    expect(dialog()!.textContent).toContain('Nhập tên chế độ xem');
    type('  ĐANG giao ');
    submit();
    await t.stable();
    expect(dialog()!.textContent).toContain('Tên "ĐANG giao" đã có. Đổi tên rồi lưu lại.');
    expect(store.save).not.toHaveBeenCalled();
    expect(dialog()).not.toBeNull();
  });

  it('[VTB-U-13] shows "Who can see it" only with shareScopes', async () => {
    const t = await createViewTabs(host => {
      host.storeKey.set(KEY);
      host.store.set(memoryStore());
      host.current.set(status('late'));
    });
    await openDialog(t);
    expect(dialog()!.querySelectorAll('input[type="radio"]').length).toBe(0);
    expect(dialog()!.querySelectorAll('input[type="checkbox"]').length).toBe(1);
    t.host.tabs()['dialog']().close();
    await t.stable();

    t.host.shareScopes.set([
      { id: 'team', label: 'Nhóm điều phối' },
      { id: 'all', label: 'Mọi người' },
    ]);
    await t.stable();
    await openDialog(t);
    const labels = Array.from(dialog()!.querySelectorAll('mat-radio-button, .mat-mdc-radio-button')).map(item => item.textContent?.trim());
    expect(labels).toEqual(['Chỉ mình tôi', 'Nhóm điều phối', 'Mọi người']);
  });

  it('[VTB-U-14] a successful save selects the new tab, emits sdSaved and closes the dialog', async () => {
    const store = memoryStore();
    const t = await createViewTabs(host => {
      host.store.set(store);
      host.storeKey.set(KEY);
      host.current.set(status('late'));
    });
    t.host.changes.length = 0;
    await openDialog(t);
    type('Trễ hạn');
    submit();
    await t.stable();
    expect(store.save).toHaveBeenCalledTimes(1);
    const saved = store.save.calls.mostRecent().args[1];
    expect(saved).toEqual(jasmine.objectContaining({ label: 'Trễ hạn', scope: 'personal', query: status('late') }));
    expect(t.host.saved).toEqual([saved]);
    expect(t.host.selectedId()).toBe(saved.id);
    expect(t.selected()).toBe(saved.id);
    expect(t.host.changes).toEqual([]);
    expect(dialog()).toBeNull();
    expect(t.notify.success).toHaveBeenCalledWith('Đã lưu "Trễ hạn"');
    expect(t.by('modified')).toBeNull();
  });

  it('[VTB-U-14] saves a shared default view with its share scope', async () => {
    const store = memoryStore();
    const t = await createViewTabs(host => {
      host.store.set(store);
      host.storeKey.set(KEY);
      host.shareScopes.set([{ id: 'team', label: 'Nhóm điều phối' }]);
      host.current.set(status('late'));
    });
    await openDialog(t);
    type('Trễ hạn của nhóm');
    dialog()!.querySelectorAll<HTMLInputElement>('input[type="radio"]')[1].click();
    dialog()!.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click();
    await t.stable();
    submit();
    await t.stable();
    expect(store.save.calls.mostRecent().args[1]).toEqual(
      jasmine.objectContaining({ label: 'Trễ hạn của nhóm', scope: 'shared', shareScopeId: 'team', default: true })
    );
  });

  it('[VTB-U-15] name-taken from the store shows at the field; another failure shows an alert and sdStoreError', async () => {
    const store = memoryStore();
    store.save.and.rejectWith(new SdViewTabStoreError('name-taken'));
    const t = await createViewTabs(host => {
      host.store.set(store);
      host.storeKey.set(KEY);
      host.current.set(status('late'));
    });
    await openDialog(t);
    type('Của cả nhóm');
    submit();
    await t.stable();
    expect(dialog()!.textContent).toContain('Tên "Của cả nhóm" đã có.');
    expect(dialog()!.querySelector('[role="alert"]')).toBeNull();
    expect(t.host.errors).toEqual([]);

    const failure = new Error('503');
    store.save.and.rejectWith(failure);
    type('Của tôi');
    submit();
    await t.stable();
    const alert = dialog()!.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('Không lưu được "Của tôi".');
    expect(t.host.errors).toEqual([{ action: 'save', error: failure }]);
    expect(dialog()).not.toBeNull();
    expect(t.host.saved).toEqual([]);
  });

  it('openSaveDialog() does nothing without storeKey, and no save action shows', async () => {
    const t = await createViewTabs(host => host.current.set(status('late')));
    expect(t.by('modified')).not.toBeNull();
    expect(t.by('save-as')).toBeNull();
    t.host.tabs().openSaveDialog();
    await t.stable();
    expect(dialog()).toBeNull();
  });
});
