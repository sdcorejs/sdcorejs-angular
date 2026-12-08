import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DemoPageComponent, DemoSectionComponent } from '../../../shared/demo-page.component';
import { ViewTabsCountsExampleComponent } from './examples/view-tabs-counts.example';
import { ViewTabsManyExampleComponent } from './examples/view-tabs-many.example';
import { ViewTabsOrdersExampleComponent } from './examples/view-tabs-orders.example';
import { ViewTabsPillExampleComponent } from './examples/view-tabs-pill.example';
import { ViewTabsStoreErrorExampleComponent } from './examples/view-tabs-store-error.example';

@Component({
  selector: 'app-view-tabs-demo',
  standalone: true,
  imports: [
    DemoPageComponent,
    DemoSectionComponent,
    ViewTabsOrdersExampleComponent,
    ViewTabsCountsExampleComponent,
    ViewTabsStoreErrorExampleComponent,
    ViewTabsPillExampleComponent,
    ViewTabsManyExampleComponent,
  ],
  template: `<demo-page
    #demoPage
    title="View Tabs"
    description="Chế độ xem đã lưu phía trên danh sách: mỗi tab là một bộ lọc có số đếm; lưu, đổi tên, xoá chế độ xem riêng và hoàn tác.">
    @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-hang-doi-don-hang') {
      <demo-section
        heading="Hàng đợi đơn hàng"
        data-example-typescript="./examples/view-tabs-orders.example.ts"
        data-example-template="./examples/view-tabs-orders.example.html"
        data-example-style="./examples/view-tabs-example.scss"
        [props]="[
          { name: 'sdChange', value: 'setFilter + reloadFirstPage' },
          { name: 'current', value: 'bộ lọc bảng đang áp dụng' },
          { name: 'store', value: 'sdLocalViewStore (mặc định)' },
          { name: 'maxVisible', value: '5' },
        ]"
        note="Mở một tab thì bảng đổi dòng. Sửa bộ lọc cột Trạng thái hoặc Đơn vị giao thì hiện Đã sửa bộ lọc; Lưu thành mới… thêm chế độ xem riêng vào localStorage của trình duyệt. Trên tab riêng: F2 đổi tên, Delete xoá rồi Hoàn tác.">
        <app-view-tabs-orders-example></app-view-tabs-orders-example>
      </demo-section>
    }
    @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-so-dem-tai-va-loi') {
      <demo-section
        heading="Số đếm tải và lỗi"
        data-example-typescript="./examples/view-tabs-counts.example.ts"
        data-example-template="./examples/view-tabs-counts.example.html"
        data-example-style="./examples/view-tabs-example.scss"
        [props]="[
          { name: 'count', value: '(view, signal) => Promise<number>' },
          { name: 'density', value: 'compact' },
          { name: 'refreshCounts()', value: 'đếm lại' },
        ]"
        note="Số đếm tải tối đa ba view cùng lúc, hiện ··· khi đang tải và ! khi lỗi; số lớn rút gọn theo ngôn ngữ. Giao trễ luôn đếm lỗi nhưng vẫn mở được.">
        <app-view-tabs-counts-example></app-view-tabs-counts-example>
      </demo-section>
    }
    @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-store-loi') {
      <demo-section
        heading="Store lỗi"
        data-example-typescript="./examples/view-tabs-store-error.example.ts"
        data-example-template="./examples/view-tabs-store-error.example.html"
        data-example-style="./examples/view-tabs-example.scss"
        [props]="[
          { name: 'store', value: 'mọi lời gọi lỗi 503' },
          { name: 'sdStoreError', value: '{ action, error }' },
        ]"
        note="Không tải được chế độ xem riêng thì các tab hệ thống vẫn dùng được. Lưu thành mới… báo lỗi ngay trong hộp thoại và giữ hộp thoại mở.">
        <app-view-tabs-store-error-example></app-view-tabs-store-error-example>
      </demo-section>
    }
    @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-dang-pill-trong-khung-hep') {
      <demo-section
        heading="Dạng pill trong khung hẹp"
        data-example-typescript="./examples/view-tabs-pill.example.ts"
        data-example-template="./examples/view-tabs-pill.example.html"
        data-example-style="./examples/view-tabs-example.scss"
        [props]="[
          { name: 'appearance', value: 'pill' },
          { name: 'store', value: 'store tự viết' },
          { name: 'disabled', value: 'disabledReason' },
        ]"
        note="Khung dưới 600px: dải tab cuộn ngang và các thao tác gom vào nút ⋮. Kiểm kê bị khoá, di chuột hoặc focus để đọc lý do.">
        <app-view-tabs-pill-example></app-view-tabs-pill-example>
      </demo-section>
    }
    @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-50-che-do-xem') {
      <demo-section
        heading="50 chế độ xem"
        data-example-typescript="./examples/view-tabs-many.example.ts"
        data-example-template="./examples/view-tabs-many.example.html"
        data-example-style="./examples/view-tabs-example.scss"
        [props]="[
          { name: 'views', value: '50' },
          { name: 'counts', value: 'số có sẵn' },
        ]"
        note="Tab không vừa bề ngang vào menu Thêm (n); tab đang mở luôn ở trên dải.">
        <app-view-tabs-many-example></app-view-tabs-many-example>
      </demo-section>
    }
  </demo-page>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ViewTabsDemoComponent {}
