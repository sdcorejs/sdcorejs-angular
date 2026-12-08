# `<sd-dispatch-board>`

**Type**: Standalone component
**Selector**: `sd-dispatch-board`
**Import path**: `@sdcorejs/angular/components/dispatch-board`
**Classes**: `SdDispatchBoard`, `SdDispatchJobTemplateDirective`, `SdDispatchEventTemplateDirective`, `SdDispatchResourceTemplateDirective`
**Change detection**: `OnPush`

## Purpose

A dispatch screen: a queue of unassigned jobs (orders, trips, visits) next to an [`sd-scheduler`](../scheduler/sd-scheduler.md) of resources (vehicles, people, rooms). The dispatcher picks a job, then places it on a free slot of a resource, or chooses an entry of "Assign to…" that your application suggests. Each resource row shows its load as a bar with text.

The board never writes to your backend. It calls `onAssign` / `onUnassign`, waits, and changes its own data only when you accept, with the same result table as `sd-kanban` and `sd-scheduler`.

Placing is "pick, then place": there is no drag from the queue to the scheduler (the scheduler has no public API for a drop from outside yet).

## Import

```ts
import { SdDispatchBoard } from '@sdcorejs/angular/components/dispatch-board';
```

## Quick start

```ts
import { SdDispatchBoard, type SdDispatchJob, type SdDispatchOption } from '@sdcorejs/angular/components/dispatch-board';
import type { SdSchedulerResource } from '@sdcorejs/angular/components/scheduler';

interface Order { weight: number; }
interface Vehicle { payload: number; }

@Component({
  imports: [SdDispatchBoard],
  template: `<sd-dispatch-board style="height: 640px" [resources]="vehicles" [queue]="orders()" [option]="option" />`,
})
export class DispatchPage {
  readonly vehicles: readonly SdSchedulerResource<Vehicle>[] = [
    { id: 'v-1', title: 'Truck 01', description: '2.5 t', icon: 'local_shipping', data: { payload: 2.5 } },
  ];
  readonly orders = signal<readonly SdDispatchJob<Order>[]>([
    { id: 'o-141', title: 'Order 141', description: 'North depot · 1.2 t', duration: 90, data: { weight: 1.2 } },
  ]);
  readonly option: SdDispatchOption<Order, unknown, Vehicle> = {
    dataSource: { onLoad: ({ from, to, resourceIds, signal }) => this.api.trips(from, to, resourceIds, signal) },
    assignable: (job, vehicle) =>
      (job.data?.weight ?? 0) <= (vehicle.data?.payload ?? 0) || `vehicle ${vehicle.data?.payload} t, job ${job.data?.weight} t`,
    capacity: (vehicle, trips) => ({ used: trips.length, max: 6, unit: 'trips' }),
    onAssign: (job, slot, signal) => this.api.assign(job.id, slot, signal), // return the created SdSchedulerEvent
  };
}
```

Give the host a height: the scheduler fills it and the queue scrolls inside the same row. In `sd-page-list`, put `sdPageListMain` on the board instead: it takes the height left under the header, without CSS. The host is a flex column with `width: 100%`, so a sized box, a flex row or a grid cell needs no CSS on the board either. Without a height the scheduler is at most about 640px tall and the queue follows it.

## API

### Inputs

