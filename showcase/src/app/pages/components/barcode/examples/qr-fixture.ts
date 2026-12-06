import { Directive } from '@angular/core';
import { SD_BARCODE_ENCODER, type SdBarcodeEncoder, type SdBarcodeMatrix } from '@sdcorejs/angular/components/barcode';

/** The only value the fake encoder knows. */
export const QR_FIXTURE_VALUE = 'LOC-A-01';

/**
 * QR version 1-M (21 × 21) of "LOC-A-01": byte mode, mask pattern 0, without the quiet zone; `1` = dark module.
 *
 * Generated once by a throwaway ISO/IEC 18004 script (Python 3.14, version 1 only) written for issue #180: its
 * Reed–Solomon step reproduces the published "HELLO WORLD" 1-M / 1-Q error correction codewords and its format bits
 * match the standard's format-information table. The Showcase adds no QR dependency; an application provides a real
 * encoder (see sd-barcode.md, "Encoder").
 */
const QR_FIXTURE_ROWS = [
  '111111100100101111111',
  '100000101000101000001',
  '101110100011101011101',
  '101110100010101011101',
  '101110101101101011101',
  '100000100011001000001',
  '111111101010101111111',
  '000000000000000000000',
  '101010100110100010010',
  '111000011011010010110',
  '110101111101011011011',
  '000110010011110100010',
  '011011111101001010110',
  '000000001000001011010',
  '111111100100100011011',
  '100000100100001001010',
  '101110101000101100000',
  '101110100011010110110',
  '101110101111011011101',
  '100000100001110000010',
  '111111101001011010111',
];

const QR_FIXTURE_MATRIX: SdBarcodeMatrix = QR_FIXTURE_ROWS.map(row => [...row].map(bit => bit === '1'));

/** Fake encoder: returns the precomputed matrix for QR_FIXTURE_VALUE at level M and throws for anything else. */
export const QR_FIXTURE_ENCODER: SdBarcodeEncoder = {
  encode(value, { errorCorrection }) {
    if (value !== QR_FIXTURE_VALUE || errorCorrection !== 'M') {
      throw new Error(`The Showcase QR fixture only covers "${QR_FIXTURE_VALUE}" at level M.`);
    }
    return QR_FIXTURE_MATRIX;
  },
};

/** Provides the fake encoder to the sd-barcode elements inside the host element. */
@Directive({
  selector: '[demoQrFixtureEncoder]',
  standalone: true,
  providers: [{ provide: SD_BARCODE_ENCODER, useValue: QR_FIXTURE_ENCODER }],
})
export class DemoQrFixtureEncoderDirective {}
