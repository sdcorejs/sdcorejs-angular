import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { DemoPageComponent, DemoSectionComponent } from '../../../shared/demo-page.component';
import { SdButton } from '@sdcorejs/angular/components/button';
import { SdModal } from '@sdcorejs/angular/components/modal';
import { SdSideDrawer } from '@sdcorejs/angular/components/side-drawer';
import { SdCheckbox } from '@sdcorejs/angular/forms/checkbox';
import { TableAggregateDemoComponent } from './table-aggregate-example.component';
import { TableMobileAutoDemoComponent } from './table-mobile-auto-example.component';
import { TableMobileDataDemoComponent } from './table-mobile-data-example.component';
import { TableUnknownTotalDemoComponent } from './table-unknown-total-example.component';
import { TableCustomCellsExampleComponent } from './examples/table-custom-cells.example';
import { TableInlineEditExampleComponent } from './examples/table-inline-edit.example';
import { TableInlineErrorsExampleComponent } from './examples/table-inline-errors.example';
import { TableInlineOperatorExampleComponent } from './examples/table-inline-operator.example';
import { TableQueryBarExampleComponent } from './examples/table-query-bar.example';
import { TableSettingsExampleComponent } from './examples/table-settings.example';
import { TableSyncQueryParamsExampleComponent } from './examples/table-sync-query-params.example';
import { TableStandardExampleComponent } from './examples/table-standard.example';
import { TableStatesExampleComponent } from './examples/table-states.example';
import {
  SdTable,
  SdTableOption,
  SdTableCellDefDirective,
  SdTableRowMobileDefDirective,
  SdTableCommandHeaderDefDirective,
  SdTableExpandDefDirective,
  SdTableGroupDefDirective,
  SdMaterialFooterDefDirective,
  SdTableItem,
  SdTableSearchRightDefDirective,
} from '@sdcorejs/angular/components/table';
import { FilterUtilities } from '@sdcorejs/utils/fns';

interface Customer {
  code: string;
  name: string;
  phone: string;
  email: string;
  tenantId: string;
}

const CUSTOMERS: Customer[] = [
  { code: 'KH-001', name: 'Nguyễn Minh An', phone: '0900000001', email: 'an@example.com', tenantId: 'north' },
  { code: 'KH-002', name: 'Trần Thanh Bình', phone: '0900000002', email: 'binh@example.com', tenantId: 'north' },
  { code: 'KH-003', name: 'Lê Hoàng An', phone: '0900000003', email: 'hoang@example.com', tenantId: 'south' },
  { code: 'KH-004', name: 'Phạm Thu Dung', phone: '0900000004', email: 'an.dung@example.com', tenantId: 'south' },
];

interface Employee {
  id: number;
  name: string;
  department: string;
  position: string;
  salary: number;
  status: 'ACTIVE' | 'PROBATION' | 'RESIGNED';
  joinDate: Date;
  active: boolean;
  email: string;
}

interface Product {
  id: number;
  code: string;
  name: string;
  amount: number;
  stock: number;
  active: boolean;
}

interface OrgNode {
  id: number;
  name: string;
  role: string;
  headcount: number;
  children?: OrgNode[];
}

interface Task {
  id: number;
  title: string;
  assignee: string;
  priority: 'high' | 'medium' | 'low';
  progress: number;
  description: string;
}

interface Order {
  id: number;
  code: string;
  customerId: number;
  customerName: string;
  customerPhone: string;
  product: string;
  qty: number;
  amount: number;
  date: Date;
}

const EMPLOYEES: Employee[] = [
  { id: 1, name: 'Nguyễn Văn An', department: 'TECH', position: 'Trưởng phòng', salary: 35_000_000, status: 'ACTIVE', joinDate: new Date(2020, 0, 15), active: true, email: 'an.nv@company.vn' },
  { id: 2, name: 'Trần Thị Bình', department: 'SALES', position: 'Nhân viên', salary: 18_000_000, status: 'ACTIVE', joinDate: new Date(2021, 4, 1), active: true, email: 'binh.tt@company.vn' },
  { id: 3, name: 'Lê Hoàng Cường', department: 'TECH', position: 'Senior Dev', salary: 28_000_000, status: 'PROBATION', joinDate: new Date(2024, 11, 1), active: true, email: 'cuong.lh@company.vn' },
  { id: 4, name: 'Phạm Thị Dung', department: 'HR', position: 'Chuyên viên', salary: 16_000_000, status: 'ACTIVE', joinDate: new Date(2022, 2, 10), active: true, email: 'dung.pt@company.vn' },
  { id: 5, name: 'Hoàng Minh Em', department: 'FINANCE', position: 'Kế toán', salary: 17_500_000, status: 'RESIGNED', joinDate: new Date(2019, 7, 20), active: false, email: 'em.hm@company.vn' },
  { id: 6, name: 'Vũ Văn Phúc', department: 'MARKETING', position: 'Trưởng nhóm', salary: 22_000_000, status: 'ACTIVE', joinDate: new Date(2021, 9, 5), active: true, email: 'phuc.vv@company.vn' },
  { id: 7, name: 'Đỗ Thu Giang', department: 'SALES', position: 'Trưởng phòng', salary: 32_000_000, status: 'ACTIVE', joinDate: new Date(2018, 1, 12), active: true, email: 'giang.dt@company.vn' },
  { id: 8, name: 'Bùi Quang Huy', department: 'TECH', position: 'Junior Dev', salary: 14_000_000, status: 'PROBATION', joinDate: new Date(2025, 0, 4), active: true, email: 'huy.bq@company.vn' },
];

const PRODUCTS: Product[] = [
  { id: 1, code: 'SP-001', name: 'Laptop Dell Latitude 5430', amount: 22_500_000, stock: 12, active: true },
  { id: 2, code: 'SP-002', name: 'Màn hình LG UltraWide 34"', amount: 9_800_000, stock: 8, active: true },
  { id: 3, code: 'SP-003', name: 'Bàn phím cơ Keychron K6', amount: 2_300_000, stock: 0, active: false },
  { id: 4, code: 'SP-004', name: 'Chuột Logitech MX Master 3S', amount: 2_750_000, stock: 25, active: true },
  { id: 5, code: 'SP-005', name: 'Tai nghe Sony WH-1000XM5', amount: 7_500_000, stock: 4, active: true },
];

const ORG: OrgNode[] = [
  {
    id: 1, name: 'Khối Công nghệ', role: 'Division', headcount: 42, children: [
      { id: 11, name: 'Phòng Backend', role: 'Department', headcount: 18, children: [
        { id: 111, name: 'Nhóm API', role: 'Team', headcount: 8 },
        { id: 112, name: 'Nhóm Data', role: 'Team', headcount: 10 },
      ] },
      { id: 12, name: 'Phòng Frontend', role: 'Department', headcount: 14 },
      { id: 13, name: 'Phòng QA', role: 'Department', headcount: 10 },
    ],
  },
  {
    id: 2, name: 'Khối Kinh doanh', role: 'Division', headcount: 28, children: [
      { id: 21, name: 'Phòng Sales Bắc', role: 'Department', headcount: 16 },
      { id: 22, name: 'Phòng Sales Nam', role: 'Department', headcount: 12 },
    ],
  },
];

// Lazy tree demo: chỉ có root sẵn, children nạp theo yêu cầu (giả lập API trễ).
const LAZY_ROOTS: OrgNode[] = [
  { id: 1, name: 'Khối Công nghệ', role: 'Division', headcount: 42 },
  { id: 2, name: 'Khối Kinh doanh', role: 'Division', headcount: 28 },
];
const LAZY_CHILDREN: Record<number, OrgNode[]> = {
  1: [
    { id: 11, name: 'Phòng Backend', role: 'Department', headcount: 18 },
    { id: 12, name: 'Phòng Frontend', role: 'Department', headcount: 14 },
  ],
  11: [
    { id: 111, name: 'Nhóm API', role: 'Team', headcount: 8 },
    { id: 112, name: 'Nhóm Data', role: 'Team', headcount: 10 },
  ],
  2: [
    { id: 21, name: 'Phòng Sales Bắc', role: 'Department', headcount: 16 },
    { id: 22, name: 'Phòng Sales Nam', role: 'Department', headcount: 12 },
  ],
};

const ORDERS: Order[] = [
  { id: 1, code: 'ORD-001', customerId: 1, customerName: 'Nguyễn Văn An', customerPhone: '0912345678', product: 'Laptop Dell', qty: 1, amount: 22_500_000, date: new Date(2026, 4, 1) },
  { id: 2, code: 'ORD-002', customerId: 1, customerName: 'Nguyễn Văn An', customerPhone: '0912345678', product: 'Chuột Logitech', qty: 2, amount: 5_500_000, date: new Date(2026, 4, 3) },
  { id: 3, code: 'ORD-003', customerId: 1, customerName: 'Nguyễn Văn An', customerPhone: '0912345678', product: 'Tai nghe Sony', qty: 1, amount: 7_500_000, date: new Date(2026, 4, 10) },
  { id: 4, code: 'ORD-004', customerId: 2, customerName: 'Trần Thị Bình', customerPhone: '0987654321', product: 'Màn hình LG', qty: 1, amount: 9_800_000, date: new Date(2026, 4, 2) },
  { id: 5, code: 'ORD-005', customerId: 2, customerName: 'Trần Thị Bình', customerPhone: '0987654321', product: 'Bàn phím Keychron', qty: 1, amount: 2_300_000, date: new Date(2026, 4, 8) },
  { id: 6, code: 'ORD-006', customerId: 3, customerName: 'Lê Hoàng Cường', customerPhone: '0901234567', product: 'Laptop Macbook', qty: 1, amount: 45_000_000, date: new Date(2026, 4, 5) },
  { id: 7, code: 'ORD-007', customerId: 3, customerName: 'Lê Hoàng Cường', customerPhone: '0901234567', product: 'Magic Mouse', qty: 1, amount: 2_500_000, date: new Date(2026, 4, 6) },
  { id: 8, code: 'ORD-008', customerId: 4, customerName: 'Phạm Thị Dung', customerPhone: '0934567890', product: 'iPad Pro', qty: 1, amount: 28_000_000, date: new Date(2026, 4, 12) },
];

