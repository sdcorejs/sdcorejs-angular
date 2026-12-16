---
allowed_paths:
  - versions/v19/projects/sdcorejs-angular/components/preview/**
  - versions/v19/projects/sdcorejs-angular/i18n/src/*.ts
  - versions/v20/projects/sdcorejs-angular/components/preview/**
  - versions/v20/projects/sdcorejs-angular/i18n/src/*.ts
  - versions/v21/projects/sdcorejs-angular/components/preview/**
  - versions/v21/projects/sdcorejs-angular/i18n/src/*.ts
  - versions/v22/projects/sdcorejs-angular/components/preview/**
  - versions/v22/projects/sdcorejs-angular/i18n/src/*.ts
  - showcase/src/app/docs/generated/changelog.generated.ts
  - CHANGELOG.md
approval_source: delegated-session-scope
approved_architecture_hash: sha256:v1:b82c2d48d2dadbbdf20167b8f24a1ad13474bced818ca6cb5001f67d5b8d2f38
approved_architecture_reference:
  approval_hash: sha256:v1:b82c2d48d2dadbbdf20167b8f24a1ad13474bced818ca6cb5001f67d5b8d2f38
  artifact_id: architecture-ui-pdf-source-recovery-r1
  artifact_kind: architecture
  repository_id: github.com/sdcorejs/sdcorejs-angular
  repository_relative_path: .sdcorejs/architecture/angular/2026-12-16-15-37-pdf-source-recovery.md
  revision: 4aa403a16790db3d544f3b005d49a7f01788a25b
approved_at: 2026-12-16T08:39:54.937Z
approved_by: null
approved_spec_hash: sha256:v1:becf31852a5a0e3c127023e0d5c79bd53201b40162f80a49084ce54c25b40108
approved_spec_reference:
  approval_hash: sha256:v1:becf31852a5a0e3c127023e0d5c79bd53201b40162f80a49084ce54c25b40108
  artifact_id: spec-ui-pdf-source-recovery-r1
  artifact_kind: spec
  repository_id: github.com/sdcorejs/sdcorejs-angular
  repository_relative_path: .sdcorejs/specs/angular/2026-12-16-15-37-pdf-source-recovery.md
  revision: 4aa403a16790db3d544f3b005d49a7f01788a25b
artifact_id: plan-ui-pdf-source-recovery-r1
artifact_kind: plan
change_control:
  change_reason: null
  revision: 1
  supersedes: null
change_ref: ui-pdf-source-recovery
commit_policy: with-change
contract_id: ui-pdf-source-recovery
dependency_changes:
  approval_required: false
  required: false
dependency_order:
  - TASK-001
  - TASK-002
  - TASK-003
description: Renew signed PDF sources through a single source input
document_review_performed: false
env_changes:
  approval_required: false
  required: false
execution_host_repository_id: github.com/sdcorejs/sdcorejs-angular
gitlink_updates_in_scope: false
instruction_reference: 2026-12-16 user reply delegating spec, architecture, plan and implementation to both Core libraries, explicitly excluding array results.
integration_owner_repository_id: github.com/sdcorejs/sdcorejs-angular
migration_changes:
  approval_required: false
  required: false
name: pdf-source-recovery
owner: sdcorejs-plan
owner_module_id: null
owner_repository_id: github.com/sdcorejs/sdcorejs-angular
owner_repository_role: library
parent_references:
  - approval_hash: sha256:v1:b82c2d48d2dadbbdf20167b8f24a1ad13474bced818ca6cb5001f67d5b8d2f38
    artifact_id: architecture-ui-pdf-source-recovery-r1
    artifact_kind: architecture
    repository_id: github.com/sdcorejs/sdcorejs-angular
    revision: 4aa403a16790db3d544f3b005d49a7f01788a25b
parent_repository_id: null
phase_count: 1
prohibited_paths:
  - package-lock.json
  - published-docs/**
  - published-pages/**
repository_relative_path: .sdcorejs/plans/angular/2026-12-16-15-37-pdf-source-recovery.md
repository_revision_baseline:
  - repository_id: github.com/sdcorejs/sdcorejs-angular
    revision: 4aa403a16790db3d544f3b005d49a7f01788a25b
requirement_id: R-001
schema_version: 1
sourceDraftPath: .sdcorejs/docs/angular/2026-12-16-15-37-pdf-source-recovery-plan.md
sourceSpecPath: .sdcorejs/specs/angular/2026-12-16-15-37-pdf-source-recovery.md
source_architecture: .sdcorejs/architecture/angular/2026-12-16-15-37-pdf-source-recovery.md
source_plan: none
source_revision: 4aa403a16790db3d544f3b005d49a7f01788a25b
source_spec: .sdcorejs/specs/angular/2026-12-16-15-37-pdf-source-recovery.md
stack_profile: core-ui-angular
supersedes: null
target_root_kind: target-project
task_count: 3
track: angular
verification_strategy:
  commands_planned:
    - npm test -- sdcorejs-angular --watch=false --browsers=ChromeHeadless --include="projects/sdcorejs-angular/components/preview/src/preview-pdf/*.spec.ts"
    - npm run build
    - npm run check:sync
  package_manager: npm
approval_hash: sha256:v1:08329990ee45a37286490a9363772637aa29aa17f20cff87f5157580860ce451
approved_plan_hash: sha256:v1:08329990ee45a37286490a9363772637aa29aa17f20cff87f5157580860ce451
---
# Core UI PDF source recovery — plan

## Tasks

1. Cover the source contract, cancellation, retries and error actions in the PDF specs.
2. Implement resolving, recovery, single and continuous rendering, responsive status markup, five locales and safe actions.
3. Document the API, verify the package and exercise the browser against expired URLs. Synchronize Angular 19 through 22.

## Scope and verification

Work under versions/v19/projects/sdcorejs-angular/components/preview, the adjacent i18n dictionaries and package changelog. Maintain the previous PDF search edits. Check the no-array type boundary and runtime handling, replaced sources, cancellation, concurrent page failures, retry limits and keyboard access. Exercise HTTP 403 then a working URL against the built package. Check a 320 px stage and desktop. No git or release operations.

```yaml
plan_context:
  track: angular
  stack_profile: core-ui-angular
  contract_id: ui-pdf-source-recovery
  owner_repository_id: github.com/sdcorejs/sdcorejs-angular
  architecture_gate:
    valid: true
    required: true
    status: required
    signals:
      - public-api-contract
    bypass: null
    rationale: The public Angular input accepts new source producers while preserving the existing file types.
    blockers: []
    blocker_messages: []
  tasks:
    - id: TASK-001
      goal: Cover the source contract, cancellation, retries and error actions in the PDF specs.
      requirement_refs:
        - R-001
      acceptance_criterion_refs:
        - AC-001
        - AC-002
        - AC-003
    - id: TASK-002
      goal: Implement resolving, recovery, single and continuous rendering, responsive status markup, five locales and safe actions.
      requirement_refs:
        - R-001
      acceptance_criterion_refs:
        - AC-001
        - AC-002
        - AC-003
    - id: TASK-003
      goal: Document the API, verify the package and exercise the browser against expired URLs. Synchronize Angular 19 through 22.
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
      risk: contract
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
        - case-single-source
      planned_command: npm test -- sdcorejs-angular --watch=false --browsers=ChromeHeadless --include="projects/sdcorejs-angular/components/preview/src/preview-pdf/*.spec.ts"
      command_source: package.json
      cwd: versions/v19
      evidence_class: UNIT
      automation: automated
      expected_proof: Accept existing sources, a reactive Signal or a callback returning one source synchronously, by Promise or via the first Observable emission. Reject arrays and never pick an item implicitly.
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
      risk: recovery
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
        - case-bounded-recovery
      planned_command: npm test -- sdcorejs-angular --watch=false --browsers=ChromeHeadless --include="projects/sdcorejs-angular/components/preview/src/preview-pdf/*.spec.ts"
      command_source: package.json
      cwd: versions/v19
      evidence_class: UNIT
      automation: automated
      expected_proof: For a failed link, invoke the provider at most two more times. Recover visible page reads after expiry, keep page and zoom, ignore stale results, cancel subscriptions and preserve password and invalid file failures.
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
        - case-recovery-ui
      planned_command: npm test -- sdcorejs-angular --watch=false --browsers=ChromeHeadless --include="projects/sdcorejs-angular/components/preview/src/preview-pdf/*.spec.ts"
      command_source: package.json
      cwd: versions/v19
      evidence_class: UNIT
      automation: automated
      expected_proof: Show progress during recovery and a compact, translated error with an accessible manual retry after exhaustion. Do not offer an expired link as a fallback.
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
        statement: Allow SdPreviewPdf to renew one expired source without losing the selected document or the reading position.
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
        statement: Accept existing sources, a reactive Signal or a callback returning one source synchronously, by Promise or via the first Observable emission. Reject arrays and never pick an item implicitly.
        behavior: Accept existing sources, a reactive Signal or a callback returning one source synchronously, by Promise or via the first Observable emission. Reject arrays and never pick an item implicitly.
        expected_result: Accept existing sources, a reactive Signal or a callback returning one source synchronously, by Promise or via the first Observable emission. Reject arrays and never pick an item implicitly.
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
        statement: For a failed link, invoke the provider at most two more times. Recover visible page reads after expiry, keep page and zoom, ignore stale results, cancel subscriptions and preserve password and invalid file failures.
        behavior: For a failed link, invoke the provider at most two more times. Recover visible page reads after expiry, keep page and zoom, ignore stale results, cancel subscriptions and preserve password and invalid file failures.
        expected_result: For a failed link, invoke the provider at most two more times. Recover visible page reads after expiry, keep page and zoom, ignore stale results, cancel subscriptions and preserve password and invalid file failures.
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
        statement: Show progress during recovery and a compact, translated error with an accessible manual retry after exhaustion. Do not offer an expired link as a fallback.
        behavior: Show progress during recovery and a compact, translated error with an accessible manual retry after exhaustion. Do not offer an expired link as a fallback.
        expected_result: Show progress during recovery and a compact, translated error with an accessible manual retry after exhaustion. Do not offer an expired link as a fallback.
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
        statement: Keep the single source binding. Consumers select the file by stable identity and own the signing service.
        question: Who renews the file URL?
        selected_value: Single source or source provider
        source: explicit-user
        status: approved
        blocking: true
        scope: public-contract
        owner_repository_id: github.com/sdcorejs/sdcorejs-angular
        rationale: The consumer knows the file identity. The viewer knows when a page request fails.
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
        statement: Only the active document owns a load, its resolved URL and its recovery budget. No implicit selection from arrays.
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
  frontend_architecture:
    required: true
    component: SdPreviewPdf
    conformance_invariant_refs:
      - INV-001
    state_owner: github.com/sdcorejs/sdcorejs-angular
    source_contract: Keep the single source binding. Consumers select the file by stable identity and own the signing service.
```
