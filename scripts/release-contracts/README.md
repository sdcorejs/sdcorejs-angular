# Reviewed release snapshots

## Release 3.15

The four [Linux artifacts](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52267151436) came from `0d2483117de9245938f64729a1543d0659a6aad2` using Node `24.22.1` and npm `11.5.1`. This was the second tag run. The tag first pointed at `fa385166d`, and the snapshot of that commit became stale when later fixes and the operator chips of the phone filter joined 3.15. Both runs stopped at the package comparison before publication. SHA-256, SHA-1, npm integrity and packed file inventories match the retained metadata. The same-major `*.3.14` baselines were packed from the npm registry. All 16 baseline fingerprints equal the candidate fingerprints of `3.14.json`, because the published 3.14 packages are that snapshot's candidates.

| Version | SHA-256 of reviewed Linux tarball | Files added / removed | Declarations added / removed / changed | Authored sources added / removed / changed |
| --- | --- | --- | --- | --- |
| 19.3.15 | `1d4211cf3745baf7d088108f6aba4b16c25d3742cbc44afc7571f00b9ed48b75` | 122 / 100 | 33 / 12 / 99 | 36 / 16 / 149 |
| 20.3.15 | `87875c92afcef1d209f63cad5a2d6026844e8d15586e55982a0a2aa0af827bff` | 90 / 89 | 1 / 1 / 34 | 36 / 16 / 149 |
| 21.3.15 | `82a904fcff3e4179cf5eb877f71f302d6568e9c920d6f7032a51706925e94584` | 90 / 89 | 1 / 1 / 34 | 36 / 16 / 149 |
| 22.3.15 | `a5990cb60681616d92cb5571b5b61c1e913a76f8c4b9318812efd32be84fd1a5` | 90 / 89 | 1 / 1 / 34 | 36 / 16 / 149 |

The export map changes in one place: `./forms/scan-input` is removed and `./forms/input-scan` is added. Every other key stays the same.

