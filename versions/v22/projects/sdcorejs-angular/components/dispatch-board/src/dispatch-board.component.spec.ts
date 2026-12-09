import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, signal } from '@angular/core';
import { TestBed, discardPeriodicTasks, fakeAsync, flushMicrotasks } from '@angular/core/testing';
import type { SdSchedulerResource } from '@sdcorejs/angular/components/scheduler';
import { SdConfirmService } from '@sdcorejs/angular/services/confirm';
import { FakeResizeObserver, configureScheduleTesting, press, q, qa, text } from '../../../testing/schedule-testing';
import { SdDispatchBoard } from './dispatch-board.component';
import {
  SdDispatchEventTemplateDirective,
  SdDispatchJobTemplateDirective,
  SdDispatchResourceTemplateDirective,
} from './dispatch-board.templates';
import {
  banner,
  baseOption,
  card,
  createOn,
  label,
  liveRegions,
  main,
  orders,
  renderBoard,
  resourceCell,
  status,
  tonnes,
  trips,
  trucks,
  type Option,
  type Truck,
} from './dispatch-board.testing';

const run = (body: () => void): (() => void) =>
  fakeAsync(() => {
    body();
    discardPeriodicTasks();
  });

describe('sd-dispatch-board · component', () => {
  afterEach(() => TestBed.resetTestingModule());

  it(
    'renders the region, the queue as a list of cards and the scheduler with its own autoId',
    run(() => {
      const rendered = renderBoard();
      const root = q(rendered.host, '.sd-dispatch-board')!;
      expect(root.getAttribute('role')).toBe('region');
      expect(root.getAttribute('aria-label')).toBe('Bảng điều phối');
      expect(root.getAttribute('data-autoid')).toBe('components-dispatch-board-test');
      const list = q(rendered.host, 'ul.sd-dispatch-board__jobs')!;
      expect(document.getElementById(list.getAttribute('aria-labelledby')!)?.textContent?.trim()).toBe('Chưa phân công');
      expect(list.getAttribute('role')).withContext('a list, not a listbox (nested-interactive)').toBeNull();
      expect(qa(list, ':scope > li > article').length).toBe(4);
      expect(card(rendered.host, 'job-1')!.getAttribute('data-autoid')).toBe('components-dispatch-board-test-job-job-1');
      expect(text(q(card(rendered.host, 'job-1')!, '.sd-dispatch-board__job-title'))).toBe('Đơn 101');
      expect(qa(card(rendered.host, 'job-1')!, 'sd-badge').length).toBe(1);
      expect(q(rendered.host, '[data-autoid="components-scheduler-test-schedule"]')).not.toBeNull();
      expect(rendered.scheduler.views()).toEqual(['day', 'week']);
      expect(q(rendered.host, '[data-dispatch-menu]')).withContext('no suggest, no "Assign to…"').toBeNull();
      rendered.fixture.componentRef.setInput('ariaLabel', 'Điều phối xe');
      rendered.settle();
      expect(root.getAttribute('aria-label')).toBe('Điều phối xe');
    })
  );

  it(
    '[DSP-U-06] Space on a card starts placing: aria-pressed, status band, sdSelect and sdPlacementChange',
    run(() => {
      const rendered = renderBoard();
      const button = main(rendered.host, 'job-1')!;
      button.focus();
      const event = press(button, ' ');
      rendered.settle();
      expect(event.defaultPrevented).toBeTrue();
      expect(button.getAttribute('aria-pressed')).toBe('true');
      expect(card(rendered.host, 'job-1')!.hasAttribute('data-placing')).toBeTrue();
      const band = banner(rendered.host)!;
      expect(band.getAttribute('data-dispatch-banner')).toBe('placing');
      // The band is a plain note: the board's own live region is the only one that reads the sentence.
      expect(q(band, '[role="note"]')).withContext('sd-inform [live]="false"').not.toBeNull();
      expect(text(band)).toContain('Đang đặt Đơn 101.');
      expect(status(rendered.host)).toContain('Đang đặt Đơn 101');
      expect(liveRegions(rendered.host).filter(region => text(region).includes('Đang đặt Đơn 101')).length).toBe(1);
      expect(rendered.placements.map(job => job?.id ?? null)).toEqual(['job-1']);
      expect(rendered.selects).toEqual([{ kind: 'job', item: jasmine.objectContaining({ id: 'job-1' }) }]);
      expect(q(rendered.host, '.sd-dispatch-board')!.getAttribute('data-placing')).toBe('job-1');
      // Picking does not rebuild the scheduler's option (no reload).
      const option = rendered.scheduler.option();
      press(main(rendered.host, 'job-2')!, 'Enter');
      rendered.settle();
      expect(rendered.scheduler.option()).toBe(option);
      expect(rendered.placements.map(job => job?.id ?? null)).toEqual(['job-1', 'job-2']);
    })
  );

  it(
    '[DSP-U-07] Esc cancels placing, gives the focus back to the card and emits sdPlacementChange(null)',
    run(() => {
      // A document listener of the page added before the board (a dialog that closes on Esc) must see the key used.
      let seenByPage: boolean | null = null;
      const pageListener = (event: KeyboardEvent): void => {
        seenByPage = event.defaultPrevented;
      };
      document.addEventListener('keydown', pageListener);
      const rendered = renderBoard();
      const button = main(rendered.host, 'job-2')!;
      button.click();
      rendered.settle();
      // The focus is elsewhere in the board (the scheduler grid), as after moving to the grid.
      q<HTMLElement>(rendered.host, '[role="grid"]')!.focus();
      const event = press(q(rendered.host, '[role="grid"]')!, 'Escape');
      rendered.settle();
      document.removeEventListener('keydown', pageListener);
      expect(event.defaultPrevented).toBeTrue();
      expect(seenByPage).withContext('the board handles Esc before the document').toBeTrue();
      expect(button.getAttribute('aria-pressed')).toBe('false');
      expect(banner(rendered.host)).toBeNull();
      expect(document.activeElement).toBe(button);
      expect(rendered.placements.map(job => job?.id ?? null)).toEqual(['job-2', null]);
      expect(status(rendered.host)).toBe('Đã huỷ đặt Đơn 102');
      // Clicking the placed card again also cancels.
      button.click();
      rendered.settle();
      button.click();
      rendered.settle();
      expect(rendered.placements.map(job => job?.id ?? null)).toEqual(['job-2', null, 'job-2', null]);
      // Esc with the focus on the page body cancels too; outside the board it does not.
      button.click();
      rendered.settle();
      button.blur();
      press(document.body, 'Escape');
      rendered.settle();
      expect(rendered.placements.at(-1)).toBeNull();
      button.click();
      rendered.settle();
      const outside = document.createElement('button');
      document.body.appendChild(outside);
      press(outside, 'Escape');
      rendered.settle();
      expect(rendered.placements.at(-1)?.id).toBe('job-2');
      outside.remove();
    })
  );

  it(
    '[DSP-U-07] place() starts and stops placing; disabled and readonly end it',
    run(() => {
      const rendered = renderBoard();
      expect(rendered.board.place('job-4')).toBeTrue();
      rendered.settle();
      expect(main(rendered.host, 'job-4')!.getAttribute('aria-pressed')).toBe('true');
      expect(rendered.board.place(null)).toBeTrue();
      expect(rendered.board.place(null)).toBeFalse();
      expect(rendered.board.place('unknown')).toBeFalse();
      rendered.board.place('job-1');
      rendered.settle();
      rendered.fixture.componentRef.setInput('readonly', true);
      rendered.settle();
      expect(rendered.placements.at(-1)).toBeNull();
      expect(rendered.board.place('job-1')).toBeFalse();
      expect(main(rendered.host, 'job-1')!.getAttribute('aria-disabled')).toBe('true');
      rendered.fixture.componentRef.setInput('readonly', false);
      rendered.fixture.componentRef.setInput('disabled', true);
      rendered.settle();
      expect(main(rendered.host, 'job-1')!.disabled).toBeTrue();
      expect(rendered.scheduler.disabled()).toBeTrue();
    })
  );

  it(
    '[DSP-U-07] a placed job that leaves the queue ends the placement',
    run(() => {
      const rendered = renderBoard();
      rendered.board.place('job-2');
      rendered.settle();
      rendered.fixture.componentRef.setInput(
        'queue',
        orders(4).filter(job => job.id !== 'job-2')
      );
      rendered.settle();
      expect(rendered.placements.map(job => job?.id ?? null)).toEqual(['job-2', null]);
      expect(banner(rendered.host)).toBeNull();
    })
  );

  it(
    '[DSP-U-16] [DSP-U-17] shows the load as text and bar, with the level, and recomputes it after an assignment',
    run(() => {
      const option = baseOption({
        capacity: tonnes,
        onAssign: (job, slot) => ({
          id: `new-${job.id}`,
          title: job.title,
          resourceId: slot.resourceId,
          start: slot.start,
          end: slot.end,
          data: job.data,
        }),
      });
      const rendered = renderBoard({ option });
      const a = q(resourceCell(rendered.host, 'truck-a')!, '[data-dispatch-capacity]')!;
      expect(text(a)).toBe('1,8/2,5 tấn');
      expect(a.getAttribute('data-level')).toBe('normal');
      expect(q<HTMLElement>(a, '.sd-dispatch-board__capacity-fill')!.style.inlineSize).toBe('72%');
      const b = q(resourceCell(rendered.host, 'truck-b')!, '[data-dispatch-capacity]')!;
      expect(text(b)).toBe('0/1 tấn · Trống cả ngày');
      expect(b.getAttribute('data-level')).toBe('idle');
      // Assign 0,4 t to truck A: 2,2/2,5 = 88 %, then 2 t more: over capacity.
      rendered.board.place('job-2');
      rendered.settle();
      createOn(rendered, 'truck-a', '2026/11/09 10:00:00', '2026/11/09 10:30:00');
      rendered.settle();
      expect(text(q(resourceCell(rendered.host, 'truck-a')!, '[data-dispatch-capacity]'))).toBe('2,2/2,5 tấn');
      rendered.board.place('job-4');
      rendered.settle();
      createOn(rendered, 'truck-a', '2026/11/09 15:00:00', '2026/11/09 15:30:00');
      rendered.settle();
      const over = q(resourceCell(rendered.host, 'truck-a')!, '[data-dispatch-capacity]')!;
      expect(text(over)).toBe('4,2/2,5 tấn · Vượt tải');
      expect(over.getAttribute('data-level')).toBe('over');
      expect(q<HTMLElement>(over, '.sd-dispatch-board__capacity-fill')!.style.inlineSize).toBe('100%');
    })
  );

  it(
    '[DSP-U-17] recomputes the load after a move of the scheduler and shows "Near capacity" from 90 %',
    run(() => {
      const option = baseOption({ capacity: tonnes, move: { onMove: () => true } });
      const rendered = renderBoard({ option });
      const event = trips()[1];
      void rendered.scheduler.move(event.id, { start: event.start, end: event.end, resourceId: 'truck-b' });
      rendered.settle();
      const b = q(resourceCell(rendered.host, 'truck-b')!, '[data-dispatch-capacity]')!;
      expect(text(b)).toBe('0,8/1 tấn');
      expect(text(q(resourceCell(rendered.host, 'truck-a')!, '[data-dispatch-capacity]'))).toBe('1/2,5 tấn');
      rendered.fixture.componentRef.setInput(
        'resources',
        trucks().map(truck => (truck.id === 'truck-b' ? { ...truck, data: { payload: 0.85 } } : truck))
      );
      rendered.settle();
      expect(text(q(resourceCell(rendered.host, 'truck-b')!, '[data-dispatch-capacity]'))).toBe('0,8/0,85 tấn · Gần đầy tải');
    })
  );

  it(
    '[DSP-U-18] hideCapacity hides the bars; a null or invalid capacity hides one bar',
    run(() => {
      const capacity = jasmine
        .createSpy('capacity')
        .and.callFake((resource: SdSchedulerResource<Truck>) =>
          resource.id === 'truck-b' ? null : resource.id === 'truck-c' ? { used: 1, max: 0 } : { used: 1, max: 2 }
        );
      const rendered = renderBoard({ option: baseOption({ capacity }) });
      expect(q(resourceCell(rendered.host, 'truck-a')!, '[data-dispatch-capacity]')).not.toBeNull();
      expect(q(resourceCell(rendered.host, 'truck-b')!, '[data-dispatch-capacity]')).toBeNull();
      expect(q(resourceCell(rendered.host, 'truck-c')!, '[data-dispatch-capacity]')).toBeNull();
      capacity.calls.reset();
      rendered.fixture.componentRef.setInput('hideCapacity', true);
      rendered.settle();
      expect(qa(rendered.host, '[data-dispatch-capacity]').length).toBe(0);
      expect(capacity).not.toHaveBeenCalled();
    })
  );

  it(
    '[DSP-U-14] keeps the default resource cell: icon, title and description',
    run(() => {
      const rendered = renderBoard();
      const cell = resourceCell(rendered.host, 'truck-a')!;
      expect(text(q(cell, '.sd-dispatch-board__resource-title'))).toBe('Xe A-01');
      expect(text(q(cell, '.sd-dispatch-board__resource-description'))).toBe('2,5 tấn');
      expect(q(cell, 'sd-icon')).not.toBeNull();
    })
  );

  it(
    '[DSP-E-04] under 900px the queue is a collapsible panel with "Queue ({count})"',
    run(() => {
      const restore = FakeResizeObserver.install();
      try {
        const rendered = renderBoard({}, { width: 820, height: 640 });
        expect(q(rendered.host, '.sd-dispatch-board')!.hasAttribute('data-compact')).toBeTrue();
        const toggle = q<HTMLButtonElement>(rendered.host, '[data-dispatch-queue-toggle]')!;
        expect(label(toggle)).toBe('Hàng chờ (4)');
        expect(toggle.getAttribute('data-autoid')).toBe('components-dispatch-board-test-queue-toggle');
        expect(toggle.getAttribute('aria-expanded')).toBe('false');
        const panel = document.getElementById(toggle.getAttribute('aria-controls')!)!;
        expect(panel.hidden).toBeTrue();
        toggle.click();
        rendered.settle();
        expect(toggle.getAttribute('aria-expanded')).toBe('true');
        expect(panel.hidden).toBeFalse();
        // Picking a job closes the panel so the scheduler is on screen; Esc gives the focus to the toggle.
        main(rendered.host, 'job-1')!.click();
        rendered.settle();
        expect(panel.hidden).toBeTrue();
        press(q(rendered.host, '.sd-dispatch-board')!, 'Escape');
        rendered.settle();
        expect(document.activeElement).toBe(toggle);
        // Wider again: two columns.
        FakeResizeObserver.trigger(1200);
        rendered.settle();
        expect(q(rendered.host, '[data-dispatch-queue-toggle]')).toBeNull();
        expect(panel.hidden).toBeFalse();
      } finally {
        restore();
      }
    })
  );

  it(
    'forwards sdSelect of the scheduler and its load errors',
    run(() => {
      const error = new Error('down');
      const rendered = renderBoard({
        option: baseOption({
          dataSource: {
            onLoad: () => {
              throw error;
            },
          },
        }),
      });
      expect(rendered.loadErrors).toEqual([{ source: 'schedule', error }]);
      rendered.fixture.componentRef.setInput('option', baseOption());
      rendered.settle();
      q<HTMLElement>(rendered.host, '[data-event-id="trip-1"]')!.click();
      rendered.settle();
      expect(rendered.selects).toEqual([{ kind: 'event', item: jasmine.objectContaining({ id: 'trip-1' }) }]);
    })
  );
});

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdDispatchBoard, SdDispatchJobTemplateDirective, SdDispatchEventTemplateDirective, SdDispatchResourceTemplateDirective],
  template: `
    <sd-dispatch-board
      style="display: block; width: 1200px; height: 600px"
      [resources]="resources"
      [option]="option"
      [queue]="queue()"
      date="2026/11/09">
      <ng-template [sdDispatchJobTemplate]="option" let-job let-placing="placing">
        <span class="custom-job">{{ job.title }} · {{ job.data?.weight }} t{{ placing ? ' · placing' : '' }}</span>
      </ng-template>
      <ng-template sdDispatchEventTemplate let-event>
        <span class="custom-event">{{ event.title }}!</span>
      </ng-template>
      <ng-template sdDispatchResourceTemplate let-resource let-compact="compact">
        <span class="custom-resource">{{ resource.title }} ({{ resource.data?.payload }} t)</span>
      </ng-template>
    </sd-dispatch-board>
  `,
})
class TemplatedHost {
  readonly resources = trucks();
  readonly queue = signal(orders());
  readonly option: Option = baseOption({ capacity: tonnes });
}

