import { CommonModule } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  inject,
  input,
  model,
  computed,
  effect,
  OnDestroy,
  OnInit,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
  contentChild,
  Injector,
  afterNextRender,
} from '@angular/core';
import { AbstractControl, FormGroup, FormsModule, NgForm, ReactiveFormsModule, ValidatorFn } from '@angular/forms';
import { MAT_DATE_LOCALE } from '@angular/material/core';
import { MatDatepicker, MatDatepickerInput, MatDatepickerInputEvent, MatDatepickerModule } from '@angular/material/datepicker';
import { FloatLabelType, MatFormFieldAppearance, MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { SdView } from '@sdcorejs/angular/components/view';
import { SdLabelDefDirective, SdViewDefDirective, ɵSdCalendarHeader } from '@sdcorejs/angular/forms/directives';
import { SdLabel } from '@sdcorejs/angular/forms/label';
import {
  provideSdStrictDateFnsAdapter,
  SD_FORM_CONFIGURATION,
  SdFormControl,
  SdInlineErrorValidator,
  SdTemporalValueTransform,
  SdViewed,
  SdViewedInput,
  sdLocalStartOfDay,
  sdSerializeTemporalValue,
  sdViewedInline,
  ɵsdNormalizeCalendarDay,
  sdViewedTransform,
  ɵsdFormControlConnector,
  ɵsdModelFacingControl,
  ɵsdTimerScope,
} from '@sdcorejs/angular/forms/models';
import type { SdLabelPlacement } from '@sdcorejs/angular/forms/models';
import { sdSerializeDataValue, sdIsEmpty } from '@sdcorejs/angular/utilities/data-state';
import { sdFormControlState } from '@sdcorejs/angular/forms/models';
import { I18nService, SdTranslatePipe } from '@sdcorejs/angular/i18n';
import { SdDateTimeService } from '@sdcorejs/angular/services/date-time';
import { Operator, Size } from '@sdcorejs/utils/models';
import { DateUtilities } from '@sdcorejs/utils/fns';
import { BrowserUtilities, Utilities } from '@sdcorejs/utils/fns';
import { parse as parseDate } from 'date-fns';
import { enUS as dfEnUS } from 'date-fns/locale';
import { Subscription } from 'rxjs';

import {
  DATE_DISPLAY_PATTERN,
  dateControlsEqual,
  formatDateInput,
  getCaretPosition,
  isPartialDateInput,
  parseDateInput,
} from './date-input.util';
import { ɵSdOperatorChip, ɵsdIsNoDataOperator, ɵsdOperatorHasValue, ɵsdSingleOperator } from '@sdcorejs/angular/components/operator';
import { SdIcon } from '@sdcorejs/angular/modules/icon';

type SdDateModelValue = string | number | Date | undefined | null;
/** Vì sao chuỗi trong ô chưa phải một ngày: sai khuôn `dd/MM/yyyy`, hay đủ khuôn nhưng ngày không có trên lịch. */
type SdDateTextError = 'format' | 'calendar';

type SdDateKeyupEvent = Event | { target?: { value?: string | null } };

// why: cách đọc dùng chung với sd-chip-calendar (`ɵsdNormalizeCalendarDay` trong forms/models).
function normalizeDateModel(value: SdDateModelValue): string | null {
  return ɵsdNormalizeCalendarDay(value);
}

function dateModelToControl(value: SdDateModelValue): Date | null {
  const normalized = normalizeDateModel(value);
  return normalized ? parseDate(normalized, 'yyyy/MM/dd', new Date()) : null;
}

function dateControlToModel(value: Date | null): SdDateModelValue {
  return value ? normalizeDateModel(value) : null;
}

@Component({
  selector: 'sd-date',
  templateUrl: './date.component.html',
  styleUrl: './date.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.sd-bare]': 'isInline()',
    '[class.sd-viewed]': 'isViewed() || isInline()',
    '[class.sd-has-label]': '!!label()',
    '[class.sd-label-top]': "labelPlacement() === 'top'",
  },
  providers: [
    // DateFnsAdapter inject MAT_DATE_LOCALE; nếu undefined sẽ throw khi format/parse.
    // Provide locale en-US tại scope component để hành vi giống Moment cũ (English default).
    { provide: MAT_DATE_LOCALE, useValue: dfEnUS },
    // Adapter parse chặt: Material parse lại ô nhập sau mỗi phím gõ, adapter mặc
    // định nhận cả chuỗi dở dang nên `11/12/2` từng thành năm 0002.
    provideSdStrictDateFnsAdapter({
      parse: { dateInput: 'dd/MM/yyyy' },
      display: {
        dateInput: 'dd/MM/yyyy',
        monthYearLabel: 'MMM yyyy',
        dateA11yLabel: 'PP',
        monthYearA11yLabel: 'MMMM yyyy',
      },
    }),
  ],
  standalone: true,
  imports: [
    ɵSdOperatorChip,
    SdIcon,
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatInputModule,
    MatTooltipModule,
    MatFormFieldModule,
    MatDatepickerModule,
    SdLabel,
    SdView,
    SdTranslatePipe,
  ],
})
export class SdDate implements OnDestroy, OnInit {
  protected readonly calendarHeader = ɵSdCalendarHeader;
  id = `I${Utilities.generateUuid()}`;
  /** why: id ổn định của <mat-error> để control trỏ `aria-describedby` sang — thông báo lỗi
   *  phải đọc được từ chính control, không chỉ hiện ra màn hình. */
  readonly errorId = `${this.id}-error`;
  /** id của nhãn/helper khi `labelPlacement='top'`. */
  readonly labelId = `${this.id}-label`;
  readonly hintId = `${this.id}-hint`;

