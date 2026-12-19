import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { SdButton } from '@sdcorejs/angular/components/button';
import { SdTable, SdTableOption, SdTableSearchRightDefDirective } from '@sdcorejs/angular/components/table';
import { SdCheckbox } from '@sdcorejs/angular/forms/checkbox';
import { FilterUtilities } from '@sdcorejs/utils/fns';
import { PagingReq } from '@sdcorejs/utils/models';

interface Order {
  id: number;
  code: string;
  customer: string;
  warehouseId: string;
  priority: string;
  status: string;
  channel: number;
  note: string;
  total: number;
  weight: number;
  payment: string;
  createdAt: string;
  deliveredOn: string;
  updatedAt: string;
}

const WAREHOUSES = [
  { id: 'hn', name: 'Hà Nội' },
  { id: 'hcm', name: 'Hồ Chí Minh' },
  { id: 'dn', name: 'Đà Nẵng' },
];
const PRIORITIES = [
  { id: 'high', name: 'Cao' },
  { id: 'normal', name: 'Thường' },
];
const STATUSES = [
  { id: 'new', name: 'Chờ xác nhận' },
  { id: 'shipping', name: 'Đang giao' },
  { id: 'done', name: 'Hoàn tất' },
];
const CHANNELS = [
  { id: 1, name: 'Website' },
  { id: 2, name: 'Shopee' },
  { id: 3, name: 'Cửa hàng' },
];
const PAYMENTS = [
  { id: 'paid', name: 'Đã thanh toán' },
  { id: 'unpaid', name: 'Chưa thanh toán' },
  { id: 'refund', name: 'Hoàn tiền' },
];
const CUSTOMERS = ['Đỗ Thu Hà', 'Nguyễn Văn Minh', 'Trần Thị Lan', 'Vũ Đức Long', 'Lê Minh Châu', 'Phạm Quốc Huy'];

const day = (offset: number): string => {
  const date = new Date(2026, 9, 1 + offset);
  return `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}`;
};

const ORDERS: Order[] = Array.from({ length: 36 }, (_, index) => ({
  id: index + 1,
  code: `DH-${24300 + index}`,
  customer: CUSTOMERS[index % CUSTOMERS.length],
  warehouseId: WAREHOUSES[index % WAREHOUSES.length].id,
  priority: PRIORITIES[index % 2].id,
  status: STATUSES[index % STATUSES.length].id,
  channel: CHANNELS[index % CHANNELS.length].id,
  note: index % 4 === 0 ? 'Giao gấp' : '',
  total: (index + 3) * 650_000,
  weight: (index % 9) + 1,
  payment: PAYMENTS[index % PAYMENTS.length].id,
  createdAt: day(index % 28),
  deliveredOn: day((index % 28) + 2),
  updatedAt: `${day((index % 28) + 1)} 09:30:00`,
}));

