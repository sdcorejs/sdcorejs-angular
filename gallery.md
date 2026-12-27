# Ảnh và cây trợ năng của nút mở bộ lọc

[Tổng hợp](README.md) · [Mã kiểm thử](consumer/browser.mjs) · [Trước sửa](https://github.com/sdcorejs/sdcorejs-angular/commit/96610f36209b4e4d609a0b23d50884937e84b773) · [Sau sửa](https://github.com/sdcorejs/sdcorejs-angular/commit/e64ab383842de6bbfae42feb2a23b169f0025cf9)

Mỗi hàng có ảnh và tên lấy từ nút HTML thật. Tệp DOM kèm theo ghi cây trợ năng Playwright, thuộc tính nút và phần tử đang giữ focus. Khi hộp lọc đang mở, tên trong cột cuối là thuộc tính của nút ở lớp phía sau. Khi thiếu tên, kiểm tra role cũng trả về tên rỗng.

Pixel 7 giả lập có viewport 412×839, desktop là 1280×720. Ảnh PNG chụp toàn trang theo pixel CSS trong Chrome 159.0.8154.113. Mỗi ca bắt đầu với một ngữ cảnh mới. Các ca chờ bản dịch chỉ giữ yêu cầu mô-đun tiếng Việt cho đến sau bước chụp đầu tiên trên mobile.

## Trước sửa

[Kết quả từng ca](ui/before/results.json)

### Pixel 7 · bảng thường · tải chậm

[DOM, focus và cây trợ năng](ui/before/pixel7/table-slow/accessibility.json)

| Thao tác | Ảnh | Tên nút |
|---|---|---|
| Giữ tệp bản dịch tiếng Việt, focus tại nút | [01-pending](ui/before/pixel7/table-slow/01-pending.png) | **Thiếu tên** |
| Đã nạp tiếng Việt | [02-ready](ui/before/pixel7/table-slow/02-ready.png) | **Thiếu tên** |
| Sau khi đổi sang tiếng Anh | [03-en](ui/before/pixel7/table-slow/03-en.png) | **Thiếu tên** |

### Pixel 7 · cấu hình thẻ · tải chậm

[DOM, focus và cây trợ năng](ui/before/pixel7/cards-slow/accessibility.json)

| Thao tác | Ảnh | Tên nút |
|---|---|---|
| Giữ tệp bản dịch tiếng Việt, focus tại nút | [01-pending](ui/before/pixel7/cards-slow/01-pending.png) | **Thiếu tên** |
| Đã nạp tiếng Việt | [02-ready](ui/before/pixel7/cards-slow/02-ready.png) | Bộ lọc, 0 đang lọc |
| Sau khi đổi sang tiếng Anh | [03-en](ui/before/pixel7/cards-slow/03-en.png) | Filters, 0 active |

### Desktop · bảng thường · tải chậm

[DOM, focus và cây trợ năng](ui/before/desktop/table-slow/accessibility.json)

| Thao tác | Ảnh | Tên nút |
|---|---|---|
| Không có nút mở bộ lọc mobile | [01-no-opener](ui/before/desktop/table-slow/01-no-opener.png) | Không hiện |

### Desktop · cấu hình thẻ · tải chậm

[DOM, focus và cây trợ năng](ui/before/desktop/cards-slow/accessibility.json)

| Thao tác | Ảnh | Tên nút |
|---|---|---|
| Không có nút mở bộ lọc mobile | [01-no-opener](ui/before/desktop/cards-slow/01-no-opener.png) | Không hiện |

## Sau sửa

[Kết quả từng ca](ui/after/results.json)

### Pixel 7 · bảng thường · tải chậm

[DOM, focus và cây trợ năng](ui/after/pixel7/table-slow/accessibility.json)

| Thao tác | Ảnh | Tên nút |
|---|---|---|
| Giữ tệp bản dịch tiếng Việt, focus tại nút | [01-pending](ui/after/pixel7/table-slow/01-pending.png) | Filter |
| Đã nạp tiếng Việt | [02-ready](ui/after/pixel7/table-slow/02-ready.png) | Bộ lọc |
| Shift+Tab đến nút lọc | [03-focus](ui/after/pixel7/table-slow/03-focus.png) | Bộ lọc |
| Enter mở hộp lọc | [04-enter](ui/after/pixel7/table-slow/04-enter.png) | Bộ lọc |
| Escape đóng hộp lọc, focus trở về nút | [05-escape](ui/after/pixel7/table-slow/05-escape.png) | Bộ lọc |
| Đổi sang tiếng Anh khi nút đang có focus | [06-en](ui/after/pixel7/table-slow/06-en.png) | Filter |
| Đổi lại tiếng Việt và chạm để mở | [07-touch](ui/after/pixel7/table-slow/07-touch.png) | Bộ lọc |
| Chạm Hủy | [08-cancel](ui/after/pixel7/table-slow/08-cancel.png) | Bộ lọc |

### Pixel 7 · bảng thường · cache lạnh

[DOM, focus và cây trợ năng](ui/after/pixel7/table-cold/accessibility.json)

| Thao tác | Ảnh | Tên nút |
|---|---|---|
| Đã nạp tiếng Việt | [02-ready](ui/after/pixel7/table-cold/02-ready.png) | Bộ lọc |
| Shift+Tab đến nút lọc | [03-focus](ui/after/pixel7/table-cold/03-focus.png) | Bộ lọc |
| Enter mở hộp lọc | [04-enter](ui/after/pixel7/table-cold/04-enter.png) | Bộ lọc |
| Escape đóng hộp lọc, focus trở về nút | [05-escape](ui/after/pixel7/table-cold/05-escape.png) | Bộ lọc |
| Đổi sang tiếng Anh khi nút đang có focus | [06-en](ui/after/pixel7/table-cold/06-en.png) | Filter |
| Đổi lại tiếng Việt và chạm để mở | [07-touch](ui/after/pixel7/table-cold/07-touch.png) | Bộ lọc |
| Chạm Hủy | [08-cancel](ui/after/pixel7/table-cold/08-cancel.png) | Bộ lọc |

### Pixel 7 · bảng thường · tắt lọc

[DOM, focus và cây trợ năng](ui/after/pixel7/table-disabled/accessibility.json)

| Thao tác | Ảnh | Tên nút |
|---|---|---|
| Không có nút mở bộ lọc mobile | [01-no-opener](ui/after/pixel7/table-disabled/01-no-opener.png) | Không hiện |

### Pixel 7 · cấu hình thẻ · tải chậm

[DOM, focus và cây trợ năng](ui/after/pixel7/cards-slow/accessibility.json)

| Thao tác | Ảnh | Tên nút |
|---|---|---|
| Giữ tệp bản dịch tiếng Việt, focus tại nút | [01-pending](ui/after/pixel7/cards-slow/01-pending.png) | Filter |
| Đã nạp tiếng Việt | [02-ready](ui/after/pixel7/cards-slow/02-ready.png) | Bộ lọc, 0 đang lọc |
| Shift+Tab đến nút lọc | [03-focus](ui/after/pixel7/cards-slow/03-focus.png) | Bộ lọc, 0 đang lọc |
| Enter mở hộp lọc | [04-enter](ui/after/pixel7/cards-slow/04-enter.png) | Bộ lọc, 0 đang lọc |
| Escape đóng hộp lọc, focus trở về nút | [05-escape](ui/after/pixel7/cards-slow/05-escape.png) | Bộ lọc, 0 đang lọc |
| Đổi sang tiếng Anh khi nút đang có focus | [06-en](ui/after/pixel7/cards-slow/06-en.png) | Filters, 0 active |
| Đổi lại tiếng Việt và chạm để mở | [07-touch](ui/after/pixel7/cards-slow/07-touch.png) | Bộ lọc, 0 đang lọc |
| Chạm Hủy | [08-cancel](ui/after/pixel7/cards-slow/08-cancel.png) | Bộ lọc, 0 đang lọc |

### Pixel 7 · cấu hình thẻ · cache lạnh

[DOM, focus và cây trợ năng](ui/after/pixel7/cards-cold/accessibility.json)

| Thao tác | Ảnh | Tên nút |
|---|---|---|
| Đã nạp tiếng Việt | [02-ready](ui/after/pixel7/cards-cold/02-ready.png) | Bộ lọc, 0 đang lọc |
| Shift+Tab đến nút lọc | [03-focus](ui/after/pixel7/cards-cold/03-focus.png) | Bộ lọc, 0 đang lọc |
| Enter mở hộp lọc | [04-enter](ui/after/pixel7/cards-cold/04-enter.png) | Bộ lọc, 0 đang lọc |
| Escape đóng hộp lọc, focus trở về nút | [05-escape](ui/after/pixel7/cards-cold/05-escape.png) | Bộ lọc, 0 đang lọc |
| Đổi sang tiếng Anh khi nút đang có focus | [06-en](ui/after/pixel7/cards-cold/06-en.png) | Filters, 0 active |
| Đổi lại tiếng Việt và chạm để mở | [07-touch](ui/after/pixel7/cards-cold/07-touch.png) | Bộ lọc, 0 đang lọc |
| Chạm Hủy | [08-cancel](ui/after/pixel7/cards-cold/08-cancel.png) | Bộ lọc, 0 đang lọc |
| Nhập điều kiện Mã chứa SP-002 | [09-code](ui/after/pixel7/cards-cold/09-code.png) | Bộ lọc, 0 đang lọc |
| Áp dụng, còn một sản phẩm | [10-one](ui/after/pixel7/cards-cold/10-one.png) | Bộ lọc, 1 đang lọc |
| Đổi ngôn ngữ khi có một bộ lọc | [11-one-en](ui/after/pixel7/cards-cold/11-one-en.png) | Filters, 1 active |
| Mở lại hộp lọc, một điều kiện đã áp dụng | [12-applied](ui/after/pixel7/cards-cold/12-applied.png) | Bộ lọc, 1 đang lọc |
| Xóa tất cả, chưa áp dụng thay đổi | [13-draft](ui/after/pixel7/cards-cold/13-draft.png) | Bộ lọc, 1 đang lọc |
| Áp dụng, hiển thị lại cả bốn sản phẩm | [14-clear](ui/after/pixel7/cards-cold/14-clear.png) | Bộ lọc, 0 đang lọc |

### Pixel 7 · cấu hình thẻ · tắt lọc

[DOM, focus và cây trợ năng](ui/after/pixel7/cards-disabled/accessibility.json)

| Thao tác | Ảnh | Tên nút |
|---|---|---|
| Không có nút mở bộ lọc mobile | [01-no-opener](ui/after/pixel7/cards-disabled/01-no-opener.png) | Không hiện |

### Desktop · bảng thường · cache lạnh

[DOM, focus và cây trợ năng](ui/after/desktop/table-cold/accessibility.json)

| Thao tác | Ảnh | Tên nút |
|---|---|---|
| Không có nút mở bộ lọc mobile | [01-no-opener](ui/after/desktop/table-cold/01-no-opener.png) | Không hiện |

### Desktop · bảng thường · tắt lọc

[DOM, focus và cây trợ năng](ui/after/desktop/table-disabled/accessibility.json)

| Thao tác | Ảnh | Tên nút |
|---|---|---|
| Không có nút mở bộ lọc mobile | [01-no-opener](ui/after/desktop/table-disabled/01-no-opener.png) | Không hiện |

### Desktop · cấu hình thẻ · cache lạnh

[DOM, focus và cây trợ năng](ui/after/desktop/cards-cold/accessibility.json)

| Thao tác | Ảnh | Tên nút |
|---|---|---|
| Không có nút mở bộ lọc mobile | [01-no-opener](ui/after/desktop/cards-cold/01-no-opener.png) | Không hiện |

### Desktop · cấu hình thẻ · tắt lọc

[DOM, focus và cây trợ năng](ui/after/desktop/cards-disabled/accessibility.json)

| Thao tác | Ảnh | Tên nút |
|---|---|---|
| Không có nút mở bộ lọc mobile | [01-no-opener](ui/after/desktop/cards-disabled/01-no-opener.png) | Không hiện |
