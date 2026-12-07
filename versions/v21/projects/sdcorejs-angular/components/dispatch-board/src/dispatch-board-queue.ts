import { isDevMode, signal } from '@angular/core';
import type { SdDispatchJob, SdDispatchOption, SdDispatchQueueLoadArgs, SdDispatchQueueLoadResult } from './dispatch-board.model';

/** @internal */
export type SdDispatchQueueStatus = 'idle' | 'loading' | 'loading-more' | 'error';

/** @internal State of a queue fed by `option.queue.onLoad`. */
export interface SdDispatchQueueState<J> {
  readonly jobs: readonly SdDispatchJob<J>[];
  readonly nextCursor: string | null;
  /** The server's `total`; `null` while unknown. */
  readonly total: number | null;
  readonly status: SdDispatchQueueStatus;
  /** Cursor of the page that failed, so Retry asks for the same page; `null` is the first page. */
  readonly failedCursor: string | null;
  /** The first page arrived (also after an error of a later page). */
  readonly loaded: boolean;
  /** Keyword of the first page; later pages and their retries keep it with the cursor. */
  readonly keyword: string;
}

const EMPTY: SdDispatchQueueState<never> = {
  jobs: [],
  nextCursor: null,
  total: null,
  status: 'idle',
  failedCursor: null,
  loaded: false,
  keyword: '',
};

type QueueOption<J> = NonNullable<SdDispatchOption<J>['queue']>;

/**
 * @internal Cursor paging of the queue, as the column loader of `sd-kanban`: one `AbortController`, late results
 * dropped, invalid and duplicate jobs left out with a dev-mode warning. Not part of the public API.
 */
export class SdDispatchQueueLoader<J> {
  readonly #state = signal<SdDispatchQueueState<J>>(EMPTY);
  readonly state = this.#state.asReadonly();
  #controller: AbortController | null = null;

  constructor(private readonly onError: (error: unknown) => void) {}

  /** Loads the first page; the jobs on screen stay until the result arrives. */
  load(option: QueueOption<J>, keyword: string): void {
    this.#patch({ status: 'loading', failedCursor: null, keyword });
    void this.#fetch(option, keyword, null);
  }

  /** The next page with the keyword of the first; ignored while loading or when there is none. */
  loadMore(option: QueueOption<J>): void {
    const current = this.#state();
    if (!current.loaded || current.status === 'loading' || current.status === 'loading-more' || current.nextCursor === null) return;
    this.#patch({ status: 'loading-more', failedCursor: null });
    void this.#fetch(option, current.keyword, current.nextCursor);
  }

  /** Asks again for the page that failed. */
  retry(option: QueueOption<J>, keyword: string): void {
    const current = this.#state();
    if (current.status !== 'error') return;
    if (!current.loaded) {
      this.load(option, keyword);
      return;
    }
    this.#patch({ status: 'loading-more', failedCursor: null });
    void this.#fetch(option, current.keyword, current.failedCursor);
  }

  abort(): void {
    this.#controller?.abort();
    this.#controller = null;
    const status = this.#state().status;
    if (status === 'loading' || status === 'loading-more') this.#patch({ status: 'idle' });
  }

  /** Forgets every job (the queue went back to client data). */
  reset(): void {
    this.abort();
    this.#state.set(EMPTY);
  }

  /** An accepted assignment: the job leaves the queue and `total` drops by one. No load. */
  remove(jobId: string): void {
    const current = this.#state();
    const jobs = current.jobs.filter(job => job.id !== jobId);
    if (jobs.length === current.jobs.length) return;
    this.#state.set({ ...current, jobs, total: current.total === null ? null : Math.max(0, current.total - 1) });
  }

  /** A job back from the scheduler goes to the top; `total` grows by one. */
  prepend(job: SdDispatchJob<J>): void {
    const current = this.#state();
    const jobs = [job, ...current.jobs.filter(candidate => candidate.id !== job.id)];
    const added = jobs.length > current.jobs.length;
    this.#state.set({ ...current, jobs, total: current.total === null || !added ? current.total : current.total + 1 });
  }

  async #fetch(option: QueueOption<J>, keyword: string, cursor: string | null): Promise<void> {
    this.#controller?.abort();
    const controller = new AbortController();
    this.#controller = controller;
    const args: SdDispatchQueueLoadArgs = Object.freeze({
      cursor,
      pageSize: sdDispatchPageSize(option),
      keyword: keyword.trim(),
      signal: controller.signal,
    });
    let result: SdDispatchQueueLoadResult<J>;
    try {
      result = await option.onLoad(args);
      // why: a result that is not a page must end the load like a throw, not leave the loading state up for good.
      if (!result || typeof result !== 'object' || (result.items != null && !Array.isArray(result.items))) {
        throw new TypeError('[sd-dispatch-board] option.queue.onLoad must resolve to { items, nextCursor }.');
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      this.#controller = null;
      const first = cursor === null;
      this.#patch({ status: 'error', failedCursor: cursor, ...(first ? { jobs: [], loaded: false, total: null, nextCursor: null } : {}) });
      this.onError(error);
      return;
    }
    if (controller.signal.aborted) return;
    this.#controller = null;
    const first = cursor === null;
    const before = first ? [] : this.#state().jobs;
    const seen = new Set(before.map(job => job.id));
    const accepted: SdDispatchJob<J>[] = [];
    for (const job of result.items ?? []) {
      if (!sdDispatchValidJob<J>(job)) {
        this.#warn('dropped a job with no id or an empty title');
        continue;
      }
      if (seen.has(job.id)) {
        this.#warn(`dropped a second job with id "${job.id}"`);
        continue;
      }
      seen.add(job.id);
      accepted.push(job);
    }
    this.#state.set({
      ...this.#state(),
      jobs: [...before, ...accepted],
      nextCursor: result.nextCursor ?? null,
      total: typeof result.total === 'number' && Number.isFinite(result.total) ? result.total : first ? null : this.#state().total,
      status: 'idle',
      failedCursor: null,
      loaded: true,
    });
  }

  #patch(patch: Partial<SdDispatchQueueState<J>>): void {
    this.#state.set({ ...this.#state(), ...patch });
  }

  #warn(message: string): void {
    if (isDevMode()) console.warn(`[sd-dispatch-board] ${message}.`);
  }
}

/** @internal `queue.pageSize`, 20 when missing or not a positive integer. */
export function sdDispatchPageSize(option: { readonly pageSize?: number } | undefined): number {
  const size = option?.pageSize;
  return typeof size === 'number' && Number.isInteger(size) && size > 0 ? size : 20;
}

/** @internal A job has a non-blank string id and title. */
export function sdDispatchValidJob<J = unknown>(job: unknown): job is SdDispatchJob<J> {
  const candidate = job as SdDispatchJob<J> | null;
  return (
    !!candidate &&
    typeof candidate.id === 'string' &&
    !!candidate.id.trim() &&
    typeof candidate.title === 'string' &&
    !!candidate.title.trim()
  );
}
