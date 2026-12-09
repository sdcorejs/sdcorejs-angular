import { TestBed, discardPeriodicTasks, fakeAsync } from '@angular/core/testing';
import type { SdSchedulerEvent } from '@sdcorejs/angular/components/scheduler';
import { deferred, press, q, qa, text } from '../../../testing/schedule-testing';
import type { SdDispatchAssignResult, SdDispatchSlot } from './dispatch-board.model';
import {
  banner,
  baseOption,
  card,
  createOn,
  failure,
  jobIds,
  label,
  liveRegions,
  main,
  renderBoard,
  resourceCell,
  status,
  type Cargo,
  type Job,
  type Option,
  type Rendered,
} from './dispatch-board.testing';

const run = (body: () => void): (() => void) =>
  fakeAsync(() => {
    body();
    discardPeriodicTasks();
  });

const eventFor = (job: Job, slot: SdDispatchSlot): SdSchedulerEvent<Cargo> => ({
  id: `trip-${job.id}`,
  title: job.title,
  resourceId: slot.resourceId,
  start: slot.start,
  end: slot.end,
  data: job.data,
});

function withAssign(
  onAssign: Option['onAssign'],
  extra: Partial<Option> = {},
  inputs: Record<string, unknown> = {}
): Rendered & { onAssign: jasmine.Spy } {
  const spy = jasmine.createSpy('onAssign').and.callFake(onAssign);
  const rendered = renderBoard({ option: baseOption({ ...extra, onAssign: spy }), ...inputs });
  return { ...rendered, onAssign: spy };
}

/** Moves the scheduler's grid cursor to the first row and presses Enter (a create at 08:00 for 30 minutes). */
function enterOnGrid(rendered: Rendered): void {
  const grid = q<HTMLElement>(rendered.host, '[role="grid"]')!;
  grid.focus();
  rendered.settle();
  press(grid, 'Enter');
  rendered.settle();
}

