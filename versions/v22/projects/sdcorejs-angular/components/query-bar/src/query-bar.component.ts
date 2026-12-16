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
import { ɵSdSearchField, ɵSdSearchFieldInputDirective } from '@sdcorejs/angular/forms/directives';
import { MatTooltipModule } from '@angular/material/tooltip';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdDateTimeService } from '@sdcorejs/angular/services/date-time';
import { Utilities } from '@sdcorejs/utils/fns';
import { Filter, Operator } from '@sdcorejs/utils/models';

import { SdQueryActionsBar } from './components/actions-bar/actions-bar.component';
import { SdQueryBuildChip } from './components/build-chip/build-chip.component';
import { SdQueryChipPopover } from './components/chip-popover/chip-popover.component';
import { SdQueryFieldPicker } from './components/field-picker/field-picker.component';
import { SdQueryInlineChip } from './components/inline-chip/inline-chip.component';
import { SdQueryInlineValueChip } from './components/inline-value-chip/inline-value-chip.component';
import { SdQueryPopoverChip } from './components/popover-chip/popover-chip.component';
import { ɵSdQueryPanelGroup, ɵSdQueryPanelTriggerDirective } from './components/panel/query-panel';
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

@Component({
  selector: 'sd-query-bar',
  templateUrl: './query-bar.component.html',
  styleUrls: ['./query-bar.component.scss', './query-bar.controls.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  // why: ba panel của thanh (field picker, chip popover, bộ lọc đã lưu) dùng chung một nhóm — mở panel này thì panel kia
  // đóng (handoff mục 2.2).
  providers: [ɵSdQueryPanelGroup],
  // why: bấm vào chỗ trống của vùng chip (mode inline) mở danh sách field của ô Thêm điều kiện (handoff mục 8); Backspace /
  // Delete trên chip đang được trỏ từ ô đó thì xoá chip. Nghe trên host — vùng chip chỉ là khung, không nhận focus.
  host: {
    '(click)': 'onMainClick($event)',
    '(keydown)': 'onMainKeydown($event)',
  },
  imports: [
    SdIcon,
    CommonModule,
    MatTooltipModule,
    ɵSdQueryPanelTriggerDirective,
    ɵSdSearchField,
    ɵSdSearchFieldInputDirective,
    SdQueryActionsBar,
    SdQueryBuildChip,
    SdQueryChipPopover,
    SdQueryFieldPicker,
    SdQueryInlineChip,
    SdQueryInlineValueChip,
    SdQueryPopoverChip,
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

  /** Free-text search string. Two-way bindable via `[(search)]`. Only shown when `showSearch=true`. */
  readonly search = model<string>('');
  // why: chữ trong ô tìm trước khi người dùng bắt đầu gõ — đổi chip ở applyOn 'commit' áp dụng giá trị này, không áp
  // dụng phần đang gõ dở. `null`: không có gì đang gõ.
  #searchBase: string | null = null;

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

  /** Show free-text search input on the left. */
  readonly showSearch = input(false, { transform: booleanAttribute });

  /** Show the saved-filters menu button on the right. Needs `[savedFiltersKey]`: without it there is no button. */
  readonly showSavedFilters = input(false, { transform: booleanAttribute });

  /**
   * Namespace key for persisting saved filters to `localStorage`. When set, the saved-filters
   * dropdown loads/saves under `sd-query-bar:savedFilters:<key>`. Leave undefined to disable.
   */
  readonly savedFiltersKey = input<string | undefined>(undefined);

  /**
   * Snapshot of the current query — fed into `<sd-query-saved-filters-menu [query]>` so
   * saving a filter captures live filters/logic/search.
   */
  readonly currentQuery = computed<SdQuery>(() => this.#buildQuery());

  readonly #parts = computed(() => ɵsdQueryParts(this.currentQuery()), { equal: ɵsdSameQueryParts });
  readonly #appliedParts = signal<ɵSdQueryParts>(new Map(), { equal: ɵsdSameQueryParts });
  /** What the bar holds after the last edit made on it, or after the last write of the host that was taken over. */
  #knownParts: ɵSdQueryParts = new Map();
  #hostWriting = false;
  /** The chips when Clear was handed to `onClearAll`, until the host writes new ones or the user edits again. */
  #chipsAtHostClear: Filter[] | null = null;

  /**
   * The bar holds changes that were not applied yet: the dot on Search. A value the host writes (`filters`, `logic`,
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

  /** Offer Clear: the ✕ button, or the first item of the menu when there are saved filters. */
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

  /** Placeholder của ô tìm kiếm tự do bên trái; `option.searchPlaceholder` thắng i18n. */
  readonly searchPlaceholder = computed(
    () => this.option()?.searchPlaceholder ?? this.#i18n.t('core.component.query-bar.search-placeholder')
  );
  /** Tên của ô tìm cho trình đọc màn hình: `option.searchPlaceholder` nếu host đặt, không thì key `search`. */
  readonly searchLabel = computed(() => this.option()?.searchPlaceholder ?? this.#i18n.t('core.component.query-bar.search'));
  /** Nhãn nút xoá của ô tìm. */
  readonly searchClearLabel = computed(() => this.#i18n.t('core.component.query-bar.search-clear'));
  /** Nhãn và placeholder của ô Thêm điều kiện (mode inline). */
  readonly addConditionLabel = computed(() => this.#i18n.t('core.component.query-bar.add-condition'));
  /** Chữ trên chip ghim đang rỗng. */
  readonly allLabel = computed(() => this.#i18n.t('core.component.query-bar.all'));
  /** Chữ trên chip bắt buộc đang rỗng — "Tất cả" sai nghĩa khi field không cho phép bỏ trống. */
  readonly selectValueLabel = computed(() => this.#i18n.t('core.component.query-bar.placeholder.select-value'));
  /** Tooltip nút "+" khi consumer chưa khai `fields`. */
  readonly noFieldsLabel = computed(() => this.#i18n.t('core.component.query-bar.no-fields'));
  /** Tooltip nút "+" ở trạng thái bình thường. */
  readonly addFilterLabel = computed(() => this.#i18n.t('core.component.query-bar.add-filter'));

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
  readonly resolvedApplyOn = computed(() => this.option()?.applyOn ?? 'search');
  readonly resolvedAppearance = computed(() => this.option()?.appearance ?? 'default');
  /**
   * Nothing to clear. With the built-in clearAll(): no chip but required ones has a value (handoff B2), or the host says
   * so. With `onClearAll` the host knows what it clears: its `clearDisabled` decides, or any chip without it.
   */
  readonly resolvedClearDisabled = computed(() => {
    const option = this.option();
    if (option?.onClearAll) return option.clearDisabled ?? this.filters().length === 0;
    return !!option?.clearDisabled || this.activeCount() === 0;
  });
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

    // why: ✕ ẩn đi khi không còn gì để bỏ. Theo dõi chính lúc đó vì `onClearAll` có thể xoá muộn (hỏi xác nhận, gọi API).
    effect(() => {
      if (this.resolvedClearDisabled()) untracked(() => this.#passClearFocusOn());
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
      if (part === 'search') this.#searchBase = null;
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

  /** Field keys already chained on a chip — the picker greys these out. */
  readonly usedFieldKeys = computed<Set<string>>(() => {
    const set = new Set<string>();
    for (const f of this.filters()) {
      if ('field' in f && typeof f.field === 'string') set.add(f.field);
    }
    return set;
  });

  /** Fields the user can add: pinned and required fields always have their chip, so the picker leaves them out. */
  readonly pickerFields = computed<SdQueryField[]>(() => {
    const fields = this.resolvedFields();
    // why: giữ nguyên ref khi không có field ghim / bắt buộc để picker (OnPush) không bị dirty vô cớ.
    return fields.some(field => this.isLocked(field)) ? fields.filter(field => !this.isLocked(field)) : fields;
  });

  /** "+" is disabled when nothing is left to add. */
  readonly addDisabled = computed(() => {
    const fields = this.pickerFields();
    const used = this.usedFieldKeys();
    return fields.length === 0 || fields.every(field => used.has(field.key as string));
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

  /** Render the global AND/OR connector text between chips when `logic === 'OR'`. */
  readonly showOrConnector = computed(() => this.resolvedShowLogicToggle() && this.logic() === 'OR' && this.filters().length >= 2);

  /**
   * "Save current filter" needs something to save: a chip with a value (required chips included — Bước 0, decision 2)
   * or text in the search box.
   */
  readonly canSaveFilter = computed(
    () => this.filters().some(filter => this.isFilterActive(filter)) || (this.resolvedShowSearch() && this.search().trim().length > 0)
  );

  /** Search is locked only while a required field is empty: an emptied bar must stay applicable. */
  readonly canSearch = computed(() => this.invalidFields().length === 0);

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
    if (this.resolvedApplyOn() === 'commit' && this.isFilterActive(next)) this.#applyChipChange();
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
      this.#returnToAddInput();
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
      this.#returnToAddInput();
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
    this.#returnToAddInput();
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
    this.#returnToAddInput();
  }

  // ---------------------------------------------------------------------------
  // Inline mode — "Add condition" combobox (handoff section 8)
  // ---------------------------------------------------------------------------

  /** The "Add condition" input (inline mode). */
  private readonly addInput = viewChild<ElementRef<HTMLInputElement>>('addInput');
  /** The field picker the box drives. */
  private readonly addPicker = viewChild(SdQueryFieldPicker);
  /** Text typed in the box — filters the field list. */
  readonly addQuery = signal('');
  /** The chip the first Backspace on an empty box moved focus to; a second Backspace removes it. */
  #pendingRemove: { element: HTMLElement; index: number } | null = null;

  /** A field was picked in the field picker: inline builds a chip from it, popover adds a chip and opens it. */
  onPick(field: SdQueryField): void {
    if (this.resolvedMode() !== 'inline') {
      this.addFilter(field);
      return;
    }
    this.addQuery.set('');
    this.beginBuild(field);
  }

  /** Opens the field list under the box, keeping focus in the box (combobox). */
  openAddList(): void {
    const input = this.addInput()?.nativeElement;
    const picker = this.addPicker();
    if (!input || !picker || input.disabled || picker.panel().isOpen()) return;
    picker.setQuery(this.addQuery());
    picker.panel().open(input, { focus: false });
  }

  /** Typing filters the list and opens it; the first enabled match is pointed at. */
  onAddInput(text: string): void {
    this.addQuery.set(text);
    this.addPicker()?.setQuery(text);
    this.openAddList();
  }

  onAddKeydown(event: KeyboardEvent): void {
    const picker = this.addPicker();
    if (!picker) return;
    const open = picker.panel().isOpen();
    switch (event.key) {
      case 'ArrowDown':
        if (!open) {
          this.openAddList();
          // Alt+ArrowDown only opens; ArrowDown also points at the first option.
          if (!event.altKey) picker.move(1);
        } else picker.move(1);
        break;
      case 'ArrowUp':
        if (!open) return;
        picker.move(-1);
        break;
      case 'Enter':
        if (open) {
          if (!picker.pickActive()) return;
        } else if (!this.addQuery()) {
          // why: ô rỗng, danh sách đóng — Enter là "Tìm kiếm" của thanh, bị chặn khi còn field bắt buộc rỗng.
          this.applySearch();
        } else return;
        break;
      case 'Escape':
        if (!open && !this.addQuery()) return;
        if (open) picker.panel().close('escape');
        this.addQuery.set('');
        event.stopPropagation();
        break;
      case 'Backspace':
        if (this.addQuery()) return;
        this.#focusLastChip();
        break;
      case 'Tab':
        if (open) picker.panel().close('tab');
        return;
      default:
        return;
    }
    event.preventDefault();
  }

  /** A click on the empty part of the chip area (inline mode) focuses the box and opens the list. */
  onMainClick(event: MouseEvent): void {
    const target = event.target as Element | null;
    if (this.resolvedMode() !== 'inline' || !target?.classList.contains('c-query-bar__main')) return;
    this.addInput()?.nativeElement.focus();
    this.openAddList();
  }

  /** Backspace / Delete on the chip the box pointed at removes it — never a required or pinned chip. */
  onMainKeydown(event: KeyboardEvent): void {
    const pending = this.#pendingRemove;
    if (!pending || event.target !== pending.element) return;
    if (event.key !== 'Backspace' && event.key !== 'Delete') {
      this.#pendingRemove = null;
      return;
    }
    event.preventDefault();
    const filter = this.filters()[pending.index];
    if (!filter || this.isPinned(filter) || this.fieldOf(filter)?.disabled) return;
    this.#pendingRemove = null;
    this.removeFilter(pending.index);
    afterNextRender(() => this.addInput()?.nativeElement.focus(), { injector: this.#injector });
  }

  /** First Backspace on an empty box: focus the last chip so a second Backspace removes it. */
  #focusLastChip(): void {
    const rendered = this.#chipElements();
    const last = rendered[rendered.length - 1];
    if (!last) return;
    if (!last.element.hasAttribute('tabindex')) last.element.tabIndex = -1;
    last.element.focus();
    this.#pendingRemove = last;
  }

  /** The focusable wrapper of each rendered inline chip, with the index of its filter. */
  #chipElements(): { element: HTMLElement; index: number }[] {
    const elements = Array.from(
      this.#host.nativeElement.querySelectorAll<HTMLElement>(
        '.c-query-bar__main > sd-query-inline-value-chip .c-seamless, .c-query-bar__main > sd-query-inline-chip .c-token, .c-query-bar__main > sd-query-popover-chip .c-chip'
      )
    );
    // why: @for chỉ vẽ chip của field thanh biết — ghép phần tử thứ n với filter thứ n có field.
    const indexes = this.filters()
      .map((filter, index) => (this.fieldOf(filter) ? index : -1))
      .filter(index => index >= 0);
    return elements.map((element, position) => ({ element, index: indexes[position] })).filter(entry => entry.index !== undefined);
  }

  /**
   * After a chip is finished (value committed, build cancelled) focus goes back to the box, without opening the list —
   * unless the user has moved focus somewhere else meanwhile.
   */
  #returnToAddInput(): void {
    if (this.resolvedMode() !== 'inline') return;
    afterNextRender(
      () => {
        const active = document.activeElement;
        if (active && active !== document.body && !this.#host.nativeElement.contains(active)) return;
        this.addInput()?.nativeElement.focus();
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
   * Clear: the host's `onClearAll` when given, else the built-in clearAll(), which applies once when it emptied a chip
   * that had a value (R2 G-10) — also with `applyOn: 'search'`, where the host would otherwise keep filtering by chips
   * that are gone. Like Search, it does not apply there while a required field is empty. A chip that is half built or
   * being edited is dropped first.
   */
  onClearClick(): void {
    // why: bảng hoãn cập nhật thanh khi còn chip đang dựng hoặc đang sửa; không đóng trước thì Bỏ lọc để lại chip cũ.
    this.#building.set(null);
    const editing = this.editingIndex();
    if (editing !== null) {
      this.editingIndex.set(null);
      this.popoverChips()[editing]?.closeMenu();
    }
    const onClearAll = this.option()?.onClearAll;
    if (onClearAll) {
      this.#chipsAtHostClear = this.filters();
      onClearAll();
      return;
    }
    // why: activeCount đếm đúng các chip có giá trị mà clearAll sẽ làm rỗng hoặc bỏ (chip bắt buộc giữ nguyên) — bằng 0
    // thì clearAll không đổi điều kiện lọc nào nên không áp dụng.
    const changed = this.activeCount() > 0;
    this.clearAll();
    if (changed && (this.resolvedApplyOn() === 'commit' || this.canSearch())) this.#applyChipChange();
  }

  /** ✕ is about to hide because nothing is left to clear: its focus goes to Search, or to the first control of the bar. */
  #passClearFocusOn(): void {
    const host = this.#host.nativeElement;
    if (!host.querySelector('.c-clear-all')?.contains(host.ownerDocument.activeElement)) return;
    afterNextRender(
      () => {
        const find = (selector: string) => host.querySelector<HTMLElement>(selector);
        (
          find('.c-search-trigger button:not(:disabled)') ?? find('.c-query-bar__main :is(input, button, [tabindex="0"]):not(:disabled)')
        )?.focus();
      },
      { injector: this.#injector }
    );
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
    list.splice(index, 1);
    this.filters.set(list);
    if (this.resolvedApplyOn() === 'commit' && this.isFilterActive(removed)) this.#applyChipChange();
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

  setSearch(value: string): void {
    if (this.search() === value) return;
    if (this.#searchBase === null) this.#searchBase = this.search();
    this.search.set(value);
  }

  /** Clear button of the search box: empties the text and applies once (handoff 7.2). */
  clearSearch(): void {
    this.setSearch('');
    this.applySearch();
  }

  /** Escape in the search box: like the clear button when there is text; nothing on an empty box. */
  onSearchEscape(event: Event): void {
    if (!this.search()) return;
    event.preventDefault();
    this.clearSearch();
  }

  /** Enter in the search box: applies the typed text too, unless a required field is still empty. */
  applySearch(): void {
    if (this.invalidFields().length) return;
    this.triggerApply();
  }

  triggerApply(): void {
    this.#searchBase = null;
    this.#emitApply(this.#buildQuery());
  }

  /**
   * A chip change applied at once: every one with `applyOn: 'commit'`, and Clear in both modes. It keeps the search text
   * applied last: the text still being typed is applied by Enter or Search, like the quick search of sd-table.
   */
  #applyChipChange(): void {
    const query = this.#buildQuery();
    this.#emitApply(this.#searchBase !== null && 'search' in query ? { ...query, search: this.#searchBase } : query);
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
      if (this.isFilterActive(previous)) this.#applyChipChange();
      return;
    }
    // why: popover chỉ đổi operator + value của CHÍNH chip đó → giữ track key, nếu không chip sẽ
    // bị huỷ ngay lúc panel đóng (trigger của overlay biến mất giữa chừng).
    this.#inheritRowId(previous, next);
    list[idx] = next;
    this.filters.set(list);
    this.editingIndex.set(null);
    if (commit && this.#changed(previous, next)) this.#applyChipChange();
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
    if (this.resolvedApplyOn() === 'commit' && previous && next && this.#changed(previous, next)) this.#applyChipChange();
  }

  /** Focus the first control of the inline chip at `index` (chips render in `filters` order). */
  #focusInlineChip(index: number): void {
    const chips = this.#host.nativeElement.querySelectorAll('sd-query-inline-value-chip, sd-query-inline-chip');
    chips[index]?.querySelector<HTMLElement>('input, button, [tabindex]:not([tabindex="-1"])')?.focus();
  }
}
