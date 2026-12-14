---
artifact_kind: execution-doc
change_ref: ui-pdf-fit-width-toolbar
owner: sdcorejs-architecture
source_spec: .sdcorejs/specs/angular/2026-12-14-12-41-pdf-fit-width-toolbar.md
source_plan: none
commit_policy: with-change
---
# Core UI PDF viewer — architecture

## D-001 — Viewer defaults

Keep document loading, virtual pages, page events and explicit input types unchanged. Set initialZoom to page-width and scrollMode to continuous. Read available geometry inside the stage after scrollbars and padding. Allow deliberate zoom overflow. Keep control groups together on narrow screens.

## Compatibility

Consumers can restore the old view using initialZoom="page-fit" scrollMode="page". No new dependency, data model or external interface is needed.

```yaml
architecture_context:
  track: angular
  stack_profile: core-ui-angular
  contract_id: ui-pdf-fit-width-toolbar
  owner_repository_id: github.com/sdcorejs/sdcorejs-angular
  architecture_gate:
    valid: true
    required: true
    status: required
    signals:
      - public-api-contract
    bypass: null
    rationale: Only the default values of two existing viewer inputs change. Explicit values keep their meaning.
    blockers: []
    blocker_messages: []
  decision: D-001
  component: SdPreviewPdf
  compatibility: To retain previous defaults, set initialZoom="page-fit" scrollMode="page".
```
