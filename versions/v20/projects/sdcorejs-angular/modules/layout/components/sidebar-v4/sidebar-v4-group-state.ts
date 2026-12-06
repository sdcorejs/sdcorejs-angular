import { signal } from '@angular/core';
import { SdLayoutMenu, getMenuStableKey } from '../../services';
import { containsMenuPath, resolveActiveMenuPath } from '../../utils';

/**
 * Open/closed state of the V4 menu tree groups, shared by `sd-sidebar-v4` and `sd-sidebar-mobile-v4`. Private: never
 * exported from a public index.
 *
 * - `collapsedKeys` holds the stable keys of the closed groups (`getMenuStableKey` with the ancestor titles, the keys the
 *   tree computes) and is bound two-way to the tree's `collapsedGroupKeys`.
 * - `sync(menus, activePath)` runs whenever `menus` or the route changes:
 *   - a group seen for the first time starts closed when it sets `defaultCollapsed: true`, open otherwise;
 *   - a route change opens every group that holds the active menu; a new `menus` array on the same route opens only the
 *     groups that did not hold it before (a menu that just appeared or moved).
 *
 * State is keyed by stable key, never by object identity, so a group the user opened or closed keeps that state when the
 * consumer rebuilds `menus` (badge counts, permissions). It lives as long as the sidebar and is not persisted.
 */
export class SdSidebarV4GroupState {
  /** Stable keys of the closed groups. */
  readonly collapsedKeys = signal<string[]>([]);
  /** Keys of every group `sync` has met; `defaultCollapsed` applies only the first time. */
  readonly #seenKeys = new Set<string>();
  /** Route of the last `sync`; `undefined` before the first one, so it counts as a route change. */
  #activePath: string | undefined;
  /** Groups that held the active menu at the last `sync`. */
  #activeKeys: ReadonlySet<string> = new Set();

  sync(menus: SdLayoutMenu[], activePath: string): void {
    const activeMenuPath = resolveActiveMenuPath(menus, activePath);
    const closeKeys: string[] = [];
    const activeKeys = new Set<string>();
    const visit = (items: SdLayoutMenu[], ancestors: string[]): void => {
      for (const menu of items ?? []) {
        if (!menu || typeof menu !== 'object' || !('children' in menu)) continue;
        const key = getMenuStableKey(menu, ancestors);
        if (!key) continue;
        if (!this.#seenKeys.has(key)) {
          this.#seenKeys.add(key);
          if (menu.defaultCollapsed === true) closeKeys.push(key);
        }
        if (activeMenuPath && containsMenuPath(menu, activeMenuPath)) activeKeys.add(key);
        visit(menu.children ?? [], [...ancestors, menu.title ?? key]);
      }
    };
    visit(menus, []);

    // why: mở lại nhóm active chỉ khi route đổi (hoặc nhóm mới chứa route) — consumer dựng lại `menus` (badge, quyền) thì
    // nhóm người dùng vừa đóng không bật mở lại.
    const routeChanged = activePath !== this.#activePath;
    const openKeys = new Set([...activeKeys].filter(key => routeChanged || !this.#activeKeys.has(key)));
    this.#activePath = activePath;
    this.#activeKeys = activeKeys;
    if (!closeKeys.length && !openKeys.size) return;
    this.collapsedKeys.update(keys => [...new Set([...keys, ...closeKeys])].filter(key => !openKeys.has(key)));
  }

  /** Opens the groups with these keys (rail or bottom-bar group activation). */
  open(keys: Iterable<string>): void {
    const opened = new Set(keys);
    this.collapsedKeys.update(current => current.filter(key => !opened.has(key)));
  }
}
