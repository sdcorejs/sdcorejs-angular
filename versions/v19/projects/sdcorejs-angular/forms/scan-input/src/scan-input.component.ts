import { DOCUMENT, NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  NgZone,
  PLATFORM_ID,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  isDevMode,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Utilities } from '@sdcorejs/utils/fns';
import { SdButton } from '@sdcorejs/angular/components/button';
import { SdInform } from '@sdcorejs/angular/components/inform';
import { SdModal } from '@sdcorejs/angular/components/modal';
import { SdView } from '@sdcorejs/angular/components/view';
import { SdLabel } from '@sdcorejs/angular/forms/label';
import {
  SdViewed,
  SdViewedInput,
  sdFormControlState,
  sdViewedTransform,
  ɵSdFormControlParent,
  ɵsdFormControlConnector,
  ɵsdTimerScope,
} from '@sdcorejs/angular/forms/models';
import type { SdLabelPlacement } from '@sdcorejs/angular/forms/models';
import { I18nService, SdTranslatePipe } from '@sdcorejs/angular/i18n';
import { SdIcon } from '@sdcorejs/angular/modules/icon';
import { SdDateTimeService } from '@sdcorejs/angular/services/date-time';

import { SD_SCAN_DECODER } from './scan-input.decoder';
import {
  SD_SCAN_FORMATS,
  SdScanCameraMode,
  SdScanDuplicateMode,
  SdScanError,
  SdScanErrorReason,
  SdScanEvent,
  SdScanFeedback,
  SdScanFormat,
  SdScanInputSize,
  SdScanResult,
  SdScanSource,
  SdScanTerminator,
  SdScanValidator,
} from './scan-input.model';
import { ɵSdScanDuplicateLog, ɵSdScanQueue, ɵsdClassifyScanBurst, ɵsdIsPrintableKey } from './scan-input.wedge';

/** Most rows the history keeps; a larger `historySize` is clamped. */
const HISTORY_LIMIT = 50;
/** Time between two camera frames handed to the decoder. */
const DETECT_INTERVAL = 150;
/** Length of the background flash after a result. */
const FLASH_DURATION = 600;
/**
 * An open dialog: keep focus never takes the focus away from one. Material dialogs (`sd-modal`, bottom sheets) carry
 * `role="dialog"` in the CDK overlay but no `aria-modal` by default, so they are matched by role.
 */
const OPEN_DIALOG =
  '[aria-modal="true"], dialog[open], .cdk-overlay-container [role="dialog"], .cdk-overlay-container [role="alertdialog"]';

/** One code waiting for, or going through, `validate`. */
interface ScanItem {
  readonly code: string;
  readonly source: SdScanSource;
  readonly format?: SdScanFormat;
  readonly at: Date;
  /** Sends of this code inside `duplicateWindow`, this one included. */
  readonly count: number;
}

type FeedbackKind = 'validating' | 'accepted' | 'rejected' | 'duplicate' | 'error';

/** What the feedback line shows. `live` is the region that announces it. */
interface Feedback {
  readonly kind: FeedbackKind;
  readonly code: string;
  readonly result: string;
  readonly message: string;
  /** Full sentence read by screen readers: code, result and message. */
  readonly announce: string;
  readonly live: 'status' | 'alert';
}

/** One row of the session history, newest first. */
interface HistoryRow {
  readonly id: number;
  readonly code: string;
  readonly at: Date;
  readonly time: string;
  readonly status: SdScanResult['status'];
  readonly result: string;
  readonly message: string;
  /** The emitted event; absent for a scan that never got a result (queue full, `validate` failed). */
  readonly event?: SdScanEvent;
}

/**
 * Scan field: takes codes from a keyboard-wedge scanner, the keyboard or the camera, checks each one with
 * the application's `validate` callback and reports the result in text, icon and colour. Scans keep their
 * order while `validate` runs, duplicates inside a time window are counted, and a scan station can keep the
 * focus in the field. Form contract as `sd-input`: `[(model)]`, `[form]` + `name`, `required`, `disabled`,
 * `viewed`.
 */
