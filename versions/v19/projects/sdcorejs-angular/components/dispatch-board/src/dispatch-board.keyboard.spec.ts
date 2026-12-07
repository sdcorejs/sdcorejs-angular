import { TestBed, discardPeriodicTasks, fakeAsync } from '@angular/core/testing';
import { deferred, press, q, qa, text } from '../../../testing/schedule-testing';
import type { SdDispatchSlot, SdDispatchSuggestion, SdDispatchUnassignResult } from './dispatch-board.model';
import {
  baseOption,
  failure,
  jobIds,
  main,
  menuButton,
  renderBoard,
  status,
  tonnes,
  trips,
  type Cargo,
  type Job,
  type Rendered,
} from './dispatch-board.testing';

const run = (body: () => void): (() => void) =>
  fakeAsync(() => {
    body();
    discardPeriodicTasks();
  });

const menu = (): HTMLElement | null => document.querySelector<HTMLElement>('.sd-action-popover[role="menu"]');
const items = (): HTMLButtonElement[] => Array.from(document.querySelectorAll<HTMLButtonElement>('.sd-action-popover .sd-action-item'));
const tabStops = (rendered: Rendered): string[] =>
  qa(rendered.host, '[data-dispatch-job-main][tabindex="0"]').map(element =>
    decodeURIComponent(element.getAttribute('data-dispatch-job-main')!)
  );

const suggestions: readonly SdDispatchSuggestion[] = [
  { resourceId: 'truck-c', start: '2026/11/09 10:00:00', end: '2026/11/09 11:30:00', note: 'Đang rảnh' },
  { resourceId: 'truck-a', start: '2026/11/09 15:00:00', end: '2026/11/09 16:30:00' },
  { resourceId: 'truck-b', start: '2026/11/09 09:00:00', end: '2026/11/09 10:30:00' },
];

