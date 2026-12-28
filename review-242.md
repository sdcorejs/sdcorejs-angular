# Review độc lập nút mở bộ lọc mobile

[Issue #241](https://github.com/sdcorejs/sdcorejs-angular/issues/241) · [PR #242](https://github.com/sdcorejs/sdcorejs-angular/pull/242) · [Commit e64ab3838](https://github.com/sdcorejs/sdcorejs-angular/commit/e64ab383842de6bbfae42feb2a23b169f0025cf9) · [Kết quả từng ca](review/test-results.json) · [Ảnh và DOM bổ sung](review-gallery.md)

**Cả ba AC đều đạt.** Một agent độc lập đã rà toàn bộ diff từ [`96610f362`](https://github.com/sdcorejs/sdcorejs-angular/commit/96610f36209b4e4d609a0b23d50884937e84b773) đến [`e64ab3838`](https://github.com/sdcorejs/sdcorejs-angular/commit/e64ab383842de6bbfae42feb2a23b169f0025cf9) vào ngày 28/12/2026 theo giờ Việt Nam. Không có phát hiện cần sửa thuộc phạm vi #241. Không có commit sửa mã sau review. Đây là đánh giá kỹ thuật của agent, PR vẫn mở.

## Kết quả theo #241

| AC | Trạng thái | Bằng chứng |
|---|---|---|
| 1. Hai nút có tên ngay khi chờ dịch. Bảng giữ biểu tượng, thẻ giữ chữ. | Đạt | [Bảng trước](ui/before/pixel7/table-slow/accessibility.json) · [Bảng sau](ui/after/pixel7/table-slow/accessibility.json) · [Thẻ trước](ui/before/pixel7/cards-slow/accessibility.json) · [Thẻ sau](ui/after/pixel7/cards-slow/accessibility.json) |
| 2. Cập nhật tên và số bộ lọc, giữ focus, role, autoId, bàn phím, chạm và điều kiện ẩn. | Đạt | [Năm ngôn ngữ](review/ui/results.json) · [Hai điều kiện cùng lúc](review/edges/normal-cards/accessibility.json) · [Tiếng Việt và tiếng Anh, xóa bản nháp](ui/after/pixel7/cards-cold/accessibility.json) · [Desktop và tắt lọc](gallery.md) |
| 3. Có hồi quy trước và sau sửa, v19 làm nguồn chung, xác minh v19–22, PR riêng cùng CI, ảnh và DOM. | Đạt | [Test trượt rồi đạt](results/regression.txt) · [Hash đồng bộ](results/sync.json) · [Các lượt chạy lại](review/test-results.json) · [CI 7/7](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52125065405) · [Gallery](review-gallery.md) |

## Cơ chế và tính tương thích

- [Nút biểu tượng](https://github.com/sdcorejs/sdcorejs-angular/blob/e64ab383842de6bbfae42feb2a23b169f0025cf9/versions/v19/projects/sdcorejs-angular/components/table/src/table.component.html#L980-L989) dùng tooltip theo [quy ước của SdButton](https://github.com/sdcorejs/sdcorejs-angular/blob/e64ab383842de6bbfae42feb2a23b169f0025cf9/versions/v19/projects/sdcorejs-angular/components/button/src/button.component.ts#L292-L299). [Hàm chọn tên](https://github.com/sdcorejs/sdcorejs-angular/blob/e64ab383842de6bbfae42feb2a23b169f0025cf9/versions/v19/projects/sdcorejs-angular/components/table/src/services/table-filter/table-mobile-filter.util.ts#L49-L59) dùng `Filter` cho đến khi có bản dịch hợp lệ. Khi chờ, nút ở dạng thẻ vẫn hiện chữ và có tên trong cây trợ năng.
- [Nút thẻ](https://github.com/sdcorejs/sdcorejs-angular/blob/e64ab383842de6bbfae42feb2a23b169f0025cf9/versions/v19/projects/sdcorejs-angular/components/table/src/components/mobile-toolbar/mobile-filter-chips.component.html#L3-L17) lấy [số lượng từ các điều kiện đã áp dụng](https://github.com/sdcorejs/sdcorejs-angular/blob/e64ab383842de6bbfae42feb2a23b169f0025cf9/versions/v19/projects/sdcorejs-angular/components/table/src/components/mobile-toolbar/mobile-filter-chips.component.ts#L49-L54). Hai điều kiện “Mã chứa SP-002” và “Sản phẩm chứa Giấy” cho tên `Bộ lọc, 2 đang lọc`, rồi `Filters, 2 active` trên cùng phần tử. Kết quả còn một sản phẩm, nên có thể phân biệt số điều kiện với số dòng.
- [Điều kiện hiển thị](https://github.com/sdcorejs/sdcorejs-angular/blob/e64ab383842de6bbfae42feb2a23b169f0025cf9/versions/v19/projects/sdcorejs-angular/components/table/src/table.component.ts#L994-L1008) và hai autoId giữ nguyên. Chuyển ngôn ngữ trên cùng bảng dùng `reload: false`. Phép đo kích hoạt sự kiện của nút chọn ngôn ngữ mà không chuyển focus sang nút đó. Playwright kiểm cùng phần tử trước và sau nạp, sau đổi ngôn ngữ và khi đóng hộp lọc. Thay chiều rộng để sang desktop sẽ gỡ nút như thiết kế.
- **API consistency** đã được agent đối chiếu với `SdButton` và `SdTableMobileFilterChipsComponent`. Không đổi tên, kiểu, input, output, alias, payload, callback, nhóm option, mặc định, binding hai chiều, export hoặc entry point công khai. [118 khai báo TypeScript cùng manifest v22](results/api.json) chỉ khác một thuộc tính `protected` của `SdTable`. Diff không đụng phân trang hay bootstrap của host.

## Kiểm tra độc lập và chạy lại

1. Agent đọc cả 32 tệp thay đổi. Bảy tệp chung trên mỗi dòng trùng hash với nguồn v19, bốn tệp trạng thái chỉ đổi thời điểm. Kiểm tra lại `npm run check:sync` đạt. [Đối chiếu](review/comparison.json) gồm 28 tệp nguồn, [87 checksum ban đầu](https://github.com/sdcorejs/sdcorejs-angular/blob/25adffcaaa95cc33fcf6daede96c949bc28610b1/SHA256SUMS.txt), hai gói cục bộ và SHA của ứng dụng thử. Cả hai tarball vẫn khớp [kết quả kiểm tra gói](results/packages.json).
2. Agent chạy lại [quy trình gốc](consumer/browser.mjs) và tái hiện đúng lỗi trước sửa. Sau sửa cả 10 kịch bản đạt, gồm Enter, Escape, chạm, Hủy và tắt lọc. Cả 16 tệp JSON trùng byte, gồm dữ liệu focus. 49/50 ảnh trùng byte. Ảnh còn lại khác ở hiệu ứng nhấn chip Mã, xem [lần đầu](ui/after/pixel7/cards-cold/09-code.png) và [lần chạy lại](review/replay-09-code.png).
3. [Vòng kiểm tra bổ sung](review/test-results.json) chạy hai spec về bộ lọc trên Chrome Headless cho từng major, gồm [spec về tên](https://github.com/sdcorejs/sdcorejs-angular/blob/e64ab383842de6bbfae42feb2a23b169f0025cf9/versions/v19/projects/sdcorejs-angular/components/table/src/table.component.mobile-filter-label.spec.ts#L47-L99) và [spec về hành vi bộ lọc](https://github.com/sdcorejs/sdcorejs-angular/blob/e64ab383842de6bbfae42feb2a23b169f0025cf9/versions/v19/projects/sdcorejs-angular/components/table/src/table.component.mobile-filter.spec.ts). Mỗi dòng 42 qua, 0 trượt, 0 bỏ qua. Tổng 168 lượt. [Bộ test đầy đủ trên cùng SHA](results/local.json) đã chạy trước review với 11.784 ca qua mỗi dòng. Vòng review không chạy lại trọn bộ.
4. [20/20 ca](review/ui/results.json) dùng các mô-đun tiếng Việt, Anh, Nhật, Hàn, Trung nguyên gốc, hai loại bảng và hai kích thước. Trên điện thoại, Shift+Tab tới nút lúc request đang chờ, sau khi tải dùng Space để mở và Escape để đóng. Focus trở về nút. Ở desktop không có nút mở mobile.
5. Agent kiểm riêng 11 kịch bản bổ sung. Khi thu bằng chứng, [11/11 ca về nút mở](review/edges/results.json) cũng đạt. Các ca gồm Enter/Escape trước lúc dịch về, áp dụng hai điều kiện, chuyển qua desktop và trở lại, thiếu khóa, chuỗi trắng, trả về chính khóa hoặc lỗi mạng. Năm biến thể lỗi là mô phỏng phản hồi mô-đun tiếng Việt, không sửa tệp thư viện. Trong trường hợp khóa số lượng thiếu, nhãn cơ bản được dùng để tránh tên rỗng. Số lượng được kiểm với catalog đầy đủ.

## Phát hiện ngoài phạm vi nút mở

**Khi mở hộp lọc trước lúc tải xong, hộp thiếu tiêu đề, nút Hủy và Áp dụng thiếu tên.** [Phép kiểm tra bổ sung tìm tiêu đề đang giữ focus](review/pending-heading.txt) trượt ở cả bảng và thẻ. Đối chứng dưới đây giữ nguyên phát hiện này, tách khỏi phép kiểm tra tên và focus của nút mở.

| Cấu hình | Bản nền khi chờ | PR khi chờ | PR sau khi tải | DOM trước và sau |
|---|---|---|---|---|
| Bảng | [Ảnh](review/pending/before/table/02-wait.png) | [Ảnh](review/pending/after/table/02-wait.png) | [Ảnh](review/pending/after/table/03-loaded.png) | [Nền](review/pending/before/table/accessibility.json) · [PR](review/pending/after/table/accessibility.json) |
| Thẻ | [Ảnh](review/pending/before/cards/02-wait.png) | [Ảnh](review/pending/after/cards/02-wait.png) | [Ảnh](review/pending/after/cards/03-loaded.png) | [Nền](review/pending/before/cards/accessibility.json) · [PR](review/pending/after/cards/accessibility.json) |

Để tái hiện, giữ yêu cầu catalog tiếng Việt rồi nhấn Enter trên nút mở. Cả hai SHA đều đưa focus vào hàng Mã. [Hộp lọc](https://github.com/sdcorejs/sdcorejs-angular/blob/e64ab383842de6bbfae42feb2a23b169f0025cf9/versions/v19/projects/sdcorejs-angular/components/table/src/components/filter/mobile-filter/mobile-filter.component.html#L6-L14) truyền tiêu đề còn rỗng cùng `hideClose`, nên [SdModal](https://github.com/sdcorejs/sdcorejs-angular/blob/e64ab383842de6bbfae42feb2a23b169f0025cf9/versions/v19/projects/sdcorejs-angular/components/modal/src/modal.component.html#L7-L12) chưa tạo phần đầu. [Hai nút cuối hộp](https://github.com/sdcorejs/sdcorejs-angular/blob/e64ab383842de6bbfae42feb2a23b169f0025cf9/versions/v19/projects/sdcorejs-angular/components/table/src/components/filter/mobile-filter/mobile-filter.component.html#L111-L125) chưa có chữ. Sau khi tải, hộp có tên Bộ lọc và hai nút có tên Hủy, Áp dụng, focus vẫn ở Mã. Escape trả focus về đúng nút mở. Vấn đề này có từ trước và nằm ngoài giới hạn đã ghi tại #241. Nên xử lý riêng các nhãn tạm thời của hộp thoại.

## Môi trường và giới hạn

Windows 11 Pro x64, Node 24.22.1, npm 11.20.0, Chrome 159.0.8154.113. Consumer Angular 22.3.4 production, bốn sản phẩm giả lập cục bộ. Pixel 7 giả lập 412×839 và desktop 1280×720. Không dùng hồ sơ trình duyệt cá nhân hoặc backend. Chưa kiểm tra trên điện thoại thật, trình đọc màn hình, Firefox hay Safari.

[CI của commit đã review](results/ci.json) đạt 7/7 job. CI v19 và v22 mỗi dòng bỏ qua 1 ca. CI v20 và v21 chạy tập con không gồm bảng, vì vậy có kiểm tra riêng trên máy. Showcase đạt 495, bỏ qua 145. [Năm log check:i18n](review/comparison.json) cùng mã thoát 1 và cùng SHA-256 với v22 trước sửa. Trong 110 tệp vượt ngưỡng không có tệp của bảng. Đủ 1.782 khóa ở năm catalog trên cả bốn phiên bản.

## Cách chạy lại phần bổ sung

Giữ cấu trúc thư mục như hướng dẫn [tạo consumer](README.md). Chạy từ thư mục chứa hai ứng dụng production `before` và `after`, với bản sao thư mục `review` ở bên dưới. Các script ghi vào thư mục đầu ra do người chạy chỉ định. Dùng thư mục trống cho mỗi lần đo.

```powershell
node review/locale-check.mjs rerun/locales
node review/edge-check.mjs rerun/edges
node review/inspect-sheet.mjs before rerun/pending
node review/inspect-sheet.mjs after rerun/pending
```

Để chạy hai spec trên từng phiên bản, dùng các lệnh ghi ở [test-results.json](review/test-results.json) từ gốc bản sao mã nguồn tên `core`. Đặt các tệp `karma-vN.cjs` trong thư mục `review-local` ngang hàng với `core`. Chúng dùng cấu hình chuẩn và cổng riêng 9519–9522. Các script trình duyệt dùng cổng ngẫu nhiên ở loopback.
