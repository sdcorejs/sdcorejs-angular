import type { Color } from '@sdcorejs/utils/models';
import { SdLayoutChildrenMenu, SdLayoutMenu, SdLayoutMenuBadge, SdLayoutMenuStatus, SdLayoutRootMenu } from './menu.model';
import {
  getMenuStableKey,
  groupMenusBySection,
  resolveMenuKeys,
  resolveMenuTrailing,
  searchAvailableMenuLeaves,
  searchMenuLeaves,
  selectPrimaryMenuGroups,
} from './menu.utils';

const dashboard: SdLayoutRootMenu = { id: 'dashboard', title: 'Tổng quan', path: '/dashboard', permission: true };
const reports: SdLayoutRootMenu = { title: 'Báo cáo bán hàng', tooltipTitle: 'Doanh số', path: '/reports', permission: true };
const admin: SdLayoutChildrenMenu = { id: 'admin', title: 'Quản trị', children: [reports] };
const menus: SdLayoutMenu[] = [
  dashboard,
  admin,
  { id: 'help', title: 'Trợ giúp', children: [dashboard] },
  { id: 'more', title: 'Khác', children: [reports] },
];

describe('layout menu utilities', () => {
  it('prefers explicit ids and paths for stable menu keys', () => {
    expect(getMenuStableKey(dashboard)).toBe('id:dashboard');
    expect(getMenuStableKey(reports)).toBe('path:/reports');
    expect(getMenuStableKey({ title: 'Group', children: [] }, ['root'])).toBe('group:root/group');
  });

  it('searches permitted leaf menus without case or accent sensitivity', () => {
    expect(searchMenuLeaves(menus, 'bao cao').map(menu => menu.path)).toEqual(['/reports', '/reports']);
    expect(searchMenuLeaves(menus, 'DOANH SO').map(menu => menu.path)).toEqual(['/reports', '/reports']);
  });

  it('deduplicates requested primary ids and fills missing slots in menu order', () => {
    expect(selectPrimaryMenuGroups(menus, ['admin', 'missing', 'admin']).map(menu => menu.id)).toEqual(['admin', 'dashboard', 'help']);
  });

  it('resolves only keys that still exist in the permitted menu tree', () => {
    expect(resolveMenuKeys(menus, ['path:/reports', 'id:missing', 'id:dashboard']).map(menu => menu.title)).toEqual([
      'Báo cáo bán hàng',
      'Tổng quan',
    ]);
  });
});

