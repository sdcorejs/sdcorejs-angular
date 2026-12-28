# Ảnh và cây trợ năng trong lần review độc lập

[Kết quả từng AC](review-242.md) · [Hồ sơ ban đầu](gallery.md) · [Tổng hợp](README.md)

Mỗi hàng liên kết đến ảnh PNG và bản ghi DOM của cùng lượt kiểm tra. Pixel 7 giả lập 412×839 và desktop 1280×720 trên Chrome 159. Ảnh ở tỉ lệ một pixel CSS. Tên đọc được kiểm bằng role và tên chính xác, kèm autoId của nút mở. Tên trong ảnh có thể là chữ hiển thị hoặc tooltip. Xem trường aria trong JSON để biết tên trong cây trợ năng.

## Nút mở ở năm ngôn ngữ

Mỗi ca bắt đầu ở trạng thái chờ mô-đun ngôn ngữ. Trên điện thoại dùng Shift+Tab đến nút, chờ tải xong, nhấn Space, Escape rồi đổi ngôn ngữ khi nút còn focus. Ở desktop, cả hai autoId của nút mở mobile đều vắng.

[Script](review/locale-check.mjs) · [20 kịch bản](review/ui/results.json)

| Ngôn ngữ | Cấu hình | Tên khi sẵn sàng | Các bước theo thứ tự | Cây trợ năng |
|---|---|---|---|---|
| Tiếng Việt | Pixel 7 · bảng | Bộ lọc | [Chờ](review/ui/pixel7/vi-table/01-wait.png) · [Đã tải](review/ui/pixel7/vi-table/02-ready.png) · [Space](review/ui/pixel7/vi-table/03-space.png) · [Escape](review/ui/pixel7/vi-table/04-escape.png) · [Đổi ngôn ngữ](review/ui/pixel7/vi-table/05-switch.png) | [DOM](review/ui/pixel7/vi-table/accessibility.json) |
| Tiếng Việt | Pixel 7 · thẻ | Bộ lọc, 0 đang lọc | [Chờ](review/ui/pixel7/vi-cards/01-wait.png) · [Đã tải](review/ui/pixel7/vi-cards/02-ready.png) · [Space](review/ui/pixel7/vi-cards/03-space.png) · [Escape](review/ui/pixel7/vi-cards/04-escape.png) · [Đổi ngôn ngữ](review/ui/pixel7/vi-cards/05-switch.png) | [DOM](review/ui/pixel7/vi-cards/accessibility.json) |
| Tiếng Việt | Desktop · bảng | Không hiện | [Chờ](review/ui/desktop/vi-table/01-wait.png) · [Đã tải](review/ui/desktop/vi-table/02-ready.png) | [DOM](review/ui/desktop/vi-table/accessibility.json) |
| Tiếng Việt | Desktop · thẻ | Không hiện | [Chờ](review/ui/desktop/vi-cards/01-wait.png) · [Đã tải](review/ui/desktop/vi-cards/02-ready.png) | [DOM](review/ui/desktop/vi-cards/accessibility.json) |
| Tiếng Anh | Pixel 7 · bảng | Filter | [Chờ](review/ui/pixel7/en-table/01-wait.png) · [Đã tải](review/ui/pixel7/en-table/02-ready.png) · [Space](review/ui/pixel7/en-table/03-space.png) · [Escape](review/ui/pixel7/en-table/04-escape.png) · [Đổi ngôn ngữ](review/ui/pixel7/en-table/05-switch.png) | [DOM](review/ui/pixel7/en-table/accessibility.json) |
| Tiếng Anh | Pixel 7 · thẻ | Filters, 0 active | [Chờ](review/ui/pixel7/en-cards/01-wait.png) · [Đã tải](review/ui/pixel7/en-cards/02-ready.png) · [Space](review/ui/pixel7/en-cards/03-space.png) · [Escape](review/ui/pixel7/en-cards/04-escape.png) · [Đổi ngôn ngữ](review/ui/pixel7/en-cards/05-switch.png) | [DOM](review/ui/pixel7/en-cards/accessibility.json) |
| Tiếng Anh | Desktop · bảng | Không hiện | [Chờ](review/ui/desktop/en-table/01-wait.png) · [Đã tải](review/ui/desktop/en-table/02-ready.png) | [DOM](review/ui/desktop/en-table/accessibility.json) |
| Tiếng Anh | Desktop · thẻ | Không hiện | [Chờ](review/ui/desktop/en-cards/01-wait.png) · [Đã tải](review/ui/desktop/en-cards/02-ready.png) | [DOM](review/ui/desktop/en-cards/accessibility.json) |
| Tiếng Nhật | Pixel 7 · bảng | フィルター | [Chờ](review/ui/pixel7/ja-table/01-wait.png) · [Đã tải](review/ui/pixel7/ja-table/02-ready.png) · [Space](review/ui/pixel7/ja-table/03-space.png) · [Escape](review/ui/pixel7/ja-table/04-escape.png) · [Đổi ngôn ngữ](review/ui/pixel7/ja-table/05-switch.png) | [DOM](review/ui/pixel7/ja-table/accessibility.json) |
| Tiếng Nhật | Pixel 7 · thẻ | フィルター、0 件適用中 | [Chờ](review/ui/pixel7/ja-cards/01-wait.png) · [Đã tải](review/ui/pixel7/ja-cards/02-ready.png) · [Space](review/ui/pixel7/ja-cards/03-space.png) · [Escape](review/ui/pixel7/ja-cards/04-escape.png) · [Đổi ngôn ngữ](review/ui/pixel7/ja-cards/05-switch.png) | [DOM](review/ui/pixel7/ja-cards/accessibility.json) |
| Tiếng Nhật | Desktop · bảng | Không hiện | [Chờ](review/ui/desktop/ja-table/01-wait.png) · [Đã tải](review/ui/desktop/ja-table/02-ready.png) | [DOM](review/ui/desktop/ja-table/accessibility.json) |
| Tiếng Nhật | Desktop · thẻ | Không hiện | [Chờ](review/ui/desktop/ja-cards/01-wait.png) · [Đã tải](review/ui/desktop/ja-cards/02-ready.png) | [DOM](review/ui/desktop/ja-cards/accessibility.json) |
| Tiếng Hàn | Pixel 7 · bảng | 필터 | [Chờ](review/ui/pixel7/ko-table/01-wait.png) · [Đã tải](review/ui/pixel7/ko-table/02-ready.png) · [Space](review/ui/pixel7/ko-table/03-space.png) · [Escape](review/ui/pixel7/ko-table/04-escape.png) · [Đổi ngôn ngữ](review/ui/pixel7/ko-table/05-switch.png) | [DOM](review/ui/pixel7/ko-table/accessibility.json) |
| Tiếng Hàn | Pixel 7 · thẻ | 필터, 0개 적용됨 | [Chờ](review/ui/pixel7/ko-cards/01-wait.png) · [Đã tải](review/ui/pixel7/ko-cards/02-ready.png) · [Space](review/ui/pixel7/ko-cards/03-space.png) · [Escape](review/ui/pixel7/ko-cards/04-escape.png) · [Đổi ngôn ngữ](review/ui/pixel7/ko-cards/05-switch.png) | [DOM](review/ui/pixel7/ko-cards/accessibility.json) |
| Tiếng Hàn | Desktop · bảng | Không hiện | [Chờ](review/ui/desktop/ko-table/01-wait.png) · [Đã tải](review/ui/desktop/ko-table/02-ready.png) | [DOM](review/ui/desktop/ko-table/accessibility.json) |
| Tiếng Hàn | Desktop · thẻ | Không hiện | [Chờ](review/ui/desktop/ko-cards/01-wait.png) · [Đã tải](review/ui/desktop/ko-cards/02-ready.png) | [DOM](review/ui/desktop/ko-cards/accessibility.json) |
| Tiếng Trung | Pixel 7 · bảng | 筛选 | [Chờ](review/ui/pixel7/zh-table/01-wait.png) · [Đã tải](review/ui/pixel7/zh-table/02-ready.png) · [Space](review/ui/pixel7/zh-table/03-space.png) · [Escape](review/ui/pixel7/zh-table/04-escape.png) · [Đổi ngôn ngữ](review/ui/pixel7/zh-table/05-switch.png) | [DOM](review/ui/pixel7/zh-table/accessibility.json) |
| Tiếng Trung | Pixel 7 · thẻ | 筛选，已筛选 0 项 | [Chờ](review/ui/pixel7/zh-cards/01-wait.png) · [Đã tải](review/ui/pixel7/zh-cards/02-ready.png) · [Space](review/ui/pixel7/zh-cards/03-space.png) · [Escape](review/ui/pixel7/zh-cards/04-escape.png) · [Đổi ngôn ngữ](review/ui/pixel7/zh-cards/05-switch.png) | [DOM](review/ui/pixel7/zh-cards/accessibility.json) |
| Tiếng Trung | Desktop · bảng | Không hiện | [Chờ](review/ui/desktop/zh-table/01-wait.png) · [Đã tải](review/ui/desktop/zh-table/02-ready.png) | [DOM](review/ui/desktop/zh-table/accessibility.json) |
| Tiếng Trung | Desktop · thẻ | Không hiện | [Chờ](review/ui/desktop/zh-cards/01-wait.png) · [Đã tải](review/ui/desktop/zh-cards/02-ready.png) | [DOM](review/ui/desktop/zh-cards/accessibility.json) |

