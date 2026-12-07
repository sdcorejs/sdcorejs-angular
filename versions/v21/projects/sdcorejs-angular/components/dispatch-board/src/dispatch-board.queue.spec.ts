import { TestBed, discardPeriodicTasks, fakeAsync, tick } from '@angular/core/testing';
import { deferred, q, qa, text, type Deferred } from '../../../testing/schedule-testing';
import type { SdDispatchQueueLoadArgs, SdDispatchQueueLoadResult } from './dispatch-board.model';
import { baseOption, card, jobIds, label, main, orders, renderBoard, status, type Cargo, type Job } from './dispatch-board.testing';

const run = (body: () => void): (() => void) =>
  fakeAsync(() => {
    body();
    discardPeriodicTasks();
  });

type Page = SdDispatchQueueLoadResult<Cargo>;

/** An `option.queue` whose `onLoad` records its arguments and answers with a deferred per call. */
function pagedQueue(pageSize = 2): {
  queue: { pageSize: number; onLoad: jasmine.Spy };
  calls: SdDispatchQueueLoadArgs[];
  pending: Deferred<Page>[];
} {
  const calls: SdDispatchQueueLoadArgs[] = [];
  const pending: Deferred<Page>[] = [];
  const onLoad = jasmine.createSpy('onLoad').and.callFake((args: SdDispatchQueueLoadArgs) => {
    calls.push(args);
    const next = deferred<Page>();
    pending.push(next);
    return next.promise;
  });
  return { queue: { pageSize, onLoad }, calls, pending };
}

