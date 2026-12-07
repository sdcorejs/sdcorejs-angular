import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { SdTable, type SdTableOption } from '@sdcorejs/angular/components/table';
import { SdViewTabs, type SdViewTab, type SdViewTabCountFn, type SdViewTabShareScope } from '@sdcorejs/angular/components/view-tabs';
import {
  CARRIER_ITEMS,
  DEMO_ORDERS,
  ORDER_VIEWS,
  STATUS_ITEMS,
  fromColumnFilter,
  matches,
  toColumnFilter,
  wait,
  type DemoOrder,
  type DemoQuery,
} from './view-tabs-demo.data';

@Component({
  selector: 'app-view-tabs-orders-example',
  standalone: true,
  imports: [SdTable, SdViewTabs],
  templateUrl: './view-tabs-orders.example.html',
  styleUrl: './view-tabs-example.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ViewTabsOrdersExampleComponent {
  readonly views = ORDER_VIEWS;
  readonly selectedId = signal<string | null>('pending');
  /** The filter the table applies now; differs from the open view → "Filters changed". */
  readonly current = signal<DemoQuery>({ filters: [] });
  readonly shareScopes: readonly SdViewTabShareScope[] = [
    { id: 'team', label: 'Nhóm điều phối' },
    { id: 'all', label: 'Mọi người trong kho' },
  ];
  readonly table = viewChild.required<SdTable<DemoOrder>>('table');

  /** Demo backend: counts each view after a short delay; the signal aborts a count no longer wanted. */
  readonly count: SdViewTabCountFn<DemoOrder> = async (view, signal) => {
    await wait(300 + (view.id.length % 4) * 150, signal);
    return DEMO_ORDERS.filter(order => matches(order, view.query)).length;
  };

  readonly option: SdTableOption<DemoOrder> = {
    type: 'server',
    rowKey: 'id',
    items: async ({ rawColumnFilter, pageNumber, pageSize }) => {
      // The filter the table really applies, the user's edits included.
      const query = fromColumnFilter(rawColumnFilter);
      this.current.set(query);
      await wait(250);
      const rows = DEMO_ORDERS.filter(order => matches(order, query));
      return { items: rows.slice(pageNumber * pageSize, (pageNumber + 1) * pageSize), total: rows.length };
    },
    paginate: { pageSize: 6, pages: [6, 12, 24] },
    filter: { cacheable: false },
    columns: [
      { field: 'code', title: 'Mã đơn', type: 'string', width: '120px', filter: { disabled: true } },
      { field: 'customer', title: 'Khách hàng', type: 'string', width: '200px', filter: { disabled: true } },
      {
        field: 'carrier',
        title: 'Đơn vị giao',
        type: 'values',
        width: '200px',
        option: { items: [...CARRIER_ITEMS], valueField: 'value', displayField: 'label' },
      },
      {
        field: 'status',
        title: 'Trạng thái',
        type: 'values',
        width: '200px',
        option: { items: [...STATUS_ITEMS], valueField: 'value', displayField: 'label' },
        // Matches the view open at first ("Chờ xử lý").
        filter: { default: 'pending' },
      },
    ],
  };

  /** Opening a view: write its filter into the table, then read the first page again. */
  open(view: SdViewTab<DemoOrder>): void {
    this.current.set(view.query);
    const table = this.table();
    table.setFilter({ columnFilter: toColumnFilter(view.query) });
    void table.reloadFirstPage();
  }
}
