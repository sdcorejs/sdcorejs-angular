import { OverlayContainer } from '@angular/cdk/overlay';
import { TestBed } from '@angular/core/testing';
import { deferred } from '../../../testing/schedule-testing';
import type { SdNotifyOption } from '@sdcorejs/angular/services/notify';
import { SYSTEM_VIEWS, createViewTabs, key, memoryStore, personal, status } from './view-tabs.testing';

const KEY = 'orders';

describe('SdViewTabs', () => {
  afterEach(() => {
    TestBed.inject(OverlayContainer).ngOnDestroy();
    localStorage.removeItem(`sd-view-tabs:views:${KEY}`);
  });

  it('renders a tablist of system views and opens the default one', async () => {
    const t = await createViewTabs();
    const list = t.root().querySelector('[role="tablist"]')!;
    expect(list.getAttribute('aria-label')).toBe('Order views');
    expect(t.ids()).toEqual(['pending', 'shipping', 'done']);
    expect(t.tabs().map(tab => tab.textContent?.trim())).toEqual(['Chờ xử lý', 'Đang giao', 'Hoàn tất']);
    expect(t.selected()).toBe('pending');
    expect(t.host.selectedId()).toBe('pending');
    expect(t.host.changes.map(view => view.id)).toEqual(['pending']);
    expect(t.root().getAttribute('data-autoid')).toBe('components-view-tabs-orders');
    expect(t.tab('shipping').getAttribute('data-autoid')).toBe('components-view-tabs-orders-tab-shipping');
  });

  it('[rule 2] an unknown selectedId falls back to the user default, then the system default, then the first view', async () => {
    const store = memoryStore([personal('mine', 'Đơn gấp', status('pending'), { default: true })]);
    const t = await createViewTabs(host => {
      host.selectedId.set('gone');
      host.store.set(store);
      host.storeKey.set(KEY);
    });
    expect(t.host.selectedId()).toBe('mine');
    expect(t.host.changes.map(view => view.id)).toEqual(['mine']);

    const plain = await createFresh(host => host.views.set(SYSTEM_VIEWS.map(view => ({ ...view, default: false }))));
    expect(plain.host.selectedId()).toBe('pending');
  });

  it('keeps a valid selectedId set by the application without emitting sdChange', async () => {
    const t = await createViewTabs(host => host.selectedId.set('done'));
    expect(t.selected()).toBe('done');
    expect(t.host.changes).toEqual([]);
    t.host.selectedId.set('shipping');
    await t.stable();
    expect(t.selected()).toBe('shipping');
    expect(t.host.changes).toEqual([]);
  });

  it('shows personal and shared views after the system ones, with icons and the scope in the name', async () => {
    const store = memoryStore([personal('mine', 'Đơn gấp'), { ...personal('team', 'Cả nhóm'), scope: 'shared', shareScopeId: 'ops' }]);
    const t = await createViewTabs(host => {
      host.store.set(store);
      host.storeKey.set(KEY);
      host.counts.set({ mine: 5 });
    });
    expect(store.list).toHaveBeenCalledOnceWith(KEY, jasmine.any(AbortSignal));
    expect(t.ids()).toEqual(['pending', 'shipping', 'done', 'mine', 'team']);
    expect(t.tab('mine').getAttribute('aria-label')).toBe('Đơn gấp, 5, Chế độ xem của tôi');
    expect(t.tab('team').getAttribute('aria-label')).toBe('Cả nhóm, Chế độ xem được chia sẻ');
    expect(t.tab('mine').querySelector('sd-icon')).not.toBeNull();
    expect(t.tab('pending').querySelector('sd-icon')).toBeNull();
    expect(t.by('empty')).toBeNull();
  });

  it('says there is no saved view yet once the store answers with none', async () => {
    const t = await createViewTabs(host => {
      host.store.set(memoryStore());
      host.storeKey.set(KEY);
    });
    expect(t.by('empty')?.textContent).toContain('Chưa có chế độ xem riêng');
  });

  it('[VTB-U-24] a failing list shows a short error, keeps system views usable and emits sdStoreError', async () => {
    const store = memoryStore();
    const failure = new Error('offline');
    store.list.and.rejectWith(failure);
    const t = await createViewTabs(host => {
      host.store.set(store);
      host.storeKey.set(KEY);
    });
    expect(t.by('load-error')?.textContent).toContain('Không tải được chế độ xem đã lưu.');
    expect(t.host.errors).toEqual([{ action: 'list', error: failure }]);
    t.tab('done').click();
    await t.stable();
    expect(t.selected()).toBe('done');

    store.list.and.resolveTo([personal('mine', 'Đơn gấp')]);
    t.host.tabs().reloadViews();
    await t.stable();
    expect(t.by('load-error')).toBeNull();
    expect(t.ids()).toContain('mine');
  });

  it('waits for the user views before falling back, and aborts a list that is no longer wanted', async () => {
    const answer = deferred<readonly ReturnType<typeof personal>[]>();
    const store = memoryStore();
    let signal: AbortSignal | undefined;
    store.list.and.callFake((_key: string, abort: AbortSignal) => {
      signal = abort;
      return answer.promise;
    });
    const t = await createViewTabs(host => {
      host.store.set(store);
      host.storeKey.set(KEY);
      host.selectedId.set('mine');
    });
    expect(t.selected()).toBeNull();
    expect(t.host.changes).toEqual([]);
    answer.resolve([personal('mine', 'Đơn gấp')]);
    await t.stable();
    expect(t.selected()).toBe('mine');
    expect(t.host.changes).toEqual([]);

    t.host.storeKey.set('other');
    await t.stable();
    t.host.storeKey.set(undefined);
    await t.stable();
    expect(signal?.aborted).toBeTrue();
    expect(t.ids()).toEqual(['pending', 'shipping', 'done']);
  });

  it('[VTB-U-25] only the open tab has aria-controls and the tablist holds only tabs', async () => {
    const store = memoryStore([personal('mine', 'Đơn gấp')]);
    const t = await createViewTabs(host => {
      host.controls.set('orders-table');
      host.store.set(store);
      host.storeKey.set(KEY);
      host.current.set(status('late'));
    });
    expect(t.tabs().map(tab => tab.getAttribute('aria-controls'))).toEqual(['orders-table', null, null, null]);
    t.tab('mine').click();
    await t.stable();
    expect(t.tabs().map(tab => tab.getAttribute('aria-controls'))).toEqual([null, null, null, 'orders-table']);
    const list = t.root().querySelector('[role="tablist"]')!;
    expect(Array.from(list.querySelectorAll('*')).filter(element => element.closest('[role="tab"]') === null)).toEqual([]);
    expect(Array.from(list.children).map(child => child.getAttribute('role'))).toEqual(['tab', 'tab', 'tab', 'tab']);
    for (const suffix of ['save', 'save-as', 'actions'])
      expect(list.contains(t.by(suffix)))
        .withContext(suffix)
        .toBeFalse();
    expect(t.host.tabs().selectedTabElementId()).toBe(t.tab('mine').id);
  });

  it('[VTB-U-17] Delete asks, removes, and Undo saves the view back in its place', async () => {
    const store = memoryStore([personal('mine', 'Đơn gấp'), personal('north', 'Kho Bắc')]);
    const t = await createViewTabs(host => {
      host.store.set(store);
      host.storeKey.set(KEY);
      host.selectedId.set('mine');
    });
    t.host.changes.length = 0;
    key(t.tab('mine'), 'Delete');
    await t.stable();
    expect(t.confirm.confirm).toHaveBeenCalledOnceWith('Xoá chế độ xem "Đơn gấp"?', jasmine.objectContaining({ yesButtonColor: 'error' }));
    expect(store.remove).toHaveBeenCalledOnceWith(KEY, 'mine');
    expect(t.ids()).toEqual(['pending', 'shipping', 'done', 'north']);
    expect(t.host.removed).toEqual(['mine']);
    // The open view is gone: the default view opens.
    expect(t.host.selectedId()).toBe('pending');
    expect(t.host.changes.map(view => view.id)).toEqual(['pending']);

    const [message, option] = t.notify.success.calls.mostRecent().args as [string, SdNotifyOption];
    expect(message).toBe('Đã xoá chế độ xem "Đơn gấp"');
    expect(option.actionLabel).toBe('Hoàn tác');
    option.onAction!();
    await t.stable();
    expect(store.save).toHaveBeenCalledOnceWith(KEY, jasmine.objectContaining({ id: 'mine', label: 'Đơn gấp' }));
    expect(t.ids()).toEqual(['pending', 'shipping', 'done', 'mine', 'north']);
    expect(t.host.selectedId()).toBe('mine');
    expect(t.host.changes.map(view => view.id)).toEqual(['pending', 'mine']);
  });

  it('[VTB-U-17] a cancelled confirm or a failing remove keeps the view', async () => {
    const store = memoryStore([personal('mine', 'Đơn gấp')]);
    const t = await createViewTabs(host => {
      host.store.set(store);
      host.storeKey.set(KEY);
    });
    t.confirm.confirm.and.rejectWith('CANCEL');
    key(t.tab('mine'), 'Delete');
    await t.stable();
    expect(store.remove).not.toHaveBeenCalled();

    t.confirm.confirm.and.resolveTo(true);
    const failure = new Error('403');
    store.remove.and.rejectWith(failure);
    key(t.tab('mine'), 'Delete');
    await t.stable();
    expect(t.ids()).toContain('mine');
    expect(t.host.errors).toEqual([{ action: 'remove', error: failure }]);
    expect(t.notify.error).toHaveBeenCalledWith('Không xoá được "Đơn gấp".');
  });

  it('[VTB-E-03 unit] the "⋯" menu renames and deletes the open personal view', async () => {
    const store = memoryStore([personal('mine', 'Đơn gấp')]);
    const t = await createViewTabs(host => {
      host.store.set(store);
      host.storeKey.set(KEY);
      host.selectedId.set('mine');
    });
    t.by('actions')!.querySelector('button')!.click();
    await t.stable();
    const items = Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"] .sd-action-label')).map(item =>
      item.textContent?.trim()
    );
    expect(items).toEqual(['Đổi tên', 'Xoá chế độ xem']);
    document.querySelector<HTMLElement>('[data-autoid="components-view-tabs-orders-rename-action"]')!.click();
    await t.stable();
    expect(t.by('rename')).not.toBeNull();
  });

  it('uses sdLocalViewStore when no store is given', async () => {
    localStorage.setItem(`sd-view-tabs:views:${KEY}`, JSON.stringify([personal('mine', 'Đơn gấp')]));
    const t = await createViewTabs(host => host.storeKey.set(KEY));
    t.fixture.autoDetectChanges();
    // The initial selection is emitted after the native IndexedDB read finishes.
    if (!t.host.changes.length) {
      await new Promise<void>(resolve => {
        const opened = t.host.tabs().sdChange.subscribe(() => {
          opened.unsubscribe();
          resolve();
        });
      });
    }
    await t.stable();
    expect(t.ids()).toEqual(['pending', 'shipping', 'done', 'mine']);
  });

  it('applies the appearance and density classes', async () => {
    const t = await createViewTabs(host => {
      host.appearance.set('pill');
      host.density.set('compact');
    });
    expect(t.root().classList).toContain('sd-view-tabs--pill');
    expect(t.root().classList).toContain('sd-view-tabs--compact');
    expect(t.tab('pending').getBoundingClientRect().height).toBeGreaterThanOrEqual(30);
  });
});

/** A second host in the same spec (TestBed is already configured). */
async function createFresh(setup: Parameters<typeof createViewTabs>[0]): ReturnType<typeof createViewTabs> {
  TestBed.resetTestingModule();
  return createViewTabs(setup);
}
