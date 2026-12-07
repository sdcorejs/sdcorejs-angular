import * as dispatch from '../index';
import type {
  SdDispatchAssignError,
  SdDispatchAssigned,
  SdDispatchCapacity,
  SdDispatchJob,
  SdDispatchJobTemplateContext,
  SdDispatchLoadError,
  SdDispatchOption,
  SdDispatchSelect,
  SdDispatchSlot,
  SdDispatchSuggestion,
  SdDispatchUnassigned,
} from '../index';
import type { SdSchedulerEvent, SdSchedulerOption } from '@sdcorejs/angular/components/scheduler';

describe('sd-dispatch-board entry point', () => {
  it('[DSP-U-01] exports the component, the template directives and the types, and nothing internal', () => {
    expect(typeof dispatch.SdDispatchBoard).toBe('function');
    for (const directive of [
      dispatch.SdDispatchJobTemplateDirective,
      dispatch.SdDispatchEventTemplateDirective,
      dispatch.SdDispatchResourceTemplateDirective,
    ]) {
      expect(typeof directive).toBe('function');
    }
    // Runtime exports: the component and the three directives only (the menu driver and the loader stay internal).
    expect(Object.keys(dispatch).sort()).toEqual([
      'SdDispatchBoard',
      'SdDispatchEventTemplateDirective',
      'SdDispatchJobTemplateDirective',
      'SdDispatchResourceTemplateDirective',
    ]);
    // The types compile together with the scheduler's: the data source is the scheduler's own.
    const event: SdSchedulerEvent<{ weight: number }> = {
      id: 'e',
      title: 'Trip',
      resourceId: 'r',
      start: '2026/11/09 09:00:00',
      end: '2026/11/09 10:00:00',
    };
    const job: SdDispatchJob<{ weight: number }> = { id: 'j', title: 'Job', duration: 30, badges: [{ label: 'Urgent', color: 'error' }] };
    const slot: SdDispatchSlot = { resourceId: 'r', start: '2026/11/09 09:00:00', end: '2026/11/09 09:30:00', allDay: false };
    const capacity: SdDispatchCapacity = { used: 1, max: 2, unit: 't' };
    const suggestion: SdDispatchSuggestion = { resourceId: 'r', start: slot.start, end: slot.end };
    const dataSource: SdSchedulerOption<{ weight: number }>['dataSource'] = { onLoad: () => [event] };
    const option: SdDispatchOption<{ weight: number }, { weight: number }> = {
      dataSource,
      capacity: () => capacity,
      suggest: async () => [suggestion],
      onAssign: () => event,
      onUnassign: () => job,
    };
    const select: SdDispatchSelect<{ weight: number }, { weight: number }>[] = [
      { kind: 'job', item: job },
      { kind: 'event', item: event },
    ];
    const assigned: SdDispatchAssigned = { job, ...slot };
    const error: SdDispatchAssignError = { job, slot, reason: 'rejected' };
    const unassigned: SdDispatchUnassigned = { event, job };
    const loadError: SdDispatchLoadError = { source: 'queue', error: new Error('x') };
    const context: SdDispatchJobTemplateContext = { $implicit: job, job, placing: false, compact: false };
    expect([option, select, assigned, error, unassigned, loadError, context].length).toBe(7);
  });
});
