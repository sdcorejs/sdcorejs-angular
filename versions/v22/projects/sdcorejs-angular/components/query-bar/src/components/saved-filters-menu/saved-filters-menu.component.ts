import { ChangeDetectionStrategy, Component, booleanAttribute, computed, inject, input, output } from '@angular/core';

import { SdButton } from '@sdcorejs/angular/components/button';
import { I18nService } from '@sdcorejs/angular/i18n';

import { SdQuery, SdSavedFilter } from '../../query-bar.model';
import { ɵSdQueryPanelButtonDirective } from '../panel/query-panel-button.directive';
import { ɵSdSavedFiltersLead, ɵSdSavedFiltersPanel } from './saved-filters-panel.component';
import { ɵsdIsSavedQuery, ɵsdSavedFiltersStorageKey } from './saved-filters-storage';

/**
 * Saved-filters dropdown for `sd-query-bar` (handoff section 5): the menu button and what a saved `SdQuery` is. The list,
 * storage, delete and keyboard are in `ɵSdSavedFiltersPanel`, which `sd-table` uses too.
 *
 * Persists the list to `localStorage` under `sd-query-bar:savedFilters:<key>` for the `[key]` of the host.
 *
 * The host owns the live `[query]`: each save snapshots it into a new entry, each apply emits the chosen filter back via
 * `(apply)` for the host to install into its own `filters` / `logic` / `search`. Deleting asks nothing: the toast offers
 * Undo, which puts the filter back where it was.
 */
@Component({
  selector: 'sd-query-saved-filters-menu',
  templateUrl: './saved-filters-menu.component.html',
  styleUrl: './saved-filters-menu.component.scss',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdButton, ɵSdQueryPanelButtonDirective, ɵSdSavedFiltersPanel],
})
export class SdQuerySavedFiltersMenu {
  readonly #i18n = inject(I18nService);

  /** Name of the button and of its menu: the menu holds more than the saved filters once it has a `lead`. */
  readonly menuLabel = computed(() =>
    this.#i18n.t(this.lead() ? 'core.component.query-bar.options' : 'core.component.query-bar.saved-filters.tooltip')
  );

  /** Namespace key used to scope localStorage. `undefined` → empty list, saving is off. */
  readonly key = input<string | undefined>(undefined);

  /** Current query the host wants to snapshot when the user clicks "Save current". */
  readonly query = input<SdQuery>({ filters: [], logic: 'AND' });

  /** `false` disables "Save current filter": no chip has a value and the search box is empty. */
  readonly canSave = input(true, { transform: booleanAttribute });

  /** Prefix of `data-autoid` (handoff section 12). */
  readonly autoId = input<string | undefined>(undefined);

  /** The button follows the Search button in one block: a narrow arrow instead of the bookmark. */
  readonly joined = input(false, { transform: booleanAttribute });

  /** First item of the menu (the bar's Clear). */
  readonly lead = input<ɵSdSavedFiltersLead | undefined>(undefined);

  /** Fired when the user picks a saved filter from the list. */
  readonly apply = output<SdSavedFilter>();

  /** Fired when the user picks the `lead` item. */
  readonly clear = output<void>();

  readonly storageKey = computed<string | undefined>(() => {
    const k = this.key();
    return k ? ɵsdSavedFiltersStorageKey(k) : undefined;
  });

  readonly isRecord = ɵsdIsSavedQuery;

  readonly content = (): Pick<SdSavedFilter, 'query'> => ({ query: this.query() });

  autoIdOf(role: string): string | null {
    const base = this.autoId();
    return base ? `${base}-${role}` : null;
  }
}
