import type { SdQuery } from '@sdcorejs/angular/components/query-bar';
import type { SdViewTab } from '@sdcorejs/angular/components/view-tabs';
import type { Filter } from '@sdcorejs/utils/models';

// Fictional sample data of a warehouse and delivery operations screen.

export type OrderStatus = 'pending' | 'picking' | 'shipping' | 'done' | 'returned';
export type OrderCarrier = 'internal' | 'partner' | 'post';

export interface DemoOrder {
  id: number;
  code: string;
  customer: string;
  carrier: OrderCarrier;
  status: OrderStatus;
}

export const STATUS_ITEMS: readonly { value: OrderStatus; label: string }[] = [
  { value: 'pending', label: 'Chờ xử lý' },
  { value: 'picking', label: 'Đang soạn hàng' },
  { value: 'shipping', label: 'Đang giao' },
  { value: 'done', label: 'Hoàn tất' },
  { value: 'returned', label: 'Trả hàng' },
];

export const CARRIER_ITEMS: readonly { value: OrderCarrier; label: string }[] = [
  { value: 'internal', label: 'Xe nội bộ' },
  { value: 'partner', label: 'Đối tác giao hàng' },
  { value: 'post', label: 'Bưu cục' },
];

const CUSTOMERS = ['An Phát', 'Minh Long', 'Bình Minh', 'Đại Việt', 'Hải Nam', 'Phú Gia', 'Thiên An', 'Trường Sơn'];
const STATUSES: readonly OrderStatus[] = ['pending', 'picking', 'shipping', 'shipping', 'done', 'done', 'pending', 'returned'];
const CARRIERS: readonly OrderCarrier[] = ['internal', 'partner', 'post'];

export const DEMO_ORDERS: readonly DemoOrder[] = Array.from({ length: 48 }, (_, index) => ({
  id: 3100 - index,
  code: `ĐH-${3100 - index}`,
  customer: `Công ty ${CUSTOMERS[index % CUSTOMERS.length]}`,
  carrier: CARRIERS[Math.floor(index / 2) % CARRIERS.length],
  status: STATUSES[index % STATUSES.length],
}));

export type DemoQuery = SdQuery<DemoOrder>;

const condition = (field: keyof DemoOrder, data: string): Filter<DemoOrder> => ({ field, operator: 'EQUAL', data });
const equal = (field: keyof DemoOrder, data: string): DemoQuery => ({ filters: [condition(field, data)] });

/** System views of the order queue: written by the application, never renamed or deleted by the user. */
export const ORDER_VIEWS: readonly SdViewTab<DemoOrder>[] = [
  { id: 'pending', label: 'Chờ xử lý', query: equal('status', 'pending'), scope: 'system', default: true },
  { id: 'picking', label: 'Đang soạn hàng', query: equal('status', 'picking'), scope: 'system' },
  { id: 'shipping', label: 'Đang giao', query: equal('status', 'shipping'), scope: 'system' },
  { id: 'done', label: 'Hoàn tất', query: equal('status', 'done'), scope: 'system' },
  { id: 'returned', label: 'Trả hàng', query: equal('status', 'returned'), scope: 'system' },
  { id: 'internal', label: 'Xe nội bộ', query: equal('carrier', 'internal'), scope: 'system' },
  { id: 'all', label: 'Tất cả', query: { filters: [] }, scope: 'system' },
];

/** Fields of the example that a view can filter, and the column filter of the table that holds each one. */
export const FILTER_FIELDS: readonly (keyof DemoOrder)[] = ['status', 'carrier'];

/** The example's own map from a view to the column filter of its table (the library ships no generic helper). */
export function toColumnFilter(query: DemoQuery): Record<string, unknown> {
  const columnFilter: Record<string, unknown> = {};
  for (const filter of query.filters) {
    if (filter.operator === 'EQUAL' && FILTER_FIELDS.includes(filter.field as keyof DemoOrder)) columnFilter[filter.field] = filter.data;
  }
  return columnFilter;
}

/** The other way round: the column filter the table applies, as the query of a view. */
export function fromColumnFilter(columnFilter: Record<string, unknown>): DemoQuery {
  const filled = FILTER_FIELDS.filter(field => typeof columnFilter[field] === 'string' && columnFilter[field] !== '');
  return { filters: filled.map(field => condition(field, columnFilter[field] as string)) };
}

/** Demo backend: every EQUAL condition must hold. */
export function matches(order: DemoOrder, query: DemoQuery): boolean {
  return query.filters.every(filter => filter.operator !== 'EQUAL' || order[filter.field as keyof DemoOrder] === filter.data);
}

/** Waits `ms`, or rejects at once when `signal` aborts. */
export function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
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
}