describe('sd-dispatch-board · assign', () => {
  afterEach(() => TestBed.resetTestingModule());

  it(
    '[DSP-U-08] a placement calls onAssign once with end = start + duration',
    run(() => {
      const rendered = withAssign((job, slot) => eventFor(job, slot));
      rendered.board.place('job-1');
      rendered.settle();
      const { allowed } = createOn(rendered, 'truck-a', '2026/11/09 10:00:00', '2026/11/09 10:30:00');
      rendered.settle();
      expect(allowed).toBeTrue();
      expect(rendered.onAssign).toHaveBeenCalledTimes(1);
      const [job, slot, signal] = rendered.onAssign.calls.mostRecent().args as [Job, SdDispatchSlot, AbortSignal];
      expect(job.id).toBe('job-1');
      expect(slot).toEqual({ resourceId: 'truck-a', start: '2026/11/09 10:00:00', end: '2026/11/09 11:30:00', allDay: false });
      expect(signal.aborted).toBeFalse();
    })
  );

  it(
    '[DSP-U-08] Enter on the scheduler grid places the job through the scheduler create, all-day spans kept',
    run(() => {
      const rendered = withAssign((job, slot) => eventFor(job, slot));
      rendered.board.place('job-1');
      rendered.settle();
      enterOnGrid(rendered);
      expect(rendered.onAssign).toHaveBeenCalledTimes(1);
      expect(rendered.onAssign.calls.mostRecent().args[1]).toEqual({
        resourceId: 'truck-a',
        start: '2026/11/09 08:00:00',
        end: '2026/11/09 09:30:00',
        allDay: false,
      });
      expect(q(rendered.host, '[data-event-id="trip-job-1"]')).withContext('the returned event is inserted').not.toBeNull();
      // Week view: an all-day slot keeps the span the scheduler made.
      rendered.board.place('job-2');
      rendered.settle();
      createOn(rendered, 'truck-b', '2026/11/10', '2026/11/10', true);
      rendered.settle();
      expect(rendered.onAssign.calls.mostRecent().args[1]).toEqual({
        resourceId: 'truck-b',
        start: '2026/11/10',
        end: '2026/11/10',
        allDay: true,
      });
    })
  );

  it(
    '[DSP-U-09] while onAssign waits: the dashed block, the pending band, and no other placement',
    run(() => {
      const waiting = deferred<SdDispatchAssignResult<Cargo>>();
      const rendered = withAssign(() => waiting.promise);
      rendered.board.place('job-1');
      rendered.settle();
      enterOnGrid(rendered);
      expect(q(rendered.host, '[data-create-ghost][data-pending]')).withContext("the scheduler's dashed block").not.toBeNull();
      expect(banner(rendered.host)!.getAttribute('data-dispatch-banner')).toBe('pending');
      expect(text(banner(rendered.host))).toContain('Đang gán Đơn 101 cho Xe A-01…');
      expect(status(rendered.host)).toBe('Đang gán Đơn 101 cho Xe A-01…');
      expect(liveRegions(rendered.host).filter(region => text(region).includes('Đang gán Đơn 101')).length).toBe(1);
      expect(resourceCell(rendered.host, 'truck-a')!.hasAttribute('data-pending')).toBeTrue();
      // Another job cannot be picked or placed.
      main(rendered.host, 'job-2')!.click();
      press(main(rendered.host, 'job-2')!, 'Enter');
      rendered.settle();
      expect(rendered.placements.map(job => job?.id ?? null)).toEqual(['job-1']);
      expect(rendered.board.place('job-2')).toBeFalse();
      let second: boolean | undefined;
      void rendered.board
        .assign('job-2', { resourceId: 'truck-b', start: '2026/11/09 12:00:00', end: '2026/11/09 13:00:00', allDay: false })
        .then(value => (second = value));
      rendered.settle();
      expect(second).toBeFalse();
      expect(createOn(rendered, 'truck-c', '2026/11/09 12:00:00', '2026/11/09 12:30:00').allowed).toBeFalse();
      expect(rendered.onAssign).toHaveBeenCalledTimes(1);
      expect(main(rendered.host, 'job-2')!.getAttribute('aria-disabled')).toBe('true');
      waiting.resolve(true);
      rendered.settle();
      expect(q(rendered.host, '[data-create-ghost]')).toBeNull();
    })
  );

  it(
    '[DSP-U-10] an accepted event: the job leaves the queue, sdAssigned, the announcement, the next card is focused',
    run(() => {
      const rendered = withAssign((job, slot) => eventFor(job, slot));
      main(rendered.host, 'job-1')!.focus();
      main(rendered.host, 'job-1')!.click();
      rendered.settle();
      enterOnGrid(rendered);
      expect(jobIds(rendered.host)).toEqual(['job-2', 'job-3', 'job-4']);
      expect(rendered.assigned).toEqual([
        { job: jasmine.objectContaining({ id: 'job-1' }), resourceId: 'truck-a', start: '2026/11/09 08:00:00', end: '2026/11/09 09:30:00' },
      ]);
      expect(status(rendered.host)).toBe('Đã gán Đơn 101 cho Xe A-01, 08:00–09:30');
      expect(rendered.placements.map(job => job?.id ?? null)).toEqual(['job-1', null]);
      expect(banner(rendered.host)).toBeNull();
      expect(document.activeElement).toBe(main(rendered.host, 'job-2'));
      expect(main(rendered.host, 'job-2')!.getAttribute('tabindex')).toBe('0');
      expect(text(q(rendered.host, '[data-dispatch-count]'))).toBe('3');
    })
  );

  it(
    '[DSP-U-10] true or nothing reloads the scheduler; a returned event outside the grid is shown through one load',
    run(() => {
      const onLoad = jasmine.createSpy('onLoad').and.returnValue([]);
      const rendered = withAssign(() => undefined, { dataSource: { onLoad } });
      const loads = onLoad.calls.count();
      rendered.board.place('job-2');
      rendered.settle();
      createOn(rendered, 'truck-b', '2026/11/09 10:00:00', '2026/11/09 10:30:00');
      rendered.settle();
      expect(onLoad.calls.count())
        .withContext('void: one more load')
        .toBe(loads + 1);
      expect(rendered.assigned.length).toBe(1);

      // assign() with an event: merged into the next load once.
      rendered.onAssign.and.callFake((job: Job, slot: SdDispatchSlot) => eventFor(job, slot));
      let accepted: boolean | undefined;
      void rendered.board
        .assign('job-4', { resourceId: 'truck-c', start: '2026/11/09 14:00:00', end: '2026/11/09 14:30:00', allDay: false })
        .then(value => (accepted = value));
      rendered.settle();
      expect(accepted).toBeTrue();
      expect(q(rendered.host, '[data-event-id="trip-job-4"]')).not.toBeNull();
      rendered.board.reload();
      rendered.settle();
      expect(q(rendered.host, '[data-event-id="trip-job-4"]')).withContext('the backend is the source after that').toBeNull();
    })
  );

  it(
    '[DSP-U-11] false: sdAssignError rejected, the job stays, the error band; Try again calls onAssign with the same job and slot',
    run(() => {
      const rendered = withAssign(() => false);
      rendered.board.place('job-1');
      rendered.settle();
      createOn(rendered, 'truck-a', '2026/11/09 10:00:00', '2026/11/09 10:30:00');
      rendered.settle();
      const slot: SdDispatchSlot = { resourceId: 'truck-a', start: '2026/11/09 10:00:00', end: '2026/11/09 11:30:00', allDay: false };
      expect(rendered.assignErrors).toEqual([{ job: jasmine.objectContaining({ id: 'job-1' }), slot, reason: 'rejected' }]);
      expect(jobIds(rendered.host)).toContain('job-1');
      const band = failure(rendered.host)!;
      expect(text(band)).toContain('Không gán được Đơn 101. Việc đã trả về hàng chờ.');
      expect(q(band, '[role="note"]')).withContext('sd-inform [live]="false"').not.toBeNull();
      expect(status(rendered.host)).toBe('Không gán được Đơn 101. Việc đã trả về hàng chờ.');
      expect(liveRegions(rendered.host).filter(region => text(region).includes('Không gán được Đơn 101')).length).toBe(1);
      expect(rendered.placements.map(job => job?.id ?? null)).toEqual(['job-1', null]);
      const retry = q<HTMLButtonElement>(band, '[data-dispatch-retry]')!;
      expect(retry.getAttribute('data-autoid')).toBe('components-dispatch-board-test-retry');
      rendered.onAssign.and.callFake((job: Job, again: SdDispatchSlot) => eventFor(job, again));
      retry.click();
      rendered.settle();
      expect(rendered.onAssign).toHaveBeenCalledTimes(2);
      expect(rendered.onAssign.calls.mostRecent().args[0].id).toBe('job-1');
      expect(rendered.onAssign.calls.mostRecent().args[1]).toEqual(slot);
      expect(failure(rendered.host)).toBeNull();
      expect(jobIds(rendered.host)).not.toContain('job-1');
      expect(rendered.assigned.length).toBe(1);
    })
  );

  it(
    '[DSP-U-12] a throw: sdAssignError error; the scheduler shows no failure band of its own',
    run(() => {
      const error = new Error('conflict');
      const rendered = withAssign(() => Promise.reject(error));
      rendered.board.place('job-1');
      rendered.settle();
      enterOnGrid(rendered);
      expect(rendered.assignErrors).toEqual([jasmine.objectContaining({ reason: 'error', error })]);
      expect(q(rendered.host, '[data-band]')).toBeNull();
      expect(q(rendered.host, '[data-create-ghost]')).toBeNull();
      expect(failure(rendered.host)).not.toBeNull();
      // Closing the band hides it.
      q<HTMLButtonElement>(failure(rendered.host)!, '.c-inform-close')!.click();
      rendered.settle();
      expect(failure(rendered.host)).toBeNull();
    })
  );

  it(
    "[DSP-U-13] 'cancel': no error, no sdAssignError, the job stays and is still being placed",
    run(() => {
      const rendered = withAssign(() => 'cancel');
      rendered.board.place('job-1');
      rendered.settle();
      createOn(rendered, 'truck-a', '2026/11/09 10:00:00', '2026/11/09 10:30:00');
      rendered.settle();
      expect(rendered.assignErrors).toEqual([]);
      expect(failure(rendered.host)).toBeNull();
      expect(jobIds(rendered.host)).toContain('job-1');
      expect(main(rendered.host, 'job-1')!.getAttribute('aria-pressed')).toBe('true');
      expect(banner(rendered.host)!.getAttribute('data-dispatch-banner')).toBe('placing');
    })
  );

  it(
    '[DSP-U-14] assignable returns a reason: the row shows it, creatable is false, onAssign is not called',
    run(() => {
      const rendered = withAssign(() => true, {
        assignable: (job, truck) => ((job.data?.weight ?? 0) <= (truck.data?.payload ?? 0) ? true : 'Xe không đủ tải trọng'),
      });
      expect(q(rendered.host, '[data-dispatch-refused]')).withContext('nothing placed, nothing refused').toBeNull();
      rendered.board.place('job-1');
      rendered.settle();
      const refused = q(resourceCell(rendered.host, 'truck-b')!, '[data-dispatch-refused]')!;
      expect(label(refused)).toBe('Không nhận: Xe không đủ tải trọng');
      expect(q(resourceCell(rendered.host, 'truck-a')!, '[data-dispatch-refused]')).toBeNull();
      expect(createOn(rendered, 'truck-b', '2026/11/09 10:00:00', '2026/11/09 10:30:00').allowed).toBeFalse();
      let result: boolean | undefined;
      void rendered.board
        .assign('job-1', { resourceId: 'truck-b', start: '2026/11/09 10:00:00', end: '2026/11/09 11:00:00', allDay: false })
        .then(value => (result = value));
      rendered.settle();
      expect(result).toBeFalse();
      expect(rendered.onAssign).not.toHaveBeenCalled();
      expect(createOn(rendered, 'truck-a', '2026/11/09 10:00:00', '2026/11/09 10:30:00').allowed).toBeTrue();
    })
  );

  it(
    '[DSP-U-15] assignable returns false (or throws): refused without text',
    run(() => {
      const warn = spyOn(console, 'warn');
      const rendered = withAssign(() => true, {
        assignable: (_job, truck) => {
          if (truck.id === 'truck-c') throw new Error('boom');
          return truck.id !== 'truck-b';
        },
      });
      rendered.board.place('job-2');
      rendered.settle();
      const refused = q(resourceCell(rendered.host, 'truck-b')!, '[data-dispatch-refused]')!;
      expect(refused).not.toBeNull();
      expect(q(refused, '.sd-dispatch-board__refused-text')).toBeNull();
      expect(q(resourceCell(rendered.host, 'truck-c')!, '[data-dispatch-refused]')).not.toBeNull();
      expect(warn).toHaveBeenCalled();
      expect(createOn(rendered, 'truck-b', '2026/11/09 10:00:00', '2026/11/09 10:30:00').allowed).toBeFalse();
      expect(createOn(rendered, 'truck-c', '2026/11/09 10:00:00', '2026/11/09 10:30:00').allowed).toBeFalse();
      expect(rendered.onAssign).not.toHaveBeenCalled();
    })
  );

  it(
    '[DSP-U-08] without a job being placed, creatable is false and nothing is called',
    run(() => {
      const rendered = withAssign(() => true);
      expect(createOn(rendered, 'truck-a', '2026/11/09 10:00:00', '2026/11/09 10:30:00').allowed).toBeFalse();
      enterOnGrid(rendered);
      expect(rendered.onAssign).not.toHaveBeenCalled();
    })
  );

  it(
    'a new option aborts the waiting onAssign and drops its late result',
    run(() => {
      const waiting = deferred<SdDispatchAssignResult<Cargo>>();
      const rendered = withAssign(() => waiting.promise);
      rendered.board.place('job-1');
      rendered.settle();
      let result: boolean | undefined;
      void rendered.board
        .assign('job-1', { resourceId: 'truck-a', start: '2026/11/09 10:00:00', end: '2026/11/09 11:00:00', allDay: false })
        .then(value => (result = value));
      rendered.settle();
      const signal = rendered.onAssign.calls.mostRecent().args[2] as AbortSignal;
      rendered.fixture.componentRef.setInput('option', baseOption({ onAssign: rendered.onAssign }));
      rendered.settle();
      expect(signal.aborted).toBeTrue();
      expect(banner(rendered.host)!.getAttribute('data-dispatch-banner')).withContext('placing again, not pending').toBe('placing');
      waiting.resolve(true);
      rendered.settle();
      expect(result).toBeFalse();
      expect(rendered.assigned).toEqual([]);
      expect(jobIds(rendered.host)).toContain('job-1');
      // destroy aborts too: this onAssign never settles.
      rendered.onAssign.and.returnValue(new Promise<never>(() => undefined));
      void rendered.board.assign('job-2', {
        resourceId: 'truck-a',
        start: '2026/11/09 12:00:00',
        end: '2026/11/09 13:00:00',
        allDay: false,
      });
      rendered.settle();
      const second = rendered.onAssign.calls.mostRecent().args[2] as AbortSignal;
      rendered.fixture.destroy();
      expect(second.aborted).toBeTrue();
    })
  );

  it(
    'with option.queue an accepted job lowers the total by one',
    run(() => {
      const rendered = withAssign((job, slot) => eventFor(job, slot), {
        queue: {
          onLoad: () =>
            Promise.resolve({
              items: [
                { id: 'job-1', title: 'Đơn 101', duration: 30 },
                { id: 'job-2', title: 'Đơn 102' },
              ],
              nextCursor: null,
              total: 12,
            }),
        },
      });
      expect(text(q(rendered.host, '[data-dispatch-count]'))).toBe('12');
      rendered.board.place('job-1');
      rendered.settle();
      createOn(rendered, 'truck-a', '2026/11/09 10:00:00', '2026/11/09 10:30:00');
      rendered.settle();
      expect(text(q(rendered.host, '[data-dispatch-count]'))).toBe('11');
      expect(jobIds(rendered.host)).toEqual(['job-2']);
      expect(qa(rendered.host, '[data-job-id]').length).toBe(1);
      expect(card(rendered.host, 'job-1')).toBeNull();
    })
  );
});
