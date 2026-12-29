# Ô Giá trị của bộ lọc mobile

[Issue #245](https://github.com/sdcorejs/sdcorejs-angular/issues/245) · [PR #246](https://github.com/sdcorejs/sdcorejs-angular/pull/246) · [Commit 206fe1285](https://github.com/sdcorejs/sdcorejs-angular/commit/206fe1285a308fd3df7fd8761b442ed419ded236) · [CI](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52426197045) · [Review độc lập và 76 ảnh tương tác](review-246.md) · [361 ảnh và dữ liệu trợ năng](gallery.md) · [Cách chạy lại](repro/README.md)

**Chrome đã đọc được tên ô nhập ở cả bảng và thẻ ngay khi mở.** Trên bốn gói build từ PR, 72/72 lần đo đều đạt với cùng bộ kiểm tra đã phát hiện lỗi trên npm 22.3.15. Khi người dùng gõ trước lúc có bản dịch, Chrome đổi tên từ `Value` sang `Giá trị` mà ô vẫn giữ tiêu điểm và nội dung.

Đã kiểm tra lại sau review trên commit `206fe1285a308fd3df7fd8761b442ed419ded236`. Thay đổi cuối sửa cấp tiêu đề Table trong changelog. Bộ kiểm tra trong hồ sơ này đã loại bỏ việc đọc lại CDP trên PR và phát hiện trường hợp chỉ lần đầu bị rỗng. Xem [hai điểm đã xử lý, kết quả đo độc lập và 8 luồng nhập, hủy, mở lại](review-246.md).

## Vì sao Chrome đọc tên rỗng

Mẫu bộ lọc cũ truyền kết quả dịch rỗng vào [SdInput](https://github.com/sdcorejs/sdcorejs-angular/blob/657c06000dffe839072198df5417b369e0d741f9/versions/v19/projects/sdcorejs-angular/forms/input/src/input.component.html#L96-L114). Lúc ô nhận tiêu điểm, điều kiện tạo `mat-label` chưa thỏa. Khi bản dịch về, DOM và Playwright đã có tên đúng nhưng nguồn `labelfor` trong cây trợ năng của Chrome vẫn trả chuỗi rỗng. Tình huống này xảy ra cả lúc đã nhập và khi chỉ đặt tiêu điểm rồi chờ.

[Thay đổi trong bộ lọc](https://github.com/sdcorejs/sdcorejs-angular/blob/206fe1285a308fd3df7fd8761b442ed419ded236/versions/v19/projects/sdcorejs-angular/components/table/src/components/filter/mobile-filter/mobile-filter-field.component.ts#L83-L85) dùng [cơ chế nhãn dự phòng của hộp thoại](https://github.com/sdcorejs/sdcorejs-angular/blob/206fe1285a308fd3df7fd8761b442ed419ded236/versions/v19/projects/sdcorejs-angular/components/table/src/services/table-filter/table-mobile-filter.util.ts#L49-L68) cho trường văn bản, số, ngày và ngày giờ dùng chung khóa `core.component.table.mobile.value`. Nhãn có nội dung ngay từ đầu. Khi có bản dịch hoặc đổi ngôn ngữ, chính nhãn đó được cập nhật. Các trường khoảng, template riêng của ứng dụng và bộ nhập dùng chung giữ nguyên.

## Xem bằng chứng

| Bảng thường, mở trước khi có bản dịch | Thẻ, mở sớm rồi đợi bản dịch |
| --- | --- |
| ![Trước sửa, khi mở sớm](ui/before/field-early/table-field/03-empty.png) | ![Trước sửa, thẻ sau khi dịch](ui/before/field-empty/cards-field/05-translated.png) |
| Trước sửa · [Tên rỗng](ui/before/field-early/table-field/accessibility.json) | Trước sửa · [DOM có nhãn, Chrome vẫn trả tên rỗng](ui/before/field-empty/cards-field/accessibility.json) |
| ![Sau sửa, nhãn Value](ui/v22/field-early/table-field/03-empty.png) | ![Sau sửa, nhãn Giá trị](ui/v22/field-empty/cards-field/05-translated.png) |
| Sau sửa · [Chrome đọc Value](ui/v22/field-early/table-field/accessibility.json) | Sau sửa · [Chrome đọc Giá trị](ui/v22/field-empty/cards-field/accessibility.json) |

Ảnh cho thấy giao diện. Tên thực tế của ô có tiêu điểm nằm tại `captures[].focusedControl.name`, đọc qua Chrome DevTools Protocol `Accessibility.getFullAXTree`. `axNames` ghi lại các lần đo liên tiếp. Trên PR, [112/112 lần đọc đầu](review/sample-checks.json) đều đúng, gồm cả các bước đổi ngôn ngữ. [Phép đo bổ sung tại thời điểm nhãn đổi](review/immediate.json) đạt 88/88 trên bốn phiên bản. Xem [các phép đo đã lọc](results/ui.json) và [mã kiểm tra dùng cho cả hai lượt](repro/after/check-field.mjs).

## Checklist nghiệm thu

| AC | Kết quả | Chi tiết |
| --- | --- | --- |
| 1 · Tái hiện | Đạt | [npm 22.3.15](ui/before/field-checks.json) trượt cả 14 lần đo mở sớm và đạt 4 lần đối chứng. [Hai test mới](https://github.com/sdcorejs/sdcorejs-angular/blob/206fe1285a308fd3df7fd8761b442ed419ded236/versions/v19/projects/sdcorejs-angular/components/table/src/table.component.mobile-filter-label.spec.ts#L136-L168) thất bại trước sửa, 7 test cũ vẫn đạt. Sau sửa 9/9 đạt. [Kết quả cục bộ](results/local.json) |
| 2 · Tên trong Chrome | Đạt | Tên đổi tại chỗ ở [bảng đã nhập](ui/v22/field-early/table-field/accessibility.json) và [thẻ để trống](ui/v22/field-empty/cards-field/accessibility.json). Đã đảo thứ tự thao tác trên cả hai giao diện. |
| 3 · Tương tác | Đạt | [Đổi VI → EN → VI](ui/v22/field-early/cards-field/accessibility.json), [mở sau khi tải](ui/v22/field-reference/cards-field/accessibility.json), [quay lại và áp dụng](ui/extras/edits/table-field/accessibility.json), [hủy, lọc và xóa](ui/extras/filter/pixel7/cards-cold/accessibility.json), [tiêu đề và nút](ui/extras/sheet/table/accessibility.json). |
| 4 · Tương thích | Đạt | [Bảng và thẻ ở 5 ngôn ngữ, các chiều rộng biên](ui/extras/sizes/results.json), [desktop và tắt lọc](ui/extras/filter/results.json), [các kiểu dùng chung nhãn](ui/extras/kinds/results.json). `check:sync` đạt. |
| 5 · Kiểm chứng và bàn giao | Chờ Showcase E2E | [Gói và bundle](results/packages.json), [test cục bộ](results/local.json), [CI](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52426197045) và [hồ sơ từng job](results/ci.json). |

## Kiểm tra các gói cục bộ

| Angular trong ứng dụng | Gói của PR | Test mobile | Tên trong Chrome | Tệp đối chiếu |
| --- | --- | --- | --- | --- |
| 19.2.21 | 19.2.15 | 50/50 | 18/18 | [v19](ui/v19/field-checks.json) |
| 20.3.25 | 20.2.15 | 50/50 | 18/18 | [v20](ui/v20/field-checks.json) |
| 21.2.17 | 21.2.15 | 50/50 | 18/18 | [v21](ui/v21/field-checks.json) |
| 22.3.4 | 22.2.15 | 50/50 | 18/18 | [v22](ui/v22/field-checks.json) |

Các số `*.2.15` là phiên bản trong manifest của workspace. Bốn tarball được đóng cục bộ từ cùng commit [206fe1285](https://github.com/sdcorejs/sdcorejs-angular/commit/206fe1285a308fd3df7fd8761b442ed419ded236) và cài bằng đường dẫn tệp. Không dùng số phiên bản để xác định bản sửa. [Phân tích tarball v19](review/v19-archive.json) cho thấy phần thay đổi so với lượt build đầu chỉ là thứ tự đường dẫn trong `exports` của `package.json`. [Bản ghi gói](results/packages.json) đối chiếu SHA-256, integrity SHA-512, nội dung module bảng từ dist, tarball và thư mục cài, cùng số byte đi vào bundle production. Ứng dụng đối chứng cài gói [npm 22.3.15](https://www.npmjs.com/package/@sdcorejs/angular/v/22.3.15) từ [tag v3.15](https://github.com/sdcorejs/sdcorejs-angular/tree/v3.15). Thư mục `versions/` ở tag này và [bản gốc của PR](https://github.com/sdcorejs/sdcorejs-angular/commit/657c06000dffe839072198df5417b369e0d741f9) không có khác biệt.

Hai dòng v20 và v21 còn chạy toàn bộ nhóm `components/table`, mỗi dòng đạt 1.949/1.949 ca. Cả 297 test script ở root, 10 test changelog, kiểm tra màu SCSS và hai kiểm tra TypeScript cho ứng dụng dùng bảng đều đạt. Các bộ có ca trùng nhau nên không cộng thành tổng.

[GitHub Actions đạt 6/7 job, Showcase đang chạy](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52426197045) tại `206fe1285a308fd3df7fd8761b442ed419ded236`. [Kết quả từng job](results/ci.json) và [PR #246](https://github.com/sdcorejs/sdcorejs-angular/pull/246).

| Kiểm tra | Kết quả |
| --- | --- |
| [v19](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52426197045/job/162174221597) và [v22](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52426197045/job/162174221649) | Mỗi dòng 11.820 ca đạt, 1 ca bỏ qua. Độ bao phủ dòng 90,84%. |
| [v20](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52426197045/job/162174221640) và [v21](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52426197045/job/162174221943) | Mỗi dòng 1.643 ca đạt. Danh sách chọn sẵn của CI chưa bao gồm bảng nên có thêm phép kiểm tra toàn bộ nhóm bảng ở máy cục bộ. |
| [Showcase E2E](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52426197045/job/162174221246) | Đang chạy trên commit cuối. |
| [Đồng bộ](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52426197045/job/162174221753) và [script của repo](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52426197045/job/162174221736) | Cả hai job đều đạt. |

## Phạm vi và giới hạn

- Windows, Node 24.22.1, npm 11.20.0, Playwright 1.66.1 và Chrome headless 159.0.8154.113. Dùng 4 sản phẩm giả và giữ yêu cầu tải tệp dịch thật cho tới khi ô nhận tiêu điểm. Dòng “CORE UI · #241” trên ảnh là tên của ứng dụng thử đã dùng để phát hiện lỗi này.
- Toàn bộ bốn dòng chạy với Pixel 7 giả lập 412 × 839. Trên v22 kiểm tra thêm 320 × 640, 767 × 1024, 768 × 1024, 1024 × 768 và 1280 × 720. Năm ngôn ngữ gồm Việt, Anh, Nhật, Hàn và Trung. Các kịch bản thêm của v22 có trong [thư viện ảnh](gallery.md).
- Tự rà soát API với [mẫu bộ lọc](https://github.com/sdcorejs/sdcorejs-angular/blob/206fe1285a308fd3df7fd8761b442ed419ded236/versions/v19/projects/sdcorejs-angular/components/table/src/components/filter/mobile-filter/mobile-filter-field.component.html#L102-L142), `SdInput` và nhãn của hộp thoại. Giữ nguyên tên input, output, alias, cấu trúc tùy chọn, sự kiện, khóa dịch, vị trí nhãn và các điểm xuất công khai. Ứng dụng không cần thêm initializer. [Agent độc lập đã đối chiếu API và toàn bộ năm AC](review-246.md).
- **Kiểm tra bổ sung còn lỗi có sẵn.** `check:i18n` trả mã 1 ở cả bốn dòng, cùng 1.152 vị trí trong 110 tệp vượt giới hạn chuỗi tiếng Việt viết trực tiếp. [SHA-256 log đầy đủ](results/i18n.json) giống hệt nhau giữa bản gốc và PR theo từng dòng. Không thay giới hạn hoặc danh sách ngoại lệ. `check:i18n-parity` đạt 1.785 khóa × 5 ngôn ngữ trên mỗi dòng.
- Build ứng dụng có cảnh báo về Sass và ExcelJS. Trình chạy ở v19–21 xác định tệp dịch từ metadata build để xử lý tệp có ký tự Unicode bị mã hóa.
- Chưa thử trên điện thoại vật lý, trình đọc màn hình, trình duyệt khác hoặc dịch vụ thực. Bằng chứng được tách khỏi mã sản phẩm. [Checksum của hồ sơ](SHA256SUMS.txt).
