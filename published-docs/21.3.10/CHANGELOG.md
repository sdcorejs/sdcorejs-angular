# @sdcorejs/angular 21.3.10

Release tag `v3.10`, published 2026-12-03.

Packages `19.3.10` · `20.3.10` · `21.3.10` · `22.3.10`, validated against `*.3.9`.

> [!IMPORTANT]
> **Before upgrading:** Update Inspector automation selectors and migrate local export integrations to the multi-step bundle.

**Highlights**

- SD AI Chat includes five layouts, three example profiles and a live Showcase demo at `/demo/ai-chat`.
- AutoID Inspector can pick elements on the page and export a multi-step QA bundle.

### Changed (BREAKING for consumers)

#### AutoID Inspector

- Local export now uses a multi-step bundle. Replace `copyJson()` and the individual download methods (`exportCsv()`, `exportJson()`, `exportMdPom()`, `exportMdTable()`) with `copyBundle(format)` or `exportBundle(format)`. Use `captureStep()` before either call to capture the current screen. JSON changes from `{ meta, elements }` to `{ version: 2, meta, steps }`. Read elements from `steps[].regions[].elements`.
- Remove `host` from `[config]` and `SD_AUTOID_INSPECTOR_CONFIGURATION`. The deprecated E2E and Robot context methods and types have been removed. Pass the local bundle to your app's test generator.
- Update panel automation selectors from `data-segment` to `data-view="list|export"`. Replace `setSegment('audit')` and `setSegment('elements')` with `openPanel()` to open the unified list. Use **Xuất cho AI** to open the export view or call the bundle methods to export from code.

  ```diff
  - inspector.exportJson();
  + inspector.captureStep();
  + inspector.exportBundle('json');
  ```

### Added

#### AI Chat

- Added `sd-ai-chat` with five layouts, pluggable streaming and upload adapters, and profile capabilities. Form proposals wait for explicit user approval and apply through the application's draft handlers.
  - Proposal actions align to the right and wrap on narrow layouts. The integration guide covers the adapter, capabilities and draft handlers.

#### AutoID Inspector

- The right-side panel scans the active tab, its tables, and open overlays. Use search, warnings, and **Select on page** to find locators. Turn on `includeShell` to scan app chrome or set `includeOverlays: false` to limit scans to the page.
- Capture multiple screens as steps, choose which groups to include, and preview and copy or download locally as Markdown, JSON, or CSV. Steps and requirements stay in the browser tab's session.

## Compare with the previous release

- Previous documented release: [21.3.9](https://sdcorejs.github.io/sdcorejs-angular/docs/21.3.9/index.json)
- Source diff: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.9...v3.10
