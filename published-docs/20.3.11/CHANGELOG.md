# @sdcorejs/angular 20.3.11

Release tag `v3.11`, published 2026-12-03.

Packages `19.3.11` · `20.3.11` · `21.3.11` · `22.3.11`, validated against `*.3.10`.

> [!IMPORTANT]
> **Before upgrading**, migrate the AutoID Inspector input and update callers that consume mention results directly or exhaustively switch on chat events and parts.

### Changed (BREAKING for consumers)

#### AutoID Inspector

- Replace the `enabled` input with `disabled` (default `false`). Omit the attribute for an active Inspector, or use the bare `disabled` attribute to hide it. Applications reading the component instance can migrate `inspector.enabled()` to `!inspector.disabled()`.
  - Convert static `enabled="false"` to bare `disabled`. Leaving the old static attribute in a template activates the Inspector by default. For string-valued flags, apply Angular's `booleanAttribute` before inverting the value.
  ```diff
  - <sd-autoid-inspector [enabled]="showInspector" />
  + <sd-autoid-inspector [disabled]="!showInspector" />
  ```

#### SD AI Chat

- `SdAiChatAdapter.mention` accepts either the existing array or a result object containing items and a pin limit. Direct consumers can normalize both shapes before applying array methods. Existing adapters can continue returning arrays.
  ```ts
  const items = 'items' in result ? result.items : result;
  const labels = items.map(item => item.label);
  ```
- Handle `ask` and `limit` in exhaustive part switches and the new stream events in exhaustive event switches. Proposal handlers can continue acknowledging the whole proposal with `complete(true)` or return a result for each changed field.

### Added

#### SD AI Chat

- Support structured questions, per-field proposal results, pinned references, shared message authors and resumable streams. Applications can handle allowance requests, open internal sources and project their own composer tools and reply actions. A complete English label set and a project workspace example are included.

### Changed

#### SD AI Chat

- Group input and tools in a rounded focusable card. Render inline citations, selectable choices, source chips and progress indicators across layouts. Small button icons can be sized with `--sd-button-icon-size`.

### Fixed

#### SD AI Chat

- Keep masking policies and language overrides scoped to the correct chat. Submitting an inline choice or questionnaire preserves staged text, mentions and files.
- Restore quota locks consistently, wait for final proposal values before applying changes, and reset interaction state when replaying a reply.
- Expose actions on table and source replies. Announce active mention suggestions and support keyboard navigation between questionnaire answers.

## Compare with the previous release

- Previous documented release: [20.3.10](https://sdcorejs.github.io/sdcorejs-angular/docs/20.3.10/index.json)
- Source diff: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.10...v3.11
