# Bỏ request sinh test và lấy IP khỏi Core UI

Thay đổi dựa trên `7a9d7ecc`, `origin/main` sau `v3.8`. Source chuẩn nằm ở `versions/v19`. Rollout dùng `npm run sync` với PowerShell và bộ chuyển lệnh sao chép trên Linux. `npm run check:sync` xác nhận ba line dẫn xuất. [Issue #174](https://github.com/sdcorejs/sdcorejs-angular/issues/174) · [Socket 22.3.8](https://socket.dev/npm/package/@sdcorejs/angular/alerts/22.3.8?alert_name=networkAccess)

## Phạm vi consumer đã rà

- Trên cả bốn line, `SdAutoidInspector`, `[config]`, `[enabled]`, `SD_AUTOID_INSPECTOR_CONFIGURATION` và `SdAutoidInspectorConfiguration` đi qua entry point Inspector và barrel `components`. Luồng sinh test nằm trong component, template, model, spec và tài liệu của Inspector. Showcase chỉ tham chiếu tài liệu của nó.
- `SdUtilities.getClientPublicIp` đi qua entry point `utilities/extensions` và barrel `utilities`. Tarball `*.3.8` đã yêu cầu caller chỉ định endpoint. Repo chỉ gọi helper trong test và tài liệu. Không có Core UI component nào cần hiển thị IP.
- Phạm vi đã kiểm chứng gồm checkout và consumer sạch cài mỗi tarball. Các ứng dụng downstream ngoài workspace chưa được kiểm tra.

## Migration

- **Inspector.** Bỏ `host` khỏi `[config]` hoặc giá trị của `SD_AUTOID_INSPECTOR_CONFIGURATION`. Giữ `root` và `extraRequireSelectors` khi cần. Dùng **Copy JSON** hoặc **JSON** để công cụ riêng nhận `{ meta, elements }` rồi sinh test. Công cụ đó quản lý đích nhận dữ liệu và ngữ cảnh QC. [Hướng dẫn Inspector](../../../versions/v19/projects/sdcorejs-angular/components/autoid-inspector/sd-autoid-inspector.md#migration-cho-tích-hợp-sinh-test)
- **API Inspector cũ.** `exportE2eTest()` resolve `false`. Các hàm mở, đóng, cập nhật và xác nhận ngữ cảnh Robot trở thành no-op. `e2eGeneratorHost()` trả `undefined`. Những signal sinh test và kiểu dữ liệu còn xuất hiện trong chữ ký cũ được đánh dấu deprecated. Danh sách đầy đủ ở hướng dẫn trên.
- **IP.** `SdUtilities.getClientPublicIp(endpoint)` resolve `null` và bỏ qua endpoint. Với audit/log, backend ghi IP từ request đã nhận và chỉ tin chuỗi proxy đã cấu hình và xác thực. Khi cần hiển thị, app truyền IP tùy chọn từ bootstrap/session first-party vào view. Khi không có giá trị, ẩn trường IP hoặc hiển thị trạng thái chưa có dữ liệu. [Hướng dẫn utilities](../../../versions/v19/projects/sdcorejs-angular/utilities/extensions/extensions.md#migrate-sdutilitiesgetclientpublicip)

Cả hai thay đổi hành vi được ghi trong `[Unreleased]` dưới mục `Changed (BREAKING for consumers)`. Giữ chữ ký và export để tích hợp cũ vẫn biên dịch. Việc gỡ thành viên deprecated có thể được review cho một bản breaking riêng. [Changelog](../../../CHANGELOG.md#unreleased)

## Bằng chứng

| Angular | Karma trọng tâm | Playwright desktop/mobile | Build, pack, strict consumer |
| --- | --- | --- | --- |
| 19 | PASS 168/168 | PASS 2/2 | PASS |
| 20 | PASS 168/168 | PASS 2/2 | PASS |
| 21 | PASS 168/168 | PASS 2/2 | PASS |
| 22 | PASS 168/168 | PASS 2/2 | PASS |

Log Karma trọng tâm nằm trong `vN-focused.log`. `repo-checks.log` ghi kết quả sync, script suite và ESLint các tệp liên quan trên line chuẩn.

- Build và pack tại chỗ bằng Node `24.22.1` và npm `11.5.1`. Nhãn `*.3.9-review.0` chỉ dùng trong manifest của artifact local. Các baseline `*.3.8` tải từ registry được kiểm SHA-512 trước khi so sánh. `vN-package.json` ghi SHA-256, npm integrity, kết quả strict consumer, alias ExcelJS và hai bundle đã kiểm.
- `vN-declarations.diff` là diff declaration với baseline cùng major. Đối chiếu đủ 111 bộ named runtime exports trên mỗi line, cùng export map, dependency, peer ranges và engines. Self-review API khớp selector, hai input, token DI và chữ ký public. Alias `exceljs` vẫn phân giải `exceljs-lts@4.5.6`, không có dependency trực tiếp `uuid` trong manifest ExcelJS đã cài. Independent review đang chờ.
- `vN-browser.json` ghi lượt Chromium 156 trên desktop `1280×800` và Pixel 7 giả lập `412×839` từ từng tarball. Fixture xác minh scan, highlight, copy XPath, refresh sau thay đổi DOM, Copy JSON và bốn file export. Cả URL cùng origin, URL tuyệt đối, chuỗi rỗng và trường hợp không truyền endpoint đều cho `null`. Browser ghi nhận 0 request của hai luồng kể từ khi tải fixture. Hai GET cho HTML và JavaScript của fixture được cho phép lúc khởi động. Ảnh nằm trong `vN-{desktop,mobile}-{elements,export}.png`. Kích thước và SHA-256 ở `screenshot-checksums.json`.
- `v19-full-karma-summary.log` ghi lượt full coverage đã dừng tại `afterAll` của PDF print, với 4 test lỗi trong 5.757/10.242 đã chạy. Nhóm PDF tái hiện 4 lỗi trên checkout sạch `7a9d7ecc`. `v19-baseline-pdf.log` ghi kết quả đối chứng.
- Lượt quét Socket cho artifact phát hành có trạng thái **NOT RUN**. Kết quả phân tích hai bundle local không xác nhận mức điểm Socket.

## Chạy lại kiểm tra Playwright từ tarball

Chạy từ root repo với Node `24.22.1`. [Fixture](fixture.ts) import Inspector và utilities từ các entry point public của tarball. [Runner](replay.mjs) tạo consumer tạm, pin phiên bản Angular và compiler theo lockfile của line được chọn, rồi chạy desktop `1280×800` và Pixel 7 giả lập. Runner in SHA-256 của tarball, phiên bản package, Playwright, Chromium và kết quả theo viewport. Lưu kết quả `git rev-parse HEAD` cùng log để đối chiếu source của lần build.

Chuẩn bị Playwright đã pin trong lockfile Showcase. Có thể dùng Chromium đã cài bằng cách đặt `CHROME_BIN` thành đường dẫn executable hoặc cài trình duyệt của Playwright.

```sh
npm --prefix showcase ci --legacy-peer-deps
npm --prefix showcase exec -- playwright install chromium
```

Với tarball đã có sẵn, truyền Angular line và đường dẫn tarball. Ví dụ dưới đây dùng Angular 19.

```sh
node .sdcorejs/handoff/issue-174-network-access/replay.mjs 19 /path/to/sdcorejs-angular-19.3.9-review.0.tgz
```

Đoạn lệnh sau dựng, pack và kiểm tra cả bốn line từ checkout hiện tại trên Linux.

```bash
(
  set -e
  git rev-parse HEAD
  handoff=.sdcorejs/handoff/issue-174-network-access
  pack_dir=$(mktemp -d)
  for major in 19 20 21 22; do
    workspace="versions/v$major"
    if [ "$major" = 22 ]; then
      npm --prefix "$workspace" ci
    else
      npm --prefix "$workspace" ci --legacy-peer-deps
    fi
    npm --prefix "$workspace" run build
    archive=$(npm pack "./$workspace/dist/sdcorejs-angular" --pack-destination "$pack_dir" --silent)
    node "$handoff/replay.mjs" "$major" "$pack_dir/$archive"
  done
)
```

Lệnh báo `PASS` khi cả hai viewport có `requests: []`, `pageErrors: []`, bốn AutoID sau khi refresh và bốn file tải cục bộ. Từ lúc khởi động, browser chỉ được tải HTML và `main.js` từ loopback. Runner chặn và ghi nhận mọi request khác, kể cả request cùng origin. Test cũng kiểm nội dung clipboard và file export, giá trị trả về của API E2E cũ và bốn cách gọi API IP. Các JSON và ảnh ở phần bằng chứng là kết quả của lượt bàn giao ban đầu.
