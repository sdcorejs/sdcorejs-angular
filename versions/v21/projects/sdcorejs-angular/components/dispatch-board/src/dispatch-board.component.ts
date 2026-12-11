import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  isDevMode,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { SdAvatar } from '@sdcorejs/angular/components/avatar';
import { SdBadge } from '@sdcorejs/angular/components/badge';
import { SdButton, SdButtonItem } from '@sdcorejs/angular/components/button';
import type { SdCalendarDateInput } from '@sdcorejs/angular/components/calendar';
import { SdDataState } from '@sdcorejs/angular/components/data-state';
import { SdInform, SdInformActionDirective } from '@sdcorejs/angular/components/inform';
import {
  SdScheduler,
  SdSchedulerEventTemplateDirective,
  SdSchedulerResourceTemplateDirective,
  type SdSchedulerCreateArgs,
  type SdSchedulerCreateContext,
  type SdSchedulerEvent,
  type SdSchedulerLoadArgs,
  type SdSchedulerMoveRequest,
  type SdSchedulerOption,
  type SdSchedulerResource,
  type SdSchedulerView,
} from '@sdcorejs/angular/components/scheduler';
import { SdInput } from '@sdcorejs/angular/forms/input';
import { I18nService, SdTranslatePipe } from '@sdcorejs/angular/i18n';
import { SdIcon } from '@sdcorejs/angular/modules/icon';
import { SdConfirmService } from '@sdcorejs/angular/services/confirm';
import { SdDispatchJobMenuDirective } from './dispatch-board-job-menu';
import { SdDispatchQueueLoader, sdDispatchPageSize, sdDispatchValidJob } from './dispatch-board-queue';
import type {
  SdDispatchAssignError,
  SdDispatchAssigned,
  SdDispatchJob,
  SdDispatchLoadError,
  SdDispatchOption,
  SdDispatchSelect,
  SdDispatchSlot,
  SdDispatchSuggestion,
  SdDispatchUnassigned,
} from './dispatch-board.model';
import {
  SdDispatchEventTemplateDirective,
  SdDispatchJobTemplateDirective,
  SdDispatchResourceTemplateDirective,
  type SdDispatchJobTemplateContext,
} from './dispatch-board.templates';
import {
  sdDispatchCapacityView,
  sdDispatchFilterJobs,
  sdDispatchFormatNumber,
  sdDispatchSlotEnd,
  sdDispatchTimeText,
  sdDispatchToken,
  type SdDispatchCapacityView,
} from './dispatch-board.utils';

/** Host width under which the queue becomes a collapsible panel above the scheduler. */
const COMPACT_WIDTH = 900;
const DEFAULT_VIEWS: readonly SdSchedulerView[] = ['day', 'week'];
const DATE_ONLY = /^\d{4}\/\d{2}\/\d{2}$/;

/** A job waiting for `onAssign` (or `onUnassign`); one at a time. */
interface DispatchOperation {
  readonly controller: AbortController;
}

/** @internal An assignment waiting for `onAssign`. */
interface PendingAssign<J> extends DispatchOperation {
  readonly kind: 'assign';
  readonly job: SdDispatchJob<J>;
  readonly slot: SdDispatchSlot;
  readonly resourceTitle: string;
}

/** @internal A return to the queue waiting for `onUnassign`. */
interface PendingUnassign<E> extends DispatchOperation {
  readonly kind: 'unassign';
  readonly event: SdSchedulerEvent<E>;
}

/** @internal The error band: an assignment that failed (with Retry) or a return that failed. */
interface DispatchFailure<J> {
  readonly id: number;
  readonly kind: 'assign' | 'unassign';
  readonly message: string;
  readonly job?: SdDispatchJob<J>;
  readonly slot?: SdDispatchSlot;
}

/** @internal Suggestions of the open "Assign to…" menu. */
interface SuggestState {
  readonly jobId: string;
  readonly status: 'loading' | 'ready' | 'error';
  readonly items: readonly SuggestView[];
}

/** @internal One entry of the "Assign to…" menu, ready to render. */
interface SuggestView {
  readonly suggestion: SdDispatchSuggestion;
  readonly label: string;
  readonly refused: boolean;
}

type AssignSource = 'create' | 'menu' | 'retry' | 'api';
type AssignOutcome<E> = { readonly accepted: true; readonly event: SdSchedulerEvent<E> | null } | { readonly accepted: false };

let nextBoardId = 0;

@Component({
  selector: 'sd-dispatch-board',
  standalone: true,
  imports: [
    NgTemplateOutlet,
    SdAvatar,
    SdBadge,
    SdButton,
    SdButtonItem,
    SdDataState,
    SdDispatchJobMenuDirective,
    SdIcon,
    SdInform,
    SdInformActionDirective,
    SdInput,
    SdScheduler,
    SdSchedulerEventTemplateDirective,
    SdSchedulerResourceTemplateDirective,
    SdTranslatePipe,
  ],
  templateUrl: './dispatch-board.component.html',
  styleUrl: './dispatch-board.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onDocumentKeydown($event)' },
})
/**
 * Queue of unassigned jobs next to `sd-scheduler`: pick a job, then place it on a free slot of a resource, or choose
 * an entry of "Assign to…"; each resource row shows its load (see `sd-dispatch-board.md`).
 */
