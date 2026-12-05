import { Params } from '@angular/router';

export type SdLayoutMenu = SdLayoutRootMenu | SdLayoutChildrenMenu;
export type Menus = SdLayoutMenu[];

/**
 * Where Sidebar V4 (desktop and mobile) renders a top-level menu. `bottom` moves it out of the scrolling menu into a block
 * pinned above the account footer, in menu order; the block scrolls on its own past 40% of the menu area. Search, the
 * collapsed rail, `defaultCollapsed` and the active route work as in the main menu. Ignored on nested menus and by V1–V3.
 */
export type SdLayoutMenuPlacement = 'bottom';

/**
 * Amount of work the user must handle from this menu, such as 3 pending approvals.
 * `neutral` (default) renders a plain count; `warning` and `error` render an attention pill.
 */
export interface SdLayoutMenuBadge {
  value: number | string;
  tone?: 'neutral' | 'warning' | 'error';
}

/**
 * Informational system or connection state, such as "1 running" or "Connected"; it asks for no action.
 * `live` adds a ring around the status dot.
 */
export interface SdLayoutMenuStatus {
  label: string;
  tone: 'success' | 'warning' | 'error';
  live?: boolean;
}

export interface SdLayoutRootMenu {
  id?: string;
  path: string;
  queryParams?: Params;
  icon?: string;
  iconUrl?: string;
  title: string;
  permissionKey?: string;
  permission: string | string[] | boolean | (() => boolean);
  level?: number;
  tooltipTitle?: string;
  /** Section heading this top-level menu is grouped under. Rendered by sidebar V4 only. */
  section?: string;
  /** Rendered by sidebar V4 only. */
  badge?: SdLayoutMenuBadge;
  /** Rendered by sidebar V4 only. */
  status?: SdLayoutMenuStatus;
  /** Sidebar V4 shows the item as aria-disabled, never navigates and leaves it out of search. */
  comingSoon?: boolean;
  /** See `SdLayoutMenuPlacement`. Top-level menus only. */
  placement?: SdLayoutMenuPlacement;
}

export interface SdLayoutChildrenMenu {
  id?: string;
  icon?: string;
  iconUrl?: string;
  title?: string;
  children?: (SdLayoutRootMenu | SdLayoutChildrenMenu)[];
  level?: number;
  tooltipTitle?: string;
  /** Section heading this top-level menu is grouped under. Rendered by sidebar V4 only. */
  section?: string;
  /** Rendered by sidebar V4 only. */
  badge?: SdLayoutMenuBadge;
  /** Rendered by sidebar V4 only. */
  status?: SdLayoutMenuStatus;
  /** Sidebar V4 shows the item as aria-disabled, never navigates and leaves it and its children out of search. */
  comingSoon?: boolean;
  /**
   * Sidebar V4 (desktop and mobile) shows the group closed until the user opens it; a route inside the group still opens it.
   * Read the first time the group appears, matched by `id` (else its title path), so a rebuilt `menus` array keeps the
   * user's choice. V1–V3 ignore it. @default false
   */
  defaultCollapsed?: boolean;
  /** See `SdLayoutMenuPlacement`. Top-level menus only. */
  placement?: SdLayoutMenuPlacement;
}
