---
artifact_id: "execution-sd-table-two-filter-modes-r1"
artifact_kind: "execution-doc"
change_ref: "sd-table-two-filter-modes"
commit_policy: "with-change"
owner: "sdcorejs-execute-plan"
owner_module_id: "components/table"
owner_repository_id: "sdcorejs-angular"
owner_repository_role: "library"
repository_relative_path: ".sdcorejs/docs/angular/2026-12-17-sd-table-two-filter-modes-execution.md"
schema_version: 1
source_plan: ".sdcorejs/plans/angular/2026-12-17-16-40-sd-table-two-filter-modes.md"
source_spec: ".sdcorejs/specs/angular/2026-12-17-15-40-sd-table-two-filter-modes.md"
stack_profile: "core-ui-angular"
status: "in-progress"
track: "angular"
---

# Execution record - sd-table: hai dạng lọc (Core UI)

> Đang thực thi. Giai đoạn 1 đến 7 đã commit; giai đoạn 8 (đồng bộ v20–v22 và kiểm chứng cuối) chưa bắt đầu.

## Contract

| Mục | Giá trị |
| --- | --- |
| Spec đã duyệt | `.sdcorejs/specs/angular/2026-12-17-15-40-sd-table-two-filter-modes.md` (revision 2) |
| Kiến trúc đã duyệt | `.sdcorejs/architecture/angular/2026-12-17-15-10-sd-table-two-filter-modes.md` |
| Plan đã duyệt | `.sdcorejs/plans/angular/2026-12-17-16-40-sd-table-two-filter-modes.md` |
| Nhánh | `feat/table-filter-row-query-bar`, chỉ commit cục bộ, chưa đẩy lên remote |
| Cách chạy | Tuần tự; review độc lập sau giai đoạn 2-3 và sau giai đoạn 4-6 |
| Node | v24.22.1 bản portable, người dùng đã cho phép tải từ trước |

## Commit

| Commit | Nội dung |
| --- | --- |
| `dc487b1cb` | Spec, kiến trúc và plan đã duyệt |
| `55407d5b3` | Gộp `origin/main` trước khi sửa code |
| `6a98cf653` | Giai đoạn 1: mẫu dữ liệu 3.14, i18n, storage |
| `60d41298d` | Giai đoạn 2: `sd-button` có menu |
| `d694b108c` | Giai đoạn 3: query bar một ô nhập |
| `8bc7bd3c7` | Giai đoạn 4 đến 6: dữ liệu lọc, giao diện bảng, consumer trong repo |
| Commit kế tiếp | Giai đoạn 7: tài liệu, CHANGELOG, showcase, e2e, ứng dụng mẫu `inline-overlay-consumer` |

## Kết quả kiểm tra

| Lệnh | Kết quả |
| --- | --- |
| Full test v19 cuối giai đoạn 1 | 10952/10952 pass |
| Full test v19 cuối giai đoạn 2 | 10992/10992 pass |
| Full test v19 cuối giai đoạn 3 | 28 fail trên 11009: 25 ca dự kiến (spec của bảng cũ, sửa ở giai đoạn sau), 1 lỗi NG0100 có thật trong `SdQueryBar`, 2 ca `SdPreviewPdf` quá thời gian khi máy bận. Sửa NG0100 rồi chạy lại các spec liên quan: 817/817 |
| Full test v19 cuối giai đoạn 6, có coverage | 11221/11221 pass. Statements 88.51%, branches 80.78%, functions 87.53%, lines 90.73% |
| Spec của table, query-bar, i18n sau khi sửa theo review | 2404/2404 pass |
| Build thư viện v19 sau khi sửa theo review | Pass |
| `check:i18n-parity` (v19) | Pass, 1762 key ở 5 ngôn ngữ |
| eslint 105 file v19 đã đổi; Prettier các file đã sạch từ trước | Pass |
| `npm run pattern:docs -- --check` | Pass |
| `npm run test:showcase-changelog` | 10/10 pass |
| Kiểm tra kiểu các file e2e bằng `tsc` | Chỉ còn một lỗi có sẵn ở `page-list.e2e.ts` (ca "browser Back") |
| `generate:showcase` | Ghi lại changelog và 559 ví dụ; chỉ đổi `example-external-filters`, `example-quick-search` thành `example-search-bar`, `example-search-bar-voi-nut-tim-kiem` |
| Build thư viện v19 sau giai đoạn 7, rồi `link:library` | Pass |
| Build showcase | Pass; chỉ còn cảnh báo CommonJS có từ trước (`prismjs`, `exceljs`) |
| Unit test showcase | 335 pass, 4 fail, đều có sẵn: thiếu bản tiếng Anh của `tree-detail`; `DocsCategoryComponent`; hai ca của `documentation registry` (spec ghi 558 ví dụ, manifest có 559 từ HEAD; trang `ai-chat` và `autoid-inspector` không có section). Các kiểm tra mới về `example-search-bar` pass. Chưa chạy lại trên bản sao của HEAD |
| E2e table-filter-menus, query-bar, table-header-height, page-list (`asia-bangkok`) | Lần đầu 38/42; sửa 2 kỳ vọng sai của e2e (dưới đây), chạy lại các ca đỏ: pass |
| E2e pattern customer và product, time-zone, date-panels (`asia-bangkok`) | 24/25; DP-01/02 hết 120 giây ở trang `forms/select` khi dev server còn biên dịch lần đầu, chạy riêng pass (1.5 phút) |
| `npm run sync`, `check:sync`, build và test v20 đến v22, `test:scripts` | **Chưa chạy** |

