import { InjectionToken } from '@angular/core';

/**
 * Browser printing behind `sd-print-sheet`. Provide `SD_PRINT_SHEET_ADAPTER` to test the print flow without a
 * dialog, or to print through another host (an embedded browser, a kiosk shell).
 */
export interface SdPrintSheetAdapter {
  /** Opens the print dialog. */
  print(): void;
  /** Calls `callback` when the print dialog has closed. Returns a function that removes the callback. */
  onAfterPrint(callback: () => void): () => void;
}

/** Optional. Without a provider the sheet uses `window.print()` and the `afterprint` event of the window. */
export const SD_PRINT_SHEET_ADAPTER = new InjectionToken<SdPrintSheetAdapter>('SD_PRINT_SHEET_ADAPTER');

/** The default adapter: `print()` and `afterprint` of `view`. */
export function sdWindowPrintSheetAdapter(view: Window): SdPrintSheetAdapter {
  return {
    print: () => view.print(),
    onAfterPrint: callback => {
      view.addEventListener('afterprint', callback);
      return () => view.removeEventListener('afterprint', callback);
    },
  };
}