## Trường hợp bổ sung trên điện thoại

[Script](review/edge-check.mjs) · [11 kịch bản](review/edges/results.json)

Hai lượt đầu dùng dữ liệu dịch thật. Các lượt khác thay phản hồi của mô-đun tiếng Việt trong trình duyệt hoặc mô phỏng lỗi tải. Mục tiêu là kiểm tra tên dự phòng của nút mở và khả năng cập nhật khi chuyển sang tiếng Anh. Mô-đun lỗi không đại diện cho bộ dịch đầy đủ do thư viện phân phối.

| Kịch bản | Bố cục | Tên sau phản hồi | Các bước | Cây trợ năng |
|---|---|---|---|---|
| Nạp bình thường | bảng | Bộ lọc | [Chờ](review/edges/normal-table/01-wait.png) · [Enter](review/edges/normal-table/02-enter.png) · [Escape](review/edges/normal-table/03-escape.png) · [Phản hồi](review/edges/normal-table/04-result.png) · [Đổi sang Anh](review/edges/normal-table/09-en.png) · [Tăng chiều rộng](review/edges/normal-table/10-desktop.png) · [Về mobile](review/edges/normal-table/11-mobile.png) | [DOM](review/edges/normal-table/accessibility.json) |
| Nạp bình thường | thẻ | Bộ lọc, 0 đang lọc | [Chờ](review/edges/normal-cards/01-wait.png) · [Enter](review/edges/normal-cards/02-enter.png) · [Escape](review/edges/normal-cards/03-escape.png) · [Phản hồi](review/edges/normal-cards/04-result.png) · [Nhập mã](review/edges/normal-cards/05-field-code.png) · [Một điều kiện](review/edges/normal-cards/06-one.png) · [Nhập tên](review/edges/normal-cards/07-field-name.png) · [Hai điều kiện](review/edges/normal-cards/08-two.png) · [Đổi sang Anh](review/edges/normal-cards/09-en.png) · [Tăng chiều rộng](review/edges/normal-cards/10-desktop.png) · [Về mobile](review/edges/normal-cards/11-mobile.png) | [DOM](review/edges/normal-cards/accessibility.json) |
| Thiếu khóa có số đếm | thẻ | Bộ lọc | [Chờ](review/edges/missingRich-cards/01-wait.png) · [Phản hồi](review/edges/missingRich-cards/04-result.png) · [Đổi sang Anh](review/edges/missingRich-cards/09-en.png) | [DOM](review/edges/missingRich-cards/accessibility.json) |
| Thiếu cả hai khóa | bảng | Filter | [Chờ](review/edges/missingBoth-table/01-wait.png) · [Phản hồi](review/edges/missingBoth-table/04-result.png) · [Đổi sang Anh](review/edges/missingBoth-table/09-en.png) | [DOM](review/edges/missingBoth-table/accessibility.json) |
| Thiếu cả hai khóa | thẻ | Filter | [Chờ](review/edges/missingBoth-cards/01-wait.png) · [Phản hồi](review/edges/missingBoth-cards/04-result.png) · [Đổi sang Anh](review/edges/missingBoth-cards/09-en.png) | [DOM](review/edges/missingBoth-cards/accessibility.json) |
| Giá trị chỉ có khoảng trắng | bảng | Filter | [Chờ](review/edges/blank-table/01-wait.png) · [Phản hồi](review/edges/blank-table/04-result.png) · [Đổi sang Anh](review/edges/blank-table/09-en.png) | [DOM](review/edges/blank-table/accessibility.json) |
| Giá trị chỉ có khoảng trắng | thẻ | Filter | [Chờ](review/edges/blank-cards/01-wait.png) · [Phản hồi](review/edges/blank-cards/04-result.png) · [Đổi sang Anh](review/edges/blank-cards/09-en.png) | [DOM](review/edges/blank-cards/accessibility.json) |
| Giá trị là khóa dịch | bảng | Filter | [Chờ](review/edges/literal-table/01-wait.png) · [Phản hồi](review/edges/literal-table/04-result.png) · [Đổi sang Anh](review/edges/literal-table/09-en.png) | [DOM](review/edges/literal-table/accessibility.json) |
| Giá trị là khóa dịch | thẻ | Filter | [Chờ](review/edges/literal-cards/01-wait.png) · [Phản hồi](review/edges/literal-cards/04-result.png) · [Đổi sang Anh](review/edges/literal-cards/09-en.png) | [DOM](review/edges/literal-cards/accessibility.json) |
| Yêu cầu mạng thất bại | bảng | Filter | [Chờ](review/edges/failed-table/01-wait.png) · [Phản hồi](review/edges/failed-table/04-result.png) · [Đổi sang Anh](review/edges/failed-table/09-en.png) | [DOM](review/edges/failed-table/accessibility.json) |
| Yêu cầu mạng thất bại | thẻ | Filter | [Chờ](review/edges/failed-cards/01-wait.png) · [Phản hồi](review/edges/failed-cards/04-result.png) · [Đổi sang Anh](review/edges/failed-cards/09-en.png) | [DOM](review/edges/failed-cards/accessibility.json) |

