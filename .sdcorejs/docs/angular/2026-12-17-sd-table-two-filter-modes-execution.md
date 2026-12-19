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
status: "executed"
track: "angular"
---

# Execution record - sd-table: hai dạng lọc (Core UI)

> Đã thực thi đủ tám giai đoạn. Ngày 2026-12-18 người dùng yêu cầu đẩy lên và merge PR #207 vào main, rồi review sau khi merge;
> trước đó đã gộp `origin/main` (#210) vào nhánh. Còn chờ người dùng: so ảnh với canvas (AC-030) và thử
> trình đọc màn hình cùng máy cảm ứng thật (AC-031). Full test v19 có coverage chưa chạy hết được trên Chrome 159 (xem "Kết quả
> kiểm tra"). Sau khi duyệt, người dùng đổi `filter.search.hideKeyword` thành `hideTerm` (phần "Quyết định của người dùng").

## Contract

| Mục | Giá trị |
| --- | --- |
| Spec đã duyệt | `.sdcorejs/specs/angular/2026-12-17-15-40-sd-table-two-filter-modes.md` (revision 2) |
| Kiến trúc đã duyệt | `.sdcorejs/architecture/angular/2026-12-17-15-10-sd-table-two-filter-modes.md` |
| Plan đã duyệt | `.sdcorejs/plans/angular/2026-12-17-16-40-sd-table-two-filter-modes.md` |
| Nhánh | `feat/table-filter-row-query-bar`, chỉ commit cục bộ, chưa đẩy lên remote |
| Cách chạy | Tuần tự; review độc lập sau giai đoạn 2-3, sau giai đoạn 4-6 và sau giai đoạn 7 |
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
| `9f3aea9b8` | Giai đoạn 7: tài liệu, CHANGELOG, showcase, e2e, ứng dụng mẫu `inline-overlay-consumer` |
| `9ef000aae`, `8a71ac430`, `7768476fc` | Bản dẫn xuất v20, v21, v22 (197, 196, 196 file) |
| `2001b2605` | Sửa ghi chú nâng cấp theo review cuối; đồng bộ hai file tài liệu sang v20 đến v22 |
| `53bf23de4`, `11680d82a` | Execution record; kết quả `inline-overlay-consumer` |
| `832fc42a0` | Sửa tài liệu và comment ngoài plan còn nhắc dạng lọc đã bỏ (người dùng cho phép), đồng bộ sang v20 đến v22 |
| `50ef60908` | Ghi quyết định của người dùng về mục 1 và 2 |
| `bd55f110b` | Đổi `filter.search.hideKeyword` thành `hideTerm` theo quyết định của người dùng; sinh lại file của showcase và pattern; đồng bộ sang v20 đến v22 |
| `85ebb5a5c` | Ghi quyết định về tên từ khoá |
| `d5cc6dbfc` | Gộp `origin/main` (#210). Chỉ xung đột ở bốn `SYNC-STATUS.md`, sinh lại bằng `npm run sync`; sinh lại changelog của showcase cho các mục #210 thêm |
| `12977ccc8` | Các spec có menu mở khi rê chuột giả lập thiết bị rê được (`(hover: none)` là `false`), như `button-split-menu.spec.ts` đã làm |
| Commit chứa bản sửa này | Ghi lần gộp main, lần đẩy lên và kết quả CI |

## Kết quả kiểm tra

| Lệnh | Kết quả |
| --- | --- |
| Full test v19 cuối giai đoạn 1 | 10952/10952 pass |
| Full test v19 cuối giai đoạn 2 | 10992/10992 pass |
| Full test v19 cuối giai đoạn 3 | 28 fail trên 11009: 25 ca dự kiến (spec của bảng cũ, sửa ở giai đoạn sau), 1 lỗi NG0100 có thật trong `SdQueryBar`, 2 ca `SdPreviewPdf` quá thời gian khi máy bận. Sửa NG0100 rồi chạy lại các spec liên quan: 817/817 |
| Full test v19 cuối giai đoạn 6, có coverage, Chrome 158 | 11221/11221 pass. Statements 88.51%, branches 80.78%, functions 87.53%, lines 90.73% |
| Spec của table, query-bar, i18n sau khi sửa theo review | 2404/2404 pass |
| Build thư viện v19 sau khi sửa theo review | Pass |
| eslint 105 file v19 đã đổi; Prettier các file đã sạch từ trước | Pass |
| Kiểm tra kiểu các file e2e bằng `tsc` | Chỉ còn một lỗi có sẵn ở `page-list.e2e.ts` (ca "browser Back") |
| `generate:showcase` | Ghi lại changelog và 559 ví dụ; chỉ đổi `example-external-filters`, `example-quick-search` thành `example-search-bar`, `example-search-bar-voi-nut-tim-kiem` |
| Build thư viện v19 sau giai đoạn 7, rồi `link:library` | Pass. Bản build có thay đổi code cuối cùng; các file `.md` không nằm trong bản build |
| Build showcase | Pass; chỉ còn cảnh báo CommonJS có từ trước (`prismjs`, `exceljs`) |
| Unit test showcase | 335 pass, 4 fail, đều có sẵn: thiếu bản tiếng Anh của `tree-detail`; `DocsCategoryComponent`; hai ca của `documentation registry` (spec ghi 558 ví dụ, manifest có 559 từ HEAD; trang `ai-chat` và `autoid-inspector` không có section). Các kiểm tra mới về `example-search-bar` pass. Chưa chạy lại trên bản sao của HEAD |
| `npm run sync`, `check:sync` | Pass. Mỗi bản dẫn xuất: sửa 144, tạo 31, xoá 21 file. 265 file v22 chỉ khác kiểu xuống dòng được trả lại |
| `test:showcase-changelog` sau review cuối | 10/10 pass |
| Full test v19 có coverage trên bản cuối, Chrome 159 | **Không chạy hết**: ba lần đều bị ngắt ("no message in 180000 ms") ở 10446, 6228 và 8185 trên 11228 test, nên không có số coverage. Ca đỏ ở `file-explorer`, `upload-file`, `editor-surface`, `inline-text`, `select` (virtual scroll), `tab-router`. Nhánh không sửa các thư mục này |
| Hai file spec `file-explorer`, `inline-text` trên commit `55407d5b3` (chưa có thay đổi của nhánh), Chrome 159 | 11 ca đỏ cùng loại. Trên nhánh có thêm 5 ca đỏ trong hai file này, đều là hết giờ hoặc phần tử của ca trước còn sót, theo thứ tự chạy ngẫu nhiên |
| Spec các vùng nhánh sửa ở v19: button, query-bar, table, entity-picker, generic, pattern, storage, i18n, view-tabs, layout (gồm page-list) | 3455/3455 pass |
| `npm run test:scripts` | Pass |
| `npm run pattern:docs -- --check`; `check:i18n-parity` | Pass; 1762 key ở 5 ngôn ngữ |
| eslint 148 file `.ts`, `.html` v19 đã đổi so với `55407d5b3` | Pass, không có finding |
| v22 tại chỗ: `lint`, `build`, spec các vùng trên | Pass; 3455/3455. Năm cảnh báo NG8113 và một cảnh báo eslint ở `file-explorer` đã có trong bản build v22 ngày 2026-12-16 |
| v21 trong bản sao tạm: `lint`, `build`, spec các vùng trên | Pass; 3455/3455 |
| v20 trong bản sao tạm: `lint`, `build`, spec các vùng trên | Lint và build pass. Lần 1 dừng ở 61/3455: một ca `sidebar-mobile-v2` hết giờ rồi lỗi trong `afterAll`; ca đó pass ở v19, v21, v22. Chạy lại: 3455/3455 |
| Bản sao tạm của v20, v21 | Dùng lại bản cài ngày 2026-12-16 từ cache npm; `package.json` và lockfile giống HEAD; source chép từ HEAD bằng `git archive` |
| `inline-overlay-consumer`: `build.mjs`, `verify.mjs` cho v22 (gói build tại chỗ) và v21 (gói build trong bản sao tạm) | Pass: 11/11 ca với chuột thật ở mỗi bản. Cache npm thiếu gói (`qs@6.17.2`, `make-fetch-happen`) vì ứng dụng mẫu không có lockfile; người dùng cho tải từ npm. v21 lần đầu dùng `prefer-offline` báo `ETARGET` cho `@types/estree@^1.0.11` vì danh sách phiên bản trong cache đã cũ; chạy lại với mặc định của npm thì pass |
| E2e đủ 30 file, `asia-bangkok` và `utc`, 3 worker | 435 pass, 9 fail, 112 bỏ qua theo thiết kế (ca không phụ thuộc múi giờ chỉ chạy ở `asia-bangkok`). Ca đỏ: `kanban` KAN-E-09 ở hai múi giờ (kéo 800 thẻ quá 60 giây), `view-tabs` 4 ca và `record-360` 1 ca (hết giờ khi tải trang, hoặc trạng thái đang tải không kịp thấy) |
| Chạy lại `kanban`, `view-tabs`, `record-360`, hai múi giờ, 1 worker | 65 pass, 15 bỏ qua theo thiết kế |
| Ảnh showcase để so với canvas | 13 ảnh: Search bar, Search bar có nút Tìm kiếm (mặc định, từ khoá chưa áp dụng, menu), Query bar, màn pattern Đơn hàng; sáng và tối; một ảnh điện thoại |
| `832fc42a0`: spec section, tree, directives, pattern ở v19 | Lần 1: 299/301, hai ca mock của pattern hết giờ (`provideSdPatterns`); chạy lại pattern và section: 147/147 |
| `832fc42a0`: `pattern:docs` (sinh lại), `test:scripts`, eslint, Prettier, `sync`, `check:sync` | Pass |
| `bd55f110b`: v19 `lint`, `build`, spec các vùng nhánh sửa | Pass; 3455/3455 |
| `bd55f110b`: `pattern:docs`, `generate:showcase`, `test:showcase-changelog`, `test:showcase-examples` | Pass; 10/10 và 17/17 |
| `bd55f110b`: `link:library`, build showcase, build v22, `sync`, `check:sync` | Pass; cảnh báo như trước (CommonJS ở showcase, năm NG8113 ở v22) |
| `d5cc6dbfc`: v19 `lint`, `build`, spec các vùng nhánh sửa và các vùng #210 sửa (anchor, splitter, stepper, tab, window, directives, excel, notify) | Pass; 4016/4016 |
| `d5cc6dbfc`: `test:scripts`, `check:scss-hex`, `check:sync`, `test:showcase-changelog` | Pass |
| CI của PR #207 trên `d5cc6dbfc` (run 50276814989, Linux): sync, script, v19 lint/build/full test có coverage, v20 đến v22 | Fail: 9 ca ở v19 và v22, đều là menu mở khi rê chuột (query-bar, saved filters của bảng). Chrome headless trên Linux không có chuột nên `(hover: none)` đúng và `sd-button` xử lý như màn hình cảm ứng; trên Windows thì sai nên chạy trên máy vẫn pass. Ép `(hover: none)` đúng trên máy thì đỏ đúng 9 ca này. Sửa ở `12977ccc8`. Các job khác pass |
| `12977ccc8`: query-bar, table, button ở v19 (trước khi sửa, ép `(hover: none)` đúng: 9/498 đỏ, đúng các ca của CI); eslint, Prettier, `sync`, `check:sync` | Pass; 2476/2476 |
| CI của PR #207 trên commit cuối | Xem PR #207; chỉ merge khi xanh |

Các lần chạy không dùng làm bằng chứng:

- Lần đo gốc trước khi sửa code bị ngắt ở 10084/10946 vì chạy song song với Karma khác. Vì vậy không có số liệu gốc đầy đủ để so.
- Một lần chạy giai đoạn 1 dừng vì lỗi của một tiện ích Chrome do công ty quản lý, một lần nữa dừng vì máy ngủ. Cả hai chỉ chạy lại, không đổi cấu hình trình duyệt.
- Một script kiểm tra trong bản sao đã báo sai mã thoát 1; kết quả lấy theo log.
- Ba lần full test v19 trên bản cuối. Giữa lần pass cuối giai đoạn 6 và ba lần này, Chrome tự cập nhật từ 158 lên 159. Log có lỗi của tiện ích Chrome do công ty quản lý (`DragEvent.preventDefault`) trong các spec kéo thả. Không đổi cấu hình trình duyệt.
- E2e ghi đè 250 ảnh và file bằng chứng trong `.sdcorejs/handoff/`; đã trả về như HEAD.

## Tiêu chí chấp nhận

| AC | Kết quả | Bằng chứng |
| --- | --- | --- |
| AC-001 đến AC-004 | Pass | `button-split-menu.spec.ts` |
| AC-005 | Pass | `query-panel-button.directive.spec.ts` |
| AC-006 đến AC-009 | Pass | `query-bar.input.spec.ts`, `term-chip.component.spec.ts`, `field-picker.component.spec.ts`, `table-query-bar.util.spec.ts`; e2e `query-bar.e2e.ts` |
| AC-010 đến AC-014 | Pass | `filter-actions.component.spec.ts`, `table-filter-session.spec.ts`, `saved-filters-panel.component.spec.ts`, `table.component.search-bar.spec.ts`; e2e `table-filter-menus.e2e.ts` |
| AC-015, AC-016 | Pass | `table-filter-session.spec.ts`, `table.component.filter-modes.spec.ts`, `table.component.saved-filters.spec.ts` |
| AC-017 | Pass trong phạm vi plan | Thư viện build được; `table-filter.removed-options.spec.ts` báo lỗi biên dịch cho từng tên cũ. Tìm tên cũ trong v19, showcase và ứng dụng mẫu: chỉ còn ở phần đọc dữ liệu 3.14 (R-027), khoá `list.externalFilters` của schema generic (R-029), phần đọc cài đặt cũ của pattern và CHANGELOG. Tài liệu và comment ngoài plan còn nhắc dạng lọc đã bỏ đã sửa ở `832fc42a0` |
| AC-018 | Pass | `table-filter.model.spec.ts`, `table-local.util.spec.ts` |
| AC-019 đến AC-024 | Pass | `search-bar.component.spec.ts`, `config.component.filter-tab.spec.ts`, `table.component.search-bar.spec.ts`, `table.component.filter-modes.spec.ts`, `table-query-bar.util.spec.ts`, `table.component.query-bar.spec.ts`, `table-filter-place.util.spec.ts` |
| AC-025 | Pass | `table-header-height.e2e.ts`: 40px khi không có hàng lọc, 88px khi có (lấy phần nguyên, xem "Hạn chế có sẵn") |
| AC-026 | Pass | `table-filter-v314.util.spec.ts`, `table.component.v314-data.spec.ts` |
| AC-027 | Pass | `table.component.mobile-filter.spec.ts` |
| AC-028 | Pass | Spec entity-picker, generic, page-list, pattern; `pattern:docs --check`; e2e các màn pattern, page-list; `inline-overlay-consumer` 11/11 ở v21 và v22 |
| AC-029 | Một phần | Build v19, `check:sync`, `test:scripts`, eslint, docs và CHANGELOG pass; lint, build và spec các vùng đã sửa pass ở v20, v21, v22. Full test v19 có coverage trên bản cuối chưa chạy hết vì Chrome 159; lần full test gần nhất pass (cuối giai đoạn 6) trên Chrome 158 |
| AC-030 | Chờ người dùng | Ảnh showcase đã chụp |
| AC-031 | Chờ người dùng | Trình đọc màn hình và máy cảm ứng thật |
| AC-032 | Pass | `table-local.util.spec.ts`, `table.component.filter-modes.spec.ts` |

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

### Giai đoạn 7, trước khi đồng bộ

Không có lỗi chặn. Ba mục quan trọng và bốn mục nhỏ, đều ở CHANGELOG và tài liệu; đã sửa ở `2001b2605`:

| Mục | Xử lý |
| --- | --- |
| Dòng chuyển đổi "external filter không có `defaultShowing`" thiếu `config: { visible: true }`, nên người dùng không bật lại được ô; câu "compiler báo mọi dòng trừ `hidden`" sai với dòng này | Đã sửa cả hai |
| Thiếu đổi tên `TableFilterConfiguration.inlineExternal` thành `visible` (DAT-002) | Đã thêm vào "Before upgrading" và bảng chuyển đổi |
| Bảng `data-autoid`: id cũ nằm trên `button` bên trong, id mới nằm trên `sd-button`; thiếu `-filter-options`; `-query-bar-saved-filters` nay là `-query-bar-options` | Đã sửa CHANGELOG, `sd-table.md`, `sd-query-bar.md` |
| "Before upgrading" chỉ trỏ tới key i18n ở General, thiếu năm key của `preview-pdf` | Đã liệt kê đủ ở General |
| "Before upgrading" thiếu `SdPageList.externalFilterCollapsed`, query bar một ô nhập và `visible` | Đã thêm |
| `sd-table.md` nói sai khi nào bảng áp dụng ngay | Đã sửa: Search bar không có hàng thì áp dụng ngay, điện thoại cũng vậy; Query bar luôn theo `applyOn` |
| Khối `diff` của Preview PDF và Query builder (từ #208, #209) chưa thụt dưới bullet | Đã thụt |

### Đồng nhất API

Review cuối đối chiếu: `invisible`, `hidden` với `SdTableColumn`; `hideTerm` (trước là `hideKeyword`) với các cờ `hide*`; `filter.search` với `SdQueryBarOption.search`; giá trị `applyOn`; dạng `savedFilters`; `mode` dạng kebab-case; tên directive `sdTable<Name>Def`; `openOnHover` dùng lại của `sd-button`. Kết luận: nhất quán. Hai điểm cần biết:

- Từ khoá từng có ba tên: `hideKeyword`, `term`, `showSearch`. Người dùng chọn đổi `hideKeyword` thành `hideTerm` để bảng dùng một chữ `term` cho cả cờ lẫn giá trị; `showSearch` và `[(search)]` của `sd-query-bar` có từ 3.14 nên giữ.
- Id của nút menu đổi theo nơi đặt: `-filter-options`, `-query-bar-options`, `-saved-filters`.

Đồng bộ: không sửa tay v20 đến v22. v20 và v21 chỉ khác v19 ở đúng hai file như trước khi làm; v22 chỉ khác bằng các phép đổi của script.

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
- Search bar hẹp thì ô từ khoá xuống hàng dưới các ô lọc; khối nút giữ ở hàng đầu.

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
- Cảnh báo build và eslint có từ trước ở `forms/select`, `desktop-cell/view`, `mobile-cards`, `import-excel`, `file-explorer`.
- Trên Chrome 159 của máy này, spec kéo thả và tải file (`file-explorer`, `upload-file`, `editor-surface`) đỏ cả trên commit trước khi sửa, và full test v19 bị ngắt giữa chừng.
- E2e chạy 3 worker làm `kanban` KAN-E-09, vài ca `view-tabs` và `record-360` hết giờ; chạy 1 worker thì pass.

## Quyết định của người dùng

1. Với `applyOn: 'search'`, ô bắt buộc để trống khoá cả nút Tìm kiếm (R-002, R-013, AC-012), nên không mở được menu để chọn một bộ lọc đã lưu có giá trị cho ô đó. Ở 3.14 nút bộ lọc đã lưu là nút riêng và luôn bấm được. **Người dùng giữ nguyên (2026-12-18).**
2. Vài tài liệu và comment ngoài danh sách file của plan còn nhắc dạng lọc đã bỏ. **Người dùng cho phép sửa (2026-12-18); đã sửa ở `832fc42a0`**, kể cả `pattern-source.generated.ts` sinh lại bằng `npm run pattern:docs`. Danh sách: `modules/pattern/README.md` (dòng E6), `modules/pattern/core/pattern-shell/catalog/pattern-catalog.ts` (mô tả một màn mẫu), `assets/THEME.md`, `components/operator/sd-operator.md`, `components/section/sd-section.md`, comment trong `forms/directives/src/search-field.component.{ts,scss}`, `components/section/src/section.component.spec.ts`, `components/tree/src/tree.search.spec.ts`; `forms/date-range/sd-date-range.md` có ví dụ `sdTableFilterDef` sai từ trước.
3. Tên của từ khoá (`hideKeyword`, `term`, `showSearch`). **Người dùng chọn đổi `hideKeyword` thành `hideTerm` (2026-12-18); đã sửa ở `bd55f110b`.** Spec, kiến trúc và plan đã duyệt vẫn ghi `hideKeyword` (R-019, D-013, AC-020); đây là thay đổi sau duyệt, không sửa các file đã duyệt. `hideKeyword` chưa phát hành nên không cần ghi chú nâng cấp; CHANGELOG ghi thẳng `hideTerm`. Tên nội bộ (`keyword` của phiên lọc, cài đặt `keyword` của pattern) giữ nguyên.

## Chưa kiểm được

- AC-030: so showcase với canvas, cần người dùng xem.
- AC-031: trình đọc màn hình và thiết bị cảm ứng thật.
- Full test v19 có coverage trên bản cuối (Chrome 159).
