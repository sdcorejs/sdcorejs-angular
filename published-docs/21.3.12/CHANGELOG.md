# @sdcorejs/angular 21.3.12

Release tag `v3.12`, published 2026-12-06.

Packages `19.3.12` · `20.3.12` · `21.3.12` · `22.3.12`, validated against `*.3.11`.

**Highlights**

- Sidebar V4 groups can start closed with `defaultCollapsed`, and top-level menus can be pinned above the account footer with `placement: 'bottom'`.
- Sidebar V4 active, hover and focus states are easier to read: the active item has a 3px primary bar, and `graphite` uses a softer focus ring.

### Added

#### Layout

- Sidebar V4: set `defaultCollapsed: true` on a menu with `children` (`SdLayoutChildrenMenu`) to start that group closed in the desktop tree and the mobile drawer. A group that holds the current route still opens. Without the flag, groups start open as before.
- Sidebar V4: set `placement: 'bottom'` (`SdLayoutMenuPlacement`) on a top-level menu to pin it in a block above the account footer, outside the scrolling menu. This works in the desktop drawer, the collapsed rail and the mobile drawer.
  - The block scrolls on its own past 40% of the menu area. Search, the active route and `defaultCollapsed` behave as in the main menu, and Tab reaches the block after the main menu.
  - The navigation landmark (`nav[data-v4-nav]`, `nav[data-v4m-nav]`) now wraps a scrolling `.sd-sidebar-v4__list` / `.sd-sidebar-mobile-v4__list` and the optional bottom block. Styles that target the list class keep applying to the scrolling area.

#### Theme

- Sidebar V4 colour tokens `--sd-sidebar-v4-active-hover-bg` (the hovered active item: 3% text over `--sd-sidebar-v4-active-bg`) and `--sd-sidebar-v4-focus-ring-color` (every focus ring in the V4 drawer, `var(--sd-focus-ring-color)` by default). `graphite` sets the focus ring to `var(--sd-border-strong)`.

### Fixed

#### Layout

- Sidebar V4: a new `menus` array on the same route, such as one rebuilt for a badge count, no longer reopens a group the user closed. Open and closed groups are tracked by `id`, else by title path.
- Sidebar V4: hover, active and focus states are consistent across the drawer, built from the theme palette.
  - The active item has a 3px primary bar that reaches 3:1 on the drawer (WCAG 1.4.11): left of a top-level row, a rail item or a flyout row, as the marker a child already had on its branch rail. Before, a top-level active item in `graphite` differed from the drawer only by a 1.08:1 white background and its font weight.
  - Hovering the active item tints it (`--sd-sidebar-v4-active-hover-bg`). Before, it did not change.
  - Rows draw the keyboard focus ring as an inset outline, so an active row keeps its own ring under it. Every focus ring in the drawer, the shared Context Switcher and account menu included, uses `--sd-sidebar-v4-focus-ring-color`; in `graphite` that is `border-strong` (4:1) instead of a near-black ring.
  - Child labels use the secondary text colour and take the text colour on hover, so the hierarchy no longer rests on indentation alone. Active children keep the active colour.
  - A group that holds the current route, open or closed, now has a medium-weight label and a text-coloured icon. Before, only a closed group showed it, as a dot.
  - The collapsed rail names its items and the search button in a tooltip that also appears on keyboard focus, instead of a native `title`.
  - The account footer uses the menu hover background, which was close to invisible on the V4 background, and the inset focus ring of the menu rows.
  - The header Context Switcher trigger leaves room between its focus ring and the text.
  - A search that holds text drops to a 1px outline in the focus colour once focus leaves it, and its selected result to a 1px border, so two focus rings no longer stay on screen.

## Compare with the previous release

- Previous documented release: [21.3.11](https://sdcorejs.github.io/sdcorejs-angular/docs/21.3.11/index.json)
- Source diff: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.11...v3.12
