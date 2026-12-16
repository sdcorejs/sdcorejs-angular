---
artifact_id: "execution-sd-query-bar-action-block"
artifact_kind: "execution-doc"
change_ref: "sd-query-bar-action-block"
commit_policy: "with-change"
owner: "sdcorejs-execute-plan"
owner_module_id: "components/query-bar"
owner_repository_id: "sdcorejs-angular"
owner_repository_role: "library"
repository_relative_path: ".sdcorejs/docs/angular/2026-12-16-sd-query-bar-action-block-execution.md"
schema_version: 1
source_plan: "none"
source_spec: "none"
stack_profile: "core-ui-angular"
status: "executed"
track: "angular"
---

# Execution record - sd-query-bar: cụm nút Bỏ lọc, Tìm kiếm, bộ lọc đã lưu

Làm cho `sd-query-bar` dùng cùng cụm nút với hàng external filter của `sd-table`
(`.sdcorejs/docs/angular/2026-12-15-sd-table-external-filter-row-r2-execution.md`), và sửa hai lỗi tìm thấy khi rà.

## Quyền thực hiện

Người dùng yêu cầu rà "đồng nhất search/save filter về UI/UX của query bar", xem đề xuất trên canvas rồi nhắn "Làm luôn"
(2026-12-16). Sau khi làm xong, người dùng xác nhận giao diện hàng lọc và query bar đúng ý (2026-12-16). Không có spec, kiến trúc hay plan riêng; người dùng chưa duyệt tài liệu nào cho phần này.

- Canvas: artifact `3fca165e-5450-4d71-ad5a-7a573035ddcb`, hai khung `Query-bar-before-after`, `Query-bar-states`.
- Base: `main`, HEAD `96672aaa2335a93602524d1371a243b5c0fd4cdc`, trên thay đổi external filter chưa commit. Commit và gộp `origin/main` (`4aa403a16`) ở nhánh `feat/table-filter-row-query-bar`, theo yêu cầu "tạo PR" của người dùng.

## Quyết định

| Chủ đề | Quyết định |
| --- | --- |
| Cụm nút | `sd-button` light primary dính liền, cao bằng chip (28px, 32px). Không có bộ lọc đã lưu: ✕ rồi Tìm kiếm. Có: Tìm kiếm rồi ▾, Bỏ lọc là mục đầu menu. `applyOn: 'commit'`: một nút bookmark |
| ✕ | Chỉ hiện khi có gì để bỏ, ẩn thì giữ chỗ để chip không xê dịch |
| Bỏ lọc khi `applyOn: 'search'` | Áp dụng ngay. Trước đây chip mất nhưng danh sách vẫn lọc, và Tìm kiếm bị khoá |
| Tìm kiếm | Chỉ khoá khi field bắt buộc đang trống |
| Dấu đỏ | Có thay đổi chưa áp dụng; `pending()` là API mới. Giá trị host ghi xuống coi là đã áp dụng, theo từng field |
| `sd-table` mode query bar | Bỏ được cả phần nháp. Giá trị bắt buộc đã đổi mà chưa áp dụng thì được giữ và áp dụng |
| Dùng chung | `assets/scss/core/_joined-buttons.scss`; directive mở panel chuyển từ bảng sang `components/query-bar` |

## Sửa sau review độc lập

Không có lỗi chặn; ba lỗi cần sửa và bảy điểm nhỏ, đã sửa hết. Các lỗi hành vi có test đỏ trước khi sửa (12 test).

| Điểm | Đã sửa |
| --- | --- |
| Dấu đỏ còn lại sau Bỏ lọc hoặc `setFilter()` khi giá trị áp dụng trùng phần nháp | Bảng báo cho thanh giá trị đang áp dụng (`ɵmarkApplied`, nội bộ). Với host khác, chip ghi xuống sau `onClearAll` coi là đã áp dụng |
| ✕ luôn hiện với cột ghim có `operator.list` mà không có `default` | Toán tử dự phòng trên chip trống không tính là thay đổi. Hết luôn lần gọi `operatorChange` thừa, có từ trước |
| Bỏ lọc khi đang dựng dở một chip để lại chip cũ | Bỏ chip đang dựng, đóng chip đang sửa trước khi xoá |
| Host thay chữ tìm kiếm lúc người dùng đang gõ: Bỏ lọc áp dụng chữ cũ | Nhận chữ của host làm mốc mới |
| `{ from }` và `{ from, to: null }` bị coi là khác nhau | Chuẩn hoá đầu trống của khoảng |
| Mất focus khi `onClearAll` xoá muộn | Chuyển focus đúng lúc ✕ ẩn đi |
| `{count}` trong catalog i18n riêng hiện nguyên văn | Ghi vào "Before upgrading" và mục BREAKING |
| Comment và tài liệu cũ | Đã cập nhật |