describe('sd-dispatch-board · templates', () => {
  afterEach(() => TestBed.resetTestingModule());

  it(
    'forwards the job, event and resource templates; the capacity bar is still added',
    run(() => {
      configureScheduleTesting({ providers: [{ provide: SdConfirmService, useValue: { confirm: () => Promise.resolve() } }] });
      const fixture = TestBed.createComponent(TemplatedHost);
      fixture.detectChanges();
      flushMicrotasks();
      fixture.detectChanges();
      const host = fixture.nativeElement as HTMLElement;
      expect(text(q(card(host, 'job-1')!, '.custom-job'))).toBe('Đơn 101 · 1.2 t');
      expect(q(card(host, 'job-1')!, '.sd-dispatch-board__job-title')).toBeNull();
      expect(label(q(card(host, 'job-3')!, '[data-dispatch-locked]')))
        .withContext('"Locked" stays with a template')
        .toBe('Đã khoá');
      main(host, 'job-1')!.click();
      fixture.detectChanges();
      expect(text(q(card(host, 'job-1')!, '.custom-job'))).toBe('Đơn 101 · 1.2 t · placing');
      expect(text(q(host, '[data-event-id="trip-1"] .custom-event'))).toBe('Chuyến 1!');
      const cell = resourceCell(host, 'truck-a')!;
      expect(text(q(cell, '.custom-resource'))).toBe('Xe A-01 (2.5 t)');
      expect(q(cell, '[data-dispatch-capacity]')).not.toBeNull();
      expect(q<HTMLElement>(host, '.sd-dispatch-board')!.getAttribute('data-placing')).toBe('job-1');
    })
  );
});
