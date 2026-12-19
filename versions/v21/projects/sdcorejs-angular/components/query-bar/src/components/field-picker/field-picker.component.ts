import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input, output, signal, viewChild } from '@angular/core';

import { I18nService } from '@sdcorejs/angular/i18n';
import { SdIcon } from '@sdcorejs/angular/modules/icon';
import { sdNormalizeSearchText } from '@sdcorejs/angular/utilities/extensions';

import { SdQueryField, sdQueryFieldIcon } from '../../query-bar.model';
import { ɵSdQueryPanelCloseReason, ɵSdQueryPanelDirective } from '../panel/query-panel';

let nextListId = 0;

/** A row of the list. Without `field`: the Find “text” row. */
interface PickerRow {
  id: string;
  field?: SdQueryField;
}

interface FieldGroup {
  label: string;
  headingId: string;
  rows: PickerRow[];
}

/**
 * The list under the input of `sd-query-bar`: Find “text” first (with `searchable`), then the conditions that can still be
 * added and whose name matches the text. Focus never enters the list: the input is its combobox, types the text through
 * `setQuery()` and moves the active row through `move()`. Closing the list keeps the text.
 */
@Component({
  selector: 'sd-query-field-picker',
  templateUrl: './field-picker.component.html',
  styleUrl: './field-picker.component.scss',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, SdIcon, ɵSdQueryPanelDirective],
})
export class SdQueryFieldPicker {
  readonly #i18n = inject(I18nService);
  readonly emptyLabel = computed(() => this.#i18n.t('core.component.query-bar.field-empty'));
  /** Name of the listbox, and the heading of the conditions under Find “text”. */
  readonly listLabel = computed(() => this.#i18n.t('core.component.query-bar.add-condition'));
  readonly searchLabel = computed(() => this.#i18n.t('core.component.query-bar.search-for', { term: this.query().trim() }));

  /** Fields that can be added, in the order they are shown. */
  readonly fields = input<SdQueryField[]>([]);

  /** Offer Find “text” as the first row while there is text. */
  readonly searchable = input(false, { transform: booleanAttribute });

  /** Prefix of `data-autoid` (handoff section 12). */
  readonly autoId = input<string | undefined>(undefined);

  /** Emits when the user picks an enabled field. */
  readonly pick = output<SdQueryField>();
  /** Emits when the user picks Find “text”. */
  readonly search = output<void>();
  /** The panel closed. */
  readonly closed = output<ɵSdQueryPanelCloseReason>();

  /** The panel — the input opens it with `focus: false`. */
  readonly panel = viewChild.required<ɵSdQueryPanelDirective>('panel');

  readonly iconFor = sdQueryFieldIcon;
  readonly listId = `sd-query-field-list-${nextListId++}`;

  /** Text of the input. */
  readonly query = signal('');
  /** Id of the row the arrows point at, for `aria-activedescendant`. */
  readonly activeId = signal<string | null>(null);

  readonly searchRow = computed<PickerRow | undefined>(() =>
    this.searchable() && this.query().trim() ? { id: `${this.listId}-search` } : undefined
  );

  /** Fields grouped by `field.group` in order of first appearance, filtered by the text. */
  readonly groups = computed<FieldGroup[]>(() => {
    const term = sdNormalizeSearchText(this.query().trim());
    const groups: FieldGroup[] = [];
    const byLabel = new Map<string, FieldGroup>();
    this.fields().forEach((field, index) => {
      if (term && !sdNormalizeSearchText(field.label).includes(term)) return;
      const label = field.group ?? '';
      let group = byLabel.get(label);
      if (!group) {
        group = { label, headingId: `${this.listId}-group-${groups.length}`, rows: [] };
        byLabel.set(label, group);
        groups.push(group);
      }
      group.rows.push({ id: `${this.listId}-option-${index}`, field });
    });
    return groups;
  });

  /** One group needs no heading. Counted on the whole list so filtering does not hide headings. */
  readonly showGroupHeadings = computed(() => new Set(this.fields().map(field => field.group ?? '')).size > 1);

  /** The list shows at least one row. */
  readonly hasRows = computed(() => !!this.searchRow() || this.groups().length > 0);

  readonly #enabled = computed<PickerRow[]>(() => {
    const search = this.searchRow();
    const fields = this.groups()
      .flatMap(group => group.rows)
      .filter(row => !row.field!.disabled);
    return search ? [search, ...fields] : fields;
  });

  /** The text changed: filter, then point at Find “text” or the first match (at nothing while there is no text). */
  setQuery(text: string): void {
    this.query.set(text);
    this.activeId.set(text.trim() ? (this.#enabled()[0]?.id ?? null) : null);
  }

  /** Moves the active row over the enabled ones, wrapping. */
  move(step: 1 | -1): void {
    const rows = this.#enabled();
    if (!rows.length) return;
    const current = rows.findIndex(row => row.id === this.activeId());
    const index = current < 0 ? (step > 0 ? 0 : rows.length - 1) : (current + step + rows.length) % rows.length;
    this.activeId.set(rows[index].id);
    this.panel()
      .element()
      ?.querySelector(`#${CSS.escape(rows[index].id)}`)
      ?.scrollIntoView({ block: 'nearest' });
  }

  /** Picks the active row; `false` when there is none. */
  pickActive(): boolean {
    const row = this.#enabled().find(item => item.id === this.activeId());
    if (!row) return false;
    this.select(row);
    return true;
  }

  /** Picks a row unless its field is disabled: the panel closes first, then `(pick)` or `(search)` fires. */
  select(row: PickerRow): void {
    if (row.field?.disabled) return;
    this.panel().close('select');
    if (row.field) this.pick.emit(row.field);
    else this.search.emit();
  }

  onClosed(reason: ɵSdQueryPanelCloseReason): void {
    this.activeId.set(null);
    this.closed.emit(reason);
  }
}
