# Nút mở bộ lọc trên điện thoại

[Issue #241](https://github.com/sdcorejs/sdcorejs-angular/issues/241) · [PR #242](https://github.com/sdcorejs/sdcorejs-angular/pull/242) · [Nguồn e64ab3838](https://github.com/sdcorejs/sdcorejs-angular/commit/e64ab383842de6bbfae42feb2a23b169f0025cf9) · [CI 52125065405](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52125065405) · [50 ảnh và DOM ban đầu](gallery.md) · [Review độc lập](review-242.md) · [Ảnh và DOM bổ sung](review-gallery.md) · [SHA-256](SHA256SUMS.txt)

| Mốc kiểm tra | Git SHA |
|---|---|
| main trước sửa | [`96610f36209b4e4d609a0b23d50884937e84b773`](https://github.com/sdcorejs/sdcorejs-angular/commit/96610f36209b4e4d609a0b23d50884937e84b773) |
| Nhánh `fix/241-mobile-filter-accessible-name` | [`e64ab383842de6bbfae42feb2a23b169f0025cf9`](https://github.com/sdcorejs/sdcorejs-angular/commit/e64ab383842de6bbfae42feb2a23b169f0025cf9) |

## Kết quả review độc lập

Agent xác nhận cả ba AC đều đạt trên cùng commit nguồn. [Hồ sơ review](review-242.md) ghi kết quả chạy lại và đối chứng. [Các ca bổ sung](review-gallery.md) gồm năm ngôn ngữ, phím Space, hai điều kiện cùng lúc và lỗi tải bản dịch. Khi mở trước lúc tải xong, phần **bên trong hộp thoại** còn thiếu tiêu đề và tên hai nút Hủy, Áp dụng ở cả bản nền lẫn PR. Đây là phát hiện ngoài phạm vi nút mở, xem [đối chứng trước](review/pending/before/table/accessibility.json) và [sau](review/pending/after/table/accessibility.json).

## Tiêu chí nghiệm thu

| AC của #241 | Kết quả | Kiểm chứng |
|---|---|---|
| Khi nút lọc xuất hiện trên mobile, cả bảng thường và dạng thẻ đều có tên truy cập hữu ích từ lúc catalog còn chờ. Bảng thường giữ nút chỉ có biểu tượng, thẻ giữ nhãn hiển thị. | Đạt | [Bảng trước](ui/before/pixel7/table-slow/accessibility.json) · [Bảng sau](ui/after/pixel7/table-slow/accessibility.json) · [Thẻ trước](ui/before/pixel7/cards-slow/accessibility.json) · [Thẻ sau](ui/after/pixel7/cards-slow/accessibility.json) |
| Khi catalog sẵn sàng hoặc đổi ngôn ngữ, nút trên cùng bảng cập nhật tên và giữ focus. Bảng thường dùng `core.component.table.filter`, thẻ giữ tên `core.component.table.mobile.filter-open` kèm số bộ lọc đang áp dụng. Kiểm bằng role và tên, mở/đóng bằng bàn phím và chạm, giữ autoId và ẩn ở desktop hoặc khi tắt lọc. | Đạt | [Đổi ngôn ngữ, bàn phím và chạm](ui/after/pixel7/table-cold/accessibility.json) · [Đếm 0 → 1 → 0](ui/after/pixel7/cards-cold/accessibility.json) · [Vắng nút trên desktop và khi tắt lọc](gallery.md) |
| Có test trượt trên mã cũ và đạt sau sửa. Sửa nguồn chung v19 rồi đồng bộ, kiểm chứng v19–22. Bàn giao PR riêng, CI đúng SHA, ảnh và DOM đã làm sạch ở Pixel 7 giả lập 412×839 và desktop 1280×720. | Đạt | [Hồi quy](results/regression.txt) · [Đồng bộ](results/sync.json) · [Local](results/local.json) · [CI](results/ci.json) · [Consumer](results/packages.json) |

## Lỗi và cách sửa

Trên [bảng thường](https://github.com/sdcorejs/sdcorejs-angular/blob/96610f36209b4e4d609a0b23d50884937e84b773/versions/v19/projects/sdcorejs-angular/components/table/src/table.component.html#L888-L991), nút nằm trong nhánh tắt thẻ nhưng chỉ được truyền `title` khi bật thẻ. Biểu tượng ẩn khỏi cây trợ năng. Nút HTML thiếu tên cả khi đã có bản dịch. Ở dạng thẻ, [dịch vụ i18n](https://github.com/sdcorejs/sdcorejs-angular/blob/e64ab383842de6bbfae42feb2a23b169f0025cf9/versions/v19/projects/sdcorejs-angular/i18n/src/i18n.service.ts#L165-L178) trả chuỗi rỗng trong lúc nạp mô-đun ngôn ngữ. Cả tên lẫn chữ trên nút tạm thời biến mất.

- Bảng thường truyền nhãn vào `tooltip` theo [quy ước của SdButton](https://github.com/sdcorejs/sdcorejs-angular/blob/e64ab383842de6bbfae42feb2a23b169f0025cf9/versions/v19/projects/sdcorejs-angular/components/button/src/button.component.ts#L292-L302). Nút vẫn chỉ hiện biểu tượng. Dạng thẻ giữ [chữ hiển thị và số bộ lọc đã áp dụng](https://github.com/sdcorejs/sdcorejs-angular/blob/e64ab383842de6bbfae42feb2a23b169f0025cf9/versions/v19/projects/sdcorejs-angular/components/table/src/components/mobile-toolbar/mobile-filter-chips.component.ts#L48-L56).
- [Hàm chọn nhãn](https://github.com/sdcorejs/sdcorejs-angular/blob/e64ab383842de6bbfae42feb2a23b169f0025cf9/versions/v19/projects/sdcorejs-angular/components/table/src/services/table-filter/table-mobile-filter.util.ts#L49-L60) ưu tiên `core.component.table.mobile.filter-open` khi có số lượng, kể cả 0. Với nút biểu tượng hoặc khi thiếu bản dịch có số lượng, dùng `core.component.table.filter`. Nếu bản dịch trống hoặc chỉ trả lại khóa thì dùng `Filter`. Angular tính lại nhãn khi dữ liệu bản dịch hoặc số lượng thay đổi. Không thêm đăng ký sự kiện, không thay luồng khởi tạo của host.
- Tự rà soát API với `SdButton` và `SdTableMobileFilterChipsComponent`. Giữ nguyên input, output, alias, payload sự kiện, các nhóm option, callback, giá trị mặc định, binding hai chiều, export và entry point. [So sánh gói v22](results/api.json) cho thấy trong 118 tệp khai báo và manifest chỉ có thêm một thuộc tính `protected` trên `SdTable`. Không đổi phân trang, dependency hoặc workflow. [Review độc lập ngày 28/12/2026](review-242.md) đã xác nhận tính tương thích API.

## Chứng cứ trên trình duyệt

Dùng Windows 11 Pro x64 10.0.26200, Node 24.22.1, npm 11.20.0, Google Chrome Headless 159.0.8154.113. Playwright 1.66.1 với `expect` từ `@playwright/test` 1.63.0. Pixel 7 giả lập 412×839, desktop 1280×720, ngôn ngữ trình duyệt vi-VN, múi giờ Asia/Ho_Chi_Minh.

[Host Angular 22.3.4](consumer/setup.mjs) chạy production với Material/CDK 22.3.5, CLI và builder 22.3.2, TypeScript 6.0.3. Bốn mặt hàng tự tạo SP-001 đến SP-004, dữ liệu local. Thư viện, bộ lọc, dịch vụ ngôn ngữ và hộp thoại đều là mã thật. Không có initializer i18n của host. Chưa thử thiết bị thật, TalkBack, VoiceOver, trình đọc màn hình khác, Firefox, Safari hay dịch vụ backend. Ảnh và DOM là từ gói v22. Các bản khác được kiểm bằng build và test Angular.

Hai gói được đóng cục bộ từ hai bản build v22 ở trên. Cùng mang phiên bản workspace `22.2.15`, chưa phát hành. [Dữ liệu kiểm tra gói](results/packages.json) ghi SHA-256, integrity, đường dẫn file trong lock, hàm băm của entry point, số byte đi vào bundle và phiên bản thực cài. [Script đối chiếu](consumer/verify.mjs) xác nhận nội dung module bảng cài tại host trùng bản trong tarball và được dùng trong bundle production. Cả hai bản có cùng mã host, khác mã bảng.

| Trạng thái | Bảng thường | Dạng thẻ |
|---|---|---|
| Trước sửa, đang chờ | Không có tên | Không có tên |
| Trước sửa, tiếng Việt | Không có tên | Bộ lọc, 0 đang lọc |
| Sau sửa, đang chờ | Filter | Filter |
| Sau sửa, tiếng Việt | Bộ lọc | Bộ lọc, 0 đang lọc |
| Sau sửa, tiếng Anh | Filter | Filters, 0 active |
| Lọc SP-002 trên thẻ | Không áp dụng | Bộ lọc, 1 đang lọc → Filters, 1 active |

[Playwright](consumer/browser.mjs) tạo ngữ cảnh riêng cho từng ca. Ca tải chậm giữ request mô-đun tiếng Việt thật bằng promise, kiểm tra tên khi request còn chờ rồi tiếp tục. Ca cache lạnh mở thẳng bảng, không can thiệp mạng. Locator kiểm tra đồng thời role `button`, tên chính xác và `data-autoid`. Tên được đo trong cây trợ năng, không suy ra từ ảnh.

- [Trước sửa](ui/before/results.json) có hai ca mobile tái hiện và hai đối chứng desktop. 8 ảnh.
- [Sau sửa](ui/after/results.json) đạt 10/10 ca. 42 ảnh. Giữ cùng nút khi cập nhật bản dịch. Shift+Tab đến nút, Enter mở, Escape đóng và trả focus. Gọi sự kiện click của nút đổi ngôn ngữ trên host để tránh chuyển focus sang thanh ngôn ngữ. Dùng thao tác chạm giả lập để mở và Hủy.
- Kiểm tra thêm khi áp dụng một điều kiện, đổi ngôn ngữ, mở lại và xóa điều kiện. Tên vẫn đếm điều kiện đã áp dụng cho đến lúc xác nhận xóa. Kiểm tra cả hai autoId vắng mặt ở desktop và khi tắt lọc.

## Kiểm thử và đồng bộ

[Spec hồi quy](https://github.com/sdcorejs/sdcorejs-angular/blob/e64ab383842de6bbfae42feb2a23b169f0025cf9/versions/v19/projects/sdcorejs-angular/components/table/src/table.component.mobile-filter-label.spec.ts) chạy trước khi thay đổi mã. [Trích log](results/regression.txt) trên v19 cho thấy 3 trượt, 1 qua, exit 1. Giữ nguyên spec sau sửa, 4 qua, 0 trượt, 0 bỏ qua, exit 0. Test điều khiển promise của loader trên cùng instance và kiểm tra phần tử có focus. `tick(200)` chạy đồng hồ ảo của debounce trong khi promise vẫn bị giữ. Không đợi bằng thời gian thực để đoán khi nào bản dịch về.

Sửa và build v19 trước, sau đó `npm run sync`. [Đối chiếu SHA-256](results/sync.json) cho cả bảy tệp dùng chung trên từng phiên bản. Bốn tệp `SYNC-STATUS.md` chỉ đổi thời điểm đồng bộ. Trên commit cuối, `check:sync`, `test:scripts` (297 qua, 0 trượt, 0 bỏ qua), `lint:release`, `check:scss-hex` (0 phát hiện), `check:table-mobile-consumer` và `check:table-aggregate-consumer` đều trả mã 0. Hai kiểm tra consumer chạy v19 theo mặc định.

### Kết quả cục bộ

[Xem lệnh, phiên bản, mã thoát, thời gian, coverage và cảnh báo](results/local.json). Mỗi dòng dùng đúng dependency trong lockfile. v19–21 cài với `--legacy-peer-deps`, v22 cài strict. Các bước trước commit được đánh dấu riêng trong trường `snapshot`. Hai lệnh pack và install bản đối chứng chạy ngoài Git, trường `gitHead` của chúng rỗng. [Build nền và phép đối chiếu package](results/packages.json) xác định nguồn của chúng.

| Dòng | Angular / CLI | CDK và Material | TypeScript | Build | test:ci qua / trượt / bỏ qua | check:i18n-parity | check:i18n |
|---|---|---|---|---|---|---|---|
| v19 | 19.2.21 / 19.2.25 | 19.2.19 | 5.7.3 | 0 | [11.784 / 0 / 0](results/v19-test-ci.txt) | 0 | 1, như nền |
| v20 | 20.3.25 / 20.3.30 | 20.2.14 | 5.8.3 | 0 | [11.784 / 0 / 0](results/v20-test-ci.txt) | 0 | 1, như nền |
| v21 | 21.2.17 / 21.2.17 | 21.2.14 | 5.9.3 | 0 | [11.784 / 0 / 0](results/v21-test-ci.txt) | 0 | 1, như nền |
| v22 | 22.1.5 / 22.1.7 | 22.1.5 | 6.0.3 | 0 | [11.784 / 0 / 0](results/v22-test-ci.txt) | 0 | 1, như nền |


- **Hai kiểm tra i18n đo hai việc khác nhau.** Mỗi dòng có đủ 1.782 khóa trong 5 ngôn ngữ. `check:i18n` vẫn trả 1 trên cả bốn dòng do chuỗi tiếng Việt viết trực tiếp. So với log v22 trên commit nền, cả bốn log có cùng SHA-256 `064c590cb1bf096ee2638558875adbaeb8463c005f68fabfb5576153c30cf343`. 110 tệp vượt ngưỡng chứa 1.152 trường hợp, tổng cho phép 43, vượt 1.109. Trong đó có 0 tệp thuộc `components/table`. Giữ nguyên ngưỡng.
- Lint v21 và v22 mỗi bản báo một chỉ thị ESLint thừa ở `file-explorer-column.directive.ts:14`. Cả hai bản build host đều có cảnh báo Sass, eval và CommonJS của ExcelJS. Không sửa các thành phần ngoài phạm vi.

### GitHub Actions

[Run 52125065405](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52125065405) trên head PR `e64ab383842de6bbfae42feb2a23b169f0025cf9` · [Job, step, bước bị skip và số liệu](results/ci.json) · [Workflow](https://github.com/sdcorejs/sdcorejs-angular/blob/e64ab383842de6bbfae42feb2a23b169f0025cf9/.github/workflows/ci.yml)

Cả 7 job đều đạt ở lần chạy đầu. [Showcase](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52125065405/job/161178601534) có 495 ca qua, 0 trượt, 145 bỏ qua trên hai múi giờ Asia/Bangkok và UTC. Những ca bỏ qua không được tính là đã kiểm.

[Repository script tests](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52125065405/job/161178601046) · [Verify four-line workspace sync](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52125065405/job/161178601303) · [Angular compatibility (v22)](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52125065405/job/161178601347) · [Angular compatibility (v21)](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52125065405/job/161178601350) · [Canonical v19 lint, build and coverage](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52125065405/job/161178601406) · [Angular compatibility (v20)](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52125065405/job/161178601435) · [Showcase e2e (Playwright)](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52125065405/job/161178601534)

CI v19 và v22 chạy suite coverage trên Chrome Headless Linux, mỗi dòng 11.783 qua, 0 trượt, 1 bỏ qua. Log tổng hợp Karma không chỉ ra tên test bị bỏ qua. CI v20 và v21 mỗi dòng 1.643 qua, 0 trượt, 0 bỏ qua. Danh sách `--include` của hai job này loại phần bảng, vì vậy kết quả kiểm tra bảng v20 và v21 dựa vào hai lượt chạy trọn bộ tại máy.

## Chạy lại

### Hồi quy và các bước kiểm thư viện

Chạy trên bản sao riêng của [repository](https://github.com/sdcorejs/sdcorejs-angular) ở commit muốn kiểm. Dùng Node 24.22.1, npm 11.20.0 và Chrome. Để tái hiện trước sửa, checkout [commit nền](https://github.com/sdcorejs/sdcorejs-angular/commit/96610f36209b4e4d609a0b23d50884937e84b773) trong một bản sao sạch rồi lấy **duy nhất** [tệp spec mới](https://github.com/sdcorejs/sdcorejs-angular/blob/e64ab383842de6bbfae42feb2a23b169f0025cf9/versions/v19/projects/sdcorejs-angular/components/table/src/table.component.mobile-filter-label.spec.ts) từ commit sửa. Sau đó chạy lệnh test riêng v19. Để kiểm sau sửa, dùng [commit PR](https://github.com/sdcorejs/sdcorejs-angular/commit/e64ab383842de6bbfae42feb2a23b169f0025cf9) nguyên trạng trong bản sao thứ hai.

```powershell
npm ci
foreach ($n in 19,20,21) {
  npm --prefix "versions/v$n" ci --legacy-peer-deps
}
npm --prefix versions/v22 ci
npm --prefix versions/v19 test -- sdcorejs-angular --watch=false --browsers=ChromeHeadlessCI --include=projects/sdcorejs-angular/components/table/src/table.component.mobile-filter-label.spec.ts --include=projects/sdcorejs-angular/testing/global-test-setup.spec.ts
```

Trên SHA sửa, chạy các bước sau. Lệnh dưới dùng port Karma mặc định, chạy lần lượt khi port trống. Ở lần đo này dùng file cấu hình bổ sung đặt ngoài repo để tách cổng 9319–9322, giữ nguyên các ngưỡng coverage, seed ngẫu nhiên và cấu hình gốc. Xem [các lệnh đã chạy](results/local.json) và [cấu hình v20](consumer/karma-v20.cjs). Với bố cục của lần đo, đặt cấu hình bên cạnh thư mục `core` chứa repo. SHA đã đồng bộ nên chỉ cần `check:sync` khi chạy lại.

```powershell
npm run check:sync
npm run test:scripts
npm run lint:release
npm run check:scss-hex
foreach ($n in 19..22) {
  npm --prefix "versions/v$n" run build
  npm --prefix "versions/v$n" run test:ci
  npm --prefix "versions/v$n" run check:i18n-parity
  npm --prefix "versions/v$n" run check:i18n
}
npm run check:table-mobile-consumer
npm run check:table-aggregate-consumer
```

### So sánh hai ứng dụng production

Đặt bản sao chạy thử của thư mục `consumer` bên cạnh hai thư mục `base-core` và `fixed-core` chứa mã ở từng SHA phía trên. Cài và build workspace v22 của từng SHA trước, giữ hai thư mục dist riêng. Cần `tar` và Chrome. Chạy trong thư mục `consumer` với hai thư mục con `before` và `after` chưa tồn tại. Hai tệp seed giữ phiên bản công cụ và dependency của host. Tên dự án thử trong seed đã được đổi thành `mobile-filter-consumer`. Bước cài đặt thay Core trong seed bằng đường dẫn file vừa tạo.

```powershell
foreach ($mode in 'before','after') {
  $repo = if ($mode -eq 'before') { '../base-core' } else { '../fixed-core' }
  node setup.mjs $mode
  Copy-Item -LiteralPath seed/package.json,seed/package-lock.json -Destination $mode
  npm pack "$repo/versions/v22/dist/sdcorejs-angular" --pack-destination $mode --ignore-scripts
  Push-Location $mode
  npm install --save-exact ./sdcorejs-angular-22.2.15.tgz
  node node_modules/@angular/cli/bin/ng.js build --configuration production --stats-json
  Pop-Location
  node verify.mjs $mode
  node browser.mjs $mode verify
}
```

Xem [tệp sinh host](consumer/setup.mjs), [khóa dependency](consumer/seed/package-lock.json) và [kết quả kỳ vọng](gallery.md). Ca trước sửa thành công khi phát hiện đúng lỗi. Mỗi lần chạy xuất ảnh và DOM vào `ui` bên dưới thư mục làm việc. Hash trong hồ sơ mô tả chính các tệp đã kiểm ở lần này.

### Hoàn tác

Nhánh PR độc lập và chưa merge. Để ngừng thử, bỏ ứng dụng thử riêng và quay về bản build từ commit nền. Nếu cần hoàn tác thay đổi mã đã đưa lên nhánh tích hợp sau này, tạo nhánh mới và dùng `git revert e64ab383842de6bbfae42feb2a23b169f0025cf9`, sau đó chạy lại kiểm tra đồng bộ và ma trận kiểm thử. Không có thay đổi dữ liệu hay bản phát hành cần thu hồi.
