import { InteractivityChecker } from '@angular/cdk/a11y';
import { CommonModule } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  Signal,
  signal,
  TemplateRef,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormGroup } from '@angular/forms';
import { SdButton } from '@sdcorejs/angular/components/button';
import { ɵSdQueryPanelButtonDirective, ɵSdSavedFiltersLead, ɵSdSavedFiltersPanel } from '@sdcorejs/angular/components/query-bar';
import { SdDate } from '@sdcorejs/angular/forms/date';
import { SdDateRange } from '@sdcorejs/angular/forms/date-range';
import { SdDatetime } from '@sdcorejs/angular/forms/datetime';
import { SdInput } from '@sdcorejs/angular/forms/input';
import { SdInputNumber } from '@sdcorejs/angular/forms/input-number';
import { SdSelect } from '@sdcorejs/angular/forms/select';
import { I18nService, SdTranslatePipe } from '@sdcorejs/angular/i18n';
import { SdDateTimeService } from '@sdcorejs/angular/services/date-time';
import { BrowserUtilities } from '@sdcorejs/utils/fns';
import { FilterValuesPipe } from '../../../pipes';
import { cloneTableFilterValue } from '../../../services/table-filter/table-filter-callbacks.util';
import { sameTableFilterValues } from '../../../services/table-filter/table-filter-value.util';
import {
  SdTableExternalFilter,
  SdTableOptionFilter,
  TableFilterRegister,
  TableFilterValue,
} from '../../../services/table-filter/table-filter.model';
import { isTableSavedFilter, TableSavedFilter } from '../../../services/table-saved-filters/table-saved-filters.util';

/**
 * Trạng thái và thao tác của cả hàng lọc, do bảng cấp vì chỉ bảng thấy đủ external filter, quick search và lọc dưới cột.
 * Một object ổn định mang signal: nút và menu tự đọc, bảng không phải tính lại binding theo trạng thái của component này.
 */
export interface ExternalFilterRow {
  /** Có filter khác giá trị mặc định: có gì để Bỏ lọc. */
  readonly changed: Signal<boolean>;
  /** Có giá trị lọc: có gì để lưu. */
  readonly filled: Signal<boolean>;
  /** Khoá localStorage của bộ lọc đã lưu; `undefined` là không bật. */
  readonly storageKey: Signal<string | undefined>;
  /** Bỏ lọc: mọi filter của bảng về mặc định. */
  clear(): void;
  /** Giá trị đang có trên hàng, kể cả chưa áp dụng, ở dạng lưu. */
  snapshot(): string;
  /** Điền một bộ lọc đã lưu vào hàng và áp dụng. */
  apply(value: string): void;
}

const copyExternalFilter = (value: TableFilterValue['externalFilter']): NonNullable<TableFilterValue['externalFilter']> => {
  try {
    return cloneTableFilterValue(value);
  } catch {
    // why: giá trị `custom` trỏ vòng (node cây có `parent`) thì không sao chép sâu được; giữ tham chiếu từng field.
    return { ...value };
  }
};

@Component({
  selector: 'external-filter',
  templateUrl: './external-filter.component.html',
  styleUrl: './external-filter.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  // why: khi đứng riêng, host chính là hàng lọc và là landmark tìm kiếm duy nhất của hàng. Khi gộp vào
  // quick search, host ẩn; hai template bên dưới được bảng chèn sang hàng quick search.
  host: {
    '[class.sd-external-filter-row]': 'standalone()',
    '[attr.role]': "standalone() ? 'search' : null",
    '[attr.aria-label]': 'standalone() ? landmarkLabel() : null',
  },
  imports: [
    CommonModule,
    SdInput,
    SdInputNumber,
    SdSelect,
    SdDate,
    SdDatetime,
    SdDateRange,
    SdButton,
    ɵSdSavedFiltersPanel,
    ɵSdQueryPanelButtonDirective,
    FilterValuesPipe,
    SdTranslatePipe,
  ],
})
export class ExternalFilterComponent {
  // ==========================================
  // 1. SIGNAL INPUTS
  // ==========================================
  autoIdInput = input<string | null | undefined>(undefined, { alias: 'autoId' });
  filter = input<SdTableOptionFilter | undefined>(undefined);
  externalFilters = input<SdTableExternalFilter[] | null | undefined>([]);
  filterRegister = input<TableFilterRegister | undefined>(undefined);
  /**
   * `true`: bảng chèn `fieldsTemplate` / `actionsTemplate` vào hàng quick search; host ẩn và không tự render hàng.
   * Form, giá trị và trạng thái vẫn ở component này.
   */
  embedded = input(false, { transform: booleanAttribute });
  readonly row = input<ExternalFilterRow | undefined>(undefined);

