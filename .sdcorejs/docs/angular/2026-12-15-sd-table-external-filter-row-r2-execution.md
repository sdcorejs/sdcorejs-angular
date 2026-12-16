---
artifact_id: "execution-sd-table-external-filter-row-r2"
artifact_kind: "execution-doc"
change_ref: "sd-table-external-filter-row"
commit_policy: "with-change"
owner: "sdcorejs-execute-plan"
owner_module_id: "components/table"
owner_repository_id: "sdcorejs-angular"
owner_repository_role: "library"
repository_relative_path: ".sdcorejs/docs/angular/2026-12-15-sd-table-external-filter-row-r2-execution.md"
schema_version: 1
source_plan: ".sdcorejs/plans/angular/2026-12-15-16-10-sd-table-external-filter-row.md"
source_spec: ".sdcorejs/specs/angular/2026-12-15-14-40-sd-table-external-filter-row.md"
stack_profile: "core-ui-angular"
status: "executed"
track: "angular"
---

# Execution record - sd-table: hàng external filter, bản 2 (một cụm nút, bộ lọc đã lưu)

Tiếp nối bản 1: `.sdcorejs/docs/angular/2026-12-14-sd-table-external-filter-row-execution.md`.

## Contract

| Mục | Giá trị |
| --- | --- |
| Spec đã duyệt | `.sdcorejs/specs/angular/2026-12-15-14-40-sd-table-external-filter-row.md` (`sha256:v1:24fce7c1b54d10de6a6e5614d20dfe1c016fc627507bc8f308d46fdea7b757c2`) |
| Kiến trúc đã duyệt | `.sdcorejs/architecture/angular/2026-12-15-15-30-sd-table-external-filter-row.md` (`sha256:v1:92ae49a5874be465fcd2615b60ce97b6d8e39c6848e25a7d1758666a70d91f07`) |
| Plan đã duyệt | `.sdcorejs/plans/angular/2026-12-15-16-10-sd-table-external-filter-row.md` (`sha256:v1:8002bfa685506ff3bbad8e26a67da92bee730865a9cdee87f7942532ce76248b`) |
| Base | `main`, HEAD `96672aaa2335a93602524d1371a243b5c0fd4cdc`. Chưa commit. |
| Cách chạy | Tuần tự, TASK-001 đến TASK-014; một lượt review độc lập sau khi đồng bộ |
| Node | v24.22.1 portable |

## Sửa sau review độc lập

Không có lỗi chặn; một điểm quan trọng và tám điểm nhỏ, đã sửa hết. Các lỗi hành vi có test đỏ trước khi sửa.

| Điểm | Đã sửa |
| --- | --- |
| Chọn bộ lọc đã lưu rồi rời một ô lọc cột chưa sửa gì làm mất lần đọc đang chờ, khi bảng có cột ngày trống (quan trọng) | Mọi dạng trống coi là bằng nhau khi so giá trị lọc cột đã áp dụng |
| Sau Bỏ lọc, nhập lại đúng giá trị cũ không gọi `onChange` của cột | Bỏ lọc cũng báo cho ô lọc cột biết giá trị mới |
| Ô `custom` giữ giá trị trỏ vòng (node cây có `parent`) làm hàng lọc và Lưu bộ lọc lỗi | Giữ tham chiếu của giá trị đó; khi lưu thì bỏ riêng field đó |
| Lưu, xoá, Hoàn tác ghi đè bộ lọc mà tab hoặc trang khác vừa lưu cùng key | Đọc lại danh sách đang lưu trước khi ghi. Áp dụng cho cả `sd-query-bar` |
| `sd-table.md`: autoId cũ; thiếu dạng giá trị được lưu, hai bảng cùng key, chuỗi dạng `Date.toJSON()` | Đã bổ sung; `sd-query-bar.md` và CHANGELOG ghi thêm phần cùng key |
| `components/query-bar/index.ts` export một type nội bộ không ai dùng | Đã bỏ |

Lượt sửa này chưa được review độc lập lại; đã kiểm bằng test ở mục dưới.

## API consistency

