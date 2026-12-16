/**
 * Helpers for the selectable text layer and the search highlights drawn on it.
 *
 * PDF.js returns the page text as small runs that can start or stop in the middle of a word, and some
 * files store Vietnamese letters in decomposed form. Search therefore runs on one composed (NFC) string
 * per page, and every position in it maps back to the run that the text layer put on screen.
 */

export const PDF_TEXT_LAYER_CLASS = 'sd-preview-pdf-text-layer';
export const PDF_HIGHLIGHT_LAYER_CLASS = 'sd-preview-pdf-highlights';
const TEXT_END_CLASS = 'sd-preview-pdf-text-layer__end';
const SELECTING_CLASS = 'sd-preview-pdf-text-layer--selecting';

/** A base letter with its marks, or the parts of one Korean syllable: the units that NFC can compose. */
const COMPOSABLE = /[ᄀ-ᄒ][ᅡ-ᅵ][ᆨ-ᇂ]?|\P{M}\p{M}*|\p{M}+/gsu;

export interface PdfTextMap {
  /** Page text in NFC. A line break counts as one space. */
  readonly text: string;
  /** Start of each text run in the original text, in text-layer order. */
  readonly runStarts: readonly number[];
  readonly rawLength: number;
  /** Position in `text` → position in the original text. `null` when both are the same. */
  readonly toRaw: readonly number[] | null;
}

export interface PdfTextMatch {
  readonly start: number;
  readonly end: number;
}

export interface PdfHighlightRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export function mapPdfText(content: unknown): PdfTextMap {
  const items = content && typeof content === 'object' && 'items' in content && Array.isArray(content.items) ? content.items : [];
  const runStarts: number[] = [];
  let raw = '';
  for (const item of items) {
    if (!item || typeof item !== 'object' || !('str' in item) || typeof item.str !== 'string') continue;
    runStarts.push(raw.length);
    raw += item.str;
    // PDF.js already emits a run for every visible space. Only a line break has no character of its own.
    if ('hasEOL' in item && item.hasEOL) raw += ' ';
  }
  if (raw.normalize('NFC') === raw) return { text: raw, runStarts, rawLength: raw.length, toRaw: null };

  let text = '';
  const toRaw: number[] = [];
  for (const unit of raw.matchAll(COMPOSABLE)) {
    const composed = unit[0].normalize('NFC');
    toRaw.push(...Array<number>(composed.length).fill(unit.index ?? 0));
    text += composed;
  }
  return { text, runStarts, rawLength: raw.length, toRaw };
}

/** Find up to `limit` matches. `expression` must carry the `g` flag. */
export function findPdfMatches(text: string, expression: RegExp, limit: number): PdfTextMatch[] {
  const matches: PdfTextMatch[] = [];
  expression.lastIndex = 0;
  let match: RegExpExecArray | null;
  while (matches.length < limit && (match = expression.exec(text)) !== null) {
    if (match[0].length === 0) {
      expression.lastIndex++;
      continue;
    }
    matches.push({ start: match.index, end: match.index + match[0].length });
  }
  return matches;
}

/** Screen boxes of one match, one per line. */
export function measurePdfMatch(map: PdfTextMap, match: PdfTextMatch, runs: readonly HTMLElement[]): PdfHighlightRect[] {
  const rawAt = (index: number): number => (map.toRaw ? (map.toRaw[index] ?? map.rawLength) : index);
  const start = rawAt(match.start);
  const end = rawAt(match.end);
  const lines: PdfHighlightRect[] = [];
  for (let index = lastRunAt(map.runStarts, start); index < map.runStarts.length && map.runStarts[index] < end; index++) {
    const node = runs[index]?.firstChild;
    if (!node?.isConnected) continue;
    const length = node.textContent?.length ?? 0;
    const from = Math.max(0, start - map.runStarts[index]);
    const to = Math.min(length, end - map.runStarts[index]);
    if (from >= to) continue;
    const range = node.ownerDocument!.createRange();
    range.setStart(node, from);
    range.setEnd(node, to);
    for (const rect of Array.from(range.getClientRects())) {
      if (rect.width > 0 && rect.height > 0) addToLine(lines, rect);
    }
  }
  return lines;
}

function lastRunAt(starts: readonly number[], position: number): number {
  let low = 0;
  let high = starts.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (starts[middle] <= position) low = middle;
    else high = middle - 1;
  }
  return low;
}

/** Runs of one line touch or leave a small gap. Join them so one match reads as one box. */
function addToLine(lines: PdfHighlightRect[], rect: DOMRect): void {
  const line = lines[lines.length - 1];
  if (line) {
    const height = Math.min(line.bottom - line.top, rect.height);
    const overlap = Math.min(line.bottom, rect.bottom) - Math.max(line.top, rect.top);
    const gap = Math.max(rect.left - line.right, line.left - rect.right);
    if (overlap > height / 2 && gap < height) {
      line.left = Math.min(line.left, rect.left);
      line.top = Math.min(line.top, rect.top);
      line.right = Math.max(line.right, rect.right);
      line.bottom = Math.max(line.bottom, rect.bottom);
      return;
    }
  }
  lines.push({ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom });
}

