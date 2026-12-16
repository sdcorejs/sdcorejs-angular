---
artifact_kind: plan-draft
name: pdf-source-recovery
track: angular
change_ref: ui-pdf-source-recovery
owner: sdcorejs-plan
commit_policy: with-change
source_revision: 4aa403a16790db3d544f3b005d49a7f01788a25b
owner_repository_id: github.com/sdcorejs/sdcorejs-angular
repository_relative_path: .sdcorejs/docs/angular/2026-12-16-15-37-pdf-source-recovery-plan.md
source_spec: .sdcorejs/specs/angular/2026-12-16-15-37-pdf-source-recovery.md
source_plan: none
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