describe('layout menu utilities for sidebar V4', () => {
  const approvals: SdLayoutRootMenu = { id: 'approvals', title: 'Duyệt đơn nghỉ', path: '/approvals', permission: true };
  const orders: SdLayoutRootMenu = { title: 'Đơn hàng', tooltipTitle: 'Bán lẻ', path: '/orders', permission: true };
  const forecast: SdLayoutRootMenu = { title: 'Dự báo duyệt', path: '/forecast', permission: true, comingSoon: true };
  const audit: SdLayoutRootMenu = { title: 'Nhật ký duyệt', path: '/audit', permission: true };
  const labPage: SdLayoutRootMenu = { title: 'Phòng duyệt thử', path: '/lab', permission: true };
  const lab: SdLayoutChildrenMenu = { id: 'lab', title: 'Thử nghiệm', comingSoon: true, children: [audit, labPage] };
  const operations: SdLayoutChildrenMenu = { id: 'operations', title: 'Vận hành', children: [forecast, orders] };
  const v4Menus: SdLayoutMenu[] = [approvals, operations, lab, audit];

  it('keeps searchMenuLeaves returning comingSoon leaves and comingSoon group descendants', () => {
    expect(searchMenuLeaves(v4Menus, 'duyet').map(menu => menu.path)).toEqual(['/approvals', '/forecast', '/audit', '/lab', '/audit']);
    expect(searchMenuLeaves(v4Menus, '').map(menu => menu.path)).toEqual([
      '/approvals',
      '/forecast',
      '/orders',
      '/audit',
      '/lab',
      '/audit',
    ]);
  });

  it('searchAvailableMenuLeaves excludes comingSoon leaves and descendants of a comingSoon group', () => {
    expect(searchAvailableMenuLeaves(v4Menus, '')).toEqual([approvals, orders, audit]);
    expect(searchAvailableMenuLeaves(v4Menus, '   ')).toEqual([approvals, orders, audit]);
    expect(searchAvailableMenuLeaves(v4Menus, 'duyet')).toEqual([approvals, audit]);
    expect(searchAvailableMenuLeaves(v4Menus, 'phong')).toEqual([]);
    expect(searchAvailableMenuLeaves(v4Menus, 'du bao')).toEqual([]);
  });

  it('searchAvailableMenuLeaves matches titles and tooltips without case or accent sensitivity', () => {
    expect(searchAvailableMenuLeaves(v4Menus, 'DUYET DON')).toEqual([approvals]);
    expect(searchAvailableMenuLeaves(v4Menus, '  Duyệt đơn  ')).toEqual([approvals]);
    expect(searchAvailableMenuLeaves(v4Menus, 'don hang')).toEqual([orders]);
    expect(searchAvailableMenuLeaves(v4Menus, 'ban le')).toEqual([orders]);
  });

  it('groups top-level menus by section in order of first appearance', () => {
    const home: SdLayoutRootMenu = { title: 'Trang chủ', path: '/home', permission: true };
    const inbox: SdLayoutRootMenu = { title: 'Hộp thư', path: '/inbox', permission: true, section: 'Công việc' };
    const users: SdLayoutRootMenu = { title: 'Người dùng', path: '/users', permission: true, section: 'Quản trị' };
    const nested: SdLayoutRootMenu = { title: 'Lồng', path: '/nested', permission: true, section: 'Bị bỏ qua' };
    const tasks: SdLayoutChildrenMenu = { title: 'Nhiệm vụ', section: ' Công việc ', children: [nested] };
    const help: SdLayoutRootMenu = { title: 'Trợ giúp', path: '/help', permission: true };
    const about: SdLayoutRootMenu = { title: 'Giới thiệu', path: '/about', permission: true, section: '  ' };
    const settings: SdLayoutRootMenu = { title: 'Cài đặt', path: '/settings', permission: true, section: 'Công việc' };

    expect(groupMenusBySection([home, inbox, users, tasks, help, about, settings])).toEqual([
      { section: null, menus: [home] },
      { section: 'Công việc', menus: [inbox, tasks, settings] },
      { section: 'Quản trị', menus: [users] },
      { section: null, menus: [help, about] },
    ]);
  });

  it('joins an unsectioned menu to the immediately preceding output group only when that group is unsectioned', () => {
    const first: SdLayoutRootMenu = { title: 'Một', path: '/one', permission: true };
    const second: SdLayoutRootMenu = { title: 'Hai', path: '/two', permission: true };
    const sectioned: SdLayoutRootMenu = { title: 'Ba', path: '/three', permission: true, section: 'Khác' };
    const later: SdLayoutRootMenu = { title: 'Bốn', path: '/four', permission: true, section: 'Khác' };

    expect(groupMenusBySection([first, second])).toEqual([{ section: null, menus: [first, second] }]);
    expect(groupMenusBySection([first, sectioned, second])).toEqual([
      { section: null, menus: [first] },
      { section: 'Khác', menus: [sectioned] },
      { section: null, menus: [second] },
    ]);
    expect(groupMenusBySection([sectioned, first, later, second])).toEqual([
      { section: 'Khác', menus: [sectioned, later] },
      { section: null, menus: [first, second] },
    ]);
    expect(groupMenusBySection([])).toEqual([]);
  });

  describe('trailing slot', () => {
    const leaf: SdLayoutRootMenu = { title: 'Phê duyệt', path: '/approve', permission: true };
    const running: SdLayoutMenuStatus = { label: '1 running', tone: 'success', live: true };

    it('renders only one trailing element in the order comingSoon, badge, status', () => {
      expect(resolveMenuTrailing({ ...leaf, comingSoon: true, badge: { value: 3, color: 'warning' }, status: running })).toEqual({
        kind: 'soon',
      });
      expect(resolveMenuTrailing({ ...leaf, badge: { value: 3, color: 'primary', type: 'round' }, status: running })).toEqual({
        kind: 'badge',
        value: 3,
        color: 'primary',
        type: 'round',
      });
      expect(resolveMenuTrailing({ ...leaf, status: running })).toEqual({
        kind: 'status',
        label: '1 running',
        tone: 'success',
        live: true,
      });
      expect(resolveMenuTrailing({ ...leaf, status: { label: 'Connected', tone: 'success' } })).toEqual({
        kind: 'status',
        label: 'Connected',
        tone: 'success',
        live: false,
      });
      expect(resolveMenuTrailing({ title: 'Nhóm', comingSoon: true, children: [] })).toEqual({ kind: 'soon' });
      expect(resolveMenuTrailing({ ...leaf, comingSoon: false, badge: { value: 2 } })).toEqual({ kind: 'count', value: 2 });
      expect(resolveMenuTrailing(leaf)).toBeNull();
      expect(resolveMenuTrailing(null)).toBeNull();
    });

    it('maps a badge without color or type to count text', () => {
      expect(resolveMenuTrailing({ ...leaf, badge: { value: 19 } })).toEqual({ kind: 'count', value: 19 });
      expect(resolveMenuTrailing({ ...leaf, badge: { value: '99+' } })).toEqual({ kind: 'count', value: '99+' });
      expect(resolveMenuTrailing({ ...leaf, badge: { value: 0 } })).toEqual({ kind: 'count', value: 0 });
    });

    it('takes color and type with the values of sd-badge, solid by default', () => {
      const colors: Color[] = ['primary', 'secondary', 'info', 'success', 'warning', 'error'];
      for (const color of colors) {
        expect(resolveMenuTrailing({ ...leaf, badge: { value: 4, color } }))
          .withContext(color)
          .toEqual({ kind: 'badge', value: 4, color, type: 'solid' });
        expect(resolveMenuTrailing({ ...leaf, badge: { value: 4, color, type: 'solid' } }))
          .withContext(`${color} solid`)
          .toEqual({ kind: 'badge', value: 4, color, type: 'solid' });
        expect(resolveMenuTrailing({ ...leaf, badge: { value: 4, color, type: 'round' } }))
          .withContext(`${color} round`)
          .toEqual({ kind: 'badge', value: 4, color, type: 'round' });
      }
    });

    it('defaults color to secondary like sd-badge when only type is set', () => {
      expect(resolveMenuTrailing({ ...leaf, badge: { value: 4, type: 'round' } })).toEqual({
        kind: 'badge',
        value: 4,
        color: 'secondary',
        type: 'round',
      });
      expect(resolveMenuTrailing({ ...leaf, badge: { value: 4, type: 'solid' } })).toEqual({
        kind: 'badge',
        value: 4,
        color: 'secondary',
        type: 'solid',
      });
    });

    // why: `tone` đã bỏ hẳn ở 3.13; menu nạp từ JSON còn sót `tone` chỉ ra số thường, không đoán màu từ nó.
    it('ignores a tone left in menu data from releases before 3.13', () => {
      const loose = (badge: Record<string, unknown>): SdLayoutMenuBadge => badge as unknown as SdLayoutMenuBadge;
      expect(resolveMenuTrailing({ ...leaf, badge: loose({ value: 3, tone: 'warning' }) })).toEqual({ kind: 'count', value: 3 });
      expect(resolveMenuTrailing({ ...leaf, badge: loose({ value: 3, tone: 'error' }) })).toEqual({ kind: 'count', value: 3 });
      expect(resolveMenuTrailing({ ...leaf, badge: loose({ value: 3, color: 'primary', tone: 'error' }) })).toEqual({
        kind: 'badge',
        value: 3,
        color: 'primary',
        type: 'solid',
      });
    });

    // why: dữ liệu menu thường đến từ JSON/API — giá trị ngoài từ vựng của sd-badge bị bỏ qua chứ không vẽ ra class lạ.
    it('ignores color and type values outside the sd-badge vocabulary', () => {
      const loose = (badge: Record<string, unknown>): SdLayoutMenuBadge => badge as unknown as SdLayoutMenuBadge;
      expect(resolveMenuTrailing({ ...leaf, badge: loose({ value: 4, color: 'purple' }) })).toEqual({ kind: 'count', value: 4 });
      expect(resolveMenuTrailing({ ...leaf, badge: loose({ value: 4, type: 'dot' }) })).toEqual({ kind: 'count', value: 4 });
      expect(resolveMenuTrailing({ ...leaf, badge: loose({ value: 4, color: 'purple', type: 'round' }) })).toEqual({
        kind: 'badge',
        value: 4,
        color: 'secondary',
        type: 'round',
      });
      expect(resolveMenuTrailing({ ...leaf, badge: loose({ value: 4, color: 'primary', type: 'pair' }) })).toEqual({
        kind: 'badge',
        value: 4,
        color: 'primary',
        type: 'solid',
      });
    });

    it('ignores empty badge values and empty status labels', () => {
      expect(resolveMenuTrailing({ ...leaf, badge: { value: '' }, status: running })).toEqual({
        kind: 'status',
        label: '1 running',
        tone: 'success',
        live: true,
      });
      expect(resolveMenuTrailing({ ...leaf, badge: { value: '   ', color: 'error' } })).toBeNull();
      expect(resolveMenuTrailing({ ...leaf, badge: { value: null as unknown as number, color: 'warning' } })).toBeNull();
      expect(resolveMenuTrailing({ ...leaf, status: { label: '', tone: 'error' } })).toBeNull();
      expect(resolveMenuTrailing({ ...leaf, status: { label: '  ', tone: 'warning', live: true } })).toBeNull();
    });
  });
});
