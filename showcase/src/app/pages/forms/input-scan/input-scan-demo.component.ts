import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { SdButton } from '@sdcorejs/angular/components/button';
import {
  SD_SCAN_DECODER,
  SdInputScan,
  SdScanDecoder,
  SdScanDetection,
  SdScanError,
  SdScanEvent,
  SdScanResult,
  SdScanValidator,
} from '@sdcorejs/angular/forms/input-scan';
import { DemoPageComponent, DemoSectionComponent } from '../../../shared/demo-page.component';

/** Fictional delivery note of the receiving example. */
const DELIVERY_NOTE = ['PKG-24001', 'PKG-24002', 'PKG-24003', 'PKG-24004', 'PKG-24005', 'PKG-24006'] as const;
/** Fictional code read by the demo decoder (GS1 prefix 20–29 is for internal use, never a real product). */
const CAMERA_CODE = '2000000000015';

/** Resolves after `ms`, or rejects when the field goes away (`signal` aborted). */
function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

/**
 * A decoder for the demo: it reads {@link CAMERA_CODE} one second after the camera starts. Nothing is decoded and
 * nothing leaves the browser; a real application provides a decoder of its own, or keeps the BarcodeDetector default.
 */
function demoDecoder(): SdScanDecoder {
  // When each camera stream started, by stream id: every opening of the camera starts a new stream.
  const started = new Map<string, number>();
  return {
    isSupported: () => Promise.resolve(true),
    detect: (video): Promise<readonly SdScanDetection[]> => {
      const stream = (video.srcObject as MediaStream | null)?.id ?? '';
      const now = Date.now();
      if (!started.has(stream)) started.set(stream, now);
      return Promise.resolve(now - started.get(stream)! >= 1_000 ? [{ rawValue: CAMERA_CODE, format: 'ean_13' }] : []);
    },
  };
}

