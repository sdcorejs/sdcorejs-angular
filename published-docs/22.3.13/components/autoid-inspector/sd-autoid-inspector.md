# SdAutoidInspector

`@sdcorejs/angular/components/autoid-inspector`

Inspector cho dev và QC kiểm tra `data-autoid`, lấy ngữ cảnh theo từng màn hình và xuất gói nhiều bước cho công cụ sinh test case. Bảng điều khiển neo phải, cho phép thao tác với app trong lúc mở. Clipboard, tải file và lưu gói đều xử lý cục bộ trong trình duyệt.

## Cài vào ứng dụng

```ts
import { Component, isDevMode } from '@angular/core';
import { SdAutoidInspector } from '@sdcorejs/angular/components/autoid-inspector';

@Component({
  imports: [SdAutoidInspector],
  template: `<sd-autoid-inspector [disabled]="production" />`,
})
export class App {
  readonly production = !isDevMode();
}
```

- `disabled` mặc định `false`. Dùng `<sd-autoid-inspector />` để bật Inspector hoặc `<sd-autoid-inspector disabled />` để ẩn nút mở, đóng panel và gỡ highlight. Đổi về `false` để hiện lại nút mở.
- Khi nâng cấp từ 3.10, với cờ boolean, đổi `[enabled]="showInspector"` thành `[disabled]="!showInspector"`. Bỏ thuộc tính `enabled` hoặc `[enabled]="true"`. Đổi `enabled="false"` hoặc `[enabled]="false"` thành `disabled`. Angular có thể giữ `enabled="false"` cũ như một thuộc tính HTML tĩnh và vẫn mở Inspector.
- Nếu cờ cũ có thể là chuỗi hoặc `null`, hãy giữ quy tắc ép kiểu của Angular trước khi đảo giá trị. Import `booleanAttribute` từ `@angular/core`, khai báo `readonly asBoolean = booleanAttribute;` trong component và dùng `[disabled]="!asBoolean(flag)"`.
- `[config]` nhận `SdAutoidInspectorConfiguration`. Dùng `SD_AUTOID_INSPECTOR_CONFIGURATION` để đặt mặc định cho ứng dụng. Giá trị tại component có ưu tiên, riêng `extraRequireSelectors` được hợp nhất.

| Trường config | Mặc định | Công dụng |
| --- | --- | --- |
| `root?: HTMLElement` | `document.body` | Vùng quét khi ứng dụng không có pane tab đang mở. |
| `extraRequireSelectors?: string[]` | `[]` | Selector ứng dụng muốn audit thiếu AutoID ngoài tập Core UI mặc định. |
| `includeOverlays?: boolean` | `true` | Thêm pane CDK đang mở vào phạm vi quét, từ mới nhất đến cũ nhất. |
| `includeShell?: boolean` | `false` | Khi vùng trang hẹp hơn `body`, thêm khung app ngoài vùng trang và outlet. |

## Phạm vi và thao tác

Khi dùng `sd-tab-router-outlet`, Inspector quét pane đang mở. Các pane giữ sống ở tab khác được loại khỏi danh sách, duplicate audit và highlight. Overlay đang mở có nhóm riêng ở đầu. Thành phần nằm trong `sd-table` có nhóm bảng ngay sau nhóm chứa bảng. Inspector tự loại các control của mình khỏi phạm vi.

- **Quét lại** khi dữ liệu trên trang vừa thay đổi. Đổi tab hoặc mở, đóng overlay sẽ cập nhật tự động sau 150 ms khi panel hoặc highlight đang hoạt động.
- **Highlight** dùng viền xanh cho AutoID duy nhất, đỏ khi trùng, vàng đứt khi thiếu. Hover hoặc focus hàng làm nổi phần tử tương ứng. Đóng panel giữ highlight để có thể quay lại app và xem locator.
- **Xem** trên dải cảnh báo lọc các hàng thiếu hoặc trùng. Ô tìm lọc theo tên, AutoID hoặc loại phần tử. Phần tử ẩn vẫn có trong phạm vi và được đánh dấu `ẩn`.
- **Chọn trên trang** định vị phần tử dưới con trỏ. Click để mở nhóm, chọn hàng và cuộn danh sách. Click này chỉ chọn locator. `Escape` thoát chế độ chọn trước, rồi đóng panel ở lần bấm tiếp theo.

## Gói nhiều bước

Bỏ chọn **Xuất** ở các nhóm không cần lấy. **Thêm bước** quét lại màn hình và chụp những nhóm đang bật. Đổi tab hoặc mở hộp thoại để chụp bước kế tiếp. Tên bước mặc định lấy từ tab và tên overlay trên cùng. Nếu gói đang trống, **Xuất cho AI** chụp màn hiện tại trước khi mở bản xem trước.

Gói giữ bước và nội dung **Yêu cầu, tiêu chí chấp nhận** trong `sessionStorage` tới khi đóng tab trình duyệt. Có thể bỏ từng bước ở màn xuất.

| Định dạng | Nội dung |
| --- | --- |
| **Markdown cho AI** | Trang, URL, route params, bảng theo nhóm, trạng thái và cảnh báo AutoID ở từng bước. |
| **JSON** | Dạng `{ version: 2, meta, steps }`. Mỗi bước có `regions[].elements`, gồm locator, giá trị, thuộc tính DOM và trạng thái hiển thị. |
| **CSV** | Các cột `step,region,stt,name,tag,autoid,xpath,required,maxlength,pattern,state,value,visible`. |

## Public API

Component dùng signal inputs và không có output. Các phương thức có thể gọi qua `ViewChild(SdAutoidInspector)`.

| Phương thức | Hành vi |
| --- | --- |
| `openPanel()`, `closePanel()`, `togglePanel()` | Điều khiển panel. |
| `refresh()`, `toggleHighlight()` | Cập nhật phạm vi quét hoặc bật/tắt highlight. |
| `copyXpath(autoid)` | Sao chép XPath theo `data-autoid`. |
| `captureStep(label?)`, `removeStep(id)`, `clearSteps()` | Quản lý gói theo phiên. |
| `copyBundle(format)`, `exportBundle(format)` | Xử lý nội dung theo `format: 'md' \| 'json' \| 'csv'`. |
| `startPick()`, `stopPick()` | Bật hoặc tắt chọn phần tử trên trang khi panel mở. |

## Thuộc tính DOM cho automation

- `[data-autoid="sd-autoid-inspector-fab"]` có `data-opened` và được ẩn khi panel mở.
- `[data-autoid="sd-autoid-inspector-panel"]` có `data-view="list|export"`, `data-highlight-on`, `data-picking`, `data-element-count`, `data-missing-count`, `data-duplicate-count`, `data-step-count`.
- Kiểm tra `visible` trong JSON v2 trước khi lập test cho phần tử ẩn.
