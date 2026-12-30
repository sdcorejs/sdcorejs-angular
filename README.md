# Kết quả kiểm tra #245 trên các gói npm 3.15

**Cả bốn gói vẫn mất tên trợ năng của ô “Giá trị” khi người dùng mở bộ lọc mobile trước khi tải xong bản dịch.** Sau khi dịch đã đến, DOM và Playwright có tên “Giá trị” nhưng cây trợ năng Chrome vẫn trả `name = ""`. Khi mở sau lúc dịch đã sẵn sàng, Chrome đọc đúng tên.

[Issue #245](https://github.com/sdcorejs/sdcorejs-angular/issues/245) · [PR #246](https://github.com/sdcorejs/sdcorejs-angular/pull/246) · [Mục lục 348 ảnh và dữ liệu Chrome](gallery.md) · [Báo cáo chi tiết](report/README.md) · [ZIP gốc](issue-245-npm-3.15-814bae709-20261230.zip) · [SHA-256 của ZIP](issue-245-npm-3.15-814bae709-20261230.zip.sha256)

## Kết quả ngày 30/12/2026

| Gói npm | Angular | Mở sớm, mất tên | Mở muộn, đúng tên | Mở sớm, DOM đã có nhãn nhưng Chrome vẫn trả tên rỗng |
| --- | --- | --- | --- | --- |
| [19.3.15](https://www.npmjs.com/package/@sdcorejs/angular/v/19.3.15) | 19.2.21 | 42/42 | 12/12 | 24/24 |
| [20.3.15](https://www.npmjs.com/package/@sdcorejs/angular/v/20.3.15) | 20.3.25 | 42/42 | 12/12 | 24/24 |
| [21.3.15](https://www.npmjs.com/package/@sdcorejs/angular/v/21.3.15) | 21.2.17 | 42/42 | 12/12 | 24/24 |
| [22.3.15](https://www.npmjs.com/package/@sdcorejs/angular/v/22.3.15) | 22.3.4 | 42/42 | 12/12 | 24/24 |
| **Tổng** | | **168/168** | **48/48** | **96/96** |

Mỗi gói được kiểm tra ở 320 × 640, 412 × 839 và 767 × 1024 trên cả bảng và thẻ. Ở mỗi kích thước có 14 lần đo mở sớm, gồm 6 lần đang chờ và 8 lần sau khi dịch đã tới, cùng 4 lần đối chứng mở muộn. Cột cuối là một phần của nhóm mở sớm. [Dữ liệu của 72 kịch bản](report/summary.json) giữ lại cả lần đọc đầu và các lần đọc chẩn đoán.

| Bảng · nhập trước khi tải xong | Thẻ · để trống đến khi dịch tới |
| --- | --- |
| ![Bảng với mã SP-002](report/output/playwright/v19/412x839/field-early/after/table-field/05-translated.png) | ![Thẻ với ô trống khi đã tải bản dịch](report/output/playwright/v22/412x839/field-empty/after/cards-field/05-translated.png) |
| [19.3.15 · DOM và cây trợ năng](report/output/playwright/v19/412x839/field-early/after/table-field/accessibility.json) | [22.3.15 · DOM và cây trợ năng](report/output/playwright/v22/412x839/field-empty/after/cards-field/accessibility.json) |

Ở bước `05-translated`, đối chiếu `focusedControl.dom.labelText` và `playwrightName` với `name` và `axNames`. [Phép đo bổ sung](report/output/playwright/immediate/results.json) đọc ngay khi DOM đổi nhãn. Cả 16 kịch bản đều mất tên ở thời điểm đó và sau khi đặt lại tiêu điểm. Các phép đo bổ sung được tính riêng.

## Đối chiếu cùng kích thước với PR #246

Cả hai lượt sử dụng cùng mã ứng dụng mẫu và cùng 18 phép đo cho mỗi dòng Angular ở 412 × 839. Trên bốn gói npm, 56/56 lần đo mở sớm mất tên. Trên bốn gói build từ [commit 206fe1285](https://github.com/sdcorejs/sdcorejs-angular/commit/206fe1285a308fd3df7fd8761b442ed419ded236), 56/56 lần đo mở sớm đúng tên. Cả hai lượt đều đạt 16/16 lần đối chứng. [Bản sửa đã được kiểm tra riêng](https://github.com/sdcorejs/sdcorejs-angular/blob/05fd8d7366d0281c439b44be3921101caad38c25/review-246.md) và chưa có trong [v3.15](https://github.com/sdcorejs/sdcorejs-angular/tree/814bae709528b6b48b680c12ccd61ec4f23e794a).

| Dòng | Gói npm · 412 × 839 | Bản sửa · 412 × 839 |
| --- | --- | --- |
| v19 | [4/18 đạt](report/output/playwright/v19/412x839/field-checks.json) | [18/18 đạt](https://github.com/sdcorejs/sdcorejs-angular/blob/05fd8d7366d0281c439b44be3921101caad38c25/ui/v19/field-checks.json) |
| v20 | [4/18 đạt](report/output/playwright/v20/412x839/field-checks.json) | [18/18 đạt](https://github.com/sdcorejs/sdcorejs-angular/blob/05fd8d7366d0281c439b44be3921101caad38c25/ui/v20/field-checks.json) |
| v21 | [4/18 đạt](report/output/playwright/v21/412x839/field-checks.json) | [18/18 đạt](https://github.com/sdcorejs/sdcorejs-angular/blob/05fd8d7366d0281c439b44be3921101caad38c25/ui/v21/field-checks.json) |
| v22 | [4/18 đạt](report/output/playwright/v22/412x839/field-checks.json) | [18/18 đạt](https://github.com/sdcorejs/sdcorejs-angular/blob/05fd8d7366d0281c439b44be3921101caad38c25/ui/v22/field-checks.json) |

## Nguồn và cách sử dụng

- [Bản ghi gói](report/packages.json) có đường dẫn npm, phiên bản, mã băm và thông tin module bảng trong ứng dụng. Bốn tarball trùng từng byte với bản lưu từ [quy trình phát hành 3.15](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52282776714). [CI của PR #246](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52426197045) là lượt kiểm tra riêng trên bản sửa.
- Mở [mục lục](gallery.md) để xem trực tiếp từng ảnh và dữ liệu. Để xem báo cáo tương tác ngoại tuyến, tải [ZIP](issue-245-npm-3.15-814bae709-20261230.zip) bằng **Download raw file**, giải nén toàn bộ rồi mở `index.html`. [Thư mục report](report/) chứa đủ 511 tệp gốc, gồm [hướng dẫn chạy lại](report/README.md), [script PowerShell](report/reproduce.ps1) và [danh sách SHA-256](report/SHA256SUMS.txt).
- Windows, Node 24.22.1, npm 11.20.0, Playwright 1.66.1 và Chrome headless 159. Dùng bốn sản phẩm giả, tệp dịch tiếng Việt thật có trì hoãn và Pixel 7 giả lập cùng hai kích thước tùy chỉnh. Chưa thử trên thiết bị vật lý, trình đọc màn hình, trình duyệt khác hay dịch vụ nghiệp vụ thật.