Lượt sửa này chưa được review độc lập lại; đã kiểm bằng test ở mục dưới.

## API consistency

Review độc lập và self-review đều xác nhận. `pending()` đặt cạnh `canSearch()`, `invalidFields()`; không có input, output hay
callback mới; `onClearAll`, `onApply`, `onQueryChange` giữ dạng `on<Action>`. Ảnh hưởng tương thích đều có trong CHANGELOG:

- Bỏ lọc giờ phát `(apply)` với `applyOn: 'search'`; `canSearch()` đúng cả khi thanh trống.
- Có `onClearAll` thì `clearDisabled` tự quyết định.
- Bỏ key `core.component.query-bar.saved-filters.tooltip-disabled`; `clear-all` không còn `{count}`.
- Class và `data-autoid` của ba nút nằm trên `sd-button`, nút thật ở bên trong.

## Kết quả kiểm tra (Node v24.22.1)

| Lệnh | Kết quả |
| --- | --- |
| `ng test --code-coverage` toàn bộ v19 | 10857/10857 pass. Statements 88.43%, Branches 80.5%, Functions 87.41%, Lines 90.68%; đạt ngưỡng |
| `table.component.query-bar.spec.ts` sau lượt trên, thêm một test (cột `values` được ghim) | 67/67 pass; code không đổi |
| `ng build sdcorejs-angular` v19 | Pass |
| eslint `components/query-bar`, `components/table`, `i18n` ở v19 | Pass |
| `npm run check:scss-hex`, `npm run pattern:docs -- --check`, `npm run test:scripts` | Pass |
| `npm run sync`, `npm run check:sync` | Pass; v20, v21, v22 khớp v19 |
| E2E page-list, table-filter-menus, query-bar | 32/32 pass, Chrome đã cài, project `asia-bangkok` |
| E2E view-tabs, date-panels (trước khi sửa theo review) | Lượt đầu ba lỗi, chạy lại thì pass; cả hai lượt chạy cùng lúc với bộ test đầy đủ, chưa tìm nguyên nhân |
| Unit test showcase (trước khi sửa theo review) | 333 pass, 4 fail: cùng bốn lỗi đã ghi ở biên bản r2 |
| So với canvas trên showcase, nền sáng và tối | Khớp: không có và có bộ lọc đã lưu, `'commit'`, dấu đỏ, menu đang mở. Chụp trước khi sửa theo review; sau đó không đổi giao diện |

- E2E `view-tabs` ghi đè 46 ảnh ở `.sdcorejs/handoff/issue-184`; đã trả về đúng bản đã commit.
- `npm run sync` ghi CRLF cho 278 file v22 không đổi nội dung; đã trả về đúng bản trong index.

### v20, v21, v22 và bản đã gộp `origin/main`

| Lệnh | Kết quả |
| --- | --- |
| v20, v21, v22 trước khi gộp: `npm run lint`, `npm run build`, toàn bộ `ng test --code-coverage` | Pass; 10858/10858 test mỗi bản. v20 và v21 chạy ở bản sao tạm, cài từ cache npm theo lockfile |
| Toàn bộ test v19 sau khi gộp, lượt 1 | Lỗi: `tab-router` "fades only the edges…" trượt, rồi dừng ở 6829/10911 vì "full page reload" |
| Toàn bộ test v19 sau khi gộp, lượt 2, cùng seed 989524 | 10911/10911 pass. Statements 88.43%, Branches 80.48%, Functions 87.34%, Lines 90.67% |
| Sau khi gộp: lint và build v19, build v22, `test:scripts`, `check:sync`, build showcase | Pass |

Chưa tìm được nguyên nhân của lượt 1. Hai nhóm spec `tab-router` và `preview` chạy riêng đều pass hai lần; nhánh này không
sửa file nào của chúng.

## Giới hạn đã biết

- Host có `onClearAll` mà không ghi mảng `filters` mới thì dấu đỏ giữ nguyên; tài liệu có ghi.

## Chưa chạy

Test v20, v21, v22 và e2e trên bản đã gộp; e2e múi giờ UTC; màn hình cảm ứng thật; trình đọc màn hình thật.