  // ==========================================
  // 2. INJECT
  // ==========================================
  readonly #ref = inject(ChangeDetectorRef);
  readonly #i18n = inject(I18nService);
  readonly #dateTime = inject(SdDateTimeService);
  readonly #checker = inject(InteractivityChecker);
  readonly #injector = inject(Injector);

  // ==========================================
  // 3. STATE (signals)
  // ==========================================
  /** Bản nháp: các ô sửa tại chỗ, chỉ thành giá trị áp dụng khi ghi vào register. */
  externalFilter = signal<Record<string, any>>({});
  inlineExternal = signal<Record<string, boolean>>({});
  readonly #mobile = signal(BrowserUtilities.isMobile());
  /** Giá trị `filterRegister.value` phát gần nhất; chỉ đọc, vì register và bảng giữ chính object này. */
  readonly #applied = signal<Record<string, any>>({});
  // why: các ô sửa `externalFilter` tại chỗ (cùng object), signal không đổi; phiên bản tăng mỗi khi form phát để `draft`
  // tính lại.
  readonly #formVersion = signal(0);
  #keepingDraft = false;
  // FormGroup là instance, parent đọc qua viewChild — giữ readonly field.
  readonly form = new FormGroup({});

  // ==========================================
  // 4. COMPUTED
  // ==========================================
  // autoId base = `<input>-external-` — template ghép tiếp `<field>` cho mỗi control.
  autoId = computed(() => {
    const base = this.autoIdInput();
    return base ? `${base}-external-` : '';
  });

  // Normalize externalFilters về mảng (input có thể null/undefined).
  filterItems = computed(() => this.externalFilters() || []);

