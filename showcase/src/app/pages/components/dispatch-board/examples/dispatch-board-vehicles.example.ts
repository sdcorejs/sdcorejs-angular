import { ChangeDetectionStrategy, Component, computed, signal, untracked } from '@angular/core';
import { SdButton } from '@sdcorejs/angular/components/button';
import {
  SdDispatchBoard,
  type SdDispatchAssignError,
  type SdDispatchAssignResult,
  type SdDispatchAssigned,
  type SdDispatchOption,
  type SdDispatchSlot,
  type SdDispatchUnassigned,
} from '@sdcorejs/angular/components/dispatch-board';
import type { SdSchedulerEvent, SdSchedulerMoveRequest } from '@sdcorejs/angular/components/scheduler';
import {
  DEMO_DAY,
  delay,
  demoOrders,
  demoTrips,
  demoVehicles,
  fits,
  loadOf,
  minutesBetween,
  perfOrders,
  perfTrips,
  perfVehicles,
  suggestFor,
  type Order,
  type OrderDto,
  type Trip,
  type Vehicle,
  type VehicleDto,
} from './dispatch-board-demo.data';

/** How the simulated server answers `onAssign` (Xe B-09 always turns it down). */
type AssignMode = 'accept' | 'slow' | 'cancel' | 'throw';
const MODES: readonly AssignMode[] = ['accept', 'slow', 'cancel', 'throw'];

@Component({
  selector: 'app-dispatch-board-vehicles-example',
  standalone: true,
  imports: [SdButton, SdDispatchBoard],
  templateUrl: './dispatch-board-vehicles.example.html',
  styleUrl: './dispatch-board-example.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DispatchBoardVehiclesExampleComponent {
  readonly date = signal<string | null | undefined>(DEMO_DAY);
  readonly mode = signal<AssignMode>('accept');
  /** 150 vehicles × 200 orders, to measure picking and placing. */
  readonly perf = signal(false);
  readonly resources = computed<readonly Vehicle[]>(() => (this.perf() ? perfVehicles() : demoVehicles()));
  /** The first list of the queue; the board keeps its own copy as jobs are assigned and returned. */
  readonly queue = signal<readonly Order[]>(demoOrders());
  /** The consumer's store of trips: the scheduler reads it through `dataSource.onLoad`. */
  readonly trips = signal<readonly Trip[]>(demoTrips());
  readonly log = signal<readonly string[]>([]);
  /** The order behind each assigned trip, to give it back to the queue. */
  readonly #orders = new Map<string, Order>();

  readonly option = computed<SdDispatchOption<OrderDto, OrderDto, VehicleDto>>(() => {
    // why: a new data set is a new option, so the board loads the scheduler again.
    this.perf();
    return {
      dataSource: { onLoad: () => this.trips() },
      assignable: fits,
      capacity: loadOf,
      suggest: async (job, signal) => {
        await delay(500, signal);
        return suggestFor(job, untracked(this.resources), this.trips());
      },
      onAssign: (job, slot, signal) => this.#assign(job, slot, signal),
      onUnassign: (event, signal) => this.#unassign(event, signal),
      move: { onMove: request => this.#move(request) },
    };
  });

  cycleMode(): void {
    this.mode.update(mode => MODES[(MODES.indexOf(mode) + 1) % MODES.length]);
  }

  togglePerf(): void {
    const next = !this.perf();
    this.#orders.clear();
    this.trips.set(next ? perfTrips() : demoTrips());
    this.queue.set(next ? perfOrders() : demoOrders());
    this.perf.set(next);
  }

  onAssigned(event: SdDispatchAssigned<OrderDto>): void {
    this.#write(`sdAssigned: ${event.job.title} → ${event.resourceId} ${event.start.slice(11, 16)}–${event.end.slice(11, 16)}`);
  }

  onAssignError(event: SdDispatchAssignError<OrderDto>): void {
    this.#write(`sdAssignError: ${event.job.title} (${event.reason})`);
  }

  onUnassigned(event: SdDispatchUnassigned<OrderDto, OrderDto>): void {
    this.#write(`sdUnassigned: ${event.event.title}`);
  }

  async #assign(job: Order, slot: SdDispatchSlot, signal: AbortSignal): Promise<SdDispatchAssignResult<OrderDto>> {
    const mode = this.mode();
    await delay(mode === 'slow' ? 4000 : 800, signal);
    const vehicle = this.resources().find(resource => resource.id === slot.resourceId);
    if (vehicle?.data?.rejects) return false;
    if (mode === 'cancel') return 'cancel';
    if (mode === 'throw') throw new Error('Máy chủ không phản hồi');
    const trip: Trip = {
      id: `trip-${job.id}`,
      title: job.title,
      resourceId: slot.resourceId,
      start: slot.start,
      end: slot.end,
      allDay: slot.allDay,
      data: job.data,
    };
    this.#orders.set(trip.id, job);
    this.trips.update(trips => [...trips, trip]);
    return trip;
  }

  async #unassign(event: SdSchedulerEvent<OrderDto>, signal: AbortSignal): Promise<Order> {
    await delay(500, signal);
    this.trips.update(trips => trips.filter(trip => trip.id !== event.id));
    const job = this.#orders.get(event.id) ?? {
      id: event.id,
      title: event.title,
      duration: minutesBetween(event.start, event.end),
      data: event.data,
    };
    this.#orders.delete(event.id);
    return job;
  }

  #move(request: SdSchedulerMoveRequest<OrderDto, VehicleDto>): boolean {
    const { to } = request;
    this.trips.update(trips =>
      trips.map(trip =>
        trip.id === request.event.id ? { ...trip, start: to.start, end: to.end, allDay: to.allDay, resourceId: to.resourceId } : trip
      )
    );
    return true;
  }

  #write(line: string): void {
    this.log.update(lines => [line, ...lines].slice(0, 6));
  }
}