export class SdDispatchBoard<J = unknown, E = unknown, R = unknown> {
  readonly #i18n = inject(I18nService);
  readonly #confirm = inject(SdConfirmService);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #injector = inject(Injector);
  protected readonly baseId = `sd-dispatch-board-${nextBoardId++}`;
  protected readonly headingId = `${this.baseId}-heading`;
  protected readonly queueId = `${this.baseId}-queue`;

  /** Rows of the scheduler, passed as is. */
  readonly resources = input.required<readonly SdSchedulerResource<R>[]>();
  /** Data sources and callbacks. A new object reloads the scheduler and the queue. */
  readonly option = input.required<SdDispatchOption<J, E, R>>();
  /** Client queue. Ignored, with a dev-mode warning, while `option.queue` is set. */
  readonly queue = input<readonly SdDispatchJob<J>[] | undefined>(undefined);
  /** Text of the search box. Client: filters `title` and `description`. `option.queue`: loads again after 300ms. */
  readonly keyword = model<string>('');
  /** Day on screen; passed to the scheduler. */
  readonly date = model<SdCalendarDateInput | null | undefined>(undefined);
  readonly view = model<SdSchedulerView>('day');
  readonly views = input<readonly SdSchedulerView[]>(DEFAULT_VIEWS);
  /** Width of the queue column in px. */
  readonly queueWidth = input<number>(300);
  readonly hideCapacity = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The board can be read, nothing can be placed or returned. */
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | null | undefined>(undefined);
  readonly autoId = input<string | null | undefined>(undefined);

  /** A job was picked (placing starts) or a block was selected on the scheduler. */
  readonly sdSelect = output<SdDispatchSelect<J, E>>();
  /** The job being placed: on pick, on cancel and when the placement ends (`null`). */
  readonly sdPlacementChange = output<SdDispatchJob<J> | null>();
  /** `onAssign` accepted. */
  readonly sdAssigned = output<SdDispatchAssigned<J>>();
  /** `onAssign` rejected or failed; not emitted for `'cancel'`. */
  readonly sdAssignError = output<SdDispatchAssignError<J>>();
  /** `onUnassign` accepted. */
  readonly sdUnassigned = output<SdDispatchUnassigned<J, E>>();
  /** A load of the queue or of the scheduler failed; not emitted when aborted. */
  readonly sdLoadError = output<SdDispatchLoadError>();

  protected readonly jobTemplate = contentChild<SdDispatchJobTemplateDirective<J, E, R>>(SdDispatchJobTemplateDirective);
  protected readonly eventTemplate = contentChild<SdDispatchEventTemplateDirective<J, E, R>>(SdDispatchEventTemplateDirective);
  protected readonly resourceTemplate = contentChild<SdDispatchResourceTemplateDirective<J, E, R>>(SdDispatchResourceTemplateDirective);
  protected readonly scheduler = viewChild(SdScheduler);
  protected readonly menus = viewChildren(SdDispatchJobMenuDirective);

  readonly #placing = signal<SdDispatchJob<J> | null>(null);
  readonly #operation = signal<PendingAssign<J> | PendingUnassign<E> | null>(null);
  readonly #failure = signal<DispatchFailure<J> | null>(null);
  readonly #suggest = signal<SuggestState | null>(null);
  #suggestController: AbortController | null = null;
  #failureId = 0;
  /** Events of the last load of the scheduler, kept in step with assignments, returns and moves (for `capacity`). */
  readonly #events = signal<readonly SdSchedulerEvent<E>[]>([]);
  /** Blocks accepted outside the scheduler's own create; merged into the next load, then forgotten. */
  #overlay: SdSchedulerEvent<E>[] = [];
  readonly #announcement = signal('');
  readonly #width = signal<number | null>(null);
  readonly #focusId = signal<string | null>(null);
  protected readonly queueOpen = signal(false);
  #keywordTimer: ReturnType<typeof setTimeout> | undefined;
  #warnedQueue = false;