const TASKS: Task[] = [
  { id: 1, title: 'Tích hợp cổng thanh toán VNPay', assignee: 'An', priority: 'high', progress: 65, description: 'Triển khai SDK VNPay phase 1 — sandbox + production switch, log audit, retry policy 3 lần.' },
  { id: 2, title: 'Sửa lỗi NaN cột STT', assignee: 'Bình', priority: 'medium', progress: 100, description: 'Cột STT hiển thị NaN khi multiTemplateDataRows=true. Đã đổi sang renderIndex.' },
  { id: 3, title: 'Migrate import sdcorejs/utils', assignee: 'Cường', priority: 'low', progress: 80, description: 'Chuyển 80 file production code dùng @sdcorejs/angular/utilities sang @sdcorejs/utils. 4 batch parallel.' },
];

@Component({
  selector: 'app-table-demo',
  standalone: true,
  imports: [
    DemoPageComponent,
    DemoSectionComponent,
    DecimalPipe,
    SdTable,
    SdTableCellDefDirective,
    SdTableRowMobileDefDirective,
    SdTableCommandHeaderDefDirective,
    SdTableExpandDefDirective,
    SdTableGroupDefDirective,
    SdMaterialFooterDefDirective,
    SdButton,
    SdModal,
    SdSideDrawer,
    SdCheckbox,
    SdTableSearchRightDefDirective,
    TableAggregateDemoComponent,
    TableMobileDataDemoComponent,
    TableMobileAutoDemoComponent,
    TableUnknownTotalDemoComponent,
    TableStandardExampleComponent,
    TableInlineOperatorExampleComponent,
    TableQueryBarExampleComponent,
    TableSettingsExampleComponent,
    TableSyncQueryParamsExampleComponent,
    TableCustomCellsExampleComponent,
    TableInlineEditExampleComponent,
    TableInlineErrorsExampleComponent,
    TableStatesExampleComponent,
  ],
  template: `
    <demo-page #demoPage
      title="Table"
      description="Bảng dữ liệu mặc định của SDCoreJS — phân trang, sắp xếp, lọc, chọn nhiều, lệnh dòng, export Excel/CSV. Hỗ trợ chế độ local và server.">

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-search-bar') {
      <demo-section heading="Search bar"
        [props]="[{ name: 'filter.search', value: 'containFields / equalFields / filters' }, { name: 'filter.applyOn', value: 'commit (mặc định)' }, { name: 'search.filters[].default', value: 'Signal' }, { name: 'search.filters[].hidden', value: 'Signal' }, { name: 'sdTableSearchRightDef', value: 'template' }]"
        note="Chọn tenant là lọc ngay; nhập từ khóa rồi nhấn Enter. Tên/email tìm chứa, mã/SĐT tìm chính xác; email không cần có cột. Đổi tenant ở màn A rồi chuyển màn B để thấy lựa chọn được giữ bằng signal chung. Tenant là ô bắt buộc nên Bỏ lọc giữ nguyên. Bảng không đặt savedFilters nên cuối hàng chỉ có nút Bỏ lọc, hiện khi đang lọc. Checkbox bên phải là UI do consumer chèn vào.">
        <div class="d-flex gap-8 mb-16">
          <sd-button title="Màn A" size="sm" [type]="tenantScreen() === 'A' ? 'fill' : 'outline'" (click)="tenantScreen.set('A')" />
          <sd-button title="Màn B" size="sm" [type]="tenantScreen() === 'B' ? 'fill' : 'outline'" (click)="tenantScreen.set('B')" />
        </div>
        @for (screen of tenantScreens; track screen) {
          @if (tenantScreen() === screen) {
            <sd-table [autoId]="'tenant-' + screen" [option]="tenantOptions[screen]">
              <ng-template sdTableSearchRightDef>
                <sd-checkbox label="Ẩn bộ chọn tenant" size="sm" [model]="hideTenant()" (sdChange)="hideTenant.set(!!$event)" />
              </ng-template>
            </sd-table>
          }
        }
        <p class="T12R text-secondary mt-12" role="status">{{ tenantLog() }}</p>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-search-bar-voi-nut-tim-kiem') {
      <demo-section heading="Search bar với nút Tìm kiếm"
        [props]="[{ name: 'filter.applyOn', value: 'search / commit' }, { name: 'filter.savedFilters', value: '{ key }' }, { name: 'filter.hideInlineFilter', value: 'true / false' }, { name: 'search.filters[].invisible', value: 'true' }, { name: 'config.visible', value: 'true' }]"
        note="applyOn search: mọi thay đổi, kể cả lọc dưới cột, chờ nút Tìm kiếm hoặc Enter; nút chuyển nền đậm khi còn thay đổi chưa áp dụng và có chấm đỏ khi đang lọc. savedFilters: rê chuột vào nút (cảm ứng thì bấm mũi tên) để mở menu Bỏ lọc, Lưu bộ lọc hiện tại và các bộ lọc đã lưu, tối đa 10 bộ; chọn một bộ là áp dụng ngay. Tắt applyOn search thì chọn là lọc ngay và nút đổi thành icon lưu. Bật Lọc dưới cột để thấy hàng ô lọc trong tiêu đề; tắt thì tiêu đề chỉ cao 40px. Chức vụ đặt invisible nên ban đầu ẩn; bật lại ở Thiết lập › Bộ lọc.">
        <div class="d-flex align-items-center flex-wrap gap-16 mb-16">
          <sd-checkbox label="applyOn: 'search'" size="sm" [model]="searchApplyOn() === 'search'" (sdChange)="searchApplyOn.set($event ? 'search' : 'commit')" />
          <sd-checkbox label="Lọc dưới cột" size="sm" [model]="searchInlineFilter()" (sdChange)="searchInlineFilter.set(!!$event)" />
        </div>
        @let _searchBarOption = searchBarOption();
        <sd-table autoId="search-bar" [option]="_searchBarOption" />
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-loc-bang-query-bar') {
      <demo-section heading="Lọc bằng query bar"
        data-example-typescript="./examples/table-query-bar.example.ts" data-example-template="./examples/table-query-bar.example.html" data-example-style="./examples/table-pattern-example.scss"
        [props]="[{ name: 'filter.mode', value: 'query-bar' },{ name: 'filter.queryBar.editor', value: 'inline (mặc định) / popover' }, { name: 'filter.applyOn', value: 'commit (mặc định) / search' }, { name: 'filter.queryBar.pinned', value: 'field[]' }, { name: 'filter.savedFilters', value: '{ key }' }, { name: 'config.visible', value: 'true' }]"
        note="Một ô nhập cho từ khóa, các ô của filter.search và lọc theo cột. Bấm vào ô để chọn điều kiện; gõ chữ rồi Enter thì chữ đó thành từ khóa, đứng cuối hàng chip. Kho xuất bắt buộc nên luôn có chip, Trạng thái có sẵn chip nhờ queryBar.pinned, các điều kiện khác nằm trong danh sách. Chip sửa ngay trên thanh (editor mặc định inline), nút Editor popover đổi sang popover. applyOn search giữ thay đổi làm nháp đến khi nhấn Tìm kiếm. Query bar không có hàng lọc dưới cột; icon phễu cạnh tiêu đề cột mở chip của cột đó. Thiết lập › Bộ lọc cho người dùng chọn Thanh tìm kiếm hay Thanh bộ lọc; lựa chọn được lưu theo key, Khôi phục mặc định xoá nó. Đổi kiểu lọc để so pagingReq: cùng thao tác cho ra cùng payload. Giá trị được cache, tải lại trang vẫn còn. Trên điện thoại bảng luôn dùng giao diện lọc của điện thoại.">
        <app-table-query-bar-example />
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-thiet-lap-cot') {
      <demo-section heading="Thiết lập cột"
        data-example-typescript="./examples/table-settings.example.ts" data-example-template="./examples/table-settings.example.html"
        [props]="[{ name: 'config.visible', value: 'true' }, { name: 'config.resizable', value: 'true' }, { name: 'key', value: 'showcase-table-settings' }]"
        note="Nút Thiết lập ở footer mở modal hai tab. Cột: tìm cột (bảng có hơn 8 cột), bấm dòng để sửa tiêu đề, độ rộng và bật / tắt cố định, rút gọn; kéo ⠿ hoặc chọn ⠿ rồi dùng ↑ ↓ để đổi thứ tự. Bộ lọc: chọn Thanh tìm kiếm hay Thanh bộ lọc. Áp dụng lưu cả hai tab. Nút có chấm khi bảng đang dùng thiết lập riêng; Khôi phục mặc định tắt chấm. Cột Khách hàng có minWidth/maxWidth, cột Ghi chú rộng 20%.">
        <app-table-settings-example />
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-giu-bo-loc-tren-url') {
      <demo-section heading="Giữ bộ lọc trên URL"
        data-example-typescript="./examples/table-sync-query-params.example.ts" data-example-template="./examples/table-sync-query-params.example.html"
        [props]="[{ name: 'syncQueryParams', value: 'true' }, { name: 'autoId', value: 'invoices' }]"
        note="Tìm kiếm, lọc dưới cột, sắp xếp hay chuyển trang rồi copy link: thanh địa chỉ có ?table-invoices=…, mở link ở tab mới ra đúng bộ lọc, thứ tự và trang. Xoá hết bộ lọc thì param biến mất.">
        <app-table-sync-query-params-example />
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-the-mobile-va-thao-tac') {
      <demo-section heading="Thẻ mobile và thao tác"
        [props]="[{ name: 'sdTableRowMobileDef', value: 'template' }, { name: 'mobile.rowLabel', value: 'callback' }, { name: 'selector.actions', value: '[…]' }, { name: 'command.commands', value: '[…]' }]"
        note="Nút Thêm canh giữa phía trên card. Checkbox nằm ở cột trái của thẻ, ⋯ ở góc trên phải, dòng Chi tiết ở cuối thẻ. Thanh chọn cách hai mép 12px, số đếm màu primary nhạt; nhiều action tự xuống hàng đều. Chạm card mở sheet thao tác dòng. Hàng chip dưới ô tìm mở bộ lọc; ⋮ ở hàng đầu mở Công cụ (ô xuất Excel / CSV có tiến độ, dòng Thiết lập bảng); kéo danh sách xuống để tải lại.">
        <sd-table autoId="mobile-employees" [option]="mobileOption">
          <ng-template sdTableCommandHeaderDef>
            <sd-button title="Thêm" prefixIcon="add" type="text" (click)="recordMobile('Thêm dòng', [])"></sd-button>
          </ng-template>
          <ng-template [sdTableRowMobileDef]="mobileOption" let-row="item" let-selected="selected" let-disabled="selectionDisabled">
            <div class="T12M text-secondary">NV-{{ row.id }} · {{ row.department }}</div>
            <strong class="T16M d-block mt-4">{{ row.name }}</strong>
            <div class="T14R mt-4">{{ row.position }}</div>
            <div class="T14M mt-8">{{ row.salary | number }} ₫</div>
            @if (disabled && !selected) { <p class="T12R text-secondary">Chỉ xem — chưa đủ điều kiện chọn</p> }
            <a [href]="'#employee-' + row.id" (click)="recordMobile('Liên kết hồ sơ', [row.id]); $event.preventDefault()">Hồ sơ</a>
            <sd-button title="Ghi chú" type="text" prefixIcon="edit_note" (click)="recordMobile('Ghi chú trong card', [row.id])"></sd-button>
          </ng-template>
          <ng-template sdTableExpandDef let-item="item"><div class="p-12">{{ item.data.email }} · {{ item.data.status }}</div></ng-template>
          <ng-template sdTableFooterDef="salary" let-items="items"><strong>{{ totalSalary(items) | number }} ₫ / trang</strong></ng-template>
        </sd-table>
        <p class="T14R mt-12" role="status">{{ mobileLog() }}</p>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-loc-va-sap-xep-tren-dien-thoai') {
      <demo-section heading="Lọc và sắp xếp trên điện thoại"
        [props]="[{ name: 'mobile.template', value: '{ data }' }, { name: 'filter.search.filters', value: '[…]' }, { name: 'sort.enable', value: 'true' }, { name: 'reload.visible', value: 'true' }]"
        data-example-typescript="./table-mobile-data-example.component.ts" data-example-template="./table-mobile-data-example.component.html"
        note="Xem ở bề rộng điện thoại. Thẻ dựng từ data (title, badge, highlight, fields, nút Thêm). Hàng chip: Bộ lọc, Sắp xếp, rồi từng trường; chip mở sheet một trường, Bộ lọc mở sheet hai cấp. Sắp xếp chọn một cột, kể cả cột ẩn. ⋮ mở Công cụ; kéo danh sách xuống để tải lại.">
        <app-table-mobile-data-demo />
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-the-tu-suy-tu-cot') {
      <demo-section heading="Thẻ tự suy từ cột"
        [props]="[{ name: 'SD_TABLE_CONFIGURATION.mobile.autoTemplate', value: 'true' }, { name: 'filter.disabled', value: 'true' }]"
        data-example-typescript="./table-mobile-auto-example.component.ts" data-example-template="./table-mobile-auto-example.component.html"
        note="Bảng không khai báo thẻ: autoTemplate lấy cột rowKey làm tiêu đề, cột có useBadge làm badge, cột chuỗi kế tiếp làm dòng phụ, các cột còn lại vào lưới. Bảng chỉ có sắp xếp nên nút sắp xếp nằm ở hàng đầu.">
        <app-table-mobile-auto-demo />
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-mobile-qua-nhieu-trang') {
      <demo-section heading="Mobile qua nhiều trang"
        [props]="[{ name: 'type', value: 'server' }, { name: 'rowKey', value: 'id' }, { name: 'preserveSelection', value: 'true' }, { name: 'sdTableRowMobileDef', value: 'template' }]"
        note="API giả lập trả object mới sau mỗi request. Chọn ở trang 1 rồi sang trang 2; summary và callback giữ toàn bộ selection.">
        <sd-table autoId="mobile-server" [option]="mobileServerOption">
          <ng-template [sdTableRowMobileDef]="mobileServerOption" let-row="item">
            <strong class="T16M">NV-{{ row.id }} · {{ row.name }}</strong>
            <div class="T14R mt-8">{{ row.department }} · {{ row.salary | number }} ₫</div>
          </ng-template>
        </sd-table>
        <p role="status">{{ mobileLog() }}</p>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-mobile-chon-du-lieu') {
      <demo-section heading="Mobile chọn dữ liệu"
        [props]="[{ name: 'selector.single', value: 'true' }, { name: 'selector.actions', value: '[]' }, { name: 'selector.visible', value: 'false' }, { name: 'defaultSelected', value: 'callback' }]"
        note="Ba table độc lập: chọn đơn có mặc định; chọn nhiều không có bulk action; chỉ có lệnh dòng.">
        <sd-table autoId="mobile-single" [option]="mobileSingleOption">
          <ng-template [sdTableRowMobileDef]="mobileSingleOption" let-row="item"><strong>{{ row.name }}</strong><div>{{ row.department }}</div></ng-template>
        </sd-table>
        <sd-table class="mt-16" autoId="mobile-no-actions" [option]="mobileNoActionsOption">
          <ng-template [sdTableRowMobileDef]="mobileNoActionsOption" let-row="item"><strong>{{ row.name }}</strong><div>{{ row.position }}</div></ng-template>
        </sd-table>
        <sd-table class="mt-16" autoId="mobile-commands-only" [option]="mobileCommandsOnlyOption">
          <ng-template [sdTableRowMobileDef]="mobileCommandsOnlyOption" let-row="item"><strong>{{ row.name }}</strong><div>Chỉ thao tác theo dòng</div></ng-template>
        </sd-table>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-mobile-trong-hop-thoai') {
      <demo-section heading="Mobile trong hộp thoại"
        [props]="[{ name: 'sdTableRowMobileDef', value: 'template' }, { name: 'sd-modal', value: 'container' }, { name: 'sd-side-drawer', value: 'container' }]"
        note="Card và thanh thao tác nằm trong vùng cuộn của từng table. Đóng hộp thoại hoặc drawer sẽ dọn các overlay con.">
        <div class="d-flex gap-8 flex-wrap">
          <sd-button title="Mở modal" (click)="mobileModal.open()"></sd-button>
          <sd-button title="Mở drawer" (click)="mobileDrawer.open()"></sd-button>
        </div>
        <sd-modal #mobileModal title="Nhân viên trong modal" width="md">
          <sd-table class="p-12" autoId="mobile-modal" [option]="mobileOption">
            <ng-template [sdTableRowMobileDef]="mobileOption" let-row="item"><strong>{{ row.name }}</strong><div>{{ row.position }}</div></ng-template>
          </sd-table>
        </sd-modal>
        <sd-side-drawer #mobileDrawer title="Nhân viên trong drawer" width="480px">
          <sd-table class="p-12" autoId="mobile-drawer" [option]="mobileOption">
            <ng-template [sdTableRowMobileDef]="mobileOption" let-row="item"><strong>{{ row.name }}</strong><div>{{ row.position }}</div></ng-template>
          </sd-table>
        </sd-side-drawer>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-full-demo-local') {
      <demo-section heading="Full demo (local)" [props]="[{ name: 'selector', value: 'true' }, { name: 'command', value: 'true' }, { name: 'export', value: 'true' }, { name: 'index', value: 'true' }, { name: 'filler', value: 'true' }, { name: 'paginate', value: 'true' }]">
        <div class="table-box">
          <sd-table [option]="employeeOption"></sd-table>
        </div>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-toi-gian') {
      <demo-section heading="Tối giản" [props]="[{ name: 'paginate', value: 'true' }]">
        <div class="table-box">
          <sd-table [option]="productOption"></sd-table>
        </div>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-filter-onchange') {
      <demo-section
        heading="Filter onChange"
        [props]="[
          { name: 'columns[].filter.onChange', value: 'callback' },
          { name: 'input / input-number', value: 'Enter / blur' }
        ]"
        note="Callback chỉ chạy khi giá trị filter đã commit và khác lần trước; input text/number commit bằng Enter hoặc blur.">
        <div class="table-box">
          <div class="filter-change-log">
            <span class="filter-change-log__label">Callback cuối:</span>
            <span>{{ filterOnChangeEvent() }}</span>
          </div>
          <sd-table [option]="filterOnChangeOption"></sd-table>
        </div>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-chon-mot-dong') {
      <demo-section heading="Chọn một dòng" [props]="[{ name: 'selector.single', value: 'true' }]">
        <div class="table-box">
          <sd-table [option]="singleSelectOption"><ng-template [sdTableRowMobileDef]="singleSelectOption" let-row="item"><strong>{{ row.name }}</strong><div>{{ row.position }}</div></ng-template></sd-table>
        </div>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-tree-rows-search-o-cap-con-go-ten-don-vi-con-de-loc') {
      <demo-section
        heading="Tree rows + search ở cấp con (gõ tên đơn vị con để lọc)"
        [props]="[
          { name: 'tree.loadType', value: 'static' },
          { name: 'tree.childrenKey', value: 'children' },
          { name: 'tree.defaultExpanded', value: '1' },
          { name: 'columns[].filter', value: 'config' }
        ]"
        note="Search trên table 'local' + tree 'static' lọc cả cấp con: giữ nhánh cha của node khớp, prune sibling không khớp, tự bung tới node khớp.">
        <div class="table-box">
          <sd-table [option]="treeOption"><ng-template [sdTableRowMobileDef]="treeOption" let-row="item"><strong>{{ row.name }}</strong><div>{{ row.role }}</div></ng-template></sd-table>
        </div>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-tree-lazy-nap-con-khi-bung-co-loading') {
      <demo-section
        heading="Tree lazy — nạp con khi bung (có loading)"
        [props]="[
          { name: 'tree.loadType', value: 'lazy' },
          { name: 'tree.onExpandChildren', value: 'Promise' },
          { name: 'tree.hasChildren', value: 'method' }
        ]"
        note="loadType 'lazy': bung dòng → gọi onExpandChildren (giả lập trễ 800ms) → spinner loading hiện trong ô chevron tới khi nạp xong. hasChildren quyết định dòng nào có icon expand (Nhóm/Team là lá → không icon).">
        <div class="table-box">
          <sd-table [option]="treeLazyOption"><ng-template [sdTableRowMobileDef]="treeLazyOption" let-row="item"><strong>{{ row.name }}</strong><div>{{ row.role }}</div></ng-template></sd-table>
        </div>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-tree-khong-cot-stt-chevron-nam-trong-cot-dau-don-vi') {
      <demo-section
        heading="Tree KHÔNG cột STT — chevron nằm trong cột đầu (Đơn vị)"
        [props]="[
          { name: 'tree.loadType', value: 'static' },
          { name: 'index', value: 'false' }
        ]"
        note="Không bật index → icon expand + indent nhúng thẳng vào cột data đầu tiên (kiểu file explorer).">
        <div class="table-box">
          <sd-table [option]="treeNoIndexOption"><ng-template [sdTableRowMobileDef]="treeNoIndexOption" let-row="item"><strong>{{ row.name }}</strong><div>{{ row.role }}</div></ng-template></sd-table>
        </div>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-tree-selector-command-chinh-indent') {
      <demo-section
        heading="Tree + selector + command + chỉnh indent"
        [props]="[
          { name: 'tree.indentSize', value: treeCommandIndentSize() + 'px' },
          { name: 'selector.visible', value: 'true' },
          { name: 'command.align', value: 'right' }
        ]"
        note="Demo phối hợp tree rows với checkbox selector, bulk actions, command theo từng dòng và thay đổi indent trực tiếp.">
        <div class="table-box">
          <div class="tree-command-toolbar">
            <span class="tree-command-toolbar__label">Indent: {{ treeCommandIndentSize() }}px</span>
            <sd-button
              type="light"
              color="secondary"
              prefixIcon="format_indent_decrease"
              title="Giảm indent"
              [disabled]="treeCommandIndentSize() <= 8"
              (click)="decreaseTreeCommandIndent()">
            </sd-button>
            <sd-button
              type="light"
              color="primary"
              prefixIcon="format_indent_increase"
              title="Tăng indent"
              [disabled]="treeCommandIndentSize() >= 32"
              (click)="increaseTreeCommandIndent()">
            </sd-button>
          </div>
          <sd-table [option]="treeCommandOption()"><ng-template [sdTableRowMobileDef]="treeCommandOption()" let-row="item"><strong>{{ row.name }}</strong><div>{{ row.role }}</div></ng-template></sd-table>
        </div>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-nhom-dong') {
      <demo-section heading="Nhóm dòng" [props]="[{ name: 'group', value: 'true' }, { name: 'sdTableGroupDef', value: 'template' }]">
        <div class="table-box">
          <sd-table [option]="groupOption">
            <ng-template [sdTableRowMobileDef]="groupOption" let-row="item"><strong>{{ row.name }}</strong><div>{{ row.department }}</div></ng-template>
            <ng-template sdTableGroupDef let-values="values" let-data="data" let-isExpanded="isExpanded">
              <div class="group-header-cell">
                <span class="group-label">Phòng <b>{{ values['department'] }}</b></span>
                <span class="group-meta">— {{ data.length }} nhân viên · trạng thái: {{ isExpanded ? 'expand' : 'collapse' }}</span>
              </div>
            </ng-template>
          </sd-table>
        </div>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-nhom-don-hang-theo-khach') {
      <demo-section heading="Nhóm đơn hàng theo khách" [props]="[{ name: 'group', value: 'true' }, { name: 'sdTableGroupDef', value: 'template' }]">
        <div class="table-box">
          <sd-table [option]="customerOrderOption">
            <ng-template [sdTableRowMobileDef]="customerOrderOption" let-row="item"><strong>{{ row.code }}</strong><div>{{ row.product }}</div><div>{{ row.amount | number }} ₫</div></ng-template>
            <ng-template sdTableGroupDef let-values="values" let-data="data">
              <div class="group-header-cell">
                <span class="group-label">
                  Khách: <b>{{ values['customerId'] === 1 ? 'Nguyễn Văn An' : values['customerId'] === 2 ? 'Trần Thị Bình' : values['customerId'] === 3 ? 'Lê Hoàng Cường' : 'Phạm Thị Dung' }}</b>
                </span>
                <span class="group-meta">
                  — {{ data.length }} đơn · Tổng: {{ totalOrderAmount(data) | number: '1.0-0' }} ₫
                </span>
              </div>
            </ng-template>
          </sd-table>
        </div>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-dong-mo-rong') {
      <demo-section heading="Dòng mở rộng" [props]="[{ name: 'expand', value: 'true' }, { name: 'sdTableExpandDef', value: 'template' }]">
        <div class="table-box">
          <sd-table [option]="expandOption">
            <ng-template [sdTableRowMobileDef]="expandOption" let-row="item"><strong>{{ row.title }}</strong><div>{{ row.assignee }} · {{ row.progress }}%</div></ng-template>
            <ng-template sdTableExpandDef let-item="item">
              <div class="expand-box">
                <div class="expand-title">Mô tả task #{{ item.data.id }}</div>
                <p>{{ item.data.description }}</p>
                <div class="expand-meta">
                  Người phụ trách: <b>{{ item.data.assignee }}</b> · Tiến độ: <b>{{ item.data.progress }}%</b>
                </div>
              </div>
            </ng-template>
          </sd-table>
        </div>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-lenh-dong-phai') {
      <demo-section heading="Lệnh dòng phải"
        [props]="[{ name: 'command.align', value: 'right' }, { name: 'command.commands[].disabled', value: '(row) => boolean' }]"
        note="SP-003 minh họa lệnh Sửa và Xóa bị vô hiệu hóa: icon nhạt màu, lệnh Xem vẫn sử dụng được.">
        <div class="table-box">
          <sd-table [option]="commandRightOption"></sd-table>
        </div>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-lenh-dong-co-menu-con') {
      <demo-section
        heading="Lệnh dòng có menu con"
        [props]="[
          { name: 'command.commands[].children', value: 'SdTableCommandNormal[]' },
          { name: 'command.align', value: 'right' }
        ]"
        note="Command và action children dùng menu gọn nền trắng. Chọn dòng để thử action nhóm; các child command vẫn hỗ trợ icon, title, color, disabled, hidden và click theo từng row.">
        <div class="table-box">
          <sd-table autoId="command-children-demo" [option]="commandChildrenOption"><ng-template [sdTableRowMobileDef]="commandChildrenOption" let-row="item"><strong>{{ row.code }}</strong><div>{{ row.name }}</div></ng-template></sd-table>
          <p role="status">{{ commandChildrenEvent() }}</p>
        </div>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-action-da-chon-co-menu-con') {
      <demo-section
        heading="Action đã chọn có menu con"
        [props]="[
          { name: 'selector.actions[].children', value: 'menu' },
          { name: 'selector.defaultSelected', value: 'callback' }
        ]"
        note="Một dòng được chọn sẵn. Mở Xử lý đã chọn ở thanh dưới bảng để thử menu con; chọn thêm dòng để kiểm tra danh sách truyền vào callback.">
        <div class="table-box">
          <sd-table autoId="action-children-demo" [option]="actionChildrenOption"></sd-table>
          <p role="status">{{ actionChildrenEvent() }}</p>
        </div>
      </demo-section>
      }
      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-keo-tha-doi-thu-tu') {
      <demo-section heading="Kéo thả đổi thứ tự" [props]="[{ name: 'rowReorder', value: 'true' }]">
        <div class="table-box">
          <sd-table [option]="reorderOption"><ng-template [sdTableRowMobileDef]="reorderOption" let-row="item"><strong>{{ row.code }}</strong><div>{{ row.name }}</div></ng-template></sd-table>
        </div>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-hanh-dong-o-header-cot-command') {
      <demo-section
        heading="Hành động ở header cột command"
        [props]="[{ name: 'sdTableCommandHeaderDef', value: 'template' }]"
        note="Ô header của cột command vốn để trống. Chiếu nội dung vào đó để đặt một hành động cấp bảng (ở đây là thêm dòng) ngay trên cụm sửa/xoá của từng dòng, khỏi cần thêm một dải riêng dưới bảng.">
        <div class="table-box">
          <sd-table [option]="commandHeaderOption">
            <ng-template [sdTableRowMobileDef]="commandHeaderOption" let-row="item"><strong>{{ row.name }}</strong><div>{{ row.department }}</div></ng-template>
            <ng-template sdTableCommandHeaderDef>
              <sd-button prefixIcon="add" type="text" color="primary" tooltip="Thêm dòng" (click)="addCommandHeaderRow()"></sd-button>
            </ng-template>
          </sd-table>
        </div>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-cell-template-tuy-chinh') {
      <demo-section heading="Cell template tùy chỉnh" [props]="[{ name: 'sdTableCellDef', value: 'template' }]">
        <div class="table-box">
          <sd-table [option]="customCellOption">
            <ng-template [sdTableCellDef]="'name'" let-item="item">
              <div class="name-cell">
                <span class="avatar">{{ item.name.charAt(0) }}</span>
                <div>
                  <div class="name-line">{{ item.name }}</div>
                  <div class="email-line">{{ item.email }}</div>
                </div>
              </div>
            </ng-template>
            <ng-template [sdTableCellDef]="'status'" let-item="item">
              <span class="chip chip-{{ item.status.toLowerCase() }}">{{ item.status }}</span>
            </ng-template>
          </sd-table>
        </div>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-column-aggregate') {
      <demo-section heading="Column aggregate" [props]="[{ name: 'column.aggregate', value: 'built-in / callback / template' }]"
        data-example-typescript="./table-aggregate-example.component.ts" data-example-template="./table-aggregate-example.component.html"
        note="Tổng độc lập phía trên footer: local page/filtered, COUNT, grouped headers, row groups, tree và lazy children. Server filtered không được hỗ trợ; chỉ tính page hoặc tự cung cấp nghiệp vụ tổng bên ngoài table.">
        <app-table-aggregate-demo />
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-footer-tong-hop') {
      <demo-section heading="Footer tổng hợp" [props]="[{ name: 'sdTableFooterDef', value: 'template' }]">
        <div class="table-box">
          <sd-table [option]="footerOption">
            <ng-template [sdTableRowMobileDef]="footerOption" let-row="item"><strong>{{ row.name }}</strong><div>{{ row.salary | number }} ₫</div></ng-template>
            <ng-template [sdTableFooterDef]="'salary'" let-items="items">
              <b>Tổng: {{ totalSalary(items) | number: '1.0-0' }} ₫</b>
            </ng-template>
            <ng-template [sdTableFooterDef]="'name'" let-items="items">
              <span>{{ items.length }} nhân viên</span>
            </ng-template>
          </sd-table>
        </div>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-khong-co-filler') {
      <demo-section heading="Không có filler" [props]="[{ name: 'filler', value: 'false' }]">
        <div class="table-box">
          <sd-table [option]="noFillerOption"></sd-table>
        </div>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-server-side') {
      <demo-section heading="Server-side" [props]="[{ name: 'type', value: 'server' }]">
        <div class="table-box">
          <sd-table [option]="serverOption"></sd-table>
        </div>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-server-khong-biet-tong') {
      <demo-section heading="Server không biết tổng" [props]="[{ name: 'paginate.total', value: 'unknown' }, { name: 'items', value: '{ items, hasMore }' }]"
        data-example-typescript="./table-unknown-total-example.component.ts" data-example-template="./table-unknown-total-example.component.html"
        note="API offset/limit không trả tổng: loader lấy pageSize + 1 dòng để biết còn trang sau. Range chỉ tính dòng đã tải, không có nút Trang cuối. Bật 'Lỗi ở lần tải kế tiếp' rồi bấm Trang sau để xem lỗi và Thử lại; 'Xoá bớt dữ liệu nguồn' khi đang ở trang 2 để xem trang rỗng.">
        <app-table-unknown-total-demo />
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-giu-selection-xuyen-trang') {
      <demo-section heading="Giữ selection xuyên trang" [props]="[{ name: 'selector.preserveSelection', value: 'true' }]">
        <div class="table-box">
          <sd-table [option]="preserveSelectionOption"></sd-table>
        </div>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-tra-cuu-co-ban') {
      <demo-section heading="Tra cứu cơ bản"
        data-example-typescript="./examples/table-standard.example.ts" data-example-template="./examples/table-standard.example.html" data-example-style="./examples/table-pattern-example.scss"
        [props]="[{ name: 'sdTableCellDef', value: 'link' }, { name: 'columns[].sortable', value: 'true' }, { name: 'columns[].useBadge', value: 'callback' }]"
        note="Định danh có link; số căn phải; phân trang sau lọc/sort.">
        <app-table-standard-example />
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-inline-filter-operator') {
      <demo-section heading="Inline filter + operator"
        data-example-typescript="./examples/table-inline-operator.example.ts" data-example-template="./examples/table-inline-operator.example.html" data-example-style="./examples/table-pattern-example.scss"
        [props]="[{ name: 'columns[].filter.operator', value: 'enable / list' }, { name: 'type', value: 'server' }, { name: 'columnOperator', value: 'request' }]"
        note="Dùng column.filter.operator với enable và list; type server gửi columnOperator tới adapter dữ liệu demo để lọc trước khi phân trang. Khách hàng: chứa, bằng, bắt đầu bằng. Giá trị: bằng, lớn hơn, nhỏ hơn và các phép so sánh bao gồm bằng. Nhập rồi Enter để áp dụng; nhiều cột kết hợp AND.">
        <app-table-inline-operator-example />
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-custom-th-td') {
      <demo-section heading="Custom TH / TD"
        data-example-typescript="./examples/table-custom-cells.example.ts" data-example-template="./examples/table-custom-cells.example.html" data-example-style="./examples/table-pattern-example.scss"
        [props]="[{ name: 'sdTableTitleDef', value: 'template' }, { name: 'sdTableCellDef', value: 'template' }]"
        note="Dùng sdTableTitleDef và sdTableCellDef. Giữ hyperlink định danh và căn phải giá trị số.">
        <app-table-custom-cells-example />
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-nhap-lieu-inline-them-xoa') {
      <demo-section heading="Nhập liệu inline · Thêm / xoá"
        data-example-typescript="./examples/table-inline-edit.example.ts" data-example-template="./examples/table-inline-edit.example.html" data-example-style="./examples/table-pattern-example.scss"
        [props]="[{ name: 'sdTableCellDef', value: 'sd-input / sd-input-number' }, { name: 'sdTableCommandHeaderDef', value: 'template' }, { name: 'command.commands', value: 'delete' }]"
        note="Custom TD dùng SdInput/SdInputNumber size sm, hideInlineError; thêm/xoá dòng, tổng cập nhật theo dữ liệu nhập và Lưu chung. Nút thêm dòng ở sdTableCommandHeaderDef chỉ có icon add kèm tooltip, primary light, size sm; xoá từng dòng bằng command delete.">
        <app-table-inline-edit-example />
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-nhap-lieu-inline-bao-loi') {
      <demo-section heading="Nhập liệu inline · Báo lỗi"
        data-example-typescript="./examples/table-inline-errors.example.ts" data-example-template="./examples/table-inline-errors.example.html" data-example-style="./examples/table-pattern-example.scss"
        [props]="[{ name: 'inlineError', value: 'string' }, { name: 'hideInlineError', value: 'true' }, { name: 'sd-inform', value: 'warning / error' }]"
        note="Lưu dữ liệu chưa hợp lệ: SdInform warning và ô lỗi có tooltip. Sản phẩm trùng: BE mẫu trả error; dữ liệu được giữ để sửa.">
        <app-table-inline-errors-example />
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-loading-empty-error') {
      <demo-section heading="Loading / empty / error"
        data-example-typescript="./examples/table-states.example.ts" data-example-template="./examples/table-states.example.html" data-example-style="./examples/table-pattern-example.scss"
        [props]="[{ name: 'loading', value: 'showDelay / minDuration' }, { name: 'sdDataStateTemplate', value: 'template' }, { name: 'filter.search', value: 'containFields' }, { name: 'retry', value: 'keeps query' }]"
        note="Dùng luồng tải của SdTable: khung xương khi chưa có dòng, thanh tiến trình và dòng mờ khi tải lại quá 300ms, empty/no-results từ kết quả trả về, lỗi có retry giữ query. Tùy chỉnh nội dung bằng sdDataStateTemplate và SdDataState.">
        <app-table-states-example />
      </demo-section>
      }
    </demo-page>
  `,
  styles: [`
    .table-box { width: 100%; }
    .tree-command-toolbar {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
      margin-bottom: 10px;
    }
    .tree-command-toolbar__label {
      color: #4b5563;
      font-size: 13px;
      font-weight: 600;
    }
    .expand-box {
      padding: 12px 16px;
      background: #fafafa;
      border-left: 3px solid var(--sd-primary, #005cbb);
    }
    .expand-title {
      font-weight: 600;
      margin-bottom: 6px;
    }
    .expand-meta {
      margin-top: 8px;
      font-size: 12px;
      color: #555;
    }
    .name-cell {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .avatar {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: var(--sd-primary, #005cbb);
      color: #fff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-weight: 600;
      font-size: 12px;
    }
    .name-line { font-weight: 600; }
    .email-line { font-size: 12px; color: #777; }
    .chip {
      display: inline-block;
      padding: 2px 10px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 600;
    }
    .chip-active { background: #e6f7ec; color: #1f7a3e; }
    .chip-probation { background: #fff4e0; color: #b3691a; }
    .chip-resigned { background: #fde7e7; color: #b32626; }
    .group-header-cell {
      display: inline-flex;
      align-items: baseline;
      gap: 8px;
      font-size: 14px;
    }
    .group-label { font-weight: 600; }
    .group-meta { color: #777; font-size: 12px; }
    .filter-change-log {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 10px;
      color: #374151;
      font-size: 13px;
    }
    .filter-change-log__label {
      color: #6b7280;
      font-weight: 600;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableDemoComponent {
  readonly tenantScreens = ['A', 'B'] as const;
  readonly tenantScreen = signal<'A' | 'B'>('A');
  readonly tenant = signal<string | null>('north');
  readonly hideTenant = signal(false);
  readonly tenantLog = signal('Tenant dùng chung: Miền Bắc. Dữ liệu minh họa.');
  readonly tenantOptions = { A: this.createTenantOption('A'), B: this.createTenantOption('B') };
  private createTenantOption(screen: 'A' | 'B'): SdTableOption<Customer> {
    return {
    type: 'local', rowKey: 'code', items: () => CUSTOMERS,
    filter: { key: `demo-tenant-${screen}`, cacheable: true, search: {
      containFields: ['name', 'email'], equalFields: ['code', 'phone'],
      placeholder: 'Tên, email, mã KH hoặc số điện thoại…',
      filters: [{
        field: 'tenantId', title: 'Tenant', type: 'values', required: true,
        default: this.tenant, hidden: this.hideTenant,
        option: { valueField: 'id', displayField: 'name', items: [{ id: 'north', name: 'Miền Bắc' }, { id: 'south', name: 'Miền Nam' }] },
        onChange: value => {
          this.tenant.set(typeof value === 'string' ? value : null);
          this.tenantLog.set(`Màn ${screen} đã chọn tenant: ${value || '(chưa chọn)'}. Màn còn lại sẽ dùng lựa chọn này.`);
        },
      }],
    } },
    columns: [
      { field: 'code', title: 'Mã KH', type: 'string', width: '120px' },
      { field: 'name', title: 'Khách hàng', type: 'string', width: '240px' },
      { field: 'phone', title: 'Số điện thoại', type: 'string', width: '180px' },
    ],
    reload: { visible: true }, export: { visible: 'ALL', fileName: 'customers' },
    };
  }

  /** `'search'`: changes wait for the Search button; `'commit'` (the default) filters at once. */
  readonly searchApplyOn = signal<'commit' | 'search'>('search');
  readonly searchInlineFilter = signal(false);
  // why: option mới mỗi lần đổi một trong hai checkbox → bảng dựng lại; cùng `filter.key` + `cacheable` nên giá trị đã lọc được giữ.
  readonly searchBarOption = computed<SdTableOption<Employee>>(() => ({
    type: 'server',
    items: async (_filterReq, pagingReq) => {
      // Mock API: lọc theo pagingReq.filters (từ khóa, ô lọc và lọc dưới cột) như API thật, rồi phân trang.
      const rows = EMPLOYEES.filter(row => FilterUtilities.match(pagingReq.filters ?? [], row));
      const { pageNumber = 0, pageSize = 10 } = pagingReq;
      return { items: rows.slice(pageNumber * pageSize, (pageNumber + 1) * pageSize), total: rows.length };
    },
    filter: {
      key: 'showcase-search-bar', cacheable: true,
      applyOn: this.searchApplyOn(),
      hideInlineFilter: !this.searchInlineFilter(),
      savedFilters: { key: 'showcase-search-bar' },
      search: {
        containFields: ['name', 'email'],
        placeholder: 'Họ tên, email…',
        filters: [
          { field: 'department', title: 'Phòng ban', type: 'values',
            option: { valueField: 'value', displayField: 'display', items: [
              { value: 'TECH', display: 'Công nghệ' }, { value: 'SALES', display: 'Kinh doanh' },
              { value: 'HR', display: 'Nhân sự' }, { value: 'FINANCE', display: 'Tài chính' },
              { value: 'MARKETING', display: 'Marketing' },
            ] } },
          { field: 'joinDate', title: 'Ngày vào làm', type: 'daterange' },
          // Ban đầu ẩn; người dùng bật lại ở Thiết lập › Bộ lọc (config.visible).
          { field: 'position', title: 'Chức vụ', type: 'string', invisible: true },
        ],
      },
    },
    columns: [
      { field: 'name', title: 'Họ và tên', type: 'string', width: '220px', fixed: true },
      { field: 'department', title: 'Phòng ban', type: 'string', width: '180px' },
      { field: 'position', title: 'Chức vụ', type: 'string', width: '220px' },
      { field: 'salary', title: 'Lương', type: 'number', width: '180px' },
      // Cột không lọc được: ô xám trong hàng lọc dưới tiêu đề.
      { field: 'joinDate', title: 'Ngày vào làm', type: 'date', width: '180px', filter: { disabled: true } },
    ],
    config: { visible: true },
    reload: { visible: true }, style: { maxHeight: '280px' },
  }));

  readonly filterOnChangeEvent = signal('Chưa có thay đổi');

  readonly employeeOption: SdTableOption<Employee> = {
    type: 'local',
    key: 'showcase-employee-table',
    items: () => EMPLOYEES,
    sort: { enable: true },
    paginate: { pageSize: 5, pages: [5, 10, 25] },
    config: { visible: true, resizable: true },
    index: { enabled: true },
    filler: { enabled: true },
    selector: {
      visible: true,
      actions: [
        { icon: 'mail', title: 'Gửi email', click: items => alert(`Gửi email tới ${items?.length} nhân viên`) },
        { icon: 'delete', title: 'Xóa', color: 'error', click: items => alert(`Xóa ${items?.length} nhân viên`) },
      ],
      message: items => `Đã chọn ${items?.length ?? 0} nhân viên`,
    },
    command: {
      align: 'right',
      commands: [
        { icon: 'edit', title: 'Sửa', click: (e: Employee) => alert(`Sửa: ${e.name}`) },
        { icon: 'delete', title: 'Xóa', color: 'error', click: (e: Employee) => alert(`Xóa: ${e.name}`) },
      ],
    },
    export: { visible: 'EXCEL' },
    columns: [
      { field: 'name', type: 'string', title: 'Họ và tên', width: '180px', sortable: true, filter: { operator: { enable: true, default: 'CONTAIN', list: ['CONTAIN', 'EQUAL', 'START_WITH', 'END_WITH', 'NULL', 'NOT_NULL'] } } },
      { field: 'email', type: 'string', title: 'Email', width: '220px' },
      {
        field: 'department', type: 'values', title: 'Phòng ban', width: '140px',
        option: {
          items: [
            { value: 'TECH', display: 'Công nghệ' },
            { value: 'SALES', display: 'Kinh doanh' },
            { value: 'HR', display: 'Nhân sự' },
            { value: 'FINANCE', display: 'Tài chính' },
            { value: 'MARKETING', display: 'Marketing' },
          ],
          valueField: 'value',
          displayField: 'display',
        },
      },
      { field: 'position', type: 'string', title: 'Chức vụ', width: '160px' },
      { field: 'salary', type: 'number', title: 'Lương', width: '140px', align: 'right', sortable: true, filter: { operator: { enable: true, default: 'GREATER_OR_EQUAL', list: ['EQUAL', 'GREATER_OR_EQUAL', 'LESS_OR_EQUAL'] } } },
      {
        field: 'status', type: 'values', title: 'Trạng thái', width: '130px',
        option: {
          items: [
            { value: 'ACTIVE', display: 'Đang làm việc' },
            { value: 'PROBATION', display: 'Thử việc' },
            { value: 'RESIGNED', display: 'Đã nghỉ' },
          ],
          valueField: 'value',
          displayField: 'display',
        },
        useBadge: (v: string) => v === 'ACTIVE'
          ? { title: 'Đang làm việc', color: 'success' }
          : v === 'PROBATION'
            ? { title: 'Thử việc', color: 'warning' }
            : { title: 'Đã nghỉ', color: 'error' },
      },
      { field: 'joinDate', type: 'date', title: 'Ngày vào', width: '130px' },
    ],
    style: { shadow: true, maxHeight: '460px' },
  };

  readonly productOption: SdTableOption<Product> = {
    type: 'local',
    items: () => PRODUCTS,
    sort: { enable: true },
    paginate: { pageSize: 5, hidePageSize: true },
    filler: { enabled: true },
    columns: [
      { field: 'code', type: 'string', title: 'Mã SP', width: '120px' },
      { field: 'name', type: 'string', title: 'Tên sản phẩm', width: '320px' },
      { field: 'amount', type: 'number', title: 'Giá bán (VND)', width: '160px', align: 'right' },
      {
        field: 'stock', type: 'number', title: 'Tồn kho', width: '120px', align: 'right',
        useBadge: (v: number) => v === 0
          ? { title: 'Hết hàng', color: 'error' }
          : v < 5
            ? { title: `${v} (sắp hết)`, color: 'warning' }
            : { title: `${v}`, color: 'success' },
      },
      { field: 'active', type: 'boolean', title: 'Kích hoạt', width: '120px', option: { displayOnTrue: 'Có', displayOnFalse: 'Không' } },
    ],
    style: { shadow: true },
  };

  readonly filterOnChangeOption: SdTableOption<Product> = {
    type: 'local',
    key: 'showcase-filter-on-change-table',
    items: () => PRODUCTS,
    sort: { enable: true },
    paginate: { pageSize: 5, hidePageSize: true },
    filler: { enabled: true },
    columns: [
      { field: 'code', type: 'string', title: 'Mã SP', width: '120px' },
      {
        field: 'name',
        type: 'string',
        title: 'Tên sản phẩm',
        width: '320px',
        filter: {
          default: '',
          onChange: value => this.recordFilterOnChange('Tên sản phẩm', value),
        },
      },
      {
        field: 'stock',
        type: 'number',
        title: 'Tồn kho',
        width: '120px',
        align: 'right',
        filter: {
          onChange: value => this.recordFilterOnChange('Tồn kho', value),
        },
      },
      {
        field: 'active',
        type: 'boolean',
        title: 'Kích hoạt',
        width: '120px',
        option: { displayOnTrue: 'Có', displayOnFalse: 'Không' },
      },
    ],
    style: { shadow: true },
  };

  readonly singleSelectOption: SdTableOption<Employee> = {
    type: 'local',
    items: () => EMPLOYEES.slice(0, 5),
    selector: { visible: true, single: true, message: items => `Đã chọn: ${items?.[0]?.name ?? '(chưa chọn)'}` },
    index: { enabled: true },
    filler: { enabled: true },
    columns: [
      { field: 'name', type: 'string', title: 'Họ tên', width: '200px' },
      { field: 'department', type: 'string', title: 'Phòng ban', width: '140px' },
      { field: 'position', type: 'string', title: 'Chức vụ', width: '180px' },
    ],
    style: { shadow: true },
  };

  readonly treeOption: SdTableOption<OrgNode> = {
    type: 'local',
    items: () => ORG,
    tree: { loadType: 'static', childrenKey: 'children', defaultExpanded: 1, indentSize: 16 },
    index: { enabled: true },
    filler: { enabled: true },
    // why: bật inline filter để demo search ở cấp con — gõ tên đơn vị con,
    // table giữ nhánh cha + tự bung tới node khớp (static + type 'local').
    columns: [
      { field: 'name', type: 'string', title: 'Đơn vị', width: '280px', filter: { default: '' } },
      { field: 'role', type: 'string', title: 'Cấp', width: '140px' },
      { field: 'headcount', type: 'number', title: 'Số nhân sự', width: '140px', align: 'right' },
    ],
    style: { shadow: true },
  };

  readonly treeLazyOption: SdTableOption<OrgNode> = {
    type: 'local',
    items: () => LAZY_ROOTS,
    tree: {
      loadType: 'lazy',
      indentSize: 16,
      // hasChildren: chỉ dòng thực sự có con mới hiện icon expand.
      hasChildren: row => !!LAZY_CHILDREN[row.id]?.length,
      // onExpandChildren: giả lập API trễ 800ms để thấy spinner loading khi bung.
      onExpandChildren: row =>
        new Promise<OrgNode[]>(resolve => setTimeout(() => resolve(LAZY_CHILDREN[row.id] ?? []), 800)),
    },
    index: { enabled: true },
    filler: { enabled: true },
    columns: [
      { field: 'name', type: 'string', title: 'Đơn vị', width: '280px' },
      { field: 'role', type: 'string', title: 'Cấp', width: '140px' },
      { field: 'headcount', type: 'number', title: 'Số nhân sự', width: '140px', align: 'right' },
    ],
    style: { shadow: true },
  };

  // Tree không bật index → chevron + indent nhúng vào cột data đầu (Đơn vị).
  readonly treeNoIndexOption: SdTableOption<OrgNode> = {
    type: 'local',
    items: () => ORG,
    tree: { loadType: 'static', childrenKey: 'children', defaultExpanded: 1, indentSize: 16 },
    filler: { enabled: true },
    columns: [
      { field: 'name', type: 'string', title: 'Đơn vị', width: '320px' },
      { field: 'role', type: 'string', title: 'Cấp', width: '160px' },
      { field: 'headcount', type: 'number', title: 'Số nhân sự', width: '160px', align: 'right' },
    ],
    style: { shadow: true },
  };

  readonly treeCommandIndentSize = signal(16);

  readonly treeCommandOption = computed<SdTableOption<OrgNode>>(() => ({
    type: 'local',
    key: 'showcase-tree-selector-command-table',
    items: () => ORG,
    tree: { loadType: 'static', childrenKey: 'children', defaultExpanded: true, indentSize: this.treeCommandIndentSize() },
    selector: {
      visible: true,
      actions: [
        { icon: 'download', title: 'Xuất đơn vị', click: items => alert(`Xuất ${items?.length ?? 0} đơn vị`) },
        { icon: 'account_tree', title: 'Gộp báo cáo', click: items => alert(`Gộp báo cáo cho ${items?.length ?? 0} đơn vị`) },
      ],
      message: items => `Đã chọn ${items?.length ?? 0} đơn vị`,
    },
    command: {
      align: 'right',
      commands: [
        {
          icon: row => row.children?.length ? 'account_tree' : 'person',
          title: row => `Xem ${this.describeOrgNode(row)}`,
          click: row => alert(`Xem ${this.describeOrgNode(row)}`),
        },
        {
          icon: 'add',
          title: 'Thêm đơn vị con',
          hidden: row => !row.children?.length,
          click: row => alert(`Thêm đơn vị con vào ${row.name}`),
        },
        {
          icon: 'delete',
          title: 'Xóa đơn vị lá',
          color: 'error',
          hidden: row => !!row.children?.length,
          click: row => alert(`Xóa ${row.name}`),
        },
      ],
    },
    filler: { enabled: true },
    columns: [
      { field: 'name', type: 'string', title: 'Đơn vị', width: '320px', filter: { default: '' } },
      { field: 'role', type: 'string', title: 'Cấp', width: '140px' },
      { field: 'headcount', type: 'number', title: 'Số nhân sự', width: '140px', align: 'right' },
    ],
    style: { shadow: true, maxHeight: '420px' },
  }));

  readonly groupOption: SdTableOption<Employee> = {
    type: 'local',
    items: () => EMPLOYEES,
    group: { fields: ['department'], collapsible: true },
    selector: { visible: true, message: items => `Đã chọn ${items?.length ?? 0} nhân viên` },
    filler: { enabled: true },
    columns: [
      { field: 'name', type: 'string', title: 'Họ tên', width: '200px' },
      { field: 'position', type: 'string', title: 'Chức vụ', width: '180px' },
      { field: 'salary', type: 'number', title: 'Lương', width: '140px', align: 'right' },
    ],
    style: { shadow: true },
  };

  // Demo "đơn hàng × khách hàng" — group orders theo customerName.
  readonly customerOrderOption: SdTableOption<Order> = {
    type: 'local',
    items: () => ORDERS,
    group: { fields: ['customerId'], collapsible: true },
    selector: {
      visible: true,
      message: items => `Đã chọn ${items?.length ?? 0} đơn`,
      actions: [
        { icon: 'print', title: 'In', click: items => alert(`In ${items?.length} đơn`) },
        { icon: 'send', title: 'Gửi mail', click: items => alert(`Gửi mail cho ${items?.length} đơn`) },
      ],
    },
    filler: { enabled: true },
    columns: [
      { field: 'code', type: 'string', title: 'Mã đơn', width: '120px' },
      { field: 'product', type: 'string', title: 'Sản phẩm', width: '260px' },
      { field: 'qty', type: 'number', title: 'SL', width: '80px', align: 'right' },
      { field: 'amount', type: 'number', title: 'Thành tiền', width: '160px', align: 'right' },
      { field: 'date', type: 'date', title: 'Ngày', width: '120px' },
    ],
    style: { shadow: true, maxHeight: '500px' },
  };

  readonly expandOption: SdTableOption<Task> = {
    type: 'local',
    items: () => TASKS,
    expand: { multiple: true },
    index: { enabled: true },
    filler: { enabled: true },
    columns: [
      { field: 'title', type: 'string', title: 'Task', width: '320px' },
      { field: 'assignee', type: 'string', title: 'Phụ trách', width: '140px' },
      { field: 'priority', type: 'string', title: 'Ưu tiên', width: '120px' },
      { field: 'progress', type: 'number', title: 'Tiến độ %', width: '120px', align: 'right' },
    ],
    style: { shadow: true },
  };

  readonly commandRightOption: SdTableOption<Product> = {
    type: 'local',
    items: () => PRODUCTS,
    filler: { enabled: true },
    command: {
      align: 'right',
      commands: [
        { icon: 'visibility', title: 'Xem', click: (p: Product) => alert(`Xem ${p.code}`) },
        { icon: 'edit', title: 'Sửa', disabled: (p: Product) => !p.active, click: (p: Product) => alert(`Sửa ${p.code}`) },
        { icon: 'delete', title: 'Xóa', color: 'error', disabled: (p: Product) => !p.active, click: (p: Product) => alert(`Xóa ${p.code}`) },
      ],
    },
    columns: [
      { field: 'code', type: 'string', title: 'Mã', width: '120px' },
      { field: 'name', type: 'string', title: 'Tên', width: '320px' },
      { field: 'amount', type: 'number', title: 'Giá', width: '160px', align: 'right' },
    ],
    style: { shadow: true },
  };

  readonly commandChildrenEvent = signal('Mở Thao tác thêm trên một dòng để thử menu con.');

  readonly commandChildrenOption: SdTableOption<Product> = {
    type: 'local',
    items: () => PRODUCTS,
    filler: { enabled: true },
    selector: {
      visible: true,
      actions: [{
        title: 'Xử lý đã chọn', icon: 'checklist', children: [
          { title: 'Kiểm kho', icon: 'inventory_2', click: rows => this.commandChildrenEvent.set('Kiểm kho ' + rows?.length + ' sản phẩm') },
          { title: 'Xóa', icon: 'delete', color: 'error', click: rows => this.commandChildrenEvent.set('Xóa ' + rows?.length + ' sản phẩm') },
        ],
      }],
    },
    command: {
      align: 'right',
      commands: [
        { icon: 'visibility', title: 'Xem nhanh', click: (p: Product) => this.commandChildrenEvent.set(`Xem nhanh ${p.code}`) },
        {
          icon: 'more_vert',
          title: 'Thao tác thêm',
          children: [
            { icon: 'content_copy', title: 'Nhân bản', click: (p: Product) => this.commandChildrenEvent.set(`Nhân bản ${p.code}`) },
            {
              icon: 'inventory_2',
              title: 'Kiểm kho',
              disabled: (p: Product) => p.stock === 0,
              click: (p: Product) => this.commandChildrenEvent.set(`Kiểm kho ${p.code}: ${p.stock}`),
            },
            {
              icon: 'block',
              title: 'Ngừng bán',
              color: 'warning',
              hidden: (p: Product) => !p.active,
              click: (p: Product) => this.commandChildrenEvent.set(`Ngừng bán ${p.code}`),
            },
            { icon: 'delete', title: 'Xóa', color: 'error', click: (p: Product) => this.commandChildrenEvent.set(`Xóa ${p.code}`) },
          ],
        },
      ],
    },
    columns: [
      { field: 'code', type: 'string', title: 'Mã', width: '120px' },
      { field: 'name', type: 'string', title: 'Tên', width: '320px' },
      { field: 'stock', type: 'number', title: 'Tồn', width: '100px', align: 'right' },
      { field: 'active', type: 'boolean', title: 'Kích hoạt', width: '120px', option: { displayOnTrue: 'Có', displayOnFalse: 'Không' } },
    ],
    style: { shadow: true },
  };

  readonly actionChildrenEvent = signal('Mở Xử lý đã chọn để thử action có children.');
  readonly actionChildrenOption: SdTableOption<Product> = {
    type: 'local',
    items: () => PRODUCTS.slice(0, 4),
    rowKey: 'id',
    filler: { enabled: true },
    columns: [
      { field: 'code', type: 'string', title: 'Mã', width: '120px' },
      { field: 'name', type: 'string', title: 'Tên sản phẩm', width: '320px' },
      { field: 'stock', type: 'number', title: 'Tồn kho', width: '100px' },
    ],
    selector: {
      visible: true,
      defaultSelected: row => row.id === PRODUCTS[0].id,
      message: rows => `Đã chọn ${rows?.length ?? 0} sản phẩm`,
      actions: [{
        title: 'Xử lý đã chọn', icon: 'checklist', children: [
          { title: 'Kiểm kho', icon: 'inventory_2', click: rows => this.actionChildrenEvent.set('Kiểm kho: ' + rows?.map(row => row.code).join(', ')) },
          { title: 'Xuất danh sách', icon: 'download', click: rows => this.actionChildrenEvent.set('Xuất danh sách: ' + rows?.map(row => row.code).join(', ')) },
        ],
      }],
    },
  };
  readonly reorderOption: SdTableOption<Product> = {
    type: 'local',
    items: () => [...PRODUCTS],
    rowReorder: {
      enabled: true,
      onChange: (rows, moved, from, to) => console.log(`Reordered ${moved.name} from ${from} to ${to}`, rows),
    },
    filler: { enabled: true },
    columns: [
      { field: 'code', type: 'string', title: 'Mã', width: '120px' },
      { field: 'name', type: 'string', title: 'Tên', width: '320px' },
      { field: 'stock', type: 'number', title: 'Tồn', width: '100px', align: 'right' },
    ],
    style: { shadow: true },
  };

  // why: dùng signal cho items để nút "thêm dòng" trong header command có thứ để tác động thật,
  // thay vì chỉ là một nút trang trí.
  readonly commandHeaderRows = signal<Employee[]>(EMPLOYEES.slice(0, 3));
  readonly commandHeaderOption: SdTableOption<Employee> = {
    type: 'local',
    items: () => this.commandHeaderRows(),
    paginate: { hidden: true },
    commands: [
      { icon: 'edit', title: 'Sửa', click: () => undefined },
      { icon: 'delete', title: 'Xoá', click: row => this.commandHeaderRows.update(rows => rows.filter(e => e.id !== row.id)) },
    ],
    columns: [
      { field: 'name', type: 'string', title: 'Nhân sự', width: '260px' },
      { field: 'department', type: 'string', title: 'Phòng', width: '140px' },
      { field: 'position', type: 'string', title: 'Chức vụ' },
    ],
    style: { shadow: true },
  };

  readonly customCellOption: SdTableOption<Employee> = {
    type: 'local',
    items: () => EMPLOYEES.slice(0, 6),
    filler: { enabled: true },
    columns: [
      { field: 'name', type: 'string', title: 'Nhân sự', width: '260px' },
      { field: 'department', type: 'string', title: 'Phòng', width: '140px' },
      { field: 'status', type: 'string', title: 'Trạng thái', width: '160px' },
    ],
    style: { shadow: true },
  };

  readonly footerOption: SdTableOption<Employee> = {
    type: 'local',
    items: () => EMPLOYEES,
    filler: { enabled: true },
    columns: [
      { field: 'name', type: 'string', title: 'Họ tên', width: '200px' },
      { field: 'department', type: 'string', title: 'Phòng', width: '140px' },
      { field: 'salary', type: 'number', title: 'Lương', width: '180px', align: 'right' },
    ],
    style: { shadow: true },
  };

  readonly noFillerOption: SdTableOption<Product> = {
    type: 'local',
    items: () => PRODUCTS,
    selector: { visible: true },
    index: { enabled: true },
    // filler: KHÔNG bật → so sánh visual với các demo trên (cột utility sẽ bị browser nới rộng).
    columns: [
      { field: 'code', type: 'string', title: 'Mã', width: '120px' },
      { field: 'name', type: 'string', title: 'Tên', width: '320px' },
    ],
    style: { shadow: true },
  };

  readonly preserveSelectionOption: SdTableOption<Employee> = {
    type: 'local',
    items: () => EMPLOYEES,
    sort: { enable: true },
    paginate: { pageSize: 3, pages: [3, 5, 8] },
    filler: { enabled: true },
    selector: {
      visible: true,
      preserveSelection: true,
      actions: [
        { icon: 'mail', title: 'Gửi email', click: items => alert(`Gửi email tới ${items?.length} nhân viên: ${items?.map(e => e.name).join(', ')}`) },
      ],
      message: items => `Đã chọn ${items?.length ?? 0} nhân viên xuyên trang`,
    },
    columns: [
      { field: 'name', type: 'string', title: 'Họ tên', width: '200px', sortable: true },
      { field: 'department', type: 'string', title: 'Phòng', width: '140px' },
      { field: 'position', type: 'string', title: 'Chức vụ', width: '180px' },
    ],
    style: { shadow: true },
  };

  readonly serverOption: SdTableOption<Employee> = {
    type: 'server',
    items: async (_filterReq, pagingReq) => {
      // Mock fetch: chia EMPLOYEES theo pagingReq để minh hoạ kiểu server-side.
      await new Promise(r => setTimeout(r, 300));
      const page = pagingReq?.pageNumber ?? 0;
      const size = pagingReq?.pageSize ?? 3;
      return { items: EMPLOYEES.slice(page * size, (page + 1) * size), total: EMPLOYEES.length };
    },
    paginate: { pageSize: 3, pages: [3, 5, 8] },
    sort: { enable: true },
    filler: { enabled: true },
    columns: [
      { field: 'name', type: 'string', title: 'Họ tên', width: '200px', sortable: true },
      { field: 'department', type: 'string', title: 'Phòng', width: '160px' },
      { field: 'salary', type: 'number', title: 'Lương', width: '160px', align: 'right', sortable: true },
    ],
    style: { shadow: true },
  };

  readonly mobileLog = signal('Chưa có thao tác.');
  readonly mobileOption: SdTableOption<Employee> = {
    type: 'local', rowKey: 'id', items: () => EMPLOYEES,
    mobile: { rowLabel: row => `NV-${row.id} · ${row.name}` },
    sort: { enable: true }, paginate: { pageSize: 3, pages: [3, 5, 8] },
    reload: { visible: true }, export: { visible: 'ALL' },
    selector: {
      visible: true, preserveSelection: true, disabled: row => row?.status === 'PROBATION',
      actions: [
        { title: 'Duyệt', icon: 'check', color: 'success', hidden: row => row?.status === 'RESIGNED', click: async rows => {
          await new Promise(resolve => setTimeout(resolve, 350));
          this.recordMobile('Duyệt selection', rows?.map(row => row.id) ?? []);
        } },
        { title: 'Xuất', icon: 'download', click: rows => this.recordMobile('Xuất selection', rows?.map(row => row.id) ?? []) },
        { title: 'Gắn nhãn', icon: 'label', click: rows => this.recordMobile('Gắn nhãn selection', rows?.map(row => row.id) ?? []) },
        { title: 'Báo cáo', icon: 'folder', children: [
          { title: 'Tổng hợp theo phòng ban', icon: 'summarize', click: rows => this.recordMobile('Báo cáo phòng ban', rows?.map(row => row.id) ?? []) },
          { title: 'Đối chiếu dữ liệu nhân viên đã chọn', icon: 'compare', click: rows => this.recordMobile('Đối chiếu', rows?.map(row => row.id) ?? []) },
        ] },
      ],
    },
    command: { commands: [
      { title: 'Xem', icon: 'visibility', click: row => this.recordMobile('Xem dòng', [row.id]) },
      { title: 'Duyệt', icon: 'check', color: 'success', disabled: row => row.id === 2, click: row => this.recordMobile('Duyệt dòng', [row.id]) },
      { title: 'Hồ sơ', icon: 'folder', children: [
        { title: 'Lịch sử điều chuyển và thay đổi chức vụ', icon: 'history', click: row => this.recordMobile('Lịch sử', [row.id]) },
        { title: 'Hợp đồng', icon: 'description', disabled: row => !row.active, click: row => this.recordMobile('Hợp đồng', [row.id]) },
      ] },
      { title: 'Lệnh có điều kiện bất đồng bộ', icon: 'schedule', hidden: async row => row.id !== 1, click: row => this.recordMobile('Lệnh async', [row.id]) },
    ] },
    columns: [
      { field: 'name', title: 'Họ tên', type: 'string', sortable: true },
      { field: 'department', title: 'Phòng ban', type: 'string' },
      { field: 'salary', title: 'Lương', type: 'number', sortable: true },
    ],
    expand: { multiple: true, onExpand: row => row },
    style: { maxHeight: '640px' },
  };

  readonly mobileServerOption: SdTableOption<Employee> = {
    ...this.mobileOption, type: 'server',
    items: async request => {
      await new Promise(resolve => setTimeout(resolve, 250));
      const name = String(request.rawColumnFilter.name ?? '').toLocaleLowerCase();
      const rows = EMPLOYEES.filter(row => row.name.toLocaleLowerCase().includes(name));
      if (request.orderDirection && request.orderBy) {
        const direction = request.orderDirection === 'ASC' ? 1 : -1;
        if (request.orderBy === 'salary') rows.sort((a, b) => direction * (a.salary - b.salary));
        if (request.orderBy === 'name') rows.sort((a, b) => direction * a.name.localeCompare(b.name));
      }
      return { items: rows.slice(request.pageNumber * request.pageSize, (request.pageNumber + 1) * request.pageSize).map(row => ({ ...row })), total: rows.length };
    },
  };
  readonly mobileSingleOption: SdTableOption<Employee> = {
    ...this.mobileOption, type: 'local', items: () => EMPLOYEES.slice(0, 2), command: undefined,
    selector: { visible: true, single: true, defaultSelected: row => row.id === 2 },
    filter: { disabled: true }, reload: { visible: false }, export: undefined,
  };
  readonly mobileNoActionsOption: SdTableOption<Employee> = {
    ...this.mobileSingleOption, selector: { visible: true },
  };
  readonly mobileCommandsOnlyOption: SdTableOption<Employee> = {
    ...this.mobileSingleOption, selector: { visible: false }, command: this.mobileOption.command,
  };

  recordMobile(action: string, ids: number[]): void { this.mobileLog.set(`${action}: [${ids.join(', ')}]`); }

  addCommandHeaderRow(): void {
    this.commandHeaderRows.update(rows => {
      const next = EMPLOYEES[rows.length % EMPLOYEES.length];
      // Cấp id mới để bảng không trùng key khi vòng lại danh sách mẫu.
      return [...rows, { ...next, id: Math.max(0, ...rows.map(e => e.id)) + 1 }];
    });
  }

  totalSalary(items: SdTableItem<Employee>[]): number {
    return (items || []).reduce((sum, e) => sum + (e?.data?.salary ?? 0), 0);
  }

  totalOrderAmount(orders: Order[]): number {
    return (orders || []).reduce((sum, o) => sum + (o?.amount ?? 0), 0);
  }

  recordFilterOnChange(label: string, value: unknown): void {
    const displayValue = this.formatFilterValue(value);
    this.filterOnChangeEvent.set(`${label}: ${displayValue}`);
  }

  formatFilterValue(value: unknown): string {
    if (value === null || value === undefined || value === '') return '(trống)';
    if (value instanceof Date) return value.toLocaleDateString('vi-VN');
    if (Array.isArray(value)) return value.map(item => this.formatFilterValue(item)).join(', ');
    if (typeof value === 'object') return JSON.stringify(value);
    return `${value}`;
  }

  increaseTreeCommandIndent(): void {
    this.treeCommandIndentSize.update(value => Math.min(value + 4, 32));
  }

  decreaseTreeCommandIndent(): void {
    this.treeCommandIndentSize.update(value => Math.max(value - 4, 8));
  }

  describeOrgNode(row: OrgNode): string {
    return `${row.name} (${row.role}, ${row.headcount} nhân sự)`;
  }
}
