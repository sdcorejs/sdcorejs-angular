# @sdcorejs/angular 22.3.13

Release tag `v3.13`, published 2026-12-07.

Packages `19.3.13` · `20.3.13` · `21.3.13` · `22.3.13`, validated against `*.3.12`.

> [!IMPORTANT]
> **Before upgrading**, replace `tone` on Sidebar V4 menu badges with `color`, including in menus your app builds from server data, and read `color` instead of `tone` where your code calls `resolveMenuTrailing` itself.

**Highlights**

- Sidebar V4 badges take the `color` and `type` of `sd-badge`, so a menu count can be a light pill (`type: 'round'`) in any theme colour, without app CSS.

### Changed (BREAKING for consumers)

#### Layout

- `SdLayoutMenuBadge.tone` is removed; set `color` instead. `tone: 'warning'` and `tone: 'error'` become `color: 'warning'` and `color: 'error'`, which render the same solid pill, and `tone: 'neutral'` is dropped.
  - TypeScript flags `tone` in typed menus. A `tone` left in untyped data, such as menus loaded as JSON, is ignored: that badge becomes a plain count, leaves the collapsed rail and the mobile bottom bar, and is no longer read out as "{count} pending".
  ```diff
  - badge: { value: 3, tone: 'warning' }
  + badge: { value: 3, color: 'warning' }
  - badge: { value: 12, tone: 'neutral' }
  + badge: { value: 12 }
  ```
- `resolveMenuTrailing` returns `{ kind: 'badge', value, color, type }` for a pill badge, without `tone`. Only code that reads or builds an `SdLayoutMenuTrailing` itself changes.
  ```diff
  - if (trailing.kind === 'badge' && trailing.tone === 'error') { … }
  + if (trailing.kind === 'badge' && trailing.color === 'error') { … }
  ```

### Added

#### Layout

- Sidebar V4: `SdLayoutMenuBadge` takes `color` (`Color`: `primary`, `secondary`, `info`, `success`, `warning`, `error`) and `type` (`SdLayoutMenuBadgeType`: `'solid' | 'round'`), with the names and values of `sd-badge`. The menu tree, the collapsed rail and the mobile bottom bar render them.
  - `type: 'round'` is a light pill, `--sd-<color>-light` with `--sd-<color>-dark` text. `solid`, the default, is `--sd-<color>` with `--sd-<color>-contrast` text. These are the pairs `sd-badge` uses; a solid `warning` pill still takes `--sd-sidebar-v4-attention`.
  - `color` defaults to `secondary` when only `type` is set. A badge without `color` and `type` stays a plain count.
  - Every pill shows on the collapsed rail and the mobile bottom bar and is read out as "{count} pending", as warning and error badges were.
  - On the active row a round pill has a 1px ring in its text colour, so it stays apart from the `--sd-primary-light` active background of the default preset.

  ```ts
  badge: { value: 3, color: 'primary', type: 'round' }
  ```

### Fixed

#### Layout

- Sidebar V4: badge numbers are vertically centred in the menu row badge (20px), the collapsed rail badge and the mobile bottom-bar badge (16px). Before, the badge centred the font's line box, so in Roboto 500 the digits sat about 0.9px above the middle of a 20px badge and 0.6px in a 16px badge.
  - Each badge trims its line to the cap height and the baseline (`text-box: trim-both cap alphabetic`) and centres that box (`align-content: center`), so the digits are centred whatever the font's ascent and descent. Browsers without `text-box` centre the line box as before.
  - The badges are block containers (`display: inline-block`) instead of inline flex containers. Size, colours and tokens are unchanged.

## Compare with the previous release

- Previous documented release: [22.3.12](https://sdcorejs.github.io/sdcorejs-angular/docs/22.3.12/index.json)
- Source diff: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.12...v3.13