@Component({
  selector: 'app-input-scan-camera-example',
  standalone: true,
  imports: [SdInputScan],
  providers: [{ provide: SD_SCAN_DECODER, useFactory: demoDecoder }],
  template: `
    <div class="fields">
      <sd-input-scan
        autoId="camera"
        label="Shelf label"
        [formats]="['ean_13', 'code_128', 'qr_code']"
        [historySize]="3"
        (sdScan)="last.set($event)"
        (sdScanError)="error.set($event)" />
      <sd-input-scan
        autoId="camera-only"
        label="Shelf label, camera only"
        camera="only"
        (sdScan)="last.set($event)"
        (sdScanError)="error.set($event)" />
    </div>
    <p class="demo-result">
      Last read: {{ last()?.code ?? 'none' }}
      @if (last(); as event) {
        <span> ({{ event.source }}, {{ event.format ?? 'no format' }})</span>
      }
      @if (error(); as failure) {
        <span> · Camera error: {{ failure.reason }}</span>
      }
    </p>
  `,
  styles: [
    `
      .fields {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 16px;
      }
      .fields > sd-input-scan {
        flex: 1 1 260px;
        min-width: 0;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputScanCameraExampleComponent {
  readonly last = signal<SdScanEvent | null>(null);
  readonly error = signal<SdScanError | null>(null);
}

@Component({
  selector: 'app-input-scan-demo',
  standalone: true,
  imports: [DemoPageComponent, DemoSectionComponent, SdButton, SdInputScan, InputScanCameraExampleComponent],
  // why: the page shows the camera only where it provides the demo decoder; elsewhere the fields have no camera, so
  // the pictures and tests do not depend on the BarcodeDetector support of the browser.
  providers: [{ provide: SD_SCAN_DECODER, useValue: null }],
  template: `
    <demo-page
      #demoPage
      title="Input Scan"
      description="A field for barcode and QR scanners: it tells a scan from typing, checks each code and answers with text, an icon and a flash.">
      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-inline-in-a-toolbar') {
        <demo-section
          heading="Inline in a toolbar"
          [props]="[{ name: 'size', value: 'sm' }]"
          note="The small size fits a toolbar: no mode chip and no history, the feedback line stays. Scan, or type a code and press Enter.">
          <div class="toolbar">
            <strong>Stock count</strong>
            <sd-input-scan autoId="toolbar" size="sm" (sdScan)="toolbarLast.set($event.code)" />
            <span class="demo-result">Last code: {{ toolbarLast() ?? 'none' }}</span>
          </div>
        </demo-section>
      }
      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-receiving-station') {
        <demo-section
          heading="Receiving station"
          [props]="[
            { name: 'size', value: 'lg' },
            { name: 'validate', value: '400ms' },
            { name: 'historySize', value: '8' },
            { name: 'undoable', value: 'true' },
          ]"
          note="Codes on the delivery note: PKG-24001 to PKG-24006. Any other code is rejected. Scans made while a code is checked wait in order. Turn on Scanner mode to keep the focus in the field.">
          <sd-input-scan
            autoId="station"
            size="lg"
            label="Parcel code"
            [disabled]="stationDisabled()"
            [validate]="checkParcel"
            [historySize]="8"
            undoable
            [(keepFocus)]="keepFocus"
            (sdScan)="onStationScan($event)"
            (sdUndo)="onStationUndo($event)" />
          <p class="demo-result">Received {{ received().length }} of {{ deliveryNote.length }}: {{ receivedText() }}</p>
          <div class="demo-actions">
            <sd-button
              type="outline"
              color="primary"
              [title]="stationDisabled() ? 'Enable scanner' : 'Disable scanner'"
              (click)="stationDisabled.set(!stationDisabled())" />
          </div>
        </demo-section>
      }
      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-duplicates') {
        <demo-section
          heading="Duplicates"
          [props]="[
            { name: 'duplicate', value: 'warn / block' },
            { name: 'duplicateWindow', value: '10000' },
          ]"
          note="Scan the same code twice within 10 seconds. Warn checks it again and marks it as a duplicate; block answers at once without checking.">
          <div class="fields">
            <div>
              <sd-input-scan
                autoId="dup-warn"
                label="Warn"
                [validate]="checkQuickly"
                [historySize]="5"
                (sdScan)="warnScans.set(warnScans() + 1)" />
              <p class="demo-result" data-demo-count="dup-warn">{{ warnScans() }} scans</p>
            </div>
            <div>
              <sd-input-scan
                autoId="dup-block"
                label="Block"
                duplicate="block"
                [validate]="checkQuickly"
                [historySize]="5"
                (sdScan)="blockScans.set(blockScans() + 1)" />
              <p class="demo-result" data-demo-count="dup-block">{{ blockScans() }} scans</p>
            </div>
          </div>
        </demo-section>
      }
      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-camera') {
        <demo-section
          heading="Camera"
          [props]="[
            { name: 'camera', value: 'auto / only' },
            { name: 'SD_SCAN_DECODER', value: 'demo decoder' },
          ]"
          note="This example provides a demo decoder that reads the fictional code 2000000000015 one second after the camera starts. The browser asks for the camera; nothing is sent anywhere. Without a decoder the camera button does not show.">
          <app-input-scan-camera-example />
        </demo-section>
      }
      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-form-integration') {
        <demo-section
          heading="Form integration"
          [props]="[
            { name: 'form / name / required', value: 'Core UI form registration' },
            { name: 'disabled / viewed', value: 'true' },
          ]"
          note="The control holds the last accepted code. A required field shows its error once it was touched.">
          <sd-input-scan
            autoId="seal"
            label="Seal number"
            [form]="form"
            name="seal"
            required
            helperText="Scan the seal on the container door." />
          <div class="demo-actions">
            <sd-button type="fill" color="primary" title="Check form" (click)="form.markAllAsTouched()" />
            <sd-button type="outline" title="Reset" (click)="reset()" />
          </div>
          <p class="demo-result">Form value: {{ formValue() }}</p>
          <div class="fields">
            <sd-input-scan autoId="disabled" label="Disabled" disabled />
            <sd-input-scan autoId="viewed" label="Viewed" viewed [model]="'SEAL-7731'" />
          </div>
        </demo-section>
      }
    </demo-page>
  `,
  styles: [
    `
      .toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
        padding: 8px 12px;
        border: 1px solid var(--sd-border);
        border-radius: 8px;
        background: var(--sd-surface-muted);
      }
      .toolbar > sd-input-scan {
        flex: 1 1 220px;
        min-width: 0;
      }
      .fields {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 16px;
        margin-top: 16px;
      }
      .fields > * {
        flex: 1 1 260px;
        min-width: 0;
      }
      .demo-result {
        margin: 8px 0 0;
        color: var(--sd-text-secondary);
        overflow-wrap: anywhere;
      }
      .demo-actions {
        display: flex;
        gap: 8px;
        margin: 12px 0 0;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputScanDemoComponent {
  readonly deliveryNote = DELIVERY_NOTE;
  readonly toolbarLast = signal<string | null>(null);
  readonly keepFocus = signal(false);
  readonly stationDisabled = signal(false);
  readonly received = signal<readonly string[]>([]);
  readonly receivedText = computed(() => this.received().join(', ') || 'nothing yet');
  readonly warnScans = signal(0);
  readonly blockScans = signal(0);

  readonly form = new FormGroup<{ seal?: FormControl<string | null> }>({});
  readonly formValue = signal('{}');

  constructor() {
    this.form.valueChanges.subscribe(() => this.formValue.set(JSON.stringify(this.form.getRawValue())));
  }

  /** Checks a parcel against the delivery note, as a server would (400ms). */
  readonly checkParcel: SdScanValidator = async (code, context): Promise<SdScanResult> => {
    await wait(400, context.signal);
    const index = DELIVERY_NOTE.indexOf(code as (typeof DELIVERY_NOTE)[number]);
    if (index < 0) return { status: 'rejected', message: 'Not on this delivery note' };
    return { status: 'accepted', message: `Parcel ${index + 1}/${DELIVERY_NOTE.length}` };
  };

  /** Accepts every code after 100ms. */
  readonly checkQuickly: SdScanValidator = async (_code, context): Promise<SdScanResult> => {
    await wait(100, context.signal);
    return { status: 'accepted' };
  };

  onStationScan(event: SdScanEvent): void {
    if (event.result.status !== 'accepted' || this.received().includes(event.code)) return;
    this.received.update(codes => [...codes, event.code]);
  }

  onStationUndo(event: SdScanEvent): void {
    // A duplicate did not add the parcel, so undoing it leaves the count alone.
    if (event.result.status !== 'accepted') return;
    this.received.update(codes => codes.filter(code => code !== event.code));
  }

  reset(): void {
    this.form.reset();
    this.form.markAsUntouched();
    this.form.markAsPristine();
  }
}