| Input | Type | Default | Notes |
| --- | --- | --- | --- |
| `resources` | `readonly SdSchedulerResource<R>[]` | required | Rows of the scheduler, passed as is. A new array ends a waiting operation. |
| `option` | `SdDispatchOption<J, E, R>` | required | See Model. A new object reloads the scheduler and the queue and ends a waiting operation. |
| `queue` | `readonly SdDispatchJob<J>[] \| undefined` | `undefined` | Client queue. Ignored, with a dev-mode warning, while `option.queue` is set. A new array replaces the queue. |
| `keyword` | `string` | `''` | Two-way text of the "Search jobs" box. Client: keeps the jobs whose `title` or `description` contains it, ignoring case in the active locale. `option.queue`: loads the first page again 300ms after the last change, as `sd-kanban`. |
| `date` | `SdCalendarDateInput \| null \| undefined` | today | Two-way; passed to the scheduler. |
| `view` | `SdSchedulerView` | `'day'` | Two-way; passed to the scheduler. |
| `views` | `readonly SdSchedulerView[]` | `['day', 'week']` | Passed to the scheduler. |
| `queueWidth` | `number` | `300` | Width of the queue column in px. |
| `hideCapacity` | `boolean` | `false` | No capacity bar and no `capacity` calls. |
| `disabled` | `boolean` | `false` | Nothing can be picked, placed, returned or searched; passed to the scheduler. |
| `readonly` | `boolean` | `false` | The queue and the scheduler can be read; nothing can be placed or returned. Passed to the scheduler. |
| `ariaLabel` | `string \| null \| undefined` | "Dispatch board" | Name of the board region. |
| `autoId` | `string \| null \| undefined` | — | E2E scope, see E2E hooks. |

### Outputs

| Output | Payload | When |
| --- | --- | --- |
| `sdSelect` | `SdDispatchSelect<J, E>` | `{ kind: 'job', item }` when a job is picked (placing starts); `{ kind: 'event', item }` when a block is selected on the scheduler. Use it to open a detail panel. |
| `sdPlacementChange` | `SdDispatchJob<J> \| null` | Placing starts (the job), is cancelled or ends (`null`). |
| `sdAssigned` | `SdDispatchAssigned<J>` | `onAssign` accepted and the board's data changed. `{ job, resourceId, start, end }` of the slot. |
| `sdAssignError` | `SdDispatchAssignError<J>` | `onAssign` returned `false` (`reason: 'rejected'`) or threw (`'error'`, with `error`). Not emitted for `'cancel'`. |
| `sdUnassigned` | `SdDispatchUnassigned<J, E>` | `onUnassign` accepted. `job` is the job it returned, if any. |
| `sdLoadError` | `SdDispatchLoadError` | `{ source: 'queue' \| 'schedule', error }`. Not emitted for an aborted load. |

Names follow `sd-kanban` and `sd-scheduler` (`sdSelect`, `sdMove`, `sdMoveError`, `sdLoadError`).

### Methods

| Method | Returns | Notes |
| --- | --- | --- |
| `reload()` | `void` | Loads the first page of the queue again (`option.queue`) and the scheduler. |
| `place(jobId \| null)` | `boolean` | Starts placing a job of the queue, or stops placing with `null`. `false` for an unknown or locked job, while `disabled` / `readonly` or while an operation waits. |
| `assign(jobId, slot)` | `Promise<boolean>` | Runs the assignment of "Placing" without the scheduler. `true` only when accepted; `false` for an unknown or locked job, an unknown resource, a refusal of `assignable`, a lock, a waiting operation, a rejection, `'cancel'` or an error. |
| `unassign(eventId)` | `Promise<boolean>` | Asks for confirmation, then calls `onUnassign` for a block on screen. `true` only when accepted. |

### Templates

| Directive | Context | Replaces |
| --- | --- | --- |
| `ng-template[sdDispatchJobTemplate]` | `SdDispatchJobTemplateContext<J>`: `$implicit` / `job`, `placing`, `compact` | The body of a card (title, meta, badges). The card frame, the name button, "Locked" and "Assign to…" stay. Put no interactive element inside: it renders in the name button. |
| `ng-template[sdDispatchEventTemplate]` | the context of `sdSchedulerEventTemplate` | The content of an assigned block (passed to the scheduler). |
| `ng-template[sdDispatchResourceTemplate]` | the context of `sdSchedulerResourceTemplate` | The name part of a resource cell. The refusal reason and the capacity bar are still added after it. |

Bind the option for strict generic inference (`[sdDispatchJobTemplate]="option"`), or use the bare attribute. The scheduler's own templates are content queries of `sd-scheduler`, so the board declares them in its view and forwards yours.