Các lần chạy không dùng làm bằng chứng:

- Lần đo gốc trước khi sửa code bị ngắt ở 10084/10946 vì chạy song song với Karma khác. Vì vậy không có số liệu gốc đầy đủ để so.
- Một lần chạy giai đoạn 1 dừng vì lỗi của một tiện ích Chrome do công ty quản lý, một lần nữa dừng vì máy ngủ. Cả hai chỉ chạy lại, không đổi cấu hình trình duyệt.
- Một script kiểm tra trong bản sao đã báo sai mã thoát 1; kết quả lấy theo log.

## Review độc lập

### Giai đoạn 2 và 3

Đã sửa các mục 1, 3, 4, 5, 8 và phần tiêu điểm của mục 6. Mục 12 là nội dung commit, đã sửa trước khi đi tiếp (`88a4737ce` thành `60d41298d`). Không đổi các mục 2, 7, 9, 10, 11 và phần còn lại của mục 6, vì chúng đúng với spec.

### Giai đoạn 4 đến 6

Không có lỗi chặn. Hai mục quan trọng và năm mục nhỏ:

| Mục | Xử lý |
| --- | --- |
| `setFilter()` gọi trong `onChange` hoặc `operatorChange` bị mất lần đọc khi rời ô | Đã sửa, có spec |
| Nút Tải lại áp dụng bộ lọc đang chờ nhưng ở nguyên trang hiện tại | Đã sửa: về trang đầu khi bộ lọc đã đổi; hàm `reload()` giữ trang |
| Callback chạy cả cho giá trị ứng dụng đặt trong callback khác | Đã sửa, có spec |
| Liên kết đặt được ô `hidden` và `disabled`, và Bỏ lọc giữ chúng | Giữ nguyên theo DAT-003; chỉ sửa comment gây hiểu nhầm |
| Tắt một ô `disabled` trong Thiết lập không có tác dụng | Đã sửa: ô ẩn, giá trị giữ |
| Xoá bảy key i18n đã phát hành, trái API-012 | Đã trả lại, ghi rõ không còn dùng |
| `SdTable` bỏ nhiều thành viên hơn API-013 liệt kê | Đã ghi đủ trong CHANGELOG |

Đồng nhất API đã được đối chiếu ở cả hai lần. Lần cuối, sau khi đồng bộ v20 đến v22: **chưa làm**.

## Lựa chọn trong lúc làm, người dùng chưa xác nhận riêng

