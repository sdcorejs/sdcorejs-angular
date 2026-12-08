import { SYSTEM_VIEWS, createViewTabs, key, memoryStore, personal, status } from './view-tabs.testing';

describe('sd-view-tabs keyboard', () => {
  it('[VTB-U-02] → End Home only move focus: selection, aria-selected and sdChange stay', async () => {
    const t = await createViewTabs();
    expect(t.host.changes.map(view => view.id)).toEqual(['pending']);
    t.host.changes.length = 0;
    const [first, second, third] = t.tabs();
    first.focus();

    key(first, 'ArrowRight');
    await t.stable();
    expect(document.activeElement).toBe(second);
    key(second, 'End');
    await t.stable();
    expect(document.activeElement).toBe(third);
    key(third, 'ArrowRight');
    await t.stable();
    expect(document.activeElement).toBe(first);
    key(first, 'ArrowLeft');
    await t.stable();
    expect(document.activeElement).toBe(third);
    key(third, 'Home');
    await t.stable();
    expect(document.activeElement).toBe(first);

    expect(t.host.selectedId()).toBe('pending');
    expect(t.selected()).toBe('pending');
    expect(t.host.changes).toEqual([]);
    // Roving tabindex: one tab stop, on the focused tab while focus is in the list.
    expect(t.tabs().map(tab => tab.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
  });

  it('[VTB-U-03] Enter and Space open the focused view, each with one sdChange', async () => {
    const t = await createViewTabs();
    t.host.changes.length = 0;
    key(t.tab('done'), 'Enter');
    await t.stable();
    expect(t.selected()).toBe('done');
    expect(t.host.selectedId()).toBe('done');
    expect(t.host.changes.map(view => view.id)).toEqual(['done']);

    key(t.tab('shipping'), ' ');
    await t.stable();
    expect(t.selected()).toBe('shipping');
    expect(t.host.changes.map(view => view.id)).toEqual(['done', 'shipping']);
    expect(t.tabs().filter(tab => tab.getAttribute('aria-selected') === 'true').length).toBe(1);
  });

  it('[VTB-U-04] Enter or a click on the open tab emits nothing', async () => {
    const t = await createViewTabs(host => host.selectedId.set('shipping'));
    expect(t.host.changes).toEqual([]);
    key(t.tab('shipping'), 'Enter');
    t.tab('shipping').click();
    await t.stable();
    expect(t.host.changes).toEqual([]);
  });

  it('[VTB-U-05] a disabled view cannot be opened and is described by its reason', async () => {
    const t = await createViewTabs(host =>
      host.views.set([
        ...SYSTEM_VIEWS,
        {
          id: 'archived',
          label: 'Lưu trữ',
          query: status('archived'),
          scope: 'system',
          disabled: true,
          disabledReason: 'Chỉ quản lý kho xem được',
        },
      ])
    );
    t.host.changes.length = 0;
    const tab = t.tab('archived');
    expect(tab.getAttribute('aria-disabled')).toBe('true');
    tab.click();
    key(tab, 'Enter');
    await t.stable();
    expect(t.selected()).toBe('pending');
    expect(t.host.changes).toEqual([]);

    const describedBy = (tab.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
    const texts = describedBy.map(id => document.getElementById(id)?.textContent?.trim());
    expect(texts).toContain('Chỉ quản lý kho xem được');
    // A disabled view is still reachable with the arrows (WAI-ARIA tabs).
    t.tab('done').focus();
    key(t.tab('done'), 'ArrowRight');
    await t.stable();
    expect(document.activeElement).toBe(tab);
  });

  it('[VTB-U-16] F2 renames a personal view in place: Enter saves, Esc keeps the old name', async () => {
    const store = memoryStore([personal('mine', 'Đơn gấp')]);
    const t = await createViewTabs(host => {
      host.store.set(store);
      host.storeKey.set('orders');
    });
    const tab = t.tab('mine');
    key(tab, 'F2');
    await t.stable();
    let field = t.by('rename') as HTMLInputElement;
    expect(field).not.toBeNull();
    expect(document.activeElement).toBe(field);
    // The field is outside the tablist: only tabs live there.
    expect(field.closest('[role="tablist"]')).toBeNull();
    field.value = 'Đơn gấp hôm nay';
    field.dispatchEvent(new Event('input'));
    key(field, 'Enter');
    await t.stable();
    expect(store.save).toHaveBeenCalledOnceWith('orders', jasmine.objectContaining({ id: 'mine', label: 'Đơn gấp hôm nay' }));
    expect(t.tab('mine').textContent).toContain('Đơn gấp hôm nay');
    expect(t.by('rename')).toBeNull();
    expect(t.host.saved.map(view => view.label)).toEqual(['Đơn gấp hôm nay']);

    key(t.tab('mine'), 'F2');
    await t.stable();
    field = t.by('rename') as HTMLInputElement;
    field.value = 'Khác';
    field.dispatchEvent(new Event('input'));
    key(field, 'Escape');
    await t.stable();
    expect(t.by('rename')).toBeNull();
    expect(t.tab('mine').textContent).toContain('Đơn gấp hôm nay');
    expect(store.save).toHaveBeenCalledTimes(1);
  });

  it('[VTB-U-16] a rename to a name in use keeps the field open and saves nothing', async () => {
    const store = memoryStore([personal('mine', 'Đơn gấp')]);
    const t = await createViewTabs(host => {
      host.store.set(store);
      host.storeKey.set('orders');
    });
    key(t.tab('mine'), 'F2');
    await t.stable();
    const field = t.by('rename') as HTMLInputElement;
    field.value = '  đang GIAO ';
    field.dispatchEvent(new Event('input'));
    key(field, 'Enter');
    await t.stable();
    expect(store.save).not.toHaveBeenCalled();
    expect(t.by('rename')?.getAttribute('aria-invalid')).toBe('true');
    expect(t.notify.error).toHaveBeenCalled();
  });

  it('[VTB-U-18] F2 and Delete do nothing on a system view; it has no actions menu', async () => {
    const store = memoryStore([personal('mine', 'Đơn gấp')]);
    const t = await createViewTabs(host => {
      host.store.set(store);
      host.storeKey.set('orders');
    });
    key(t.tab('pending'), 'F2');
    key(t.tab('pending'), 'Delete');
    await t.stable();
    expect(t.by('rename')).toBeNull();
    expect(t.confirm.confirm).not.toHaveBeenCalled();
    expect(t.by('actions')).toBeNull();

    // The personal view gets the "⋯" menu with Rename and Delete.
    key(t.tab('mine'), 'Enter');
    await t.stable();
    expect(t.by('actions')).not.toBeNull();
  });

  it('reverses the arrows in a right-to-left page', async () => {
    const t = await createViewTabs();
    t.root().closest('div[style]')?.setAttribute('dir', 'rtl');
    const [first, second] = t.tabs();
    first.focus();
    key(first, 'ArrowLeft');
    await t.stable();
    expect(document.activeElement).toBe(second);
  });
});
