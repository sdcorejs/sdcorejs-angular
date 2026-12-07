/**
 * Barcode and QR symbologies a camera decoder may read. The names are those of the browser
 * `BarcodeDetector` API, so the default adapter passes them through unchanged.
 */
export type SdScanFormat =
  | 'aztec'
  | 'codabar'
  | 'code_39'
  | 'code_93'
  | 'code_128'
  | 'data_matrix'
  | 'ean_8'
  | 'ean_13'
  | 'itf'
  | 'pdf417'
  | 'qr_code'
  | 'upc_a'
  | 'upc_e';

/** Every `SdScanFormat`, in the order of the type. */
export const SD_SCAN_FORMATS: readonly SdScanFormat[] = [
  'aztec',
  'codabar',
  'code_39',
  'code_93',
  'code_128',
  'data_matrix',
  'ean_8',
  'ean_13',
  'itf',
  'pdf417',
  'qr_code',
  'upc_a',
  'upc_e',
];

/** Where a code came from: a keyboard-wedge scanner, a person typing, or the camera. */
export type SdScanSource = 'scanner' | 'keyboard' | 'camera';

/** Field height: `sm` 32px (toolbar), `md` 40px (form), `lg` 48px (scan station). */
export type SdScanInputSize = 'sm' | 'md' | 'lg';

/** `auto`: camera button when a decoder can scan. `off`: no camera. `only`: the camera button replaces the field. */
export type SdScanCameraMode = 'auto' | 'off' | 'only';

/** What a code sent again inside `duplicateWindow` does. */
export type SdScanDuplicateMode = 'allow' | 'warn' | 'block';

/** Keys that end a code. `Tab` ends only a keyboard-wedge burst. */
export type SdScanTerminator = 'Enter' | 'Tab';

/** Optional sound (Web Audio, no audio file) and vibration (`navigator.vibrate`) after each result. */
export interface SdScanFeedback {
  readonly sound?: boolean;
  readonly vibrate?: boolean;
}

/** Answer of the application's `validate` callback. */
export interface SdScanResult {
  readonly status: 'accepted' | 'rejected' | 'duplicate';
  /** Shown after the result, e.g. "Parcel 12 of 40". Plain text. */
  readonly message?: string;
}

/** Second argument of `validate`. */
export interface SdScanContext {
  readonly source: SdScanSource;
  /** Symbology, for camera scans only. */
  readonly format?: SdScanFormat;
  /** How many times this code was sent inside `duplicateWindow`, this scan included (1 = first time). */
  readonly count: number;
  /** Aborted when the component is destroyed while `validate` runs. */
  readonly signal: AbortSignal;
}

/** One scan and its result, emitted by `sdScan` and `sdUndo`. */
export interface SdScanEvent {
  readonly code: string;
  readonly format?: SdScanFormat;
  readonly source: SdScanSource;
  /** When the code was sent (not when `validate` answered). */
  readonly at: Date;
  readonly result: SdScanResult;
}

/** Why a scan or the camera failed. */
export type SdScanErrorReason = 'rejected' | 'duplicate' | 'validate-failed' | 'queue-full' | 'camera-denied' | 'unsupported';

/** Payload of `sdScanError`. */
export interface SdScanError {
  /** The code, or `null` for a camera error. */
  readonly code: string | null;
  readonly reason: SdScanErrorReason;
  /** What `validate` threw, or the camera error. */
  readonly error?: unknown;
}

/** One code found in a video frame. */
export interface SdScanDetection {
  readonly rawValue: string;
  readonly format: SdScanFormat;
}

/**
 * Camera decoder plugged in through `SD_SCAN_DECODER`. The library bundles no decoding engine: the
 * default adapter uses the browser `BarcodeDetector`; an application can provide its own (for example a
 * wrapper around a decoding library it already ships).
 */
export interface SdScanDecoder {
  /** `true` when at least one of `formats` can be read in this browser. */
  isSupported(formats: readonly SdScanFormat[]): Promise<boolean>;
  /** Codes in the current frame of `source`; an empty array when there is none. */
  detect(source: HTMLVideoElement, formats: readonly SdScanFormat[]): Promise<readonly SdScanDetection[]>;
}

/** The `validate` input: checks one code and answers accepted, rejected or duplicate. */
export type SdScanValidator = (code: string, context: SdScanContext) => Promise<SdScanResult>;
