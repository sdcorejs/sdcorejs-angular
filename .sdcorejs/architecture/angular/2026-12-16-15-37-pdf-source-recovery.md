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
approved_spec_hash: sha256:v1:becf31852a5a0e3c127023e0d5c79bd53201b40162f80a49084ce54c25b40108
approved_spec_reference:
  approval_hash: sha256:v1:becf31852a5a0e3c127023e0d5c79bd53201b40162f80a49084ce54c25b40108
  artifact_id: spec-ui-pdf-source-recovery-r1
  artifact_kind: spec
  repository_id: github.com/sdcorejs/sdcorejs-angular
  repository_relative_path: .sdcorejs/specs/angular/2026-12-16-15-37-pdf-source-recovery.md
  revision: 4aa403a16790db3d544f3b005d49a7f01788a25b
artifact_id: architecture-ui-pdf-source-recovery-r1
artifact_kind: architecture
change_ref: ui-pdf-source-recovery
commit_policy: with-change
contract_id: ui-pdf-source-recovery
description: Renew signed PDF sources through a single source input
document_review_performed: false
execution_host_repository_id: github.com/sdcorejs/sdcorejs-angular
instruction_reference: 2026-12-16 user reply delegating spec, architecture, plan and implementation to both Core libraries, explicitly excluding array results.
integration_owner_repository_id: github.com/sdcorejs/sdcorejs-angular
name: pdf-source-recovery
owner: sdcorejs-architecture
owner_module_id: null
owner_repository_id: github.com/sdcorejs/sdcorejs-angular
owner_repository_role: library
parent_references:
  - approval_hash: sha256:v1:becf31852a5a0e3c127023e0d5c79bd53201b40162f80a49084ce54c25b40108
    artifact_id: spec-ui-pdf-source-recovery-r1
    artifact_kind: spec
    repository_id: github.com/sdcorejs/sdcorejs-angular
    revision: 4aa403a16790db3d544f3b005d49a7f01788a25b
parent_repository_id: null
prohibited_paths:
  - package-lock.json
  - published-docs/**
  - published-pages/**
repository_relative_path: .sdcorejs/architecture/angular/2026-12-16-15-37-pdf-source-recovery.md
requirement_id: R-001
schema_version: 1
sourceDraftPath: .sdcorejs/docs/angular/2026-12-16-15-37-pdf-source-recovery-architecture.md
source_plan: none
source_revision: 4aa403a16790db3d544f3b005d49a7f01788a25b
source_spec: .sdcorejs/specs/angular/2026-12-16-15-37-pdf-source-recovery.md
stack_profile: core-ui-angular
supersedes: null
target_root_kind: target-project
track: angular
approval_hash: sha256:v1:b82c2d48d2dadbbdf20167b8f24a1ad13474bced818ca6cb5001f67d5b8d2f38
---
# Core UI PDF source recovery — architecture

Keep the single source binding. Consumers select the file by stable identity and own the signing service.

## Loading and rendering

Observe Angular signals in the existing effect. Run the provider outside dependency tracking and take one observable emission. Cancel a superseded subscription and ignore old promises. Share one retry budget across PDF.js loading and visible page rendering. A success on the requested page ends recovery. User retry starts a fresh cycle. Static sources continue to load directly. Keep one resolved source for opening and downloading.

## Failure handling

Only the active document owns a load, its resolved URL and its recovery budget. No implicit selection from arrays. A transient network failure may trigger two automatic attempts. Do not replay a password or invalid file failure. Present localized status without raw links or provider errors.

```yaml
architecture_context:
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
  schema_version: 1
  source: sdcorejs-architecture
  requirement_id: R-001
  approved_spec_reference:
    repository_id: github.com/sdcorejs/sdcorejs-angular
    artifact_id: spec-ui-pdf-source-recovery-r1
    artifact_kind: spec
    revision: 4aa403a16790db3d544f3b005d49a7f01788a25b
    approval_hash: sha256:v1:becf31852a5a0e3c127023e0d5c79bd53201b40162f80a49084ce54c25b40108
  owner_module_id: null
  execution_host_repository_id: github.com/sdcorejs/sdcorejs-angular
  integration_owner_repository_id: github.com/sdcorejs/sdcorejs-angular
  trigger:
    required: true
    signals:
      - public-api-contract
    rationale: The public Angular input accepts new source producers while preserving the existing file types.
  invariants:
    - id: INV-001
      statement: Only the active document owns a load, its resolved URL and its recovery budget. No implicit selection from arrays.
      scope: public-contract
      owner: github.com/sdcorejs/sdcorejs-angular
      rationale: Keep the single source binding. Consumers select the file by stable identity and own the signing service.
      verification_method: Simulate rejected loads and delayed observable emissions in Chrome.
      requirement_refs:
        - R-001
      decision_refs:
        - D-001
  boundaries:
    - id: BOUNDARY-001
      statement: Keep the single source binding. Consumers select the file by stable identity and own the signing service.
      owner: github.com/sdcorejs/sdcorejs-angular
      invariant_refs:
        - INV-001
  dependency_directions:
    - from: SdPreviewPdf
      to: PdfSourceResolver
      rationale: Consumer owns the remote file API.
      invariant_refs:
        - INV-001
  data_state_owners:
    - subject: Current load and retry budget
      owner_repository_id: github.com/sdcorejs/sdcorejs-angular
      owner_module_id: null
      invariant_refs:
        - INV-001
  public_contracts:
    - id: CONTRACT-001
      kind: api
      owner: github.com/sdcorejs/sdcorejs-angular
      compatibility: preserve
      migration: not-required
      invariant_refs:
        - INV-001
  security_trust_boundaries:
    - id: TRUST-001
      statement: Do not display provider errors or signed URLs. The consumer retains authority to sign one file.
      owner: github.com/sdcorejs/sdcorejs-angular
      invariant_refs:
        - INV-001
  cross_repository_integration: []
  adopted_decision_refs:
    - D-001
  deferred_decision_refs: []
  assumption_refs: []
  validation_obligations:
    - id: VAL-001
      expected_proof: Accept existing sources, a reactive Signal or a callback returning one source synchronously, by Promise or via the first Observable emission. Reject arrays and never pick an item implicitly. For a failed link, invoke the provider at most two more times. Recover visible page reads after expiry, keep page and zoom, ignore stale results, cancel subscriptions and preserve password and invalid file failures. Show progress during recovery and a compact, translated error with an accessible manual retry after exhaustion. Do not offer an expired link as a fallback.
      owner: github.com/sdcorejs/sdcorejs-angular
      invariant_refs:
        - INV-001
      acceptance_criterion_refs:
        - AC-001
        - AC-002
        - AC-003
  change_control:
    revision: 1
    supersedes: null
  profile_sections:
    agent_architecture_ref: null
    frontend_architecture_ref:
      reference: plan_context.frontend_architecture
      conformance_invariant_refs:
        - INV-001
```