describe('sd-dispatch-board · queue', () => {
  afterEach(() => TestBed.resetTestingModule());

  it(
    '[DSP-U-02] filters a client queue by keyword without a load',
    run(() => {
      const many: Job[] = orders(30);
      const rendered = renderBoard({ queue: many });
      expect(jobIds(rendered.host).length).toBe(30);
      expect(text(q(rendered.host, '[data-dispatch-count]'))).toBe('30');
      rendered.fixture.componentRef.setInput('keyword', 'kho bắc');
      rendered.settle();
      expect(jobIds(rendered.host)).toEqual(['job-1']);
      expect(text(q(rendered.host, '[data-dispatch-count]')))
        .withContext('shown / all')
        .toBe('1/30');
      rendered.fixture.componentRef.setInput('keyword', 'không có');
      rendered.settle();
      expect(q(rendered.host, '[data-dispatch-queue-state="no-results"]')).not.toBeNull();
      expect(text(q(rendered.host, '[data-dispatch-queue-state="no-results"]'))).toBe('Không có việc phù hợp');
      tick(400);
    })
  );

  it(
    '[DSP-U-02] the search box writes the keyword',
    run(() => {
      const rendered = renderBoard();
      const input = q<HTMLInputElement>(rendered.host, '.sd-dispatch-board__search input')!;
      expect(input.getAttribute('autocomplete')).withContext('a valid token (axe autocomplete-valid)').toBe('off');
      input.value = '102';
      input.dispatchEvent(new Event('input'));
      rendered.settle();
      expect(rendered.board.keyword()).toBe('102');
      expect(jobIds(rendered.host)).toEqual(['job-2']);
    })
  );

  it(
    '[DSP-U-03] loads pages by cursor, "Show more" appends, and the keyword reloads after 300ms',
    run(() => {
      const { queue, calls, pending } = pagedQueue(2);
      const rendered = renderBoard({ option: baseOption({ queue }) });
      expect(q(rendered.host, '[data-dispatch-queue-state="loading"]')).withContext('first page loading').not.toBeNull();
      expect(calls.length).toBe(1);
      expect([calls[0].cursor, calls[0].pageSize, calls[0].keyword]).toEqual([null, 2, '']);
      pending[0].resolve({ items: orders(2), nextCursor: 'page-2', total: 3 });
      rendered.settle();
      expect(jobIds(rendered.host)).toEqual(['job-1', 'job-2']);
      expect(text(q(rendered.host, '[data-dispatch-count]'))).toBe('3');
      const more = q<HTMLButtonElement>(rendered.host, '[data-dispatch-more]')!;
      expect(text(more)).toBe('Xem thêm 1');
      expect(more.getAttribute('data-autoid')).toBe('components-dispatch-board-test-queue-more');
      more.click();
      rendered.settle();
      expect(calls.length).toBe(2);
      expect(calls[1].cursor).toBe('page-2');
      pending[1].resolve({ items: [...orders(4).slice(1, 2), orders(4)[2]], nextCursor: null, total: 3 });
      rendered.settle();
      expect(jobIds(rendered.host)).withContext('the duplicate job-2 is left out').toEqual(['job-1', 'job-2', 'job-3']);
      expect(q(rendered.host, '[data-dispatch-more]')).toBeNull();

      // keyword: one load 300ms after the last change, from cursor null.
      rendered.fixture.componentRef.setInput('keyword', 'Kho');
      rendered.settle();
      tick(200);
      rendered.fixture.componentRef.setInput('keyword', 'Kho Bắc');
      rendered.settle();
      tick(299);
      expect(calls.length).toBe(2);
      tick(1);
      rendered.settle();
      expect(calls.length).toBe(3);
      expect([calls[2].cursor, calls[2].keyword]).toEqual([null, 'Kho Bắc']);
      expect(q(rendered.host, '.sd-dispatch-board__jobs')!.getAttribute('aria-busy')).withContext('the jobs stay, busy').toBe('true');
      pending[2].resolve({ items: [orders(1)[0]], nextCursor: null, total: 1 });
      rendered.settle();
      expect(jobIds(rendered.host)).toEqual(['job-1']);
      expect(q(rendered.host, '.sd-dispatch-board__jobs')!.hasAttribute('aria-busy')).toBeFalse();
      expect(rendered.loadErrors).toEqual([]);
    })
  );

  it(
    '[DSP-U-04] a failed first page shows the error with Retry and emits sdLoadError; Retry loads it again',
    run(() => {
      const { queue, calls, pending } = pagedQueue(2);
      const rendered = renderBoard({ option: baseOption({ queue }) });
      const error = new Error('offline');
      pending[0].reject(error);
      rendered.settle();
      const state = q(rendered.host, '[data-dispatch-queue-state="error"]')!;
      expect(state).not.toBeNull();
      expect(text(state)).toContain('Không tải được hàng chờ.');
      expect(rendered.loadErrors).toEqual([{ source: 'queue', error }]);
      expect(status(rendered.host)).toBe('Không tải được hàng chờ.');
      q<HTMLElement>(state, '[data-state-retry] button, button')!.click();
      rendered.settle();
      expect(calls.length).toBe(2);
      expect(calls[1].cursor).toBeNull();
      pending[1].resolve({ items: orders(2), nextCursor: 'p2' });
      rendered.settle();
      expect(jobIds(rendered.host)).toEqual(['job-1', 'job-2']);
      expect(text(q(rendered.host, '[data-dispatch-count]')))
        .withContext('no total: loaded count +')
        .toBe('2+');

      // A later page fails inline and Retry asks for the same cursor.
      q<HTMLButtonElement>(rendered.host, '[data-dispatch-more]')!.click();
      rendered.settle();
      pending[2].reject(new Error('timeout'));
      rendered.settle();
      expect(q(rendered.host, '[data-dispatch-more-error]')).not.toBeNull();
      expect(jobIds(rendered.host)).withContext('loaded jobs stay').toEqual(['job-1', 'job-2']);
      q<HTMLButtonElement>(rendered.host, '[data-dispatch-more-retry]')!.click();
      rendered.settle();
      expect(calls[3].cursor).toBe('p2');
      expect(rendered.loadErrors.length).toBe(2);
    })
  );

  it(
    '[DSP-U-04] an aborted load emits nothing; a late page is dropped',
    run(() => {
      const { queue, calls, pending } = pagedQueue(2);
      const rendered = renderBoard({ option: baseOption({ queue }) });
      rendered.fixture.componentRef.setInput('option', baseOption({ queue }));
      rendered.settle();
      expect(calls.length).toBe(2);
      expect(calls[0].signal.aborted).toBeTrue();
      pending[0].reject(new DOMException('aborted', 'AbortError'));
      pending[1].resolve({ items: orders(1), nextCursor: null });
      rendered.settle();
      expect(rendered.loadErrors).toEqual([]);
      expect(jobIds(rendered.host)).toEqual(['job-1']);
    })
  );

  it(
    '[DSP-U-04] an empty queue shows "Everything is assigned"',
    run(() => {
      const rendered = renderBoard({ queue: [] });
      const empty = q(rendered.host, '[data-dispatch-queue-state="empty"]')!;
      expect(text(empty)).toContain('Đã phân công hết');
      expect(text(empty)).toContain('Mọi việc trong hàng chờ đã được phân công.');
    })
  );

  it(
    '[DSP-U-05] a locked job shows "Locked", is aria-disabled and cannot be picked',
    run(() => {
      const rendered = renderBoard();
      const locked = main(rendered.host, 'job-3')!;
      expect(locked.getAttribute('aria-disabled')).toBe('true');
      expect(card(rendered.host, 'job-3')!.hasAttribute('data-locked')).toBeTrue();
      expect(label(q(card(rendered.host, 'job-3')!, '[data-dispatch-locked]'))).toBe('Đã khoá');
      locked.click();
      rendered.settle();
      expect(locked.getAttribute('aria-pressed')).toBe('false');
      expect(rendered.placements).toEqual([]);
      expect(rendered.board.place('job-3')).toBeFalse();
    })
  );

  it(
    'warns once in dev mode when `queue` and `option.queue` are both set, and drops invalid client jobs',
    run(() => {
      const warn = spyOn(console, 'warn');
      const { queue, pending } = pagedQueue(2);
      const rendered = renderBoard({ option: baseOption({ queue }), queue: [{ id: '', title: 'x' }, ...orders(1)] });
      pending[0].resolve({ items: [{ id: 'bad', title: ' ' } as Job, ...orders(1)], nextCursor: null });
      rendered.settle();
      expect(warn.calls.allArgs().filter(args => String(args[0]).includes('`queue` is ignored')).length).toBe(1);
      expect(warn.calls.allArgs().some(args => String(args[0]).includes('dropped a job'))).toBeTrue();
      expect(jobIds(rendered.host)).toEqual(['job-1']);
      rendered.fixture.componentRef.setInput('option', baseOption());
      rendered.settle();
      expect(jobIds(rendered.host)).withContext('the client queue, without the invalid job').toEqual(['job-1']);
      expect(qa(rendered.host, '[data-job-id]').length).toBe(1);
    })
  );
});
