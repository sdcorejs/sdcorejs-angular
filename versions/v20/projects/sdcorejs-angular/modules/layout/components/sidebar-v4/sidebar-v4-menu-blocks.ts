import { SdLayoutMenu } from '../../services';

/** Top-level menus of the V4 shells, split by `placement`. Private: never exported from a public index. */
export interface SdSidebarV4MenuBlocks {
  /** The scrolling menu, in menu order. Entries that are not objects stay here so the tree skips them as before. */
  main: SdLayoutMenu[];
  /** `placement: 'bottom'`: the block pinned above the account footer, in menu order. */
  bottom: SdLayoutMenu[];
}

export function splitSidebarV4Menus(menus: SdLayoutMenu[]): SdSidebarV4MenuBlocks {
  const blocks: SdSidebarV4MenuBlocks = { main: [], bottom: [] };
  for (const menu of menus ?? []) {
    (menu && typeof menu === 'object' && menu.placement === 'bottom' ? blocks.bottom : blocks.main).push(menu);
  }
  return blocks;
}
