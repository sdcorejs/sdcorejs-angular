import { ChangeDetectionStrategy, Component, computed, inject, input, output, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { ɵSdQueryChipLabels } from '@sdcorejs/angular/components/query-bar';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdIcon } from '@sdcorejs/angular/modules/icon';
import type { SdTable } from '../../table.component';
import type { SdTableFilterSession } from '../../services/table-filter/table-filter-session';
import {
  sdTableMobileFilterActive,
  sdTableMobileFilterLabel,
  type SdTableMobileFilterItem,
  type SdTableMobileFilterModel,
} from '../../services/table-filter/table-mobile-filter.util';
import { SdTableMobileFieldSheetComponent } from '../filter/mobile-filter/mobile-field-sheet.component';
import { sdTableMobileFilterSummary } from '../filter/mobile-filter/mobile-filter-summary';

interface FieldChip {
  item: SdTableMobileFilterItem;
  /** `Name` when not filtering, `Name: summary` when filtering. */
  text: string;
  active: boolean;
}

/**
 * Filter chips under the table search on phones (handoff table-mobile 3): Filters (with the number of active filters),
 * Sort, a divider, then one chip per filter the table can summarise, in a fixed order. A field chip opens its own sheet;
 * the sort chip asks the table to open the sort sheet (`sortOpen`).
 */
@Component({
  selector: 'sd-table-mobile-filter-chips',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, SdIcon, SdTableMobileFieldSheetComponent],
  templateUrl: './mobile-filter-chips.component.html',
  styleUrl: './mobile-filter-chips.component.scss',
})
export class SdTableMobileFilterChipsComponent<T = unknown> {
  readonly table = input.required<SdTable<T>>();
  readonly session = input.required<SdTableFilterSession>();
  /** Filters of the phone UI (from the table). */
  readonly model = input<SdTableMobileFilterModel>();
  readonly sortAvailable = input(false);
  readonly sortLabel = input('');
  readonly fieldSheet = viewChild.required(SdTableMobileFieldSheetComponent);
  readonly sortOpen = output<void>();
  readonly labels = new ɵSdQueryChipLabels();
  readonly #i18n = inject(I18nService);
  readonly #summary = sdTableMobileFilterSummary();

  readonly count = computed(() => {
    const value = this.session().applied();
    return (this.model()?.items ?? []).filter(item => sdTableMobileFilterActive(item, value)).length;
  });
  readonly filterTitle = computed(() => sdTableMobileFilterLabel(this.#i18n));
  readonly filterLabel = computed(() => sdTableMobileFilterLabel(this.#i18n, this.count()));
  readonly chips = computed<FieldChip[]>(() => {
    const value = this.session().applied();
    return (this.model()?.items ?? [])
      .filter(item => !!item.source)
      .map(item => {
        const summary = this.#summary(item, value, this.labels);
        return { item, text: summary ? `${item.label}: ${summary}` : item.label, active: !!summary };
      });
  });

  /** Sort chip (3.2): only an icon while the table is not sorted, else the arrow and the column. */
  readonly sort = computed(() => {
    const table = this.table();
    if (!this.sortAvailable()) return undefined;
    const state = table.sortState();
    const column = state.direction ? table.mobileSortColumns().find(entry => entry.field === state.active) : undefined;
    const label = this.sortLabel();
    if (!column) return { active: false, title: '', icon: 'swap_vert', label };
    return { active: true, title: column.title, icon: state.direction === 'asc' ? 'arrow_upward' : 'arrow_downward', label };
  });

  openAll(): void {
    this.table().mobileFilter()?.open();
  }

  openField(chip: FieldChip): void {
    if (!chip.item.disabled) this.fieldSheet().open(chip.item);
  }
}
