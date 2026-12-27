# Core #239 · Tên truy cập của bộ phân trang

[Issue và bàn giao gói](https://github.com/sdcorejs/sdcorejs-angular/issues/239#issuecomment-8114597162) · [PR #240](https://github.com/sdcorejs/sdcorejs-angular/pull/240) · [Mã nguồn 814a2337e3ddf4a030b4c97132e58be5e1b3234d](https://github.com/sdcorejs/sdcorejs-angular/commit/814a2337e3ddf4a030b4c97132e58be5e1b3234d) · [CI](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52068351504)

[Review độc lập theo 3 AC, 20 ca trình duyệt bổ sung và 80 ảnh](review-240.md) · [Ảnh của lượt kiểm chứng gốc](gallery.md)

## Dùng thử với Angular 22

[Tải sdcorejs-angular-22.3.16.tgz](https://raw.githubusercontent.com/sdcorejs/sdcorejs-angular/826844e82aa5abc293628a296779f5a636a5b99b/sdcorejs-angular-22.3.16.tgz) · [Thông tin bản thử](package-proof.json) · [Kiểm tra tarball](results/tar-check.txt) · [Cài lại từ GitHub](results/replay.txt) · [SHA-256 từng tệp](SHA256SUMS.txt)

**@sdcorejs/angular@22.3.16** là gói thử chưa phát hành. Chọn hậu tố 3.16 để phân biệt với hợp đồng 3.15 trên main. Dùng tệp cụ thể dù registry có phiên bản cùng số. Script dry-run đã build và pack bốn major ở máy local, kiểm tra xung đột, khôi phục manifest. [Job v22](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52068351504/job/160997136462) kiểm mã cùng SHA. Bản tải trực tiếp ở trên là đầu ra local đã được thử và tải lại từ GitHub, 7.388.921 byte.

Trong bản sao consumer Angular 22 sạch, dùng PowerShell với Node 24.22.1 và npm 11.20.0.

```powershell
$file = 'sdcorejs-angular-22.3.16.tgz'
curl.exe -fL 'https://raw.githubusercontent.com/sdcorejs/sdcorejs-angular/826844e82aa5abc293628a296779f5a636a5b99b/sdcorejs-angular-22.3.16.tgz' -o $file
if ($LASTEXITCODE -ne 0) { throw 'Download failed' }
if ((Get-FileHash -Algorithm SHA256 -LiteralPath $file).Hash.ToLowerInvariant() -ne '1e83a74ed2e2611e75be5c7babc17653a24d1f6c8f8be3fdf75c30889e60888c') { throw 'SHA-256 mismatch' }
npm install --save-exact "./$file"
```

**Hoàn nguyên** bằng cách bỏ bản sao thử hoặc khôi phục `package.json` và `package-lock.json` từ trước thử rồi chạy `npm ci`. PR đang tách riêng. Nếu cần đảo sửa đổi mã sau khi áp dụng, dùng `git revert 814a2337e3ddf4a030b4c97132e58be5e1b3234d` trên nhánh sửa mới và kiểm lại bốn dòng. Chưa merge hoặc thay đổi gói trên registry.

## Nguyên nhân và giới hạn thay đổi

- [Mã gốc](https://github.com/sdcorejs/sdcorejs-angular/blob/fa385166d3cb3829b2b6101e40d66ffbaca71d23/versions/v19/projects/sdcorejs-angular/components/table/src/table.component.ts#L267-L285) đọc nhãn một lần. Trong lúc nạp, [I18nService.t()](https://github.com/sdcorejs/sdcorejs-angular/blob/814a2337e3ddf4a030b4c97132e58be5e1b3234d/versions/v19/projects/sdcorejs-angular/i18n/src/i18n.service.ts#L154-L173) có thể trả chuỗi rỗng. Nhãn rỗng thay luôn mặc định Material, paginator đã mở không biết khi nào catalog hoàn tất.
- [Bản sửa](https://github.com/sdcorejs/sdcorejs-angular/blob/814a2337e3ddf4a030b4c97132e58be5e1b3234d/versions/v19/projects/sdcorejs-angular/components/table/src/table.component.ts#L267-L306) dùng tên Material hoặc nhãn hợp lệ trước đó khi chờ, nhận bản dịch đã có ngay khi tạo, theo dõi thay đổi bằng signal, phát `MatPaginatorIntl.changes` và định dạng tổng theo locale. [Paginator chưa biết tổng](https://github.com/sdcorejs/sdcorejs-angular/blob/814a2337e3ddf4a030b4c97132e58be5e1b3234d/versions/v19/projects/sdcorejs-angular/components/table/src/components/unknown-total-paginator/unknown-total-paginator.component.ts#L79-L83) cập nhật view OnPush và tự ngắt khi hủy. Giữ loader bất đồng bộ, API và cách bootstrap. Không nhập catalog vào mã thư viện.
- Trước rollout v19, [5 test mới](https://github.com/sdcorejs/sdcorejs-angular/blob/814a2337e3ddf4a030b4c97132e58be5e1b3234d/versions/v19/projects/sdcorejs-angular/components/table/src/table.component.paginator-i18n.spec.ts) cho [0 đạt / 5 lỗi / 0 bỏ qua](results/red-v19.txt) rồi [5 đạt / 0 lỗi / 0 bỏ qua](results/green-v19.txt). Cùng spec trên cây làm việc từ `fa38516`, trước và sau sửa. Promise giữ catalog cho đến khi có dữ liệu. `tick(200)` chỉ tiến đồng hồ ảo qua debounce của bảng. Cùng nút và cùng bảng được kiểm trước và sau. Số thông báo là 0 khi chờ, 1 khi nạp xong, 2 sau đổi ngôn ngữ. Ba bảng hủy trước khi giải phóng Promise nhận 0 thông báo. Khi tạo lại ba lần từ host đã khởi tạo, chỉ bảng còn sống nhận một thông báo cho mỗi lần đổi.
- Khi bắt đầu, `git fetch origin main` trả `fa385166d3cb3829b2b6101e40d66ffbaca71d23`. Không có thay đổi ở table và i18n v19 từ [mốc review](https://github.com/sdcorejs/sdcorejs-angular/commit/d29cbd9f6392fc0bafb20af285fbc878668b1b55). Trước commit, main lên [96610f3](https://github.com/sdcorejs/sdcorejs-angular/commit/96610f36209b4e4d609a0b23d50884937e84b773), chỉ thêm hợp đồng release 3.15 và cập nhật README. Nhánh `fix/239-paginator-i18n` dùng mốc mới này làm cha.
- Chỉ sửa mã, test và tài liệu table ở v19 rồi chạy `npm run sync`. [Đối chiếu SHA-256](results/sync.json) cho thấy 4 tệp trùng nhau ở 4 major. Bốn tệp `SYNC-STATUS.md` chỉ đổi thời điểm đồng bộ. [Kiểm sync](results/check-sync.txt) đạt. Tự rà với `MatPaginatorIntl`, `SdTable` và paginator chưa biết tổng. Giữ nguyên entry point, input, output và hợp đồng page event. [Review độc lập](review-240.md) xác nhận cả ba AC đạt.

## Consumer và bằng chứng giao diện

[Thư viện ảnh](gallery.md) · [DOM desktop khi chờ và sau nạp](ui/trial/desktop/slow/accessibility.json) · [DOM Pixel 7](ui/trial/pixel7/slow/accessibility.json) · [Kết quả](ui/result.json) · [Phiên bản cài](consumer/versions.json) · [Assertion](consumer/browser.mjs)

Windows 11 Pro x64 build 26200, Node 24.22.1, npm 11.20.0, Playwright 1.63.0, Chrome headless 159.0.8154.113. Desktop 1280×720 và Pixel 7 giả lập 412×839, vi-VN, Asia/Ho_Chi_Minh. Host độc lập mở thẳng `/alpha/product` bằng router. Core, Material, trình dịch và lazy chunk thật. Hàm truy vấn kiểu server chạy trên 1.234 dòng Bút và Vở trong bộ nhớ, có lọc, sort và chia trang. Dữ liệu đều là giả lập.

| Cấu hình | Phiên bản thực cài | Kết quả cả hai kích thước |
|---|---|---|
| [npm 22.3.1](results/locked-ui.txt) | Angular/Material 22.1.6, CLI/build 22.1.7, utils 1.2.5 | 2/2 có tên trên host lạnh, Enter mở trang 2 |
| [npm 22.3.14](results/published-ui.txt) | Angular 22.3.4, CLI/build 22.3.2, CDK/Material/adapter 22.3.5, utils gốc 1.3.2 và lồng 1.3.1 | Tái hiện lỗi 2/2 khi mở lạnh, dù phần tìm kiếm đã dịch. Mất tên 4 nút và combobox desktop, 2 nút Pixel. Khởi tạo trước có tên và mở trang 2 ở 2/2 |
| [Tarball 22.3.16](results/trial-ui.txt) | Cùng bộ 22.3.4 với npm 22.3.14. Cả ba cấu hình dùng TS 6.0.3 | 8/8 đạt, 0 lỗi, 0 bỏ qua. Bốn ca mỗi viewport gồm mở lạnh, giữ catalog, khởi tạo trước và chưa biết tổng |

Dùng manifest và khóa của [snapshot Blueprint b78ae14](https://github.com/sdcorejs/sdcorejs-blueprint/tree/b78ae149071b4f0581f4323bc76bc20dd791fa2c/validation/angular-consumer) cho bộ đối chứng cũ. Host tối giản dùng `filter.quickSearch` cho hai bản npm và `filter.search` cho Core hiện tại. Kết quả này tách riêng với [bộ E2E của ứng dụng mẫu](https://github.com/sdcorejs/sdcorejs-blueprint/issues/21#issuecomment-8105614346). Chưa xác định phiên bản đầu tiên có lỗi hay lỗi click chuột ở bản cũ.

- Lượt kiểm chứng gốc có 142 ảnh toàn trang và 14 tệp JSON theo môi trường, luồng và trạng thái. Tệp JSON lưu cây trợ năng, thuộc tính DOM, trạng thái khóa, tabIndex và focus. Kiểm qua role và tên chính xác. Pixel chỉ có hai nút điều hướng. Desktop thêm số dòng, đầu và cuối khi biết tổng. Nút cuối luôn ẩn nếu chưa biết tổng.
- Khi giữ request của catalog, nhãn vẫn là `Previous page`, `Next page` và các mặc định Material. Giải phóng Promise giữ nguyên nút và focus. Sau khi nạp, kiểm `Trang trước`, `Trang sau`, `Trang đầu`, `Trang cuối`, `Đang hiển thị`. Đổi vi → en → vi trên cùng paginator. Tổng đổi giữa `1.234` và `1,234`. Ở chế độ chưa biết tổng, khoảng chỉ hiển thị các dòng đã nhận.
- Kiểm Tab hoặc Shift+Tab tới nút, Enter tới trang 2, Shift+Tab và Space về trước. Desktop kiểm thêm đầu, cuối khi có, khóa cuối trang, đổi 5 → 10 → 5 bằng combobox. Kiểm lọc Bút còn 617 dòng, qua lại, sort tăng bằng Enter, trang 2, xem chi tiết, Back và trang trước. Back về trang 2 khi biết tổng. Với tổng chưa biết, [quy ước URL](https://github.com/sdcorejs/sdcorejs-angular/blob/814a2337e3ddf4a030b4c97132e58be5e1b3234d/versions/v19/projects/sdcorejs-angular/components/table/sd-table.md#L917) giữ lọc và sort, bắt đầu từ trang 1. Tiếp tục qua trang 2 rồi về trước.
- Consumer thử mới cài đúng tarball bằng `npm install --save-exact`. Đã so khớp SHA-256, integrity SHA-512 trong khóa, đường dẫn `file:`, không symlink và so bytes module đã resolve với entry trong tarball. [Kiểm chứng lặp lại](consumer/verify-trial.mjs) xác nhận có bytes từ module table trong output production.
- Chưa chạy backend, IdP hay dữ liệu thật, thiết bị vật lý, trình đọc màn hình, Safari hoặc Firefox. Không chỉnh bootstrap, chọn phiên bản hay sinh ứng dụng ở hai repo khác.

## Đối chiếu AC

| Issue | AC gốc | Đạt / Chưa đạt / Chưa kiểm chứng | Link bằng chứng | Việc còn lại |
|---|---|---|---|---|
| [#239](https://github.com/sdcorejs/sdcorejs-angular/issues/239) | Bảng với phân trang biết tổng số, cold start và loader nạp trễ có tên truy cập được cho các điều khiển hiển thị. Sau khi bản dịch sẵn sàng không cần tạo lại bảng. Kiểm tra cả đường không cấu hình loader và có khởi tạo trước. | Đạt | [Ảnh](gallery.md) · [Desktop](ui/trial/desktop/slow/accessibility.json) · [Pixel](ui/trial/pixel7/slow/accessibility.json) | Chưa thử với trình đọc màn hình hoặc điện thoại vật lý |
| [#239](https://github.com/sdcorejs/sdcorejs-angular/issues/239) | Có test kiểm tra nhãn sau khi catalog nạp, cập nhật theo ngôn ngữ được hỗ trợ và vòng đời hủy component. Giữ lazy loading, không bỏ kiểm tra theo role hoặc hardcode tiếng Việt. Kiểm tra các nhãn cùng cơ chế, gồm số dòng mỗi trang. | Đạt | [Spec](https://github.com/sdcorejs/sdcorejs-angular/blob/814a2337e3ddf4a030b4c97132e58be5e1b3234d/versions/v19/projects/sdcorejs-angular/components/table/src/table.component.paginator-i18n.spec.ts) · [Trước](results/red-v19.txt) · [Sau](results/green-v19.txt) · [Trình duyệt](results/trial-ui.txt) | [Review độc lập đã hoàn tất](review-240.md) |
| [#239](https://github.com/sdcorejs/sdcorejs-angular/issues/239) | Sửa nguồn dùng chung v19 theo quy trình repo rồi sync các major dẫn xuất. Đính kèm kết quả từng line, test consumer tarball Angular 22, ảnh hai viewport và log tên truy cập đã làm sạch. Ghi rõ các line chưa kiểm thử nếu có. | Đạt | [Đồng bộ](results/sync.json) · [Bốn dòng](results/workspaces.json) · [Consumer](results/replay.txt) · [CI](results/ci.json) | Đã kiểm đủ 4 dòng. Còn nợ i18n và đường dẫn của script aggregate ngoài phạm vi paginator |

## Kết quả local

[Lệnh, mã thoát và số lượng](results/local.json) · [Runtime, seed, coverage và so sánh i18n](results/workspaces.json) · [Test script](results/test-scripts.txt) · [Consumer CLI](results/consumer-cli.txt) · [Dry-run](results/dry-run.txt)

Dùng Windows và runtime nêu trên, Chrome headless trên Windows 11 (Karma ghi Windows 10 theo user agent). Các lệnh cho source dùng gốc repo. `revision` trong nhật ký chỉ commit nền tại lúc chạy cho các bước trước commit. Khi chạy đối chứng ngoài repo, trường này có thể là tên consumer hoặc phiên bản gói. Dòng `red24` là test mới trên source cũ. `green24`, `canonical-build` và `lint-changed` chạy trên cây v19 đã sửa trước sync. Các lệnh build, test:ci, check:i18n sau sync, kiểm consumer và dry-run chạy ở `814a2337e3ddf4a030b4c97132e58be5e1b3234d`.

| Dòng và log | Angular core / CLI / Material / TS | Cài / build | test:ci đạt / lỗi / bỏ qua · exit | check:i18n | Mobile / aggregate gốc |
|---|---|---|---|---|---|
| [v19](results/v19.txt) | 19.2.21 / 19.2.25 / 19.2.19 / 5.7.3 | 0 / 0 | 11.785 / 0 / 0 · 0 | 1 | 0 / 0 |
| [v20](results/v20.txt) | 20.3.25 / 20.3.30 / 20.2.14 / 5.8.3 | 0 / 0 | 11.785 / 0 / 0 · 0 | 1 | 0 / 1 |
| [v21](results/v21.txt) | 21.2.17 / 21.2.17 / 21.2.14 / 5.9.3 | 0 / 0 | 11.784 / 1 / 0 · 1 → 11.785 / 0 / 0 · 0 | 1 | 0 / 1 |
| [v22](results/v22.txt) | 22.1.5 / 22.1.7 / 22.1.5 / 6.0.3 | 0 / 0 | 11.785 / 0 / 0 · 0 | 1 | 0 / 1 |

Cả 4 workspace cài utils 1.3.1. Mỗi dòng dùng nguyên bộ spec, coverage và ngưỡng của repo. Chỉ cách ly cổng Karma 9239–9242 bằng wrapper chuyển tiếp đến cấu hình gốc và trỏ `basePath` về cùng thư mục. V21 lần đầu lỗi [SdFileExplorer khi đổi từ ngăn lệnh sang desktop](https://github.com/sdcorejs/sdcorejs-angular/blob/814a2337e3ddf4a030b4c97132e58be5e1b3234d/versions/v21/projects/sdcorejs-angular/components/file-explorer/src/file-explorer.component.spec.ts#L3654). Lượt chạy lại trọn bộ với cùng seed `302125`, cùng SHA, cổng và cấu hình đạt. Chưa xác định nguyên nhân lỗi thoáng qua. Các lượt có cảnh báo launcher khi dừng Chrome sau khi xuất kết quả.

- `npm ci` root, `npm run sync`, [check:sync](results/check-sync.txt), `test:scripts` (297 đạt, 0 lỗi, 0 bỏ qua), [check:scss-hex](results/check-scss-hex.txt), [lint:release](results/lint-release.txt), hai lệnh kiểm table consumer mặc định ở v19 và dry-run đều trả 0. V21 và v22 mỗi dòng có một cảnh báo eslint-disable không dùng đến ở `file-explorer-column.directive.ts:14`. Angular build consumer có cảnh báo Sass và CommonJS exceljs.
- **check:i18n trả 1 trên cả bốn dòng.** Báo cáo từng dòng có 110 tệp ngoài bảng vượt ngưỡng. Các tệp này có 1.152 vị trí, ngưỡng cộng dồn 43, chênh 1.109. Không có `components/table`. Cả tám log trước và sau trùng SHA-256 `064c590cb1bf096ee2638558875adbaeb8463c005f68fabfb5576153c30cf343`. Log chuẩn lấy từ source v19 đã tách ở `fa38516` và ba bản dẫn xuất trước sync. Không đổi ngưỡng. Xem danh sách từng tệp và số lượng ở bốn log trên.
- Hai script consumer mặc định dùng v19. Khi kiểm **thêm** bằng đối số v20, v21, v22, mobile đều trả 0. [Script aggregate gốc](https://github.com/sdcorejs/sdcorejs-angular/blob/814a2337e3ddf4a030b4c97132e58be5e1b3234d/scripts/check-table-aggregate-consumer.mjs#L12-L23) cả ba trả 1 trước biên dịch do đọc trực tiếp `components/table/src/models/table-aggregate.model.d.ts`. V20 gộp kiểu vào `components/table/index.d.ts`. V21–22 dùng `types/sdcorejs-angular-components-table.d.ts`. [Phép kiểm riêng](probe-aggregate.mjs) đọc `exports["./components/table"].types`, kiểm loại export trong khai báo gộp, giữ nguyên phần compile và kiểm hover. Cả ba trả 0. Cần cập nhật đường dẫn trong script gốc ở công việc riêng. Không sửa script repo hoặc thay thế kết quả thất bại.
- Khi chuẩn bị, đã loại lượt dùng runtime hệ thống do npm chưa trỏ đến Node 24.22.1. Đã cài lại và chạy từ bước tái hiện bằng Node đúng cho cả npm và CLI. Trước khi sync, đã xử lý cảnh báo xuống dòng của spec, tham số CLI cổng không hợp lệ và điều chỉnh fixture cũ theo đúng API. Hai lệnh consumer chạy trong khi dry-run đang thay dist từng báo thiếu khai báo. Đã chạy lại khi dist ổn định. Lần thử Back ban đầu giả định tất cả các bảng đều trở về trang 2. Sau khi đối chiếu quy ước chưa biết tổng, đã kiểm riêng trang 1 và thao tác tiếp ở chế độ này. Không thay test hay mức kiểm tra của CI.

## GitHub Actions

[Run 52068351504](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52068351504) đạt **7/7 job** cho SHA nguồn. [Từng bước, trạng thái và phần bỏ qua](results/ci.json). Các job Angular dùng Chrome Headless 159 trên Linux. Kết quả local bên trên dùng đầy đủ các test của từng dòng.

| Job | Kết quả và phần bỏ qua |
|---|---|
| [Sync](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52068351504/job/160997136500) và [script](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52068351504/job/160997136507) | Đồng bộ đạt, script 297 đạt, 0 lỗi, 0 bỏ qua |
| [v19](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52068351504/job/160997136423) | Lint, build, coverage đạt. 11.784 đạt, 0 lỗi, 1 bỏ qua |
| [v20](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52068351504/job/160997136587) | Lint, build, nhóm lịch sử 1.643 đạt, 0 lỗi, 0 bỏ qua |
| [v21](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52068351504/job/160997136393) | Lint, build, nhóm lịch sử 1.643 đạt, 0 lỗi, 0 bỏ qua |
| [v22](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52068351504/job/160997136462) | Lint, build, coverage, locale consumer đã pack và kiểm overlay với chuột đạt. 11.784 đạt, 0 lỗi, 1 bỏ qua |
| [Showcase](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52068351504/job/160997136190) | 494 đạt, 0 lỗi cuối, 145 bỏ qua, 1 flaky `map-panel MP-V-01 dark` tại Asia/Bangkok đạt khi chạy lại. Bước upload report khi lỗi được bỏ qua |

Log tổng v19, v22 không nêu tên test bỏ qua. Theo [điều kiện workflow](https://github.com/sdcorejs/sdcorejs-angular/blob/814a2337e3ddf4a030b4c97132e58be5e1b3234d/.github/workflows/ci.yml), nhóm lịch sử v20–21 không chứa spec table mới và bỏ qua các bước dành cho v22 gồm cài strict, coverage đầy đủ, locale consumer, overlay và upload. V22 bỏ qua cài và nhóm test lịch sử. `check:i18n` được báo riêng ở local.

## Chạy lại

### Mã Core

Dùng checkout mới ở `814a2337e3ddf4a030b4c97132e58be5e1b3234d`, đúng Node 24.22.1, Chrome có sẵn và thư mục đích trống. Đặt biến `CHROME_BIN` nếu cần. Lệnh dưới đây chạy trực tiếp khi cổng Karma mặc định rảnh. Các lượt đo ở trên dùng cổng riêng. Xem [lệnh và seed](results/local.json) để lặp theo từng dòng. Trên PowerShell, gán `$env:JASMINE_SEED='302125'` cho lượt v21 cùng seed. Runner có thể đăng ký spec theo thứ tự khác giữa các lần build.

```powershell
node -v
npm version --json
npm ci
foreach ($v in 'v19','v20','v21') { npm --prefix "versions/$v" ci --legacy-peer-deps }
npm --prefix versions/v22 ci
npm run check:sync
npm run test:scripts
npm run lint:release
npm run check:scss-hex
foreach ($v in 'v19','v20','v21','v22') {
  npm --prefix "versions/$v" run build
  npm --prefix "versions/$v" run test:ci
  npm --prefix "versions/$v" run check:i18n
}
npm run check:table-mobile-consumer
npm run check:table-aggregate-consumer
foreach ($v in 'v20','v21','v22') {
  npm run check:table-mobile-consumer -- $v
  npm run check:table-aggregate-consumer -- $v
  node ../evidence/probe-aggregate.mjs $v .
}
powershell -ExecutionPolicy Bypass -File ./scripts/deploy.ps1 -PatchVersion 3.16 -OutputPath "$PWD/../pack" -DryRun -SkipInstall
```

Đặt thư mục bằng chứng cạnh checkout với tên `evidence` khi chạy script bổ sung. Muốn tái hiện lỗi cũ, dùng bản sao riêng ở `fa38516`, lấy duy nhất spec mới từ commit sửa, chạy lệnh `red24` trong nhật ký, bỏ tham số wrapper nếu dùng cổng mặc định. Ở checkout đã sửa, chạy cùng lệnh để thấy cả 5 test đạt. Không dùng hash của một lần đóng gói mới thay cho hash của tệp bàn giao.

### Consumer

Từ thư mục bằng chứng đã tải đủ, chạy từng thư mục sạch. Manifest được đổi tên thành `core239-consumer`, loại script ứng dụng mẫu, chuẩn hóa đường dẫn tương đối đến tarball và giữ dependency, phiên bản, integrity đã kiểm. Trình duyệt dùng Chrome cài cục bộ, cổng loopback do hệ điều hành cấp, context riêng cho từng ca. [Mã tạo host](consumer/setup.mjs) ghi tệp vào các thư mục thử. Kết quả chạy lại nằm trong `consumer/output/playwright`.

```powershell
Set-Location consumer
foreach ($dir in 'locked','published','trial') {
  node setup.mjs $dir
  npm --prefix $dir ci
  Push-Location $dir
  node node_modules/@angular/cli/bin/ng.js build --configuration production --stats-json
  Pop-Location
  if ($dir -eq 'trial') { node verify-trial.mjs }
  node browser.mjs $dir verify
}
```

Với `published`, chữ `REPRODUCED` nghĩa là đã khẳng định lỗi mất tên của bản npm. Với `trial`, script phải kết thúc bằng 8 ca PASS. Chỉ đính kèm log chọn lọc, dữ liệu thử và ảnh. Không chia sẻ trace trình duyệt hoặc thông tin xác thực.