/** Draw the boxes of one match. Percentages keep them in place while the page is scaled. */
export function drawPdfMatch(layer: HTMLElement, rects: readonly PdfHighlightRect[], active: boolean): HTMLElement | null {
  const page = layer.getBoundingClientRect();
  if (page.width <= 0 || page.height <= 0) return null;
  let first: HTMLElement | null = null;
  for (const rect of rects) {
    const box = layer.ownerDocument.createElement('div');
    box.className = active ? 'sd-pdf-search-hi sd-pdf-search-hi--active' : 'sd-pdf-search-hi';
    box.style.left = `${((rect.left - page.left) / page.width) * 100}%`;
    box.style.top = `${((rect.top - page.top) / page.height) * 100}%`;
    box.style.width = `${((rect.right - rect.left) / page.width) * 100}%`;
    box.style.height = `${((rect.bottom - rect.top) / page.height) * 100}%`;
    layer.appendChild(box);
    first ??= box;
  }
  return first;
}

/** Close the text layer with a filler that `keepPdfSelectionSteady` moves while the user drags. */
export function closePdfTextLayer(container: HTMLElement): void {
  const end = container.ownerDocument.createElement('div');
  end.className = TEXT_END_CLASS;
  container.appendChild(end);
}

/**
 * Text runs are absolutely positioned, so dragging over the blank part of a page would select everything
 * up to the end of the page. As in the PDF.js viewer, a filler placed right after the last selected run
 * gives the pointer something to land on and stops the selection there.
 */
export function keepPdfSelectionSteady(stage: HTMLElement): () => void {
  const document = stage.ownerDocument;
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  let pointerDown = false;
  let previous: Range | null = null;

  const reset = (container: Element): void => {
    const end = container.querySelector<HTMLElement>(`.${TEXT_END_CLASS}`);
    if (end) {
      container.appendChild(end);
      end.style.width = '';
      end.style.height = '';
    }
    container.classList.remove(SELECTING_CLASS);
  };
  const resetAll = (): void => stage.querySelectorAll(`.${SELECTING_CLASS}`).forEach(reset);

  stage.addEventListener(
    'pointerdown',
    event => {
      pointerDown = true;
      (event.target as Element | null)?.closest?.(`.${PDF_TEXT_LAYER_CLASS}`)?.classList.add(SELECTING_CLASS);
    },
    options
  );
  const release = (): void => {
    pointerDown = false;
    previous = null;
    resetAll();
  };
  document.addEventListener('pointerup', release, options);
  document.addEventListener('pointercancel', release, options);
  document.defaultView?.addEventListener('blur', release, options);
  document.addEventListener(
    'selectionchange',
    () => {
      if (!pointerDown) return;
      const selection = document.getSelection();
      if (!selection?.rangeCount) {
        resetAll();
        return;
      }
      const range = selection.getRangeAt(0);
      for (const container of Array.from(stage.querySelectorAll(`.${PDF_TEXT_LAYER_CLASS}`))) {
        if (range.intersectsNode(container)) container.classList.add(SELECTING_CLASS);
        else if (container.classList.contains(SELECTING_CLASS)) reset(container);
      }
      const movesStart =
        !!previous &&
        (range.compareBoundaryPoints(Range.END_TO_END, previous) === 0 || range.compareBoundaryPoints(Range.START_TO_END, previous) === 0);
      const boundary = movesStart ? range.startContainer : range.endContainer;
      const run = boundary.nodeType === Node.TEXT_NODE ? boundary.parentElement : (boundary as Element);
      const container = run?.parentElement?.closest<HTMLElement>(`.${PDF_TEXT_LAYER_CLASS}`);
      const end = container?.querySelector<HTMLElement>(`.${TEXT_END_CLASS}`);
      if (run && container && end && run !== end) {
        end.style.width = container.style.width;
        end.style.height = container.style.height;
        run.parentElement!.insertBefore(end, movesStart ? run : run.nextSibling);
      }
      previous = range.cloneRange();
    },
    options
  );
  return () => listeners.abort();
}

/** First and last page of the current text selection, or `null` when nothing is selected in `stage`. */
export function selectedPdfPages(stage: HTMLElement): { first: number; last: number } | null {
  const selection = stage.ownerDocument.getSelection();
  if (!selection || selection.isCollapsed) return null;
  const pageOf = (node: Node | null): number => {
    const element = node instanceof Element ? node : (node?.parentElement ?? null);
    const container = element?.closest<HTMLElement>(`.${PDF_TEXT_LAYER_CLASS}`);
    return container && stage.contains(container) ? Number(container.dataset['page']) : NaN;
  };
  const anchor = pageOf(selection.anchorNode);
  const focus = pageOf(selection.focusNode);
  if (!Number.isInteger(anchor) || !Number.isInteger(focus)) return null;
  return { first: Math.min(anchor, focus), last: Math.max(anchor, focus) };
}
