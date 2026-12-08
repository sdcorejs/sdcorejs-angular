// Pure helpers of sd-scan-input: wedge detection, duplicate counting and the FIFO queue. No Angular, no DOM,
// no clock: every time is passed in, so the specs drive them with fake times.

/**
 * `'scanner'` when the burst has at least two printable characters and every gap between two of them is
 * shorter than `wedgeInterval` ms; otherwise `'keyboard'`. `times` are the key-down times of the characters,
 * in order. A keyboard-wedge scanner types a whole code in a few milliseconds per character; a person does not.
 */
export function ɵsdClassifyScanBurst(times: readonly number[], wedgeInterval: number): 'scanner' | 'keyboard' {
  if (times.length < 2) return 'keyboard';
  for (let index = 1; index < times.length; index++) {
    if (times[index] - times[index - 1] >= wedgeInterval) return 'keyboard';
  }
  return 'scanner';
}

/** `true` for a key that types one character: not a named key (`Enter`, `Tab`, `Shift`...) and no Ctrl/Alt/Meta. */
export function ɵsdIsPrintableKey(event: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'altKey' | 'metaKey'>): boolean {
  return [...event.key].length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey;
}

/** One code sent at `at` (ms). */
export interface ɵSdScanLogEntry {
  readonly code: string;
  readonly at: number;
}

/**
 * Remembers the codes sent inside a sliding window, to count duplicates before `validate` runs.
 * `record` returns how many times `code` was sent inside the window, this time included.
 */
export class ɵSdScanDuplicateLog {
  #entries: ɵSdScanLogEntry[] = [];

  /** Records `code` at `at` and returns its count inside `[at - window, at]` (1 = first time). */
  record(code: string, at: number, window: number): number {
    this.prune(at, window);
    this.#entries.push({ code, at });
    return this.#entries.filter(entry => entry.code === code).length;
  }

  /** Forgets the latest send of `code` (an undone scan no longer counts as a duplicate). */
  forget(code: string, at?: number): void {
    for (let index = this.#entries.length - 1; index >= 0; index--) {
      const entry = this.#entries[index];
      if (entry.code === code && (at === undefined || entry.at === at)) {
        this.#entries.splice(index, 1);
        return;
      }
    }
  }

  /** Drops the sends older than `window` ms before `now`. A send exactly `window` ms old still counts. */
  prune(now: number, window: number): void {
    const limit = now - Math.max(0, window);
    this.#entries = this.#entries.filter(entry => entry.at >= limit);
  }

  clear(): void {
    this.#entries = [];
  }

  get size(): number {
    return this.#entries.length;
  }
}

/** First-in, first-out queue with a capacity. `offer` refuses an item when the queue is full. */
export class ɵSdScanQueue<T> {
  #items: T[] = [];

  /** Adds `item` at the end; `false` (and nothing added) when `capacity` items already wait. */
  offer(item: T, capacity: number): boolean {
    if (this.#items.length >= Math.max(0, capacity)) return false;
    this.#items.push(item);
    return true;
  }

  /** Removes and returns the oldest item. */
  take(): T | undefined {
    return this.#items.shift();
  }

  clear(): void {
    this.#items = [];
  }

  get size(): number {
    return this.#items.length;
  }
}
