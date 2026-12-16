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
artifact_id: spec-ui-pdf-fit-width-toolbar-r1
artifact_kind: spec
change_ref: ui-pdf-fit-width-toolbar
commit_policy: with-change
contract_id: ui-pdf-fit-width-toolbar
description: Fit-width PDF reading with responsive page controls
document_review_performed: false
instruction_reference: >-
  2026-12-14 PDF review follow-up authorizing the proposed defaults, toolbar repairs and tests in Core Legacy
  and in Core UI on reproduction.
name: pdf-fit-width-toolbar
owner: sdcorejs-spec
owner_module_id: null
owner_repository_id: github.com/sdcorejs/sdcorejs-angular
owner_repository_role: library
parent_references: []
parent_repository_id: null
profile_confidence: high
prohibited_paths:
  - package-lock.json
  - published-docs/**
  - published-pages/**
repository_relative_path: .sdcorejs/specs/angular/2026-12-14-12-41-pdf-fit-width-toolbar.md
requirement_id: R-001
schema_version: 1
sourceDraftPath: .sdcorejs/docs/angular/2026-12-14-12-41-pdf-fit-width-toolbar-spec.md
source_plan: none
source_revision: 96672aaa2335a93602524d1371a243b5c0fd4cdc
source_spec: none
stack_profile: core-ui-angular
supersedes: null
target_root_kind: target-project
track: angular
approval_hash: sha256:v1:9a9f8fa2851c626765f12b1f3b4974cc7a94bec0d6e847b20e203880cc540bdb
---
# Core UI PDF viewer — spec

At 768px with thumbnails, controls overflow by 239px. At 200% the canvas gets taller but stays constrained horizontally.

## Acceptance criteria

AC-001 — Use page-width and continuous scrolling by default. Honor explicit page-fit, single-page and numeric zoom settings.

AC-002 — Fit the content box and preserve page proportions when resizing, rotating or zooming. At fit width, allow vertical reading without sideways drift. At manual zoom both edges remain reachable.

AC-003 — Keep the page number, zoom controls, rotation and viewing modes accessible without scrolling the toolbar. Provide localized tooltips and names. Verify sidebar behavior at 320px, 640px, 768px and desktop width.

## Scope

The change stays in versions/v19/projects/sdcorejs-angular/components/preview and its tests and documentation. Release, portal changes and dependency updates are excluded.

```yaml
spec_context:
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
  decision_coverage:
    schema_version: 1
    revision: 1
    records:
      - type: requirement
        id: R-001
        statement: Read a PDF at the available width and scroll through pages without extraneous scrollbars.
        source: explicit-user
        status: active
        owner_repository_id: github.com/sdcorejs/sdcorejs-angular
        owner_module_id: null
        task_refs:
          - TASK-001
          - TASK-002
          - TASK-003
      - type: acceptance-criterion
        id: AC-001
        statement: >-
          Use page-width and continuous scrolling by default. Honor explicit page-fit, single-page and numeric
          zoom settings.
        behavior: >-
          Use page-width and continuous scrolling by default. Honor explicit page-fit, single-page and numeric
          zoom settings.
        expected_result: >-
          Use page-width and continuous scrolling by default. Honor explicit page-fit, single-page and numeric
          zoom settings.
        verification_kind: automated
        blocking: true
        requirement_refs:
          - R-001
        task_refs:
          - TASK-001
          - TASK-002
          - TASK-003
      - type: acceptance-criterion
        id: AC-002
        statement: >-
          Fit the content box and preserve page proportions when resizing, rotating or zooming. At fit width,
          allow vertical reading without sideways drift. At manual zoom both edges remain reachable.
        behavior: >-
          Fit the content box and preserve page proportions when resizing, rotating or zooming. At fit width,
          allow vertical reading without sideways drift. At manual zoom both edges remain reachable.
        expected_result: >-
          Fit the content box and preserve page proportions when resizing, rotating or zooming. At fit width,
          allow vertical reading without sideways drift. At manual zoom both edges remain reachable.
        verification_kind: automated
        blocking: true
        requirement_refs:
          - R-001
        task_refs:
          - TASK-001
          - TASK-002
          - TASK-003
      - type: acceptance-criterion
        id: AC-003
        statement: >-
          Keep the page number, zoom controls, rotation and viewing modes accessible without scrolling the
          toolbar. Provide localized tooltips and names. Verify sidebar behavior at 320px, 640px, 768px and
          desktop width.
        behavior: >-
          Keep the page number, zoom controls, rotation and viewing modes accessible without scrolling the
          toolbar. Provide localized tooltips and names. Verify sidebar behavior at 320px, 640px, 768px and
          desktop width.
        expected_result: >-
          Keep the page number, zoom controls, rotation and viewing modes accessible without scrolling the
          toolbar. Provide localized tooltips and names. Verify sidebar behavior at 320px, 640px, 768px and
          desktop width.
        verification_kind: automated
        blocking: true
        requirement_refs:
          - R-001
        task_refs:
          - TASK-001
          - TASK-002
          - TASK-003
      - id: D-001
        type: decision
        statement: Keep viewer configuration local to the existing component.
        question: How should the viewer start?
        selected_value: page-width and continuous
        source: explicit-user
        status: approved
        blocking: true
        scope: public-contract
        owner_repository_id: github.com/sdcorejs/sdcorejs-angular
        rationale: The requested reading mode is already supported by both inputs.
        supersedes: null
        revisit_condition: null
        convention_impact:
          candidate: false
          category: null
        downstream_refs:
          - R-001
          - AC-001
          - AC-002
          - AC-003
          - INV-001
        task_refs:
          - TASK-001
          - TASK-002
          - TASK-003
        validation_boundary:
          kind: none
          source_refs:
            - R-001
            - AC-001
            - AC-002
            - AC-003
            - INV-001
      - id: INV-001
        type: invariant
        statement: Explicit modes, toolbar actions and existing event names remain available.
        protected_refs:
          - R-001
          - AC-001
          - AC-002
          - AC-003
        task_refs:
          - TASK-001
          - TASK-002
          - TASK-003
        evidence_refs:
          - EVIDENCE-001
    history:
      - revision: 1
        active:
          - id: R-001
            type: requirement
          - id: AC-001
            type: acceptance-criterion
          - id: AC-002
            type: acceptance-criterion
          - id: AC-003
            type: acceptance-criterion
          - id: D-001
            type: decision
          - id: INV-001
            type: invariant
        tombstones: []
```
