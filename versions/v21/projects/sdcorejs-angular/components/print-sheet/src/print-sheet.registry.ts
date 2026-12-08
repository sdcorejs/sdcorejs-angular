import { SD_PRINT_PATH_ATTRIBUTE, SD_PRINT_ROOT_ATTRIBUTE, SD_PRINT_STYLE_ATTRIBUTE } from './print-sheet.layout';

/** A sheet attached to a document. The registry calls `activate` when the sheet becomes the active one. */
export interface SdPrintSheetEntry {
  activate(): void;
}

// why: one list per document, not per injector, so two applications (or two TestBed roots) on one page still put
// a single print style in <head>.
const SHEETS = new WeakMap<Document, SdPrintSheetEntry[]>();

/** Adds a sheet in attach order. Returns `true` when it is the active sheet (the first one). */
export function sdAttachPrintSheet(document: Document, entry: SdPrintSheetEntry): boolean {
  const list = SHEETS.get(document) ?? [];
  if (!list.includes(entry)) list.push(entry);
  SHEETS.set(document, list);
  return list[0] === entry;
}

/** Removes a sheet. When it was the active one, the next attached sheet is activated. */
export function sdDetachPrintSheet(document: Document, entry: SdPrintSheetEntry): void {
  const list = SHEETS.get(document);
  if (!list) return;
  const index = list.indexOf(entry);
  if (index < 0) return;
  list.splice(index, 1);
  if (index === 0) list[0]?.activate();
}

/** Whether `entry` is the active sheet of `document`. */
export function sdIsActivePrintSheet(document: Document, entry: SdPrintSheetEntry): boolean {
  return SHEETS.get(document)?.[0] === entry;
}

/**
 * The DOM side of the active sheet: one `<style data-sd-print-sheet>` in `<head>` and the marks on the sheet host
 * and its ancestors that the print rules of that style rely on.
 */
export class SdPrintIsolation {
  readonly #document: Document;
  readonly #host: HTMLElement;
  #style: HTMLStyleElement | null = null;
  #marked: Element[] = [];

  constructor(document: Document, host: HTMLElement) {
    this.#document = document;
    this.#host = host;
  }

  /** Writes the style, creating it on the first call. */
  setCss(css: string): void {
    if (!this.#style) {
      this.#style = this.#document.createElement('style');
      this.#style.setAttribute(SD_PRINT_STYLE_ATTRIBUTE, '');
      this.#document.head.appendChild(this.#style);
    }
    if (this.#style.textContent !== css) this.#style.textContent = css;
  }

  /** Turns the style on or off without removing it (`media="not all"` also drops its `@page`). */
  setEnabled(enabled: boolean): void {
    if (!this.#style) return;
    if (enabled) this.#style.removeAttribute('media');
    else this.#style.setAttribute('media', 'not all');
  }

  /** Marks the host and every ancestor up to `<html>`; the previous marks are dropped first. */
  mark(): void {
    this.unmark();
    this.#host.setAttribute(SD_PRINT_ROOT_ATTRIBUTE, '');
    for (let element = this.#host.parentElement; element; element = element.parentElement) {
      element.setAttribute(SD_PRINT_PATH_ATTRIBUTE, '');
      this.#marked.push(element);
    }
  }

  unmark(): void {
    for (const element of this.#marked) element.removeAttribute(SD_PRINT_PATH_ATTRIBUTE);
    this.#marked = [];
    this.#host.removeAttribute(SD_PRINT_ROOT_ATTRIBUTE);
  }

  /** The host takes part in layout (an inactive tab panel or a closed drawer is `display: none`). */
  hostIsShown(): boolean {
    return this.#host.isConnected && this.#host.getClientRects().length > 0;
  }

  dispose(): void {
    this.unmark();
    this.#style?.remove();
    this.#style = null;
  }
}
