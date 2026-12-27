# Review độc lập PR #240 theo ba AC của #239

[PR #240](https://github.com/sdcorejs/sdcorejs-angular/pull/240) · [Bàn giao #239](https://github.com/sdcorejs/sdcorejs-angular/issues/239#issuecomment-8114597162) · [Nguồn 814a2337e3ddf4a030b4c97132e58be5e1b3234d](https://github.com/sdcorejs/sdcorejs-angular/commit/814a2337e3ddf4a030b4c97132e58be5e1b3234d) · [CI](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52068351504) · [Báo cáo kiểm chứng](README.md)

**Kết luận ngày 27/12/2026** — Một agent độc lập đã đối chiếu ba AC và không tìm thấy lỗi cần sửa trong phạm vi bộ phân trang. Giữ nguyên mã, SHA và gói thử, chưa merge hay phát hành. Đây là kết quả rà soát kỹ thuật của agent. Không có lượt phê duyệt chính thức của maintainer trên GitHub trong bước này.

| AC | Kết luận | Đối chiếu của reviewer |
|---|---|---|
| 1. Tên truy cập khi mở trực tiếp, nạp trễ và khởi tạo trước | Đạt | [Ảnh và cây trợ năng](gallery.md) cho thấy tên mặc định khi chờ. Nhãn thay đổi trên cùng bảng mà không mất focus. Reviewer còn giữ chunk của từng ngôn ngữ bằng Promise trên bản production. |
| 2. Đổi ngôn ngữ, vòng đời và lazy loading | Đạt | [Năm test](https://github.com/sdcorejs/sdcorejs-angular/blob/814a2337e3ddf4a030b4c97132e58be5e1b3234d/versions/v19/projects/sdcorejs-angular/components/table/src/table.component.paginator-i18n.spec.ts#L74-L157) xác nhận số lần thông báo, hủy trước khi nạp, đổi sau khi hủy, tạo lại, số dòng và tổng chưa biết. Đối chiếu [MatPaginatorIntl](https://github.com/sdcorejs/sdcorejs-angular/blob/814a2337e3ddf4a030b4c97132e58be5e1b3234d/versions/v19/projects/sdcorejs-angular/components/table/src/table.component.ts#L267-L306) và [OnPush](https://github.com/sdcorejs/sdcorejs-angular/blob/814a2337e3ddf4a030b4c97132e58be5e1b3234d/versions/v19/projects/sdcorejs-angular/components/table/src/components/unknown-total-paginator/unknown-total-paginator.component.ts#L79-L83) với MatPaginator và SdTable. Không thay đổi input, output, kiểu nhãn, callback, giá trị mặc định, entry point hay sự kiện phân trang. |
| 3. Đồng bộ và kiểm gói thật | Đạt | [Bốn tệp khớp trên v19–22](results/sync.json), [bốn lượt đầy đủ 11.785 test đạt](results/workspaces.json) và [CI 7/7 job](results/ci.json). Reviewer kiểm 195 checksum của [bộ bằng chứng ban đầu](https://github.com/sdcorejs/sdcorejs-angular/blob/330ebe4195744d24fb8ef05951e5a6a3527c955b/SHA256SUMS.txt), so byte mã và khai báo kiểu trong tarball với dist và hai consumer. [Kiểm tra production](results/replay.txt) xác nhận module bảng đóng góp mã vào output. |

Reviewer trực tiếp kiểm 10/10 ca nạp chậm bằng Chrome trên consumer production. Người thực hiện chạy lại ma trận đó để lưu ảnh và log dưới đây, đồng thời chạy riêng 10 ca mở lạnh. Đây là hai nhóm có 20 trường hợp khác nhau, 20 đạt, 0 lỗi, 0 bỏ qua. Không tính lặp kết quả của reviewer. Bộ 8 ca gốc còn kiểm khởi tạo trước, lọc, sắp xếp, chi tiết, Back và chuyển trang.

## Điều kiện và giới hạn

- Cùng gói thử `@sdcorejs/angular@22.3.16` đã tải lại từ GitHub, SHA-256 `1e83a74ed2e2611e75be5c7babc17653a24d1f6c8f8be3fdf75c30889e60888c`. [Thông tin gói](package-proof.json) và [phiên bản cài thực tế](consumer/versions.json).
- Windows 11 Pro x64, Node 24.22.1, npm 11.20.0, Angular 22.3.4, Material 22.3.5, Playwright 1.63.0, Chrome 159.0.8154.113. Cùng host, Core, catalog và router production. Dữ liệu giả lập 1.234 dòng, không có dịch vụ thật. Chưa thử điện thoại vật lý, trình đọc màn hình, Firefox hoặc Safari.
- Mỗi ca dùng context mới, chọn ngôn ngữ ban đầu bằng `sd-core.language`. Không có initializer Angular trong hai nhóm này. Dùng role và tên chính xác, kiểm trạng thái enabled/disabled, range, combobox khi hiện và danh tính của nhóm phân trang. Các ảnh chỉ chụp viewport của ứng dụng thử.
- Review dùng các kết quả build, unit, CI của đúng SHA. Không chạy lại cả bốn bộ test trong lần review do mã nguồn giữ nguyên. [Các ngoại lệ đã ghi](README.md) gồm nợ check:i18n, đường dẫn script aggregate trên các dòng dẫn xuất, lượt test SdFileExplorer v21 chạy lại và các bước CI bỏ qua.
- **Quan sát ngoài #239.** Trong [DOM Pixel 7 sau nạp](ui/trial/pixel7/slow/accessibility.json), nút mở bộ lọc `filter_alt` đứng trước nhóm paginator và không có tên khi dùng bảng thường. [Template](https://github.com/sdcorejs/sdcorejs-angular/blob/814a2337e3ddf4a030b4c97132e58be5e1b3234d/versions/v19/projects/sdcorejs-angular/components/table/src/table.component.html#L980-L990) chỉ đặt title khi dùng thẻ di động. Tệp này không đổi trong PR. Có thể tái hiện ở Pixel 7 bằng ca `slow`, kiểm nút nằm ngoài group sau khi dịch xong. Hai nút điều hướng trong group có tên. Giữ nguyên phần mở bộ lọc theo phạm vi đã giao.

## Chạy lại trên bản production

Theo [hướng dẫn chuẩn bị consumer](README.md), tạo thư mục `trial`, cài khóa và build production với stats. Từ thư mục `consumer`, chạy các lệnh sau.

```powershell
node verify-trial.mjs
node review-locales.mjs trial
node review-delayed.mjs trial
```

Ba lệnh trên đều trả 0. Lúc chuẩn bị probe nạp chậm, tìm theo mỗi chuỗi “Next page” nhận cả mặc định Material và từ điển tiếng Anh. Script đã dùng cặp khóa và giá trị của catalog để xác định chính xác một chunk, sau đó chạy lại trọn nhóm. Gói ứng dụng giữ nguyên.

## Mở lạnh · 10/10

Hai viewport dùng bảng biết tổng. Giữ nguyên trang 2 khi đổi ngôn ngữ. Nút về trước bị khóa sau khi quay về trang 1.

[Script](consumer/review-locales.mjs) · [Vai trò, tên và focus](review/review-output/roles.json) · [Log](review/review-output/run.txt)

| Viewport | Ngôn ngữ | Trang 1 | Enter sang trang 2 | Đổi ngôn ngữ | Space về trước |
|---|---|---|---|---|---|
| Desktop 1280×720 | vi → en | [Ảnh](review/review-output/desktop/vi/01-cold.png) | [Ảnh](review/review-output/desktop/vi/02-page2.png) | [Ảnh](review/review-output/desktop/vi/03-switch.png) | [Ảnh](review/review-output/desktop/vi/04-back.png) |
| Desktop 1280×720 | en → vi | [Ảnh](review/review-output/desktop/en/01-cold.png) | [Ảnh](review/review-output/desktop/en/02-page2.png) | [Ảnh](review/review-output/desktop/en/03-switch.png) | [Ảnh](review/review-output/desktop/en/04-back.png) |
| Desktop 1280×720 | ja → vi | [Ảnh](review/review-output/desktop/ja/01-cold.png) | [Ảnh](review/review-output/desktop/ja/02-page2.png) | [Ảnh](review/review-output/desktop/ja/03-switch.png) | [Ảnh](review/review-output/desktop/ja/04-back.png) |
| Desktop 1280×720 | ko → vi | [Ảnh](review/review-output/desktop/ko/01-cold.png) | [Ảnh](review/review-output/desktop/ko/02-page2.png) | [Ảnh](review/review-output/desktop/ko/03-switch.png) | [Ảnh](review/review-output/desktop/ko/04-back.png) |
| Desktop 1280×720 | zh → vi | [Ảnh](review/review-output/desktop/zh/01-cold.png) | [Ảnh](review/review-output/desktop/zh/02-page2.png) | [Ảnh](review/review-output/desktop/zh/03-switch.png) | [Ảnh](review/review-output/desktop/zh/04-back.png) |
| Pixel 7 412×839 | vi → en | [Ảnh](review/review-output/pixel7/vi/01-cold.png) | [Ảnh](review/review-output/pixel7/vi/02-page2.png) | [Ảnh](review/review-output/pixel7/vi/03-switch.png) | [Ảnh](review/review-output/pixel7/vi/04-back.png) |
| Pixel 7 412×839 | en → vi | [Ảnh](review/review-output/pixel7/en/01-cold.png) | [Ảnh](review/review-output/pixel7/en/02-page2.png) | [Ảnh](review/review-output/pixel7/en/03-switch.png) | [Ảnh](review/review-output/pixel7/en/04-back.png) |
| Pixel 7 412×839 | ja → vi | [Ảnh](review/review-output/pixel7/ja/01-cold.png) | [Ảnh](review/review-output/pixel7/ja/02-page2.png) | [Ảnh](review/review-output/pixel7/ja/03-switch.png) | [Ảnh](review/review-output/pixel7/ja/04-back.png) |
| Pixel 7 412×839 | ko → vi | [Ảnh](review/review-output/pixel7/ko/01-cold.png) | [Ảnh](review/review-output/pixel7/ko/02-page2.png) | [Ảnh](review/review-output/pixel7/ko/03-switch.png) | [Ảnh](review/review-output/pixel7/ko/04-back.png) |
| Pixel 7 412×839 | zh → vi | [Ảnh](review/review-output/pixel7/zh/01-cold.png) | [Ảnh](review/review-output/pixel7/zh/02-page2.png) | [Ảnh](review/review-output/pixel7/zh/03-switch.png) | [Ảnh](review/review-output/pixel7/zh/04-back.png) |

## Giữ catalog bằng Promise · 10/10

Desktop dùng bảng biết tổng. Pixel 7 dùng bảng chưa biết tổng. Sau khi bảng có dữ liệu, kiểm tra các tên Material và focus nút Next page. Giải phóng Promise, kiểm cùng nút và focus, đổi ngôn ngữ rồi Enter sang trang 2.

[Script](consumer/review-delayed.mjs) · [Vai trò, tên và focus](review/delayed-output/roles.json) · [Log](review/delayed-output/run.txt)

| Viewport | Ngôn ngữ | Chờ bản dịch | Đã nạp | Đổi ngôn ngữ | Enter sang trang 2 |
|---|---|---|---|---|---|
| Desktop 1280×720 | vi → en | [Ảnh](review/delayed-output/desktop/vi/01-pending.png) | [Ảnh](review/delayed-output/desktop/vi/02-ready.png) | [Ảnh](review/delayed-output/desktop/vi/03-switch.png) | [Ảnh](review/delayed-output/desktop/vi/04-page2.png) |
| Desktop 1280×720 | en → vi | [Ảnh](review/delayed-output/desktop/en/01-pending.png) | [Ảnh](review/delayed-output/desktop/en/02-ready.png) | [Ảnh](review/delayed-output/desktop/en/03-switch.png) | [Ảnh](review/delayed-output/desktop/en/04-page2.png) |
| Desktop 1280×720 | ja → vi | [Ảnh](review/delayed-output/desktop/ja/01-pending.png) | [Ảnh](review/delayed-output/desktop/ja/02-ready.png) | [Ảnh](review/delayed-output/desktop/ja/03-switch.png) | [Ảnh](review/delayed-output/desktop/ja/04-page2.png) |
| Desktop 1280×720 | ko → vi | [Ảnh](review/delayed-output/desktop/ko/01-pending.png) | [Ảnh](review/delayed-output/desktop/ko/02-ready.png) | [Ảnh](review/delayed-output/desktop/ko/03-switch.png) | [Ảnh](review/delayed-output/desktop/ko/04-page2.png) |
| Desktop 1280×720 | zh → vi | [Ảnh](review/delayed-output/desktop/zh/01-pending.png) | [Ảnh](review/delayed-output/desktop/zh/02-ready.png) | [Ảnh](review/delayed-output/desktop/zh/03-switch.png) | [Ảnh](review/delayed-output/desktop/zh/04-page2.png) |
| Pixel 7 412×839 | vi → en | [Ảnh](review/delayed-output/pixel7/vi/01-pending.png) | [Ảnh](review/delayed-output/pixel7/vi/02-ready.png) | [Ảnh](review/delayed-output/pixel7/vi/03-switch.png) | [Ảnh](review/delayed-output/pixel7/vi/04-page2.png) |
| Pixel 7 412×839 | en → vi | [Ảnh](review/delayed-output/pixel7/en/01-pending.png) | [Ảnh](review/delayed-output/pixel7/en/02-ready.png) | [Ảnh](review/delayed-output/pixel7/en/03-switch.png) | [Ảnh](review/delayed-output/pixel7/en/04-page2.png) |
| Pixel 7 412×839 | ja → vi | [Ảnh](review/delayed-output/pixel7/ja/01-pending.png) | [Ảnh](review/delayed-output/pixel7/ja/02-ready.png) | [Ảnh](review/delayed-output/pixel7/ja/03-switch.png) | [Ảnh](review/delayed-output/pixel7/ja/04-page2.png) |
| Pixel 7 412×839 | ko → vi | [Ảnh](review/delayed-output/pixel7/ko/01-pending.png) | [Ảnh](review/delayed-output/pixel7/ko/02-ready.png) | [Ảnh](review/delayed-output/pixel7/ko/03-switch.png) | [Ảnh](review/delayed-output/pixel7/ko/04-page2.png) |
| Pixel 7 412×839 | zh → vi | [Ảnh](review/delayed-output/pixel7/zh/01-pending.png) | [Ảnh](review/delayed-output/pixel7/zh/02-ready.png) | [Ảnh](review/delayed-output/pixel7/zh/03-switch.png) | [Ảnh](review/delayed-output/pixel7/zh/04-page2.png) |
