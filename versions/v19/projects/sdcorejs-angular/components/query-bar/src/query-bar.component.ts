import { CommonModule } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdDateTimeService } from '@sdcorejs/angular/services/date-time';
import { Utilities } from '@sdcorejs/utils/fns';
import { Filter, Operator } from '@sdcorejs/utils/models';

import { SdQueryBuildChip } from './components/build-chip/build-chip.component';
import { SdQueryChipPopover } from './components/chip-popover/chip-popover.component';
import { SdQueryFieldPicker } from './components/field-picker/field-picker.component';
import { ɵSdFilterActions } from './components/filter-actions/filter-actions.component';
import type { ɵSdFilterActionsHost, ɵSdSavedFiltersSource } from './components/filter-actions/filter-actions.model';
import { SdQueryInlineChip } from './components/inline-chip/inline-chip.component';
import { SdQueryInlineValueChip } from './components/inline-value-chip/inline-value-chip.component';
import { SdQueryPopoverChip } from './components/popover-chip/popover-chip.component';
import { ɵSdQueryPanelGroup } from './components/panel/query-panel';
import { ɵsdIsSavedQuery, ɵsdSavedFiltersStorageKey } from './components/saved-filters-menu/saved-filters-storage';
import { SdQueryTermChip } from './components/term-chip/term-chip.component';
import { SdIcon } from '@sdcorejs/angular/modules/icon';
import { ɵSdQueryChipLabels, ɵsdQueryChipValueText } from './query-bar-chip-text';
import { ɵsdQueryFilterActive, ɵSdQueryParts, ɵsdQueryParts, ɵsdSameQueryParts } from './query-bar-filter';
import {
  BuildingChip,
  SD_QUERY_DEFAULT_OPERATOR_BY_TYPE,
  SD_QUERY_MULTI_OPERATORS,
  SD_QUERY_NO_DATA_OPERATORS,
  SdQuery,
  SdQueryBarOption,
  SdQueryField,
  SdQueryLogic,
  SdSavedFilter,
  sdQueryAllowedOperators,
  sdQueryDefaultOperator,
  sdQueryFieldIcon,
} from './query-bar.model';

type Density = 'compact' | 'comfortable';
interface Range {
  from?: string | number | null;
  to?: string | number | null;
}

/** Shared empty array — stable reference so template bindings don't churn change detection. */
const EMPTY_ARRAY: any[] = [];

/** Where a chip is edited inside the bar itself (inline mode). */
const VALUE_EDITOR = 'sd-query-inline-value-chip .c-seamless__input, sd-query-inline-chip .c-token-value-edit, sd-query-build-chip';

