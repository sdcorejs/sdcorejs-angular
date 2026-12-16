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
approved_at: 2026-12-16T08:39:54.937Z
approved_by: null
artifact_id: spec-ui-pdf-source-recovery-r1
artifact_kind: spec
change_ref: ui-pdf-source-recovery
commit_policy: with-change
contract_id: ui-pdf-source-recovery
description: Renew signed PDF sources through a single source input
document_review_performed: false
execution_host_repository_id: github.com/sdcorejs/sdcorejs-angular
instruction_reference: 2026-12-16 user reply delegating spec, architecture, plan and implementation to both Core libraries, explicitly excluding array results.
integration_owner_repository_id: github.com/sdcorejs/sdcorejs-angular
name: pdf-source-recovery
owner: sdcorejs-spec
owner_module_id: null
owner_repository_id: github.com/sdcorejs/sdcorejs-angular
owner_repository_role: library
parent_references: []
parent_repository_id: null
prohibited_paths:
  - package-lock.json
  - published-docs/**
  - published-pages/**
repository_relative_path: .sdcorejs/specs/angular/2026-12-16-15-37-pdf-source-recovery.md
requirement_id: R-001
schema_version: 1
sourceDraftPath: .sdcorejs/docs/angular/2026-12-16-15-37-pdf-source-recovery-spec.md
source_plan: none
source_revision: 4aa403a16790db3d544f3b005d49a7f01788a25b
source_spec: none
stack_profile: core-ui-angular
supersedes: null
target_root_kind: target-project
track: angular
approval_hash: sha256:v1:becf31852a5a0e3c127023e0d5c79bd53201b40162f80a49084ce54c25b40108
approved_spec_hash: sha256:v1:becf31852a5a0e3c127023e0d5c79bd53201b40162f80a49084ce54c25b40108
---
# Core UI PDF source recovery — spec

Allow SdPreviewPdf to renew one expired source without losing the selected document or the reading position.

The same signed URL produced HTTP 403 twice on manual retry in Chrome. A new URL loaded the sample document. The existing 320 px stage overflowed by 33 px.

## Acceptance

AC-001 — Accept existing sources, a reactive Signal or a callback returning one source synchronously, by Promise or via the first Observable emission. Reject arrays and never pick an item implicitly.

AC-002 — For a failed link, invoke the provider at most two more times. Recover visible page reads after expiry, keep page and zoom, ignore stale results, cancel subscriptions and preserve password and invalid file failures.

AC-003 — Show progress during recovery and a compact, translated error with an accessible manual retry after exhaustion. Do not offer an expired link as a fallback.

## Scope

Keep the single source binding. Consumers select the file by stable identity and own the signing service. Existing URL, data, Blob and File inputs remain supported. No portal changes, new dependencies, publishing or credential storage.

```yaml
spec_context:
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
```
