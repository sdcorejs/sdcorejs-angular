// Consumer app of verify.mjs: every inline editor of @sdcorejs/angular that opens an overlay.
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { SdTable, SdTableOption } from '@sdcorejs/angular/components/table';
import { provideSdCore } from '@sdcorejs/angular/core';
import { SdAutocomplete } from '@sdcorejs/angular/forms/autocomplete';
import { SdDate } from '@sdcorejs/angular/forms/date';
import { SdDateRange } from '@sdcorejs/angular/forms/date-range';
import { SdDatetime } from '@sdcorejs/angular/forms/datetime';
import { SdSelect } from '@sdcorejs/angular/forms/select';
import { SdTime } from '@sdcorejs/angular/forms/time';

interface Order {
  id: number;
  code: string;
  warehouseId: string;
  priority: string;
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
// 12 orders: 4 per warehouse, 6 per priority.
const ORDERS: Order[] = Array.from({ length: 12 }, (_, index) => ({
  id: index + 1,
  code: `DH-${100 + index}`,
  warehouseId: WAREHOUSES[index % WAREHOUSES.length].id,
  priority: PRIORITIES[index % PRIORITIES.length].id,
}));

const DEPARTMENTS = [
  { id: 'sales', name: 'Kinh doanh' },
  { id: 'it', name: 'Công nghệ' },
  { id: 'hr', name: 'Nhân sự' },
];
const COUNTRIES = [
  { code: 'vn', name: 'Việt Nam' },
  { code: 'jp', name: 'Nhật Bản' },
  { code: 'kr', name: 'Hàn Quốc' },
];

const tableOption = (editor: 'inline' | 'popover'): SdTableOption<Order> => ({
  type: 'local',
  rowKey: 'id',
  items: () => ORDERS,
  paginate: { pageSize: 50, pages: [50] },
  filter: {
    mode: 'query-bar',
    modeSelectable: false,
    // Both chips are on the bar from the start, empty.
    queryBar: { editor, pinned: ['warehouseId', 'priority'] },
    search: {
      containFields: ['code'],
      filters: [
        { field: 'warehouseId', title: 'Kho xuất', type: 'values', option: { items: WAREHOUSES, valueField: 'id', displayField: 'name' } },
        {
          field: 'priority',
          title: 'Ưu tiên',
          type: 'values',
          option: { items: PRIORITIES, valueField: 'id', displayField: 'name', selection: 'MULTIPLE' },
        },
      ],
    },
  },
  columns: [
    { field: 'code', title: 'Mã đơn', type: 'string', width: '160px' },
    { field: 'warehouseId', title: 'Kho', type: 'values', width: '200px', option: { items: WAREHOUSES, valueField: 'id', displayField: 'name' } },
    { field: 'priority', title: 'Mức', type: 'values', width: '160px', option: { items: PRIORITIES, valueField: 'id', displayField: 'name' } },
  ],
});

@Component({
  selector: 'fixture-app',
  imports: [SdTable, SdSelect, SdAutocomplete, SdDate, SdDateRange, SdDatetime, SdTime],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main>
      <h1>Inline overlays</h1>

      <section data-case="table-inline" (click)="recordClick($event)">
        <h2>sd-table, query bar editor inline</h2>
        <sd-table autoId="inline" [option]="inlineTable" />
        <output data-value="table-click">{{ tableClick() }}</output>
      </section>

      <section data-case="standalone">
        <h2>Inline controls</h2>
        <p data-control="select">
          Phòng ban:
          <sd-select [items]="departments" valueField="id" displayField="name" [viewed]="'inline'" [(model)]="department" />
          <output data-value="select">{{ department() ?? '' }}</output>
        </p>
        <p data-control="select-multiple">
          Phòng ban phụ:
          <sd-select [items]="departments" valueField="id" displayField="name" [multiple]="true" [viewed]="'inline'" [(model)]="departments2" />
          <output data-value="select-multiple">{{ joined(departments2()) }}</output>
        </p>
        <p data-control="autocomplete">
          Quốc tịch:
          <sd-autocomplete [items]="countries" valueField="code" displayField="name" [viewed]="'inline'" [(model)]="country" />
          <output data-value="autocomplete">{{ country() ?? '' }}</output>
        </p>
        <p data-control="date">
          Ngày sinh:
          <sd-date [viewed]="'inline'" [(model)]="date" />
          <output data-value="date">{{ date() ?? '' }}</output>
        </p>
        <p data-control="date-range">
          Kỳ:
          <sd-date-range [viewed]="'inline'" [(model)]="range" />
          <output data-value="date-range">{{ range()?.from ?? '' }}..{{ range()?.to ?? '' }}</output>
        </p>
        <p data-control="datetime">
          Hẹn lúc:
          <sd-datetime [viewed]="'inline'" [(model)]="datetime" />
          <output data-value="datetime">{{ datetime() ?? '' }}</output>
        </p>
        <p data-control="time">
          Giờ mở cửa:
          <sd-time [viewed]="'inline'" [(model)]="time" />
          <output data-value="time">{{ time() ?? '' }}</output>
        </p>
      </section>

      <section data-case="table-popover">
        <h2>sd-table, query bar editor popover</h2>
        <sd-table autoId="popover" [option]="popoverTable" />
      </section>
    </main>
  `,
})
class FixtureApp {
  readonly inlineTable = tableOption('inline');
  readonly popoverTable = tableOption('popover');
  readonly departments = DEPARTMENTS;
  readonly countries = COUNTRIES;
  readonly department = signal<string | null>(null);
  readonly departments2 = signal<string[] | null>(null);
  readonly country = signal<string | null>(null);
  readonly date = signal<string | null>('2025/02/10');
  readonly range = signal<{ from?: string | null; to?: string | null } | null>({ from: '2025/02/01', to: '2025/02/28' });
  readonly datetime = signal<string | null>('2025/02/20 14:00:00');
  readonly time = signal<string | null>('08:30');
  /** Text of the last table body cell that received a click (proves clicks still reach the table). */
  readonly tableClick = signal('');

  joined(value: unknown): string {
    return Array.isArray(value) ? value.join(',') : '';
  }

  recordClick(event: MouseEvent): void {
    const cell = (event.target as Element | null)?.closest('td.mat-mdc-cell');
    if (cell) this.tableClick.set(cell.textContent?.trim() ?? '');
  }
}

bootstrapApplication(FixtureApp, {
  providers: [provideAnimationsAsync(), provideSdCore({ language: 'vi' })],
}).catch(error => console.error(error));