@Component({
  selector: 'sd-query-bar',
  templateUrl: './query-bar.component.html',
  styleUrls: ['./query-bar.component.scss', './query-bar.controls.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  // why: ba panel của thanh (field picker, chip popover, bộ lọc đã lưu) dùng chung một nhóm — mở panel này thì panel kia
  // đóng (handoff mục 2.2).
  providers: [ɵSdQueryPanelGroup],
  // why: nghe trên host — khung của ô nhập chỉ là khung, không nhận focus: bấm vào chỗ trống của nó thì đưa focus vào ô và
  // mở danh sách điều kiện; focus ra khỏi thanh thì bỏ phần đang sửa của chip từ khoá.
  host: {
    '(click)': 'onMainClick($event)',
    '(pointerdown)': 'onPointerDown()',
    '(focusin)': 'onFocusIn($event)',
    '(focusout)': 'onFocusOut($event)',
  },
  imports: [
    SdIcon,
    CommonModule,
    MatTooltipModule,
    ɵSdFilterActions,
    SdQueryBuildChip,
    SdQueryChipPopover,
    SdQueryFieldPicker,
    SdQueryInlineChip,
    SdQueryInlineValueChip,
    SdQueryPopoverChip,
    SdQueryTermChip,
  ],
})
export class SdQueryBar {
  readonly #i18n = inject(I18nService);
  readonly #injector = inject(Injector);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #dateTime = inject(SdDateTimeService);
  /** Labels of restored values (values with an items function, lazy-values). */
  readonly #labels = new ɵSdQueryChipLabels();

  /** All popover-mode chips in order — used to auto-open after addFilter / close before removeFilter. */
  readonly popoverChips = viewChildren(SdQueryPopoverChip);

  /** The extracted in-progress chip — owns operator menu + value picker view refs. */
  private readonly buildChip = viewChild(SdQueryBuildChip);

  /** The extracted chip popover — owns operator+value staging + commit-on-close. */
  readonly chipPopover = viewChild(SdQueryChipPopover);

  /**
   * Land the user in the value editor after the build chip reaches the value step:
   * popover-kind controls auto-open their native picker via the child; string/number
   * branches use the seamless chip whose `[autofocus]` handles focus internally.
   */
  #enterValueStep(field: SdQueryField): void {
    const k = field.type;
    if (k === 'values' || k === 'lazy-values' || k === 'date' || k === 'datetime') {
      afterNextRender(() => this.buildChip()?.openPicker(), { injector: this.#injector });
    }
    // why: string/number branch — <sd-query-inline-value-chip [autofocus]> tự focus,
    // không cần parent gọi thêm.
  }

  // ---------------------------------------------------------------------------
  // Inputs — all accept null|undefined at boundary, transform to canonical shape
  // ---------------------------------------------------------------------------

  /** Main option object. Prefer this API for new usage; individual inputs stay as a migration bridge. */
  readonly option = input<SdQueryBarOption | undefined>(undefined);

  /** Prefix for auto-generated `data-autoid` on inner controls (chips, operator/value editors, buttons). */
  readonly autoIdInput = input<string | undefined, string | null | undefined>(undefined, {
    alias: 'autoId',
    transform: (v): string | undefined => v ?? undefined,
  });

  /** Available fields the user can filter by. Required for the field picker. */
  readonly fields = input<SdQueryField[], SdQueryField[] | null | undefined>([], {
    transform: (v): SdQueryField[] => (Array.isArray(v) ? v : []),
  });

  /**
   * Active filter chips. Two-way bindable via `[(filters)]`.
   * Use this when you only need a flat `Filter[]` (no global logic / search box).
   */
  readonly filters = model<Filter[]>([]);

  /**
   * Global connector between filters. Two-way bindable via `[(logic)]`.
   * Only meaningful when `showLogicToggle=true` and there are ≥2 filters.
   */
  readonly logic = model<SdQueryLogic>('AND');

  /**
   * The search term, shown as the last chip. Two-way bindable via `[(search)]`. Only used when `showSearch=true`. It changes
   * when the term is entered (Enter, or Search with text left in the input), edited or removed, not while the user types.
   */
  readonly search = model<string>('');

  /**
   * Editing mode:
   * - `'popover'` (default) → compact chips; click a chip to edit operator + value in a
   *   popover panel; the value is committed when the popover closes.
   * - `'inline'` → GitLab-style. Each filter's operator + value controls render directly
   *   on the bar (no popup, no per-filter apply). Edits update `filters` live; the user
   *   presses the search button (or Enter) once to fire `(apply)`.
   */
  readonly mode = input<'popover' | 'inline', 'popover' | 'inline' | null | undefined>('popover', {
    transform: (v): 'popover' | 'inline' => v || 'popover',
  });

  /** Density preset — chip / control height. */
  readonly density = input<Density, Density | null | undefined>('compact', {
    transform: (v): Density => v || 'compact',
  });

  /** Text entered in the input can become a search term. Without it the input only finds conditions. */
  readonly showSearch = input(false, { transform: booleanAttribute });

  /** Offer saved filters in the menu of the buttons on the right. Needs `[savedFiltersKey]`: without it there is no menu. */
  readonly showSavedFilters = input(false, { transform: booleanAttribute });

  /**
   * Namespace key for persisting saved filters to `localStorage`. When set, the saved-filters
   * menu loads/saves under `sd-query-bar:savedFilters:<key>`. Leave undefined to disable.
   */
  readonly savedFiltersKey = input<string | undefined>(undefined);

  /**
   * The table's own values behind the Search, Clear and saved-filters buttons. With it the bar only writes its models and
   * calls `submit()` / `clear()`: `applyOn`, `showSavedFilters`, `savedFiltersKey`, `showClearAll`, `clearDisabled` and
   * `onClearAll` of the option are not used, and `(apply)` / `(queryChange)` never fire.
   *
   * Internal (`ɵ`): not part of the public API.
   */
  readonly ɵactions = input<ɵSdFilterActionsHost | undefined>(undefined);

  /**
   * Search or Enter is being handled: what the bar writes to its models now is followed by one `submit()`.
   *
   * Internal (`ɵ`): not part of the public API.
   */
  ɵsubmitting = false;

  /** Snapshot of the current query: the chips, AND/OR and the term. Text still being typed is not part of it. */
  readonly currentQuery = computed<SdQuery>(() => this.#buildQuery());

  readonly #parts = computed(() => ɵsdQueryParts(this.currentQuery()), { equal: ɵsdSameQueryParts });
  readonly #appliedParts = signal<ɵSdQueryParts>(new Map(), { equal: ɵsdSameQueryParts });
  /** What the bar holds after the last edit made on it, or after the last write of the host that was taken over. */
  #knownParts: ɵSdQueryParts = new Map();
  #hostWriting = false;
  /** The chips when Clear was handed to `onClearAll`, until the host writes new ones or the user edits again. */
  #chipsAtHostClear: Filter[] | null = null;

  /**
   * The bar holds changes that were not applied yet: Search turns solid. A value the host writes (`filters`, `logic`,
   * `search`, or the same members of `option`) counts as applied, field by field, so it leaves the user's other edits pending.
   */
  readonly pending = computed(() => !ɵsdSameQueryParts(this.#parts(), this.#appliedParts()));

  /**
   * Receive an applied filter from the saved-filters menu — re-install bar state + trigger apply (handoff B4). Entries of
   * fields the bar no longer has, or of disabled fields, are dropped. A required or pinned field takes the saved chip
   * only when it has a value; otherwise its current chip (operator included) stays. Required and pinned chips come
   * first, in field order.
   */
  onApplyFilter(saved: SdSavedFilter): void {
    this.#dropDrafts();
    const fields = this.fieldByKey();
    const keyOf = (filter: Filter): string => ('field' in filter ? (filter.field as string) : '');
    const usable = (saved.query.filters ?? []).filter(filter => {
      const field = fields[keyOf(filter)];
      return !!field && !field.disabled;
    });
    const current = this.filters();
    const locked: Filter[] = [];
    for (const field of this.resolvedFields()) {
      if (!this.isLocked(field)) continue;
      const key = field.key as string;
      const fromSaved = usable.find(filter => keyOf(filter) === key && this.isFilterActive(filter));
      locked.push(fromSaved ?? current.find(filter => keyOf(filter) === key) ?? this.#emptyChip(field));
    }
    const rest = usable.filter(filter => !this.isLocked(fields[keyOf(filter)]));
    this.filters.set([...locked, ...rest]);
    this.logic.set(saved.query.logic ?? 'AND');
    if (saved.query.search !== undefined) this.search.set(saved.query.search);
    this.triggerApply();
  }

  /** Show AND/OR segmented toggle (renders only when there are ≥2 filters). */
  readonly showLogicToggle = input(false, { transform: booleanAttribute });

  /** Offer Clear: its own button, or the first item of the menu when there are saved filters. */
  readonly showClearAll = input(true, { transform: booleanAttribute });

  /**
   * Render the operator label on the chip face (default: hidden — operator only visible in popover).
   * `'auto'`: only on chips whose field offers a choice or whose operator is not the type default.
   */
  readonly showOperatorOnChip = input<boolean | 'auto', boolean | 'auto' | string | null | undefined>(false, {
    transform: (v): boolean | 'auto' => (v === 'auto' ? 'auto' : booleanAttribute(v)),
  });

  // ---------------------------------------------------------------------------
  // Outputs
  // ---------------------------------------------------------------------------

  /** Composite payload — emitted whenever filters / logic / search change. */
  readonly queryChange = output<SdQuery>();

  /** Fires when the user presses "Áp dụng" inside a chip popover — host should reload data. */
  readonly apply = output<SdQuery>();

  // ---------------------------------------------------------------------------
  // Derived state
  // ---------------------------------------------------------------------------

  // ---------------------------------------------------------------------------
  // Nhãn i18n cho template
  // why: `#i18n` trước đây được inject nhưng KHÔNG dùng — mọi chuỗi trong template đều hardcode
  // tiếng Việt. Bọc qua `computed()` thay vì pipe `translate` vì pipe là pure: nó chỉ chạy lại khi
  // input đổi tham chiếu, nên đổi ngôn ngữ runtime không refresh được. `t()` đọc signal `messages()`
  // nên computed tự invalidate khi `I18nService.setLanguage()` chạy.
  // ---------------------------------------------------------------------------

  /** Tên của ô nhập; cũng là placeholder khi ô chưa có chip. `option.searchPlaceholder` thắng i18n. */
  readonly inputLabel = computed(
    () =>
      this.option()?.searchPlaceholder ??
      this.#i18n.t(
        this.resolvedShowSearch() ? 'core.component.query-bar.placeholder.search-or-add' : 'core.component.query-bar.placeholder.add'
      )
  );
  readonly clearLabel = computed(() => this.#i18n.t('core.component.query-bar.clear-all'));
  readonly logicGroupLabel = computed(() => this.#i18n.t('core.component.query-bar.logic-operator'));
  /** Chữ trên chip ghim đang rỗng. */
  readonly allLabel = computed(() => this.#i18n.t('core.component.query-bar.all'));
  /** Chữ trên chip bắt buộc đang rỗng — "Tất cả" sai nghĩa khi field không cho phép bỏ trống. */
  readonly selectValueLabel = computed(() => this.#i18n.t('core.component.query-bar.placeholder.select-value'));
  /** Tooltip của ô nhập khi consumer chưa khai `fields` và thanh cũng không có ô tìm. */
  readonly noFieldsLabel = computed(() => this.#i18n.t('core.component.query-bar.no-fields'));

  /** Map of `field.key` → `SdQueryField` for fast lookup from filters[]. */
  readonly resolvedAutoId = computed(() => this.option()?.autoId ?? this.autoIdInput() ?? undefined);
  readonly resolvedFields = computed(() => this.option()?.fields ?? this.fields());
  readonly resolvedMode = computed(() => this.option()?.mode ?? this.mode());
  readonly resolvedDensity = computed(() => this.option()?.density ?? this.density());
  readonly resolvedShowSearch = computed(() => this.option()?.showSearch ?? this.showSearch());
  readonly resolvedShowSavedFilters = computed(() => this.option()?.showSavedFilters ?? this.showSavedFilters());
  readonly resolvedSavedFiltersKey = computed(() => this.option()?.savedFiltersKey ?? this.savedFiltersKey());
  readonly resolvedShowLogicToggle = computed(() => this.option()?.showLogicToggle ?? this.showLogicToggle());
  readonly resolvedShowClearAll = computed(() => this.option()?.showClearAll ?? this.showClearAll());
  readonly resolvedShowOperatorOnChip = computed(() => this.option()?.showOperatorOnChip ?? this.showOperatorOnChip());
  readonly resolvedApplyOn = computed(() => this.ɵactions()?.applyOn() ?? this.option()?.applyOn ?? 'search');
  readonly resolvedAppearance = computed(() => this.option()?.appearance ?? 'default');
  /** Nothing to clear: no term and no chip but required ones has a value, entered or applied, or the host says so. */
  readonly resolvedClearDisabled = computed(() => !this.#active() || !!this.option()?.clearDisabled);
  readonly resolvedInvalidHintId = computed(() => this.option()?.invalidHintId);

  constructor() {
    // why: model chỉ phát khi chính thanh ghi (người dùng sửa, hàm của thanh), không phát khi host ghi vào input. Nhờ vậy
    // phân biệt được thay đổi chưa áp dụng với giá trị host đưa xuống.
    const onEdit = (): void => {
      if (this.#hostWriting) return;
      this.#knownParts = untracked(this.#parts);
      this.#chipsAtHostClear = null;
    };
    this.filters.subscribe(onEdit);
    this.logic.subscribe(onEdit);
    this.search.subscribe(onEdit);
    effect(() => {
      const parts = this.#parts();
      const filters = this.filters();
      untracked(() => this.#takeHostParts(parts, filters));
    });

    // why: ✕ trong ô ẩn đi khi không còn gì để bỏ. Theo dõi chính lúc đó vì `onClearAll` có thể xoá muộn (hỏi xác nhận, gọi API).
    effect(() => {
      if (this.clearInBox() && !this.actions().canClear()) untracked(() => this.#passClearFocusOn());
    });

    // why: sửa hết chữ trong lúc danh sách mở, hoặc thêm điều kiện cuối cùng: danh sách không còn gì để hiện.
    effect(() => {
      if (!this.listable()) untracked(() => this.picker()?.panel().close('switch'));
    });

    // why: B1 — field bắt buộc hoặc ghim luôn có chip. Thiếu thì thêm chip rỗng ngay trong lượt cập nhật filters này
    // (không phát apply); thanh không bao giờ bỏ chip đó.
    effect(() => {
      const filters = this.filters();
      const fields = this.resolvedFields();
      untracked(() => {
        const next = this.#withLockedChips(filters, fields);
        if (next !== filters) this.#writeFromHost(() => this.filters.set(next));
      });
    });

    effect(() => {
      const option = this.option();
      if (!option) return;
      untracked(() =>
        this.#writeFromHost(() => {
          if (option.filters && this.filters() !== option.filters) this.filters.set(option.filters);
          if (option.logic && this.logic() !== option.logic) this.logic.set(option.logic);
          if (option.search !== undefined && this.search() !== option.search) this.search.set(option.search);
        })
      );
    });

    // why: chip khôi phục (cache, URL) mang id chứ không mang nhãn; nhãn của values/lazy-values chỉ có
    // khi popover nạp option. Tra một lần cho mỗi giá trị lạ để chip không hiện id thô.
    effect(() => {
      const filters = this.filters();
      const fields = this.fieldByKey();
      untracked(() => {
        for (const filter of filters) this.#labels.resolve(filter, 'field' in filter ? fields[filter.field as string] : undefined);
      });
    });
  }

  #writeFromHost(write: () => void): void {
    this.#hostWriting = true;
    try {
      write();
    } finally {
      this.#hostWriting = false;
    }
  }

  /**
   * Parts that changed without an edit on the bar were written by the host: they are applied already. The chips a host
   * writes in answer to Clear are applied as a whole, also where they equal what the user had left on the bar.
   */
  #takeHostParts(parts: ɵSdQueryParts, filters: Filter[]): void {
    const cleared = this.#chipsAtHostClear !== null && this.#chipsAtHostClear !== filters;
    if (cleared) this.#chipsAtHostClear = null;
    const applied = new Map(this.#appliedParts());
    for (const part of new Set([...parts.keys(), ...this.#knownParts.keys(), ...applied.keys()])) {
      const text = parts.get(part);
      if (text === this.#knownParts.get(part) && !(cleared && part !== 'search')) continue;
      if (text === undefined) applied.delete(part);
      else applied.set(part, text);
    }
    this.#knownParts = parts;
    this.#appliedParts.set(applied);
  }

  /**
   * The host says what is applied now. For `sd-table`, whose values can become applied without a write to the bar: they
   * already equal the edit the user left there.
   *
   * Internal (`ɵ`): not part of the public API.
   */
  ɵmarkApplied(query: SdQuery): void {
    this.#appliedParts.set(ɵsdQueryParts(query));
  }

  readonly fieldByKey = computed<Record<string, SdQueryField>>(() => {
    const map: Record<string, SdQueryField> = {};
    for (const f of this.resolvedFields()) map[f.key as string] = f;
    return map;
  });

  /** Fields that can still be added: without a chip, and not pinned or required (those always have their chip). */
  readonly pickerFields = computed<SdQueryField[]>(() => {
    const used = new Set(this.filters().map(filter => ('field' in filter ? (filter.field as string) : '')));
    return this.resolvedFields().filter(field => !this.isLocked(field) && !used.has(field.key as string));
  });

  /** Required fields without a chip value. The host renders the explanation from this list. */
  readonly invalidFields = computed<SdQueryField[]>(() => {
    const required = this.resolvedFields().filter(field => field.required);
    if (!required.length) return EMPTY_ARRAY;
    const filled = new Set<string>();
    for (const filter of this.filters()) {
      if ('field' in filter && this.isFilterActive(filter)) filled.add(filter.field as string);
    }
    const invalid = required.filter(field => !filled.has(field.key as string));
    return invalid.length ? invalid : EMPTY_ARRAY;
  });

  /** Chips holding a value that Clear would empty. Required chips keep their value on clear, so they are not counted (handoff B2). */
  readonly activeCount = computed(
    () => this.filters().filter(filter => !this.fieldOf(filter)?.required && this.isFilterActive(filter)).length
  );

  /** A term or a chip with a value, entered or applied. Values of required fields do not count. */
  readonly #active = computed(() => {
    const fields = this.fieldByKey();
    return [...this.#parts().keys(), ...this.#appliedParts().keys()].some(
      part => part === 'search' || (part.startsWith('field:') && !fields[part.slice('field:'.length)]?.required)
    );
  });

  /** Render the global AND/OR connector text between chips when `logic === 'OR'`. */
  readonly showOrConnector = computed(() => this.resolvedShowLogicToggle() && this.logic() === 'OR' && this.filters().length >= 2);

  /** "Save current filter" is enabled: there is a term or a chip with a value, entered or applied (required chips not counted). */
  readonly canSaveFilter = computed(() => this.#active());

  /** Search is locked only while a required field is empty: an emptied bar must stay applicable. */
  readonly canSearch = computed(() => this.invalidFields().length === 0);

  // ---------------------------------------------------------------------------
  // Buttons at the end of the bar — `<sd-filter-actions>` draws them from one object
  // ---------------------------------------------------------------------------

  readonly #ownSaved = computed<ɵSdSavedFiltersSource<SdSavedFilter> | undefined>(() => {
    const key = this.resolvedShowSavedFilters() ? this.resolvedSavedFiltersKey() : undefined;
    if (!key) return undefined;
    return {
      storageKey: ɵsdSavedFiltersStorageKey(key),
      isRecord: ɵsdIsSavedQuery,
      content: () => ({ query: this.currentQuery() }),
      apply: record => this.onApplyFilter(record),
    };
  });

  readonly #own: ɵSdFilterActionsHost = {
    applyOn: this.resolvedApplyOn,
    active: this.#active,
    canClear: computed(() => !this.resolvedClearDisabled()),
    pending: this.pending,
    valid: this.canSearch,
    clearable: this.resolvedShowClearAll,
    saved: this.#ownSaved,
    submit: () => this.applySearch(),
    clear: () => this.onClearClick(),
  };

  /** What the buttons read and call. Text being typed and a half built chip are known to the bar only, so it wraps the table's object. */
  readonly actions = computed<ɵSdFilterActionsHost>(() => {
    const host = this.ɵactions();
    if (!host) return this.#own;
    return { ...host, submit: this.#own.submit, clear: this.#own.clear, saved: this.#hostSaved };
  });

  /** In a table the menu button is named like on the search bar; on its own the bar keeps the released name. */
  readonly menuRole = computed(() => (this.ɵactions() ? 'options' : 'saved-filters'));

  readonly #hostSaved = computed<ɵSdSavedFiltersSource | undefined>(() => {
    const source = this.ɵactions()?.saved();
    if (!source) return undefined;
    return {
      storageKey: source.storageKey,
      isRecord: value => source.isRecord(value),
      content: () => source.content(),
      apply: record => {
        this.#dropDrafts();
        source.apply(record);
      },
    };
  });

  /** Clear is the ✕ at the end of the input: the bar applies every edit at once and has no menu, so it has no other button. */
  readonly clearInBox = computed(() => {
    const actions = this.actions();
    return actions.clearable() && actions.applyOn() === 'commit' && !actions.saved();
  });

  /** `false` while a chip is being edited: closing its editor confirms it, so hovering a button must not do that. */
  readonly menuOnHover = computed(() => this.editingIndex() === null && !this.building() && !this.#editorFocused());
  readonly #editorFocused = signal(false);

  // ---------------------------------------------------------------------------
  // Chip popover state — only `editingIndex` lives on the parent; the
  // `<sd-query-chip-popover>` child owns ALL staging (operator + value + options).
  // ---------------------------------------------------------------------------

  /** Index of the chip whose popover is open. Reset to null after commit / close. */
  readonly editingIndex = signal<number | null>(null);

  /** Resolved field of the chip whose popover is currently open (or null). */
  readonly editingField = computed<SdQueryField | null>(() => {
    const idx = this.editingIndex();
    if (idx === null) return null;
    const f = this.filters()[idx];
    if (!f || !('field' in f)) return null;
    return this.fieldByKey()[f.field as string] ?? null;
  });

  /**
   * Multi-select is derived from the operator (IN / NOT_IN) — not a field flag.
   * Only called by inline-mode + build-mode templates with a known operator;
   * popover-mode chips read `multiple()` from the child popover directly.
   */
  multiple(op: Operator): boolean {
    return SD_QUERY_MULTI_OPERATORS.includes(op);
  }

  // ---------------------------------------------------------------------------
  // Row identity — stable synthetic id per filter chip, used as the `@for` track key
  // ---------------------------------------------------------------------------

  /**
   * Filter object → synthetic row id.
   *
   * why: `@for (... ; track $index)` gắn chip với VỊ TRÍ, không phải với filter. Xoá chip index 0
   * thì chip index 0 không bị huỷ mà được bind lại sang filter kế tiếp, kéo theo state nội bộ
   * của chip (`inline-chip` `#editing`, `inline-value-chip` `draft`) sang một filter khác.
   * Gắn id tổng hợp cho từng dòng để `track` bám đúng filter.
   *
   * Lưu trong WeakMap thay vì gắn thẳng thuộc tính lên `Filter` để payload `SdQuery.filters` phát
   * ra ngoài vẫn sạch (không rò field nội bộ cho consumer).
   */
  readonly #rowIds = new WeakMap<Filter, string>();
  #rowIdSeq = 0;

  /**
   * Stable track key of a filter row. Assigned lazily on first read.
   *
   * ⚠️ Hai ràng buộc với `filters`, đều là hợp đồng của consumer:
   *
   * 1. KHÔNG được chứa cùng một object `Filter` ở hai vị trí. Khoá theo identity nên hai vị trí sẽ
   *    cho hai track key trùng nhau và Angular ném NG0955. Đã thử khử trùng bằng hậu tố `$index`
   *    và HỎNG: Angular đánh giá biểu thức `track` trên CẢ collection cũ khi diff, nên một filter
   *    vừa bị xoá cho `indexOf === -1`, key đổi, và MỌI chip bị huỷ rồi dựng lại. Để Angular báo
   *    NG0955 là đúng — thông điệp của nó đã chỉ rõ vấn đề.
   * 2. Object phải ỔN ĐỊNH giữa các lần change detection. Sinh lại object mới mỗi pass
   *    (vd `[option]="{ filters: buildFilters() }"`) sẽ khiến mọi chip nhận id mới mỗi pass và bị
   *    huỷ + dựng lại — tệ hơn cả `track $index` cũ.
   */
  rowId(filter: Filter): string {
    let id = this.#rowIds.get(filter);
    if (!id) {
      id = `qbr-${++this.#rowIdSeq}`;
      this.#rowIds.set(filter, id);
    }
    return id;
  }

  /**
   * Chuyển id của một dòng sang object thay thế.
   * why: mọi mutation đều tạo object mới (`{ ...previous, ...patch }`); không kế thừa id thì mỗi
   * lần sửa giá trị lại huỷ + dựng lại chip, mất focus và state đang gõ dở.
   */
  #inheritRowId(previous: Filter, next: Filter): void {
    this.#rowIds.set(next, this.rowId(previous));
  }

  // ---------------------------------------------------------------------------
  // Template helpers
  // ---------------------------------------------------------------------------

  readonly iconFor = sdQueryFieldIcon;

  /**
   * Chip is "active" when it has a non-empty value OR a no-data operator (NULL/NOT_NULL).
   * A BETWEEN range is active when either end is set; `{ from: null, to: null }` is empty.
   */
  isFilterActive(filter: Filter): boolean {
    return ɵsdQueryFilterActive(filter);
  }

  /** Rendered value text on a chip. */
  chipValueText(filter: Filter): string {
    const field = this.fieldOf(filter);
    return ɵsdQueryChipValueText(filter, field, {
      t: (key, params) => this.#i18n.t(key, params),
      toFormat: (value, format) => this.#dateTime.toFormat(value, format),
      options: this.chipPopover()?.editingOptions() ?? [],
      labels: field ? this.#labels.get(field.key as string) : undefined,
    });
  }

  /** The field of a chip, or `undefined` for a key the bar does not know. */
  fieldOf(filter: Filter): SdQueryField | undefined {
    return 'field' in filter ? this.fieldByKey()[filter.field as string] : undefined;
  }

  /**
   * Pinned and required chips have no remove button and survive removeFilter / clearAll; an empty one is never dropped
   * (handoff B1: `required` implies `pinned`).
   */
  isPinned(filter: Filter): boolean {
    return this.isLocked(this.fieldOf(filter));
  }

  /** The field always has its chip on the bar: `pinned` or `required`. */
  isLocked(field: SdQueryField | undefined): boolean {
    return !!field && (!!field.pinned || !!field.required);
  }

  /** Empty chip of a required field. */
  isInvalid(filter: Filter): boolean {
    return !!this.fieldOf(filter)?.required && !this.isFilterActive(filter);
  }

  /** Text of an empty chip: "All" on a pinned chip, "Select a value" on a required one, nothing otherwise. */
  emptyTextFor(field: SdQueryField | undefined): string {
    if (field?.required) return this.selectValueLabel();
    return field?.pinned ? this.allLabel() : '';
  }

  /**
   * Whether a chip of `field` shows its operator. A boolean setting applies to every chip; `'auto'`
   * shows it when the field offers a choice, or when the operator is not the default of the type.
   */
  showOperatorFor(field: SdQueryField | undefined, operator: Operator | undefined): boolean {
    const setting = this.resolvedShowOperatorOnChip();
    if (setting !== 'auto') return setting;
    if (!field) return false;
    return sdQueryAllowedOperators(field).length > 1 || (!!operator && operator !== SD_QUERY_DEFAULT_OPERATOR_BY_TYPE[field.type]);
  }

  isNoDataOperator(op: Operator | string): boolean {
    return SD_QUERY_NO_DATA_OPERATORS.includes(op as Operator);
  }

  // ---------------------------------------------------------------------------
  // Inline mode — per-field helpers + live mutators (no popover / no Apply gate)
  // ---------------------------------------------------------------------------

  /** The single in-progress inline chip (not yet in `filters`). */
  readonly #building = signal<BuildingChip | null>(null);
  readonly building = this.#building.asReadonly();

  /**
   * Allowed operators of `field` — safe to call from a template binding: `sdQueryAllowedOperators`
   * memo hoá theo object field nên ref trả về ổn định giữa các chu kỳ CD.
   * why: `<sd-query-build-chip [allowedOperators]>` là OnPush; ref mới mỗi CD sẽ dirty child liên
   * tục (bug class cấp-phát-mỗi-CD).
   */
  allowedOperatorsFor(field: SdQueryField): Operator[] {
    return sdQueryAllowedOperators(field);
  }

  inlineAutoId(index: number, role: string): string {
    const base = this.resolvedAutoId() ?? 'qb';
    return `${base}-inline${index}-${role}`;
  }

  // ---------------------------------------------------------------------------
  // Inline mode — progressive token build flow (field → operator → value)
  // ---------------------------------------------------------------------------

  /** Append a completed chip to `filters` WITHOUT emitting (inline mode commits on Search). */
  #pushComplete(field: SdQueryField, operator: Operator, value: unknown): void {
    let data: unknown = value;
    if (SD_QUERY_NO_DATA_OPERATORS.includes(operator)) data = null;
    else if (operator === 'BETWEEN') {
      if (!data || typeof data !== 'object') data = { from: null, to: null };
    } else if (SD_QUERY_MULTI_OPERATORS.includes(operator)) {
      data = Array.isArray(data) ? data : value == null ? [] : [value];
    }
    const next = { field: field.key as any, operator, data } as Filter;
    this.filters.set([...this.filters(), next]);
    if (this.resolvedApplyOn() === 'commit' && this.isFilterActive(next)) this.#applyChange();
  }

  /** Value committed by a completed inline chip (seamless input, picker, boolean toggle). */
  onInlineCommit(index: number, data: unknown): void {
    const previous = this.filters()[index];
    if (this.#emptiesRequired(previous, { data } as Partial<Filter>)) return;
    this.updateFilterData(index, data);
    this.#applyIfChanged(previous, this.filters()[index]);
  }

  /** Range committed by a completed inline BETWEEN chip. */
  onInlineRange(index: number, ev: { from: unknown; to: unknown } | null): void {
    const previous = this.filters()[index];
    if (this.#emptiesRequired(previous, { data: ev ?? { from: null, to: null } } as Partial<Filter>)) return;
    this.setFilterRange(index, ev);
    this.#applyIfChanged(previous, this.filters()[index]);
  }

  /**
   * B3: a required chip that has a value cannot become empty — the chips already refuse it; the bar refuses it too when
   * a host calls the mutators directly. The first empty state (B5) is the only empty one.
   */
  #emptiesRequired(previous: Filter | undefined, patch: Partial<Filter>): boolean {
    if (!previous || !this.fieldOf(previous)?.required || !this.isFilterActive(previous)) return false;
    return !this.isFilterActive({ ...previous, ...patch } as Filter);
  }

  /** Entry point from the field picker — start building a chip for `field`. */
  beginBuild(field: SdQueryField): void {
    // why: field ghim / bắt buộc luôn có chip sẵn (B1) — host gọi beginBuild cho nó thì đưa tới chip đó, không dựng chip thứ hai.
    const existing = this.isLocked(field) ? this.filters().findIndex(filter => 'field' in filter && filter.field === field.key) : -1;
    if (existing >= 0) {
      afterNextRender(() => this.#focusInlineChip(existing), { injector: this.#injector });
      return;
    }
    const allowed = sdQueryAllowedOperators(field);
    const def = sdQueryDefaultOperator(field);
    // why: date/datetime mặc định là BETWEEN — skip operator step để user vào value
    // step ngay (95% case dùng BETWEEN cho date/datetime; cắt 1 click cho luồng phổ
    // biến nhất). Field type khác giữ flow chọn operator để user thấy đầy đủ lựa chọn.
    const skipOperatorStep = (field.type === 'date' || field.type === 'datetime') && allowed.includes(def);
    if (allowed.length > 1 && !skipOperatorStep) {
      this.#building.set({ field, step: 'operator' });
      // why: auto-open the operator menu so the user can pick the condition without a
      // second click — the viewChild only resolves after the building chip renders.
      afterNextRender(() => this.buildChip()?.openOperator(), { injector: this.#injector });
      return;
    }
    const operator = skipOperatorStep ? def : (allowed[0] ?? def);
    if (SD_QUERY_NO_DATA_OPERATORS.includes(operator)) {
      this.#pushComplete(field, operator, null);
      this.#building.set(null);
      this.#returnToInput();
      return;
    }
    this.#building.set({ field, operator, step: 'value' });
    this.#enterValueStep(field);
  }

  /** Operator chosen during build — finish (no-data) or advance to the value step. */
  pickBuildOperator(op: Operator): void {
    const b = this.#building();
    if (!b) return;
    if (SD_QUERY_NO_DATA_OPERATORS.includes(op)) {
      this.#pushComplete(b.field, op, null);
      this.#building.set(null);
      this.#returnToInput();
      return;
    }
    this.#building.set({ ...b, operator: op, step: 'value' });
    this.#enterValueStep(b.field);
  }

  /** Value committed during build — push the completed chip, clear building. No emit. */
  commitBuildValue(value: unknown): void {
    const b = this.#building();
    if (!b || !b.operator) return;
    // B3: an empty value never makes a chip for a required field.
    if (b.field.required && !this.isFilterActive({ field: b.field.key, operator: b.operator, data: value } as Filter)) {
      this.cancelBuild();
      return;
    }
    this.#pushComplete(b.field, b.operator, value);
    this.#building.set(null);
    this.#returnToInput();
  }

  /**
   * Commit from the seamless build chip (string / number). An empty value (blur with no
   * input) cancels the build instead of pushing a blank chip.
   */
  onBuildSeamlessCommit(value: unknown): void {
    const empty =
      value == null || value === '' || (typeof value === 'object' && (value as Range).from == null && (value as Range).to == null);
    if (empty) {
      this.cancelBuild();
      return;
    }
    this.commitBuildValue(value);
  }

  /** Abandon the in-progress chip. */
  cancelBuild(): void {
    this.#building.set(null);
    this.#returnToInput();
  }

  // ---------------------------------------------------------------------------
  // The input — a combobox over one list: Find “text”, then the conditions that can be added
  // ---------------------------------------------------------------------------

  private readonly textInput = viewChild<ElementRef<HTMLInputElement>>('textInput');
  /** The list under the input. */
  readonly picker = viewChild(SdQueryFieldPicker);

  /** Text being typed. It becomes the term on Enter or Search; until then it is not part of the query. */
  readonly text = signal('');
  /** The term chip is being edited: its text is in the input and the chip is hidden. */
  readonly #editingTerm = signal(false);
  /** The chip the first Backspace on an empty input selected; the second one removes it. Focus stays in the input. */
  readonly #selected = signal<Filter | 'term' | null>(null);
  /** The pointer went down inside the bar, so a focus change that follows does not leave it. */
  #pressing = false;

  /** Text of the term chip; empty when there is none. */
  readonly term = computed(() => (this.resolvedShowSearch() && !this.#editingTerm() ? this.search().trim() : ''));
  readonly selectedIndex = computed(() => {
    const selected = this.#selected();
    return selected && selected !== 'term' ? this.filters().indexOf(selected) : -1;
  });
  readonly termSelected = computed(() => this.#selected() === 'term' && !!this.term());
  /** Read to the user when Backspace selects a chip. */
  readonly selectedStatus = computed(() => {
    const filter = this.filters()[this.selectedIndex()];
    const label = filter ? this.#labelOf(filter) : this.termSelected() ? this.term() : '';
    return label ? this.#i18n.t('core.component.query-bar.chip-selected', { label }) : '';
  });
  readonly placeholder = computed(() =>
    this.term() || this.#editingTerm() || this.building() || this.#lastChip() >= 0 ? '' : this.inputLabel()
  );
  /** The list has something to show: conditions, or an answer to the text. */
  readonly listable = computed(() => this.pickerFields().length > 0 || !!this.text().trim());
  /** Nothing can be typed: no conditions at all and no search. */
  readonly inputDisabled = computed(() => !this.resolvedShowSearch() && this.resolvedFields().length === 0);

  #labelOf(filter: Filter): string {
    return this.fieldOf(filter)?.label ?? ('field' in filter ? (filter.field as string) : '');
  }

  /** Index of the last chip that is drawn. Inline mode draws no chip for a field the bar does not know. */
  readonly #lastChip = computed(() => {
    const filters = this.filters();
    const inline = this.resolvedMode() === 'inline';
    for (let index = filters.length - 1; index >= 0; index--) if (!inline || this.fieldOf(filters[index])) return index;
    return -1;
  });

  focusInput(): void {
    afterNextRender(() => this.textInput()?.nativeElement.focus(), { injector: this.#injector });
  }

  /** A condition was picked in the list: inline builds a chip from it, popover adds a chip and opens it. */
  onPick(field: SdQueryField): void {
    this.text.set('');
    this.#editingTerm.set(false);
    if (this.resolvedMode() === 'inline') this.beginBuild(field);
    else this.#addFilter(field, this.textInput()?.nativeElement);
  }

  /** Opens the list under the input, keeping focus in the input. */
  openList(): void {
    const input = this.textInput()?.nativeElement;
    const picker = this.picker();
    if (!input || !picker || input.disabled || !this.listable() || picker.panel().isOpen()) return;
    picker.setQuery(this.text());
    picker.panel().open(input, { focus: false });
  }

  onInput(text: string): void {
    this.#selected.set(null);
    this.text.set(text);
    this.picker()?.setQuery(text);
    this.openList();
  }

  onInputKeydown(event: KeyboardEvent): void {
    const picker = this.picker();
    // why: đang soạn bằng bộ gõ (tiếng Việt, Nhật, Hàn, Trung) thì Enter, mũi tên, Backspace là của bộ gõ. Safari phát Enter kết
    // thúc soạn với `isComposing` đã false nhưng keyCode vẫn 229.
    if (!picker || event.isComposing || event.keyCode === 229) return;
    const open = picker.panel().isOpen();
    const selected = this.#selected();
    if (event.key !== 'Backspace' && event.key !== 'Delete' && event.key !== 'Shift') this.#selected.set(null);
    switch (event.key) {
      case 'ArrowDown':
        this.openList();
        // Alt+ArrowDown only opens; ArrowDown also points at a row.
        if (open || !event.altKey) picker.move(1);
        break;
      case 'ArrowUp':
        if (!open) return;
        picker.move(-1);
        break;
      case 'Enter':
        this.#enter(picker, open);
        break;
      case 'Escape':
        if (open) picker.panel().close('escape');
        else if (this.text() || this.#editingTerm()) this.#restoreTerm();
        else if (!selected) return;
        event.stopPropagation();
        break;
      case 'Backspace':
      case 'Delete':
        if (this.text() || (event.key === 'Delete' && !selected)) return;
        // why: giữ phím để xoá hết chữ thì không xoá lan sang chip.
        if (!event.repeat) this.#removeBackwards(selected);
        break;
      case 'Tab':
        if (open) picker.panel().close('tab');
        return;
      default:
        return;
    }
    event.preventDefault();
  }

  /** Enter: the row the list points at; with no text, Search. With the list closed the text still means what its first row says. */
  #enter(picker: SdQueryFieldPicker, open: boolean): void {
    const text = this.text().trim();
    if (!open && text) picker.setQuery(text);
    if ((open || text) && picker.pickActive()) return;
    // why: không có ô tìm thì chữ chỉ để lọc điều kiện; không khớp điều kiện nào thì Enter không làm gì.
    if (text && !this.resolvedShowSearch()) return;
    picker.panel().close('select');
    this.applySearch();
  }

  /** Backspace on an empty input: first selects the last chip, then removes it. Pinned, required and disabled chips stay. */
  #removeBackwards(selected: Filter | 'term' | null): void {
    const index = this.#lastChip();
    const last = this.term() ? 'term' : (this.filters()[index] ?? null);
    if (!last || (last !== 'term' && (this.isPinned(last) || this.fieldOf(last)?.disabled))) return;
    if (selected !== last) {
      this.#selected.set(last);
      return;
    }
    this.#selected.set(null);
    if (last === 'term') this.removeTerm();
    else this.removeFilter(index);
  }

  /** The term chip was clicked: its text goes back into the input. Escape, or leaving the bar, gives the chip back. */
  editTerm(): void {
    this.#selected.set(null);
    this.text.set(this.search());
    this.#editingTerm.set(true);
    afterNextRender(
      () => {
        const input = this.textInput()?.nativeElement;
        input?.focus();
        input?.setSelectionRange(input.value.length, input.value.length);
      },
      { injector: this.#injector }
    );
  }

  /** × of the term chip. Waits for Search, or applies at once with `applyOn: 'commit'`. */
  removeTerm(): void {
    this.setSearch('');
    if (this.resolvedApplyOn() === 'commit' && this.actions().valid()) this.#applyChange();
    this.focusInput();
  }

  /** Drops the text being typed; the term chip it came from shows again. */
  #restoreTerm(): void {
    this.text.set('');
    this.#editingTerm.set(false);
  }

  /** The text being typed becomes the term. Emptied while editing the term: no term any more. */
  #takeText(): void {
    if (!this.resolvedShowSearch()) return;
    const text = this.text().trim();
    if (text || this.#editingTerm()) this.setSearch(text);
    this.#restoreTerm();
  }

  /** Closes the editor of a chip, which confirms it. */
  #confirmEditor(): void {
    const editing = this.editingIndex();
    if (editing !== null) this.popoverChips()[editing]?.closeMenu();
    // why: chip inline xác nhận khi rời ô; bấm nút bằng script hoặc trên Safari không làm ô mất focus.
    const active = this.#host.nativeElement.ownerDocument.activeElement;
    if (active instanceof HTMLElement && this.#host.nativeElement.contains(active) && active.closest(VALUE_EDITOR)) active.blur();
  }

  /** A click on the empty part of the box focuses the input and opens the list. */
  onMainClick(event: MouseEvent): void {
    this.#pressing = false;
    const target = event.target as Element | null;
    if (!target?.matches('.c-query-bar__box, .c-query-bar__main, .c-query-bar__icon, .c-query-bar__icon *')) return;
    this.textInput()?.nativeElement.focus();
    this.openList();
  }

  onPointerDown(): void {
    this.#pressing = true;
    // why: thả chuột ở ngoài thanh thì không có click nào ở đây. Focus đã đổi xong từ lúc nhấn xuống.
    const listening = new AbortController();
    const release = (): void => {
      this.#pressing = false;
      listening.abort();
    };
    for (const type of ['pointerup', 'pointercancel']) {
      this.#host.nativeElement.ownerDocument.addEventListener(type, release, { capture: true, signal: listening.signal });
    }
  }

  onFocusIn(event: FocusEvent): void {
    this.#pressing = false;
    this.#editorFocused.set(!!(event.target as Element).closest(VALUE_EDITOR));
  }

  onFocusOut(event: FocusEvent): void {
    this.#selected.set(null);
    this.#editorFocused.set(false);
    // why: bấm Tìm kiếm cũng làm ô mất focus, và chữ đang sửa phải còn đó để nút lấy. Cửa sổ mất focus thì ô vẫn là activeElement.
    const stays = event.target === this.#host.nativeElement.ownerDocument.activeElement;
    if (this.#pressing || stays || this.#host.nativeElement.contains(event.relatedTarget as Node | null)) return;
    if (this.#editingTerm()) this.#restoreTerm();
  }

  /**
   * After a chip is finished (value committed, build cancelled) focus goes back to the input, without opening the list —
   * unless the user has moved focus somewhere else meanwhile.
   */
  #returnToInput(): void {
    if (this.resolvedMode() !== 'inline') return;
    afterNextRender(
      () => {
        const host = this.#host.nativeElement;
        const active = host.ownerDocument.activeElement;
        if (active && active !== host.ownerDocument.body && !host.querySelector('.c-query-bar__main')?.contains(active)) return;
        this.textInput()?.nativeElement.focus();
      },
      { injector: this.#injector }
    );
  }

  /**
   * Commit both ends of a BETWEEN range at once — called from `<sd-query-inline-chip>`'s
   * `(commitRange)` output when the user picks a date range.
   * why: sd-date-range emits {from,to} via (sdChange) — single call thay cho cặp
   * setFilterRangeFrom / setFilterRangeTo cũ (đã bỏ).
   */
  setFilterRange(i: number, ev: { from: unknown; to: unknown } | null): void {
    this.updateFilter(i, { data: ev ?? { from: null, to: null } } as Partial<Filter>);
  }

  // ---------------------------------------------------------------------------
  // Mutations
  // ---------------------------------------------------------------------------

  addFilter(field: SdQueryField): void {
    this.#addFilter(field);
  }

  #addFilter(field: SdQueryField, returnFocusTo?: HTMLElement): void {
    const operator = sdQueryDefaultOperator(field);
    const data = SD_QUERY_MULTI_OPERATORS.includes(operator) ? [] : null;
    const next: Filter = { field: field.key as any, operator, data } as Filter;
    const newIndex = this.filters().length;
    this.filters.set([...this.filters(), next]);
    // why: user added a field — open its edit popover immediately so they can pick
    // operator + value in one continuous flow (no second click required).
    afterNextRender(() => this.popoverChips()[newIndex]?.openMenu(returnFocusTo), { injector: this.#injector });
  }

  /**
   * Opens the editor of `key` — for a host control outside the bar, such as a table header icon.
   * Popover mode opens the chip's popover, adding the chip first when the field has none; inline
   * mode focuses the chip or starts building one. `returnFocusTo` receives focus when the popover
   * closes, instead of the chip.
   */
  openField(key: string, returnFocusTo?: HTMLElement | null): void {
    const field = this.fieldByKey()[key];
    if (!field) return;
    const index = this.filters().findIndex(filter => 'field' in filter && filter.field === key);
    if (this.resolvedMode() === 'inline') {
      if (index < 0) this.beginBuild(field);
      else afterNextRender(() => this.#focusInlineChip(index), { injector: this.#injector });
      return;
    }
    if (index < 0) {
      this.#addFilter(field, returnFocusTo ?? undefined);
      return;
    }
    const chip = this.popoverChips()[index];
    // why: icon ở header bấm lần nữa khi popover của nó đang mở thì đóng lại — menu Material trước đây có backdrop nuốt lần bấm đó
    // và đóng menu; panel mới không có backdrop.
    if (chip?.isOpen()) chip.closeMenu();
    else chip?.openMenu(returnFocusTo ?? undefined);
  }

  /**
   * Clear: the host's `onClearAll` when given, else the built-in clearAll() plus the term, which applies once when there
   * was something to clear — also with `applyOn: 'search'`, where the host would otherwise keep filtering by chips that are
   * gone. Like Search, it does not apply there while a required field is empty. Text being typed and a chip that is half
   * built or being edited are dropped first.
   */
  onClearClick(): void {
    // why: bảng hoãn cập nhật thanh khi còn chip đang dựng hoặc đang sửa; không đóng trước thì Bỏ lọc để lại chip cũ.
    this.#dropDrafts();
    const host = this.ɵactions();
    if (host) {
      host.clear();
      return;
    }
    const onClearAll = this.option()?.onClearAll;
    if (onClearAll) {
      this.#chipsAtHostClear = this.filters();
      onClearAll();
      return;
    }
    const changed = this.#active();
    this.clearAll();
    if (this.resolvedShowSearch()) this.setSearch('');
    if (changed && (this.resolvedApplyOn() === 'commit' || this.canSearch())) this.triggerApply();
  }

  /** Forgets what is not in the models yet: the text being typed, a half built chip, and the chip being edited (not confirmed). */
  #dropDrafts(): void {
    this.text.set('');
    this.#editingTerm.set(false);
    this.#selected.set(null);
    this.#building.set(null);
    const editing = this.editingIndex();
    if (editing === null) return;
    // why: null trước rồi mới đóng — commit mà popover phát khi đóng phải bị bỏ qua.
    this.editingIndex.set(null);
    this.popoverChips()[editing]?.closeMenu();
  }

  /** ✕ in the box is about to hide because nothing is left to clear: its focus goes to the input. */
  #passClearFocusOn(): void {
    const host = this.#host.nativeElement;
    if (!host.querySelector('.c-query-bar__clear')?.contains(host.ownerDocument.activeElement)) return;
    this.focusInput();
  }

  /** Swap the field of an existing chip — reset operator + value to the new field's defaults. */
  changeFilterField(index: number, field: SdQueryField): void {
    const list = [...this.filters()];
    if (index < 0 || index >= list.length) return;
    const operator = sdQueryDefaultOperator(field);
    const data = SD_QUERY_MULTI_OPERATORS.includes(operator) ? [] : null;
    list[index] = { field: field.key as any, operator, data } as Filter;
    this.filters.set(list);
    // why: re-open the chip's popover on the next render so the user can pick operator + value for the new field
    // without a second click.
    afterNextRender(() => this.popoverChips()[index]?.openMenu(), { injector: this.#injector });
  }

  updateFilter(index: number, patch: Partial<Filter>): void {
    const list = [...this.filters()];
    if (index < 0 || index >= list.length) return;
    const previous = list[index];
    const next = { ...previous, ...patch } as Filter;
    // why: cùng một dòng logic, chỉ đổi data/operator → giữ nguyên track key để chip được patch
    // tại chỗ thay vì huỷ + dựng lại.
    this.#inheritRowId(previous, next);
    list[index] = next;
    this.filters.set(list);
  }

  updateFilterData(index: number, data: unknown): void {
    this.updateFilter(index, { data } as Partial<Filter>);
  }

  removeFilter(index: number): void {
    const list = [...this.filters()];
    if (index < 0 || index >= list.length) return;
    const removed = list[index];
    if (this.isPinned(removed)) return;
    const editing = this.editingIndex();
    // why: `editingIndex` là chỉ số vào mảng filters, nên mọi lần xoá ở vị trí <= nó đều làm nó
    // lệch. Trước đây chỉ xử lý trường hợp bằng nhau → xoá một chip ĐỨNG TRƯỚC khiến editingIndex
    // trỏ lố 1 ô và `onChipPopoverCommit` ghi giá trị staged vào SAI filter.
    if (editing !== null && index <= editing) {
      if (index === editing) {
        // why: null trước rồi mới đóng — commit mà menu phát khi đóng phải bị bỏ qua (chip sắp mất),
        // nếu không `applyOn: 'commit'` sẽ áp dụng giá trị nháp của một chip đang bị xoá.
        this.editingIndex.set(null);
        this.popoverChips()[index]?.closeMenu();
      } else {
        this.editingIndex.set(editing - 1);
      }
    }
    const focusInside = this.#host.nativeElement.contains(this.#host.nativeElement.ownerDocument.activeElement);
    list.splice(index, 1);
    this.filters.set(list);
    if (focusInside) this.#focusAfterRemoval();
    if (this.resolvedApplyOn() === 'commit' && this.isFilterActive(removed)) this.#applyChange();
  }

  /** The chip took the focused × away with it: focus goes to the input, as after removing the term. */
  #focusAfterRemoval(): void {
    afterNextRender(
      () => {
        const { activeElement, body } = this.#host.nativeElement.ownerDocument;
        if (!activeElement || activeElement === body) this.focusInput();
      },
      { injector: this.#injector }
    );
  }

  /**
   * Empties the bar (handoff B2). Required chips stay as they are (operator and value); pinned chips stay, reset to their
   * field's default operator and no value; other chips go.
   */
  clearAll(): void {
    if (this.filters().length === 0) return;
    const kept: Filter[] = [];
    for (const filter of this.filters()) {
      const field = this.fieldOf(filter);
      if (field?.required) {
        kept.push(filter);
        continue;
      }
      if (!field?.pinned) continue;
      const next = this.#emptyChip(field);
      this.#inheritRowId(filter, next);
      kept.push(next);
    }
    this.filters.set(this.#withLockedChips(kept, this.resolvedFields()));
    this.editingIndex.set(null);
  }

  /** A chip of `field` with its default operator and no value. */
  #emptyChip(field: SdQueryField): Filter {
    const operator = sdQueryDefaultOperator(field);
    return { field: field.key as any, operator, data: SD_QUERY_MULTI_OPERATORS.includes(operator) ? [] : null } as Filter;
  }

  /**
   * B1: every pinned or required field has a chip. Missing ones are added empty; the locked chips then come first in
   * field order, the others keep their order. Returns `filters` itself when nothing is missing.
   */
  #withLockedChips(filters: Filter[], fields: SdQueryField[]): Filter[] {
    const locked = fields.filter(field => this.isLocked(field));
    if (!locked.length) return filters;
    const chips = new Map<string, Filter>();
    for (const filter of filters) if ('field' in filter && !chips.has(filter.field as string)) chips.set(filter.field as string, filter);
    if (locked.every(field => chips.has(field.key as string))) return filters;
    const keys = new Set(locked.map(field => field.key as string));
    return [
      ...locked.map(field => chips.get(field.key as string) ?? this.#emptyChip(field)),
      ...filters.filter(filter => !('field' in filter) || !keys.has(filter.field as string)),
    ];
  }

  setLogic(value: SdQueryLogic): void {
    if (this.logic() === value) return;
    this.logic.set(value);
  }

  /** Sets the term without applying it. */
  setSearch(value: string): void {
    if (this.search() === value) return;
    this.search.set(value);
  }

  /**
   * Search, or Enter in the input: confirms the chip being edited, turns the text being typed into the term, then applies
   * once — unless a required field is still empty, where everything stays entered and waits.
   */
  applySearch(): void {
    this.ɵsubmitting = true;
    try {
      this.#confirmEditor();
      this.#takeText();
    } finally {
      this.ɵsubmitting = false;
    }
    this.#apply();
  }

  /** Emits `(queryChange)` and `(apply)` with what the bar holds. Text still being typed is not part of it. */
  triggerApply(): void {
    if (this.ɵactions()) return;
    this.#emitApply(this.#buildQuery());
  }

  /** Applies once, unless a required field is empty. */
  #apply(): void {
    if (!this.actions().valid()) return;
    const host = this.ɵactions();
    if (host) host.submit();
    else this.triggerApply();
  }

  /** A chip, or the term chip, changed and `applyOn` is `'commit'`. In a table the write itself tells the table. */
  #applyChange(): void {
    if (!this.ɵsubmitting) this.triggerApply();
  }

  #emitApply(q: SdQuery): void {
    this.#appliedParts.set(ɵsdQueryParts(q));
    // why: single deferred trigger — fire both the change notification and the reload
    // signal once, from here only (mutations no longer emit).
    this.option()?.onQueryChange?.(q);
    this.queryChange.emit(q);
    this.option()?.onApply?.(q);
    this.apply.emit(q);
  }

  // ---------------------------------------------------------------------------
  // Chip popover — delegate staging to `<sd-query-chip-popover>` child.
  // ---------------------------------------------------------------------------

  /**
   * Called when a popover-mode chip is clicked — set editingIndex and seed the
   * child popover's staging signals from the chip's Filter.
   */
  openChipPopover(index: number): void {
    const filter = this.filters()[index];
    if (!filter || !('field' in filter)) return;
    this.editingIndex.set(index);
    const field = this.fieldByKey()[filter.field as string];
    this.chipPopover()?.seed(filter, field, index);
  }

  /**
   * Receive `(commit)` from the child popover — splice into filters, null the index. With
   * `applyOn: 'commit'` a changed chip applies at once, and an unpinned chip that closes empty is
   * dropped (applying only when it had a value before).
   */
  onChipPopoverCommit(next: Filter): void {
    const idx = this.editingIndex();
    if (idx === null) return;
    const list = [...this.filters()];
    const previous = list[idx];
    if (!previous) return;
    const commit = this.resolvedApplyOn() === 'commit';
    if (commit && !this.isPinned(next) && !this.isFilterActive(next)) {
      list.splice(idx, 1);
      this.filters.set(list);
      this.editingIndex.set(null);
      if (this.isFilterActive(previous)) this.#applyChange();
      return;
    }
    // why: popover chỉ đổi operator + value của CHÍNH chip đó → giữ track key, nếu không chip sẽ
    // bị huỷ ngay lúc panel đóng (trigger của overlay biến mất giữa chừng).
    this.#inheritRowId(previous, next);
    list[idx] = next;
    this.filters.set(list);
    this.editingIndex.set(null);
    if (commit && this.#changed(previous, next)) this.#applyChange();
  }

  // ---------------------------------------------------------------------------
  // Internals
  // ---------------------------------------------------------------------------

  #buildQuery(): SdQuery {
    return {
      filters: this.filters(),
      logic: this.logic(),
      ...(this.resolvedShowSearch() ? { search: this.search() } : {}),
    };
  }

  /** Operator or value changed. Two empty chips with the same operator count as unchanged. */
  #changed(previous: Filter, next: Filter): boolean {
    if (previous.operator !== next.operator) return true;
    const wasActive = this.isFilterActive(previous);
    if (wasActive !== this.isFilterActive(next)) return true;
    if (!wasActive) return false;
    try {
      return Utilities.canonicalStringify((previous as any).data) !== Utilities.canonicalStringify((next as any).data);
    } catch {
      return true;
    }
  }

  #applyIfChanged(previous: Filter | undefined, next: Filter | undefined): void {
    if (this.resolvedApplyOn() === 'commit' && previous && next && this.#changed(previous, next)) this.#applyChange();
  }

  /** Focus the first control of the inline chip at `index` (chips render in `filters` order). */
  #focusInlineChip(index: number): void {
    const chips = this.#host.nativeElement.querySelectorAll('sd-query-inline-value-chip, sd-query-inline-chip');
    chips[index]?.querySelector<HTMLElement>('input, button, [tabindex]:not([tabindex="-1"])')?.focus();
  }
}