## Model

```ts
interface SdDispatchJob<J = unknown> {
  id: string; title: string; description?: string;
  badges?: readonly { label: string; color?: Color }[]; // at most two are shown
  duration?: number; // minutes; without it the span the scheduler made
  locked?: boolean; data?: J;
}
interface SdDispatchSlot { resourceId: string; start: string; end: string; allDay: boolean }
interface SdDispatchCapacity { used: number; max: number; unit?: string }
interface SdDispatchSuggestion { resourceId: string; start: string; end: string; note?: string }

interface SdDispatchOption<J = unknown, E = unknown, R = unknown> {
  dataSource: SdSchedulerOption<E, R>['dataSource']; // assigned jobs as scheduler events
  queue?: { pageSize?: number; onLoad(args: SdDispatchQueueLoadArgs): Promise<SdDispatchQueueLoadResult<J>> };
  assignable?: (job, resource) => boolean | string; // a string refuses and is shown as the reason
  capacity?: (resource, events) => SdDispatchCapacity | null;
  suggest?: (job, signal) => Promise<readonly SdDispatchSuggestion[]>;
  onAssign: (job, slot, signal) => boolean | 'cancel' | SdSchedulerEvent<E> | void | Promise<…>;
  onUnassign?: (event, signal) => boolean | 'cancel' | SdDispatchJob<J> | void | Promise<…>;
  move?: SdSchedulerOption<E, R>['move']; // passed to the scheduler as is
}
```

- Slots use the form the scheduler emits: `'yyyy/MM/dd HH:mm:ss'`, or `'yyyy/MM/dd'` (both ends included) when all-day. A suggestion whose `start` has no time places an all-day job.
- `queue.onLoad` gets `{ cursor, pageSize, keyword, signal }` (`cursor: null` for the first page, `pageSize` 20 by default) and returns `{ items, nextCursor, total? }`. Jobs without an id or a title, and a second job with the same id, are left out with a dev-mode warning.
- `capacity` gets the events of the range on screen for that resource. They are kept from the last load of the scheduler and updated after an assignment, a return and a move. `max` must be greater than 0; otherwise, or for `null`, the resource has no bar.
- `assignable` runs while a job is placed (once per resource and pick), before `onAssign`, and for each suggestion.

### Results of `onAssign` and `onUnassign`

| Result | `onAssign` | `onUnassign` |
| --- | --- | --- |
| `SdSchedulerEvent` / `SdDispatchJob` | Accepted. The block is inserted (no extra load). | Accepted. The job goes to the top of the queue. |
| `true` or nothing | Accepted. The scheduler loads again to show the new block (one more `dataSource.onLoad`). Prefer returning the event. | Accepted. `option.queue`: the queue loads its first page again. Client queue: pass a new `queue`. |
| `false` | Rejected: the job stays in the queue, the error band shows "Try again", `sdAssignError` with `'rejected'`. | Rejected: the error band, nothing changes. |
| `'cancel'` | Back to placing, no error, no `sdAssignError`. | Nothing changes, no error. |
| throw / reject | Error: as rejected, `sdAssignError` with `'error'`. | Error: as rejected. |

An accepted job leaves the queue (`total` − 1 with `option.queue`, as `sd-kanban`), placing ends and the focus moves to the next card when it was in the board.

## Placing

1. Pick a job: click, tap, `Enter` or `Space` on its card. The card is pressed (`aria-pressed="true"`), the placing band appears and `sdPlacementChange(job)` fires. Picking it again, or `Esc`, cancels.
2. Place it on a free slot of a resource: click, tap or sweep the row, or move the scheduler's grid cursor and press `Enter`. The scheduler's `option.create` runs: `creatable` is `false` while nothing is placed, while an operation waits, and for a resource `assignable` refuses. A timed slot ends at `start + duration` when the job has one.
3. `onAssign(job, slot, signal)` is called once. While it waits the scheduler shows its dashed block on the row, the band reads "Assigning {job} to {resource}…", and nothing else can be placed or returned.

