/**
 * Runtime state attributes the component renders on the same anchor as `data-autoid`.
 * Every field is OPTIONAL — only present when the component actually renders that attribute.
 * All values are the raw DOM string (already "true"/"false" or stringified number/value).
 */
export interface AutoidElementState {
  disabled?: string;
  loading?: string;
  empty?: string;
  invalid?: string;
  opened?: string;
  count?: string;
  /** Serialized DOM `data-value` (NOT `input.value`). Distinct from `AutoidElement.text` field. */
  dataValue?: string;
  // Validation meta — new in v0.0.1
  required?: string;
  maxlength?: string;
  minlength?: string;
  pattern?: string;
  errorMessage?: string;
  // Notify/toast semantics — read from data-type / data-title / data-message.
  // Lets E2E assert a toast by its kind (success/info/warning/error) + content.
  type?: string;
  title?: string;
  message?: string;
}

export interface AutoidRegion {
  id: string;
  kind: 'overlay' | 'page' | 'table' | 'shell';
  title: string;
  scope?: string;
}

export interface AutoidElement {
  region: string;
  visible: boolean;
  stt: number;
  name: string;
  autoid: string;
  tag: string;
  /**
   * Display text resolved from the DOM: `input.value` for form controls, otherwise
   * `textContent.trim().slice(0, 80)`. Use `state.dataValue` for the serialized
   * runtime value rendered by `@sdcorejs/angular` components.
   */
  text: string;
  xpath: string;
  duplicate: boolean;
  /** Runtime state attributes read from the DOM. Always an object — may be empty `{}`. */
  state: AutoidElementState;
  /**
   * `data-autoid` of the closest ancestor `<sd-table>` that contains this element,
   * or `undefined` if this element is top-level (not inside any `sd-table`).
   * Used by the UI to group table-scoped elements into a separate section.
   */
  tableScope?: string;
  /**
   * `true` when the element matched a required selector (sd-button, sd-input, …) but
   * had NO `data-autoid` — the scanner still emits it with `autoid: ''` and a positional
   * `xpath` fallback so the export stays usable. The dev should backfill an autoid.
   */
  missingAutoid?: boolean;
  /** Human-readable warning attached to a fallback element (only set when `missingAutoid`). */
  warning?: string;
}

export interface AutoidMissing {
  tag: string;
  selector: string;
  outerHtmlPreview: string;
  nameHint: string;
}

export interface AutoidAuditResult {
  total: number;
  duplicates: Record<string, number>;
  duplicateCount: number;
  missing: AutoidMissing[];
  missingCount: number;
}

export interface AutoidScanRoot {
  region: AutoidRegion;
  el: HTMLElement;
  excluded?: readonly HTMLElement[];
}

export interface AutoidScannedElement {
  element: AutoidElement;
  node: HTMLElement;
  root: HTMLElement;
}

export interface AutoidScanResult {
  rows: AutoidScannedElement[];
  regions: AutoidRegion[];
}
