import { ChangeDetectionStrategy, Component, computed, signal, viewChild } from '@angular/core';
import { SdButton } from '@sdcorejs/angular/components/button';
import {
  SdDispatchBoard,
  type SdDispatchLoadError,
  type SdDispatchOption,
  type SdDispatchQueueLoadArgs,
  type SdDispatchQueueLoadResult,
} from '@sdcorejs/angular/components/dispatch-board';
import {
  DEMO_DAY,
  delay,
  demoTrips,
  demoVehicles,
  fits,
  loadOf,
  pagedOrders,
  type Order,
  type OrderDto,
  type Trip,
  type VehicleDto,
} from './dispatch-board-demo.data';

@Component({
  selector: 'app-dispatch-board-paged-example',
  standalone: true,
  imports: [SdButton, SdDispatchBoard],
  templateUrl: './dispatch-board-paged.example.html',
  styleUrl: './dispatch-board-example.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DispatchBoardPagedExampleComponent {
  readonly resources = demoVehicles();
  readonly date = signal<string | null | undefined>(DEMO_DAY);
  readonly keyword = signal('');
  readonly trips = signal<readonly Trip[]>(demoTrips());
  /** The next queue load throws once: the error state, then Retry loads again. */
  readonly failNext = signal(false);
  /** Every order already has a vehicle: the empty state. */
  readonly empty = signal(false);
  readonly lastError = signal<string | null>(null);
  readonly board = viewChild.required(SdDispatchBoard);

  /** The server's list of unassigned orders. */
  readonly #orders: Order[] = pagedOrders();

  readonly #option: SdDispatchOption<OrderDto, OrderDto, VehicleDto> = {
    dataSource: { onLoad: () => this.trips() },
    assignable: fits,
    capacity: loadOf,
    onAssign: async (job, slot, signal) => {
      await delay(600, signal);
      const index = this.#orders.findIndex(candidate => candidate.id === job.id);
      if (index >= 0) this.#orders.splice(index, 1);
      const trip: Trip = {
        id: `trip-${job.id}`,
        title: job.title,
        resourceId: slot.resourceId,
        start: slot.start,
        end: slot.end,
        allDay: slot.allDay,
        data: job.data,
      };
      this.trips.update(trips => [...trips, trip]);
      return trip;
    },
  };

  readonly option = computed<SdDispatchOption<OrderDto, OrderDto, VehicleDto>>(() => {
    const empty = this.empty();
    return { ...this.#option, queue: { pageSize: 5, onLoad: args => this.#load(args, empty) } };
  });

  failOnce(): void {
    this.failNext.set(true);
    this.board().reload();
  }

  toggleEmpty(): void {
    this.empty.update(value => !value);
  }

  onLoadError(event: SdDispatchLoadError): void {
    this.lastError.set(`${event.source}: ${event.error instanceof Error ? event.error.message : String(event.error)}`);
  }

  async #load(
    { cursor, pageSize, keyword, signal }: SdDispatchQueueLoadArgs,
    empty: boolean
  ): Promise<SdDispatchQueueLoadResult<OrderDto>> {
    await delay(700, signal);
    if (this.failNext()) {
      this.failNext.set(false);
      throw new Error('Không kết nối được máy chủ');
    }
    const term = keyword.trim().toLocaleLowerCase('vi');
    const all = empty
      ? []
      : this.#orders.filter(job => !term || `${job.title} ${job.description ?? ''}`.toLocaleLowerCase('vi').includes(term));
    const from = cursor ? Number(cursor) : 0;
    const to = from + pageSize;
    return { items: all.slice(from, to), nextCursor: to < all.length ? String(to) : null, total: all.length };
  }
}
