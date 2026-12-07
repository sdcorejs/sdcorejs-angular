import { DOCUMENT } from '@angular/common';
import { InjectionToken, inject } from '@angular/core';

import { SdScanDecoder, SdScanDetection, SdScanFormat } from './scan-input.model';

/** The part of the browser `BarcodeDetector` the adapter uses (the API is not in the TypeScript DOM lib). */
interface ɵSdBarcodeDetector {
  detect(source: HTMLVideoElement): Promise<readonly { rawValue: string; format: string }[]>;
}
interface ɵSdBarcodeDetectorConstructor {
  new (options?: { formats?: readonly string[] }): ɵSdBarcodeDetector;
  getSupportedFormats?(): Promise<readonly string[]>;
}

/**
 * Decoder adapter over the browser `BarcodeDetector` (Shape Detection API). Nothing is read from
 * `window` until a method runs, so creating it is safe during server-side rendering. When the browser has
 * no `BarcodeDetector`, `isSupported` resolves `false` and `sd-scan-input` hides its camera button.
 *
 * @param document the `DOCUMENT` whose window owns `BarcodeDetector`.
 */
export function sdBarcodeDetectorScanDecoder(document: Document): SdScanDecoder {
  let supported: Promise<readonly string[]> | undefined;
  const detectors = new Map<string, ɵSdBarcodeDetector>();
  const constructor = (): ɵSdBarcodeDetectorConstructor | undefined =>
    (document.defaultView as unknown as { BarcodeDetector?: ɵSdBarcodeDetectorConstructor } | null)?.BarcodeDetector;
  const supportedFormats = (): Promise<readonly string[]> => {
    supported ??= Promise.resolve()
      .then(() => constructor()?.getSupportedFormats?.() ?? [])
      .catch(() => []);
    return supported;
  };
  const usable = async (formats: readonly SdScanFormat[]): Promise<readonly string[]> => {
    const available = await supportedFormats();
    return formats.filter(format => available.includes(format));
  };

  return {
    async isSupported(formats) {
      if (!constructor()) return false;
      return (await usable(formats)).length > 0;
    },
    async detect(source, formats) {
      const Detector = constructor();
      if (!Detector) return [];
      const wanted = await usable(formats);
      if (!wanted.length) return [];
      const key = wanted.join(',');
      let detector = detectors.get(key);
      if (!detector) {
        detector = new Detector({ formats: wanted });
        detectors.set(key, detector);
      }
      const found = await detector.detect(source);
      return found
        .filter(item => wanted.includes(item.format) && typeof item.rawValue === 'string')
        .map((item): SdScanDetection => ({ rawValue: item.rawValue, format: item.format as SdScanFormat }));
    },
  };
}

/**
 * Camera decoder of `sd-scan-input`. Defaults to `sdBarcodeDetectorScanDecoder` (browser `BarcodeDetector`,
 * when the browser has it). Provide your own `SdScanDecoder` to use another engine, or `null` to turn the
 * camera off everywhere:
 *
 * ```ts
 * providers: [{ provide: SD_SCAN_DECODER, useValue: myDecoder }]
 * ```
 */
export const SD_SCAN_DECODER = new InjectionToken<SdScanDecoder | null>('SD_SCAN_DECODER', {
  providedIn: 'root',
  factory: () => sdBarcodeDetectorScanDecoder(inject(DOCUMENT)),
});