@Component({
  selector: 'app-table-query-bar-example',
  standalone: true,
  imports: [JsonPipe, SdButton, SdCheckbox, SdTable, SdTableSearchRightDefDirective],
  templateUrl: './table-query-bar.example.html',
  styleUrl: './table-pattern-example.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableQueryBarExampleComponent {
  /** Chip editor of the bar; sd-table defaults to `'inline'`. */
  readonly editor = signal<'inline' | 'popover'>('inline');
  /** `'search'` keeps chip edits as a draft until the Search button; sd-table defaults to `'commit'`. */
  readonly applyOn = signal<'commit' | 'search'>('commit');
  /** Last `pagingReq` sent by the table — the same edit must give the same payload in both modes. */
  readonly pagingReq = signal<PagingReq | undefined>(undefined);

  // why: option mới mỗi lần đổi editor → bảng dựng lại; cùng `filter.key` + `cacheable` nên giá trị đã lọc được giữ.
  readonly option = computed<SdTableOption<Order>>(() => ({
    type: 'server',
    rowKey: 'id',
    items: async (_filterReq, pagingReq) => {
      this.pagingReq.set(pagingReq);
      await new Promise(resolve => setTimeout(resolve, 600));
      // Demo backend: applies pagingReq.filters as a real API would, then pages.
      const rows = ORDERS.filter(row => FilterUtilities.match(pagingReq.filters ?? [], row));
      const { pageNumber = 0, pageSize = 8 } = pagingReq;
      return { items: rows.slice(pageNumber * pageSize, (pageNumber + 1) * pageSize), total: rows.length };
    },
    paginate: { pageSize: 8, pages: [8, 16, 36] },
    // Thiết lập › Bộ lọc: người dùng tự chọn Thanh tìm kiếm hay Thanh bộ lọc, và ô nào hiện trên Thanh tìm kiếm.
    config: { visible: true },
    sort: { enable: true },
    filter: {
      // why: kiểu lọc là mặc định của ứng dụng; người dùng đổi trong Thiết lập › Bộ lọc và lựa chọn đó được lưu theo `key`.
      mode: 'query-bar',
      // Trạng thái có sẵn chip dù chưa có giá trị; Kho xuất là ô bắt buộc nên luôn có chip.
      queryBar: { editor: this.editor(), pinned: ['status'] },
      applyOn: this.applyOn(),
      // Bộ lọc đã lưu nằm trong menu của nút cuối thanh, lưu trên trình duyệt theo key này, dùng chung cho cả hai kiểu lọc.
      savedFilters: { key: 'showcase-table-query-bar' },
      key: 'showcase-table-query-bar',
      cacheable: true,
      // Cùng một khai báo cho cả hai kiểu lọc: hàng ô của Thanh tìm kiếm, điều kiện trong danh sách của Thanh bộ lọc.
      search: {
        containFields: ['code', 'customer'],
        placeholder: 'Mã đơn, khách hàng…',
        filters: [
          {
            field: 'warehouseId',
            title: 'Kho xuất',
            type: 'values',
            required: true,
            default: 'hn',
            option: { items: WAREHOUSES, valueField: 'id', displayField: 'name' },
          },
          {
            field: 'priority',
            title: 'Ưu tiên',
            type: 'values',
            option: { items: PRIORITIES, valueField: 'id', displayField: 'name', selection: 'MULTIPLE' },
          },
          {
            field: 'status',
            title: 'Trạng thái',
            type: 'values',
            option: { items: STATUSES, valueField: 'id', displayField: 'name', selection: 'MULTIPLE' },
          },
          { field: 'createdAt', title: 'Ngày tạo', type: 'daterange', default: { from: day(0), to: day(30) } },
          {
            field: 'channel',
            title: 'Kênh bán',
            type: 'lazy-values',
            // Ở Thanh tìm kiếm ô này ban đầu ẩn; ở Thanh bộ lọc nó vẫn nằm trong danh sách điều kiện.
            invisible: true,
            option: {
              valueField: 'id',
              displayField: 'name',
              items: async ({ type, searchText, value }) =>
                type === 'VALUE'
                  ? CHANNELS.filter(item => ([] as unknown[]).concat(value).includes(item.id))
                  : CHANNELS.filter(item => item.name.toLowerCase().includes((searchText ?? '').toLowerCase())),
            },
          },
          { field: 'note', title: 'Ghi chú', type: 'string', invisible: true },
        ],
      },
    },
    columns: [
      {
        field: 'code',
        title: 'Mã đơn',
        type: 'string',
        width: '130px',
        sortable: true,
        filter: { operator: { enable: true, list: ['CONTAIN', 'EQUAL', 'START_WITH'] } },
      },
      { field: 'customer', title: 'Khách hàng', type: 'string', width: '170px' },
      { field: 'createdAt', title: 'Ngày tạo', type: 'date', width: '120px' },
      {
        field: 'money',
        title: 'Thanh toán',
        type: 'children',
        children: [
          {
            field: 'total',
            title: 'Tổng tiền',
            type: 'number',
            align: 'right',
            width: '140px',
            filter: { operator: { enable: true, list: ['EQUAL', 'GREATER_OR_EQUAL', 'LESS_OR_EQUAL'] } },
          },
          { field: 'payment', title: 'Trạng thái TT', type: 'values', width: '150px', option: { items: PAYMENTS, valueField: 'id', displayField: 'name' } },
        ],
      },
      { field: 'weight', title: 'Cân nặng (kg)', type: 'number', align: 'right', width: '130px', filter: { type: 'split-number' } },
      { field: 'deliveredOn', title: 'Ngày giao', type: 'date', width: '120px', filter: { type: 'date' } },
      { field: 'updatedAt', title: 'Cập nhật', type: 'datetime', width: '160px' },
    ],
  }));
}