  readonly #loader = new SdDispatchQueueLoader<J>(error => {
    this.#announce(this.#t('core.component.dispatch-board.queue.error'));
    this.sdLoadError.emit({ source: 'queue', error });
  });
  /** Client queue: a copy of `queue`, from which accepted jobs leave and returned jobs come back. */
  readonly #clientJobs = linkedSignal<readonly SdDispatchJob<J>[]>(() => (this.queue() ?? []).filter(job => sdDispatchValidJob<J>(job)));

  protected readonly announcement = this.#announcement.asReadonly();
  protected readonly placing = this.#placing.asReadonly();
  protected readonly failure = this.#failure.asReadonly();
  protected readonly suggestions = this.#suggest.asReadonly();
  protected readonly dataMode = computed(() => !!this.option().queue);
  protected readonly compact = computed(() => {
    const width = this.#width();
    return width !== null && width > 0 && width < COMPACT_WIDTH;
  });
  protected readonly locked = computed(() => this.disabled() || this.readonly());
  protected readonly busy = computed(() => this.#operation() !== null);
  protected readonly pending = computed(() => {
    const operation = this.#operation();
    return operation?.kind === 'assign' ? operation : null;
  });
  protected readonly hasSuggest = computed(() => !!this.option().suggest);
  protected readonly rootAutoId = computed(() => (this.autoId() ? `components-dispatch-board-${this.autoId()}` : null));
  protected readonly scheduleAutoId = computed(() => (this.autoId() ? `${this.autoId()}-schedule` : null));
  protected readonly regionLabel = computed(() => this.ariaLabel() || this.#t('core.component.dispatch-board.label'));
  protected readonly queueWidthPx = computed(() => {
    const width = this.queueWidth();
    return typeof width === 'number' && Number.isFinite(width) && width > 0 ? width : 300;
  });

  /** Jobs on screen: the loaded pages, or the client queue filtered by `keyword`. */
  protected readonly jobs = computed<readonly SdDispatchJob<J>[]>(() =>
    this.dataMode() ? this.#loader.state().jobs : sdDispatchFilterJobs(this.#clientJobs(), this.keyword() ?? '', this.#i18n.locale())
  );
  /** Jobs in the queue: the server's `total`, else what is loaded; the client queue before the filter. */
  protected readonly count = computed(() => {
    if (!this.dataMode()) return this.#clientJobs().length;
    const state = this.#loader.state();
    return state.total ?? state.jobs.length;
  });
  protected readonly countText = computed(() => {
    if (this.dataMode()) {
      const state = this.#loader.state();
      if (!state.loaded) return '–';
      return state.total !== null ? `${state.total}` : `${state.jobs.length}${state.nextCursor !== null ? '+' : ''}`;
    }
    const shown = this.jobs().length;
    const all = this.#clientJobs().length;
    return shown === all ? `${all}` : `${shown}/${all}`;
  });
  protected readonly queueStatus = computed<'loading' | 'error' | 'empty' | 'no-results' | 'ready'>(() => {
    const jobs = this.jobs();
    if (this.dataMode()) {
      const state = this.#loader.state();
      if (!state.loaded) return state.status === 'error' ? 'error' : 'loading';
      if (jobs.length) return 'ready';
      return state.keyword.trim() ? 'no-results' : 'empty';
    }
    if (jobs.length) return 'ready';
    return this.#clientJobs().length ? 'no-results' : 'empty';
  });
  /** A page is loading while jobs are on screen: a later page, or the first page again (as `sd-kanban`). */
  protected readonly queueBusy = computed(() => {
    if (!this.dataMode()) return false;
    const status = this.#loader.state().status;
    return status === 'loading' || status === 'loading-more';
  });
  /** Status of a later page: loading, failed (inline Retry) or more to load. */
  protected readonly moreState = computed<{ readonly status: 'loading-more' | 'error' | 'more' | null; readonly count: number }>(() => {
    if (!this.dataMode()) return { status: null, count: 0 };
    const state = this.#loader.state();
    if (!state.loaded) return { status: null, count: 0 };
    const pageSize = sdDispatchPageSize(this.option().queue);
    if (state.status === 'loading-more') return { status: 'loading-more', count: 0 };
    if (state.status === 'error') return { status: 'error', count: 0 };
    if (state.nextCursor === null) return { status: null, count: 0 };
    const left = state.total !== null ? state.total - state.jobs.length : pageSize;
    return { status: 'more', count: Math.max(1, Math.min(pageSize, left)) };
  });
  /** The job whose name button is the queue's Tab stop (roving tabindex). */
  protected readonly activeJobId = computed(() => {
    const jobs = this.jobs();
    const id = this.#focusId();
    return id !== null && jobs.some(job => job.id === id) ? id : (jobs[0]?.id ?? null);
  });

  readonly #resourceById = computed(() => new Map(this.resources().map(resource => [resource.id, resource])));
  /** Capacity of each resource for the events on screen; `null` without `option.capacity`. */
  protected readonly capacities = computed<ReadonlyMap<string, SdDispatchCapacityView | null> | null>(() => {
    const capacity = this.option().capacity;
    if (!capacity || this.hideCapacity()) return null;
    const byResource = new Map<string, SdSchedulerEvent<E>[]>();
    for (const event of this.#events()) {
      const list = byResource.get(event.resourceId);
      if (list) list.push(event);
      else byResource.set(event.resourceId, [event]);
    }
    const views = new Map<string, SdDispatchCapacityView | null>();
    for (const resource of this.resources()) {
      let view: SdDispatchCapacityView | null = null;
      try {
        view = sdDispatchCapacityView(capacity(resource, byResource.get(resource.id) ?? []));
      } catch (error) {
        if (isDevMode()) console.warn('[sd-dispatch-board] option.capacity threw; the bar is hidden.', error);
      }
      views.set(resource.id, view);
    }
    return views;
  });
  /** While placing: the resources `assignable` refuses, with their reason (`''` without text). */
  protected readonly refusals = computed<ReadonlyMap<string, string> | null>(() => {
    const job = this.#placing();
    if (!job || !this.option().assignable) return null;
    const refused = new Map<string, string>();
    for (const resource of this.resources()) {
      const result = this.#assignable(job, resource);
      if (result !== true) refused.set(resource.id, result === false ? '' : result);
    }
    return refused;
  });
  protected readonly placingText = computed(() => {
    const job = this.#placing();
    return job ? this.#t('core.component.dispatch-board.placing', { job: job.title }) : '';
  });
  protected readonly pendingText = computed(() => {
    const pending = this.pending();
    return pending ? this.#t('core.component.dispatch-board.pending', { job: pending.job.title, resource: pending.resourceTitle }) : '';
  });

  /** The option given to `sd-scheduler`: built from `option` only, so picking a job never reloads the scheduler. */
  protected readonly schedulerOption = computed<SdSchedulerOption<E, R>>(() => {
    const option = this.option();
    const scheduler: SdSchedulerOption<E, R> = {
      dataSource: { onLoad: args => this.#loadEvents(option, args) },
      create: {
        creatable: context => this.#creatable(context),
        onCreate: args => this.#onCreate(args),
      },
    };
    if (option.move) scheduler.move = option.move;
    return scheduler;
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // A new option loads the first page of the queue (or forgets it for a client queue).
    effect(() => {
      const option = this.option();
      untracked(() => {
        clearTimeout(this.#keywordTimer);
        if (option.queue) this.#loader.load(option.queue, this.keyword() ?? '');
        else this.#loader.reset();
      });
    });
    // Like sd-kanban: with a data source, the keyword loads the first page again 300ms after the last change.
    effect(() => {
      const keyword = this.keyword() ?? '';
      untracked(() => {
        clearTimeout(this.#keywordTimer);
        const queue = this.option().queue;
        if (!queue || this.#loader.state().keyword === keyword) return;
        this.#keywordTimer = setTimeout(() => this.#loader.load(queue, keyword), 300);
      });
    });
    // A new option or new resources end the waiting operation; its late result is dropped.
    effect(() => {
      this.option();
      this.resources();
      untracked(() => this.#abortOperation());
    });
    effect(() => {
      if (this.queue() === undefined || !this.dataMode() || this.#warnedQueue || !isDevMode()) return;
      this.#warnedQueue = true;
      console.warn('[sd-dispatch-board] `queue` is ignored while `option.queue` is set.');
    });
    // A job that left the queue (a new `queue`, a reload) is no longer being placed.
    effect(() => {
      const placing = this.#placing();
      if (!placing || this.#operation()) return;
      const known = this.dataMode() ? this.#loader.state().jobs : this.#clientJobs();
      if (!known.some(job => job.id === placing.id)) untracked(() => this.#endPlacing());
    });
    // `disabled` and `readonly` end the placement.
    effect(() => {
      if (this.locked()) untracked(() => this.#endPlacing());
    });
    afterNextRender(() => {
      const host = this.#host.nativeElement;
      this.#width.set(host.getBoundingClientRect().width);
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(entries => {
        const width = entries[entries.length - 1]?.contentRect.width;
        if (typeof width === 'number') this.#width.set(width);
      });
      observer.observe(host);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    destroyRef.onDestroy(() => {
      clearTimeout(this.#keywordTimer);
      this.#loader.abort();
      this.#suggestController?.abort();
      this.#abortOperation();
    });
  }

  // ---- public methods ----

  /** Loads the first page of the queue again (data source) and the scheduler. */
  reload(): void {
    const queue = this.option().queue;
    if (queue) {
      clearTimeout(this.#keywordTimer);
      this.#loader.load(queue, this.keyword() ?? '');
    }
    this.scheduler()?.reload();
  }

  /**
   * Starts placing the job with `jobId`, or stops placing with `null`. `false` for an unknown or locked job, while
   * `disabled`, `readonly` or an operation waits.
   */
  place(jobId: string | null): boolean {
    if (jobId === null) {
      if (!this.#placing()) return false;
      this.#cancelPlacing(false);
      return true;
    }
    const job = this.#findJob(jobId);
    if (!job || job.locked || this.locked() || this.busy()) return false;
    this.#startPlacing(job);
    return true;
  }

  /**
   * Assigns a job of the queue to `slot` through `onAssign`. Resolves `true` only when accepted; `false` for an
   * unknown or locked job, an unknown resource, a refusal of `assignable`, while `disabled`, `readonly` or an
   * operation waits, a rejection, `'cancel'` or an error.
   */
  assign(jobId: string, slot: SdDispatchSlot): Promise<boolean> {
    const job = this.#findJob(jobId);
    const resource = this.#resourceById().get(slot?.resourceId);
    if (!job || job.locked || !resource || this.locked() || this.busy() || this.#assignable(job, resource) !== true) {
      return Promise.resolve(false);
    }
    return this.#runAssign(job, { ...slot, allDay: !!slot.allDay }, 'api').then(outcome => outcome.accepted);
  }

  /** Asks for confirmation, then returns the event with `eventId` to the queue through `onUnassign`. */
  unassign(eventId: string): Promise<boolean> {
    const event = this.#events().find(candidate => candidate.id === eventId);
    return event ? this.#runUnassign(event) : Promise.resolve(false);
  }

  // ---- template helpers ----

  protected token(id: string): string {
    return sdDispatchToken(id);
  }

  protected childAutoId(kind: string): string | null {
    const root = this.rootAutoId();
    return root ? `${root}-${kind}` : null;
  }

  protected jobContext(job: SdDispatchJob<J>, placing: boolean, compact: boolean): SdDispatchJobTemplateContext<J> {
    return { $implicit: job, job, placing, compact };
  }

  protected capacityOf(resourceId: string): SdDispatchCapacityView | null {
    return this.capacities()?.get(resourceId) ?? null;
  }

  /** While placing: the reason `assignable` refuses the resource (`''` without text); `undefined` when it accepts. */
  protected refusalOf(resourceId: string): string | undefined {
    return this.refusals()?.get(resourceId);
  }

  protected capacityText(view: SdDispatchCapacityView): string {
    const locale = this.#i18n.locale();
    return this.#t('core.component.dispatch-board.capacity.value', {
      used: sdDispatchFormatNumber(view.used, locale),
      max: sdDispatchFormatNumber(view.max, locale),
      unit: view.unit,
    }).trim();
  }

  protected levelText(view: SdDispatchCapacityView): string {
    return view.level === 'normal' ? '' : this.#t(`core.component.dispatch-board.capacity.${view.level}`);
  }

  protected isPendingOn(resourceId: string): boolean {
    return this.pending()?.slot.resourceId === resourceId;
  }

  // ---- queue ----

  protected setKeyword(value: unknown): void {
    this.keyword.set(typeof value === 'string' ? value : '');
  }

  protected loadMore(): void {
    const queue = this.option().queue;
    if (queue) this.#loader.loadMore(queue);
  }

  protected retryQueue(): void {
    const queue = this.option().queue;
    if (queue) this.#loader.retry(queue, this.keyword() ?? '');
  }

  protected toggleQueue(): void {
    this.queueOpen.update(open => !open);
  }

  protected onJobFocus(job: SdDispatchJob<J>): void {
    this.#focusId.set(job.id);
  }

  protected onJobClick(job: SdDispatchJob<J>): void {
    this.#pick(job);
  }

  protected onJobKeydown(event: KeyboardEvent, job: SdDispatchJob<J>): void {
    const jobs = this.jobs();
    const index = jobs.findIndex(candidate => candidate.id === job.id);
    let target: number | null = null;
    switch (event.key) {
      case 'ArrowDown':
        target = Math.min(jobs.length - 1, index + 1);
        break;
      case 'ArrowUp':
        target = Math.max(0, index - 1);
        break;
      case 'Home':
        target = 0;
        break;
      case 'End':
        target = jobs.length - 1;
        break;
      case 'Enter':
      case ' ':
      case 'Spacebar':
        event.preventDefault();
        this.#pick(job);
        return;
      case 'F10':
        if (!event.shiftKey) return;
        event.preventDefault();
        this.#openMenu(job);
        return;
      case 'ContextMenu':
        event.preventDefault();
        this.#openMenu(job);
        return;
      default:
        return;
    }
    event.preventDefault();
    const next = jobs[target];
    if (next) this.#focusJob(next.id);
  }

  protected onJobContextMenu(event: MouseEvent, job: SdDispatchJob<J>): void {
    if (!this.hasSuggest() || job.locked || this.locked() || this.busy()) return;
    event.preventDefault();
    this.#openMenu(job);
  }

  // ---- "Assign to…" ----

  protected onMenuOpened(opened: boolean, job: SdDispatchJob<J>, menu: SdDispatchJobMenuDirective): void {
    if (!opened) {
      if (this.#suggest()?.jobId === job.id) {
        this.#suggestController?.abort();
        this.#suggestController = null;
        this.#suggest.set(null);
      }
      // Escape puts the focus back on the menu button, which is out of the Tab order: give it to the card instead.
      if (menu.trigger && menu.trigger === this.#host.nativeElement.ownerDocument.activeElement) this.#focusJob(job.id);
      return;
    }
    void this.#loadSuggestions(job, menu);
  }

  protected chooseSuggestion(job: SdDispatchJob<J>, view: SuggestView): void {
    if (view.refused || this.locked() || this.busy()) return;
    const { suggestion } = view;
    const slot: SdDispatchSlot = {
      resourceId: suggestion.resourceId,
      start: suggestion.start,
      end: suggestion.end,
      allDay: DATE_ONLY.test(suggestion.start),
    };
    void this.#runAssign(job, slot, 'menu');
  }

  async #loadSuggestions(job: SdDispatchJob<J>, menu: SdDispatchJobMenuDirective): Promise<void> {
    const suggest = this.option().suggest;
    if (!suggest) return;
    this.#suggestController?.abort();
    const controller = new AbortController();
    this.#suggestController = controller;
    this.#suggest.set({ jobId: job.id, status: 'loading', items: [] });
    let result: readonly SdDispatchSuggestion[];
    try {
      result = await suggest(job, controller.signal);
      if (!Array.isArray(result)) throw new TypeError('[sd-dispatch-board] option.suggest must resolve to an array.');
    } catch {
      if (controller.signal.aborted) return;
      this.#suggest.set({ jobId: job.id, status: 'error', items: [] });
      return;
    }
    if (controller.signal.aborted) return;
    const resources = this.#resourceById();
    const items: SuggestView[] = [];
    for (const suggestion of result) {
      const resource = suggestion ? resources.get(suggestion.resourceId) : undefined;
      if (!resource) continue;
      items.push(this.#suggestView(job, suggestion, resource));
    }
    this.#suggest.set({ jobId: job.id, status: 'ready', items });
    // why: the menu opened on its disabled "loading" entry; once real entries render, the first one takes the focus.
    afterNextRender(() => menu.refocus(), { injector: this.#injector });
  }

  #suggestView(job: SdDispatchJob<J>, suggestion: SdDispatchSuggestion, resource: SdSchedulerResource<R>): SuggestView {
    const parts = [resource.title];
    const capacity = this.capacities()?.get(resource.id);
    if (capacity) {
      const level = this.levelText(capacity);
      parts.push(level ? `${this.capacityText(capacity)} (${level})` : this.capacityText(capacity));
    }
    parts.push(sdDispatchTimeText(suggestion.start, suggestion.end, DATE_ONLY.test(suggestion.start)));
    if (suggestion.note) parts.push(suggestion.note);
    const verdict = this.#assignable(job, resource);
    if (typeof verdict === 'string' && verdict) parts.push(this.#t('core.component.dispatch-board.refused', { reason: verdict }));
    return { suggestion, label: parts.join(' · '), refused: verdict !== true };
  }

  #openMenu(job: SdDispatchJob<J>): void {
    if (!this.hasSuggest() || job.locked || this.locked() || this.busy()) return;
    this.menus()
      .find(menu => menu.token() === sdDispatchToken(job.id))
      ?.open();
  }

  // ---- keyboard on the board ----

  protected onKeydown(event: KeyboardEvent): void {
    if (event.defaultPrevented) return;
    // why: handled on the board, before the document, so a dialog or page that closes on Esc does not take it.
    if (event.key === 'Escape') {
      if (!this.#placing() || this.busy()) return;
      event.preventDefault();
      this.#cancelPlacing(true);
      return;
    }
    if (event.key === 'Delete') {
      const block = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-event-id]');
      const id = block?.getAttribute('data-event-id');
      if (!id || !this.option().onUnassign) return;
      const assigned = this.#events().find(candidate => candidate.id === id);
      if (!assigned) return;
      event.preventDefault();
      void this.#runUnassign(assigned);
    }
  }

  /** `Esc` with the focus on the page body also stops placing (inside the board, `onKeydown` takes it first). */
  protected onDocumentKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || event.defaultPrevented || !this.#placing() || this.busy()) return;
    const host = this.#host.nativeElement;
    if (event.target !== host.ownerDocument.body) return;
    event.preventDefault();
    this.#cancelPlacing(true);
  }

  // ---- placing ----

  #pick(job: SdDispatchJob<J>): void {
    if (job.locked || this.locked() || this.busy()) return;
    if (this.#placing()?.id === job.id) {
      this.#cancelPlacing(false);
      return;
    }
    this.#startPlacing(job);
  }

  #startPlacing(job: SdDispatchJob<J>): void {
    this.#failure.set(null);
    this.#placing.set(job);
    this.#focusId.set(job.id);
    // In the narrow layout the panel closes so the scheduler is on screen.
    if (this.compact()) this.queueOpen.set(false);
    this.#announce(this.#t('core.component.dispatch-board.placing', { job: job.title }));
    this.sdSelect.emit({ kind: 'job', item: job });
    this.sdPlacementChange.emit(job);
  }

  #cancelPlacing(restoreFocus: boolean): void {
    const job = this.#placing();
    if (!job) return;
    this.#placing.set(null);
    this.#announce(this.#t('core.component.dispatch-board.placing-cancelled', { job: job.title }));
    this.sdPlacementChange.emit(null);
    if (restoreFocus) this.#focusJob(job.id);
  }

  /** Ends the placement without an announcement (the job left the queue, or the board was locked). */
  #endPlacing(): void {
    if (!this.#placing()) return;
    this.#placing.set(null);
    this.sdPlacementChange.emit(null);
  }

  #assignable(job: SdDispatchJob<J>, resource: SdSchedulerResource<R>): true | false | string {
    const assignable = this.option().assignable;
    if (!assignable) return true;
    let result: boolean | string;
    try {
      result = assignable(job, resource);
    } catch (error) {
      if (isDevMode()) console.warn('[sd-dispatch-board] option.assignable threw; the resource is refused.', error);
      return false;
    }
    if (result === true) return true;
    return typeof result === 'string' ? result.trim() || false : false;
  }

  #creatable(context: SdSchedulerCreateContext<R>): boolean {
    const job = untracked(this.#placing);
    if (!job || untracked(this.busy) || untracked(this.locked)) return false;
    return this.#assignable(job, context.resource) === true;
  }

  async #onCreate(args: SdSchedulerCreateArgs<R>): Promise<SdSchedulerEvent<E> | void> {
    const job = untracked(this.#placing);
    if (!job) return;
    const slot: SdDispatchSlot = {
      resourceId: args.resourceId,
      start: args.start,
      end: sdDispatchSlotEnd(args, job.duration),
      allDay: args.allDay,
    };
    const outcome = await this.#runAssign(job, slot, 'create', args.signal);
    // why: a rejection or an error returns nothing, so the scheduler shows no failure band of its own.
    return outcome.accepted && outcome.event ? outcome.event : undefined;
  }

  // ---- operations ----

  async #runAssign(job: SdDispatchJob<J>, slot: SdDispatchSlot, source: AssignSource, linked?: AbortSignal): Promise<AssignOutcome<E>> {
    if (untracked(this.#operation)) return { accepted: false };
    const option = untracked(this.option);
    const controller = new AbortController();
    if (linked) {
      if (linked.aborted) controller.abort();
      else linked.addEventListener('abort', () => controller.abort(), { once: true });
    }
    const resourceTitle = this.#resourceById().get(slot.resourceId)?.title ?? slot.resourceId;
    const index = this.jobs().findIndex(candidate => candidate.id === job.id);
    this.#failure.set(null);
    this.#operation.set({ kind: 'assign', job, slot, resourceTitle, controller });
    this.#announce(this.#t('core.component.dispatch-board.pending', { job: job.title, resource: resourceTitle }));
    let result: Awaited<ReturnType<SdDispatchOption<J, E, R>['onAssign']>>;
    try {
      result = await option.onAssign(job, slot, controller.signal);
    } catch (error) {
      if (!this.#finish(controller)) return { accepted: false };
      this.#failAssign(job, slot, 'error', error);
      return { accepted: false };
    }
    if (!this.#finish(controller)) return { accepted: false };
    if (result === 'cancel') {
      this.#announcement.set('');
      return { accepted: false };
    }
    if (result === false) {
      this.#failAssign(job, slot, 'rejected');
      return { accepted: false };
    }
    const event = isEvent<E>(result) ? result : null;
    this.#removeJob(job.id);
    if (untracked(this.#placing)?.id === job.id) this.#endPlacing();
    if (event) {
      this.#events.update(events => [...events.filter(candidate => candidate.id !== event.id), event]);
      if (source !== 'create') {
        // why: only the scheduler's own create inserts a block; any other path shows it through the next load.
        this.#overlay = [...this.#overlay.filter(candidate => candidate.id !== event.id), event];
        this.scheduler()?.reload();
      }
    } else {
      this.scheduler()?.reload();
    }
    this.#announce(
      this.#t('core.component.dispatch-board.assigned', {
        job: job.title,
        resource: resourceTitle,
        time: sdDispatchTimeText(slot.start, slot.end, slot.allDay),
      })
    );
    this.sdAssigned.emit({ job, resourceId: slot.resourceId, start: slot.start, end: slot.end });
    if (this.#focusInside()) this.#focusAfterRemoval(index);
    return { accepted: true, event };
  }

  #failAssign(job: SdDispatchJob<J>, slot: SdDispatchSlot, reason: 'rejected' | 'error', error?: unknown): void {
    const message = this.#t('core.component.dispatch-board.assign-failed', { job: job.title });
    this.#failure.set({ id: ++this.#failureId, kind: 'assign', message, job, slot });
    if (untracked(this.#placing)?.id === job.id) this.#endPlacing();
    this.#announce(message);
    this.sdAssignError.emit(reason === 'error' ? { job, slot, reason, error } : { job, slot, reason });
  }

  /** Retry of the error band: the same job and slot through `onAssign` again. */
  protected retryAssign(): void {
    const failure = this.#failure();
    if (failure?.kind !== 'assign' || !failure.job || !failure.slot || this.locked() || this.busy()) return;
    void this.#runAssign(failure.job, failure.slot, 'retry');
  }

  protected dismissFailure(): void {
    this.#failure.set(null);
  }

  async #runUnassign(event: SdSchedulerEvent<E>): Promise<boolean> {
    const option = untracked(this.option);
    if (!option.onUnassign || this.locked() || this.busy()) return false;
    try {
      await this.#confirm.confirm(this.#t('core.component.dispatch-board.unassign-confirm', { job: event.title }), {
        yesTitle: this.#t('core.component.dispatch-board.unassign'),
      });
    } catch {
      return false;
    }
    // The dialog took time: the board may be busy, locked or have another option now.
    if (untracked(this.option) !== option || this.locked() || this.busy()) return false;
    const controller = new AbortController();
    this.#failure.set(null);
    this.#operation.set({ kind: 'unassign', event, controller });
    let result: Awaited<ReturnType<NonNullable<SdDispatchOption<J, E, R>['onUnassign']>>>;
    try {
      result = await option.onUnassign(event, controller.signal);
    } catch {
      if (!this.#finish(controller)) return false;
      this.#failUnassign(event);
      return false;
    }
    if (!this.#finish(controller)) return false;
    if (result === 'cancel') return false;
    if (result === false) {
      this.#failUnassign(event);
      return false;
    }
    const job = sdDispatchValidJob<J>(result) ? result : null;
    this.#events.update(events => events.filter(candidate => candidate.id !== event.id));
    this.#overlay = this.#overlay.filter(candidate => candidate.id !== event.id);
    this.scheduler()?.reload();
    if (job) {
      if (this.dataMode()) this.#loader.prepend(job);
      else this.#clientJobs.update(jobs => [job, ...jobs.filter(candidate => candidate.id !== job.id)]);
    } else if (option.queue) {
      this.#loader.load(option.queue, this.keyword() ?? '');
    }
    this.#announce(this.#t('core.component.dispatch-board.unassigned', { job: job?.title ?? event.title }));
    this.sdUnassigned.emit(job ? { event, job } : { event });
    return true;
  }

  #failUnassign(event: SdSchedulerEvent<E>): void {
    const message = this.#t('core.component.dispatch-board.unassign-failed', { job: event.title });
    this.#failure.set({ id: ++this.#failureId, kind: 'unassign', message });
    this.#announce(message);
  }

  /** Ends the operation of `controller`; `false` when it was aborted (its result is dropped). */
  #finish(controller: AbortController): boolean {
    if (controller.signal.aborted) return false;
    if (untracked(this.#operation)?.controller === controller) this.#operation.set(null);
    return true;
  }

  #abortOperation(): void {
    const operation = untracked(this.#operation);
    if (!operation) return;
    operation.controller.abort();
    this.#operation.set(null);
  }

  #removeJob(jobId: string): void {
    if (untracked(this.dataMode)) this.#loader.remove(jobId);
    else this.#clientJobs.update(jobs => jobs.filter(job => job.id !== jobId));
  }

  #findJob(jobId: string): SdDispatchJob<J> | undefined {
    const known = this.dataMode() ? this.#loader.state().jobs : this.#clientJobs();
    return known.find(job => job.id === jobId);
  }

  // ---- scheduler bridge ----

  async #loadEvents(option: SdDispatchOption<J, E, R>, args: SdSchedulerLoadArgs): Promise<readonly SdSchedulerEvent<E>[]> {
    const result = await option.dataSource.onLoad(args);
    if (args.signal.aborted || !Array.isArray(result)) return result;
    let events: readonly SdSchedulerEvent<E>[] = result;
    if (this.#overlay.length) {
      const ids = new Set(result.map(event => event?.id));
      events = [...result, ...this.#overlay.filter(event => !ids.has(event.id))];
      this.#overlay = [];
    }
    this.#events.set(events);
    return events;
  }

  protected onScheduleSelect(event: SdSchedulerEvent<E>): void {
    this.sdSelect.emit({ kind: 'event', item: event });
  }

  protected onScheduleMove(request: SdSchedulerMoveRequest<E, R>): void {
    const moved: SdSchedulerEvent<E> = {
      ...request.event,
      start: request.to.start,
      end: request.to.end,
      allDay: request.to.allDay,
      resourceId: request.to.resourceId,
    };
    this.#events.update(events => events.map(event => (event.id === moved.id ? moved : event)));
  }

  protected onScheduleLoadError(error: unknown): void {
    this.sdLoadError.emit({ source: 'schedule', error });
  }

  // ---- focus and announcements ----

  #focusInside(): boolean {
    const host = this.#host.nativeElement;
    const active = host.ownerDocument.activeElement;
    return !active || active === host.ownerDocument.body || host.contains(active);
  }

  #focusJob(jobId: string): void {
    this.#focusId.set(jobId);
    const selector = `[data-dispatch-job-main="${cssEscape(sdDispatchToken(jobId))}"]`;
    const element = this.#host.nativeElement.querySelector<HTMLElement>(selector);
    if (element && !element.closest('[hidden]')) {
      element.focus();
      return;
    }
    // The narrow layout hides the queue: the toggle keeps the focus near it.
    if (this.compact()) this.#host.nativeElement.querySelector<HTMLElement>('[data-dispatch-queue-toggle]')?.focus();
  }

  /** After an accepted job left the queue, the card now at its place (or the last one) takes the focus. */
  #focusAfterRemoval(index: number): void {
    afterNextRender(
      () => {
        const jobs = this.jobs();
        if (!jobs.length || index < 0) return;
        const next = jobs[Math.min(index, jobs.length - 1)];
        if (this.#focusInside()) this.#focusJob(next.id);
      },
      { injector: this.#injector }
    );
  }

  /** Writes the live region; the same text twice in a row gets a trailing no-break space so it is read again. */
  #announce(message: string): void {
    const current = untracked(this.#announcement);
    this.#announcement.set(current === message ? `${message}\xa0` : message);
  }

  #t(key: string, params?: Record<string, string | number>): string {
    return this.#i18n.t(key, params);
  }
}

function isEvent<E>(value: unknown): value is SdSchedulerEvent<E> {
  return !!value && typeof value === 'object' && typeof (value as SdSchedulerEvent<E>).id === 'string' && 'resourceId' in value;
}

function cssEscape(value: string): string {
  return typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(value) : value.replace(/["\\]/g, '\\$&');
}
