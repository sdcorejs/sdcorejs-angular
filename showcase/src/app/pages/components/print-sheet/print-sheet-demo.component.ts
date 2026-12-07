import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DemoPageComponent, DemoSectionComponent } from '../../../shared/demo-page.component';
import { PrintSheetDarkExampleComponent } from './examples/print-sheet-dark.example';
import { PrintSheetParcelExampleComponent } from './examples/print-sheet-parcel.example';
import { PrintSheetReceiptExampleComponent } from './examples/print-sheet-receipt.example';
import { PrintSheetSheetOfLabelsExampleComponent } from './examples/print-sheet-sheet-of-labels.example';
import { PrintSheetStatesExampleComponent } from './examples/print-sheet-states.example';

@Component({
  selector: 'app-print-sheet-demo',
  standalone: true,
  imports: [
    DemoPageComponent,
    DemoSectionComponent,
    PrintSheetReceiptExampleComponent,
    PrintSheetParcelExampleComponent,
    PrintSheetSheetOfLabelsExampleComponent,
    PrintSheetStatesExampleComponent,
    PrintSheetDarkExampleComponent,
  ],
  template: `<demo-page
    #demoPage
    title="Print Sheet"
    description="Khung in theo khổ giấy: xem trước theo trang, in phiếu hoặc nhãn lặp, chỉ phần trong khung lên giấy; ứng dụng không cần CSS in riêng.">
    @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-phieu-thu-kho-a5') {
      <demo-section
        heading="Phiếu thu khổ A5"
        data-example-typescript="./examples/print-sheet-receipt.example.ts"
        data-example-template="./examples/print-sheet-receipt.example.html"
        data-example-style="./examples/print-sheet-example.scss"
        [props]="[
          { name: 'paper', value: 'A5' },
          { name: 'papers', value: 'A5 | A4' },
          { name: 'ng-content', value: 'template' },
        ]"
        note="Nội dung chiếu vào là trang in; đổi khổ ở toolbar. Mỗi trang chỉ có một khung in hoạt động: ví dụ khác giữ khung thì bấm Mở khung in ở đây.">
        <app-print-sheet-receipt-example></app-print-sheet-receipt-example>
      </demo-section>
    }
    @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-nhan-kien-100-150-mm') {
      <demo-section
        heading="Nhãn kiện 100×150 mm"
        data-example-typescript="./examples/print-sheet-parcel.example.ts"
        data-example-template="./examples/print-sheet-parcel.example.html"
        data-example-style="./examples/print-sheet-example.scss"
        [props]="[
          { name: 'paper', value: 'label-100x150' },
          { name: 'sdPrintLabel', value: 'ng-template' },
          { name: 'sdPrintToolbar', value: 'template' },
        ]"
        note="Mỗi nhãn một trang; khối nét đứt giữ chỗ cho mã vạch. Nút ở toolbar đổi giữa 3 và 200 kiện mẫu.">
        <app-print-sheet-parcel-example></app-print-sheet-parcel-example>
      </demo-section>
    }
    @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-to-nhan-a4-3-8-dung-do') {
      <demo-section
        heading="Tờ nhãn A4 3×8 dùng dở"
        data-example-typescript="./examples/print-sheet-sheet-of-labels.example.ts"
        data-example-template="./examples/print-sheet-sheet-of-labels.example.html"
        data-example-style="./examples/print-sheet-example.scss"
        [props]="[
          { name: 'paper', value: 'a4-3x8' },
          { name: 'startAt', value: 'two-way' },
          { name: 'copies', value: 'two-way' },
        ]"
        note="24 ô mỗi trang, 5 ô đầu đã dùng nên in từ ô 6; bản sao của một mã nằm cạnh nhau. Nút ở toolbar đổi giữa 30 và 240 mã mẫu.">
        <app-print-sheet-sheet-of-labels-example></app-print-sheet-sheet-of-labels-example>
      </demo-section>
    }
    @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-trang-thai-chuan-bi-rong-nhan-loi') {
      <demo-section
        heading="Trạng thái: chuẩn bị, rỗng, nhãn lỗi"
        data-example-typescript="./examples/print-sheet-states.example.ts"
        data-example-template="./examples/print-sheet-states.example.html"
        data-example-style="./examples/print-sheet-example.scss"
        [props]="[
          { name: 'ready', value: 'false' },
          { name: 'progress', value: '{ done, total }' },
          { name: 'fail()', value: 'method' },
          { name: 'sdError', value: '{ index, message }' },
        ]"
        note="Nhãn 4 và 9 có mã sai nên gọi fail(): bị loại khỏi bản in và được đếm ở cảnh báo. Hai nút ở toolbar bật trạng thái đang chuẩn bị và danh sách rỗng.">
        <app-print-sheet-states-example></app-print-sheet-states-example>
      </demo-section>
    }
    @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-dark-mode') {
      <demo-section
        heading="Dark mode"
        data-example-typescript="./examples/print-sheet-dark.example.ts"
        data-example-template="./examples/print-sheet-dark.example.html"
        data-example-style="./examples/print-sheet-example.scss"
        [props]="[
          { name: 'data-sd-theme', value: 'dark' },
          { name: 'orientation', value: 'landscape' },
        ]"
        note="Toolbar và nền xem trước theo theme tối; trang giấy vẫn trắng và bản in luôn chữ đen trên nền trắng.">
        <app-print-sheet-dark-example></app-print-sheet-dark-example>
      </demo-section>
    }
  </demo-page>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrintSheetDemoComponent {}