describe('sd-dispatch-board · keyboard and menu', () => {
  afterEach(() => TestBed.resetTestingModule());

  it(
    '[DSP-U-23] the queue is one Tab stop; ↓ End Home move the focus and the stop',
    run(() => {
      const rendered = renderBoard();
      expect(tabStops(rendered)).toEqual(['job-1']);
      const first = main(rendered.host, 'job-1')!;
      first.focus();
      press(first, 'ArrowDown');
      rendered.settle();
      expect(document.activeElement).toBe(main(rendered.host, 'job-2'));
      expect(tabStops(rendered)).toEqual(['job-2']);
      press(document.activeElement!, 'End');
      rendered.settle();
      expect(document.activeElement).toBe(main(rendered.host, 'job-4'));
      expect(tabStops(rendered)).toEqual(['job-4']);
      press(document.activeElement!, 'ArrowDown');
      rendered.settle();
      expect(document.activeElement).withContext('stays on the last card').toBe(main(rendered.host, 'job-4'));
      press(document.activeElement!, 'ArrowUp');
      rendered.settle();
      expect(document.activeElement).withContext('a locked card is reachable').toBe(main(rendered.host, 'job-3'));
      press(document.activeElement!, 'Home');
      rendered.settle();
      expect(document.activeElement).toBe(main(rendered.host, 'job-1'));
      expect(tabStops(rendered)).toEqual(['job-1']);
      // The menu buttons are out of the Tab order.
      expect(qa(rendered.host, '[data-dispatch-menu]').every(element => element.getAttribute('tabindex') === '-1')).toBeTrue();
    })
  );

  it(
    '[DSP-U-19] Shift+F10 opens "Assign to…" with the resource, its load and the time; an entry assigns that slot',
    run(() => {
      const suggest = jasmine.createSpy('suggest').and.returnValue(Promise.resolve(suggestions));
      const onAssign = jasmine.createSpy('onAssign').and.returnValue(true);
      const rendered = renderBoard({ option: baseOption({ suggest, onAssign, capacity: tonnes }) });
      const name = main(rendered.host, 'job-2')!;
      expect(name.getAttribute('aria-keyshortcuts')).toBe('Shift+F10');
      const trigger = menuButton(rendered.host, 'job-2')!;
      expect(trigger.getAttribute('data-autoid')).toBe('components-dispatch-board-test-job-menu-job-2');
      expect(trigger.getAttribute('aria-label')).toBe('Gán cho…');
      name.focus();
      const event = press(name, 'F10', { shift: true });
      rendered.settle();
      expect(event.defaultPrevented).toBeTrue();
      expect(suggest).toHaveBeenCalledTimes(1);
      expect((suggest.calls.mostRecent().args[0] as Job).id).toBe('job-2');
      expect(menu()).not.toBeNull();
      expect(menu()!.getAttribute('aria-label')).toBe('Gán cho…');
      expect(items().map(item => text(item))).toEqual([
        'Xe C-03 · 0/5 tấn (Trống cả ngày) · 10:00–11:30 · Đang rảnh',
        'Xe A-01 · 1,8/2,5 tấn · 15:00–16:30',
        'Xe B-02 · 0/1 tấn (Trống cả ngày) · 09:00–10:30',
      ]);
      expect(document.activeElement).withContext('the first entry takes the focus').toBe(items()[0]);
      expect(items()[1].getAttribute('data-autoid')).toBe('components-dispatch-board-test-job-job-2-suggestion-1');
      items()[1].click();
      rendered.settle();
      expect(menu()).toBeNull();
      expect(onAssign).toHaveBeenCalledTimes(1);
      expect(onAssign.calls.mostRecent().args[1]).toEqual({
        resourceId: 'truck-a',
        start: '2026/11/09 15:00:00',
        end: '2026/11/09 16:30:00',
        allDay: false,
      } satisfies SdDispatchSlot);
      expect(jobIds(rendered.host)).not.toContain('job-2');
      expect(status(rendered.host)).toBe('Đã gán Đơn 102 cho Xe A-01, 15:00–16:30');
    })
  );

  it(
    '[DSP-U-19] the Menu key and the "⋯" button open the menu; a refused resource is disabled with its reason; Esc gives the focus back to the card',
    run(() => {
      const suggest = jasmine.createSpy('suggest').and.returnValue(Promise.resolve(suggestions));
      const rendered = renderBoard({
        option: baseOption({ suggest, assignable: (_job, truck) => (truck.id === 'truck-b' ? 'Hết ca' : true) }),
      });
      const name = main(rendered.host, 'job-1')!;
      name.focus();
      press(name, 'ContextMenu');
      rendered.settle();
      expect(menu()).not.toBeNull();
      const refused = items()[2];
      expect(text(refused)).toContain('Không nhận: Hết ca');
      expect(refused.disabled).toBeTrue();
      press(document.activeElement!, 'Escape');
      rendered.settle();
      expect(menu()).toBeNull();
      expect(document.activeElement).toBe(name);
      menuButton(rendered.host, 'job-1')!.click();
      rendered.settle();
      expect(menu()).not.toBeNull();
      expect(suggest).toHaveBeenCalledTimes(2);
      // A locked job has no menu.
      expect(menuButton(rendered.host, 'job-3')!.disabled).toBeTrue();
    })
  );

  it(
    '[DSP-U-20] the menu shows loading, empty and error entries; without suggest there is no button',
    run(() => {
      const waiting = deferred<readonly SdDispatchSuggestion[]>();
      const suggest = jasmine.createSpy('suggest').and.returnValue(waiting.promise);
      const rendered = renderBoard({ option: baseOption({ suggest }) });
      const name = main(rendered.host, 'job-1')!;
      name.focus();
      press(name, 'F10', { shift: true });
      rendered.settle();
      expect(items().map(item => [text(item), item.disabled])).toEqual([['Đang tìm gợi ý…', true]]);
      expect(document.activeElement).withContext('no enabled entry: the menu').toBe(menu());
      waiting.resolve([]);
      rendered.settle();
      expect(items().map(item => [text(item), item.disabled])).toEqual([['Không có gợi ý', true]]);
      press(menu()!, 'Escape');
      rendered.settle();
      suggest.and.callFake(() => Promise.reject(new Error('down')));
      press(name, 'F10', { shift: true });
      rendered.settle();
      expect(items().map(item => [text(item), item.disabled])).toEqual([['Không tải được gợi ý', true]]);
      press(menu()!, 'Escape');
      rendered.settle();
      rendered.fixture.componentRef.setInput('option', baseOption());
      rendered.settle();
      expect(menuButton(rendered.host, 'job-1')).toBeNull();
      expect(name.getAttribute('aria-keyshortcuts')).toBeNull();
      press(name, 'F10', { shift: true });
      rendered.settle();
      expect(menu()).toBeNull();
    })
  );

  it(
    '[DSP-U-21] Delete on a block asks, then onUnassign; a returned job goes to the top of the queue',
    run(() => {
      const job: Job = { id: 'job-back', title: 'Đơn trả về', data: { weight: 1 } };
      let assigned = trips();
      const onUnassign = jasmine.createSpy('onUnassign').and.callFake((event: { id: string }) => {
        assigned = assigned.filter(trip => trip.id !== event.id);
        return Promise.resolve(job);
      });
      const rendered = renderBoard({ option: baseOption({ onUnassign, capacity: tonnes, dataSource: { onLoad: () => assigned } }) });
      const block = q<HTMLElement>(rendered.host, '[data-event-id="trip-1"]')!;
      block.focus();
      const event = press(block, 'Delete');
      rendered.settle();
      expect(event.defaultPrevented).toBeTrue();
      expect(rendered.confirm.confirm).toHaveBeenCalledOnceWith('Trả Chuyến 1 về hàng chờ?', { yesTitle: 'Trả về hàng chờ' });
      expect(onUnassign).toHaveBeenCalledTimes(1);
      expect(onUnassign.calls.mostRecent().args[0].id).toBe('trip-1');
      expect(jobIds(rendered.host)[0]).toBe('job-back');
      expect(rendered.unassigned).toEqual([{ event: jasmine.objectContaining({ id: 'trip-1' }), job }]);
      expect(status(rendered.host)).toBe('Đã trả Đơn trả về về hàng chờ');
      expect(text(q(rendered.host, '[data-dispatch-resource="truck-a"] [data-dispatch-capacity]')))
        .withContext('the load drops at once')
        .toBe('0,8/2,5 tấn');
    })
  );

  it(
    '[DSP-U-22] cancelling the confirmation calls nothing; unassign() resolves false',
    run(() => {
      const onUnassign = jasmine.createSpy('onUnassign').and.returnValue(true);
      const rendered = renderBoard({ option: baseOption({ onUnassign }) });
      rendered.confirm.confirm.and.callFake(() => Promise.reject('CANCEL'));
      const block = q<HTMLElement>(rendered.host, '[data-event-id="trip-2"]')!;
      block.focus();
      press(block, 'Delete');
      rendered.settle();
      let result: boolean | undefined;
      void rendered.board.unassign('trip-2').then(value => (result = value));
      rendered.settle();
      expect(rendered.confirm.confirm).toHaveBeenCalledTimes(2);
      expect(onUnassign).not.toHaveBeenCalled();
      expect(result).toBeFalse();
      expect(rendered.unassigned).toEqual([]);
      expect(q(rendered.host, '[data-event-id="trip-2"]')).not.toBeNull();
    })
  );

  it(
    '[DSP-U-21] unassign(): true reloads a data-source queue; false shows the error band; readonly does nothing',
    run(() => {
      const onUnassign = jasmine.createSpy('onUnassign').and.returnValue(true);
      const onLoad = jasmine.createSpy('onLoad').and.returnValue(Promise.resolve({ items: [], nextCursor: null, total: 0 }));
      const rendered = renderBoard({ option: baseOption({ onUnassign, queue: { onLoad } }) });
      expect(onLoad).toHaveBeenCalledTimes(1);
      let result: boolean | undefined;
      void rendered.board.unassign('trip-1').then(value => (result = value));
      rendered.settle();
      expect(result).toBeTrue();
      expect(onLoad).toHaveBeenCalledTimes(2);
      expect(rendered.unassigned).toEqual([{ event: jasmine.objectContaining({ id: 'trip-1' }) }]);
      onUnassign.and.returnValue(false);
      void rendered.board.unassign('trip-2').then(value => (result = value));
      rendered.settle();
      expect(result).toBeFalse();
      expect(text(failure(rendered.host))).toContain('Không trả được Chuyến 2 về hàng chờ.');
      expect(q(failure(rendered.host)!, '[data-dispatch-retry]')).toBeNull();
      rendered.fixture.componentRef.setInput('readonly', true);
      rendered.settle();
      void rendered.board.unassign('trip-2').then(value => (result = value));
      rendered.settle();
      expect(result).toBeFalse();
      expect(onUnassign).toHaveBeenCalledTimes(2);
      expect(unassignUnknown(rendered)).toBeFalse();
    })
  );

  it(
    "[DSP-U-21] 'cancel' and a pending return block other operations",
    run(() => {
      const waiting = deferred<SdDispatchUnassignResult<Cargo>>();
      const onUnassign = jasmine.createSpy('onUnassign').and.returnValue(waiting.promise);
      const rendered = renderBoard({ option: baseOption({ onUnassign }) });
      void rendered.board.unassign(trips()[0].id);
      rendered.settle();
      expect(rendered.board.place('job-1')).toBeFalse();
      waiting.resolve('cancel');
      rendered.settle();
      expect(rendered.unassigned).toEqual([]);
      expect(failure(rendered.host)).toBeNull();
      expect(rendered.board.place('job-1')).toBeTrue();
    })
  );
});

/** `unassign()` of an id that is not on screen resolves `false` without asking. */
function unassignUnknown(rendered: Rendered): boolean | undefined {
  let result: boolean | undefined;
  const calls = rendered.confirm.confirm.calls.count();
  void rendered.board.unassign('nope').then(value => (result = value));
  rendered.settle();
  return rendered.confirm.confirm.calls.count() === calls ? result : true;
}