Review độc lập và self-review đều xác nhận. Đã đối chiếu với `sd-query-bar`, `filter.queryBar`, `columns[]` và các option `hidden` khác của bảng.

| API | Đối chiếu |
| --- | --- |
| `filter.applyOn: 'commit' \| 'search'` | Cùng tên và giá trị với `SdQueryBarOption.applyOn`. Khác mặc định: bảng `'commit'`, thanh đứng riêng `'search'`; JSDoc và tài liệu có ghi |
| `filter.savedFilters: { key }` | Cùng hình dạng với `filter.queryBar.savedFilters` |
| `externalFilters[].hidden` | Cùng tên với `columns[].hidden`; khác nghĩa ở chỗ người dùng bật lại được, JSDoc có ghi |
| `manualFilter`, `hideExternalFilterToolbar` đã bỏ | Breaking; cách chuyển đổi ở CHANGELOG |
| Export `ɵ` mới của `components/query-bar` | Nội bộ, không thuộc SemVer |

v19 đến v22 khớp nhau theo `check:sync`.

## Kết quả kiểm tra (Node v24.22.1, bản cuối)

| Lệnh | Kết quả |
| --- | --- |
| `ng test --code-coverage` toàn bộ v19 | 10819/10819 pass. Statements 88.41%, Branches 80.45%, Functions 87.38%, Lines 90.67%; đạt ngưỡng |
| `npm run build` v19 | Pass |
| eslint các file đã đổi ở v19 | Pass |
| `npm run check:scss-hex`, `npm run pattern:docs -- --check` | Pass |
| `npm run sync`, `npm run check:sync` | Pass; v20, v21, v22 đổi đúng các file như v19 |
| `npm run test:scripts` | Pass |
| Build showcase | Pass |
| E2E page-list, table-filter-menus, query-bar | 32/32 pass, Chrome đã cài, project `asia-bangkok` |
| Unit test showcase | 333 pass, 4 fail, xem dưới |

- Ba lỗi showcase có sẵn ở HEAD: `docs content` (thiếu bản tiếng Anh của `example-tree-detail`), `DocsCategoryComponent`, `documentation registry`. Đã chạy ba spec này trên bản sao của HEAD: cùng ba lỗi. Bản sao phải bỏ một dòng `manualFilter` ở demo bảng để biên dịch được với thư viện mới.
- `TabRouterLiveComponent` "goes back to one tab on reset" quá 5 giây, cả khi chạy riêng. Màn hình này không dùng `sd-table`; test chờ 5 tab xuất hiện sau khi đã bấm Đặt lại. Ở bản 1 có lượt pass. Chưa đối chứng trên HEAD.
- `npm run sync` ghi CRLF cho 278 file v22 không đổi nội dung; đã trả về đúng bản trong index.

## Acceptance

| AC | Trạng thái |
| --- | --- |
| AC-001 đến AC-012, AC-015, AC-017 đến AC-023 | Có test tự động, pass |
| AC-013 | Agent đã so trên showcase, nền sáng và tối: Tìm kiếm kèm menu (chưa lọc, đang lọc), chỉ ✕, ✕ kèm Tìm kiếm, gộp quick search, container 520px. Người dùng xác nhận giao diện đúng ý (2026-12-16). |
| AC-014 | Đạt |
| AC-016 | Pass |

## Giới hạn đã biết

- Bảng hoặc tab cùng `key` không tự cập nhật menu của nhau; thấy bộ lọc mới khi bảng được tạo lại.
- Nhập giá trị mới ở ô lọc cột rồi rời ô trong 0,7 giây sau khi áp dụng có thể hủy lần đọc đang chờ (có từ trước).
- Bỏ `defaultShowing: true` ngay trong đợt nâng cấp có thể làm mất thiết lập lọc đã lưu; tài liệu dặn giữ lại.
- `sd-date-range` cỡ sm cao 34px, hơn ô khác 2px; thuộc `forms/date-range`.

## Chưa chạy

Build và test v20, v21, v22; e2e múi giờ UTC; màn hình cảm ứng thật.
