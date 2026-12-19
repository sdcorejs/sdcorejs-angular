---
artifact_id: "execution-sd-table-external-filter-row-r1"
artifact_kind: "execution-doc"
change_ref: "sd-table-external-filter-row"
commit_policy: "with-change"
owner: "sdcorejs-execute-plan"
owner_module_id: "components/table"
owner_repository_id: "sdcorejs-angular"
owner_repository_role: "library"
repository_relative_path: ".sdcorejs/docs/angular/2026-12-14-sd-table-external-filter-row-execution.md"
schema_version: 1
source_plan: ".sdcorejs/plans/angular/2026-12-14-17-23-sd-table-external-filter-row.md"
source_spec: ".sdcorejs/specs/angular/2026-12-14-15-53-sd-table-external-filter-row.md"
stack_profile: "core-ui-angular"
status: "executed"
track: "angular"
---

# Execution record - sd-table: external filter gắn vào card bảng (Core UI)

## Contract

| Mục | Giá trị |
| --- | --- |
| Spec đã duyệt | `.sdcorejs/specs/angular/2026-12-14-15-53-sd-table-external-filter-row.md` (`sha256:v1:9973ea5525567ae8f9f28f6f31e769adde37cfe4a646755936d153faa362ec4b`) |
| Kiến trúc đã duyệt | `.sdcorejs/architecture/angular/2026-12-14-17-08-sd-table-external-filter-row.md` (`sha256:v1:c1fa841404b709ff9b201026fdb396852c6c87b9d238e7e3786f804efd5e36dd`) |
| Plan đã duyệt | `.sdcorejs/plans/angular/2026-12-14-17-23-sd-table-external-filter-row.md` (`sha256:v1:603b6d30affbc744e1f2f33d88aa33ad9d8f26fbee39279fb72718813da90a03`) |
| Base | `main`, HEAD `96672aaa2335a93602524d1371a243b5c0fd4cdc`. Chưa commit. |
| Cách chạy | Tuần tự, mỗi phần một worker mới; review hợp đồng và chất lượng cho phần code thư viện |
| Node | v24.22.1 portable, người dùng cho phép tải; chỉ đặt PATH cho lệnh của repo này |

## Thay đổi so với bản đã duyệt

Người dùng quyết định trong lúc thực thi:

1. **External filter hiện sẵn, `hidden: true` mới ẩn ban đầu.** Thay cho `defaultShowing`, nay deprecated: `true` không có tác dụng, `false` vẫn ẩn, `hidden` thắng. Filter `required` luôn hiện.
2. **Không có ô và không có nút thì không có hàng.**
3. **Sửa phần còn lệch** (sau khi plan chạy xong): mô tả tiếng Anh của hai demo bảng trong `content.en.ts`, `defaultShowing` ở `date-time-demo.component.ts`, và quy tắc E6 của Pattern (cho dùng quick search cùng external filter, bỏ cảnh báo và `PatternSettingsStore.e6`). Sau lượt này: test pattern 71/71, build v19 và showcase pass, test showcase 334 pass và 3 fail như trên; chưa chạy lại toàn bộ test v19 và e2e.
4. **Sửa thêm `showcase/e2e/page-list.e2e.ts` và `showcase/e2e/components/table-filter-menus.e2e.ts`.** Cả hai nằm ngoài phạm vi plan.

Hệ quả của mục 1, nằm ngoài danh sách file của plan: `table-filter.service`, `config-custom.util`, `sd-table-filter-def.directive`, `generic-columns` và spec của chúng; spec config-apply-async, filter-mode-async, mobile-card. `example-manifest.generated.ts` do generator trong plan ghi.

Chọn trong lúc làm, chưa được người dùng xác nhận riêng:

- Với `applyOn: 'search'`, đổi quick search áp dụng luôn giá trị đang nhập ở external filter, trong cùng một lần đọc. R-005 chỉ nói tới nút và Enter. Rời ô lọc cột thì giữ giá trị đang nhập và chấm đỏ.
- Thiết lập hiện/ẩn đã lưu được nâng một lần: field người dùng từng ẩn hiện lại, field từng tự bật vẫn bật.

