import { sdDispatchPageSize, sdDispatchValidJob } from './dispatch-board-queue';
import {
  sdDispatchCapacityLevel,
  sdDispatchCapacityView,
  sdDispatchFilterJobs,
  sdDispatchFormatNumber,
  sdDispatchSlotEnd,
  sdDispatchTimeText,
  sdDispatchToken,
} from './dispatch-board.utils';

describe('sd-dispatch-board · utils', () => {
  it('[DSP-U-16] capacity level at 0, 89, 90, 100 and 101 %', () => {
    const level = (used: number): string | null => sdDispatchCapacityLevel({ used, max: 100 });
    expect([0, 89, 90, 100, 101].map(level)).toEqual(['idle', 'normal', 'near', 'near', 'over']);
    // Fractions that are not exact in floating point keep their level.
    expect(sdDispatchCapacityLevel({ used: 0.63, max: 0.7 })).toBe('near');
    expect(sdDispatchCapacityLevel({ used: 2.25, max: 2.5 })).toBe('near');
    expect(sdDispatchCapacityLevel({ used: 2.51, max: 2.5 })).toBe('over');
    expect(sdDispatchCapacityLevel({ used: -1, max: 2 })).toBe('idle');
  });

  it('[DSP-U-16] an invalid capacity has no level; the fill is clamped', () => {
    expect(sdDispatchCapacityView(null)).toBeNull();
    expect(sdDispatchCapacityView({ used: 1, max: 0 })).toBeNull();
    expect(sdDispatchCapacityView({ used: Number.NaN, max: 2 })).toBeNull();
    expect(sdDispatchCapacityView({ used: 1, max: Number.POSITIVE_INFINITY })).toBeNull();
    expect(sdDispatchCapacityView({ used: 3, max: 2 })).toEqual({ used: 3, max: 2, unit: '', level: 'over', ratio: 1.5, fill: 1 });
    expect(sdDispatchCapacityView({ used: 1, max: 4, unit: 't' })?.fill).toBe(0.25);
  });

  it('[DSP-U-08] a timed slot ends at start + duration on the wall clock', () => {
    const slot = { start: '2026/11/09 10:00:00', end: '2026/11/09 10:30:00', allDay: false };
    expect(sdDispatchSlotEnd(slot, 90)).toBe('2026/11/09 11:30:00');
    expect(sdDispatchSlotEnd({ ...slot, start: '2026/11/09 23:30:00' }, 60)).toBe('2026/11/10 00:30:00');
    // Without a duration, with an invalid one or all-day: the span the scheduler made.
    expect(sdDispatchSlotEnd(slot)).toBe(slot.end);
    expect(sdDispatchSlotEnd(slot, 0)).toBe(slot.end);
    expect(sdDispatchSlotEnd(slot, Number.NaN)).toBe(slot.end);
    expect(sdDispatchSlotEnd({ start: '2026/11/09', end: '2026/11/10', allDay: true }, 90)).toBe('2026/11/10');
    expect(sdDispatchSlotEnd({ start: 'later', end: 'x', allDay: false }, 90)).toBe('x');
  });

  it('[DSP-U-02] filters title and description by "contains", ignoring case, keeping the order', () => {
    const jobs = [
      { id: '1', title: 'Đơn Kho Bắc', description: 'Gấp' },
      { id: '2', title: 'Đơn 2', description: 'kho bắc · 2 tấn' },
      { id: '3', title: 'Đơn 3' },
    ];
    expect(sdDispatchFilterJobs(jobs, ' KHO BẮC ', 'vi-VN').map(job => job.id)).toEqual(['1', '2']);
    expect(sdDispatchFilterJobs(jobs, 'gấp').map(job => job.id)).toEqual(['1']);
    expect(sdDispatchFilterJobs(jobs, '   ')).toBe(jobs);
  });

  it('formats numbers in the locale with at most two decimals', () => {
    expect(sdDispatchFormatNumber(1.8, 'vi-VN')).toBe('1,8');
    expect(sdDispatchFormatNumber(2.5, 'en-US')).toBe('2.5');
    expect(sdDispatchFormatNumber(1 / 3, 'en-US')).toBe('0.33');
    expect(sdDispatchFormatNumber(1.5, 'not a locale ###')).toBe('1.5');
  });

  it('writes a span as a time range, across days, or as dates when all-day', () => {
    expect(sdDispatchTimeText('2026/11/09 10:00:00', '2026/11/09 11:30:00', false)).toBe('10:00–11:30');
    expect(sdDispatchTimeText('2026/11/09 22:00:00', '2026/11/10 01:00:00', false)).toBe('09/11 22:00–10/11 01:00');
    expect(sdDispatchTimeText('2026/11/09', '2026/11/09', true)).toBe('09/11');
    expect(sdDispatchTimeText('2026/11/09', '2026/11/10', true)).toBe('09/11–10/11');
    expect(sdDispatchTimeText('a', 'b', false)).toBe('a–b');
  });

  it('validates jobs, the page size and tokens', () => {
    expect(sdDispatchValidJob({ id: 'a', title: 'A' })).toBeTrue();
    expect(sdDispatchValidJob({ id: ' ', title: 'A' })).toBeFalse();
    expect(sdDispatchValidJob({ id: 'a', title: '' })).toBeFalse();
    expect(sdDispatchValidJob(null)).toBeFalse();
    expect(sdDispatchPageSize(undefined)).toBe(20);
    expect(sdDispatchPageSize({ pageSize: 0 })).toBe(20);
    expect(sdDispatchPageSize({ pageSize: 2.5 })).toBe(20);
    expect(sdDispatchPageSize({ pageSize: 5 })).toBe(5);
    expect(sdDispatchToken('VD 0141/a')).toBe('VD%200141%2Fa');
  });
});
