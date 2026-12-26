import {
  AfterViewInit,
  booleanAttribute,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  inject,
  input,
  model,
  computed,
  effect,
  untracked,
  OnDestroy,
  OnInit,
  Output,
  output,
  TemplateRef,
  viewChild,
  contentChild,
  Injector,
  afterNextRender,
  signal,
} from '@angular/core';
import { Utilities } from '@sdcorejs/utils/fns';
import {
  AsyncValidatorFn,
  FormControl,
  FormGroup,
  FormGroupDirective,
  FormsModule,
  NgForm,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';

import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { ErrorStateMatcher } from '@angular/material/core';
import { FloatLabelType, MatFormFieldAppearance, MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { SdView } from '@sdcorejs/angular/components/view';
import { SdInlineText } from '@sdcorejs/angular/forms/inline-text';
import { SD_CORE_CONFIGURATION } from '@sdcorejs/angular/configurations';
import { SdSuffixDefDirective, SdViewDefDirective } from '@sdcorejs/angular/forms/directives';
import { SdLabel } from '@sdcorejs/angular/forms/label';
import { I18nService } from '@sdcorejs/angular/i18n';
import {
  HandleSdCustomValidator,
  SD_FORM_CONFIGURATION,
  SdCustomValidator,
  SdFormControl,
  SdInlineErrorValidator,
  sdFormControlState,
  SdViewed,
  SdViewedInput,
  sdViewedInline,
  sdViewedTransform,
  ɵsdFormControlConnector,
  ɵsdReadNumberText,
  ɵsdTimerScope,
} from '@sdcorejs/angular/forms/models';
import { sdSerializeDataValue, sdIsEmpty } from '@sdcorejs/angular/utilities/data-state';
import { SdFormatNumberPipe } from '@sdcorejs/angular/pipes';
import { NumberUtilities } from '@sdcorejs/utils/fns';
import type { SdLabelPlacement } from '@sdcorejs/angular/forms/models';
import { Operator, Size } from '@sdcorejs/utils/models';
import { Subscription } from 'rxjs';
import { ɵSdOperatorChip, ɵsdIsNoDataOperator, ɵsdOperatorHasValue, ɵsdSingleOperator } from '@sdcorejs/angular/components/operator';
import { SdIcon } from '@sdcorejs/angular/modules/icon';

class SdInputNumberErrotStateMatcher implements ErrorStateMatcher {
  constructor(private formControl: FormControl) {}
  isErrorState(control: FormControl | null, form: FormGroupDirective | NgForm | null): boolean {
    const isSubmitted = form && form.submitted;
    return !!(this.formControl?.invalid && (this.formControl?.dirty || this.formControl?.touched || isSubmitted));
  }
}

@Component({
  selector: 'sd-input-number',
  templateUrl: './input-number.component.html',
  styleUrl: './input-number.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  host: {
    '[class.sd-has-label]': '!!label()',
    '[class.sd-viewed]': 'isViewed() || isInline()',
    '[class.sd-label-top]': "labelPlacement() === 'top'",
  },
  imports: [
    ɵSdOperatorChip,
    SdIcon,
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatTooltipModule,
    MatButtonModule,
    SdLabel,
    SdFormatNumberPipe,
    SdView,
    SdInlineText,
  ],
})
export class SdInputNumber implements OnDestroy, OnInit, AfterViewInit {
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
  control = viewChild<ElementRef<HTMLInputElement>>('control');
  /** The inline primitive — only present when `viewed='inline'`; drives focus/blur in that mode. */
  inlineRef = viewChild(SdInlineText);
  sdLabelTemplate = contentChild<TemplateRef<any>>('sdLabel');
  sdValueTemplate = contentChild<TemplateRef<any>>('sdValue');
  sdViewDef = contentChild(SdViewDefDirective);
  sdSuffixDef = contentChild(SdSuffixDefDirective);

  // ==========================================
  // 2. INJECTS
  // ==========================================
  private ref = inject(ChangeDetectorRef);
  private coreConfiguration = inject(SD_CORE_CONFIGURATION, { optional: true });
  private formConfig = inject(SD_FORM_CONFIGURATION, { optional: true });
  readonly #i18n = inject(I18nService);
  // why: focus bị hoãn 100ms; handle phải bị clear khi destroy, nếu không timer vẫn chạy
  // trên view đã tháo.
  readonly #timers = ɵsdTimerScope();

  // ==========================================
  // 3. SIGNAL INPUTS & MODEL
  // ==========================================
  autoIdInput = input<string | undefined | null>(undefined, { alias: 'autoId' });
  autoId = computed(() => (this.autoIdInput() ? `forms-input-number-${this.autoIdInput()}` : undefined));

  readonly #state = sdFormControlState(computed(() => this.formControl));
  // why: `#updateValidator` cài validator bằng `updateValueAndValidity({ emitEvent: false })` → `formControl.errors`
  // đổi mà không phát event nào → `#state` không tick. Đếm số lần cài validator để `[inlineError]` (lỗi API gắn sau khi
  // lưu) và `[required]` đổi lúc runtime vẫn hiện message, viền đỏ và `data-invalid` dưới OnPush.
  readonly #validatorVersion = signal(0);
  readonly dataDisabled = computed(() => (this.#state().disabled ? 'true' : 'false'));
  readonly dataInvalid = computed(() => {
    void this.#validatorVersion();
    const control = this.formControl;
    // Cùng điều kiện với sdFormControlState: chỉ báo invalid sau khi người dùng chạm hoặc sửa.
    return this.#state() && control.invalid && (control.touched || control.dirty) ? 'true' : 'false';
  });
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
      if (this.operatorHasValue()) this.clear();
      this.operatorChipRef()?.focus();
      return;
    }
    // why: ô vừa mở khoá chỉ enable sau lượt render tới (effect disabled), focus ngay sẽ hụt.
    afterNextRender(() => this.control()?.nativeElement.focus(), { injector: this.#operatorInjector });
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
  blurOnEnter = input(false, { transform: booleanAttribute });
  /** Whether to show the value-gated clear button in edit and inline modes. */
  clearable = input(false, { transform: booleanAttribute });

  required = input(false, { transform: booleanAttribute });
  readonly = input(false, { transform: booleanAttribute });
  disabled = input(false, { transform: booleanAttribute });
  /** Display mode: `false` edit · `true` static view · `'inline'` borderless inline-edit (input IS the face). */
  viewed = input<SdViewed, SdViewedInput>(false, { transform: sdViewedTransform });

  // Tri-state `viewed` — shared primitive. No panel; in `'inline'` the input is borderless/transparent.
  readonly #viewedState = sdViewedInline(this.viewed, () => this.#focusActiveInput(), this.disabled);
  /** Focus whichever input is live: the inline primitive in `'inline'` mode, else the mat input. */
  #focusActiveInput = (): void => {
    const inline = this.inlineRef();
    if (inline) inline.focus();
    else this.control()?.nativeElement?.focus();
  };
  /** `true` when `viewed === 'inline'`. */
  readonly isInline = this.#viewedState.isInline;
  /** `true` when `viewed === true` (static view, no input). */
  readonly isViewed = this.#viewedState.isViewed;
  /** Focus the inline input. No-op unless `viewed='inline'`. */
  enterInlineEdit = (): void => this.#viewedState.enterInlineEdit();
  /** View display template: `sdViewDef` overrides the projected `#sdValue` for the static view (unified). */
  readonly viewTemplate = computed<TemplateRef<any> | undefined>(() => this.sdViewDef()?.templateRef ?? this.sdValueTemplate());

  type = input<'negative' | 'positive' | undefined>();
  precision = input<number>(3);
  format = input<'1,234,567.89' | '1.234.567,89' | undefined>(undefined);

  min = input<number | undefined, unknown>(undefined, { transform: v => (v == null ? undefined : Number(v)) });
  max = input<number | undefined, unknown>(undefined, { transform: v => (v == null ? undefined : Number(v)) });

  validator = input<SdCustomValidator | undefined>();
  inlineError = input<string | undefined>();

  /**
   * Tổng hợp error message để hiển thị trong tooltip khi hideInlineError = true.
   */
  readonly errorMessage = computed<string | undefined>(() => {
    void this.#state();
    void this.#validatorVersion();
    const errors = this.formControl.errors;
    if (!errors) return undefined;

    if (errors['required']) return this.#i18n.t('core.form.input-number.required');
    if (errors['min']) return this.#i18n.t('core.form.input-number.min', { min: this.min() ?? '' });
    if (errors['max']) return this.#i18n.t('core.form.input-number.max', { max: this.max() ?? '' });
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
  /**
   * `inputmode` gốc (vd `'numeric'`, `'decimal'`). Mặc định không đặt — bàn phím số của iOS không có
   * dấu trừ, nên chỉ consumer biết chắc giá trị không âm mới nên bật.
   */
  readonly inputmode = input<string | undefined | null>(undefined);

  valueModel = model<any>(undefined, { alias: 'model' });

  // ==========================================
  // 4. SIGNAL OUTPUTS (Giữ lại sdFocusForceBlur)
  // ==========================================
  sdChange = output<any>();
  sdFocus = output<void>();
  sdBlur = output<any>();
  keyupEnter = output<any>();
  // why: same lý do như sd-input — sdChange fire per-keystroke. `cleared` là
  // intent dedicated cho X (clear button), consumer dùng để trigger reload ngay.
  cleared = output<void>();

  // why: focus handling reads EventEmitter.observed before emitting a forced blur event.
  @Output() readonly sdFocusForceBlur = new EventEmitter<void>();

  // ==========================================
  // 5. INTERNAL STATE & COMPUTED
  // ==========================================
  formControl = new SdFormControl();
  inputControl = new SdFormControl();
  readonly #formConnector = ɵsdFormControlConnector<unknown, unknown>({
    form: this.form,
    name: this.name,
    control: computed(() => this.formControl),
  });
  #subscription = new Subscription();
  matcher = new SdInputNumberErrotStateMatcher(this.formControl);
  #preCompositionValue?: string;
  /**
   * Chuỗi đang hiển thị và chính các ký tự người dùng đã gõ ra nó.
   * why: một dấu phân cách chỉ rõ nghĩa khi đã gõ thêm chữ số sau nó (`1.23` là phần thập phân, `1.234` là nhóm nghìn), mà
   * ô thì luôn hiện theo định dạng đang dùng. Giữ ký tự gốc để đọc lại cả chuỗi sau mỗi phím.
   */
  #typed = { shown: '', raw: '' };
  isFocused = false;

  // Dùng computed thay cho getter cũ để tận dụng cache
  decimalSeparator = computed(() => {
    const fmt = this.format() ?? this.coreConfiguration?.format?.number;
    return fmt === '1.234.567,89' ? ',' : '.';
  });
  thousandsSeparator = computed(() => {
    const fmt = this.format() ?? this.coreConfiguration?.format?.number;
    return fmt === '1.234.567,89' ? '.' : ',';
  });

  regexPattern = computed(() => {
    const decimal = this.decimalSeparator();
    const thousand = this.thousandsSeparator();
    const escDecimal = decimal === '.' ? '\\.' : decimal;
    const escThousand = thousand === '.' ? '\\.' : thousand;

    const integerPart = `([0-9]+|[0-9]{1,3}(${escThousand}[0-9]{3})+)`;
    const decimalPart = this.precision() > 0 ? `(${escDecimal}[0-9]{0,${this.precision()}})?` : '';

    const baseReg = `${integerPart}${decimalPart}$`;

    if (this.type() === 'negative') return `[-]${baseReg}`;
    if (!this.type()) return `[-]?${baseReg}`;
    return baseReg;
  });

  constructor() {
    // EFFECT 1: Sync model thay đổi từ bên ngoài (Parent -> Component)
    effect(() => {
      const val = this.valueModel();
      untracked(() => {
        if (this.formControl.value !== val) {
          this.formControl.setValue(val, { emitEvent: false });
          if (val != null && val !== '') {
            const strVal = val.toString().replace(/\./g, this.decimalSeparator());
            this.#show(this.#getValueWithFormat(strVal));
          } else {
            this.#show('');
          }
        }
      });
    });

    // EFFECT 2: Sync Disable
    effect(() => {
      if (this.disabled() || this.operatorLocked()) {
        this.inputControl.disable({ emitEvent: false });
        this.formControl.disable({ emitEvent: false });
      } else {
        this.inputControl.enable({ emitEvent: false });
        this.formControl.enable({ emitEvent: false });
      }
    });

    // EFFECT 3: Update Validator
    effect(() => {
      const req = this.required();
      const minVal = this.min();
      const maxVal = this.max();
      const val = this.validator();
      const inl = this.inlineError();

      untracked(() => {
        this.#updateValidator(req, minVal, maxVal, val, inl);
      });
    });
  }

  ngOnInit() {
    this.#subscription.add(
      this.inputControl.touchChanges.subscribe(() => {
        this.formControl.markAsTouched();
        this.ref.markForCheck();
      })
    );
    this.#subscription.add(
      this.formControl.sdChanges.subscribe(() => {
        this.ref.markForCheck();
      })
    );
    this.#subscription.add(
      this.inputControl.sdChanges.subscribe(() => {
        this.ref.markForCheck();
      })
    );
  }

  ngAfterViewInit() {
    this.#subscription.add(
      this.inputControl.valueChanges.subscribe(() => {
        const val = (this.inputControl.value ?? '').toString();
        if (!val) {
          this.#show('');
          this.#onChange(undefined);
          return;
        }
        const { before, added, after } = this.#changeTo(val);
        const read = added ? this.#readTyped(before, added, after) : undefined;
        // why: bàn phím Android không báo phím nào được gõ (keyCode 229) nên onKeydown không chặn được. Ký tự làm số không đọc
        // được nữa thì bỏ tại đây, để ô không hiện một số còn model giữ số khác. Dấu trừ đứng một mình là đang gõ dở.
        if (added && !read && val !== '-' && /^[-.,0-9]+$/.test(val)) {
          this.#show(this.#typed.shown);
          return;
        }
        const text = read?.text ?? val;
        const value = this.#toNumber(text);
        if (isNaN(value)) {
          this.#typed = { shown: val, raw: this.#ungroup(val) };
          return;
        }
        this.#showKeepingCaret(val, this.#getValueWithFormat(text));
        if (read) this.#typed.raw = read.raw;
        this.#onChange(value);
      })
    );

    this.ref.detectChanges();
  }

  ngOnDestroy() {
    this.#subscription.unsubscribe();
  }

  #getValueWithFormat = (value: string) => {
    const arrayNext = value.split(this.decimalSeparator());
    if (arrayNext.length >= 2) {
      // why: xoá hết phần nguyên thì còn `,5`; không điền 0 thì ô hiện `null,5`.
      const integer = /[0-9]/.test(arrayNext[0]) ? arrayNext[0] : `${arrayNext[0]}0`;
      return `${this.#formatNumber(integer)}${this.decimalSeparator()}${arrayNext[1]}`;
    }
    return this.#formatNumber(value) ?? '';
  };

  /** Hiện `text` mà không phát event. Từ đây ô tính theo những gì đang hiển thị, không theo ký tự đã gõ trước đó. */
  #show = (text: string) => {
    this.inputControl.setValue(text, { emitEvent: false });
    this.#typed = { shown: text, raw: this.#ungroup(text) };
  };

  /** Như `#show`, nhưng giữ con trỏ ở sau ký tự vừa gõ: trình duyệt đưa con trỏ về cuối mỗi khi chuỗi bị viết lại. */
  #showKeepingCaret = (from: string, to: string) => {
    const field = this.#field;
    const caret = from !== to && field?.value === from && field.matches(':focus') ? field.selectionStart : null;
    this.#show(to);
    if (!field || caret === null) return;

    // why: đếm từ bên phải, vì dấu nhóm và số 0 được thêm vào đều nằm bên trái phần chưa sửa. Chữ số bị cắt theo precision
    // nằm trong phần đó nên phải trừ ra.
    const decimal = this.decimalSeparator();
    const cut = (from.split(decimal)[1]?.length ?? 0) - (to.split(decimal)[1]?.length ?? 0);
    let remaining = this.#ungroup(from.slice(caret)).length - (from.includes(decimal) ? Math.max(0, cut) : 0);
    let position = to.length;
    while (position > 0 && remaining > 0) {
      position--;
      if (to[position] !== this.thousandsSeparator()) remaining--;
    }
    field.setSelectionRange(position, position);
  };

  #ungroup = (text: string): string => text.split(this.thousandsSeparator()).join('');

  /** Phần vừa thêm vào ô để từ `#typed.shown` thành `next`, và phần giữ nguyên hai bên. Chỉ xoá thì `added` rỗng. */
  #changeTo = (next: string) => {
    const { shown } = this.#typed;
    const limit = Math.min(shown.length, next.length);
    let start = 0;
    while (start < limit && shown[start] === next[start]) start++;
    let end = 0;
    while (end < limit - start && shown[shown.length - 1 - end] === next[next.length - 1 - end]) end++;
    return { before: next.slice(0, start), added: next.slice(start, next.length - end), after: next.slice(next.length - end) };
  };

  /**
   * Đọc `added` gõ vào giữa `before` và `after` (đều là chuỗi đang hiển thị). Trả về số theo định dạng đang dùng, chưa có
   * dấu nhóm và đã cắt theo precision (`text`), cùng các ký tự gốc để đọc tiếp phím sau (`raw`).
   */
  #readTyped = (before: string, added: string, after: string): { text: string; raw: string } | undefined => {
    const { shown, raw } = this.#typed;
    const decimals = shown.split(this.decimalSeparator())[1]?.length ?? 0;
    if (!after && before === shown && decimals <= Math.max(0, this.precision())) {
      const text = this.#readRaw(raw + added);
      if (text !== undefined) return { text, raw: raw + added };
    }

    // Gõ vào giữa, hoặc ký tự gốc không đọc được nữa: đọc từ chuỗi đang hiện.
    const next = this.#ungroup(before) + added + this.#ungroup(after);
    const text = this.#readRaw(next);
    // why: số lẻ vượt precision bị cắt, nhưng một phím không được cắt mất chữ số đang hiện trên ô.
    const digits = (value: string) => value.replace(/[^0-9]/g, '').length;
    return text === undefined || digits(text) < digits(before + after) ? undefined : { text, raw: next };
  };

  #readRaw = (raw: string): string | undefined => {
    if (!/^-?[.,0-9]+$/.test(raw)) return undefined;
    const typed = raw.replace(/^-?(?=[.,])/, sign => `${sign}0`);
    let digits: string | undefined;
    if (/[.,]$/.test(typed)) {
      // Dấu thập phân vừa gõ, chưa có chữ số nào sau nó.
      digits = ɵsdReadNumberText(`${typed}0`, this.decimalSeparator())?.slice(0, -1);
    } else {
      digits = ɵsdReadNumberText(typed, this.decimalSeparator());
    }
    // Từ dấu thứ hai cùng loại trở đi chỉ có thể là dấu nhóm, dù nhóm cuối chưa đủ ba chữ số (`1.234.`, `1.234.5`).
    if (digits === undefined && /^-?[1-9][0-9]{0,2}([.,])[0-9]{3}(?:\1[0-9]{3})*\1[0-9]{0,2}$/.test(typed)) {
      digits = typed.replace(/[.,]/g, '');
    }
    if (digits === undefined || !Number.isFinite(Number(digits))) return undefined;

    const text = this.#cutToPrecision(digits.replace('.', this.decimalSeparator()));
    return new RegExp(`^${this.regexPattern()}`).test(text) ? text : undefined;
  };

  /** why: cắt trên chuỗi để bỏ phần lẻ vượt precision, không phát sinh sai số làm tròn nhị phân. */
  #cutToPrecision = (text: string): string => {
    const [integer, fraction] = text.split(this.decimalSeparator());
    const precision = Math.max(0, this.precision());
    return fraction === undefined || !precision ? integer : integer + this.decimalSeparator() + fraction.slice(0, precision);
  };

  #formatNumber = (text: any) => {
    const fmt = this.format() ?? this.coreConfiguration?.format?.number;
    if (fmt === '1.234.567,89') {
      return NumberUtilities.toVN((text?.toString() || '').replace(/\./g, ''));
    } else {
      return NumberUtilities.toISO((text?.toString() || '').replace(/,/g, ''));
    }
  };

  #toNumber = (text: any): number => {
    const raw = text?.toString() || '';
    const value = raw.split(this.thousandsSeparator()).join('').replace(this.decimalSeparator(), '.');
    return +value;
  };

  reValidate = () => {
    this.formControl.updateValueAndValidity();
  };

  #updateValidator = (
    req: boolean,
    minVal: number | undefined,
    maxVal: number | undefined,
    val: SdCustomValidator | undefined,
    inl: string | undefined
  ) => {
    const validators: ValidatorFn[] = [];
    const asyncValidators: AsyncValidatorFn[] = [];

    if (req) validators.push(Validators.required);
    if (minVal != null) validators.push(Validators.min(minVal));
    if (maxVal != null) validators.push(Validators.max(maxVal));
    if (val) asyncValidators.push(HandleSdCustomValidator(val));
    if (inl) validators.push(SdInlineErrorValidator);

    this.formControl.setValidators(validators.length ? validators : null);
    this.formControl.setAsyncValidators(asyncValidators.length ? asyncValidators : null);
    this.formControl.updateValueAndValidity({ emitEvent: false });
    this.#validatorVersion.update(version => version + 1);
  };

  #onChange = (value: any) => {
    this.valueModel.set(value ?? null);
    this.sdChange.emit(value ?? null);
    // why: KHÔNG dùng { emitEvent: false } ở đây. formControl mang async validator
    // ([validator] → HandleSdCustomValidator). Nếu set value mà chặn event thì khi async
    // resolve, setErrors cũng chạy với emitEvent:false → AbstractControl.events không phát →
    // #state (sdFormControlState) không tick → errorMessage (computed theo #state) không
    // recompute → message lỗi không hiển thị (dù form invalid + viền đỏ). Để event lan ra để
    // #state tick. formControl.valueChanges không có subscriber nào nên không gây vòng lặp.
    // why: người dùng sửa thì control của form phải dirty trước khi nhận giá trị, như value accessor của Angular;
    // ô hiển thị là inputControl nên formControl không tự dirty. Chỉ khi giá trị đổi: blur một ô trống không tính.
    if (!Object.is(this.formControl.value ?? null, value ?? null)) this.formControl.markAsDirty();
    this.formControl.setValue(value ?? null);
  };

  // why: method (không phải computed) để template re-eval mỗi change-detection.
  // clearable là opt-in; required không được clear; disabled/readonly ẩn nút.
  showClear = (): boolean => {
    if (!this.clearable() || this.required() || this.disabled() || this.readonly()) return false;
    return !sdIsEmpty(this.valueModel());
  };

  clear = ($event?: Event) => {
    $event?.stopPropagation();
    if (sdIsEmpty(this.formControl.value)) return;
    // Reset cả ô hiển thị (inputControl) lẫn giá trị thật (formControl), rồi
    // đồng bộ model + sdChange một lần.
    // why: KHÔNG dùng { emitEvent: false } cho formControl — đúng lý do đã ghi ở #onChange
    // bên dưới. formControl mang async validator ([validator] → HandleSdCustomValidator) +
    // required/min/max; chặn event thì setErrors lúc async resolve cũng im → #state
    // (sdFormControlState) không tick → errorMessage không recompute → xoá xong field rỗng
    // mà lỗi required không hiện. inputControl thì VẪN giữ emitEvent:false vì valueChanges
    // của nó có subscriber (parse + #onChange) sẽ chạy lại và emit sdChange lần hai.
    this.#show('');
    this.formControl.setValue(null);
    this.valueModel.set(null);
    this.sdChange.emit(null);
    this.cleared.emit();
  };

  onKeyupEnter = () => {
    const val: string = (this.inputControl.value ?? '').toString();
    if (val.length > val.trim().length) {
      this.inputControl.setValue(val.trim());
    }
    this.keyupEnter.emit(this.inputControl.value);
    if (this.blurOnEnter()) {
      this.blur();
    }
  };

  onKeydown = (event: KeyboardEvent) => {
    // why: chỉ kiểm ký tự in được. Danh sách keyCode cũ chặn Cmd+C/X/A trên macOS, Ctrl+Z,
    // Enter (mất submit ngầm của form) và Esc (overlay bao ngoài không đóng được).
    // Tổ hợp Ctrl/Cmd là phím tắt chỉnh sửa; AltGr báo ctrlKey nhưng gõ ra ký tự nên vẫn phải kiểm.
    if ((event.ctrlKey || event.metaKey) && !event.getModifierState?.('AltGraph')) return;
    // why: phím trong lúc IME ghép chữ (isComposing, hoặc keyCode 229 ở trình duyệt chỉ báo cái này) thuộc về IME; chặn
    // nó làm hỏng phần đang ghép. Chữ ghép xong được kiểm ở onCompositionEnd.
    if (event.isComposing || event.keyCode === 229) return;
    // why: autofill / trình quản lý mật khẩu phát keydown không có key. Phím điều khiển (Enter, Escape, mũi tên, Tab,
    // F1…) có key dài hơn một ký tự; đếm theo code point để emoji (2 code unit) vẫn bị kiểm.
    const key = event.key;
    if (typeof key !== 'string' || [...key].length !== 1) return;

    this.#typeKey(event, key);
  };

  onPaste(event: ClipboardEvent) {
    event.preventDefault();
    if (this.disabled() || this.readonly()) return;
    const next = this.#normalizeClipboard(event.clipboardData?.getData('text') ?? '');
    if (next === undefined) return;

    const target = event.target as HTMLInputElement;
    const start = target.selectionStart ?? target.value.length;
    const end = target.selectionEnd ?? start;
    const prefix = this.#ungroup(target.value.slice(0, start));
    const candidate = prefix + next + this.#ungroup(target.value.slice(end));
    const decimal = this.decimalSeparator();
    const escapedDecimal = decimal === '.' ? '\\.' : decimal;
    if (!new RegExp(`^-?[0-9]+(${escapedDecimal}[0-9]*)?$`).test(candidate)) return;
    if (!Number.isFinite(this.#toNumber(candidate))) return;

    const cut = this.#cutToPrecision(candidate);
    const value = cut.endsWith(decimal) ? cut.slice(0, -1) : cut;
    if (!new RegExp(`^${this.regexPattern()}`).test(value)) return;

    // why: `value` đã đọc xong theo định dạng đang dùng, không được ghép với các ký tự gõ trước đó để đọc lại.
    this.#typed = { shown: '', raw: '' };
    this.inputControl.markAsDirty();
    // why: dùng cùng subscription với nhập tay để cập nhật model, sdChange và validator min/max.
    this.inputControl.setValue(value);

    const formatted = String(this.inputControl.value);
    let remaining = Math.min(prefix.length + next.length, value.length);
    let caret = 0;
    while (caret < formatted.length && remaining > 0) {
      if (formatted[caret] !== this.thousandsSeparator()) remaining--;
      caret++;
    }
    target.setSelectionRange(caret, caret);
  }

  #normalizeClipboard(text: string): string | undefined {
    return ɵsdReadNumberText(text, this.decimalSeparator())?.replace('.', this.decimalSeparator());
  }

  onCompositionEnd(event: CompositionEvent) {
    const compositionValue = event.data;
    const regExp = new RegExp(`^${this.regexPattern()}`);
    // why: một phần của số (`.`, `,5`) tự nó không phải số; khi đó xét cả ô, vốn đã được đọc lại lúc giá trị đổi.
    const partOfNumber = /^[.,0-9]+$/.test(compositionValue) && regExp.test(String(this.inputControl.value ?? ''));
    if (compositionValue && !regExp.test(compositionValue) && !partOfNumber) {
      this.inputControl.setValue(this.#preCompositionValue || '');
    }
    this.#preCompositionValue = undefined;
  }

  onCompositionStart(event: CompositionEvent) {
    this.#field = event.target as HTMLInputElement;
    this.#preCompositionValue = this.inputControl.value;
  }

  /** Ô đang được gõ: input của Material hoặc của `sd-inline-text`. */
  #field?: HTMLInputElement;

  #typeKey = (event: KeyboardEvent, key: string) => {
    if (this.disabled() || this.readonly()) return;
    const field = (this.#field = event.target as HTMLInputElement);
    const current = field.value;
    if (current !== this.#typed.shown) this.#typed = { shown: current, raw: this.#ungroup(current) };

    const start = field.selectionStart ?? current.length;
    const end = field.selectionEnd ?? start;
    const before = current.slice(0, start);
    const after = current.slice(end);
    const decimal = this.decimalSeparator();
    // why: phím thập phân của bàn phím số gửi `.` hoặc `,` tuỳ layout của hệ điều hành, nhưng luôn có nghĩa là dấu thập phân.
    const numpadDecimal = event.code === 'NumpadDecimal';
    const added = numpadDecimal ? decimal : key;

    if (this.type() !== 'positive' && before + added + after === '-') return;

    const read = numpadDecimal && (before + after).includes(decimal) ? undefined : this.#readTyped(before, added, after);
    if (!read) {
      event.preventDefault();
      return;
    }
    if (start === end && this.#getValueWithFormat(read.text) === current) {
      // Phím không đổi gì trên ô (số lẻ vượt precision, dấu nhóm đã có sẵn): chỉ nhớ lại để đọc đúng phím sau.
      event.preventDefault();
      this.#typed.raw = read.raw;
      return;
    }
    if (added !== key) {
      event.preventDefault();
      field.setRangeText(added, start, end, 'end');
      this.inputControl.markAsDirty();
      this.inputControl.setValue(field.value);
    }
  };

  onFocus = () => {
    this.isFocused = true;
    this.sdFocus.emit();

    // RxJS 7 chuẩn bài
    if (this.sdFocusForceBlur.observed) {
      this.blur();
      this.sdFocusForceBlur.emit();
    }
  };

  onBlur = () => {
    this.isFocused = false;
    const val: string = (this.inputControl.value ?? '').toString();
    // Rời ô là gõ xong: lần sau tính tiếp từ số đang hiện.
    this.#typed = { shown: val, raw: this.#ungroup(val) };

    if (!val || val.trim() === '') {
      this.inputControl.setValue('', { emitEvent: false });
      this.#onChange(null);
      this.sdBlur.emit(null);
      return;
    }

    const arrayValue = val.split(this.decimalSeparator());
    if (arrayValue.length >= 2 && arrayValue[1] == '') {
      this.inputControl.setValue(this.#formatNumber(arrayValue[0]));
      // why: nhánh "gõ dở phần thập phân" (vd `12,`) trước đây return sớm mà KHÔNG emit
      // sdBlur — mọi nhánh blur khác đều emit. Consumer nghe (sdBlur) để commit/validate
      // sẽ im lặng bỏ qua đúng trường hợp này. Emit trước khi return, dùng
      // formControl.value giống nhánh blur bình thường phía dưới.
      this.sdBlur.emit(this.formControl.value);
      return;
    }

    if (val.length > val.trim().length) {
      this.inputControl.setValue(val.trim());
    }
    this.sdBlur.emit(this.formControl.value);
  };

  onClick = () => {
    if (this.sdViewDef()?.templateRef) {
      if (!this.formControl.disabled && !this.isFocused) {
        this.focus();
      }
    }
  };

  blur = () => {
    this.isFocused = false;
    const inline = this.inlineRef();
    if (inline) inline.blur();
    else this.control()?.nativeElement?.blur();
  };

  focus = () => {
    this.isFocused = true;
    // why: vẫn 100ms như cũ — chỉ scope handle theo DestroyRef để không chạy sau destroy.
    this.#timers.schedule(() => this.#focusActiveInput(), 100);
  };
}