  /**
   * Hàng có gì để hiện: filter không bị tắt, có external filter, không phải điện thoại (điện thoại dùng mobile filter), và
   * còn ít nhất một ô đang hiện hoặc một nút. Ẩn hết ô mà không có nút nào thì hàng trống, không render.
   */
  readonly rowVisible = computed(() => {
    const items = this.filterItems();
    if (this.filter()?.disabled || !items.length || this.#mobile()) return false;
    const inlineExternal = this.inlineExternal();
    return this.hasActions() || items.some(item => inlineExternal[item.field]);
  });
  /** Host tự là hàng lọc (không gộp vào quick search). */
  readonly standalone = computed(() => !this.embedded() && this.rowVisible());

  /** `applyOn: 'search'`: có nút Tìm kiếm, chọn giá trị chưa áp dụng ngay. */
  readonly searchable = computed(() => (this.filter()?.applyOn ?? 'commit') === 'search');
  /** Bật bộ lọc đã lưu: có nút mở menu, và Bỏ lọc nằm trong menu. */
  readonly savedFilters = computed(() => !!this.row()?.storageKey());
  /** Có nút luôn hiện, giữ hàng lại cả khi không còn ô nào. Nút Bỏ lọc chỉ hiện khi đang lọc nên không tính. */
  readonly hasActions = computed(() => this.searchable() || this.savedFilters());
  readonly clearVisible = computed(() => !this.savedFilters() && !!this.row()?.changed());

  /** Bản sao nông của giá trị đang nhập, mới mỗi khi form phát. */
  // why: tính lúc đọc, không tính ngay khi form phát: sd-date-range phát form trước khi ghi model.
  readonly draft = computed<Record<string, unknown>>(() => {
    this.#formVersion();
    return { ...this.externalFilter() };
  });

  /** Giá trị đang nhập khác bản đã áp dụng gần nhất; chỉ dùng cho chấm của nút Tìm kiếm. */
  readonly dirty = computed(() => {
    const types = new Map(this.filterItems().map(item => [item.field, item.type]));
    return !sameTableFilterValues(this.draft(), this.#applied(), { typeOf: field => types.get(field), dates: this.#dateTime });
  });

  protected readonly menuLead = computed<ɵSdSavedFiltersLead>(() => ({
    label: this.#i18n.t('core.component.table.filter-clear'),
    icon: 'cleaning_services',
    disabled: !this.row()?.changed(),
    autoId: this.autoId() ? `${this.autoId()}clear` : null,
  }));
  /** Tiền tố autoId của menu, không có dấu `-` cuối như `autoId`. */
  protected readonly menuAutoId = computed(() => this.autoId().slice(0, -1) || undefined);
  protected readonly isSavedFilter = isTableSavedFilter;
  protected readonly savedContent = (): Pick<TableSavedFilter, 'value'> => ({ value: this.row()?.snapshot() ?? '' });

  protected readonly landmarkLabel = computed(() => this.#i18n.t('core.component.table.filter'));

  // why: khai báo ở cấp cao nhất của template, ngoài mọi @if, để bảng đọc được cả khi host ẩn (embedded).
  readonly fieldsTemplate = viewChild.required<TemplateRef<unknown>>('fieldsTemplate');
  readonly actionsTemplate = viewChild.required<TemplateRef<unknown>>('actionsTemplate');
  // Hai query này thấy cả phần tử của template đang được chèn ở hàng quick search.
  private readonly fieldElements = viewChildren<ElementRef<HTMLElement>>('field');
  private readonly submitButton = viewChild<SdButton>('submit');

  /** Điện thoại hay không, đọc một lần lúc tạo; test đặt lại được. */
  get isMobileOrTablet(): boolean {
    return this.#mobile();
  }
  set isMobileOrTablet(value: boolean) {
    this.#mobile.set(value);
  }

  constructor() {
    // Subscribe filterRegister observers — re-subscribe khi input đổi, cleanup khi đổi/destroy.
    // QUAN TRỌNG: phải wrap untracked(). Observer là BehaviorSubject → emit ĐỒNG BỘ ngay khi subscribe, trong lúc
    // effect còn track: callback chỉ cần đọc externalFilter() rồi set ref mới là effect rerun → resubscribe → loop vô
    // hạn → OOM.
    effect(onCleanup => {
      const register = this.filterRegister();
      if (!register) return;

      untracked(() => {
        const cfgSub = register.configuration.observer.subscribe(cfg => {
          this.inlineExternal.set(cfg.inlineExternal || {});
        });

        const valSub = register.value.observer.subscribe(val => {
          // why: mọi lần register phát đều là giá trị đã áp dụng, kể cả notReload và khi reload bị chặn. Các ô sửa tại
          // chỗ nên nhận bản sao riêng; sửa chính object này thì nháp lẫn vào giá trị áp dụng của bảng và của lần mount sau.
          this.#applied.set(val.externalFilter || {});
          if (!this.#keepingDraft) this.externalFilter.set(copyExternalFilter(val.externalFilter));
        });

        onCleanup(() => {
          cfgSub.unsubscribe();
          valSub.unsubscribe();
        });
      });
    });

    // Khi form values đổi → tính lại draft. takeUntilDestroyed() tự lấy DestroyRef từ injection context.
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.#formVersion.update(version => version + 1);
      this.#ref.markForCheck();
    });
  }

  // ==========================================
  // 5. HANDLERS
  // ==========================================
  onKeyupEnter = () => {
    this.onSubmit();
  };

  onFilter = (externalFilter: SdTableExternalFilter) => {
    externalFilter?.onChange?.(this.externalFilter()?.[externalFilter.field]);
    // applyOn 'commit' (mặc định) thì áp dụng luôn; 'search' → đợi bấm nút Tìm kiếm hoặc Enter.
    if (!this.searchable()) {
      this.onSubmit();
    }
  };

  onSubmit = () => {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.filterRegister()?.value.set({
      externalFilter: this.externalFilter(),
    });
  };

  // Public API — table.component gọi để commit pending value vào filterRegister mà không trigger reload.
  updateFilter = () => {
    this.filterRegister()?.value.set({
      externalFilter: this.externalFilter(),
      notReload: true,
    });
  };

  /**
   * Public API — chạy `write` (phần khác của bảng ghi vào filterRegister mà không đọc lại) và giữ nguyên giá trị đang nhập.
   * why: register phát lại giá trị đã áp dụng; không giữ thì các ô mất phần nhập dở. Không ghi nháp vào register vì chưa có
   * lần đọc nào dùng nó, chấm của nút Tìm kiếm phải còn.
   */
  keepDraft = (write: () => void) => {
    this.#keepingDraft = true;
    try {
      write();
    } finally {
      this.#keepingDraft = false;
    }
  };

  /** Nút Bỏ lọc tự ẩn sau khi bấm, nên tiêu điểm chuyển sang nút Tìm kiếm, không được thì sang ô đầu tiên của hàng. */
  onClear = () => {
    this.row()?.clear();
    afterNextRender(
      () => {
        const submit = this.submitButton()?.trigger()?.nativeElement;
        (submit && !submit.disabled ? submit : this.#firstControl())?.focus();
      },
      { injector: this.#injector }
    );
  };

  onApplySaved = (saved: TableSavedFilter) => this.row()?.apply(saved.value);

  #firstControl = (): HTMLElement | undefined =>
    this.fieldElements()
      .flatMap(field => Array.from(field.nativeElement.querySelectorAll<HTMLElement>('input, textarea, button, [tabindex]')))
      .find(element => this.#checker.isFocusable(element) && this.#checker.isTabbable(element));
}
