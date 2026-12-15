---
allowed_paths:
  - versions/v19/projects/sdcorejs-angular/components/preview/**
  - CHANGELOG.md
  - versions/v20/projects/sdcorejs-angular/components/preview/**
  - versions/v21/projects/sdcorejs-angular/components/preview/**
  - versions/v22/projects/sdcorejs-angular/components/preview/**
  - showcase/src/app/docs/generated/changelog.generated.ts
approval_source: delegated-session-scope
approved_architecture_hash: sha256:v1:d48d5e0fb8d222d69bb83aaf573f94ecda0e41bfdd62227e636eff56a0861b81
approved_architecture_reference:
  approval_hash: sha256:v1:d48d5e0fb8d222d69bb83aaf573f94ecda0e41bfdd62227e636eff56a0861b81
  artifact_id: architecture-ui-pdf-fit-width-toolbar-r1
  artifact_kind: architecture
  repository_id: github.com/sdcorejs/sdcorejs-angular
  repository_relative_path: .sdcorejs/architecture/angular/2026-12-14-12-41-pdf-fit-width-toolbar.md
  revision: 96672aaa2335a93602524d1371a243b5c0fd4cdc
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
artifact_id: plan-ui-pdf-fit-width-toolbar-r1
artifact_kind: plan
change_ref: ui-pdf-fit-width-toolbar
commit_policy: with-change
contract_id: ui-pdf-fit-width-toolbar
dependency_order:
  - TASK-001
  - TASK-002
  - TASK-003
description: Fit-width PDF reading with responsive page controls
document_review_performed: false
execution_host_repository_id: github.com/sdcorejs/sdcorejs-angular
gitlink_updates_in_scope: false
instruction_reference: >-
  2026-12-14 PDF review follow-up authorizing the proposed defaults, toolbar repairs and tests in Core Legacy
  and in Core UI on reproduction.
integration_owner_repository_id: github.com/sdcorejs/sdcorejs-angular
name: pdf-fit-width-toolbar
owner: sdcorejs-plan
owner_module_id: null
owner_repository_id: github.com/sdcorejs/sdcorejs-angular
owner_repository_role: library
parent_references:
  - approval_hash: sha256:v1:d48d5e0fb8d222d69bb83aaf573f94ecda0e41bfdd62227e636eff56a0861b81
    artifact_id: architecture-ui-pdf-fit-width-toolbar-r1
    artifact_kind: architecture
    repository_id: github.com/sdcorejs/sdcorejs-angular
    repository_relative_path: .sdcorejs/architecture/angular/2026-12-14-12-41-pdf-fit-width-toolbar.md
    revision: 96672aaa2335a93602524d1371a243b5c0fd4cdc
parent_repository_id: null
phase_count: 1
profile_confidence: high
prohibited_paths:
  - package-lock.json
  - published-docs/**
  - published-pages/**
repository_relative_path: .sdcorejs/plans/angular/2026-12-14-12-41-pdf-fit-width-toolbar.md
repository_revision_baseline:
  - repository_id: github.com/sdcorejs/sdcorejs-angular
    revision: 96672aaa2335a93602524d1371a243b5c0fd4cdc
requirement_id: R-001
schema_version: 1
sourceDraftPath: .sdcorejs/docs/angular/2026-12-14-12-41-pdf-fit-width-toolbar-plan.md
source_architecture: .sdcorejs/architecture/angular/2026-12-14-12-41-pdf-fit-width-toolbar.md
source_plan: none
source_revision: 96672aaa2335a93602524d1371a243b5c0fd4cdc
source_spec: .sdcorejs/specs/angular/2026-12-14-12-41-pdf-fit-width-toolbar.md
stack_profile: core-ui-angular
supersedes: null
target_root_kind: target-project
task_count: 3
track: angular
verification_strategy:
  commands_planned:
    - >-
      npm test -- sdcorejs-angular --watch=false --browsers=ChromeHeadless
      --include="projects/sdcorejs-angular/components/preview/src/preview-pdf/*.spec.ts"
    - npm run build
  package_manager: npm
approval_hash: sha256:v1:6a5397150c8db1d0e2bb20456c83e01f686e2d2de73bfe584957e7f62d61adb6
---
# Core UI PDF viewer — plan

1. Reproduce geometry and default regressions in the component suite with scale-aware fixtures.
2. Adjust the existing renderer, toolbar and responsive styles. Verify navigation, focus, resize and both viewing modes.
3. Update consumer documentation, run the PDF tests and build. Propagate the v19 source through the rollout script and check all four versions.

Work in versions/v19/projects/sdcorejs-angular/components/preview/src/preview-pdf. Verify against a generated multipage PDF in Chrome with and without a scrollbar gutter. Check width, fit, keyboard focus, wheel, zoom and last page before handoff.

```yaml
plan_context:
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
  tasks:
    - id: TASK-001
      goal: Reproduce geometry and default regressions in the component suite with scale-aware fixtures.
      requirement_refs:
        - R-001
      acceptance_criterion_refs:
        - AC-001
        - AC-002
        - AC-003
    - id: TASK-002
      goal: >-
        Adjust the existing renderer, toolbar and responsive styles. Verify navigation, focus, resize and both
        viewing modes.
      requirement_refs:
        - R-001
      acceptance_criterion_refs:
        - AC-001
        - AC-002
        - AC-003
    - id: TASK-003
      goal: >-
        Update consumer documentation, run the PDF tests and build. Propagate the v19 source through the
        rollout script and check all four versions.
      requirement_refs:
        - R-001
      acceptance_criterion_refs:
        - AC-001
        - AC-002
        - AC-003
  validation_map:
    - requirement_id: R-001
      acceptance_criterion_id: AC-001
      invariant_refs:
        - INV-001
      risk: layout
      boundary:
        kind: none
        approval_ref: D-001
        source_refs:
          - R-001
          - AC-001
          - AC-002
          - AC-003
          - INV-001
      authorization_boundary: false
      levels:
        - component
      case_ids:
        - case-pdf-defaults
      planned_command: >-
        npm test -- sdcorejs-angular --watch=false --browsers=ChromeHeadless
        --include="projects/sdcorejs-angular/components/preview/src/preview-pdf/*.spec.ts"
      command_source: package.json
      cwd: versions/v19
      evidence_class: UNIT
      automation: automated
      expected_proof: >-
        Use page-width and continuous scrolling by default. Honor explicit page-fit, single-page and numeric
        zoom settings.
      status: covered
      evidence_refs:
        - EVIDENCE-001
      rationale: null
      owner: null
      acknowledgement_required: false
      module_e2e: false
      module_id: null
      owner_repository_id: null
    - requirement_id: R-001
      acceptance_criterion_id: AC-002
      invariant_refs:
        - INV-001
      risk: layout
      boundary:
        kind: none
        approval_ref: D-001
        source_refs:
          - R-001
          - AC-001
          - AC-002
          - AC-003
          - INV-001
      authorization_boundary: false
      levels:
        - component
      case_ids:
        - case-pdf-fit
      planned_command: >-
        npm test -- sdcorejs-angular --watch=false --browsers=ChromeHeadless
        --include="projects/sdcorejs-angular/components/preview/src/preview-pdf/*.spec.ts"
      command_source: package.json
      cwd: versions/v19
      evidence_class: UNIT
      automation: automated
      expected_proof: >-
        Fit the content box and preserve page proportions when resizing, rotating or zooming. At fit width,
        allow vertical reading without sideways drift. At manual zoom both edges remain reachable.
      status: covered
      evidence_refs:
        - EVIDENCE-001
      rationale: null
      owner: null
      acknowledgement_required: false
      module_e2e: false
      module_id: null
      owner_repository_id: null
    - requirement_id: R-001
      acceptance_criterion_id: AC-003
      invariant_refs:
        - INV-001
      risk: layout
      boundary:
        kind: none
        approval_ref: D-001
        source_refs:
          - R-001
          - AC-001
          - AC-002
          - AC-003
          - INV-001
      authorization_boundary: false
      levels:
        - component
      case_ids:
        - case-pdf-toolbar
      planned_command: >-
        npm test -- sdcorejs-angular --watch=false --browsers=ChromeHeadless
        --include="projects/sdcorejs-angular/components/preview/src/preview-pdf/*.spec.ts"
      command_source: package.json
      cwd: versions/v19
      evidence_class: UNIT
      automation: automated
      expected_proof: >-
        Keep the page number, zoom controls, rotation and viewing modes accessible without scrolling the
        toolbar. Provide localized tooltips and names. Verify sidebar behavior at 320px, 640px, 768px and
        desktop width.
      status: covered
      evidence_refs:
        - EVIDENCE-001
      rationale: null
      owner: null
      acknowledgement_required: false
      module_e2e: false
      module_id: null
      owner_repository_id: null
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
    approved_artifact:
      metadata:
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
        artifact_id: ui-pdf-fit-width-toolbar-coverage
        artifact_kind: plan
        change_ref: ui-pdf-fit-width-toolbar
        commit_policy: with-change
        contract_id: decision-coverage:v1
        description: Fit-width PDF reading with responsive page controls
        document_review_performed: false
        instruction_reference: >-
          2026-12-14 PDF review follow-up authorizing the proposed defaults, toolbar repairs and tests in Core
          Legacy and in Core UI on reproduction.
        name: pdf-fit-width-toolbar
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
        repository_relative_path: .sdcorejs/plans/angular/2026-12-14-12-41-pdf-fit-width-toolbar.md
        requirement_id: R-001
        schema_version: 1
        source_plan: none
        source_revision: 96672aaa2335a93602524d1371a243b5c0fd4cdc
        source_spec: none
        stack_profile: core-ui-angular
        supersedes: null
        target_root_kind: target-project
        track: angular
        approval_hash: sha256:v1:c64c4a316094890264e2676d30aa908e63190ae577749b804349e522e58c155f
      body: >
        {"history":[{"active":[{"id":"R-001","type":"requirement"},{"id":"AC-001","type":"acceptance-criterion"},{"id":"AC-002","type":"acceptance-criterion"},{"id":"AC-003","type":"acceptance-criterion"},{"id":"D-001","type":"decision"},{"id":"INV-001","type":"invariant"}],"revision":1,"tombstones":[]}],"records":[{"id":"R-001","owner_module_id":null,"owner_repository_id":"github.com/sdcorejs/sdcorejs-angular","source":"explicit-user","statement":"Read
        a PDF at the available width and scroll through pages without extraneous
        scrollbars.","status":"active","task_refs":["TASK-001","TASK-002","TASK-003"],"type":"requirement"},{"behavior":"Use
        page-width and continuous scrolling by default. Honor explicit page-fit, single-page and numeric zoom
        settings.","blocking":true,"expected_result":"Use page-width and continuous scrolling by default.
        Honor explicit page-fit, single-page and numeric zoom
        settings.","id":"AC-001","requirement_refs":["R-001"],"statement":"Use page-width and continuous
        scrolling by default. Honor explicit page-fit, single-page and numeric zoom
        settings.","task_refs":["TASK-001","TASK-002","TASK-003"],"type":"acceptance-criterion","verification_kind":"automated"},{"behavior":"Fit
        the content box and preserve page proportions when resizing, rotating or zooming. At fit width, allow
        vertical reading without sideways drift. At manual zoom both edges remain
        reachable.","blocking":true,"expected_result":"Fit the content box and preserve page proportions when
        resizing, rotating or zooming. At fit width, allow vertical reading without sideways drift. At manual
        zoom both edges remain reachable.","id":"AC-002","requirement_refs":["R-001"],"statement":"Fit the
        content box and preserve page proportions when resizing, rotating or zooming. At fit width, allow
        vertical reading without sideways drift. At manual zoom both edges remain
        reachable.","task_refs":["TASK-001","TASK-002","TASK-003"],"type":"acceptance-criterion","verification_kind":"automated"},{"behavior":"Keep
        the page number, zoom controls, rotation and viewing modes accessible without scrolling the toolbar.
        Provide localized tooltips and names. Verify sidebar behavior at 320px, 640px, 768px and desktop
        width.","blocking":true,"expected_result":"Keep the page number, zoom controls, rotation and viewing
        modes accessible without scrolling the toolbar. Provide localized tooltips and names. Verify sidebar
        behavior at 320px, 640px, 768px and desktop
        width.","id":"AC-003","requirement_refs":["R-001"],"statement":"Keep the page number, zoom controls,
        rotation and viewing modes accessible without scrolling the toolbar. Provide localized tooltips and
        names. Verify sidebar behavior at 320px, 640px, 768px and desktop
        width.","task_refs":["TASK-001","TASK-002","TASK-003"],"type":"acceptance-criterion","verification_kind":"automated"},{"blocking":true,"convention_impact":{"candidate":false,"category":null},"downstream_refs":["R-001","AC-001","AC-002","AC-003","INV-001"],"id":"D-001","owner_repository_id":"github.com/sdcorejs/sdcorejs-angular","question":"How
        should the viewer start?","rationale":"The requested reading mode is already supported by both
        inputs.","revisit_condition":null,"scope":"public-contract","selected_value":"page-width and
        continuous","source":"explicit-user","statement":"Keep viewer configuration local to the existing
        component.","status":"approved","supersedes":null,"task_refs":["TASK-001","TASK-002","TASK-003"],"type":"decision","validation_boundary":{"kind":"none","source_refs":["R-001","AC-001","AC-002","AC-003","INV-001"]}},{"evidence_refs":["EVIDENCE-001"],"id":"INV-001","protected_refs":["R-001","AC-001","AC-002","AC-003"],"statement":"Explicit
        modes, toolbar actions and existing event names remain
        available.","task_refs":["TASK-001","TASK-002","TASK-003"],"type":"invariant"}],"revision":1,"schema_version":1}
```