"Assign to…" (the "⋯" button, `Shift+F10` or the Menu key on a card) opens an Action Popover with `suggest(job)`: the resource, its load, the time and your note. Choosing an entry runs step 3 for that slot. The menu shows "Finding suggestions…", "No suggestions" and "Could not load suggestions". A resource refused by `assignable` is disabled with its reason. Without `suggest` there is no button.

`Delete` on an assigned block, or `unassign(eventId)`, asks "Return {job} to the queue?" through `SdConfirmService`, then calls `onUnassign`. Cancelling the dialog calls nothing. `Delete` reads the `data-event-id` of the focused block (a documented data attribute of `sd-scheduler`).

Only one assignment or return waits at a time. A new `option` or new `resources`, and destroying the board, abort its `signal`; a late result is dropped.

## Keyboard

| Key | Where | Action |
| --- | --- | --- |
| `Tab` | queue | The list is one Tab stop (roving `tabindex` on the name buttons). |
| `↑` `↓` `Home` `End` | card | Previous, next, first, last card. |
| `Enter` / `Space` | card | Pick the job; on the picked job, cancel. |
| `Shift+F10` / Menu key | card | "Assign to…" (when `suggest` is set). |
| `Esc` | board, or nothing focused | Cancel placing; the focus goes back to the card (to the queue toggle in the narrow layout). The key is marked as used (`preventDefault`), so a dialog around the board stays open. |
| `Enter` / `Space` | scheduler grid | Place the job at the cursor (the scheduler's create). |
| `Alt` + arrows | assigned block | Move it (`option.move`, kept as the scheduler does). |
| `Delete` | assigned block | Return to queue, after confirmation. |

## States

| State | What shows |
| --- | --- |
| Default, hover, focus | Card on the surface; hover darkens the border; focus draws the focus ring around the card. |
| Placing | Primary border, `aria-pressed="true"`, the placing band (`sd-inform` info, a plain note: the board's live region reads it). |
| Locked (`job.locked`) | Dashed card with "Locked"; the name button is `aria-disabled` and cannot be picked; no menu. |
| Loading | Queue: `sd-data-state` loading until the first page arrives. When the first page loads again (`reload()`, a new `keyword`), the jobs on screen stay with `aria-busy="true"` until the result arrives, as `sd-kanban`. Scheduler: its own progress. The two load independently. |
| Waiting for `onAssign` | Dashed block on the target row (grid placement), a sync icon in the resource cell, the band "Assigning {job} to {resource}…". |
| Empty | `sd-data-state` empty "Everything is assigned"; with a keyword, "No matching jobs". |
| Assignment failed | `sd-inform` error "Could not assign {job}. The job went back to the queue." with "Try again" (same job, same slot). |
| Queue failed | `sd-data-state` error with "Try again"; a later page fails inline under the cards. |
| Load | `< 90 %` normal fill; `≥ 90 %` warning fill and "Near capacity"; `> 100 %` error fill and "Over capacity"; `0` "Free all day". The numbers are always written: "1.8/2.5 t". |

## Accessibility

- The board is a `region` named by `ariaLabel`. The queue is a `ul` named by its heading; each card is an `article` with a name button (`aria-pressed`) and the "⋯" button, as the cards of `sd-kanban`. There is no `listbox`: a card holds a button, which `listbox` options cannot (axe `nested-interactive`).
- The "⋯" button is out of the Tab order (the queue stays one Tab stop); the name button carries `aria-keyshortcuts="Shift+F10"`.
- One `role="status"` `aria-live="polite"` region reads: placing, cancelled, "Assigning…", "Assigned {job} to {resource}, {time}", failures, "Returned {job} to the queue" and queue load errors. The placing, pending and error bands show the same sentences as `sd-inform` with `[live]="false"` (`role="note"`), so each sentence is read once.
- A refusal is written in the resource cell ("Not accepted: {reason}"), not only shown by the not-allowed cursor. The load is always written as text next to the bar.
- `prefers-reduced-motion` stops the transitions and the sync spin. `forced-colors` draws the cards with `CanvasText` and the placed card with `Highlight`.
- Coarse pointers get a 44px "⋯" button. Under 900px the cards are 44px tall.

## Theming

| Token | Use |
| --- | --- |
| `--sd-dispatch-queue-bg` | Background of the queue column and of the narrow toggle. |
| `--sd-dispatch-capacity-track` | Track of the capacity bar. |
| `--sd-dispatch-capacity-fill` | Fill of a normal load. |
| `--sd-status-warning-fg`, `--sd-status-error-fg`, `--sd-status-error-bg` | Near / over capacity, refusals and the inline load error. |
| `--sd-primary`, `--sd-primary-light`, `--sd-border`, `--sd-border-strong`, `--sd-surface`, `--sd-focus-ring-color` | Cards, placing state and focus. |

The scheduler keeps its own sizes. `sd-scheduler` declares `--sd-scheduler-resource-width`, `--sd-scheduler-hour-width` and the other `--sd-scheduler-*` variables on its own host, so a value set on `sd-dispatch-board` or above it does not reach it: set them on the scheduler inside the board, e.g. `.dispatch sd-scheduler { --sd-scheduler-resource-width: 200px; }` in a global stylesheet. The rows keep the scheduler's height (`max(48, 8 + 32 × lanes)` px); the resource cell shows the name, then the load or the refusal.

## Layout

- From 900px: the queue column (`queueWidth`) and the scheduler side by side. The queue takes the height of the scheduler row and scrolls inside it.
- Under 900px of host width: a "Queue ({count})" button (`aria-expanded`) opens the queue as a panel above the scheduler; picking a job closes it so the scheduler is on screen. The page does not scroll sideways; the scheduler scrolls in its own area.

## E2E hooks

| Hook | Element |
| --- | --- |
| `data-autoid="components-dispatch-board-{autoId}"` | Root region. Also `data-placing` (token of the placed job), `data-busy`, `data-compact`. |
| `…-job-{token}` | Card (`article`), also `data-job-id="{token}"`, `data-placing`, `data-locked`. Its name button has `data-dispatch-job-main="{token}"`. |
| `…-job-menu-{token}` | "⋯" button, also `data-dispatch-menu="{token}"`. Menu entries: `…-job-{token}-suggestion-{index}`. |
| `…-queue-more` | "Show {count} more". |
| `…-retry` | "Try again" of a failed assignment. |
| `…-queue-toggle` | Queue button of the narrow layout. |
| `…-search` | Search box (`sd-input` adds its own prefix). |
| `components-scheduler-{autoId}-schedule` | The inner scheduler (its own hooks follow). Resource cells: `[data-dispatch-resource]`, `[data-dispatch-capacity][data-level]`, `[data-dispatch-refused]`. |
| `[data-dispatch-status]` | The live region. |

`token = encodeURIComponent(id)`.

## Limits

- No drag from the queue to the scheduler, and no preview block of `job.duration` while hovering an empty slot: both need a new public API of `sd-scheduler`. Placing uses the scheduler's create (click, tap, sweep, `Enter` at the grid cursor).
- The scheduler always has `option.create` (a new option would reload it). While no job is placed, an empty slot shows no create cursor, but a sweep can still draw the scheduler's grey "blocked" block until the pointer is released.
- The dashed pending block is the scheduler's and shows only for a placement on the grid. "Assign to…", "Try again" and `assign()` show the pending state in the band and the resource cell.
- A block accepted outside the grid (menu, retry, `assign()`) is shown through `reload()` of the scheduler and merged into that load once; a reload aborts a move waiting in the scheduler.
- `capacity` sees the events of the range on screen only (a day or a week).
- About 150 resources, as `sd-scheduler` (no row virtualisation). The client queue is meant for up to about 500 jobs; page larger queues with `option.queue`.
