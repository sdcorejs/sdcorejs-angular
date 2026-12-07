// Fixtures of the sd-scan-input specs. Spec-only: nothing in the library imports this file.
import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component } from '@angular/core';
import { tick } from '@angular/core/testing';
import { FormGroup } from '@angular/forms';

import { SdScanInput } from './scan-input.component';
import {
  SdScanCameraMode,
  SdScanDecoder,
  SdScanDetection,
  SdScanDuplicateMode,
  SdScanError,
  SdScanEvent,
  SdScanInputSize,
  SdScanValidator,
} from './scan-input.model';

/** A host binding every input the specs change. */
@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdScanInput],
  template: `
    <sd-scan-input
      autoId="t"
      [name]="name"
      [form]="form"
      [label]="label"
      [size]="size"
      [required]="required"
      [disabled]="disabled"
      [viewed]="viewed"
      [hideInlineError]="hideInlineError"
      [validate]="validate"
      [duplicate]="duplicate"
      [duplicateWindow]="duplicateWindow"
      [queueSize]="queueSize"
      [historySize]="historySize"
      [undoable]="undoable"
      [camera]="camera"
      [cameraContinuous]="cameraContinuous"
      [(model)]="value"
      [(keepFocus)]="keepFocus"
      (sdScan)="scans.push($event)"
      (sdScanError)="errors.push($event)"
      (sdUndo)="undos.push($event)"
      (sdChange)="changes.push($event)"
      (sdFocus)="focuses = focuses + 1"
      (sdBlur)="blurs.push($event)" />
  `,
})
export class ScanHostComponent {
  name = 'code';
  form: FormGroup | undefined;
  label: string | undefined = 'Parcel code';
  size: SdScanInputSize = 'md';
  required = false;
  disabled = false;
  viewed = false;
  hideInlineError = false;
  validate: SdScanValidator | undefined;
  duplicate: SdScanDuplicateMode = 'warn';
  duplicateWindow = 10_000;
  queueSize = 5;
  historySize = 10;
  undoable = false;
  camera: SdScanCameraMode = 'auto';
  cameraContinuous = false;
  value: string | null = null;
  keepFocus = false;
  focuses = 0;
  readonly scans: SdScanEvent[] = [];
  readonly errors: SdScanError[] = [];
  readonly undos: SdScanEvent[] = [];
  readonly changes: (string | null)[] = [];
  readonly blurs: (string | null)[] = [];
}

/** Keydown, then the character lands in the field, as a browser does; `gap` ms between characters (fakeAsync). */
export function typeKeys(input: HTMLInputElement, text: string, gap: number): void {
  for (const character of text) {
    input.dispatchEvent(new KeyboardEvent('keydown', { key: character, bubbles: true, cancelable: true }));
    input.value += character;
    input.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: character, bubbles: true }));
    tick(gap);
  }
}

/** Dispatches one keydown and returns it (check `defaultPrevented`). */
export function press(input: HTMLElement, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  input.dispatchEvent(event);
  return event;
}

/** A wedge scan: characters 5ms apart, then Enter. */
export function scan(input: HTMLInputElement, code: string): void {
  typeKeys(input, code, 5);
  press(input, 'Enter');
}

/** A `validate` whose answers the spec resolves one by one. */
export function deferredValidate(): {
  validate: jasmine.Spy<SdScanValidator>;
  resolveNext: (status?: 'accepted' | 'rejected' | 'duplicate', message?: string) => void;
  rejectNext: (error: unknown) => void;
  readonly pending: number;
} {
  const waiting: {
    resolve: (value: { status: 'accepted' | 'rejected' | 'duplicate'; message?: string }) => void;
    reject: (error: unknown) => void;
  }[] = [];
  const validate = jasmine.createSpy<SdScanValidator>('validate').and.callFake(
    () =>
      new Promise((resolve, reject) => {
        waiting.push({ resolve, reject });
      })
  );
  return {
    validate,
    resolveNext: (status = 'accepted', message) => waiting.shift()?.resolve(message === undefined ? { status } : { status, message }),
    rejectNext: error => waiting.shift()?.reject(error),
    get pending() {
      return waiting.length;
    },
  };
}

/** A decoder that answers `supported` and returns `codes` one per `detect` call (then nothing). */
export function fakeDecoder(supported = true, codes: readonly SdScanDetection[] = []): SdScanDecoder & { detects: number } {
  const queue = [...codes];
  const decoder = {
    detects: 0,
    isSupported: () => Promise.resolve(supported),
    detect: () => {
      decoder.detects++;
      const next = queue.shift();
      return Promise.resolve(next ? [next] : []);
    },
  };
  return decoder;
}

/** A real MediaStream (one video track from a canvas), so `<video>.srcObject` accepts it. */
export function fakeStream(): { stream: MediaStream; stops: jasmine.Spy[] } {
  const canvas = document.createElement('canvas');
  canvas.width = 8;
  canvas.height = 8;
  const stream = canvas.captureStream();
  const stops = stream.getTracks().map(track => spyOn(track, 'stop').and.callThrough());
  return { stream, stops };
}
