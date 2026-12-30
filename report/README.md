# Kiểm tra #245 trên bốn gói npm 3.15

**Còn lỗi trên cả bốn gói.** Mở bộ lọc trước khi tải xong tệp dịch tiếng Việt khiến Chrome trả tên trống cho ô nhập. Khi bản dịch đã tới, DOM và Playwright có nhãn “Giá trị” nhưng cây trợ năng Chrome vẫn không có tên. Khi mở sau khi dịch đã sẵn sàng, ô có tên đúng.

[Mở báo cáo và ảnh](index.html) · [Issue #245](https://github.com/sdcorejs/sdcorejs-angular/issues/245) · [Mã nguồn v3.15](https://github.com/sdcorejs/sdcorejs-angular/tree/814bae709528b6b48b680c12ccd61ec4f23e794a) · [CI phát hành 9/9](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52282776714) · [PR #246](https://github.com/sdcorejs/sdcorejs-angular/pull/246)

## Kết quả kiểm tra ngày 30/12/2026

| @sdcorejs/angular | Angular của ứng dụng | Mở sớm, mất tên | Mở sau khi dịch, đúng tên | Trong nhóm mở sớm, DOM có nhãn và Chrome rỗng |
| --- | --- | --- | --- | --- |
| [19.3.15](https://www.npmjs.com/package/@sdcorejs/angular/v/19.3.15) | 19.2.21 | 42/42 | 12/12 | 24/24 |
| [20.3.15](https://www.npmjs.com/package/@sdcorejs/angular/v/20.3.15) | 20.3.25 | 42/42 | 12/12 | 24/24 |
| [21.3.15](https://www.npmjs.com/package/@sdcorejs/angular/v/21.3.15) | 21.2.17 | 42/42 | 12/12 | 24/24 |
| [22.3.15](https://www.npmjs.com/package/@sdcorejs/angular/v/22.3.15) | 22.3.4 | 42/42 | 12/12 | 24/24 |

Trên từng gói, kiểm tra bảng và thẻ ở 412 × 839, 320 × 640 và 767 × 1024. Mỗi kích thước có 14 lần đo mở sớm, gồm 6 lần trong lúc chờ và 8 lần sau khi có bản dịch. Cả 14 đều không đạt. Bốn lần đối chứng mở muộn đều đạt. Như vậy có 168/168 lần mở sớm mất tên, trong đó 96 lần DOM đã có nhãn. Cả 48/48 lần mở muộn đều đúng. Đây là số lần đo trong các kịch bản có kiểm soát, không phải tần suất lỗi ngoài thực tế.

- [x] Đã kiểm tra 4 phiên bản trên npm công khai. Tất cả tarball tải mới trùng từng byte với bản lưu của GitHub Actions, cùng nguồn `814bae709528b6b48b680c12ccd61ec4f23e794a`. Cả bốn ứng dụng build production thành công. [Thông tin gói, SHA-256, integrity và số byte trong bundle](packages.json).
- [x] Đã tái hiện AC1 trên bảng và thẻ. Nhập `SP-002` khi đang chờ hoặc để trống đến khi tiếng Việt tải xong đều gặp lỗi. [Kết quả chi tiết](summary.json).
- [ ] **AC2 không đạt trên npm 3.15.** Không có tên có nghĩa khi chờ và không cập nhật tên trong Chrome khi dịch đến. [Ví dụ dạng bảng](output/playwright/v19/412x839/field-early/after/table-field/accessibility.json) và [dạng thẻ](output/playwright/v22/412x839/field-empty/after/cards-field/accessibility.json).
- [x] Đối chứng mở sau khi tải xong thuộc AC3 đạt. Cùng phần tử, nội dung và tiêu điểm được kiểm tra ở các bước nhập và dịch. Lần kiểm tra này tập trung vào lỗi #245 trên bản phát hành. Không chấm lại toàn bộ AC3–5 của PR.

## Đọc kết quả

Giữ yêu cầu tải tệp dịch tiếng Việt thật, mở **Bộ lọc → Mã** ở dạng bảng hoặc **Mã** trực tiếp ở dạng thẻ. Đặt tiêu điểm vào textbox, nhập sớm hoặc chờ, trả yêu cầu rồi đọc bằng Chrome DevTools Protocol `Accessibility.getFullAXTree`. Tệp `accessibility.json` ghi ảnh và trạng thái theo từng bước. So sánh `focusedControl.dom.labelText`, `playwrightName`, `name` và `axNames`. Ảnh chỉ cho thấy giao diện.

- Bộ kiểm tra xét cả mẫu đầu và tên cuối. Khi tên vẫn sai sau khi dịch, trình đo đọc lại sau 250, 750 và 2.000 ms. Chỉ tính mỗi bước một lần. Chuyển tiêu điểm ra rồi quay lại vẫn mất tên ở 24/24 lần. Bật lại miền Accessibility của CDP vẫn cho tên rỗng ở 24 lần đo bổ sung, tách khỏi số liệu chính.
- [Phép đo độc lập](output/playwright/immediate/results.json) dùng `MutationObserver` ngay khi DOM chuyển thành “Giá trị”, không đợi mạng hoặc đọc lại. Cả 16 kịch bản Pixel 7 vẫn thiếu tên ở thời điểm đó và khi đổi tiêu điểm. Dữ liệu gồm ID của ô, giá trị, tiêu điểm, nút và tiêu đề. Không cộng gộp hai bộ kiểm tra.
- [Mẫu bộ lọc của bản phát hành](https://github.com/sdcorejs/sdcorejs-angular/blob/814bae709528b6b48b680c12ccd61ec4f23e794a/versions/v19/projects/sdcorejs-angular/components/table/src/components/filter/mobile-filter/mobile-filter-field.component.html#L133-L140) truyền kết quả dịch thẳng vào ô. Khi chưa có nhãn, [SdInput](https://github.com/sdcorejs/sdcorejs-angular/blob/814bae709528b6b48b680c12ccd61ec4f23e794a/versions/v19/projects/sdcorejs-angular/forms/input/src/input.component.html#L96-L114) chưa tạo nhãn Material. [PR #246 ở commit 206fe1285](https://github.com/sdcorejs/sdcorejs-angular/commit/206fe1285a308fd3df7fd8761b442ed419ded236) đã dùng nhãn dự phòng `Value`. Mã đó chưa có trong các gói 3.15. [Bằng chứng PR](https://github.com/sdcorejs/sdcorejs-angular/blob/05fd8d7366d0281c439b44be3921101caad38c25/review-246.md) được lưu riêng.

## Môi trường

Windows, PowerShell 7, Node 24.22.1, npm 11.20.0, Playwright 1.66.1, Chrome headless 159.0.8154.113. Pixel 7 giả lập và hai chiều rộng mobile tùy chỉnh, ngôn ngữ vi-VN, múi giờ Asia/Ho_Chi_Minh. Ứng dụng dùng 4 sản phẩm giả, tệp dịch thật và bảng xử lý cục bộ. “CORE UI · #241” trên ảnh là tên của ứng dụng thử dùng lại. Không thử trên thiết bị thật, trình đọc màn hình, trình duyệt khác hoặc backend thật. Cảnh báo build liên quan đến ExcelJS và Sass. CI dẫn ở trên là CI phát hành đã có, không phải kết quả kiểm tra trợ năng.

## Chạy lại

Giải nén toàn bộ rồi mở `index.html` để xem 348 ảnh ngoại tuyến. Dùng PowerShell 7 trong thư mục đã giải nén với Node 24.22.1, npm 11.20.0 và Google Chrome đã cài. Chọn đường dẫn trống cho lượt mới.

```powershell
./reproduce.ps1 -WorkPath ../verification-245
```

Lượt ghi nhận dùng `npm view` và `npm pack` theo từng phiên bản, cài trực tiếp bằng `npm install --save-exact @sdcorejs/angular@<phiên bản>` trong bốn ứng dụng riêng, dùng `--legacy-peer-deps` ở v19–21, giữ kiểm tra peer nghiêm ngặt ở v22. Tệp chạy lại dùng `npm ci` theo các lockfile đính kèm để cố định bộ phụ thuộc. `proof.mjs` đối chiếu tarball với mã băm lưu tại [release.json](release.json), module đã cài và thống kê bundle production.

Chạy `node run.mjs 19` với từng dòng 19–22. Ba kịch bản từ [bộ kiểm tra trước sửa](https://github.com/sdcorejs/sdcorejs-angular/tree/05fd8d7366d0281c439b44be3921101caad38c25/repro/before) dùng chung Playwright của ứng dụng v22. Trình chạy chỉ thích nghi đường dẫn công cụ, cách tìm tệp dịch qua metadata build và kích thước màn hình. Tên thư mục `after` được giữ theo fixture gốc. Tất cả gói ở đây đều đến từ npm.

Mỗi lệnh `check-field.mjs` trả mã 1 khi phát hiện lỗi. Trình thu thập vẫn hoàn tất để giữ bằng chứng cho cả bốn gói. `reproduce.ps1` báo lỗi ở cuối nếu có phép đo không đạt. Các tệp [debug_context.json](debug_context.json), [kết quả theo từng lần chạy](summary.json) và [SHA256SUMS.txt](SHA256SUMS.txt) cho phép kiểm tra lại kết luận và tính toàn vẹn.