One dependency changes, on every line: `parse5` goes from `7.3.0` to `8.1.1` ([GHSA-wp8c-jm64-5g84](https://github.com/advisories/GHSA-wp8c-jm64-5g84)). The other dependencies, the peer ranges, the engines and the ExcelJS alias `npm:exceljs-lts@4.5.6` match each published baseline.

Files added and removed:
- 86 files on each side are hashed FESM chunks of `./modules/generic` and `./modules/pattern`, with their source maps, under new content hashes. No chunk is dropped.
- The FESM bundle, source map and declarations of `forms/scan-input` are replaced by those of `forms/input-scan`.
- `assets/scss/core/_joined-buttons.scss` is new.
- The other added and removed files are v19 declarations, which v19 emits per source file. They follow the new and removed sources of Button, Operator, Query Bar, Table, Tab Router, Preview, the form models and directives, Notify and Unsaved Changes. The removed ones belong to the external filter panel, the quick search and the old query bar menus.

The same 36 added, 16 removed and 149 changed authored sources appear on all four lines. The [3.15 changelog](../../CHANGELOG.md#315---2026-12-28) documents the breaking changes and their migration, including the rename to Input Scan and the move of the table filters to `filter.search`.

The strict consumer compile passed for all four tarballs on Windows at the reviewed source SHA with Node `24.22.1` and npm `11.5.1`. The release workflow repeats it on Linux.

## Release 3.14

The four [Linux artifacts](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/48328353729) came from `2c222017d1aa6f18f0de8a55ac58ed16731cf5ff` using Node `24.22.1` and npm `11.5.1`. This was the second tag run. The tag first pointed at `0c829ce3b`, and a snapshot was reviewed for that commit. Then #199 (operations component fixes and `live` on `sd-inform`) reached `main`, and the tag moved to include it. This snapshot replaces the first one. Both tag runs stopped at the package comparison before publication. SHA-256, SHA-1, npm integrity and packed file inventories match the retained metadata. The same-major `*.3.13` baselines were packed from the npm registry. All 16 baseline fingerprints equal the candidate fingerprints of `3.13.json`, because the published 3.13 packages are that snapshot's candidates.

| Version | SHA-256 of first Linux tarball | Files added / removed | Declarations added / removed / changed | Authored sources added / changed |
| --- | --- | --- | --- | --- |
| 19.3.14 | `00bbf6a92b03df08e377ec6272aee6fee1f1c98bcaa140eb41ff44e221d13952` | 125 / 74 | 39 / 0 / 10 | 45 / 9 |
| 20.3.14 | `69290d0c12d9d6eb52e93443fe7937ba476cd456953cb168298271390913cf64` | 92 / 74 | 6 / 0 / 10 | 45 / 9 |
| 21.3.14 | `a3eda01353f55d7be309477f21ab4dbf3cf5953053afdac9afcf4f7df7e4a8de` | 92 / 74 | 6 / 0 / 10 | 45 / 9 |
| 22.3.14 | `68b823b2bf063bb134e81c1fdf4dfa58ae81264e8fbeabaec2f7b8c50d6dcb88` | 92 / 74 | 6 / 0 / 10 | 45 / 9 |

The release adds six secondary entry points:
- `./components/barcode`
- `./components/dispatch-board`
- `./components/map-panel`
- `./components/print-sheet`
- `./components/view-tabs`
- `./forms/scan-input`

The export map gains exactly these six keys, and every existing key stays the same.

Files added and removed:
- On every line, each new entry point adds its FESM bundle, its source map and its declarations. v19 emits declarations per file, 39 in all. The other lines emit one declaration bundle per entry point.
- The 74 removed files are hashed FESM chunks of `./modules/generic` and `./modules/pattern`, with their source maps. Each one is added back under a new content hash. The first tag run kept the 3.13 chunk names, so the new hashes come from code in #199 that those chunks bundle. No chunk is dropped.

Declarations and sources:
- The changed declarations are the Data State and Inform components, the `./components` and `./forms` barrels, and the i18n dictionaries that gain messages for the new components.
- The changed authored sources are:
  - the Data State template and component;
  - the Inform component, which gains `live`;
  - the five i18n dictionaries;
  - `icon.model.ts`.
- The inline editor fix and the operations style fixes change stylesheets that keep their packed paths, so they do not change the file inventory.

Dependencies, peer ranges, engines and the ExcelJS alias `npm:exceljs-lts@4.5.6` match each published baseline. The [3.14 changelog](../../CHANGELOG.md#314---2026-12-09) documents the breaking change to the `SdDataState.state()` type and its migration.

The strict consumer compile passed for all four tarballs on Linux at the reviewed source SHA with Node `24.22.1` and npm `11.5.1`.

## Release 3.13

The four [Linux artifacts](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/47789472488) came from `d5b55d9e5eb0f5fc4697a07e31370fc679f4e6e5` using Node `24.22.1` and npm `11.5.1`. The first tag run stopped at the package comparison before publication. SHA-256, SHA-1, npm integrity and packed file inventories match the retained metadata. The same-major `*.3.12` baselines were packed from the npm registry. All 16 baseline fingerprints equal the candidate fingerprints of `3.12.json`, because the published 3.12 packages are that snapshot's candidates.

| Version | SHA-256 of first Linux tarball | Files added / removed | Declarations added / removed / changed | Authored sources added / changed |
| --- | --- | --- | --- | --- |
| 19.3.13 | `8eceee4a36cf9244dfd28e528bfbf2214735fc60246859676416f64b155c68fb` | 0 / 0 | 0 / 0 / 4 | 0 / 5 |
| 20.3.13 | `2ae7a2e1ccb2efba7a17b7d69d91bcde54f446069b6a7ef13df62303f1590d5f` | 0 / 0 | 0 / 0 / 1 | 0 / 5 |
| 21.3.13 | `6461434dce438448db5b73db235cc710cdda31b22610452abffb7eafad046b8e` | 0 / 0 | 0 / 0 / 1 | 0 / 5 |
| 22.3.13 | `dae088594fe366dc1dc150beefdb597317f4af9fa623707c625df3647f157cae` | 0 / 0 | 0 / 0 / 1 | 0 / 5 |

All the changes are in Sidebar V4 under `./modules/layout`. The menu badge takes `color` and `type` (`SdLayoutMenuBadgeType`), and `tone` is removed from it and from the `resolveMenuTrailing` result. The changed sources are the menu tree and mobile V4 templates and components and `menu.utils.ts`. The 19.3.13 declarations change per file: the two components, `menu.model.d.ts` and `menu.utils.d.ts`. The other lines change their single layout declaration bundle. The shared badge colour mixin and the spec-only badge fixture are compiled away or not packed, so no packed file is added. Dependencies, peer ranges, engines, export maps and the ExcelJS alias `npm:exceljs-lts@4.5.6` match each published baseline. The [3.13 changelog](../../CHANGELOG.md#313---2026-12-07) documents the breaking removal of `tone` and its migration.

The strict consumer compile passed for all four tarballs on Linux at the reviewed source SHA with Node `24.22.1` and npm `11.5.1`.

## Release 3.12

The four [Linux artifacts](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/47631775012) came from `7991c187ee6e0cb8690bc2f959b8d34f4c38f4b4` using Node `24.22.1` and npm `11.5.1`. The first tag run stopped at the package comparison before publication. SHA-256, SHA-1, npm integrity and packed file inventories match the retained metadata. The same-major `*.3.11` baselines were packed from the npm registry. The builder that produced this snapshot reproduced all 32 fingerprints of `3.11.json` from the retained 3.11 artifacts.

| Version | SHA-256 of first Linux tarball | Files added / removed | Declarations added / removed / changed | Authored sources added / changed |
| --- | --- | --- | --- | --- |
| 19.3.12 | `0b0f197482a0bcd2e8954c64afb14d77889f01e617fe5f676d355bab2f78db20` | 2 / 0 | 2 / 0 / 4 | 2 / 6 |
| 20.3.12 | `b9e98142735cc2a1199b9217c9450a27e244c888c5000586bc4222452bba5a0e` | 0 / 0 | 0 / 0 / 1 | 2 / 6 |
| 21.3.12 | `daa459b47e67cfa8fe7824d177c9f7265efd8ed25debbfbbb064a35270ab4906` | 0 / 0 | 0 / 0 / 1 | 2 / 6 |
| 22.3.12 | `550c481f2766de18b50d678db75fbebe9821c81332fc9fb7cbc9edd79f341fde` | 0 / 0 | 0 / 0 / 1 | 2 / 6 |

Every change sits in Sidebar V4 under `./modules/layout`. The menu model gains `defaultCollapsed` and `placement` (`SdLayoutMenuPlacement`), and two internal files hold the group state and the menu blocks. The two files added to 19.3.12 are their declarations, which v19 emits per file. Dependencies, peer ranges, engines, export maps and the ExcelJS alias `npm:exceljs-lts@4.5.6` match each published baseline. The [3.12 changelog](../../CHANGELOG.md#312---2026-12-06) lists no breaking change.

The strict consumer compile passed for all four tarballs on Linux at the reviewed source SHA with Node `24.22.1` and npm `11.5.1`.

## Release 3.11

The four preflight packages were built from `3ca5b727ff6fa1634459bdb9d93a48004e301f10` on Linux with Node `24.22.1`, npm `11.5.1` and clean dependency installs. Their SHA-256, SHA-1, npm integrity and packed file inventories were verified. All 16 fingerprints for the published same-major `*.3.10` baselines match the reviewed `3.10.json` snapshot.

| Version | Preflight SHA-256 | Added packed files | Declarations added / changed | Authored sources added / changed |
| --- | --- | ---: | ---: | ---: |
| 19.3.11 | `3ef29e9e21e82d44b3868687d6c5d543433d53485c67c969df2c5ff11aa7fea3` | 3 | 3 / 7 | 3 / 8 |
| 20.3.11 | `e8193aea45c3185dc5258ad39c2fcc1f67d06769fd090786e4c1391cb54c4289` | 0 | 0 / 2 | 3 / 8 |
| 21.3.11 | `369a930ae7a06e151db3cc2acff341607912752c1897acafbfd5b4518be5c7a9` | 0 | 0 / 2 | 3 / 8 |
| 22.3.11 | `96c18a0b360b3fbb699ba1fc89af1a123c8c97ee772c9221526c5243a553d578` | 0 | 0 / 2 | 3 / 8 |

AutoID Inspector replaces its enabled input with disabled. AI Chat adds four runtime exports for translated labels and projected templates. Existing runtime names, re-exports, export maps and packed file paths are preserved across all four majors. Dependency and peer ranges, engines and the ExcelJS alias `npm:exceljs-lts@4.5.6` match each published baseline. The [3.11 changelog](../../CHANGELOG.md#311---2026-12-03) covers the TypeScript migrations.

## Release 3.10

The four Linux preflight tarballs were built from `d9895b2caf17dda88c88196378e63dae495b2883` with clean installs, Node `24.22.1` and npm `11.5.1`. SHA-256, npm integrity, SHA-1 and file inventories match the recorded metadata. All 16 fingerprints for the npm `*.3.9` baselines match the reviewed `3.9.json` candidates. Tag CI packs its own artifacts from the release commit and checks them against these fingerprints.

| Version | Preflight SHA-256 | Added packed files | Declarations added / changed | Authored sources added / changed |
| --- | --- | ---: | ---: | ---: |
| 19.3.10 | `004539d670e7a8a75f709bb8ec41f0f1ebc482b7eb29d6df291ebad2958dd4c2` | 9 | 7 / 10 | 8 / 7 |
| 20.3.10 | `9b001ecf8d1834e3d66ec6a4094e801a8c3eb6210853a80d464f987b4e4f2d6a` | 3 | 1 / 2 | 8 / 7 |
| 21.3.10 | `ce0d80614cdf09bec6798781a3999782c60cf089c3fe639ed3f0afa3ed5f8d12` | 3 | 1 / 2 | 8 / 7 |
| 22.3.10 | `2196623eab41d905e82213d831bdb15e217eaf64dfae3526db583a0cdf5ab6d3` | 3 | 1 / 2 | 8 / 7 |

The new entry point `./components/ai-chat` exports nine runtime symbols through the components barrel. Existing export mappings and named runtime exports are preserved. Declaration and authored source changes are confined to AI Chat, the components barrel and AutoID Inspector. The Inspector API replaces its single-screen export with a multi-step bundle. The [3.10 changelog](../../CHANGELOG.md#310---2026-12-03) explains the migration. All four packages retain their dependency and peer ranges, engines and the ExcelJS alias `npm:exceljs-lts@4.5.6`. The packed file comparison found no removals.

## Release 3.9

The four [Linux artifacts](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/46923770529) came from `fd42915fbcb40cc2225eb32efb6f24ac24ae6c52` using Node `24.22.1` and npm `11.5.1`. The first run stopped at the package comparison before publication. The GitHub archive SHA-256, tarball SHA-256, npm SHA-512 integrity, SHA-1 shasum and file inventory match the retained metadata. The npm `*.3.8` baselines match the registry and all 16 candidate fingerprints in `3.8.json`.

| Angular candidate | SHA-256 of first Linux tarball | Files added / removed | Declarations added / removed / changed |
| --- | --- | --- | --- |
| 19.3.9 | `ad1424c3f8e0335869d8f70af24f55f6f7e0d52ddda3eac4c84b7d21e94a102d` | 0 / 0 | 0 / 0 / 4 |
| 20.3.9 | `9cc0c732c34279dce3994755500ebec315fccd77f3e3d7bf7c3086e792199d4e` | 0 / 0 | 0 / 0 / 2 |
| 21.3.9 | `53e97b8994063c945c2d206237d6d7ec85606610b36a7cb0e70a83a28961da45` | 0 / 0 | 0 / 0 / 2 |
| 22.3.9 | `a37eeb330fb379ba0ad96fbdc5fa6a4b4967a761f0bd7543321140b90581c7d5` | 0 / 0 | 0 / 0 / 2 |

All four lines retain their dependencies, peer ranges, engines, export maps and 111 sets of named runtime exports. The `exceljs` alias still resolves to `npm:exceljs-lts@4.5.6`. Each line changes four authored sourcemap sources in the Inspector and utilities. The declaration changes preserve source compatibility while deprecating the two network flows. The [3.9 changelog](../../CHANGELOG.md#39---2026-12-02) describes the migration.

The strict consumer compile passed for all four retained tarballs on Linux at the reviewed source SHA with Node `24.22.1` and npm `11.5.1`.

## Release 3.8

All four [Linux artifacts](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/46631745745) were built from `99b0a4fcbd779c2934988e0c6d5eac0b0395b410` with Node `24.22.1` and npm `11.5.1`. The first run stopped at the package comparison before publishing. SHA-256, SHA-1, npm SHA-512 integrity and packed file inventories were verified. The four same-major npm baselines reproduced all 16 candidate fingerprints in `3.7.json`.

| Angular candidate | SHA-256 of first Linux tarball | Files added / removed | Declarations added / removed / changed |
| --- | --- | --- | --- |
| 19.3.8 | `9faaf7f92242475af49082bbf7d457ce5209d2c9c44236c84b78af9d81bce9ae` | 29 / 0 | 17 / 0 / 8 |
| 20.3.8 | `6d61f842c4a0c1a24293074907e45541d4d707588c182a1feee889da0556f6f1` | 18 / 0 | 6 / 0 / 4 |
| 21.3.8 | `bcf916beacaf5fb463053d7e44704bf80f12ccec9b92d43c1bc469d2d3ca4804` | 18 / 0 | 6 / 0 / 4 |
| 22.3.8 | `5088fc9231c4e3d407b6a0878a0247ee979b6bed84a39f169bdf367812455ab5` | 18 / 0 | 6 / 0 / 4 |

Each package adds `./core` and five APF entry points under `./i18n/locales/` for EN, JA, KO, VI and ZH. Existing entry point mappings, peers and engines match the same-major baseline. The only direct dependency change pins the `exceljs` alias to `npm:exceljs-lts@4.5.6`. The [3.8 migration notes](https://github.com/sdcorejs/sdcorejs-angular/blob/v3.8/CHANGELOG.md#38---2026-12-01) cover async catalog startup and live switching, alongside the new date message required by exhaustive catalogs.

A separate parser reproduced all 32 baseline and candidate fingerprints directly from the tarballs. Each of the 111 APF entry points resolves and every pre-existing named runtime export is retained. Each line adds 9 authored sourcemap sources, changes 17 and removes none. The unchanged strict Angular consumer fixture compiled locally against each of the four candidates at the reviewed source commit on Windows with Node `24.22.1` and npm `11.5.1`. The release workflow repeats these checks on Linux.

## Release 3.7

The [first Linux build](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/45550147725)
produced all four tarballs from `3e8a1db0b300d834d6f33d01ba9728fb7c327e6d`
using Node `24.22.1` and npm `11.5.1`. Its package comparison detected the changed
file inventory and stopped the workflow before publication. Each artifact's SHA-256,
npm SHA-512 integrity, SHA-1 and file inventory were checked against its contents.
The published same-major `*.3.6` baselines matched the registry checksums and
all 16 candidate fingerprints from `3.6.json`.

| Angular candidate | SHA-256 of first Linux tarball | Files added / removed | Declarations added / removed / changed |
| --- | --- | --- | --- |
| 19.3.7 | `f1c40c95ed6f0722c93c44671e8ae02a65c564eb3825d1c001ed986272de3210` | 118 / 81 | 14 / 1 / 27 |
| 20.3.7 | `2e8371a5e9f7c92cb971c2cf36cdbe4d27cee371469825953ad2f36ce49def71` | 104 / 80 | 0 / 0 / 11 |
| 21.3.7 | `d0e1cdd19a68a10f295e5b055a95fa26b5cf1aeac3ad4f7ee7f495255c8f7ca2` | 104 / 80 | 0 / 0 / 11 |
| 22.3.7 | `535dc791861c4e5533752f520ce59f4ee0f786eae653cded299cc0097508a087` | 104 / 80 | 0 / 0 / 11 |

All four lines have the same dependencies, peer ranges, engines and export map
as their baselines. The 105 Angular Package Format entry points retain their
named runtime exports and add the public `sdTableQueryParams` helper and the
internal `ɵSdCalendarHeader` and `ɵsdPanelPositions` exports. Each line adds
19 authored sourcemap sources, removes the two old chip-calendar header sources
and changes 47 sources. The packed file changes include rebuilt lazy chunks,
the Record 360 pages and styles, and the shared date panel styles.

The [3.7 changelog](../../CHANGELOG.md#37---2026-11-25) documents migrations
for the removed `SdTime.menuTrigger` member, the three required custom
`I18nCatalog` messages, and explicit size limits on the shared Sass popover
panel. The release snapshot compares the actual declarations and authored
sources, including these member and stylesheet changes.

A separate read-only review reproduced all 32 baseline and candidate fingerprints
from the tarballs and checked their entry points. The unchanged strict Angular
consumer fixture compiled against each candidate on Windows with Node `24.22.1`
and npm `11.5.1` at the reviewed source commit. The tag workflow repeats the
four builds and the consumer compilation on Linux before publishing.

## Release 3.6

`3.6.json` compares all four candidates with their same-major published `*.3.5`
baseline. Candidates are the actual `19.3.6` / `20.3.6` / `21.3.6` / `22.3.6`
tarballs built on Linux by the `publish-npm.yml` run `45010981672` for the first
`v3.6` tag (source `969df63ca9fa020aa3e8e3211176d2ec12f667c5`, the squash of #160,
exact Node `24.22.1` and npm `11.5.1`), downloaded from that run's retained
artifacts. That run stopped at "Verify all four retained packages" and published
nothing. Artifact SHA-256, npm SHA-512 integrity and SHA-1 shasum were checked
before deriving the snapshot. The canonical surface fingerprint reader excludes
only `version` and `frameworkMajor`. Every baseline fingerprint equals the
candidate fingerprint recorded in `3.5.json`.

The fingerprints were derived on a Windows workstation with Node `26.13.0`,
because exact Node `24.22.1` was not installed there. They hash tarball content
and do not depend on the Node version, but
`release-package-contract.mjs --compile-consumers` was not run locally for this
snapshot. The "Verify all four retained packages" job of the re-tagged run, on
exact Node `24.22.1` and npm `11.5.1`, is the first check of this snapshot
against the artifacts and the strict consumers.

Dependencies, peers and engines are unchanged for each line. The export map
adds `./components/calendar`, `./components/scheduler`,
`./components/timeline` and `./services/query-params`, and removes
`./components/history`. Angular 19 adds 126 packed files and removes 100;
later lines add 89 and remove 96. Most of them are `modules/pattern` and
`modules/generic` FESM chunks that come back under new content hashes. The
rest are the four new entry points with their FESM bundles, the removed
`components/history` bundle, the new `assets/scss/core/_popover-panel.scss`
and the removed pattern source `features/category/entity.resolver.ts`.

Angular 19 adds 41 declaration files, removes five (the four of
`components/history` and the pattern `entity.resolver`) and changes 59. Later
lines add the four bundled declarations of the new entry points, remove the
`components/history` bundle and change 18. Each line adds 40 authored
sourcemap sources, changes 88 and removes five.

These changes cover `sd-calendar`, `sd-scheduler`, `sd-timeline` (which
replaces `sd-history`) and `syncQueryParams` with the `query-params` service;
the `sd-card` behaviors and layouts; the new `sd-kanban` API; the `sd-query-bar`
panels and saved filters; `sd-tree` navigation mode and the selection bar; path-only
tab identity in `sd-tab-router-outlet`; the confirm service; default table
operators and table configurations by key; and the fixes listed under 3.6 in the
changelog. The changelog documents the breaking changes and their migrations.
They must be independently reviewed with this snapshot; CI never regenerates
expectations.

## Release 3.5

`3.5.json` compares all four candidates with their same-major published `*.3.4`
baseline. Candidates are the actual `19.3.5` / `20.3.5` / `21.3.5` / `22.3.5`
tarballs built on Linux by the `publish-npm.yml` run `41944429877` for the first
`v3.5` tag (source `4bd4e43b7aa6a7c0760eb1c9bebe65b10e41d947`, the squash of #134,
exact Node `24.22.1` and npm `11.5.1`), downloaded from that run's retained
artifacts. That run stopped at "Verify all four retained packages" and published
nothing. Artifact SHA-256, npm SHA-512 integrity and SHA-1 shasum were checked
before deriving the snapshot. The canonical surface fingerprint reader excludes
only `version` and `frameworkMajor`. Every baseline fingerprint equals the
candidate fingerprint recorded in `3.4.json`.
The snapshot and these same artifacts passed
`release-package-contract.mjs --compile-consumers` on exact Node `24.22.1`
and npm `11.5.1` in the source commit's checkout.

The export map, dependencies, peers and engines are unchanged for each line.
Angular 19 adds 13 declaration files for the query-chip text helper, mobile
field/filter sheets, card data, sheet helpers, sorting, filter chips, tools,
pull refresh, mobile models and mobile view/filter utilities. No packed file
is removed. Later Angular lines retain their existing bundled declaration
inventory, and all four lines retain their existing FESM chunk paths.

Each line adds 18 authored sourcemap sources (12 runtime TypeScript files and
six templates), changes 26 existing sources and removes none. Angular 19
changes 16 existing declaration files; later lines change five declaration
bundles. These changes cover table mobile cards, filters, sorting, tools and
pull refresh; the filter-mode setting and inline query-bar default; typed Excel
date/time export and `SdExcelColumn.numFmt`; modal navigation and accessible
names; and the select/account-menu listener lifecycle. The changelog documents
the table defaults, XLSX cell types and mobile autoId migrations. They must be
independently reviewed with this snapshot; CI never regenerates expectations.

## Release 3.4

`3.4.json` compares all four candidates with their same-major published `*.3.3`
baseline. Candidates are the actual `19.3.4` / `20.3.4` / `21.3.4` / `22.3.4`
tarballs built on Linux by the `publish-npm.yml` run `40999588659` for the first
`v3.4` tag (source `e0789741f7a99aacf330c46fb51698f9f430a3c6`, the squash of #126, exact
Node `24.22.1`), downloaded from that run's retained artifacts. That run stopped at
"Verify all four retained packages" and published nothing. The snapshot was built in
an LF worktree of the source commit and checked there with
`release-package-contract.mjs --compile-consumers` against the same artifacts.
The canonical surface fingerprint reader excludes only `version` and `frameworkMajor`.
Every baseline fingerprint equals the candidate fingerprint recorded in `3.3.json`.

The export map, dependencies, peers and engines are unchanged for each line. Angular 19
adds 86 packed files and removes 78: the 78 `modules/pattern` FESM chunks (with maps)
come back under new content hashes, the order form adds `order-lines.ts` and
`lines-table-form.component.ts` to the pattern sources, and six internal deep-path
declarations are new (the table's `config-width.util`, `column-leaf.util`,
`config-custom.util` and `table-query-bar.util`, and the pattern `order-lines` and
`lines-table-form.component`), none of them an entry point. Later Angular lines add 80
files and remove the same 78 re-hashed chunks.

The source and declaration changes cover the table query-bar filter mode, the
redesigned table settings modal and its settings-button dot, the query bar options
(pinned, required and grouped fields, `applyOn`, `openField()`), grouped-header filters
and `values` lists, split filters after a reset, the configuration token rename with
deprecated `*_CONFIG` aliases, the pattern order form and the page table of contents.
They must be independently reviewed with this snapshot; CI never regenerates
expectations.

## Release 3.3

`3.3.json` compares all four candidates with their same-major published `*.3.2`
baseline. Candidates are the actual `19.3.3` / `20.3.3` / `21.3.3` / `22.3.3`
tarballs built on Linux by the `publish-npm.yml` run `40744078668` for the first
`v3.3` tag (source `166f16c79a266781d4aaac4d4ff2090da63d23c0`, the squash of #119, exact
Node `24.22.1`), downloaded from that run's retained artifacts. That run stopped at
"Verify all four retained packages" and published nothing. The snapshot was checked
with `release-package-contract.mjs --compile-consumers` against the same artifacts.
The canonical surface fingerprint reader excludes only `version` and `frameworkMajor`.
Every baseline fingerprint equals the candidate fingerprint recorded in `3.2.json`.

The export map adds `modules/pattern`; no export is removed. Dependencies, peers and
engines are unchanged for each line. Angular 19 adds 317 packed files: 110
`modules/pattern` declarations, 90 `modules/pattern` assets (the README, ten docs and
the feature sources), 98 `modules/pattern` FESM files, 11 declarations for badge,
section, table, upload file and the page layouts, and the four `modules/generic` chunks
(with maps) under new content hashes. It removes ten: the previous `modules/generic`
chunks and the chip `removable-chip.pipe` declarations (`SdRemovableChipPipe`, removed
as the changelog documents). Later Angular lines add 197 files, among them one bundled
declaration entry (`types/sdcorejs-angular-modules-pattern.d.ts`), and remove only the
eight re-hashed `modules/generic` files.

The source and declaration changes cover the page layouts (`sd-page`, `sd-page-list`,
`sd-page-detail`, `sd-page-form`), the pattern screens, the chip input experience and
API clean-up, tab router keyboard support and context menu, the upload file viewer,
field and inline variant, and the table loading layer. They must be independently
reviewed with this snapshot; CI never regenerates expectations.

## Release 3.2

`3.2.json` compares all four candidates with their same-major published `*.3.1`
baseline. Candidates are the actual `19.3.2` / `20.3.2` / `21.3.2` / `22.3.2`
tarballs built on Linux by the `publish-npm.yml` run `39852344872` for the first
`v3.2` tag (source `6aae0c722d9ca1e3b4ca04652bfde90f3510e627`, the squash of #97, exact
Node `22.22.3`), downloaded from that run's retained artifacts. That run stopped at
"Verify all four retained packages" and published nothing. The snapshot was checked
with `release-package-contract.mjs --compile-consumers` against the same artifacts.
The canonical surface fingerprint reader excludes only `version` and `frameworkMajor`.

The first snapshot came from a Windows `deploy.ps1 -DryRun` and matched every
section except the candidate `files` inventory. `modules/generic` is the first entry
point code-split by ng-packagr into content-hashed FESM chunks
(`…-generic-list.page-<hash>.mjs`). A CRLF checkout inlines `\r\n` into compiled
component templates, so a Windows build produces other chunk hashes, and therefore
other file names, than the Linux CI build. Dependencies, exports and the public
surface (declarations and LF-normalised sources) were identical.

The export map adds `./assets/*`, `components/editor-engine`, `components/window`,
`modules/generic` and `services/date-time`; no export is removed. Dependencies move
`@sdcorejs/utils` from `1.2.5` to `1.3.1`, drop `@ckeditor/ckeditor5-angular` and
`ckeditor5`, and add the Tiptap `3.31.4` packages, `@floating-ui/dom` `1.8.0` and
`parse5` `7.3.0`, as the changelog documents. Angular 19 adds 103 packed files and
drops six internal deep-path declarations (the old CKEditor image-upload plugin, the
modal-resizable registry and the chip-calendar removable pipe), none of them an entry
point; later Angular lines add 25 bundled declaration entries. Peers and engines are
unchanged for each line.

The source and declaration changes cover design handoff waves 1–3, Sidebar V4 and the
context switcher, the generic CRUD module, form-generic static elements and buttons,
the configured time zone, unknown-total table pagination, the Tiptap editor engine and
the chip calendar. They must be independently reviewed with this snapshot; CI never
regenerates expectations.

## Release 3.1

`3.1.json` compares all four candidates with their exact same-major published
`*.3.0` baseline. The reviewed source commit is recorded in the snapshot.
Inspectable inputs include independently verified registry baselines and actual
`19.3.1` / `20.3.1` / `21.3.1` / `22.3.1` tarballs built by the official dry-run
from repaired source `c9341724a53df65508f8f67fd14a0a7c4b14ecb1` with exact
Node `22.22.3` and npm `11.5.1`. Their retained SHA-256, npm SHA-512 integrity
and SHA-1 shasum were independently rechecked. The complete inventories,
declaration/source inputs, per-major deltas and all seven packed font hashes
are retained for independent review. The canonical surface fingerprint reader
excludes only `version` and `frameworkMajor`. Final immutable-head builds,
source binding, peers/engines/assets and strict consumers remain separate gates.

The only new export-map entries are `components/kanban` and `forms/segmented`;
no existing export, declaration file or packed path is removed. Angular 19 adds
15 declaration files; later Angular lines add two bundled declaration entries.
Changes cover Explorer typed data/columns, grouped capabilities, selection and
consumer-owned moves; Form multi-page navigation and validation; Section's
optional label/itemLeft slot; outline/confirm/compact UI behavior; Kanban and
Segmented. Runtime dependencies, same-line peers and engines are retained.
The changelog documents custom-catalog additions and the intentional actionless
picker migration. Explicit Form signal annotations preserve the same accepted values while making
Angular19 declaration text independent of inferred union ordering. The canceled
navigation poll checks ownership before reacquiring or touching new schema
controls; the actual action component accepts canonical and legacy definitions.
The source and declaration changes must be independently
reviewed with this snapshot; CI never regenerates expectations.

## Release 3.0

`3.0.json` explicitly binds all four targets to their same-major published
`*.2.15` baseline. Candidates were staged by `deploy.ps1 -DryRun -PatchVersion
3.0 -BaselineSuffix 2.15` from main
`445d18aaa27d30328b5b3fa40ab2c1b9b05b4271`, using each locked Angular toolchain,
Node `22.22.3` and npm `11.5.1`.

The export map adds `components/image-editor`, `components/highlight` and
`utilities/theme`, with no removed entry point. The documented form-generic
schema and component API migration removes the legacy builder/render internals;
Angular 19 drops 72 legacy form-generic declaration paths, while later Angular
lines keep their bundled declaration inventory. The direct `@sdcorejs/utils`
dependency moves from `1.1.4` to `1.2.5`, as documented in the changelog.
Other dependency, peer and engine contracts remain unchanged for each line.

The reviewed source/declaration changes also include theme tokens and modes,
table export limits, editor and resource URL filtering, virtual scrolling,
accessibility, file-explorer/upload integration and icon shapes. The snapshot
pins the complete retained surface rather than waiving these checks. Tarball
hashes, exact source binding, manifests, inventories and strict consumer
compilation remain independent release gates. CI rebuilds from the immutable
release tag and publishes only its verified retained artifacts.

## Release 2.7

`2.7.json` compares each candidate with the published `*.2.6` package from
the same Angular major. Candidates were built from main
`3e3b27989f899713285757013fd0d8c7c7ff5aca` with only package versions changed
to `*.2.7`, using the locked Angular/compiler/TypeScript toolchains, Node
`22.22.3` and npm pack `11.5.1`.

The export map is unchanged and no packed file, declaration file or authored
source is removed. Table declarations add the optional quick-search options,
request/cache values, validity flag and projected right-side directive; existing
call signatures remain compatible. i18n declarations add quick-search and
clear-search messages. Angular 19 adds four declaration files; later majors
include those declarations in their existing table bundle. The shared
`_read-state-panel.scss` file is the only other new packed path. Runtime/style
changes cover quick search, compact filters and commands, circular status icons,
Sidebar V1, centered read states, radio layout, badge alignment and selection
colors.

UI fixes merged after tag `v2.6` were moved from the root changelog's 2.6 section
to 2.7 after checking the actual npm baselines. Existing published archives and
2.5/2.6 snapshots remain unchanged. Integrity, manifest/dependency/engine checks,
source binding and strict consumer compilation still run independently.

## Release 2.6

`2.6.json` compares each candidate with its own published Angular-line baseline
(`19.2.5`, `20.2.5`, `21.2.5`, `22.2.5`). The Angular 21 baseline fallback applies
only to the inception release `22.2.5`.

The candidates were built locally from `4ce4d7fa9ca819ed82a1af26fffe690d37cd9481`
with package versions set to `*.2.6`, locked workspace dependencies, Node
`22.22.3`, and `npm pack` `11.5.1`. The only new export is
`./utilities/read-state`; no existing exports, declaration files or packed files
are removed. Declaration changes add read-state/retry APIs, upload appearance,
confirmation icon/input options, table selection helpers and Excel validation
helpers. The optional autocomplete blur event and optional paginator preserve
existing call sites. Authored-source changes correspond to the reviewed UI,
read-state, focus, date-control and notification changes since `v2.5`.

The snapshot must stay repository-owned and reviewed. The publisher still checks
retained tarball integrity, exact source SHA, peers, engines, dependencies and
strict consumer compilation independently; it never regenerates the snapshot.

## Release 2.5

The original 2.5 gate assumed that Angular 22 support was the only change since
2.4, requiring identical exports, declarations, packed paths and authored source.
Before tagging, PRs [33](https://github.com/sdcorejs/sdcorejs-angular/pull/33),
[34](https://github.com/sdcorejs/sdcorejs-angular/pull/34),
[35](https://github.com/sdcorejs/sdcorejs-angular/pull/35) and
[36](https://github.com/sdcorejs/sdcorejs-angular/pull/36) also added selectable
cards, mobile table cards, number paste normalization and local table sorting.
Exact equality to 2.4 therefore rejected the intended release.

`2.5.json` records SHA-256 fingerprints of both the published baseline and the
reviewed candidate for each Angular line. It was derived from the four retained
packages in the recorded Actions run at `reviewedSourceSha`, after inspecting
the export, declaration, inventory and source differences against npm 2.4.
The only new package entry point is `./components/card`. Additional declarations
cover cards, mobile table rendering and the local sort helper. The two removed
v19 selection-pipe declaration files were internal, absent from package exports;
their selection logic moved to shared helpers. Existing strict consumer fixtures
must still compile against every retained tarball.

The snapshot covers:

- `exports`: the complete package export map.
- `files`: all relative tarball file paths, sorted, without the `package/` prefix.
- `publicSurface`: the complete result of `readPublicSurface`, excluding only
  `version` and `frameworkMajor`. This includes every declaration and every
  authored source embedded in sourcemaps, with the reader's LF normalization.

`fingerprintReleaseValue` recursively sorts object keys, preserves array order,
serializes with `JSON.stringify`, and hashes the UTF-8 result. Both sides must
match their own recorded digest; the gate does not allow arbitrary additions or
changes to a listed component. Framework-specific source transformations are
already present in the per-line candidate snapshots.

Snapshots are loaded from this checkout, never from downloaded artifact metadata.
Unknown release suffixes retain the original exact-baseline checks. Changing a
snapshot requires inspecting the actual package differences and reviewing that
change with the release. Do not regenerate it automatically during CI or simply
replace a failing digest. Inspectable inputs can be recovered with `npm pack` for
the recorded baseline and the linked Actions artifacts (or a fresh build of the
recorded source using the locked toolchain).

Tarball SHA-256, npm integrity/shasum, extracted inventory, source commit binding,
dependency/peer/engine checks, strict consumer compilation and publication
transaction checks still run independently.
