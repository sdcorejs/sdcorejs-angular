---
allowed_paths:
  - versions/v19/projects/sdcorejs-angular/components/preview/**
  - CHANGELOG.md
  - versions/v20/projects/sdcorejs-angular/components/preview/**
  - versions/v21/projects/sdcorejs-angular/components/preview/**
  - versions/v22/projects/sdcorejs-angular/components/preview/**
  - showcase/src/app/docs/generated/changelog.generated.ts
approval_source: delegated-session-scope
approved_at: '2026-12-14T08:43:34.432Z'
approved_by: null
approved_spec_hash: sha256:v1:9a9f8fa2851c626765f12b1f3b4974cc7a94bec0d6e847b20e203880cc540bdb
approved_spec_reference:
  approval_hash: sha256:v1:9a9f8fa2851c626765f12b1f3b4974cc7a94bec0d6e847b20e203880cc540bdb
  artifact_id: spec-ui-pdf-fit-width-toolbar-r1
  artifact_kind: spec
  repository_id: github.com/sdcorejs/sdcorejs-angular
  repository_relative_path: .sdcorejs/specs/angular/2026-12-14-12-41-pdf-fit-width-toolbar.md
  revision: 96672aaa2335a93602524d1371a243b5c0fd4cdc
artifact_id: architecture-ui-pdf-fit-width-toolbar-r1
artifact_kind: architecture
change_ref: ui-pdf-fit-width-toolbar
commit_policy: with-change
contract_id: ui-pdf-fit-width-toolbar
description: Fit-width PDF reading with responsive page controls
document_review_performed: false
instruction_reference: >-
  2026-12-14 PDF review follow-up authorizing the proposed defaults, toolbar repairs and tests in Core Legacy
  and in Core UI on reproduction.
name: pdf-fit-width-toolbar
owner: sdcorejs-architecture
owner_module_id: null
owner_repository_id: github.com/sdcorejs/sdcorejs-angular
owner_repository_role: library
parent_references:
  - approval_hash: sha256:v1:9a9f8fa2851c626765f12b1f3b4974cc7a94bec0d6e847b20e203880cc540bdb
    artifact_id: spec-ui-pdf-fit-width-toolbar-r1
    artifact_kind: spec
    repository_id: github.com/sdcorejs/sdcorejs-angular
    repository_relative_path: .sdcorejs/specs/angular/2026-12-14-12-41-pdf-fit-width-toolbar.md
    revision: 96672aaa2335a93602524d1371a243b5c0fd4cdc
parent_repository_id: null
profile_confidence: high
prohibited_paths:
  - package-lock.json
  - published-docs/**
  - published-pages/**
repository_relative_path: .sdcorejs/architecture/angular/2026-12-14-12-41-pdf-fit-width-toolbar.md
requirement_id: R-001
schema_version: 1
sourceDraftPath: .sdcorejs/docs/angular/2026-12-14-12-41-pdf-fit-width-toolbar-architecture.md
source_plan: none
source_revision: 96672aaa2335a93602524d1371a243b5c0fd4cdc
source_spec: .sdcorejs/specs/angular/2026-12-14-12-41-pdf-fit-width-toolbar.md
stack_profile: core-ui-angular
supersedes: null
target_root_kind: target-project
track: angular
approval_hash: sha256:v1:d48d5e0fb8d222d69bb83aaf573f94ecda0e41bfdd62227e636eff56a0861b81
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
