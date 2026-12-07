# Issue 186 evidence (INT-V-01)

Showcase dev server (`npm run start`) on the integration branch, library built from `versions/v19` and copied with `npm run link:library`. Chromium from Playwright, time zone Asia/Bangkok.

All pages use the showcase sample data and its fake adapters (map, QR encoder, print). No real service, scanner, printer or map provider is called.

## Pages

Route `/v/latest/<category>/<slug>/examples`, viewport screenshot (not full page).

| Page | 1440 light | 1440 dark | 390 light |
| --- | --- | --- | --- |
| Barcode | `barcode-1440-light.png` | `barcode-1440-dark.png` | `barcode-390-light.png` |
| Data State | `data-state-1440-light.png` | `data-state-1440-dark.png` | `data-state-390-light.png` |
| Dispatch Board | `dispatch-board-1440-light.png` | `dispatch-board-1440-dark.png` | `dispatch-board-390-light.png` |
| Map Panel | `map-panel-1440-light.png` | `map-panel-1440-dark.png` | `map-panel-390-light.png` |
| Print Sheet | `print-sheet-1440-light.png` | `print-sheet-1440-dark.png` | `print-sheet-390-light.png` |
| Scan Input | `scan-input-1440-light.png` | `scan-input-1440-dark.png` | `scan-input-390-light.png` |
| View Tabs | `view-tabs-1440-light.png` | `view-tabs-1440-dark.png` | `view-tabs-390-light.png` |

The theme is set through `localStorage['sdcorejs.docs.theme']` before load; each shot checks `data-sd-theme` on `<html>`.

## Nav

- `nav-components-1440-light.png`: the Components group (54 pages) with Barcode, Data State, Dispatch Board, Map Panel, Print Sheet and View Tabs.
- `nav-forms-1440-light.png`: the Forms group (24 pages) with Scan Input.

## Checks

- `overflow.json`: `scrollWidth` and `clientWidth` of `<html>` for every shot. All 21 have `scrollWidth ≤ clientWidth`, including the seven 390 px shots.
- `console-errors.json`: console errors seen while taking the shots. The only error is `Failed to load resource: 404`, for `/docs/versions.json`. That file is assembled by the Pages deploy and is not served by the dev server; an existing page (`components/button`) shows the same two 404s. No error comes from the new components.