@Component({
  selector: 'sd-scan-input',
  standalone: true,
  imports: [MatTooltipModule, NgTemplateOutlet, SdButton, SdIcon, SdInform, SdLabel, SdModal, SdTranslatePipe, SdView],
  templateUrl: './scan-input.component.html',
  styleUrl: './scan-input.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-size]': 'size()',
    '[class.sd-scan-input--float-label]': "!!label() && labelPlacement() !== 'top' && !isViewed()",
    '[class.sd-scan-input--viewed]': 'isViewed()',
  },
})
export class SdScanInput {
  readonly #document = inject(DOCUMENT);
  readonly #browser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly #zone = inject(NgZone);
  readonly #injector = inject(Injector);
  readonly #i18n = inject(I18nService);
  readonly #dateTime = inject(SdDateTimeService);
  readonly #decoder = inject(SD_SCAN_DECODER, { optional: true });
  readonly #timers = ɵsdTimerScope();

  readonly id = `sd-scan-input-${Utilities.generateUuid()}`;
  readonly inputId = `${this.id}-input`;
  readonly labelId = `${this.id}-label`;
  readonly errorId = `${this.id}-error`;
  readonly helperId = `${this.id}-helper`;
  readonly historyCaptionId = `${this.id}-history`;

  // ---- Form contract (as sd-input) ----
  readonly autoIdInput = input<string | null | undefined>(undefined, { alias: 'autoId' });
  /** `forms-scan-input-<autoId>`, on the `<input>`; parts add `-mode`, `-camera`, `-undo`, `-history`. */
  readonly autoId = computed(() => (this.autoIdInput() ? `forms-scan-input-${this.autoIdInput()}` : undefined));
  readonly name = input<string>(Utilities.generateUuid());
  readonly form = input<ɵSdFormControlParent>();
  readonly label = input<string | null | undefined>();
  /** `'float'` (default): the label sits on the top border, so the placeholder stays visible. `'top'`: label above. */
  readonly labelPlacement = input<SdLabelPlacement>('float');
  /** Defaults to "Scan or type a code, then press Enter" in the active language. */
  readonly placeholder = input<string | null | undefined>();
  readonly helperText = input<string | null | undefined>();
  readonly required = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** `true` (or `'inline'`): the last accepted code as read-only text, like `sd-input` `[viewed]`. */
  readonly viewed = input<SdViewed, SdViewedInput>(false, { transform: sdViewedTransform });
  readonly hideInlineError = input(false, { transform: booleanAttribute });
  /** Code of the last accepted scan. The field itself empties after every send. */
  readonly model = model<string | null>(null);

  // ---- Scanning ----
  readonly size = input<SdScanInputSize>('md');
  /** Symbologies the camera reads; nothing = every format the decoder supports. */
  readonly formats = input<readonly SdScanFormat[] | null | undefined>();
  readonly terminators = input<readonly SdScanTerminator[]>(['Enter', 'Tab']);
  /** Largest gap (ms) between two characters of a keyboard-wedge burst. */
  readonly wedgeInterval = input(30, { transform: (value: unknown) => numberAttribute(value, 30) });
  readonly camera = input<SdScanCameraMode>('auto');
  /** Keeps the camera open after a code, for scanning a series. */
  readonly cameraContinuous = input(false, { transform: booleanAttribute });
  /** Scan station mode: focus returns to the field when it falls to the page body. The mode chip toggles it. */
  readonly keepFocus = model<boolean>(false);
  /** `false` sets `inputmode="none"`: no on-screen keyboard on a handheld with a built-in scanner. */
  readonly virtualKeyboard = input(true, { transform: booleanAttribute });
  readonly duplicate = input<SdScanDuplicateMode>('warn');
  readonly duplicateWindow = input(10_000, { transform: (value: unknown) => numberAttribute(value, 10_000) });
  /** Checks one code. Without it every scan is accepted. */
  readonly validate = input<SdScanValidator | null | undefined>();
  /** Scans that may wait while `validate` runs; one more is refused with `'queue-full'`. */
  readonly queueSize = input(5, { transform: (value: unknown) => numberAttribute(value, 5) });
  /** Rows of the session history; 0 hides it. Clamped to 50. */
  readonly historySize = input(0, { transform: (value: unknown) => numberAttribute(value, 0) });
  /** Shows Undo after an accepted or duplicate scan. */
  readonly undoable = input(false, { transform: booleanAttribute });
  readonly feedback = input<SdScanFeedback | null | undefined>();

  // ---- Outputs ----
  /** The value changed: an accepted scan, `clear()`, or a write of the registered form control. */
  readonly sdChange = output<string | null>();
  readonly sdFocus = output<void>();
  /** Payload: the current value (last accepted code). */
  readonly sdBlur = output<string | null>();
  /** Every result: accepted, rejected or duplicate. */
  readonly sdScan = output<SdScanEvent>();
  readonly sdScanError = output<SdScanError>();
  /** The scan the person undid; the application reverts its own data. */
  readonly sdUndo = output<SdScanEvent>();

