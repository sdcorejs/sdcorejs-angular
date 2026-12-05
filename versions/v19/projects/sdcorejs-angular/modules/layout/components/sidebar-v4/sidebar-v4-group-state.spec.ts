import { SdLayoutChildrenMenu, SdLayoutMenu } from '../../services';
import { SdSidebarV4GroupState } from './sidebar-v4-group-state';

function buildMenus(badge = 1): SdLayoutMenu[] {
  const requests: SdLayoutChildrenMenu = {
    id: 'requests',
    title: 'Yêu cầu',
    defaultCollapsed: true,
    children: [{ id: 'request-list', title: 'Tất cả yêu cầu', path: '/requests', permission: true }],
  };
  // why: nhóm không có id — khoá ổn định đi theo đường tiêu đề, nhóm con tính cả tiêu đề nhóm cha.
  const work: SdLayoutChildrenMenu = {
    title: 'Công việc',
    defaultCollapsed: true,
    children: [
      { id: 'board', title: 'Bảng công việc', path: '/work/board', permission: true, badge: { value: badge } },
      {
        title: 'Báo cáo',
        defaultCollapsed: true,
        children: [{ id: 'weekly', title: 'Tuần', path: '/work/reports/weekly', permission: true }],
      },
    ],
  };
  const settings: SdLayoutChildrenMenu = {
    id: 'settings',
    title: 'Cài đặt dự án',
    children: [{ id: 'members', title: 'Thành viên', path: '/settings/members', permission: true }],
  };
  return [{ id: 'overview', title: 'Tổng quan', path: '/overview', permission: true }, requests, work, settings];
}

describe('SdSidebarV4GroupState', () => {
  let state: SdSidebarV4GroupState;
  const collapsed = (): string[] => [...state.collapsedKeys()].sort();

  beforeEach(() => (state = new SdSidebarV4GroupState()));

  it('closes every flagged group, nested ones included, by stable key and leaves the others open', () => {
    state.sync(buildMenus(), '/overview');

    expect(collapsed()).toEqual(['group:cong-viec', 'group:cong-viec/bao-cao', 'id:requests']);
  });

  it('opens each flagged ancestor of the active route', () => {
    state.sync(buildMenus(), '/work/reports/weekly');

    expect(collapsed()).toEqual(['id:requests']);
  });

  it('keeps user choices when menus is rebuilt with new objects on the same route', () => {
    state.sync(buildMenus(), '/work/board');
    state.collapsedKeys.update(keys => [...keys.filter(key => key !== 'id:requests'), 'group:cong-viec', 'id:settings']);

    state.sync(buildMenus(2), '/work/board');

    expect(collapsed()).toEqual(['group:cong-viec', 'group:cong-viec/bao-cao', 'id:settings']);
  });

  it('reopens the active group on a route change and when the active menu first appears', () => {
    state.sync([], '/settings/members');
    expect(collapsed()).toEqual([]);

    state.sync(buildMenus(), '/settings/members');
    state.collapsedKeys.update(keys => [...keys, 'id:settings']);
    state.sync(buildMenus(), '/settings/members');
    expect(collapsed()).toContain('id:settings');

    state.sync(buildMenus(), '/requests');
    state.sync(buildMenus(), '/settings/members');
    expect(collapsed()).not.toContain('id:settings');
  });

  it('applies defaultCollapsed only the first time a group appears', () => {
    state.sync(buildMenus(), '/overview');
    state.open(['id:requests']);
    state.sync([], '/overview');
    state.sync(buildMenus(), '/overview');

    expect(collapsed()).not.toContain('id:requests');
  });
});
