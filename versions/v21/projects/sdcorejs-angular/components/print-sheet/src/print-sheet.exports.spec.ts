import { InjectionToken } from '@angular/core';
import * as printSheet from '../index';
import type {
  SdPaper,
  SdPaperGrid,
  SdPaperId,
  SdPrintLabelContext,
  SdPrintSheetAdapter,
  SdPrintSheetError,
  SdPrintSheetOrientation,
  SdPrintSheetPreview,
  SdPrintSheetProgress,
} from '../index';

describe('sd-print-sheet entry point', () => {
  it('[PRS-U-01] exports the component, the label template, the papers, the adapter token and the types', () => {
    expect(Object.keys(printSheet).sort()).toEqual(['SD_PAPERS', 'SD_PRINT_SHEET_ADAPTER', 'SdPrintLabelDirective', 'SdPrintSheet']);
    expect(typeof printSheet.SdPrintSheet).toBe('function');
    expect(typeof printSheet.SdPrintLabelDirective).toBe('function');
    expect(printSheet.SD_PRINT_SHEET_ADAPTER).toEqual(jasmine.any(InjectionToken));

    expect(Object.keys(printSheet.SD_PAPERS).sort()).toEqual(['A4', 'A5', 'a4-3x8', 'label-100x150', 'label-50x30']);
    expect(printSheet.SD_PAPERS.A4).toEqual(jasmine.objectContaining({ id: 'A4', width: 210, height: 297, unit: 'mm' }));
    expect(printSheet.SD_PAPERS.A5).toEqual(jasmine.objectContaining({ id: 'A5', width: 148, height: 210, unit: 'mm' }));
    expect(printSheet.SD_PAPERS['label-100x150']).toEqual(jasmine.objectContaining({ width: 100, height: 150 }));
    expect(printSheet.SD_PAPERS['label-50x30']).toEqual(jasmine.objectContaining({ width: 50, height: 30 }));
    // Open question 4: 3×8 cells of 70×37 mm, no gap, no page margin.
    expect(printSheet.SD_PAPERS['a4-3x8']).toEqual(
      jasmine.objectContaining({ width: 210, height: 297, grid: { cols: 3, rows: 8 }, margin: '0mm' })
    );
    expect(Object.isFrozen(printSheet.SD_PAPERS)).toBeTrue();
    expect(Object.isFrozen(printSheet.SD_PAPERS['a4-3x8'])).toBeTrue();
    expect(Object.isFrozen(printSheet.SD_PAPERS['a4-3x8'].grid)).toBeTrue();

    // The public types compile as documented.
    const grid: SdPaperGrid = { cols: 2, rows: 5, gapX: 3, gapY: 0 };
    const paper: SdPaper = { id: 'shelf-2x5', label: 'Shelf labels', width: 210, height: 297, unit: 'mm', grid, margin: '8mm 5mm' };
    const id: SdPaperId = 'label-50x30';
    const orientation: SdPrintSheetOrientation = 'landscape';
    const preview: SdPrintSheetPreview[] = ['fit', 'actual', false];
    const progress: SdPrintSheetProgress = { done: 2, total: 3 };
    const error: SdPrintSheetError = { index: 1, message: 'Missing code' };
    const context: SdPrintLabelContext<{ code: string }> = { $implicit: { code: 'A-1' }, index: 0, copy: 0, fail: () => undefined };
    const adapter: SdPrintSheetAdapter = { print: () => undefined, onAfterPrint: () => () => undefined };
    expect([paper, id, orientation, preview, progress, error, context, adapter].length).toBe(8);
  });
});