  // ==========================================
  // 1. SIGNAL QUERIES
  // ==========================================
  inputRef = viewChild<ElementRef<HTMLInputElement>>('input');
  datePicker = viewChild<MatDatepicker<Date>>(MatDatepicker);
  // why: query signal không đặt được trên field ES private (#).
  private readonly pickerInput = viewChild(MatDatepickerInput<Date>);

  sdLabelTemplate = contentChild<TemplateRef<any>>('sdLabel');
  sdValueTemplate = contentChild<TemplateRef<any>>('sdValue');
  sdViewDef = contentChild(SdViewDefDirective);
  sdLabelDef = contentChild(SdLabelDefDirective);

  // ==========================================
  // 2. INJECTS
  // ==========================================
  private ref = inject(ChangeDetectorRef);
  private formConfig = inject(SD_FORM_CONFIGURATION, { optional: true });
  readonly #i18n = inject(I18nService);
  readonly #dateTime = inject(SdDateTimeService);
  /** why: with `ISdCoreConfiguration.timeZone` set, model values are converted in that zone at the model/control boundary. */
  readonly #zoned = this.#dateTime.timeZone !== 'local';
  // why: focus + mở datepicker hoãn 100ms; handle phải bị clear khi destroy, nếu không
  // datePicker().open() dựng overlay lịch mồ côi sau khi control đã tháo.
  readonly #timers = ɵsdTimerScope();

  // ==========================================
  // 3. SIGNAL INPUTS & MODEL
  // ==========================================
  autoIdInput = input<string | undefined | null>(undefined, { alias: 'autoId' });
  autoId = computed(() => (this.autoIdInput() ? `forms-date-${this.autoIdInput()}` : undefined));

