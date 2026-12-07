import type { SdSchedulerEvent, SdSchedulerOption, SdSchedulerResource } from '@sdcorejs/angular/components/scheduler';
import type { Color } from '@sdcorejs/utils/models';

/** One badge of a job card (priority, SLA). The card shows at most two. */
export interface SdDispatchJobBadge {
  readonly label: string;
  readonly color?: Color;
}

/** One unassigned job of the queue: an order, a trip, a visit. */
export interface SdDispatchJob<J = unknown> {
  /** Unique within the queue. */
  readonly id: string;
  /** Not empty; the name of the card read by screen readers. */
  readonly title: string;
  /** One line of meta under the title. */
  readonly description?: string;
  /** At most two are shown. */
  readonly badges?: readonly SdDispatchJobBadge[];
  /** Minutes. A placement on the time grid then ends at `start + duration`; without it the span the scheduler made. */
  readonly duration?: number;
  /** Shown with "Locked" and cannot be picked. */
  readonly locked?: boolean;
  /** Caller-owned DTO, kept by reference and never serialized. */
  readonly data?: J;
}

/** Where a job is placed, in the form the scheduler emits (`'yyyy/MM/dd HH:mm:ss'`, `'yyyy/MM/dd'` when all-day). */
export interface SdDispatchSlot {
  readonly resourceId: string;
  readonly start: string;
  readonly end: string;
  readonly allDay: boolean;
}

/** Load of one resource for the range on screen. `used / max` drives the bar and the level text. */
export interface SdDispatchCapacity {
  readonly used: number;
  /** Greater than 0. */
  readonly max: number;
  /** Shown after the numbers, for example `'t'` or `'jobs'`. */
  readonly unit?: string;
}

/** Level of a capacity: `idle` at 0, `near` from 90 %, `over` above 100 %. */
export type SdDispatchCapacityLevel = 'idle' | 'normal' | 'near' | 'over';

/** One entry of the "Assign to…" menu, computed by the application. */
export interface SdDispatchSuggestion {
  readonly resourceId: string;
  /** Same form as `SdDispatchSlot.start`; a date without a time places an all-day job. */
  readonly start: string;
  readonly end: string;
  /** Short extra text, for example "On the way". */
  readonly note?: string;
}

/** Arguments of `option.queue.onLoad`. */
export interface SdDispatchQueueLoadArgs {
  /** `null` for the first page. */
  readonly cursor: string | null;
  readonly pageSize: number;
  /** Trimmed text of the search box. */
  readonly keyword: string;
  /** Aborted by a newer load of the first page, `reload()`, a new `option` and destroy. */
  readonly signal: AbortSignal;
}

/** One page of `option.queue.onLoad`. */
export interface SdDispatchQueueLoadResult<J = unknown> {
  readonly items: readonly SdDispatchJob<J>[];
  /** `null`: no more pages. */
  readonly nextCursor: string | null;
  /** Jobs matching the keyword on the server; drives the counter and "Show {count} more". */
  readonly total?: number;
}

/** Result of `onAssign`: an event inserts that block; `true` or nothing reloads the scheduler. */
export type SdDispatchAssignResult<E = unknown> = boolean | 'cancel' | SdSchedulerEvent<E> | void;

/** Result of `onUnassign`: a job goes to the top of the queue; `true` reloads a data-source queue. */
export type SdDispatchUnassignResult<J = unknown> = boolean | 'cancel' | SdDispatchJob<J> | void;

/** Configuration of `<sd-dispatch-board>`. A new object reloads the scheduler and the queue. */
export interface SdDispatchOption<J = unknown, E = unknown, R = unknown> {
  /** Assigned jobs as scheduler events. Wrapped to keep the events of each resource for `capacity`. */
  dataSource: SdSchedulerOption<E, R>['dataSource'];
  /** Server queue paged by cursor. Without it the board shows the `queue` input. */
  queue?: {
    /** Defaults to 20. */
    pageSize?: number;
    onLoad: (args: SdDispatchQueueLoadArgs) => Promise<SdDispatchQueueLoadResult<J>>;
  };
  /**
   * Whether `resource` accepts `job`, while the job is being placed. `false` refuses without text; a string refuses
   * and is shown in the resource cell ("Not accepted: {reason}"). Defaults to accepting every resource.
   */
  assignable?: (job: SdDispatchJob<J>, resource: SdSchedulerResource<R>) => boolean | string;
  /** Load of a resource from its events on screen; `null` hides the bar of that resource. */
  capacity?: (resource: SdSchedulerResource<R>, events: readonly SdSchedulerEvent<E>[]) => SdDispatchCapacity | null;
  /** Entries of the "Assign to…" menu. Without it the card has no menu button. */
  suggest?: (job: SdDispatchJob<J>, signal: AbortSignal) => Promise<readonly SdDispatchSuggestion[]>;
  /**
   * Writes the assignment. An event: accepted, that block is inserted. `true` or nothing: accepted, the scheduler
   * loads again. `false`: rejected. `'cancel'`: cancelled in your flow, no error. Throw or reject: error.
   */
  onAssign: (
    job: SdDispatchJob<J>,
    slot: SdDispatchSlot,
    signal: AbortSignal
  ) => SdDispatchAssignResult<E> | Promise<SdDispatchAssignResult<E>>;
  /**
   * Returns an assigned job to the queue, after the confirmation. A job: accepted, it goes to the top of the queue.
   * `true` or nothing: accepted. `false`: rejected. `'cancel'`: no error. Throw or reject: error.
   */
  onUnassign?: (event: SdSchedulerEvent<E>, signal: AbortSignal) => SdDispatchUnassignResult<J> | Promise<SdDispatchUnassignResult<J>>;
  /** Passed to the scheduler as is (drag, resize, `Alt` + arrows). */
  move?: SdSchedulerOption<E, R>['move'];
}

/** Payload of `sdSelect`: a picked job (placing starts) or a block selected on the scheduler. */
export type SdDispatchSelect<J = unknown, E = unknown> =
  | { readonly kind: 'job'; readonly item: SdDispatchJob<J> }
  | { readonly kind: 'event'; readonly item: SdSchedulerEvent<E> };

/** Payload of `sdAssigned`. */
export interface SdDispatchAssigned<J = unknown> {
  readonly job: SdDispatchJob<J>;
  readonly resourceId: string;
  readonly start: string;
  readonly end: string;
}

/** Payload of `sdAssignError`. A `'cancel'` result emits nothing. */
export interface SdDispatchAssignError<J = unknown> {
  readonly job: SdDispatchJob<J>;
  readonly slot: SdDispatchSlot;
  readonly reason: 'rejected' | 'error';
  readonly error?: unknown;
}

/** Payload of `sdUnassigned`. */
export interface SdDispatchUnassigned<J = unknown, E = unknown> {
  readonly event: SdSchedulerEvent<E>;
  /** The job `onUnassign` returned. */
  readonly job?: SdDispatchJob<J>;
}

/** Payload of `sdLoadError`. Not emitted for an aborted load. */
export interface SdDispatchLoadError {
  readonly source: 'queue' | 'schedule';
  readonly error: unknown;
}