- Dấu ✕ của ô chữ và ô số trên Search bar áp dụng ngay, như một lần chọn.
- Trên điện thoại: Xoá tất cả giữ ô bắt buộc; ô bị khoá hiện ở dạng chỉ đọc; ô ngày theo `minDate`/`maxDate`; cột đang ẩn vẫn có trong danh sách khi còn giá trị; trình duyệt điện thoại có khung rộng dùng giao diện desktop.
- Thiết lập: các công tắc ô lọc ẩn đi và không được lưu khi đang chọn Thanh bộ lọc.
- Operator "trống" và "không trống" tính là đang lọc. Câu nhắc ô bắt buộc xét giá trị đang có, không xét giá trị đã áp dụng.
- Gọi `setFilter` hoặc `clearFilter` trước khi bảng sẵn sàng thì không làm gì; ở 3.14 nó ném lỗi.
- Callback của cột nhận đúng object cột trong option, không phải bản đã xử lý.
- Danh sách bộ lọc cũ của query bar không được đọc khi `filter.disabled`, nhưng vẫn được chép sang khoá mới khi mở trên điện thoại.
- Entity picker luôn gửi từ khoá dạng chữ. Pattern đổi tên cài đặt thành `keyword` và `moreFilters`, vẫn đọc liên kết cũ; ô Kho xuất không còn phụ thuộc ô từ khoá.
- `sd-page-list`, `sd-table` bỏ hẳn `externalFilterCollapsed`.

## Kỳ vọng test đã đổi

- Spec QB-S-02 của query bar: bấm chuột không đưa tiêu điểm vào mục đầu của menu, theo R-005.
- Mẫu dữ liệu 3.14 sửa chín chỗ so với bản nháp của plan sau khi chạy lại trên mã 3.14, trong đó một ca được sinh lại.
- Spec bảng của giai đoạn 5 viết lại theo hai dạng lọc; hai lỗi được các spec này tìm ra và đã sửa: phiên lọc không nhớ lần đọc đầu khi nối vào bảng, và liên kết có điều kiện không hiện được bị áp dụng và báo hai lần.
- E2e query bar, menu lọc, page-list, múi giờ, panel ngày và các màn pattern chuyển sang tên và thao tác mới. Thêm e2e đo chiều cao header.
- QB-E-04: chọn điều kiện từ danh sách rồi Esc thì tiêu điểm về ô nhập (phần đã mở popover, R-005), không về chip mới như khi có nút "+". E2e viết lần đầu đoán sai; mã giữ nguyên.
- Đo header lấy phần nguyên của chiều cao, vì ô `sd-date-range` cỡ sm cao 32.5px nên header có cột ngày đo được 88.5px (xem dưới).

## Hạn chế có sẵn, không sửa

- `sd-date-range` cỡ sm cao 32.5px (`mat-form-field` có line-height 22.5px), nên hàng lọc có cột ngày cao 88.5px thay vì 88px. Không đổi từ 3.14 và nằm ngoài danh sách file của plan.
- Showcase cần `ng cache clean` sau khi chép lại thư viện cùng số phiên bản: Karma đọc bản cũ trong `.angular/cache`.
- Bảng không có `option.key` băm cả option để lưu thiết lập cột. `TemplateRef` trong `search.filters[].filterDef` làm phép băm báo "maximum depth exceeded", như `externalFilters` ở 3.14. Đặt `key` thì không gặp.
- Các ca liên kết của `GenericListPage` lúc được lúc không khi chạy riêng thư mục đó; có từ trước.
- Cảnh báo build và eslint có từ trước ở `forms/select`, `desktop-cell/view`, `mobile-cards`.

## Cần người dùng quyết định

1. Với `applyOn: 'search'`, ô bắt buộc để trống khoá cả nút Tìm kiếm (R-002, R-013, AC-012), nên không mở được menu để chọn một bộ lọc đã lưu có giá trị cho ô đó. Ở 3.14 nút bộ lọc đã lưu là nút riêng và luôn bấm được.
2. Vài tài liệu và comment ngoài danh sách file của plan còn nhắc dạng lọc đã bỏ: `modules/pattern/README.md` (dòng E6), `modules/pattern/core/pattern-shell/catalog/pattern-catalog.ts` (mô tả một màn mẫu), `assets/THEME.md`, `components/operator/sd-operator.md`, `components/section/sd-section.md`, comment trong `forms/directives/src/search-field.component.{ts,scss}`, `components/section/src/section.component.spec.ts`, `components/tree/src/tree.search.spec.ts`; `forms/date-range/sd-date-range.md` có ví dụ `sdTableFilterDef` sai từ trước.

## Chưa kiểm được

- AC-030: so showcase với canvas, cần người dùng xem.
- AC-031: trình đọc màn hình và thiết bị cảm ứng thật.