## Kết quả kiểm tra (Node v24.22.1)

| Lệnh | Kết quả |
| --- | --- |
| `ng test --code-coverage` toàn bộ v19 | 10734/10734 pass. Statements 88.35%, Branches 80.39%, Functions 87.29%, Lines 90.62%; đạt ngưỡng |
| `npm run build` v19 | Pass |
| eslint các file `.ts` đã đổi ở v19 | Pass |
| `npm run pattern:docs -- --check` | Pass |
| `npm run sync`, `npm run check:sync` | Pass; v20, v21, v22 đổi đúng các file như v19 |
| `npm run test:scripts` | Pass |
| Build showcase | Pass, với bản build thư viện trước lượt sửa cuối; sau đó showcase chạy bằng dev server trên bản build cuối |
| E2E page-list, table-filter-menus, query-bar | 31/31 pass, Chrome đã cài, project `asia-bangkok` |
| Unit test showcase | 333 pass, 4 fail, xem dưới |

- Chạy riêng thư mục `components/table` có 62 test fail, cùng tên với HEAD. Chúng pass khi chạy toàn bộ, nên lỗi do chạy riêng từng phần.
- Showcase: `docs content` (thiếu bản tiếng Anh của `example-tree-detail`, đã thiếu ở HEAD), `DocsCategoryComponent` (thẻ đầu là `ai-chat` thay vì `anchor`) và `documentation registry` không đọc phần nào thay đổi này sửa; chưa chạy unit test showcase ở HEAD để đối chứng. `TabRouterLiveComponent` quá 5 giây ở hai lượt, pass ở lượt sau.
- `npm run sync` ghi CRLF cho 282 file v22 không đổi nội dung; đã trả về LF và đối chiếu từng file với bản trong index.

## Acceptance

| AC | Trạng thái |
| --- | --- |
| AC-001 đến AC-011, AC-015 | Có test tự động, pass. AC-009 trong `sd-page-list` khi `compact()` do e2e kiểm. |
| AC-012 | Pass, nhưng một số spec cũ phải đổi dữ liệu đầu vào hoặc kỳ vọng về hiện/ẩn vì quyết định 1. |
| AC-013 | Agent đã so trên showcase: hàng đứng riêng, hàng gộp, container 480px, chấm đỏ. **Chờ người dùng so với canvas.** |
| AC-014 | Đạt. |
| AC-016 | Pass; bảng Tuỳ chỉnh hiển thị và nút Tìm kiếm đã xem trên `/pattern/order`. |

## Còn lại

- Người dùng đang xem lại số nút ở hàng lọc (gộp Xoá với Tìm kiếm, bỏ nút Tuỳ chỉnh); ba phương án ở canvas, chưa chọn.

Giới hạn đã biết:

- Bỏ `defaultShowing: true` ngay trong đợt nâng cấp có thể làm mất thiết lập lọc đã lưu. CHANGELOG và `sd-table.md` dặn giữ lại.
- Chấm đỏ có thể còn sáng sau khi quay về giá trị mặc định nếu mặc định là `Date` có phần giờ, hoặc chuỗi ngày giờ khác dạng của ô.
- Nút Xoá bộ lọc không bật khi giá trị duy nhất là một `Date` (có từ trước).
- Áp dụng bộ lọc rồi nhập và rời ô lọc cột trong 0,7 giây có thể hủy lần đọc đang chờ (có từ trước).
- `sd-date-range` cỡ sm cao 34px, hơn ô khác 2px; thuộc `forms/date-range`.
- Đường ngăn 1px có thể đứng lẻ khi slot phải của quick search xuống dòng (tính từ CSS, chưa thấy trên màn hình).

Chưa chạy: build và test v20, v21, v22; e2e múi giờ UTC; màn hình cảm ứng thật; dark theme.
