/** One count to fetch. */
export interface ɵSdViewTabCountJob {
  readonly id: string;
  readonly run: (signal: AbortSignal) => Promise<number>;
}

/**
 * Runs count jobs at most `limit` at a time. `run` replaces nothing: it adds jobs; `abort` cancels every queued and
 * running job (their signals abort, their results are dropped). Internal to `sd-view-tabs`.
 */
export class ɵSdViewTabCountQueue {
  readonly #limit: number;
  readonly #onResult: (id: string, value: number | 'error') => void;
  #controller = new AbortController();
  #queue: ɵSdViewTabCountJob[] = [];
  #running = 0;

  constructor(onResult: (id: string, value: number | 'error') => void, limit = 3) {
    this.#onResult = onResult;
    this.#limit = Math.max(1, limit);
  }

  /** Jobs waiting or running. */
  get pending(): number {
    return this.#queue.length + this.#running;
  }

  add(jobs: readonly ɵSdViewTabCountJob[]): void {
    this.#queue.push(...jobs);
    this.#pump();
  }

  /** Cancels every job; later `add` calls start again with a fresh signal. */
  abort(): void {
    this.#controller.abort();
    this.#controller = new AbortController();
    this.#queue = [];
    this.#running = 0;
  }

  #pump(): void {
    while (this.#running < this.#limit && this.#queue.length) {
      const job = this.#queue.shift()!;
      const controller = this.#controller;
      this.#running++;
      let promise: Promise<number>;
      try {
        promise = Promise.resolve(job.run(controller.signal));
      } catch (error) {
        promise = Promise.reject(error);
      }
      promise.then(
        value => this.#settle(controller, job.id, typeof value === 'number' && Number.isFinite(value) ? value : 'error'),
        () => this.#settle(controller, job.id, 'error')
      );
    }
  }

  #settle(controller: AbortController, id: string, value: number | 'error'): void {
    // An aborted batch: `abort()` already reset the counters.
    if (controller !== this.#controller || controller.signal.aborted) return;
    this.#running--;
    this.#onResult(id, value);
    this.#pump();
  }
}
