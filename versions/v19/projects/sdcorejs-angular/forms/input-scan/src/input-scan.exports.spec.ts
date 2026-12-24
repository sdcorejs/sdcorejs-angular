import { reflectComponentType } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import * as entry from '../index';

describe('@sdcorejs/angular/forms/input-scan exports', () => {
  it('[SCN-U-01] exports the component, the decoder token, the formats and the BarcodeDetector adapter', () => {
    expect(entry.SdInputScan).toBeDefined();
    expect(entry.SD_SCAN_DECODER).toBeDefined();
    expect(entry.sdBarcodeDetectorScanDecoder).toEqual(jasmine.any(Function));
    expect(entry.SD_SCAN_FORMATS).toContain('code_128');
    expect(entry.SD_SCAN_FORMATS).toContain('ean_13');
    expect(entry.SD_SCAN_FORMATS).toContain('qr_code');
  });

  it('exposes only the input-first selector', () => {
    expect(reflectComponentType(entry.SdInputScan)!.selector).toBe('sd-input-scan');
  });

  it('keeps the internal wedge helpers out of the public surface', () => {
    const names = Object.keys(entry);
    expect(names.filter(name => name.startsWith('ɵ'))).toEqual([]);
  });

  it('the formats are snake_case BarcodeDetector names', () => {
    for (const format of entry.SD_SCAN_FORMATS) expect(format).toMatch(/^[a-z0-9]+(_[a-z0-9]+)*$/);
  });

  it('SD_SCAN_DECODER resolves to the BarcodeDetector adapter by default', () => {
    const decoder = TestBed.inject(entry.SD_SCAN_DECODER);
    expect(decoder).not.toBeNull();
    expect(decoder!.isSupported).toEqual(jasmine.any(Function));
    expect(decoder!.detect).toEqual(jasmine.any(Function));
  });
});