  readonly #state = sdFormControlState(computed(() => this.formControl));
  readonly dataDisabled = computed(() => (this.#state().disabled ? 'true' : 'false'));
  readonly dataInvalid = computed(() => (this.#state().invalid ? 'true' : 'false'));
  readonly dataEmpty = computed(() => (sdIsEmpty(this.#state().value) ? 'true' : 'false'));
  readonly dataValue = computed(() => sdSerializeDataValue(this.#state().value));

  readonly dataRequired = computed(() => (this.required() ? 'true' : 'false'));
  readonly dataErrorMessage = computed(() => {
    void this.#state();
    const msg = this.errorMessage();
    return msg && msg.length > 0 ? msg : null;
  });

  name = input<string>(Utilities.generateUuid());

  size = input<Size>('md');

  /**
   * Operator cho phép trong chip tiền tố của ô (thiết kế đợt 2 · G), theo thứ tự hiển thị. Từ hai operator
   * thì chip hiện; đúng một thì control dùng luôn operator đó và không hiện chip.
   */
  readonly operators = input<readonly Operator[]>([]);
  /** Operator hiện tại — `[(operator)]`. Đổi operator không xoá giá trị; nút xoá chỉ xoá giá trị. */
  readonly operator = model<Operator | undefined>(undefined);
  protected readonly operatorChip = computed(() => this.operators().length > 1);
  protected readonly operatorHasValue = computed(() => ɵsdOperatorHasValue(this.valueModel()));
  readonly #singleOperator = ɵsdSingleOperator(this.operators, this.operator);
  /**
   * NULL / NOT_NULL không cần giá trị: chọn trong chip thì xoá giá trị, ô bị khoá (disabled) tới khi đổi sang
   * operator khác; chip vẫn dùng được.
   */
  protected readonly operatorLocked = computed(() => this.operators().length > 0 && ɵsdIsNoDataOperator(this.operator()));
  // why: query signal không đặt được trên field ES private (#).
  private readonly operatorChipRef = viewChild(ɵSdOperatorChip);
  readonly #operatorInjector = inject(Injector);

  /**
   * Chọn xong operator trong chip (thiết kế đợt 2 · G): focus về ô nhập. NULL / NOT_NULL thì xoá giá trị và giữ focus
   * ở chip. why: xoá ngay trong handler chọn (không trong effect) để giá trị two-way của cha đổi trong event, không
   * đổi giữa lượt change detection.
   */
  protected onOperatorChosen(): void {
    if (this.operatorLocked()) {
      if (this.operatorHasValue()) this.clear(undefined);
      this.operatorChipRef()?.focus();
      return;
    }
    // why: ô vừa mở khoá chỉ enable sau lượt render tới (effect disabled), focus ngay sẽ hụt.
    afterNextRender(() => this.inputRef()?.nativeElement.focus(), { injector: this.#operatorInjector });
  }
  // Ghi (TransformT): any (để không bị lỗi typing khi cha truyền vào)
  form = input<FormGroup | undefined, any>(undefined, {
    transform: (val: any): FormGroup | undefined => {
      if (!val) return undefined;
      // Nếu cha truyền vào NgForm (template-driven) -> Bóc lấy FormGroup bên trong
      if (val instanceof NgForm) return val.form;
      // Nếu cha truyền sẵn FormGroup (reactive) -> Lấy luôn
      if (val instanceof FormGroup) return val;
      // Fallback an toàn phòng trường hợp cha truyền 1 object chứa form
      if (val?.form instanceof FormGroup) return val.form;
      return undefined;
    },
  });
  label = input<string | undefined>();
  helperText = input<string | undefined>();
  placeholder = input<string | undefined>();

  hideInlineError = input(false, { transform: booleanAttribute });
  required = input(false, { transform: booleanAttribute });
  disabled = input(false, { transform: booleanAttribute });
  /** Display mode: `false` edit · `true` static view · `'inline'` view + click-to-edit (calendar). */
  viewed = input<SdViewed, SdViewedInput>(false, { transform: sdViewedTransform });
  /** Whether to show the value-gated clear button in edit and inline modes. */
  clearable = input(false, { transform: booleanAttribute });

  // Tri-state `viewed` — shared primitive. In `'inline'` the calendar editor is always mounted
  // (chrome hidden via CSS); the sd-view text face opens the calendar on click.
  readonly #viewedState = sdViewedInline(this.viewed, () => this.open(), this.disabled);
  /** `true` when `viewed === 'inline'`. */
  readonly isInline = this.#viewedState.isInline;
  /** `true` when `viewed === true` (static view, no editor). */
  readonly isViewed = this.#viewedState.isViewed;
  /** Open the calendar from the inline text face. No-op unless `viewed='inline'`. */
  enterInlineEdit = (): void => this.#viewedState.enterInlineEdit();
  /** View display template: `sdViewDef` overrides the projected `#sdValue` (unified). */
  readonly viewTemplate = computed<TemplateRef<any> | undefined>(() => this.sdViewDef()?.templateRef ?? this.sdValueTemplate());

  inlineError = input<string | undefined>();

  /**
   * Tổng hợp error message để hiển thị trong tooltip khi hideInlineError = true.
   */
  readonly errorMessage = computed<string | undefined>(() => {
    void this.#state();
    // why: `model` đổi từ ngoài ghi control bằng `emitEvent: false` nên #state không tick; cờ lỗi hạ theo thì
    // message phải tính lại.
    void this.#textError();
    const errors = this.formControl.errors;
    if (!errors) return undefined;

    if (errors['matDatepickerFilter']) return this.#i18n.t('core.form.date.unavailable-date');
    if (errors['required']) return this.#i18n.t('core.form.date.required');
    if (errors['matDatepickerMin']) {
      const d = this.resolvedMin();
      return this.#i18n.t('core.form.date.min-date', { date: d ? new Date(d).toLocaleDateString(this.#i18n.locale()) : '' });
    }
    if (errors['matDatepickerMax']) {
      const d = this.resolvedMax();
      return this.#i18n.t('core.form.date.max-date', { date: d ? new Date(d).toLocaleDateString(this.#i18n.locale()) : '' });
    }
    // why: key thật do `MatDatepickerInput` bắn ra là `matDatepickerParse` (xem `_parseValidator`
    // trong @angular/material/datepicker). Trước đây code bắt `matDatetimePickerParse` — key này
    // KHÔNG tồn tại ở đâu cả, nên nhánh parse-error là code chết và lỗi parse không có message.
    if (errors['matDatepickerParse']) return this.#i18n.t('core.form.date.parse-error', { text: errors['matDatepickerParse']?.text ?? '' });
    if (errors['date']) return errors['date'] as string;
    if (errors['customValidator']) return errors['customValidator'] as string;
    if (errors['inlineError']) return this.inlineError();
    return undefined;
  });

  hyperlink = input<string | null | undefined>();

  appearanceInput = input<MatFormFieldAppearance | undefined>(undefined, { alias: 'appearance' });
  appearance = computed(() => this.appearanceInput() ?? this.formConfig?.appearance ?? 'outline');

  floatLabel = input<FloatLabelType>('auto');
  /** `'float'` (mặc định) hoặc `'top'` — nhãn `<label for>` tĩnh phía trên, helper text dưới control. */
  labelPlacement = input<SdLabelPlacement>('float');

  // Xử lý thông minh Gom min/minDate và max/maxDate
  minInput = input<any>(undefined, { alias: 'min' });
  minDateInput = input<any>(undefined, { alias: 'minDate' });
  resolvedMin = computed(() => this.#parseDateBoundary(this.minInput() ?? this.minDateInput()));

  maxInput = input<any>(undefined, { alias: 'max' });
  maxDateInput = input<any>(undefined, { alias: 'maxDate' });
  resolvedMax = computed(() => this.#parseDateBoundary(this.maxInput() ?? this.maxDateInput()));

  /** Return false for a calendar day that cannot be selected or entered. */
  readonly dateFilter = input<((date: Date) => boolean) | null | undefined>(null);
  protected readonly pickerDateFilter = computed(() => {
    const filter = this.dateFilter();
    return (date: Date | null): boolean => date === null || !filter || filter(date);
  });

  /**
   * Output serialization strategy for the committed value. Affects `model` / `modelChange` /
   * `sdChange` and the registered form field only — the input keeps showing `dd/MM/yyyy`.
   * Left unset, the component keeps emitting its canonical `yyyy/MM/dd` string.
   */
  transform = input<SdTemporalValueTransform | undefined>();

  valueModel = model<SdDateModelValue>(undefined, { alias: 'model' });

  // ==========================================
  // 4. SIGNAL OUTPUTS
  // ==========================================
  sdChange = output<any>();
  sdFocus = output<void>();

  // ==========================================
  // 5. INTERNAL STATE & STREAMS
  // ==========================================
  isMobileOrTablet = BrowserUtilities.isMobile();
  formControl = new SdFormControl();

  /** Lỗi của chuỗi đang nằm trong ô: `format` → "Sai định dạng", `calendar` → "Ngày không hợp lệ". */
  readonly #textError = signal<SdDateTextError | null>(null);

  /**
   * why: lỗi của chuỗi PHẢI đi qua pipeline validator. Chuỗi sai được GIỮ LẠI trong ô sau khi rời ô, nên lỗi phải
   * sống qua mọi `updateValueAndValidity` (effect validators của connector, `setValue`) — nhét bằng `setErrors()`
   * thì lần tính lại kế tiếp xoá mất. Cờ được hạ ở mọi chỗ ô bị ghi đè: gõ tiếp, chọn lịch, nút xoá, `model` đổi từ
   * ngoài, rời ô với chuỗi hợp lệ hoặc ô trống.
   * Validator giữ identity ổn định (connector chỉ gắn 1 lần) và đọc cờ qua `untracked` để không tự biến mình thành
   * dependency reactive khi bị gọi trong effect/computed.
   */
  readonly #dateFormatValidator: ValidatorFn = () =>
    untracked(() => {
      const kind = this.#textError();
      if (!kind) return null;
      return { date: this.#i18n.t(kind === 'calendar' ? 'core.form.date.invalid-date' : 'core.form.date.invalid-format') };
    });

  #rejectedDate: Date | null = null;

  // A rejected draft never reaches the control value, so Material cannot validate it alone.
  readonly #dateFilterValidator: ValidatorFn = control =>
    untracked(() => (this.#rejectedDate || this.#isDateBlocked(control.value) ? { matDatepickerFilter: true } : null));

  readonly #validators = computed<readonly ValidatorFn[]>(() =>
    this.inlineError()
      ? [this.#dateFormatValidator, this.#dateFilterValidator, SdInlineErrorValidator]
      : [this.#dateFormatValidator, this.#dateFilterValidator]
  );

  /**
   * why: control gắn thẳng vào `matDatepicker` nên nó giữ `Date` — đó là biểu diễn của editor, không
   * phải model. Khi có `transform`, consumer được hứa `form.get(name).value` bằng `model`, nên form
   * phải nhận control này thay vì control của editor. Không có `transform` thì `registered` trả null
   * và mọi thứ đi đúng đường cũ (form vẫn nhận `Date`).
   */
  readonly #modelFacing = ɵsdModelFacingControl<SdDateModelValue>({
    // why: with a zone the picker Date would serialize to a host-dependent instant, so the form gets the model.
    active: computed(() => !!this.transform() || this.#zoned),
    model: this.valueModel,
    writeModel: value => {
      this.valueModel.set(value);
      this.sdChange.emit(value);
    },
    source: computed<AbstractControl>(() => this.formControl),
    modelEquals: (left, right) => this.#modelsEqual(left, right),
  });
  /** Control registered in the parent form while a `transform` is active; holds the public model. */
  readonly modelControl = this.#modelFacing.control;

  /**
   * Serializes a committed date. Date-only, so the instant is always local start-of-day — the
   * calendar day the user picked, not whatever time the editor happened to carry.
   */
  #serializeCommitted(value: Date | null): SdDateModelValue {
    if (!value) return null;
    const startOfDay = sdLocalStartOfDay(value);
    return (
      sdSerializeTemporalValue(this.#zoned ? this.#dateTime.fromWallClock(startOfDay) : startOfDay, this.transform()) ??
      dateControlToModel(value)
    );
  }

  /** Model → `yyyy/MM/dd`. In a zone an instant takes its calendar day there; zone-less days keep their digits. */
  #normalizeModel(value: SdDateModelValue): string | null {
    return ɵsdNormalizeCalendarDay(value, this.#zoned ? this.#dateTime : null);
  }

  /** Model → picker carrier (local midnight of the calendar day). */
  #modelToControl(value: SdDateModelValue): Date | null {
    if (!this.#zoned) return dateModelToControl(value);
    const normalized = this.#normalizeModel(value);
    return normalized ? parseDate(normalized, 'yyyy/MM/dd', new Date()) : null;
  }

  /**
   * why: `normalizeDateModel` gộp mọi giá trị về `yyyy/MM/dd`, nên hai chuỗi transform KHÁC NHAU của
   * cùng một ngày sẽ so ra bằng nhau và `writeModel` bị bỏ qua — đổi `transform` lúc runtime rồi
   * commit lại sẽ không phát ra chuỗi mới. Khi có transform thì so sánh nguyên văn.
   */
  #modelsEqual(left: SdDateModelValue, right: SdDateModelValue): boolean {
    if (this.transform()) return Object.is(left, right);
    return this.#normalizeModel(left) === this.#normalizeModel(right);
  }

  readonly #formConnector = ɵsdFormControlConnector<SdDateModelValue, Date | null>({
    form: this.form,
    name: this.name,
    control: computed<AbstractControl<Date | null>>(() => this.formControl),
    registeredControl: this.#modelFacing.registered,
    model: this.valueModel,
    writeModel: value => {
      this.valueModel.set(value);
      this.sdChange.emit(value);
    },
    modelToControl: value => {
      const controlValue = this.#modelToControl(value);
      // why: `model` đổi là ô sắp được ghi đè bằng giá trị đó — chuỗi sai trước đó (và lỗi của nó) không còn.
      untracked(() => {
        this.#textError.set(null);
        this.#rejectedDate = null;
        if (controlValue === null) this.#clearInputText();
      });
      return controlValue;
    },
    controlToModel: value => this.#serializeCommitted(value),
    modelEquals: (left, right) => this.#modelsEqual(left, right),
    controlEquals: dateControlsEqual,
    validators: this.#validators,
    required: this.required,
    disabled: computed(() => this.disabled() || this.operatorLocked()),
    viewed: this.viewed,
    validationError: computed(() => this.errorMessage()),
  });
  isFocused = false;
  isValid?: boolean;
  #syncingPicker = false;

  #subscription = new Subscription();

  constructor() {
    effect(() => {
      const filter = this.pickerDateFilter();
      untracked(() => {
        if (this.#rejectedDate && filter(this.#rejectedDate)) {
          // Restore the committed value when a rule change makes a rejected draft selectable again.
          this.#rejectedDate = null;
          this.pickerInput()?.writeValue(this.formControl.value);
        }
        this.#refreshDateErrors();

        // Refresh the open Material calendar when the predicate changes.
        const picker = this.datePicker();
        if (picker?.opened) picker.stateChanges.next();
      });
    });

    // Giành quyền ghi view → control của ô nhập.
    // why: `MatDatepickerInput` là value accessor của ô, nó parse lại sau MỖI phím và ghi null vào control ngay khi
    // chuỗi còn dở dang; connector đẩy tiếp null đó ra `model` / `sdChange` trong lúc người dùng đang sửa. Đăng ký
    // lại `onChange` (API công khai của ControlValueAccessor) để chỉ ngày gõ xong mới vào control. Ô nhập bị dựng
    // lại khi đổi `viewed`, nên phải đăng ký theo từng instance của directive.
    effect(() => {
      const pickerInput = this.pickerInput();
      if (pickerInput) untracked(() => pickerInput.registerOnChange((value: Date | null) => this.#commitFromInput(value)));
    });
  }

  ngOnInit() {
    this.#subscription.add(
      this.formControl.sdChanges.subscribe(() => {
        this.ref.markForCheck();
      })
    );
  }

  ngOnDestroy() {
    this.#subscription.unsubscribe();
  }

  // Hàm private tái sử dụng cho parse Min/Max Date
  #parseDateBoundary(val: any): Date | null {
    if (this.#zoned) {
      if (val === 'TODAY') return this.#dateTime.today();
      return val ? this.#modelToControl(val) : null;
    }
    if (val === 'TODAY') return new Date();
    if (val && DateUtilities.isDate(val)) return new Date(val);
    return null;
  }

  /**
   * Giá trị ô nhập gửi lên control trong lúc gõ hoặc khi chọn trên lịch.
   * why: null ở đây luôn là "chuỗi chưa thành ngày" (dở dang, sai, hoặc vừa xoá trắng) — chưa phải người dùng chốt
   * bỏ giá trị. Control giữ ngày đã chốt gần nhất; null chỉ được chốt khi rời ô (`onBlur`), nhấn Enter trên ô trống
   * hoặc bấm nút xoá.
   */
  #commitFromInput(value: Date | null): void {
    this.formControl.markAsDirty();
    if (!value || this.#isDateBlocked(value) || dateControlsEqual(this.formControl.value as Date | null, value)) return;
    // why: ô đang hiển thị đúng chuỗi này rồi, không ghi ngược lại view để khỏi động vào con trỏ.
    this.formControl.setValue(value, { emitModelToViewChange: false });
  }

  onFocus = () => {
    this.isFocused = true;
    this.sdFocus.emit();
  };

  onBlur = () => {
    this.isFocused = false;

    const input = this.inputRef()?.nativeElement;
    const displayValue = input?.value ?? '';
    const parsedValue = parseDateInput(displayValue);

    this.formControl.markAsTouched();
    this.isValid = false;

    // Ô trống hoặc một ngày gõ xong: chốt (null / ngày đó).
    if (!displayValue || parsedValue) {
      if (this.#rejectBlockedDate(parsedValue)) return;
      if (!dateControlsEqual(this.formControl.value as Date | null, parsedValue)) this.formControl.setValue(parsedValue);
      this.#setDateError(null);
      return;
    }

    // why: chuỗi dở dang hoặc ngày không có trên lịch (31/02/2026) KHÔNG bị xoá và không đưa giá trị về null nữa —
    // người dùng nhìn thấy đúng thứ mình gõ kèm lỗi, giá trị đã chốt giữ nguyên, control invalid nên form không
    // submit được cho tới khi sửa.
    this.#setDateError(this.#errorOfText(displayValue));
  };

  onClick = () => {
    if (this.sdViewDef()?.templateRef) {
      if (!this.formControl.disabled && !this.isFocused) {
        this.focus();
      }
    }
  };

  blur = () => {
    this.inputRef()?.nativeElement?.blur();
  };

  focus = () => {
    this.isFocused = true;
    // why: vẫn 100ms như cũ — chỉ scope handle theo DestroyRef.
    this.#timers.schedule(() => {
      this.inputRef()?.nativeElement?.focus();
      this.datePicker()?.open();
    }, 100);
  };

  /** Open the datepicker calendar programmatically (anchors to the field input). */
  open = () => {
    if (this.formControl.disabled) return;
    this.datePicker()?.open();
  };

  focusInputElement() {
    this.inputRef()?.nativeElement?.focus();
  }

  onKeyDown = (event: KeyboardEvent) => {
    const key = event.keyCode || event.charCode;
    const isShift = key === 16;

    if (event.ctrlKey && (key === 67 || key === 86)) return true;

    if (
      ((key >= 48 && key <= 57) ||
        key === 8 ||
        key <= 37 ||
        key <= 39 ||
        (key >= 96 && key <= 105) ||
        key === 191 ||
        key === 186 ||
        key === 59) &&
      !isShift
    ) {
      return true;
    }
    return false;
  };

  onInput = (event: Event) => {
    const input = event.target as HTMLInputElement | null;
    // why: lượt `input` do chính component bắn lại (xem #syncPicker) chỉ để Material parse, không định dạng lần nữa.
    if (!input || this.#syncingPicker) return;

    const rawValue = input.value;
    const inputType = (event as InputEvent).inputType;
    const isDeleting = inputType?.startsWith('delete') ?? false;
    const addTrailingSeparator = !isDeleting;
    const hasInvalidCharacters = /[^\d/]/.test(rawValue);
    const selectionStart = input.selectionStart ?? rawValue.length;
    const formattedValue = formatDateInput(rawValue, addTrailingSeparator);

    if (formattedValue !== rawValue) {
      input.value = formattedValue;
      const caretPosition = getCaretPosition(rawValue, selectionStart, formattedValue, addTrailingSeparator);
      input.setSelectionRange?.(caretPosition, caretPosition);
      this.#syncPicker(input);
    }

    this.#validateDateInput(formattedValue, hasInvalidCharacters);
  };

  /**
   * why: `MatDatepickerInput` parse chuỗi THÔ trước khi component định dạng lại, và gán `input.value` bằng code
   * không phát `input`. Sửa giữa chuỗi (`19/11/2026` → `19/10/2026`) đi qua chuỗi thô sai khuôn, nên Material giữ
   * null dù ô đã hiện ngày đủ; `change` lúc rời ô khi đó phát null và xoá giá trị. Bắn lại `input` để Material
   * parse đúng chuỗi đang hiển thị.
   */
  #syncPicker(input: HTMLInputElement): void {
    if (typeof input.dispatchEvent !== 'function') return;
    this.#syncingPicker = true;
    try {
      input.dispatchEvent(new Event('input', { bubbles: true }));
    } finally {
      this.#syncingPicker = false;
    }
  }

  /** Kept as a compatibility entry point for callers that used the old keyup handler. */
  onKeyup = (event: SdDateKeyupEvent) => {
    const target = event.target as { value?: string | null } | null | undefined;
    const value = target?.value ?? '';
    this.#validateDateInput(value, /[^\d/]/.test(value));
  };

  #validateDateInput(value: string, hasInvalidCharacters: boolean): void {
    const parsedValue = parseDateInput(value);
    // why: khi đang gõ, chuỗi dở dang chưa phải lỗi; chỉ báo ngay khi đã đủ dd/MM/yyyy mà ngày không tồn tại, hoặc
    // có ký tự lạ.
    const kind: SdDateTextError | null =
      !value || parsedValue
        ? null
        : hasInvalidCharacters
          ? 'format'
          : DATE_DISPLAY_PATTERN.test(value)
            ? 'calendar'
            : isPartialDateInput(value)
              ? null
              : 'format';

    this.isValid = !!value && !parsedValue;
    if (kind) this.formControl.markAsDirty();
    this.#setDateError(kind, parsedValue);
  }

  /** Lỗi của một chuỗi được CHỐT (rời ô, Enter): mọi chuỗi không rỗng mà chưa thành ngày đều là lỗi. */
  #errorOfText(text: string): SdDateTextError | null {
    if (!text || parseDateInput(text)) return null;
    return DATE_DISPLAY_PATTERN.test(text) ? 'calendar' : 'format';
  }

  /**
   * Đặt cờ lỗi của chuỗi rồi chạy lại pipeline NGAY khi kết quả đổi.
   * why: chạy lại đồng bộ để lỗi xuất hiện/biến mất đúng nhịp gõ, đồng thời phát `events` cho
   * `sdFormControlState` tick — connector gắn validator bằng `emitEvent: false` nên không tick hộ. So với lỗi
   * đang nằm trên control (không chỉ so cờ) vì validator còn phụ thuộc chuỗi trong ô.
   */
  #setDateError(kind: SdDateTextError | null, draft: Date | null = null): void {
    this.#textError.set(kind);
    this.#rejectedDate = this.#isDateBlocked(draft) ? draft : null;
    this.#refreshDateErrors();
  }

  #refreshDateErrors(): void {
    const control = this.formControl;
    const dateError = this.#dateFormatValidator(control)?.['date'];
    const filterError = this.#dateFilterValidator(control)?.['matDatepickerFilter'];
    if (dateError !== control.errors?.['date'] || filterError !== control.errors?.['matDatepickerFilter']) {
      control.updateValueAndValidity();
    }
  }

  #isDateBlocked(value: Date | null): boolean {
    return value instanceof Date && !Number.isNaN(value.getTime()) && !this.pickerDateFilter()(value);
  }

  #rejectBlockedDate(value: Date | null): boolean {
    if (!this.#isDateBlocked(value)) return false;
    this.formControl.markAsTouched();
    this.#setDateError(null, value);
    return true;
  }

  onChange = (event: MatDatepickerInputEvent<Date>) => {
    // why: `change` (Enter, hoặc ngay trước blur) khi chuỗi chưa thành ngày thì Material báo null. Enter là một lần
    // chốt: không đổi giá trị, nhưng báo lỗi của chuỗi như khi rời ô.
    const typedText = this.inputRef()?.nativeElement?.value ?? '';
    if (!event.value && typedText) {
      this.formControl.markAsTouched();
      this.#setDateError(this.#errorOfText(typedText));
      return;
    }
    this.inputRef()?.nativeElement?.focus();
    const value = event.value ?? null;
    if (this.#rejectBlockedDate(value)) return;
    this.isValid = false;

    if (!dateControlsEqual(this.formControl.value as Date | null, value)) {
      // why: người dùng sửa thì control của form phải dirty trước khi nhận giá trị, như value accessor của Angular;
      // ngày chọn trên lịch và nút xoá không đi qua value accessor của ô nhập.
      this.formControl.markAsDirty();
      this.formControl.setValue(value);
    }
    // why: hạ cờ SAU khi ghi control — lúc này ô đã hiện đúng giá trị vừa chốt.
    this.#setDateError(null);
  };

  clear = ($event: any) => {
    $event?.stopPropagation();
    if (this.formControl.value) {
      this.formControl.markAsDirty();
      this.formControl.setValue(null);
    }
    this.#clearInputText();
    this.#setDateError(null);
  };

  /**
   * Xoá chuỗi đang nằm trong ô khi giá trị về null.
   * why: sau khi người dùng gõ một chuỗi chưa thành ngày, `MatDatepickerInput` đã giữ null. Ghi null vào control
   * lúc đó không làm giá trị của nó đổi, và từ Angular Material 22 nó không ghi lại ô nhập nữa — chuỗi sai nằm lại
   * dù giá trị đã bị xoá. Bản 19–21 thì có ghi; xoá tay để không phụ thuộc phiên bản.
   */
  #clearInputText(): void {
    const input = this.inputRef()?.nativeElement;
    if (input?.value) input.value = '';
  }
}
