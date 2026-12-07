import type { SdDispatchCapacity, SdDispatchCapacityLevel, SdDispatchJob } from './dispatch-board.model';

// Pure helpers of sd-dispatch-board: capacity level, slot span, queue filter, texts. No Angular, no DOM.

/** Ratio from which a resource is near capacity. */
export const SD_DISPATCH_NEAR_RATIO = 0.9;

// why: a ratio like 0.63 / 0.7 is 0.8999999999999999 in floating point; the thresholds must not depend on it.
const EPSILON = 1e-9;

/** A capacity ready to draw: its level and the width of the bar in `[0, 1]`. `null` when the capacity is invalid. */
export interface SdDispatchCapacityView {
  readonly used: number;
  readonly max: number;
  readonly unit: string;
  readonly level: SdDispatchCapacityLevel;
  /** `used / max`, not clamped. */
  readonly ratio: number;
  /** Width of the fill, `[0, 1]`. */
  readonly fill: number;
}

/**
 * Level of a load: `idle` when nothing is used, `over` above 100 %, `near` from 90 % to 100 % (both included),
 * otherwise `normal`. `null` for a missing `max`, a `max` ≤ 0 or a number that is not finite.
 */
export function sdDispatchCapacityLevel(capacity: SdDispatchCapacity | null | undefined): SdDispatchCapacityLevel | null {
  return sdDispatchCapacityView(capacity)?.level ?? null;
}

/** See `sdDispatchCapacityLevel`; also returns the ratio and the fill of the bar. */
export function sdDispatchCapacityView(capacity: SdDispatchCapacity | null | undefined): SdDispatchCapacityView | null {
  if (!capacity) return null;
  const { used, max } = capacity;
  if (typeof used !== 'number' || typeof max !== 'number' || !Number.isFinite(used) || !Number.isFinite(max) || max <= 0) return null;
  const ratio = used / max;
  const level: SdDispatchCapacityLevel =
    used <= 0 ? 'idle' : ratio > 1 + EPSILON ? 'over' : ratio >= SD_DISPATCH_NEAR_RATIO - EPSILON ? 'near' : 'normal';
  return { used, max, unit: capacity.unit ?? '', level, ratio, fill: Math.min(1, Math.max(0, ratio)) };
}

/** Number of a capacity in the locale, at most two decimals: `1,8` in `vi-VN`. */
export function sdDispatchFormatNumber(value: number, locale: string): string {
  try {
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value);
  } catch {
    return String(Math.round(value * 100) / 100);
  }
}

/**
 * Jobs whose `title` or `description` contains `keyword`, ignoring case in `locale`. An empty or blank keyword keeps
 * every job; the order stays.
 */
export function sdDispatchFilterJobs<J>(jobs: readonly SdDispatchJob<J>[], keyword: string, locale?: string): readonly SdDispatchJob<J>[] {
  const needle = keyword.trim().toLocaleLowerCase(locale);
  if (!needle) return jobs;
  return jobs.filter(job => `${job.title}\n${job.description ?? ''}`.toLocaleLowerCase(locale).includes(needle));
}

const TIMED = /^(\d{4})\/(\d{2})\/(\d{2}) (\d{2}):(\d{2})(?::(\d{2}))?$/;
const DATE = /^(\d{4})\/(\d{2})\/(\d{2})$/;
const pad = (value: number): string => String(value).padStart(2, '0');

/** Local carrier `Date` of `'yyyy/MM/dd HH:mm[:ss]'` or `'yyyy/MM/dd'`; `null` for anything else. */
export function sdDispatchParseWallClock(value: string): Date | null {
  const timed = TIMED.exec(value);
  if (timed) {
    const [, y, mo, d, h, mi, s] = timed;
    return new Date(+y, +mo - 1, +d, +h, +mi, s ? +s : 0, 0);
  }
  const date = DATE.exec(value);
  return date ? new Date(+date[1], +date[2] - 1, +date[3]) : null;
}

/** `'yyyy/MM/dd HH:mm:ss'` of a carrier `Date`. */
export function sdDispatchFormatWallClock(value: Date): string {
  return (
    `${value.getFullYear()}/${pad(value.getMonth() + 1)}/${pad(value.getDate())} ` +
    `${pad(value.getHours())}:${pad(value.getMinutes())}:${pad(value.getSeconds())}`
  );
}

/**
 * End of a placement: `start + duration` minutes on the wall clock for a timed slot with a positive duration,
 * otherwise `end` (the span the scheduler made). All-day slots keep their span.
 */
export function sdDispatchSlotEnd(
  slot: { readonly start: string; readonly end: string; readonly allDay: boolean },
  duration?: number
): string {
  if (slot.allDay || typeof duration !== 'number' || !Number.isFinite(duration) || duration <= 0) return slot.end;
  const start = sdDispatchParseWallClock(slot.start);
  if (!start || !TIMED.test(slot.start)) return slot.end;
  const end = new Date(start.getTime());
  end.setMinutes(end.getMinutes() + Math.round(duration));
  return sdDispatchFormatWallClock(end);
}

/**
 * Short text of a span: `10:00–11:30` on one day, `09/11 22:00–10/11 01:00` across days, `09/11` or `09/11–10/11`
 * when all-day. Values that do not parse are returned as they are.
 */
export function sdDispatchTimeText(start: string, end: string, allDay: boolean): string {
  const from = sdDispatchParseWallClock(start);
  const to = sdDispatchParseWallClock(end);
  if (!from || !to) return `${start}–${end}`;
  const day = (value: Date): string => `${pad(value.getDate())}/${pad(value.getMonth() + 1)}`;
  const time = (value: Date): string => `${pad(value.getHours())}:${pad(value.getMinutes())}`;
  if (allDay || (!TIMED.test(start) && !TIMED.test(end))) return day(from) === day(to) ? day(from) : `${day(from)}–${day(to)}`;
  const sameDay = from.getFullYear() === to.getFullYear() && day(from) === day(to);
  return sameDay ? `${time(from)}–${time(to)}` : `${day(from)} ${time(from)}–${day(to)} ${time(to)}`;
}

/** Token of an id in `data-autoid` and data attributes. */
export function sdDispatchToken(id: string): string {
  return encodeURIComponent(id);
}
