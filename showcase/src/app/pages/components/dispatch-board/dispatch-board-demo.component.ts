import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DemoPageComponent, DemoSectionComponent } from '../../../shared/demo-page.component';
import { DispatchBoardPagedExampleComponent } from './examples/dispatch-board-paged.example';
import { DispatchBoardVehiclesExampleComponent } from './examples/dispatch-board-vehicles.example';

@Component({
  selector: 'app-dispatch-board-demo',
  standalone: true,
  imports: [DemoPageComponent, DemoSectionComponent, DispatchBoardVehiclesExampleComponent, DispatchBoardPagedExampleComponent],
  template: `<demo-page
    #demoPage
    title="Dispatch Board"
    description="Hàng chờ việc chưa giao cạnh lịch nguồn lực: chọn việc rồi đặt vào ô trống; mỗi dòng có thanh tải.">
    @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-dieu-phoi-xe-giao-hang') {
      <demo-section
        heading="Điều phối xe giao hàng"
        data-example-typescript="./examples/dispatch-board-vehicles.example.ts"
        data-example-template="./examples/dispatch-board-vehicles.example.html"
        data-example-style="./examples/dispatch-board-example.scss"
        [props]="[
          { name: 'queue', value: '8 đơn · 1 đã khoá' },
          { name: 'assignable', value: 'trọng lượng ≤ tải trọng' },
          { name: 'capacity', value: 'tấn' },
          { name: 'suggest', value: 'Gán cho…' },
          { name: 'onAssign', value: 'true | false | cancel | throw | chậm' },
        ]"
        note="Bấm tên đơn để chọn, rồi bấm hoặc quét một ô trống của xe; xe chở không nổi đơn thì hàng đó bị chặn và ghi lý do. Nút ⋯ (hoặc Shift+F10) mở Gán cho… với các xe còn nhiều chỗ. Xe B-09 luôn bị máy chủ giả lập từ chối: dải lỗi có Thử lại. Delete trên một chuyến trả đơn về hàng chờ. Nút 150 xe × 200 việc dựng dữ liệu nặng để đo hiệu năng. Cột tài liệu hẹp hơn 900px nên bảng ở dạng thu gọn; mở rộng ví dụ để thấy hàng chờ cạnh lịch.">
        <app-dispatch-board-vehicles-example></app-dispatch-board-vehicles-example>
      </demo-section>
    }
    @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-hang-cho-nap-theo-trang') {
      <demo-section
        heading="Hàng chờ nạp theo trang"
        data-example-typescript="./examples/dispatch-board-paged.example.ts"
        data-example-template="./examples/dispatch-board-paged.example.html"
        data-example-style="./examples/dispatch-board-example.scss"
        [props]="[
          { name: 'option.queue', value: 'pageSize 5 · cursor · total' },
          { name: 'keyword', value: 'chờ 300ms rồi nạp lại' },
          { name: 'sdLoadError', value: 'queue | schedule' },
        ]"
        note="Hàng chờ nạp 5 đơn mỗi lần, Xem thêm nạp trang sau. Ô Tìm việc nạp lại từ đầu sau 300ms. Hai nút dựng trạng thái lỗi (có Thử lại) và rỗng.">
        <app-dispatch-board-paged-example></app-dispatch-board-paged-example>
      </demo-section>
    }
  </demo-page>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DispatchBoardDemoComponent {}