## Đối chứng nội dung hộp thoại khi chờ bản dịch

[Script](review/inspect-sheet.mjs) · [Phép kiểm tra tiêu đề không đạt](review/pending-heading.txt)

Cả hai phiên bản đều thiếu tiêu đề và tên hai nút ở chân hộp khi mở trước lúc tải xong. Focus nằm trên hàng Mã. Sau khi mô-đun tiếng Việt trả về, tiêu đề và hai tên xuất hiện. Quan sát này được ghi riêng với kết quả kiểm tra nút mở.

| Mốc | Bố cục | Trạng thái | Cây trợ năng |
|---|---|---|---|
| main, 96610f362 | bảng | [Nút mở](review/pending/before/table/01-opener.png) · [Hộp khi chờ](review/pending/before/table/02-wait.png) · [Đã tải](review/pending/before/table/03-loaded.png) · [Escape](review/pending/before/table/04-escape.png) | [DOM](review/pending/before/table/accessibility.json) |
| main, 96610f362 | thẻ | [Nút mở](review/pending/before/cards/01-opener.png) · [Hộp khi chờ](review/pending/before/cards/02-wait.png) · [Đã tải](review/pending/before/cards/03-loaded.png) · [Escape](review/pending/before/cards/04-escape.png) | [DOM](review/pending/before/cards/accessibility.json) |
| PR, e64ab3838 | bảng | [Nút mở](review/pending/after/table/01-opener.png) · [Hộp khi chờ](review/pending/after/table/02-wait.png) · [Đã tải](review/pending/after/table/03-loaded.png) · [Escape](review/pending/after/table/04-escape.png) | [DOM](review/pending/after/table/accessibility.json) |
| PR, e64ab3838 | thẻ | [Nút mở](review/pending/after/cards/01-opener.png) · [Hộp khi chờ](review/pending/after/cards/02-wait.png) · [Đã tải](review/pending/after/cards/03-loaded.png) · [Escape](review/pending/after/cards/04-escape.png) | [DOM](review/pending/after/cards/accessibility.json) |

## So sánh lần chạy lại của agent

[Ảnh ban đầu](ui/after/pixel7/cards-cold/09-code.png) · [Ảnh lần chạy lại](review/replay-09-code.png) · [Hash đối chiếu](review/comparison.json)

49 trong 50 ảnh trùng từng byte. Ảnh còn lại khác ở hiệu ứng nhấn nút Mã. Cả 16 tệp JSON trùng từng byte, bao gồm focus và cây trợ năng tại bước này.
