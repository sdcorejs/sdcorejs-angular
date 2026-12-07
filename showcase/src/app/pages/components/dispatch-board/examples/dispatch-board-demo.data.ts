import type { SdDispatchCapacity, SdDispatchJob, SdDispatchSuggestion } from '@sdcorejs/angular/components/dispatch-board';
import type { SdSchedulerEvent, SdSchedulerResource } from '@sdcorejs/angular/components/scheduler';

// Sample data of the dispatch-board demos: fictional depots, vehicles and orders on Monday 09/11/2026.
// The callbacks only wait and answer; no request leaves the page.

export const DEMO_DAY = '2026/11/09';

export interface VehicleDto {
  /** Payload in tonnes. */
  readonly payload: number;
  /** The simulated server turns every assignment to this vehicle down. */
  readonly rejects?: boolean;
}

export interface OrderDto {
  /** Weight in tonnes. */
  readonly weight: number;
}

export type Vehicle = SdSchedulerResource<VehicleDto>;
export type Order = SdDispatchJob<OrderDto>;
/** A trip of the demo store: its times are always `YYYY/MM/DD HH:mm:ss` text. */
export type Trip = SdSchedulerEvent<OrderDto> & { readonly start: string; readonly end: string };

/** Waits `ms`; an abort rejects with the signal's reason, as a real request would. */
export const delay = (ms: number, signal?: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true }
    );
  });

export const at = (day: string, time: string): string => `${day} ${time}:00`;

const pad = (value: number): string => String(value).padStart(2, '0');

function toDate(value: SdSchedulerEvent['start']): Date {
  if (typeof value !== 'string') return new Date(value);
  const [date, time = '00:00:00'] = value.split(' ');
  const [year, month, day] = date.split('/').map(Number);
  const [hours, minutes] = time.split(':').map(Number);
  return new Date(year, month - 1, day, hours, minutes);
}

/** `YYYY/MM/DD HH:mm:ss` plus `minutes`, on the wall clock. */
export function addMinutes(value: string, minutes: number): string {
  const moment = toDate(value);
  moment.setMinutes(moment.getMinutes() + minutes);
  return `${moment.getFullYear()}/${pad(moment.getMonth() + 1)}/${pad(moment.getDate())} ${pad(moment.getHours())}:${pad(moment.getMinutes())}:00`;
}

/** Length of a trip in minutes, at least 30; 60 without an end. */
export function minutesBetween(start: SdSchedulerEvent['start'], end: SdSchedulerEvent['end']): number {
  if (end === null || end === undefined) return 60;
  return Math.max(30, Math.round((toDate(end).getTime() - toDate(start).getTime()) / 60000));
}

export function tonnes(value: number): string {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(value);
}

function vehicle(id: string, title: string, payload: number, group: string, rejects = false): Vehicle {
  return { id, title, description: `${tonnes(payload)} tấn`, icon: 'local_shipping', group, data: { payload, rejects } };
}

export function demoVehicles(): Vehicle[] {
  return [
    vehicle('a01', 'Xe A-01', 2.5, 'Kho Bắc'),
    vehicle('a02', 'Xe A-02', 1, 'Kho Bắc'),
    vehicle('a03', 'Xe A-03', 5, 'Kho Bắc'),
    vehicle('b01', 'Xe B-01', 2.5, 'Kho Nam'),
    vehicle('b02', 'Xe B-02', 1.5, 'Kho Nam'),
    vehicle('b09', 'Xe B-09', 3, 'Kho Nam', true),
  ];
}

function trip(id: string, title: string, resourceId: string, from: string, to: string, weight: number, day = DEMO_DAY): Trip {
  return { id, title, resourceId, start: at(day, from), end: at(day, to), data: { weight } };
}

export function demoTrips(): Trip[] {
  return [
    trip('trip-2101', 'Chuyến 2101', 'a01', '08:00', '09:30', 1),
    trip('trip-2102', 'Chuyến 2102', 'a01', '13:00', '14:30', 0.8),
    trip('trip-2103', 'Chuyến 2103', 'a02', '09:00', '10:00', 0.9),
    trip('trip-2104', 'Chuyến 2104', 'a03', '10:00', '12:00', 2),
    trip('trip-2105', 'Chuyến 2105', 'b01', '08:30', '10:00', 2.6),
    trip('trip-2106', 'Chuyến 2106', 'b02', '14:00', '15:00', 0.5),
  ];
}