  readonly formControl = new FormControl<string | null>(null);
  readonly #connector = ɵsdFormControlConnector<string | null, string | null>({
    form: this.form,
    name: this.name,
    control: computed(() => this.formControl),
    model: this.model,
    writeModel: value => {
      this.model.set(value);
      this.sdChange.emit(value);
    },
    required: this.required,
    disabled: this.disabled,
    viewed: this.viewed,
  });
  readonly #state = sdFormControlState(computed(() => this.formControl));

  protected readonly isViewed = computed(() => this.viewed() !== false);
  protected readonly isDisabled = computed(() => this.disabled() || this.#connector.state().disabled);
  protected readonly placeholderText = computed(() => this.placeholder() || this.#i18n.t('core.component.scan-input.placeholder'));
  /** Required message, shown once the field was touched or changed (as sd-input). */
  protected readonly errorMessage = computed(() => {
    void this.#state();
    // why: the connector adds Validators.required without emitting, so read `required` as a dependency too.
    void this.required();
    const control = this.formControl;
    if (!control.invalid || !(control.touched || control.dirty)) return undefined;
    return control.hasError('required') ? this.#i18n.t('core.form.input.required') : undefined;
  });
  protected readonly describedBy = computed(() => {
    if (this.errorMessage()) return this.errorId;
    return this.helperText() ? this.helperId : null;
  });
  protected readonly historyLimit = computed(() => Math.max(0, Math.min(HISTORY_LIMIT, Math.floor(this.historySize() || 0))));
  protected readonly showHistory = computed(() => this.historyLimit() > 0 && this.size() !== 'sm');
  protected readonly showChip = computed(() => this.size() !== 'sm');
  protected readonly buttonSize = computed(() => this.size());

  // ---- UI state ----
  protected readonly busy = signal(false);
  protected readonly focused = signal(false);
  protected readonly feedbackState = signal<Feedback | null>(null);
  protected readonly history = signal<readonly HistoryRow[]>([]);
  protected readonly undoTarget = signal<HistoryRow | null>(null);
  protected readonly flash = signal<{ readonly tone: 'success' | 'error'; readonly cycle: number } | null>(null);
  /** `'checking'` until the decoder answered `isSupported`. */
  protected readonly cameraSupport = signal<'checking' | 'ready' | 'unsupported'>('checking');
  /** The camera was refused or failed: warning shown, field shown again in `camera="only"`. */
  protected readonly cameraUnavailable = signal(false);
  protected readonly cameraOpen = signal(false);
  protected readonly cameraCount = signal(0);
  protected readonly showCameraButton = computed(() => this.camera() !== 'off' && this.cameraSupport() === 'ready');
  /** `camera="only"` hides the field, unless the camera cannot be used. */
  protected readonly showField = computed(
    () => this.camera() !== 'only' || this.cameraSupport() === 'unsupported' || this.cameraUnavailable() || !this.#decoder
  );
  protected readonly feedbackTone = computed(() => {
    const kind = this.feedbackState()?.kind;
    if (kind === 'accepted') return 'success';
    if (kind === 'duplicate') return 'warning';
    if (kind === 'rejected' || kind === 'error') return 'error';
    if (kind === 'validating') return 'info';
    return null;
  });

  private readonly inputRef = viewChild<ElementRef<HTMLInputElement>>('input');
  private readonly cameraButtonRef = viewChild('cameraOnly', { read: ElementRef<HTMLElement> });
  private readonly modalRef = viewChild<SdModal>('cameraModal');
  private readonly videoRef = viewChild<ElementRef<HTMLVideoElement>>('video');

  // Key buffer of the burst being typed. Plain fields, not signals: a scanner types a character every few
  // milliseconds and nothing on screen depends on them until the code is sent.
  #times: number[] = [];
  #manual = false;
  #composing = false;
  readonly #queue = new ɵSdScanQueue<ScanItem>();
  readonly #log = new ɵSdScanDuplicateLog();
  readonly #abort = new AbortController();
  #rowId = 0;
  #flashCycle = 0;
  #destroyed = false;
  #stream: MediaStream | null = null;
  #lastCameraCode: string | null = null;
  #cameraRun = 0;
  #audio: AudioContext | null = null;

  constructor() {
    // why: the key handlers run outside the Angular zone, so a wedge burst of 13 characters does not start
    // 13 change detections; only a terminator or Esc re-enters the zone.
    effect(onCleanup => {
      const element = this.inputRef()?.nativeElement;
      if (!element) return;
      const keydown = (event: KeyboardEvent): void => this.#onKeydown(event, element);
      const inputEvent = (event: Event): void => this.#onInput(event, element);
      const compositionStart = (): void => {
        this.#composing = true;
      };
      const compositionEnd = (): void => {
        this.#composing = false;
        this.#manual = true;
      };
      this.#zone.runOutsideAngular(() => {
        element.addEventListener('keydown', keydown);
        element.addEventListener('input', inputEvent);
        element.addEventListener('compositionstart', compositionStart);
        element.addEventListener('compositionend', compositionEnd);
      });
      onCleanup(() => {
        element.removeEventListener('keydown', keydown);
        element.removeEventListener('input', inputEvent);
        element.removeEventListener('compositionstart', compositionStart);
        element.removeEventListener('compositionend', compositionEnd);
      });
    });

    effect(() => {
      const mode = this.camera();
      const formats = this.#formats();
      if (!this.#browser) return;
      untracked(() => void this.#checkCamera(mode, formats));
    });

    effect(() => {
      const disabled = this.isDisabled();
      const cameraOff = this.camera() === 'off';
      if (!disabled && !cameraOff) return;
      untracked(() => {
        if (disabled) this.#discardPendingScans();
        if (this.cameraOpen()) this.closeCamera();
        else ++this.#cameraRun;
      });
    });

    effect(() => {
      if (isDevMode() && this.historySize() > HISTORY_LIMIT) {
        console.warn(`[sd-scan-input] historySize ${this.historySize()} is clamped to ${HISTORY_LIMIT}.`);
      }
    });

    inject(DestroyRef).onDestroy(() => {
      this.#destroyed = true;
      this.#abort.abort();
      this.#queue.clear();
      this.#stopCamera();
      void this.#audio?.close().catch(() => undefined);
      this.#audio = null;
    });
  }

  // ---- Public methods ----

  /** Focuses the field (or the camera button in `camera="only"`). */
  focus(): void {
    const target = this.inputRef()?.nativeElement ?? this.cameraButtonRef()?.nativeElement.querySelector('button');
    target?.focus();
  }

  /** Clears the value, the field and the feedback line. The history stays. */
  clear(): void {
    const element = this.inputRef()?.nativeElement;
    if (element) this.#resetBuffer(element);
    this.feedbackState.set(null);
    this.undoTarget.set(null);
    if (this.formControl.value !== null) {
      this.formControl.markAsDirty();
      this.formControl.setValue(null);
    }
  }

  /** Opens the camera dialog. Emits `sdScanError` (`'unsupported'` / `'camera-denied'`) when it cannot. */
  async openCamera(): Promise<void> {
    if (this.isDisabled() || this.cameraOpen() || this.#destroyed) return;
    const media = this.#mediaDevices();
    const decoder = this.#decoder;
    if (this.camera() === 'off' || !decoder || !media?.getUserMedia) {
      this.#cameraFailed('unsupported');
      return;
    }
    const run = ++this.#cameraRun;
    let supported = false;
    try {
      supported = await decoder.isSupported(this.#formats());
    } catch {
      supported = false;
    }
    if (!this.#canUseCamera(run)) return;
    if (!supported) {
      this.#cameraFailed('unsupported');
      return;
    }
    this.#lastCameraCode = null;
    this.cameraOpen.set(true);
    this.modalRef()?.open();
    try {
      const stream = await media.getUserMedia({ video: { facingMode: 'environment' } });
      if (!this.#canUseCamera(run) || !this.cameraOpen()) {
        stopTracks(stream);
        return;
      }
      this.#attach(stream);
      this.cameraUnavailable.set(false);
      void this.#countCameras(media, run);
      this.#scheduleDetect(run);
    } catch (error) {
      if (!this.#canUseCamera(run)) return;
      this.closeCamera();
      this.#cameraFailed(isPermissionError(error) ? 'camera-denied' : 'unsupported', error);
    }
  }

  /** Closes the camera dialog, stops every track and returns focus to the field. */
  closeCamera(): void {
    this.#stopCamera();
    const modal = this.modalRef();
    // The dialog reports `sdClosed`, which moves the focus; without an open dialog, move it here.
    if (modal?.isOpened()) modal.close();
    else this.#afterRender(() => this.focus());
  }

  /** Re-runs the validators of the form control. */
  reValidate(): void {
    this.formControl.updateValueAndValidity();
  }

  // ---- Template handlers ----

  protected statusIcon(kind: FeedbackKind): string {
    if (kind === 'accepted') return 'check_circle';
    if (kind === 'duplicate') return 'repeat';
    if (kind === 'rejected') return 'cancel';
    return 'error';
  }

  protected onFocus(): void {
    this.focused.set(true);
    this.sdFocus.emit();
  }

  protected onBlur(): void {
    this.focused.set(false);
    this.#connector.markAsTouched();
    this.sdBlur.emit(this.formControl.value ?? null);
    // why: a click on an empty part of the page moves focus to <body> only after the blur; check it then.
    if (this.keepFocus()) this.#timers.schedule(() => this.#restoreFocus(), 0);
  }

  protected toggleKeepFocus(): void {
    if (this.isDisabled()) return;
    const next = !this.keepFocus();
    this.keepFocus.set(next);
    // Turning the scanner mode on means "scan now": the field takes the focus from the chip.
    if (next) this.inputRef()?.nativeElement.focus();
  }

  protected focusField(event: MouseEvent): void {
    const element = this.inputRef()?.nativeElement;
    if (element && event.target !== element && !this.isDisabled()) element.focus();
  }

  protected undo(): void {
    const row = this.undoTarget();
    if (!row?.event || this.isDisabled()) return;
    this.undoTarget.set(null);
    this.feedbackState.set(null);
    this.history.update(rows => rows.filter(item => item.id !== row.id));
    this.#log.forget(row.code, row.at.getTime());
    this.sdUndo.emit(row.event);
    // The Undo button is gone; keep the person in the field instead of on <body>.
    this.inputRef()?.nativeElement.focus();
  }

  protected switchCamera(): void {
    void this.#switchCamera();
  }

  protected typeManually(): void {
    this.closeCamera();
  }

  /** `sdClosed` of the dialog (close button, Esc, `closeCamera()`, destroy). */
  protected onCameraClosed(): void {
    this.#stopCamera();
    // why: the dialog gives the focus back to the camera button when it closes; `sdClosed` comes after that,
    // so the field takes it here, as Esc in the camera is specified to do.
    this.#afterRender(() => this.focus());
  }

  // ---- Keyboard ----

  #onKeydown(event: KeyboardEvent, element: HTMLInputElement): void {
    if (this.isDisabled() || this.isViewed()) return;
    // why: Enter that confirms an IME composition is not a terminator.
    if (event.isComposing || this.#composing) return;
    if (ɵsdIsPrintableKey(event)) {
      if (!element.value) this.#times = [];
      this.#times.push(Date.now());
      return;
    }
    if (event.key === 'Enter') {
      if (!this.terminators().includes('Enter')) return;
      event.preventDefault();
      this.#zone.run(() => this.#sendTyped(element, this.#burstSource()));
      return;
    }
    if (event.key === 'Tab') {
      if (event.shiftKey || !this.terminators().includes('Tab') || !element.value.trim()) return;
      // Tab ends a code only after a wedge burst; after typing it moves the focus as usual.
      if (this.#burstSource(Date.now()) !== 'scanner') return;
      event.preventDefault();
      this.#zone.run(() => this.#sendTyped(element, 'scanner'));
      return;
    }
    if (event.key === 'Escape' && element.value) {
      event.preventDefault();
      event.stopPropagation();
      this.#resetBuffer(element);
    }
  }

  #onInput(event: Event, element: HTMLInputElement): void {
    if (!element.value) {
      this.#times = [];
      this.#manual = false;
      return;
    }
    const type = (event as InputEvent).inputType;
    // Paste, delete, autocorrect...: not a wedge burst.
    if (type && type !== 'insertText') this.#manual = true;
  }

  #burstSource(terminatorAt?: number): 'scanner' | 'keyboard' {
    if (this.#manual) return 'keyboard';
    const times = terminatorAt === undefined ? this.#times : [...this.#times, terminatorAt];
    return ɵsdClassifyScanBurst(times, this.wedgeInterval());
  }

  #sendTyped(element: HTMLInputElement, source: SdScanSource): void {
    const raw = element.value;
    this.#resetBuffer(element);
    this.#send(raw, source);
  }

  #resetBuffer(element: HTMLInputElement): void {
    element.value = '';
    this.#times = [];
    this.#manual = false;
  }

  // ---- Scan pipeline ----

  #send(raw: string, source: SdScanSource, format?: SdScanFormat): void {
    const code = raw.trim();
    if (!code || this.#destroyed || this.isDisabled()) return;
    const now = Date.now();
    const count = this.#log.record(code, now, this.duplicateWindow());
    const item: ScanItem = { code, source, format, at: new Date(now), count };
    if (!this.busy()) {
      void this.#run(item);
      return;
    }
    if (!this.#queue.offer(item, this.queueSize())) {
      // A refused scan was never processed, so it does not count as sent.
      this.#log.forget(code, now);
      this.#refuse(item, 'queue-full', this.#i18n.t('core.component.scan-input.queue-full', { count: this.#queue.size + 1 }));
    }
  }

  async #run(first: ScanItem): Promise<void> {
    this.busy.set(true);
    let item: ScanItem | undefined = first;
    while (item && !this.#destroyed) {
      await this.#process(item);
      if (this.isDisabled()) this.#discardPendingScans();
      this.#restoreFocus();
      item = this.#queue.take();
    }
    this.busy.set(false);
  }

  /** Waiting scans never reached validation and can be submitted again. */
  #discardPendingScans(): void {
    let item = this.#queue.take();
    while (item) {
      this.#log.forget(item.code, item.at.getTime());
      item = this.#queue.take();
    }
  }

  async #process(item: ScanItem): Promise<void> {
    const mode = this.duplicate();
    if (mode === 'block' && item.count > 1) {
      this.#finish(item, { status: 'duplicate' }, true);
      return;
    }
    this.feedbackState.set({
      kind: 'validating',
      code: item.code,
      result: this.#i18n.t('core.component.scan-input.validating'),
      message: '',
      announce: `${item.code} ${this.#i18n.t('core.component.scan-input.validating')}`,
      live: 'status',
    });
    this.undoTarget.set(null);
    const validate = this.validate();
    let result: SdScanResult = { status: 'accepted' };
    if (validate) {
      try {
        result = await validate(item.code, {
          source: item.source,
          format: item.format,
          count: item.count,
          signal: this.#abort.signal,
        });
        if (!result || !['accepted', 'rejected', 'duplicate'].includes(result.status)) {
          throw new TypeError(`[sd-scan-input] validate resolved an invalid result: ${JSON.stringify(result)}`);
        }
      } catch (error) {
        if (!this.#destroyed) {
          this.#refuse(item, 'validate-failed', this.#i18n.t('core.component.scan-input.validate-failed', { code: item.code }), error);
        }
        return;
      }
    }
    if (this.#destroyed) return;
    // `warn`: the application still decides; a result it does not reject is shown as a duplicate.
    if (mode === 'warn' && item.count > 1 && result.status !== 'rejected') result = { ...result, status: 'duplicate' };
    this.#finish(item, result, false);
  }

  /** A result from `validate` (or the duplicate block): value, events, history, feedback. */
  #finish(item: ScanItem, result: SdScanResult, blocked: boolean): void {
    const event: SdScanEvent = { code: item.code, format: item.format, source: item.source, at: item.at, result };
    if (result.status === 'accepted') {
      this.formControl.markAsDirty();
      this.formControl.setValue(item.code);
    }
    this.sdScan.emit(event);
    if (result.status === 'rejected') this.sdScanError.emit({ code: item.code, reason: 'rejected' });
    if (blocked) this.sdScanError.emit({ code: item.code, reason: 'duplicate' });

    const label = this.#i18n.t(`core.component.scan-input.result.${result.status}`);
    const parts: string[] = [];
    if (result.status === 'duplicate' && item.count > 1) {
      parts.push(
        this.#i18n.t('core.component.scan-input.duplicate', {
          count: item.count,
          code: item.code,
          seconds: Math.round(this.duplicateWindow() / 1000),
        })
      );
    }
    if (result.message) parts.push(result.message);
    const message = parts.join(' ');
    const row = this.#addRow(item, result.status, label, message, event);
    this.feedbackState.set({
      kind: result.status,
      code: item.code,
      result: label,
      message,
      announce: this.#announce(item.code, label, message),
      live: result.status === 'accepted' ? 'status' : 'alert',
    });
    this.undoTarget.set(this.undoable() && result.status !== 'rejected' ? row : null);
    this.#signal(result.status === 'accepted' ? 'success' : 'error');
  }

  /** A scan that got no result: queue full or `validate` failed. Rejected with its reason, never dropped silently. */
  #refuse(item: ScanItem, reason: Extract<SdScanErrorReason, 'queue-full' | 'validate-failed'>, message: string, error?: unknown): void {
    this.sdScanError.emit(error === undefined ? { code: item.code, reason } : { code: item.code, reason, error });
    const label = this.#i18n.t('core.component.scan-input.result.rejected');
    this.#addRow(item, 'rejected', label, message);
    this.feedbackState.set({
      kind: 'error',
      code: item.code,
      result: label,
      message,
      announce: this.#announce(item.code, label, message),
      live: 'alert',
    });
    this.undoTarget.set(null);
    this.#signal('error');
  }

  #addRow(item: ScanItem, status: SdScanResult['status'], result: string, message: string, event?: SdScanEvent): HistoryRow {
    const row: HistoryRow = {
      id: ++this.#rowId,
      code: item.code,
      at: item.at,
      time: this.#dateTime.toFormat(item.at, 'HH:mm:ss'),
      status,
      result,
      message,
      event,
    };
    const limit = this.historyLimit();
    if (limit > 0) this.history.update(rows => [row, ...rows].slice(0, limit));
    return row;
  }

  #announce(code: string, result: string, message: string): string {
    return this.#i18n.t('core.component.scan-input.announce', { code, result, message }).trim();
  }

  /** Flash, sound and vibration of a result. */
  #signal(tone: 'success' | 'error'): void {
    if (!this.#reducedMotion()) {
      const cycle = ++this.#flashCycle;
      this.flash.set({ tone, cycle });
      this.#timers.schedule(() => {
        if (this.flash()?.cycle === cycle) this.flash.set(null);
      }, FLASH_DURATION);
    }
    const feedback = this.feedback();
    if (feedback?.sound) this.#beep(tone);
    if (feedback?.vibrate) {
      try {
        this.#document.defaultView?.navigator.vibrate?.(tone === 'success' ? 40 : [60, 40, 60]);
      } catch {
        // Vibration is a nicety; a browser that refuses it changes nothing.
      }
    }
  }

  #reducedMotion(): boolean {
    return !!this.#document.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }

  #beep(tone: 'success' | 'error'): void {
    const view = this.#document.defaultView as unknown as {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    } | null;
    const Context = view?.AudioContext ?? view?.webkitAudioContext;
    if (!Context) return;
    try {
      const audio = (this.#audio ??= new Context());
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.frequency.value = tone === 'success' ? 880 : 220;
      gain.gain.value = 0.08;
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start();
      oscillator.stop(audio.currentTime + (tone === 'success' ? 0.08 : 0.2));
    } catch {
      // No sound when the browser blocks audio before a user gesture.
    }
  }

  /** Keep focus: back to the field only when the focus fell to <body> and no dialog is open. */
  #restoreFocus(): void {
    const element = this.inputRef()?.nativeElement;
    if (!this.keepFocus() || !element || this.isDisabled() || this.#destroyed) return;
    const active = this.#document.activeElement;
    if (active && active !== this.#document.body) return;
    if (this.#document.querySelector(OPEN_DIALOG)) return;
    element.focus({ preventScroll: true });
  }

  // ---- Camera ----

  #formats(): readonly SdScanFormat[] {
    const formats = this.formats();
    return formats?.length ? formats : SD_SCAN_FORMATS;
  }

  #mediaDevices(): MediaDevices | undefined {
    return this.#document.defaultView?.navigator?.mediaDevices;
  }

  async #checkCamera(mode: SdScanCameraMode, formats: readonly SdScanFormat[]): Promise<void> {
    const decoder = this.#decoder;
    let supported = false;
    if (mode !== 'off' && decoder && this.#mediaDevices()?.getUserMedia) {
      try {
        supported = await decoder.isSupported(formats);
      } catch {
        supported = false;
      }
    }
    if (this.#destroyed || mode !== this.camera()) return;
    this.cameraSupport.set(supported ? 'ready' : 'unsupported');
    // `camera="only"` without a usable camera: the field comes back, with the warning that says why.
    if (mode === 'only' && !supported) this.cameraUnavailable.set(true);
  }

  #cameraFailed(reason: 'camera-denied' | 'unsupported', error?: unknown): void {
    this.cameraUnavailable.set(true);
    if (reason === 'unsupported') this.cameraSupport.set('unsupported');
    this.sdScanError.emit(error === undefined ? { code: null, reason } : { code: null, reason, error });
    this.#afterRender(() => this.inputRef()?.nativeElement.focus());
  }

  #attach(stream: MediaStream): void {
    this.#stream = stream;
    const video = this.videoRef()?.nativeElement;
    if (!video) return;
    try {
      video.srcObject = stream;
      void video.play?.()?.catch(() => undefined);
    } catch {
      // A stream the element cannot play still reaches the decoder through the element.
    }
  }

  #canUseCamera(run: number): boolean {
    return run === this.#cameraRun && !this.#destroyed && !this.isDisabled() && this.camera() !== 'off';
  }

  async #countCameras(media: MediaDevices, run: number): Promise<void> {
    let count = 0;
    try {
      const devices = await media.enumerateDevices();
      count = devices.filter(device => device.kind === 'videoinput').length;
    } catch {
      // The active camera remains usable if device enumeration fails.
    }
    if (this.#canUseCamera(run)) this.cameraCount.set(count);
  }

  async #switchCamera(): Promise<void> {
    const media = this.#mediaDevices();
    const activeRun = this.#cameraRun;
    if (!media || !this.cameraOpen() || !this.#canUseCamera(activeRun)) return;
    let cameras: MediaDeviceInfo[] = [];
    try {
      cameras = (await media.enumerateDevices()).filter(device => device.kind === 'videoinput');
    } catch {
      cameras = [];
    }
    if (cameras.length < 2 || !this.#canUseCamera(activeRun)) return;
    const current = this.#stream?.getVideoTracks()[0]?.getSettings().deviceId;
    const next = cameras[(cameras.findIndex(device => device.deviceId === current) + 1) % cameras.length];
    const run = ++this.#cameraRun;
    this.#stopStream();
    try {
      const stream = await media.getUserMedia({ video: { deviceId: { exact: next.deviceId } } });
      if (!this.#canUseCamera(run) || !this.cameraOpen()) {
        stopTracks(stream);
        return;
      }
      this.#attach(stream);
      this.#scheduleDetect(run);
    } catch (error) {
      if (!this.#canUseCamera(run)) return;
      this.closeCamera();
      this.#cameraFailed(isPermissionError(error) ? 'camera-denied' : 'unsupported', error);
    }
  }

  #scheduleDetect(run: number): void {
    this.#zone.runOutsideAngular(() => this.#timers.schedule(() => void this.#detect(run), DETECT_INTERVAL));
  }

  async #detect(run: number): Promise<void> {
    const decoder = this.#decoder;
    const video = this.videoRef()?.nativeElement;
    if (run !== this.#cameraRun || !this.cameraOpen() || !decoder || !video) return;
    let found: readonly { rawValue: string; format: SdScanFormat }[] = [];
    try {
      found = await decoder.detect(video, this.#formats());
    } catch {
      found = [];
    }
    if (run !== this.#cameraRun || !this.cameraOpen()) return;
    const hit = found.find(item => item.rawValue.trim());
    // A code still in the frame is read once; it counts again only after it left the frame.
    if (hit && hit.rawValue !== this.#lastCameraCode) {
      this.#lastCameraCode = hit.rawValue;
      this.#zone.run(() => {
        this.#send(hit.rawValue, 'camera', hit.format);
        if (!this.cameraContinuous()) this.closeCamera();
      });
      if (!this.cameraContinuous()) return;
    } else if (!hit) {
      this.#lastCameraCode = null;
    }
    this.#scheduleDetect(run);
  }

  #stopStream(): void {
    if (this.#stream) stopTracks(this.#stream);
    this.#stream = null;
    const video = this.videoRef()?.nativeElement;
    if (video) {
      try {
        video.srcObject = null;
      } catch {
        // Nothing to detach.
      }
    }
  }

  #stopCamera(): void {
    this.#cameraRun++;
    this.#stopStream();
    this.cameraOpen.set(false);
    this.cameraCount.set(0);
  }

  #afterRender(callback: () => void): void {
    if (this.#destroyed) return;
    try {
      afterNextRender(callback, { injector: this.#injector });
    } catch {
      // The view is being destroyed (the dialog reports `sdClosed` from its own teardown): nothing to focus.
    }
  }
}

function stopTracks(stream: MediaStream): void {
  for (const track of stream.getTracks()) track.stop();
}

function isPermissionError(error: unknown): boolean {
  const name = (error as { name?: unknown } | null)?.name;
  return name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError';
}
