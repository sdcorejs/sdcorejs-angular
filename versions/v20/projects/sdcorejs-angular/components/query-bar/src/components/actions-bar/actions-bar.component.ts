import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input, model, output } from '@angular/core';
import { SdButton } from '@sdcorejs/angular/components/button';
import { I18nService } from '@sdcorejs/angular/i18n';

import { SdQuery, SdQueryLogic, SdSavedFilter } from '../../query-bar.model';
import { SdQuerySavedFiltersMenu } from '../saved-filters-menu/saved-filters-menu.component';
import type { ɵSdSavedFiltersLead } from '../saved-filters-menu/saved-filters-panel.component';

/**
 * Right-pinned toolbar for `sd-query-bar`: the AND/OR connector toggle, then one block of buttons that looks and behaves
 * like the one in the filter row of `sd-table` — Clear, Search and the menu of saved filters. With saved filters, Clear is
 * the first item of that menu. Owns no business logic: it routes user intent back via outputs (`(logic)` model,
 * `(clear)`, `(search)`, `(applyFilter)`).
 */
@Component({
  selector: 'sd-query-actions-bar',
  templateUrl: './actions-bar.component.html',
  styleUrl: './actions-bar.component.scss',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdButton, SdQuerySavedFiltersMenu],
})
export class SdQueryActionsBar {
  readonly #i18n = inject(I18nService);

  // AND/OR toggle —
  readonly showLogicToggle = input(false, { transform: booleanAttribute });
  readonly logic = model<SdQueryLogic>('AND');
  readonly filtersCount = input(0);

  // Saved filters — no menu without a key: there is nowhere to keep them.
  readonly showSavedFilters = input(false, { transform: booleanAttribute });
  readonly savedFiltersKey = input<string | undefined>(undefined);
  readonly query = input<SdQuery>({ filters: [], logic: 'AND' });
  /** `false` disables "Save current filter" (nothing to save). */
  readonly canSaveFilter = input(true);
  readonly applyFilter = output<SdSavedFilter>();

  // Clear —
  readonly showClearAll = input(true, { transform: booleanAttribute });
  /** There is something to clear. Otherwise the button is hidden and the menu item is disabled. */
  readonly clearable = input(false);
  readonly clear = output<void>();

  // Search trigger —
  readonly canSearch = input(false);
  /** `false` hides the button (bar `applyOn: 'commit'`). */
  readonly showSearchButton = input(true);
  /** The bar has changes that are not applied yet: a dot on Search. */
  readonly pending = input(false);
  readonly search = output<void>();

  /** Prefix of `data-autoid`. */
  readonly autoId = input<string | undefined>(undefined);

  readonly logicVisible = computed(() => this.showLogicToggle() && this.filtersCount() >= 2);
  readonly savedFilters = computed(() => this.showSavedFilters() && !!this.savedFiltersKey());
  readonly clearVisible = computed(() => this.showClearAll() && !this.savedFilters() && this.clearable());
  /** Nothing to show means no divider either. */
  readonly hasControls = computed(() => this.logicVisible() || this.savedFilters() || this.showSearchButton() || this.clearVisible());
  readonly clearLead = computed<ɵSdSavedFiltersLead | undefined>(() =>
    this.showClearAll()
      ? { label: this.clearLabel(), icon: 'cleaning_services', disabled: !this.clearable(), autoId: this.autoIdOf('clear') }
      : undefined
  );

  // Nhãn i18n —
  // why: bọc trong `computed()` chứ không dùng pipe `translate`: pure pipe không chạy lại khi
  // `I18nService.setLanguage()` đổi catalog.
  readonly logicGroupLabel = computed(() => this.#i18n.t('core.component.query-bar.logic-operator'));
  readonly clearLabel = computed(() => this.#i18n.t('core.component.query-bar.clear-all'));
  readonly searchLabel = computed(() => this.#i18n.t('core.component.query-bar.search'));
  readonly pendingLabel = computed(() => this.#i18n.t('core.component.query-bar.pending'));

  autoIdOf(role: string): string | null {
    const base = this.autoId();
    return base ? `${base}-${role}` : null;
  }

  setLogic(value: SdQueryLogic): void {
    if (this.logic() === value) return;
    this.logic.set(value);
  }
}