function order(id: string, area: string, duration: number, weight: number, badges?: Order['badges']): Order {
  const time = duration % 60 === 0 ? `${duration / 60} giờ` : `${duration} phút`;
  return { id, title: `Đơn ${id.slice(2)}`, description: `${area} · ${tonnes(weight)} tấn · ${time}`, duration, badges, data: { weight } };
}

export function demoOrders(): Order[] {
  return [
    order('o-1041', 'Khu A', 90, 1.2, [{ label: 'Gấp', color: 'error' }]),
    order('o-1042', 'Khu C', 30, 0.4),
    order('o-1043', 'Khu B', 120, 2, [{ label: 'Cồng kềnh', color: 'warning' }]),
    order('o-1044', 'Khu A', 45, 0.6),
    order('o-1045', 'Khu D', 180, 3.5, [{ label: 'Xe lớn', color: 'info' }]),
    { ...order('o-1046', 'Khu B', 60, 0.8), locked: true },
    order('o-1047', 'Khu C', 60, 1),
    order('o-1048', 'Khu A', 30, 0.3),
  ];
}

/** 23 orders for the paged queue. */
export function pagedOrders(): Order[] {
  const areas = ['Khu A', 'Khu B', 'Khu C', 'Khu D'];
  return Array.from({ length: 23 }, (_, index) =>
    order(
      `o-${2001 + index}`,
      areas[index % areas.length],
      30 + (index % 4) * 30,
      0.2 + (index % 6) * 0.3,
      index % 7 === 0 ? [{ label: 'Gấp', color: 'error' }] : undefined
    )
  );
}

/** 150 vehicles in 10 depots (the scheduler's limit). */
export function perfVehicles(): Vehicle[] {
  return Array.from({ length: 150 }, (_, index) =>
    vehicle(`p${index}`, `Xe ${String(index + 1).padStart(3, '0')}`, [1, 1.5, 2.5, 5][index % 4], `Kho ${Math.floor(index / 15) + 1}`)
  );
}

export function perfTrips(): Trip[] {
  return Array.from({ length: 150 }, (_, index) => [
    trip(`perf-${index}-a`, `Chuyến ${index + 1}A`, `p${index}`, '08:00', '10:00', 0.4),
    trip(`perf-${index}-b`, `Chuyến ${index + 1}B`, `p${index}`, '13:00', '14:30', 0.3),
  ]).flat();
}

/** 200 orders in the queue. */
export function perfOrders(): Order[] {
  return Array.from({ length: 200 }, (_, index) =>
    order(`o-${3001 + index}`, `Khu ${(index % 9) + 1}`, 30 + (index % 4) * 30, 0.2 + (index % 5) * 0.2)
  );
}

// ---- the consumer's rules ----

/** A vehicle carries an order up to its payload. */
export function fits(job: Order, resource: Vehicle): boolean | string {
  const payload = resource.data?.payload ?? 0;
  return (job.data?.weight ?? 0) <= payload ? true : `chở tối đa ${tonnes(payload)} tấn`;
}

/** The load of a vehicle: tonnes of its trips on screen against its payload. */
export function loadOf(resource: Vehicle, events: readonly SdSchedulerEvent<OrderDto>[]): SdDispatchCapacity {
  return { used: events.reduce((sum, event) => sum + (event.data?.weight ?? 0), 0), max: resource.data?.payload ?? 1, unit: 'tấn' };
}

/** Up to four vehicles with the most room left, each from the end of its last trip of the day. */
export function suggestFor(job: Order, vehicles: readonly Vehicle[], trips: readonly Trip[]): SdDispatchSuggestion[] {
  const duration = job.duration ?? 60;
  const opening = at(DEMO_DAY, '08:00');
  return vehicles
    .map(resource => {
      const own = trips.filter(event => event.resourceId === resource.id && event.start.startsWith(DEMO_DAY));
      const free = (resource.data?.payload ?? 0) - own.reduce((sum, event) => sum + (event.data?.weight ?? 0), 0);
      const last = own
        .map(event => event.end)
        .sort()
        .at(-1);
      return { resource, free, start: last && last > opening ? last : opening };
    })
    .sort((a, b) => b.free - a.free)
    .slice(0, 4)
    .map(({ resource, free, start }) => ({
      resourceId: resource.id,
      start,
      end: addMinutes(start, duration),
      note: free > 0 ? `còn ${tonnes(free)} tấn` : 'đã đầy',
    }));
}
