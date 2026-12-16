---
acceptance_criteria_count: 23
approval_hash: "sha256:v1:24fce7c1b54d10de6a6e5614d20dfe1c016fc627507bc8f308d46fdea7b757c2"
approval_source: "explicit-user-choice"
approved_at: "2026-12-15T07:47:52.000Z"
approved_by: "user"
approved_spec_hash: "sha256:v1:24fce7c1b54d10de6a6e5614d20dfe1c016fc627507bc8f308d46fdea7b757c2"
artifact_id: "spec-sd-table-external-filter-row-r2"
artifact_kind: "spec"
change_control:
  change_reason: "Gộp cụm nút hàng lọc theo hướng G2, thêm bộ lọc đã lưu, bỏ externalFilterActions; ghi nhận hidden thay defaultShowing đã chốt khi thực thi"
  revision: 2
  supersedes: ".sdcorejs/specs/angular/2026-12-14-15-53-sd-table-external-filter-row.md"
change_ref: "sd-table-external-filter-row"
commit_policy: "with-change"
contract_id: "sd-table-external-filter-row"
description: "Hàng external filter của sd-table với một khối nút: Tìm kiếm kèm menu Bỏ lọc và bộ lọc đã lưu (filter.savedFilters { key }); bỏ externalFilterActions; filter.applyOn thay manualFilter; externalFilters[].hidden thay defaultShowing; icon outline, đỏ chỉ cho thùng rác và chấm."
document_review_performed: false
execution_host_repository_id: "sdcorejs-workspace"
instruction_reference: "Hội thoại 2026-12-15: tại cổng duyệt spec bản 2 (tóm tắt nêu rõ ba đề xuất D-019, D-020, D-021 được chốt khi duyệt), người dùng trả lời \"Duyệt\""
manual_criteria_count: 1
name: "sd-table-external-filter-row"
owner: "sdcorejs-spec"
owner_module_id: "components/table"
owner_repository_id: "sdcorejs-angular"
owner_repository_role: "library"
parent_references: []
parent_repository_id: null
profile_confidence: "high"
redaction_applied: false
repository_relative_path: ".sdcorejs/specs/angular/2026-12-15-14-40-sd-table-external-filter-row.md"
requirement_id: "R-001"
schema_version: 1
sourceDraftPath: ".sdcorejs/docs/angular/2026-12-15-14-40-sd-table-external-filter-row-spec.md"
source_plan: "none"
source_revision: "96672aaa2335a93602524d1371a243b5c0fd4cdc"
source_spec: ".sdcorejs/specs/angular/2026-12-14-15-53-sd-table-external-filter-row.md"
stack_profile: "core-ui-angular"
status: "approved"
supersedes: ".sdcorejs/specs/angular/2026-12-14-15-53-sd-table-external-filter-row.md"
target_root_kind: "target-project"
track: "angular"
---
# sd-table: external filter gắn vào card bảng (Core UI) - Approved Spec

> Bản chụp bất biến, lập sau khi người dùng duyệt tường minh (explicit-user-choice). Người dùng duyệt dựa trên bản tóm tắt và các thay đổi đã trao đổi ở cổng duyệt; không xác nhận đã đọc toàn văn. Không sửa trực tiếp; thay đổi thì tạo revision mới qua `sdcorejs-spec`.

## Approved contract

# Spec - sd-table: external filter gắn vào card bảng (Core UI) - 2026-12-15 14:40

`draft` · revision 2 · 23 AC (1 manual) · architecture required · track `angular`

> [!WARNING]
> Breaking cho consumer: `filter.hideExternalFilterToolbar` và `filter.manualFilter` bị bỏ khỏi type (D-008, D-013). Hàng lọc không còn nút Tuỳ chỉnh: bảng không bật `config.visible` thì người dùng không có chỗ bật/tắt ô lọc (D-016).

> [!IMPORTANT]
> Kiến trúc: **required** (tín hiệu `public-api-contract`). Sau khi duyệt spec, bước tiếp là `sdcorejs-architecture` rồi mới tới plan.
>
> Ba quyết định do agent đề xuất, người dùng chốt khi duyệt spec này: D-019 (bỏ hẳn `externalFilterActions`), D-020 (`filter.savedFilters: { key }`), D-021 (danh sách riêng với query bar).

> [!NOTE]
> Thay thế bản 1 (`.sdcorejs/specs/angular/2026-12-14-15-53-sd-table-external-filter-row.md`). Phần bản 1 đã làm xong và chưa commit. Bản 2 đổi R-003 đến R-006 và R-010; thêm R-014 đến R-018 và AC-017 đến AC-023; bỏ D-003 và D-009. R-018 ghi lại phần đã làm khi thực thi bản 1.

**Summary**

- **Goal:** Hàng external filter gọn trong card bảng, với nhiều nhất một khối nút: Tìm kiếm kèm menu Bỏ lọc và bộ lọc đã lưu.
- **Scope:** `components/table`, menu bộ lọc đã lưu của `components/query-bar`, i18n, docs, cùng consumer nội bộ `entity-picker`, `generic-list`, pattern shell và showcase.
- **Files:** khoảng 5 tạo mới, khoảng 22 sửa ở v19 so với hiện trạng (chưa tính v20–v22 do sync sinh ra).
- **Acceptance:** 23 tiêu chí, 1 kiểm tra thủ công.
- **Non-goals:** điện thoại, chế độ card, lưu trên máy chủ hoặc chia sẻ, danh sách chung với query bar, bảng không có external filter.
- **Risks:** breaking `hideExternalFilterToolbar` và `manualFilter`; bảng không có Thiết lập mất chỗ bật/tắt ô; tách menu dùng chung.

Thiết kế tham chiếu: canvas "sd-table · External filter gắn vào table" (https://claude.ai/code/artifact/3fca165e-5450-4d71-ad5a-7a573035ddcb).

<details>
<summary>spec_context</summary>

```yaml
spec_context: {
  "source": "sdcorejs-spec",
  "architecture_gate": {
    "valid": true,
    "required": true,
    "status": "required",
    "signals": [
      "public-api-contract"
    ],
    "bypass": null,
    "rationale": "Đổi public API của sd-table: bỏ filter.hideExternalFilterToolbar và filter.manualFilter (breaking), bỏ filter.externalFilterActions chưa phát hành, thêm filter.applyOn, filter.savedFilters và externalFilters[].hidden, deprecate các option thu gọn và defaultShowing; thêm định dạng lưu localStorage của bảng và phần dùng chung giữa sd-table và sd-query-bar; entity-picker, generic-list, sd-page-list và pattern là consumer nội bộ.",
    "blockers": [],
    "blocker_messages": []
  },
  "contract_id": "sd-table-external-filter-row",
  "requirement_id": "R-001",
  "approved_spec_path": "",
  "approved_spec_hash": "",
  "supersedes": ".sdcorejs/specs/angular/2026-12-14-15-53-sd-table-external-filter-row.md",
  "target_root": "sdcorejs-angular",
  "target_root_kind": "target-project",
  "owner_repository_id": "sdcorejs-angular",
  "owner_repository_role": "library",
  "owner_module_id": "components/table",
  "execution_host_repository_id": "sdcorejs-workspace",
  "track": "angular",
  "stack_profile": "core-ui-angular",
  "profile_confidence": "high",
  "source_requirement_context": "Spec bản 1 đã duyệt và hội thoại 2026-12-15: người dùng thấy quá nhiều nút ở hàng lọc, muốn gộp chức năng và đưa nút thiết lập vào popup chung; chọn hướng G kèm xoá bộ lọc / các bộ lọc đã lưu / lưu bộ lọc; chọn \"Cách 2\" (Bỏ lọc, đỏ ở thùng rác) với icon outline; trước đó chốt hidden: true thay defaultShowing.",
  "acceptance_criteria_count": 23,
  "manual_criteria_count": 1,
  "non_goals": [
    "Giao diện điện thoại và chế độ card",
    "Bộ lọc đã lưu trên máy chủ, theo tài khoản hoặc chia sẻ",
    "Một danh sách chung cho hàng lọc và query bar",
    "savedFilters cho bảng không có external filter",
    "Đổi public API của sd-button"
  ],
  "risks": [
    "Breaking do bỏ hideExternalFilterToolbar và manualFilter",
    "Bảng không bật config.visible không còn chỗ bật/tắt ô lọc",
    "Tách menu dùng chung có thể làm đổi hành vi sd-query-bar"
  ],
  "assumptions": [
    "A-001",
    "A-002",
    "A-003",
    "A-004"
  ],
  "redaction_applied": false,
  "approval": {
    "approved": false,
    "approved_at": null,
    "approval_source": null,
    "instruction_reference": null,
    "document_review_performed": false
  },
  "change_control": {
    "revision": 2,
    "supersedes": ".sdcorejs/specs/angular/2026-12-14-15-53-sd-table-external-filter-row.md",
    "change_reason": "Gộp cụm nút hàng lọc theo hướng G2, thêm bộ lọc đã lưu, bỏ externalFilterActions; ghi nhận hidden thay defaultShowing đã chốt khi thực thi"
  },
  "goal_backward_review": {
    "schema_version": 1,
    "mode": "sdcorejs-plan:goal-backward",
    "stage": "spec",
    "future_gaps": "task_refs và evidence_refs của R/AC/D/INV chờ plan gán (43 mục)"
  }
}
```

</details>

## Problem & Goals

Trước bản 1, external filter của `sd-table` nằm trong một `sd-section` riêng phía trên bảng (`table.component.html` render `<external-filter class="mb-16">` ngoài `.sd-table-surface`). Section có header cao 48px với icon, tiêu đề "Bộ lọc", nút Xoá bộ lọc, nút Tuỳ chỉnh và nút thu gọn; thân dùng lưới bootstrap `col-md-3 col-sm-6 col-lg-2/3` với đệm 16px 8px; nút "Tìm kiếm" của `manualFilter` chiếm một dòng riêng. Kết quả là hai card tách nhau, tốn khoảng 73px chiều cao, và tiêu đề lẫn thu gọn trở nên thừa.

Sau khi làm xong bản 1, hàng lọc vẫn có thể có tới ba nút. Nút Tuỳ chỉnh trùng với tab Bộ lọc của Thiết lập. Nút Xoá tác động tới mọi bộ lọc của bảng nhưng nhãn lại là "Xóa lựa chọn". Bộ lọc đã lưu mới chỉ có ở query bar.

Mục tiêu:
- Filter là một phần của card bảng, giống hàng quick search đang có.
- Bỏ tiêu đề và thu gọn; cụm nút gọn ở cuối hàng; nút Tìm kiếm thành icon button có chấm báo thay đổi chưa áp dụng.
- Hàng lọc có nhiều nhất một khối nút; nút chỉ hiện khi có việc để làm.
- Lưu và dùng lại một bộ giá trị lọc trong hai lần bấm, không cần chuyển sang query bar.
- Không đổi hành vi lọc, dữ liệu gửi đi hay giao diện điện thoại.

## Requirements

- **R-001** - Trên desktop (không phải BrowserUtilities.isMobile(), không ở chế độ card, không ở filter.mode "query-bar", filter không disabled, có externalFilters), external filter là hàng đầu tiên bên trong card bảng (.sd-table-surface): không dùng sd-section, không có tiêu đề "Bộ lọc", không có nút thu gọn/mở rộng, không margin-bottom 16px tách khỏi bảng; nền var(--sd-table-bg), đệm 12px 16px, không viền ngăn với header bảng; hàng là landmark role="search" có aria-label từ khoá core.component.table.filter.
- **R-002** - Ô filter rộng cố định 220px, tự xuống dòng (khoảng cách 16px dọc, 12px ngang), bỏ lưới col-md-3/col-sm-6/col-lg-2/col-lg-3. Khi container của hàng ≤ 550px, ô xếp dọc và rộng 100%, cụm nút xuống dưới cùng và căn phải.
- **R-003** - Cụm nút nằm cuối hàng (margin-left: auto), luôn bám hàng đầu tiên khi ô xuống dòng, và là một khối: nút Tìm kiếm (khi applyOn "search") ghép liền với phần phụ. Phần phụ là nút mở menu (icon keyboard_arrow_down) khi bật filter.savedFilters, là nút Bỏ lọc (icon close) khi không bật. Khối dùng sd-button type light, color primary, cao 32px, bo tròn hai đầu, có vạch ngăn 1px. Hàng không còn nút Tuỳ chỉnh. Mọi icon dùng bộ mặc định của sd-icon (material-icons-outlined, theo cấu hình của app), không đặt fontSet riêng.
- **R-004** - Khi filter.applyOn là "search", nút Tìm kiếm là sd-button type light, color primary, chỉ có icon search, tooltip và aria-label core.component.table.search; bị khoá khi form không hợp lệ; bấm thì áp dụng giá trị như onSubmit hiện tại. Nút có [indicator]="true" (màu mặc định error) khi giá trị đang nhập khác giá trị đã áp dụng gần nhất, kèm indicatorLabel core.component.table.filter-pending ("Có thay đổi chưa áp dụng"); chấm nằm trên phần Tìm kiếm, không nằm trên nút mở menu; chấm tắt sau khi áp dụng, bỏ lọc hoặc chọn một bộ lọc đã lưu.
- **R-005** - Option filter.applyOn?: "commit" | "search", mặc định "commit", có ở option của bảng và SD_TABLE_CONFIGURATION.filter (option thắng). "commit": chọn giá trị là áp dụng ngay, không có nút Tìm kiếm. "search" (thay manualFilter): hiện nút Tìm kiếm, chọn giá trị chưa áp dụng, chỉ áp dụng khi bấm nút hoặc Enter. Bỏ hẳn filter.externalFilterActions và SdTableExternalFilterActions (thêm ở bản 1, chưa phát hành) khỏi option, SD_TABLE_CONFIGURATION.filter, export, docs và showcase.
- **R-006** - Bỏ hẳn hideExternalFilterToolbar và manualFilter khỏi SdTableOptionFilter và SD_TABLE_CONFIGURATION.filter (breaking). entity-picker và generic-list bỏ hideExternalFilterToolbar, không đặt gì thay thế. Hướng dẫn chuyển đổi: hideExternalFilterToolbar → bỏ dòng này; cần cho người dùng bật/tắt ô lọc → config.visible: true (modal Thiết lập, tab Bộ lọc); manualFilter: true → applyOn: "search".
- **R-007** - collapsible, externalFilterCollapsed, externalFilterPerRow (cả trong SD_TABLE_CONFIGURATION.filter), SdTableLayout.externalFilterCollapsed và sd-page-list externalFilterCollapsed giữ trong type, đánh dấu @deprecated và không còn tác dụng; SdTableLayout.externalFilterCollapsed thành optional. Input nội bộ collapsedByDefault của external-filter và externalFilterCollapsedByDefault của table bị bỏ.
- **R-008** - Khi bảng có cả quick search và external filter (cùng điều kiện R-001), tất cả nằm trong một hàng duy nhất theo thứ tự: ô external filter, dropdown của quick search, ô từ khoá, cụm nút, đường ngăn 1px, slot sdQuickSearchRight. Hàng có đúng một landmark role="search". Ở container ≤ 550px, hàng xếp dọc như quick search hiện tại.
- **R-009** - Mọi indicator dạng chấm trong sd-table dùng màu mặc định error: nút thiết lập ở footer bỏ indicatorColor="primary"; tài liệu mô tả chấm đỏ.
- **R-010** - Không đổi: giá trị và thời điểm áp dụng qua filterRegister, cache, pagingReq, Enter để áp dụng ô chữ, tự áp dụng khi chọn giá trị khi applyOn là "commit", bỏ lọc gọi filter.onClearFilter, lưu inlineExternal; autoId <base>-external-clear, <base>-external-submit và của từng ô; giao diện điện thoại (bottom sheet mobile filter), chế độ card và filter.mode "query-bar" (trừ màu thùng rác ở R-017). Bỏ autoId <base>-external-setting và -setting-<field> cùng nút Tuỳ chỉnh.
- **R-011** - Theo quy trình repo: sửa ở versions/v19 rồi rollout bằng npm run sync; cập nhật sd-table.md, sd-page-list.md, CHANGELOG.md mục [Unreleased] (Changed/Removed BREAKING có hướng dẫn chuyển đổi, Added, Changed, Deprecated), khoá i18n mới cho mọi locale, ví dụ showcase; full test v19 có coverage, build v19, check:sync và test:scripts pass; lint không có finding trên dòng thêm hoặc sửa.
- **R-012** - filter.mode "query-bar" truyền filter.applyOn (đã gộp với SD_TABLE_CONFIGURATION, mặc định "commit") thẳng xuống applyOn của sd-query-bar thay cho manualFilter; hành vi của thanh trong từng chế độ giữ nguyên.
- **R-013** - Pattern shell và showcase theo API mới: bảng Thiết lập của pattern thay công tắc manualFilter bằng lựa chọn applyOn ("commit"/"search") và bỏ các công tắc không còn tác dụng (thu gọn external filter, số ô mỗi hàng); màn danh sách order truyền applyOn; ví dụ query-bar và external filter của showcase dùng applyOn; chạy npm run pattern:docs để sinh lại source pattern.
- **R-014** - Bỏ lọc đưa mọi bộ lọc của bảng (ô external filter kể cả giá trị đang nhập, quick search, lọc dưới cột) về giá trị mặc định, như nút Xoá hiện tại. Nhãn là khoá i18n mới core.component.table.filter-clear ("Bỏ lọc" / "Clear filters"), thay clear-selection ("Xóa lựa chọn"). Không bật savedFilters: nút chỉ hiện khi có giá trị lọc khác mặc định, và chỗ của nút luôn được chừa sẵn để các ô lọc không nhảy dòng khi nút hiện ra. Bật savedFilters: Bỏ lọc là mục đầu tiên của menu (icon cleaning_services, màu chữ thường), bị khoá khi mọi giá trị đang là mặc định.
- **R-015** - Option mới filter.savedFilters?: { key: string }, mặc định không đặt (tắt), chỉ đọc từ option của bảng, không có trong SD_TABLE_CONFIGURATION.filter. Có tác dụng khi hàng external filter hiển thị (điều kiện R-001). Khi bật, nút mở menu luôn hiện: ghép cạnh Tìm kiếm với applyOn "search"; với "commit" là một nút tròn riêng icon bookmark_border. Nhãn của nút là khoá i18n mới core.component.table.filter-options ("Tuỳ chọn lọc" / "Filter options"), có aria-haspopup="menu" và aria-expanded.
- **R-016** - Bộ lọc đã lưu giữ từ khoá và ô của quick search, giá trị external filter đang có trên hàng (kể cả chưa áp dụng), giá trị và operator của lọc dưới cột; không giữ sắp xếp, cột, số dòng hay trang. Lưu trong localStorage dưới khoá sd-table:savedFilters:<key>. Giữ được ngày, khoảng ngày và ô đã bị xoá khỏi giá trị mặc định. Giá trị của ô type "custom" chỉ giữ khi là giá trị đơn, mảng giá trị đơn hoặc { from, to }; dạng khác bị bỏ khi lưu.
- **R-017** - Menu theo thứ tự: Bỏ lọc, đường kẻ, tiêu đề "Bộ lọc đã lưu", mỗi bộ lọc một dòng (icon filter_alt), đường kẻ, "Lưu bộ lọc hiện tại" (icon bookmark_add). Giao diện, phím, trạng thái rỗng, lỗi đọc/ghi, hỏi tên và Hoàn tác dùng chung một phần cài đặt với menu bộ lọc đã lưu của sd-query-bar. Chọn một bộ lọc: đóng menu, điền vào hàng và đọc dữ liệu đúng một lần, kể cả khi applyOn là "search"; field bảng không còn có thì bỏ; ô bắt buộc giữ giá trị đang có nếu bộ lọc đã lưu không có giá trị cho ô đó. "Lưu bộ lọc hiện tại" bị khoá khi không có giá trị lọc nào. Nút thùng rác (icon delete) màu error ngay khi hiện ra, ở cả bảng và sd-query-bar.
- **R-018** - externalFilters[].hidden?: boolean: ô hiện sẵn khi không đặt, hidden: true thì ẩn lúc đầu; ô required luôn hiện. defaultShowing thành @deprecated: true không có tác dụng, false vẫn ẩn, hidden thắng. Người dùng bật/tắt ô ở modal Thiết lập, tab Bộ lọc (config.visible: true); đây là chỗ duy nhất. Không có ô nào hiện và không có nút Tìm kiếm hay nút mở menu thì không có hàng.

Nguồn của mọi yêu cầu: người dùng (canvas và các câu trả lời trong hội thoại 2026-12-14 và 2026-12-15); R-015, R-016 và phần bỏ externalFilterActions của R-005 theo D-019 đến D-021, agent đề xuất và người dùng chốt khi duyệt. Chủ: `components/table`.

## Decisions

- **D-001** - External filter hiển thị ở đâu? **Là hàng đầu tiên trong card bảng, như hàng quick search; không dùng sd-section.** Lý do: Người dùng muốn filter dính vào bảng cho gọn.
- **D-002** - Giữ tiêu đề "Bộ lọc" và thu gọn/mở rộng không? **Bỏ cả hai; tên "Bộ lọc" chỉ còn cho trình đọc màn hình.** Lý do: Đã tiết kiệm diện tích nên không cần thu gọn; label nổi của ô đủ ngữ cảnh.
- **D-004** - Nút Tìm kiếm (applyOn "search") trông thế nào? **sd-button light primary, icon search, chấm đỏ (indicator mặc định) khi có thay đổi chưa áp dụng.** Lý do: Người dùng chọn kính lúp, màu light và chấm báo thay đổi; chọn giữ màu đỏ.
- **D-005** - Độ rộng ô filter? **Cố định 220px; container ≤ 550px xếp dọc 100%; bỏ phụ thuộc externalFilterPerRow.** Lý do: Người dùng muốn bỏ phụ thuộc externalFilterPerRow.
- **D-006** - Có quick search thì một hay hai hàng? **Gộp một hàng.** Lý do: Người dùng chọn phương án gọn nhất.
- **D-007** - Có giữ cách ẩn cả hàng filter không? **Không; trang tự dựng filter thì không khai báo externalFilters.** Lý do: Không có nhu cầu thật.
- **D-008** - Xử lý hideExternalFilterToolbar thế nào? **Bỏ hẳn, không có cờ ẩn/hiện thay thế cho từng nút.** Lý do: Người dùng muốn bỏ cờ ẩn chung; sau khi gộp nút (D-015, D-016) không còn nút nào cần cờ riêng.
- **D-010** - Màu chấm indicator trong sd-table? **Mọi chấm dùng màu error mặc định, kể cả nút thiết lập ở footer.** Lý do: Người dùng muốn thống nhất một màu đỏ.
- **D-011** - Điện thoại có đổi không? **Không; external filter vẫn nằm trong mobile filter bottom sheet.** Lý do: Thiết kế mới chỉ cho desktop.
- **D-012** - Các option thu gọn và externalFilterPerRow xử lý thế nào? **Giữ trong type, @deprecated, không còn tác dụng.** Lý do: Đã chốt trên canvas; tránh vỡ build của consumer.
- **D-013** - Giữ manualFilter không, và cờ thay thế đặt ở đâu? **Bỏ hẳn manualFilter; thay bằng filter.applyOn: "commit" | "search" (mặc định "commit") ở cấp filter.** Lý do: Chế độ áp dụng chi phối cả external filter và query bar nên thuộc cấp filter; tên và giá trị trùng applyOn sẵn có của sd-query-bar, đọc rõ hơn một boolean searchable dễ nhầm với quick search.
- **D-014** - Query bar lấy chế độ áp dụng từ đâu khi bỏ manualFilter? **Truyền thẳng filter.applyOn xuống sd-query-bar.** Lý do: Một option cho cả hai giao diện lọc, cùng từ vựng với sd-query-bar; mặc định "commit" của bảng giữ hành vi hiện tại dù sd-query-bar đứng riêng mặc định "search".
- **D-015** - Giảm số nút ở hàng lọc bằng cách nào? **Hướng G2: một khối nút Tìm kiếm kèm menu Bỏ lọc / Bộ lọc đã lưu / Lưu bộ lọc hiện tại.** Lý do: Người dùng thấy cụm ba nút quá nhiều, xem tám hướng trên canvas và chọn hướng G có thêm bộ lọc đã lưu.
- **D-016** - Nút Tuỳ chỉnh đặt ở đâu? **Bỏ khỏi hàng lọc; bật/tắt ô ở modal Thiết lập, tab Bộ lọc.** Lý do: Người dùng muốn đưa vào popup chung; tab Bộ lọc đã có sẵn công tắc cho từng ô.
- **D-017** - Chữ và màu của mục bỏ lọc và nút xoá bộ lọc đã lưu? **"Bỏ lọc" màu chữ thường; màu đỏ chỉ dùng cho thùng rác xoá bộ lọc đã lưu.** Lý do: Người dùng chọn cách 2: "Xoá bộ lọc" cạnh danh sách đã lưu dễ hiểu thành xoá bộ lọc đã lưu; error trong Core UI dành cho thao tác xoá hẳn.
- **D-018** - Kiểu icon? **Outline: dùng bộ mặc định của sd-icon, không đặt fontSet riêng.** Lý do: Người dùng yêu cầu icon outline; mặc định của sd-icon đã là material-icons-outlined.
- **D-019** - Giữ externalFilterActions { clearable, customizable } không? **Bỏ hẳn; Bỏ lọc tự hiện khi đang lọc.** Lý do: customizable hết việc (D-016); clearable mặc định false để hàng không có nút thừa, nay nút chỉ hiện khi có gì để bỏ nên không cần cờ; option chưa phát hành nên bỏ không phá ai.
- **D-020** - Option bật bộ lọc đã lưu đặt tên và ở đâu? **filter.savedFilters: { key }, chỉ ở option của bảng.** Lý do: Cùng tên và dạng với filter.queryBar.savedFilters đã có; key chung cho mọi bảng sẽ trộn danh sách.
- **D-021** - Danh sách đã lưu của hàng lọc và của query bar có chung không? **Không; hai danh sách riêng, mỗi giao diện bật bằng option của nó.** Lý do: Định dạng của query bar không chứa được ô custom và phần lớn ô ngày; chuyển qua lại sẽ mất giá trị.
- **D-022** - Ô external filter hiện hay ẩn lúc đầu? **Hiện sẵn; hidden: true mới ẩn; defaultShowing thành deprecated.** Lý do: Người dùng chốt trong lúc thực thi bản 1 và yêu cầu tên trường theo nghĩa mặc định là hiện.

## Assumptions

- **A-001** - Giá trị "đã áp dụng" là bản sao sâu của externalFilter mỗi khi filterRegister phát giá trị; so sánh dùng cùng quy tắc rỗng như #filtered (mảng rỗng, chuỗi rỗng, null, undefined và khoảng ngày không from/to coi là trống). Nguồn: inferred; trạng thái: proposed; không chặn. Nếu sai: Chấm có thể hiện sai khi giá trị chỉ khác dạng biểu diễn trống. Kiểm chứng: AC-006.
- **A-002** - Container query (container-type: inline-size) đã dùng ở quick search nên dùng được cho hàng mới trên mọi trình duyệt Core UI hỗ trợ. Nguồn: inferred; trạng thái: confirmed; không chặn. Nếu sai: Ô không xếp dọc ở container hẹp. Kiểm chứng: AC-003.
- **A-003** - serializeTableQueryState và parseTableQueryState (đồng bộ bộ lọc lên URL) dùng lại được để ghi và đọc bộ lọc đã lưu, kể cả khi bảng không bật syncQueryParams. Nguồn: inferred; trạng thái: proposed; không chặn. Nếu sai: Phải viết định dạng lưu riêng cho bảng. Kiểm chứng: AC-019 và AC-020.
- **A-004** - Menu bộ lọc đã lưu của sd-query-bar tách được thành phần nội bộ dùng chung (nhận danh sách và nội dung đầu menu, không biết định dạng giá trị) mà không đổi hành vi của sd-query-bar. Nguồn: inferred; trạng thái: proposed; không chặn. Nếu sai: Phải có hai bản menu phải giữ giống nhau. Kiểm chứng: AC-021 và AC-022.

## Invariants

- **INV-001** - Giá trị lọc gửi đi, thời điểm reload, cache, autoId và giao diện điện thoại/query-bar/card giữ nguyên; chỉ bố cục desktop của external filter và các option đã nêu thay đổi.

## Architecture gate classification

- Status: required.
- Signals: `public-api-contract`.
- Rationale: Đổi public API của sd-table: bỏ filter.hideExternalFilterToolbar và filter.manualFilter (breaking), bỏ filter.externalFilterActions chưa phát hành, thêm filter.applyOn, filter.savedFilters và externalFilters[].hidden, deprecate các option thu gọn và defaultShowing; thêm định dạng lưu localStorage của bảng và phần dùng chung giữa sd-table và sd-query-bar; entity-picker, generic-list, sd-page-list và pattern là consumer nội bộ.

## Non-goals

- Không đổi mobile filter (bottom sheet, chip "Bộ lọc") và chế độ card; điện thoại không có bộ lọc đã lưu.
- Không đổi `filter.mode: 'query-bar'`, ngoài nguồn của `applyOn` (R-012) và màu thùng rác (R-017).
- Không lưu bộ lọc trên máy chủ, theo tài khoản, hay chia sẻ; không đổi tên, không đánh dấu bộ lọc đang dùng.
- Không gộp danh sách đã lưu của hàng lọc với của query bar (D-021).
- Không có `savedFilters` cho bảng chỉ có quick search hoặc chỉ có lọc dưới cột.
- Không đổi filter dưới cột hay modal Thiết lập.
- Không thêm split button vào public API của `sd-button`; không đổi `sd-section`, `sd-search-field`.
- Không xoá hẳn `collapsible`, `externalFilterCollapsed`, `externalFilterPerRow`, `SdTableLayout.externalFilterCollapsed`, `defaultShowing` ở release này.

## Architecture

**Vị trí.** `<external-filter>` chuyển vào trong `.sd-table-surface`, trước vùng bảng và cùng nhánh với `sd-table-quick-search`; điều kiện render giữ như hiện tại (không query-bar, không card, filter không disabled, có externalFilters) và `isMobileOrTablet` vẫn ẩn nó trên điện thoại. Host bỏ `mb-16`; nền `var(--sd-table-bg)`, đệm 12px 16px, `--sd-control-label-bg` theo nền bảng như quick search, `container-type: inline-size`.

**Bố cục hàng.** Một flex row: vùng ô (flex-wrap, gap 16px 12px, mỗi ô `flex: 0 0 220px`) và cụm nút (`margin-left: auto`, `align-self: flex-start`). `@container (max-width: 550px)`: hàng thành cột, ô `flex: 1 1 100%`, cụm nút căn phải ở cuối. Ô vẫn là các control `size="sm"` `appearance="outline"` như hiện tại.

**Gộp với quick search (D-006).** Khi có cả hai, chỉ render một hàng. Hướng mặc định để architecture xác nhận: `sd-table-quick-search` nhận nội dung đầu hàng (các ô external filter) và cụm nút qua template input/content projection, giữ một `role="search"` cho cả hàng; khi không có quick search, external-filter tự render hàng của nó. Hai component dùng chung quy tắc bố cục (220px, ≤550px) qua một mixin SCSS nội bộ.

**Khối nút.** Nằm trong `actionsTemplate` của external-filter, dùng chung cho hàng đứng riêng và hàng gộp với quick search. Hai `sd-button` (`type="light" color="primary"`, size sm) ghép liền bằng SCSS nội bộ: bo tròn hai đầu ngoài, vạch ngăn 1px. Thứ tự theo hai artboard G2: Bỏ lọc đứng trước Tìm kiếm; nút mở menu đứng sau Tìm kiếm. Bước architecture chốt cách bo góc mà không đổi public API của `sd-button`.

**Bỏ lọc.** Điều kiện hiện hoặc mở khoá: giá trị lọc của bảng, tính cả giá trị đang nhập trên hàng, khác giá trị mặc định của `filterRegister`. Không dùng điều kiện "có giá trị", vì bỏ lọc trả về mặc định và mặc định có thể khác rỗng.

**Bộ lọc đã lưu.** Bảng giữ bản ghi `{ id, name, value }`, `value` là chuỗi của `serializeTableQueryState` (không có sắp xếp, trang, số dòng), đọc lại bằng `parseTableQueryState` (A-003). Áp dụng qua một lần `filterRegister.value.set`. Phần giao diện menu, phím, hỏi tên, Hoàn tác và đọc/ghi localStorage tách từ `SdQuerySavedFiltersMenu` thành phần nội bộ trong `components/query-bar`, export với tiền tố `ɵ` cho bảng dùng (A-004). Bảng phụ thuộc query-bar như hiện nay; query-bar không được import bảng. Khoá `sd-query-bar:savedFilters:<key>` và định dạng của query bar không đổi.

**Trạng thái thay đổi (A-001).** external-filter giữ `applied` là bản sao sâu của `externalFilter` mỗi khi `filterRegister.value` phát; `dirty` là computed so sánh giá trị đang nhập (đọc lại khi `form.valueChanges` phát, vì object bị sửa tại chỗ) với `applied`, coi các dạng trống là bằng nhau.

**API công khai.**
- Thêm `SdTableOptionFilter.savedFilters?: { key: string }`, `SdTableOptionFilter.applyOn`, `SdTableExternalFilter.hidden`.
- Bỏ `hideExternalFilterToolbar`, `manualFilter` (đã phát hành, breaking) và `externalFilterActions`, `SdTableExternalFilterActions` (chưa phát hành).
- `@deprecated`: `collapsible`, `externalFilterCollapsed`, `externalFilterPerRow`, `SdTableLayout.externalFilterCollapsed`, `SdPageList.externalFilterCollapsed` (không còn tác dụng), `defaultShowing` (R-018).
- Đối chiếu naming: `savedFilters: { key }` trùng tên và dạng với `filter.queryBar.savedFilters`; `applyOn` trùng `SdQueryBarOption.applyOn`, khác mặc định (`'commit'`), docs ghi rõ.

## Stack profile and technology assumptions

- Track: angular
- Stack profile: core-ui-angular
- Profile evidence: `versions/v19/projects/sdcorejs-angular/components/table`, `AGENTS.md` (v19 là nguồn, v20–v22 dẫn xuất), standalone components + signals, Karma/Jasmine.
- Technology assumptions: container query (A-002); `sd-button` đã có `indicator`/`indicatorLabel`; `sd-icon` mặc định là `material-icons-outlined`; A-003, A-004; không thêm dependency.

## File structure

Đường dẫn tính từ `versions/v19/projects/sdcorejs-angular/` (v20–v22 cập nhật bằng `npm run sync`):

So với hiện trạng (bản 1 đã làm, chưa commit):

- `components/table/src/components/filter/external-filter/external-filter.component.{html,ts,scss,spec.ts}` - sửa: khối nút, Bỏ lọc, nút mở menu; bỏ clearable/customizable và menu Tuỳ chỉnh.
- `components/table/src/services/table-saved-filters/` - tạo: ghi, đọc và áp dụng bộ lọc đã lưu của bảng, kèm spec.
- `components/table/src/services/table-query-params/table-query-params.util.ts` - sửa nếu cần để dùng ngoài URL; định dạng URL không đổi.
- `components/table/src/table.component.{ts,html}`, `table.component.external-filter-row.spec.ts` - sửa: nối savedFilters, điều kiện Bỏ lọc, bỏ gộp externalFilterActions.
- `components/table/src/services/table-filter/table-filter.model.ts`, `configurations/table.configuration.{ts,spec.ts}` - sửa: thêm savedFilters, bỏ externalFilterActions.
- `components/query-bar/src/components/saved-filters-menu/` - tạo phần dùng chung kèm spec; sửa `saved-filters-menu.component.{ts,html,scss}`; `components/query-bar/index.ts` - sửa: export nội bộ.
- `components/table/sd-table.md`, `components/query-bar/sd-query-bar.md` - sửa.
- `i18n/src/{en,vi,ja,ko,zh}.ts` - sửa: `filter-clear`, `filter-options`.
- `forms/entity-picker/src/entity-picker.component.spec.ts`, `modules/generic/src/pages/list/generic-list.page.spec.ts`, `modules/pattern/features/order/pages/list/list.component.ts` - sửa; source và docs pattern sinh lại bằng `npm run pattern:docs`.
- Root: `CHANGELOG.md`; showcase `table-demo.component.ts`, `docs/i18n/content.en.ts`, docs sinh lại; e2e `page-list.e2e.ts`, `components/table-filter-menus.e2e.ts` - sửa.

## Acceptance criteria

| ID | Criterion | Verification |
|---|---|---|
| AC-001 | Render sd-table desktop có externalFilters → external-filter nằm bên trong .sd-table-surface trước vùng bảng; không có phần tử sd-section, không có chữ "Bộ lọc" hiển thị, không có nút thu gọn; hàng có role="search" và aria-label "Bộ lọc"; host không còn class mb-16 | automated |
| AC-002 | Render lần lượt với filter.disabled, không có externalFilters, filter.mode "query-bar", chế độ card và BrowserUtilities.isMobile() = true → hàng external filter không xuất hiện trong mọi trường hợp; mobile filter và query bar vẫn render như trước | automated |
| AC-003 | Đo bề rộng ô filter khi container rộng 1200px rồi 500px → ở 1200px mỗi ô rộng 220px và xuống dòng khi hết chỗ; ở 500px mỗi ô rộng bằng vùng nội dung của hàng và cụm nút nằm dưới cùng, căn phải | automated |
| AC-004 | Render external filter với applyOn "search" rồi "commit", không đặt savedFilters; đặt và xoá một giá trị; đo vị trí các ô trước và sau khi nút Bỏ lọc hiện → không có nút Tuỳ chỉnh trong mọi trường hợp; chưa lọc: "search" chỉ có nút Tìm kiếm, "commit" không có nút nào; đang lọc: có thêm nút Bỏ lọc icon close với aria-label "Bỏ lọc"; với "search" nút này ghép bên trái Tìm kiếm và Tìm kiếm đứng yên; các ô không đổi vị trí | automated |
| AC-005 | Render với filter.applyOn: "search", để một filter bắt buộc trống rồi điền và bấm Tìm kiếm → nút Tìm kiếm có type light, color primary, icon search, aria-label "Tìm kiếm"; bị khoá khi form không hợp lệ; sau khi điền, bấm làm filterRegister nhận externalFilter mới đúng một lần | automated |
| AC-006 | Với filter.applyOn: "search", đổi một giá trị mà không bấm Tìm kiếm; sau đó bấm Tìm kiếm; đổi lại rồi bỏ lọc; đổi lại rồi chọn một bộ lọc đã lưu → sau khi đổi, nút Tìm kiếm có indicator dạng chấm màu error và aria-describedby trỏ tới nhãn "Có thay đổi chưa áp dụng", nút mở menu không có chấm; sau khi áp dụng, bỏ lọc hoặc chọn bộ lọc đã lưu chấm biến mất; đổi giá trị về đúng giá trị đã áp dụng cũng làm chấm biến mất | automated |
| AC-007 | Render với applyOn không đặt, "commit", "search" ở option và ở SD_TABLE_CONFIGURATION.filter; chọn một giá trị select; biên dịch option có externalFilterActions → không đặt hoặc "commit": không có nút Tìm kiếm và chọn giá trị là reload ngay; "search": có nút Tìm kiếm, chọn giá trị không reload cho tới khi bấm; option của bảng thắng cấu hình chung; externalFilterActions và SdTableExternalFilterActions không còn trong type và export | automated |
| AC-008 | Biên dịch thư viện và chạy test của entity-picker, generic-list → SdTableOptionFilter và SD_TABLE_CONFIGURATION.filter không còn hideExternalFilterToolbar và manualFilter; entity-picker và generic-list không truyền hai option này; hàng filter của chúng không có nút nào khi chưa lọc và chỉ có Bỏ lọc khi đang lọc | automated |
| AC-009 | Render với collapsible: false, externalFilterCollapsed: true, externalFilterPerRow: 4, và trong sd-page-list khi compact() là true → hàng filter luôn hiện đủ ô, không có trạng thái thu gọn, ô vẫn rộng 220px; các option còn trong type với JSDoc @deprecated và build không lỗi | automated |
| AC-010 | Render bảng có cả quickSearch (có dropdown và slot sdQuickSearchRight) và externalFilters → chỉ có một hàng phía trên bảng chứa ô external filter, dropdown, ô từ khoá, cụm nút và slot phải theo đúng thứ tự; trong hàng chỉ có một phần tử role="search"; Enter trong ô từ khoá vẫn áp dụng từ khoá như trước | automated |
| AC-011 | Render bảng có thiết lập riêng đang dùng để nút thiết lập ở footer hiện indicator → indicator của nút thiết lập có data-color="error"; trong template sd-table không còn indicatorColor="primary" | automated |
| AC-012 | Chạy các test lọc hiện có (Enter, tự áp dụng khi không manual, bỏ lọc gọi onClearFilter, lưu inlineExternal, autoId) → tất cả pass mà không sửa kỳ vọng về giá trị lọc, thời điểm reload hay autoId, trừ test của nút Tuỳ chỉnh đã bỏ | automated |
| AC-013 | So trên showcase (desktop) các trường hợp: hai filter, nhiều filter + applyOn "search", có quick search, container ≤ 550px, menu savedFilters mở khi chưa lọc và đang lọc, không bật savedFilters → giao diện khớp các artboard trên canvas, gồm hai khung G2 "Một nút kèm menu bộ lọc đã lưu" và "Khi không bật lưu bộ lọc, hoặc không có nút Tìm kiếm": hàng gắn liền card bảng, khối nút cao 32px bo tròn hai đầu, icon outline, chấm đỏ ở phần Tìm kiếm, thùng rác đỏ | manual |
| AC-014 | Chạy cổng kiểm tra của repo sau khi rollout → full test v19 có --code-coverage pass, build v19 pass, npm run check:sync và npm run test:scripts pass, lint không có finding trên dòng thêm hoặc sửa; sd-table.md, sd-page-list.md, CHANGELOG.md và showcase đã cập nhật | automated |
| AC-015 | Render filter.mode "query-bar" với filter.applyOn "search", "commit", không đặt, và chỉ đặt qua SD_TABLE_CONFIGURATION → "search": thanh dùng applyOn "search" và chờ nút Tìm kiếm như test manualFilter hiện có; "commit" hoặc không đặt: applyOn "commit"; cấu hình chung được áp khi option không đặt | automated |
| AC-016 | Mở bảng Thiết lập của pattern shell và màn danh sách order; chạy npm run pattern:docs -- --check → có lựa chọn applyOn thay công tắc manualFilter, không còn công tắc thu gọn và số ô mỗi hàng; chọn "search" làm bảng order hiện nút Tìm kiếm; pattern:docs --check pass | automated |
| AC-017 | Đặt giá trị ở ô external filter, ô từ khoá quick search và một lọc dưới cột (bảng có một giá trị mặc định khác rỗng), rồi bấm Bỏ lọc; lặp lại với savedFilters bật → mọi giá trị về mặc định, kể cả giá trị mặc định khác rỗng; onClearFilter được gọi một lần; dữ liệu đọc một lần; sau đó nút Bỏ lọc ẩn (hoặc mục Bỏ lọc bị khoá) dù giá trị mặc định khác rỗng | automated |
| AC-018 | Render với savedFilters { key } và applyOn "search", "commit"; không đặt savedFilters; filter.mode "query-bar"; điện thoại; bảng không có externalFilters → "search": nút mở menu ghép cạnh Tìm kiếm; "commit": một nút bookmark_border; aria-label "Tuỳ chọn lọc", aria-haspopup="menu", aria-expanded đổi theo menu; các trường hợp còn lại không có nút mở menu; SD_TABLE_CONFIGURATION.filter không nhận savedFilters | automated |
| AC-019 | Nhập external filter (chữ, nhiều giá trị, khoảng ngày), từ khoá quick search, một lọc dưới cột có operator và xoá một ô có giá trị mặc định; lưu với một tên; bỏ lọc; tạo lại bảng cùng key; chọn bộ lọc vừa lưu → hàng và filterRegister có lại đúng các giá trị đã lưu, ngày là Date, ô đã xoá vẫn trống; dữ liệu đọc đúng một lần với cả hai applyOn; trang về đầu; sắp xếp, cột và số dòng không đổi | automated |
| AC-020 | Chọn bộ lọc đã lưu có một field bảng không còn và thiếu giá trị của một ô bắt buộc; lưu khi một ô custom có giá trị là object lạ; localStorage chứa JSON hỏng; localStorage báo lỗi khi ghi → field lạ bị bỏ, ô bắt buộc giữ giá trị đang có; object lạ không được ghi; JSON hỏng hiện thông báo lỗi đọc trong menu và không làm hỏng bảng; ghi lỗi thì danh sách trở về như cũ và có toast lỗi | automated |
| AC-021 | Mở menu bằng bàn phím và chuột: đi bằng mũi tên, Home, End, → tới thùng rác, Delete, Esc; xoá một bộ lọc rồi Hoàn tác; mở menu khi chưa có giá trị lọc → thứ tự mục đúng R-017; tiêu điểm đi qua Bỏ lọc, các bộ lọc và Lưu bộ lọc hiện tại, bỏ qua mục bị khoá; Esc trả tiêu điểm về nút mở menu; Hoàn tác đưa bộ lọc về đúng vị trí cũ; chưa có giá trị lọc thì Lưu bị khoá | automated |
| AC-022 | Chạy test hiện có của menu bộ lọc đã lưu trong sd-query-bar; đọc màu thùng rác khi dòng được rê chuột, ở bảng và ở sd-query-bar → các test hành vi của sd-query-bar pass mà không sửa kỳ vọng; khoá localStorage của sd-query-bar không đổi; thùng rác có màu var(--sd-error) ở cả hai nơi | automated |
| AC-023 | Render external filter với hidden: true, defaultShowing true/false, required và hidden: true; bật một ô ẩn ở Thiết lập › Bộ lọc → chỉ ô hidden: true hoặc defaultShowing: false bị ẩn lúc đầu, ô required luôn hiện; bật ở Thiết lập thì ô hiện trên hàng và được nhớ; ẩn hết ô, không có nút Tìm kiếm và nút mở menu thì không có hàng | automated |

## Risks & mitigations

- **Risk:** Bỏ `hideExternalFilterToolbar` và `manualFilter` làm vỡ build của consumer. -> **Mitigation:** Mục BREAKING trong CHANGELOG có diff chuyển đổi (R-006); chuyển mọi consumer nội bộ trong cùng thay đổi.
- **Risk:** Bảng không bật `config.visible` mất chỗ bật/tắt ô lọc, và ô `hidden: true` của bảng đó không hiện được. -> **Mitigation:** Ghi trong `Before upgrading` của CHANGELOG và ở `hidden` trong docs; thiết lập ẩn cũ đã được nâng một lần nên không ô nào bị kẹt ẩn.
- **Risk:** Tách menu dùng chung làm đổi hành vi `sd-query-bar`. -> **Mitigation:** AC-022 chạy test hiện có, không sửa kỳ vọng; khoá và định dạng lưu của query bar giữ nguyên.
- **Risk:** Người dùng đổi giao diện lọc trong Thiết lập rồi không thấy bộ lọc đã lưu. -> **Mitigation:** Docs ghi hai danh sách riêng; trang muốn chắc chắn thì đặt `modeSelectable: false`.
- **Risk:** Bộ lọc đã lưu chỉ có trên trình duyệt đó. -> **Mitigation:** Docs ghi rõ, như `sd-query-bar`.
- **Risk:** Chấm báo sai vì object filter bị sửa tại chỗ. -> **Mitigation:** Bản sao sâu khi áp dụng (A-001) và AC-006.
- **Risk:** Quên rollout v20–v22. -> **Mitigation:** `npm run sync` và `npm run check:sync` trong AC-014.

## Out of scope (deferred)

- Xoá hẳn các option `@deprecated` - defer until release kế tiếp có mục BREAKING được lên kế hoạch.
- Bộ lọc đã lưu theo tài khoản hoặc chia sẻ - defer until có nơi lưu trên máy chủ.
- `savedFilters` cho bảng không có external filter - defer until có màn cần.
- Split button trong `sd-button` - defer until có component thứ hai cần.

## Phụ lục - decision_coverage

```json
{
 "schema_version": 1,
 "revision": 2,
 "records": [
  {
   "id": "R-001",
   "type": "requirement",
   "statement": "Trên desktop (không phải BrowserUtilities.isMobile(), không ở chế độ card, không ở filter.mode \"query-bar\", filter không disabled, có externalFilters), external filter là hàng đầu tiên bên trong card bảng (.sd-table-surface): không dùng sd-section, không có tiêu đề \"Bộ lọc\", không có nút thu gọn/mở rộng, không margin-bottom 16px tách khỏi bảng; nền var(--sd-table-bg), đệm 12px 16px, không viền ngăn với header bảng; hàng là landmark role=\"search\" có aria-label từ khoá core.component.table.filter.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-002",
   "type": "requirement",
   "statement": "Ô filter rộng cố định 220px, tự xuống dòng (khoảng cách 16px dọc, 12px ngang), bỏ lưới col-md-3/col-sm-6/col-lg-2/col-lg-3. Khi container của hàng ≤ 550px, ô xếp dọc và rộng 100%, cụm nút xuống dưới cùng và căn phải.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-003",
   "type": "requirement",
   "statement": "Cụm nút nằm cuối hàng (margin-left: auto), luôn bám hàng đầu tiên khi ô xuống dòng, và là một khối: nút Tìm kiếm (khi applyOn \"search\") ghép liền với phần phụ. Phần phụ là nút mở menu (icon keyboard_arrow_down) khi bật filter.savedFilters, là nút Bỏ lọc (icon close) khi không bật. Khối dùng sd-button type light, color primary, cao 32px, bo tròn hai đầu, có vạch ngăn 1px. Hàng không còn nút Tuỳ chỉnh. Mọi icon dùng bộ mặc định của sd-icon (material-icons-outlined, theo cấu hình của app), không đặt fontSet riêng.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-004",
   "type": "requirement",
   "statement": "Khi filter.applyOn là \"search\", nút Tìm kiếm là sd-button type light, color primary, chỉ có icon search, tooltip và aria-label core.component.table.search; bị khoá khi form không hợp lệ; bấm thì áp dụng giá trị như onSubmit hiện tại. Nút có [indicator]=\"true\" (màu mặc định error) khi giá trị đang nhập khác giá trị đã áp dụng gần nhất, kèm indicatorLabel core.component.table.filter-pending (\"Có thay đổi chưa áp dụng\"); chấm nằm trên phần Tìm kiếm, không nằm trên nút mở menu; chấm tắt sau khi áp dụng, bỏ lọc hoặc chọn một bộ lọc đã lưu.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-005",
   "type": "requirement",
   "statement": "Option filter.applyOn?: \"commit\" | \"search\", mặc định \"commit\", có ở option của bảng và SD_TABLE_CONFIGURATION.filter (option thắng). \"commit\": chọn giá trị là áp dụng ngay, không có nút Tìm kiếm. \"search\" (thay manualFilter): hiện nút Tìm kiếm, chọn giá trị chưa áp dụng, chỉ áp dụng khi bấm nút hoặc Enter. Bỏ hẳn filter.externalFilterActions và SdTableExternalFilterActions (thêm ở bản 1, chưa phát hành) khỏi option, SD_TABLE_CONFIGURATION.filter, export, docs và showcase.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-006",
   "type": "requirement",
   "statement": "Bỏ hẳn hideExternalFilterToolbar và manualFilter khỏi SdTableOptionFilter và SD_TABLE_CONFIGURATION.filter (breaking). entity-picker và generic-list bỏ hideExternalFilterToolbar, không đặt gì thay thế. Hướng dẫn chuyển đổi: hideExternalFilterToolbar → bỏ dòng này; cần cho người dùng bật/tắt ô lọc → config.visible: true (modal Thiết lập, tab Bộ lọc); manualFilter: true → applyOn: \"search\".",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-007",
   "type": "requirement",
   "statement": "collapsible, externalFilterCollapsed, externalFilterPerRow (cả trong SD_TABLE_CONFIGURATION.filter), SdTableLayout.externalFilterCollapsed và sd-page-list externalFilterCollapsed giữ trong type, đánh dấu @deprecated và không còn tác dụng; SdTableLayout.externalFilterCollapsed thành optional. Input nội bộ collapsedByDefault của external-filter và externalFilterCollapsedByDefault của table bị bỏ.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-008",
   "type": "requirement",
   "statement": "Khi bảng có cả quick search và external filter (cùng điều kiện R-001), tất cả nằm trong một hàng duy nhất theo thứ tự: ô external filter, dropdown của quick search, ô từ khoá, cụm nút, đường ngăn 1px, slot sdQuickSearchRight. Hàng có đúng một landmark role=\"search\". Ở container ≤ 550px, hàng xếp dọc như quick search hiện tại.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-009",
   "type": "requirement",
   "statement": "Mọi indicator dạng chấm trong sd-table dùng màu mặc định error: nút thiết lập ở footer bỏ indicatorColor=\"primary\"; tài liệu mô tả chấm đỏ.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-010",
   "type": "requirement",
   "statement": "Không đổi: giá trị và thời điểm áp dụng qua filterRegister, cache, pagingReq, Enter để áp dụng ô chữ, tự áp dụng khi chọn giá trị khi applyOn là \"commit\", bỏ lọc gọi filter.onClearFilter, lưu inlineExternal; autoId <base>-external-clear, <base>-external-submit và của từng ô; giao diện điện thoại (bottom sheet mobile filter), chế độ card và filter.mode \"query-bar\" (trừ màu thùng rác ở R-017). Bỏ autoId <base>-external-setting và -setting-<field> cùng nút Tuỳ chỉnh.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-011",
   "type": "requirement",
   "statement": "Theo quy trình repo: sửa ở versions/v19 rồi rollout bằng npm run sync; cập nhật sd-table.md, sd-page-list.md, CHANGELOG.md mục [Unreleased] (Changed/Removed BREAKING có hướng dẫn chuyển đổi, Added, Changed, Deprecated), khoá i18n mới cho mọi locale, ví dụ showcase; full test v19 có coverage, build v19, check:sync và test:scripts pass; lint không có finding trên dòng thêm hoặc sửa.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-012",
   "type": "requirement",
   "statement": "filter.mode \"query-bar\" truyền filter.applyOn (đã gộp với SD_TABLE_CONFIGURATION, mặc định \"commit\") thẳng xuống applyOn của sd-query-bar thay cho manualFilter; hành vi của thanh trong từng chế độ giữ nguyên.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-013",
   "type": "requirement",
   "statement": "Pattern shell và showcase theo API mới: bảng Thiết lập của pattern thay công tắc manualFilter bằng lựa chọn applyOn (\"commit\"/\"search\") và bỏ các công tắc không còn tác dụng (thu gọn external filter, số ô mỗi hàng); màn danh sách order truyền applyOn; ví dụ query-bar và external filter của showcase dùng applyOn; chạy npm run pattern:docs để sinh lại source pattern.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-014",
   "type": "requirement",
   "statement": "Bỏ lọc đưa mọi bộ lọc của bảng (ô external filter kể cả giá trị đang nhập, quick search, lọc dưới cột) về giá trị mặc định, như nút Xoá hiện tại. Nhãn là khoá i18n mới core.component.table.filter-clear (\"Bỏ lọc\" / \"Clear filters\"), thay clear-selection (\"Xóa lựa chọn\"). Không bật savedFilters: nút chỉ hiện khi có giá trị lọc khác mặc định, và chỗ của nút luôn được chừa sẵn để các ô lọc không nhảy dòng khi nút hiện ra. Bật savedFilters: Bỏ lọc là mục đầu tiên của menu (icon cleaning_services, màu chữ thường), bị khoá khi mọi giá trị đang là mặc định.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-015",
   "type": "requirement",
   "statement": "Option mới filter.savedFilters?: { key: string }, mặc định không đặt (tắt), chỉ đọc từ option của bảng, không có trong SD_TABLE_CONFIGURATION.filter. Có tác dụng khi hàng external filter hiển thị (điều kiện R-001). Khi bật, nút mở menu luôn hiện: ghép cạnh Tìm kiếm với applyOn \"search\"; với \"commit\" là một nút tròn riêng icon bookmark_border. Nhãn của nút là khoá i18n mới core.component.table.filter-options (\"Tuỳ chọn lọc\" / \"Filter options\"), có aria-haspopup=\"menu\" và aria-expanded.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-016",
   "type": "requirement",
   "statement": "Bộ lọc đã lưu giữ từ khoá và ô của quick search, giá trị external filter đang có trên hàng (kể cả chưa áp dụng), giá trị và operator của lọc dưới cột; không giữ sắp xếp, cột, số dòng hay trang. Lưu trong localStorage dưới khoá sd-table:savedFilters:<key>. Giữ được ngày, khoảng ngày và ô đã bị xoá khỏi giá trị mặc định. Giá trị của ô type \"custom\" chỉ giữ khi là giá trị đơn, mảng giá trị đơn hoặc { from, to }; dạng khác bị bỏ khi lưu.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-017",
   "type": "requirement",
   "statement": "Menu theo thứ tự: Bỏ lọc, đường kẻ, tiêu đề \"Bộ lọc đã lưu\", mỗi bộ lọc một dòng (icon filter_alt), đường kẻ, \"Lưu bộ lọc hiện tại\" (icon bookmark_add). Giao diện, phím, trạng thái rỗng, lỗi đọc/ghi, hỏi tên và Hoàn tác dùng chung một phần cài đặt với menu bộ lọc đã lưu của sd-query-bar. Chọn một bộ lọc: đóng menu, điền vào hàng và đọc dữ liệu đúng một lần, kể cả khi applyOn là \"search\"; field bảng không còn có thì bỏ; ô bắt buộc giữ giá trị đang có nếu bộ lọc đã lưu không có giá trị cho ô đó. \"Lưu bộ lọc hiện tại\" bị khoá khi không có giá trị lọc nào. Nút thùng rác (icon delete) màu error ngay khi hiện ra, ở cả bảng và sd-query-bar.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-018",
   "type": "requirement",
   "statement": "externalFilters[].hidden?: boolean: ô hiện sẵn khi không đặt, hidden: true thì ẩn lúc đầu; ô required luôn hiện. defaultShowing thành @deprecated: true không có tác dụng, false vẫn ẩn, hidden thắng. Người dùng bật/tắt ô ở modal Thiết lập, tab Bộ lọc (config.visible: true); đây là chỗ duy nhất. Không có ô nào hiện và không có nút Tìm kiếm hay nút mở menu thì không có hàng.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "AC-001",
   "type": "acceptance-criterion",
   "statement": "Render sd-table desktop có externalFilters -> external-filter nằm bên trong .sd-table-surface trước vùng bảng; không có phần tử sd-section, không có chữ \"Bộ lọc\" hiển thị, không có nút thu gọn; hàng có role=\"search\" và aria-label \"Bộ lọc\"; host không còn class mb-16",
   "behavior": "Render sd-table desktop có externalFilters",
   "expected_result": "external-filter nằm bên trong .sd-table-surface trước vùng bảng; không có phần tử sd-section, không có chữ \"Bộ lọc\" hiển thị, không có nút thu gọn; hàng có role=\"search\" và aria-label \"Bộ lọc\"; host không còn class mb-16",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-001"
   ],
   "task_refs": []
  },
  {
   "id": "AC-002",
   "type": "acceptance-criterion",
   "statement": "Render lần lượt với filter.disabled, không có externalFilters, filter.mode \"query-bar\", chế độ card và BrowserUtilities.isMobile() = true -> hàng external filter không xuất hiện trong mọi trường hợp; mobile filter và query bar vẫn render như trước",
   "behavior": "Render lần lượt với filter.disabled, không có externalFilters, filter.mode \"query-bar\", chế độ card và BrowserUtilities.isMobile() = true",
   "expected_result": "hàng external filter không xuất hiện trong mọi trường hợp; mobile filter và query bar vẫn render như trước",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-001",
    "R-010"
   ],
   "task_refs": []
  },
  {
   "id": "AC-003",
   "type": "acceptance-criterion",
   "statement": "Đo bề rộng ô filter khi container rộng 1200px rồi 500px -> ở 1200px mỗi ô rộng 220px và xuống dòng khi hết chỗ; ở 500px mỗi ô rộng bằng vùng nội dung của hàng và cụm nút nằm dưới cùng, căn phải",
   "behavior": "Đo bề rộng ô filter khi container rộng 1200px rồi 500px",
   "expected_result": "ở 1200px mỗi ô rộng 220px và xuống dòng khi hết chỗ; ở 500px mỗi ô rộng bằng vùng nội dung của hàng và cụm nút nằm dưới cùng, căn phải",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-002"
   ],
   "task_refs": []
  },
  {
   "id": "AC-004",
   "type": "acceptance-criterion",
   "statement": "Render external filter với applyOn \"search\" rồi \"commit\", không đặt savedFilters; đặt và xoá một giá trị; đo vị trí các ô trước và sau khi nút Bỏ lọc hiện -> không có nút Tuỳ chỉnh trong mọi trường hợp; chưa lọc: \"search\" chỉ có nút Tìm kiếm, \"commit\" không có nút nào; đang lọc: có thêm nút Bỏ lọc icon close với aria-label \"Bỏ lọc\"; với \"search\" nút này ghép bên trái Tìm kiếm và Tìm kiếm đứng yên; các ô không đổi vị trí",
   "behavior": "Render external filter với applyOn \"search\" rồi \"commit\", không đặt savedFilters; đặt và xoá một giá trị; đo vị trí các ô trước và sau khi nút Bỏ lọc hiện",
   "expected_result": "không có nút Tuỳ chỉnh trong mọi trường hợp; chưa lọc: \"search\" chỉ có nút Tìm kiếm, \"commit\" không có nút nào; đang lọc: có thêm nút Bỏ lọc icon close với aria-label \"Bỏ lọc\"; với \"search\" nút này ghép bên trái Tìm kiếm và Tìm kiếm đứng yên; các ô không đổi vị trí",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-003",
    "R-014"
   ],
   "task_refs": []
  },
  {
   "id": "AC-005",
   "type": "acceptance-criterion",
   "statement": "Render với filter.applyOn: \"search\", để một filter bắt buộc trống rồi điền và bấm Tìm kiếm -> nút Tìm kiếm có type light, color primary, icon search, aria-label \"Tìm kiếm\"; bị khoá khi form không hợp lệ; sau khi điền, bấm làm filterRegister nhận externalFilter mới đúng một lần",
   "behavior": "Render với filter.applyOn: \"search\", để một filter bắt buộc trống rồi điền và bấm Tìm kiếm",
   "expected_result": "nút Tìm kiếm có type light, color primary, icon search, aria-label \"Tìm kiếm\"; bị khoá khi form không hợp lệ; sau khi điền, bấm làm filterRegister nhận externalFilter mới đúng một lần",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-004"
   ],
   "task_refs": []
  },
  {
   "id": "AC-006",
   "type": "acceptance-criterion",
   "statement": "Với filter.applyOn: \"search\", đổi một giá trị mà không bấm Tìm kiếm; sau đó bấm Tìm kiếm; đổi lại rồi bỏ lọc; đổi lại rồi chọn một bộ lọc đã lưu -> sau khi đổi, nút Tìm kiếm có indicator dạng chấm màu error và aria-describedby trỏ tới nhãn \"Có thay đổi chưa áp dụng\", nút mở menu không có chấm; sau khi áp dụng, bỏ lọc hoặc chọn bộ lọc đã lưu chấm biến mất; đổi giá trị về đúng giá trị đã áp dụng cũng làm chấm biến mất",
   "behavior": "Với filter.applyOn: \"search\", đổi một giá trị mà không bấm Tìm kiếm; sau đó bấm Tìm kiếm; đổi lại rồi bỏ lọc; đổi lại rồi chọn một bộ lọc đã lưu",
   "expected_result": "sau khi đổi, nút Tìm kiếm có indicator dạng chấm màu error và aria-describedby trỏ tới nhãn \"Có thay đổi chưa áp dụng\", nút mở menu không có chấm; sau khi áp dụng, bỏ lọc hoặc chọn bộ lọc đã lưu chấm biến mất; đổi giá trị về đúng giá trị đã áp dụng cũng làm chấm biến mất",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-004"
   ],
   "task_refs": []
  },
  {
   "id": "AC-007",
   "type": "acceptance-criterion",
   "statement": "Render với applyOn không đặt, \"commit\", \"search\" ở option và ở SD_TABLE_CONFIGURATION.filter; chọn một giá trị select; biên dịch option có externalFilterActions -> không đặt hoặc \"commit\": không có nút Tìm kiếm và chọn giá trị là reload ngay; \"search\": có nút Tìm kiếm, chọn giá trị không reload cho tới khi bấm; option của bảng thắng cấu hình chung; externalFilterActions và SdTableExternalFilterActions không còn trong type và export",
   "behavior": "Render với applyOn không đặt, \"commit\", \"search\" ở option và ở SD_TABLE_CONFIGURATION.filter; chọn một giá trị select; biên dịch option có externalFilterActions",
   "expected_result": "không đặt hoặc \"commit\": không có nút Tìm kiếm và chọn giá trị là reload ngay; \"search\": có nút Tìm kiếm, chọn giá trị không reload cho tới khi bấm; option của bảng thắng cấu hình chung; externalFilterActions và SdTableExternalFilterActions không còn trong type và export",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-005"
   ],
   "task_refs": []
  },
  {
   "id": "AC-008",
   "type": "acceptance-criterion",
   "statement": "Biên dịch thư viện và chạy test của entity-picker, generic-list -> SdTableOptionFilter và SD_TABLE_CONFIGURATION.filter không còn hideExternalFilterToolbar và manualFilter; entity-picker và generic-list không truyền hai option này; hàng filter của chúng không có nút nào khi chưa lọc và chỉ có Bỏ lọc khi đang lọc",
   "behavior": "Biên dịch thư viện và chạy test của entity-picker, generic-list",
   "expected_result": "SdTableOptionFilter và SD_TABLE_CONFIGURATION.filter không còn hideExternalFilterToolbar và manualFilter; entity-picker và generic-list không truyền hai option này; hàng filter của chúng không có nút nào khi chưa lọc và chỉ có Bỏ lọc khi đang lọc",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-006",
    "R-014"
   ],
   "task_refs": []
  },
  {
   "id": "AC-009",
   "type": "acceptance-criterion",
   "statement": "Render với collapsible: false, externalFilterCollapsed: true, externalFilterPerRow: 4, và trong sd-page-list khi compact() là true -> hàng filter luôn hiện đủ ô, không có trạng thái thu gọn, ô vẫn rộng 220px; các option còn trong type với JSDoc @deprecated và build không lỗi",
   "behavior": "Render với collapsible: false, externalFilterCollapsed: true, externalFilterPerRow: 4, và trong sd-page-list khi compact() là true",
   "expected_result": "hàng filter luôn hiện đủ ô, không có trạng thái thu gọn, ô vẫn rộng 220px; các option còn trong type với JSDoc @deprecated và build không lỗi",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-007"
   ],
   "task_refs": []
  },
  {
   "id": "AC-010",
   "type": "acceptance-criterion",
   "statement": "Render bảng có cả quickSearch (có dropdown và slot sdQuickSearchRight) và externalFilters -> chỉ có một hàng phía trên bảng chứa ô external filter, dropdown, ô từ khoá, cụm nút và slot phải theo đúng thứ tự; trong hàng chỉ có một phần tử role=\"search\"; Enter trong ô từ khoá vẫn áp dụng từ khoá như trước",
   "behavior": "Render bảng có cả quickSearch (có dropdown và slot sdQuickSearchRight) và externalFilters",
   "expected_result": "chỉ có một hàng phía trên bảng chứa ô external filter, dropdown, ô từ khoá, cụm nút và slot phải theo đúng thứ tự; trong hàng chỉ có một phần tử role=\"search\"; Enter trong ô từ khoá vẫn áp dụng từ khoá như trước",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-008"
   ],
   "task_refs": []
  },
  {
   "id": "AC-011",
   "type": "acceptance-criterion",
   "statement": "Render bảng có thiết lập riêng đang dùng để nút thiết lập ở footer hiện indicator -> indicator của nút thiết lập có data-color=\"error\"; trong template sd-table không còn indicatorColor=\"primary\"",
   "behavior": "Render bảng có thiết lập riêng đang dùng để nút thiết lập ở footer hiện indicator",
   "expected_result": "indicator của nút thiết lập có data-color=\"error\"; trong template sd-table không còn indicatorColor=\"primary\"",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-009"
   ],
   "task_refs": []
  },
  {
   "id": "AC-012",
   "type": "acceptance-criterion",
   "statement": "Chạy các test lọc hiện có (Enter, tự áp dụng khi không manual, bỏ lọc gọi onClearFilter, lưu inlineExternal, autoId) -> tất cả pass mà không sửa kỳ vọng về giá trị lọc, thời điểm reload hay autoId, trừ test của nút Tuỳ chỉnh đã bỏ",
   "behavior": "Chạy các test lọc hiện có (Enter, tự áp dụng khi không manual, bỏ lọc gọi onClearFilter, lưu inlineExternal, autoId)",
   "expected_result": "tất cả pass mà không sửa kỳ vọng về giá trị lọc, thời điểm reload hay autoId, trừ test của nút Tuỳ chỉnh đã bỏ",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-010"
   ],
   "task_refs": []
  },
  {
   "id": "AC-013",
   "type": "acceptance-criterion",
   "statement": "So trên showcase (desktop) các trường hợp: hai filter, nhiều filter + applyOn \"search\", có quick search, container ≤ 550px, menu savedFilters mở khi chưa lọc và đang lọc, không bật savedFilters -> giao diện khớp các artboard trên canvas, gồm hai khung G2 \"Một nút kèm menu bộ lọc đã lưu\" và \"Khi không bật lưu bộ lọc, hoặc không có nút Tìm kiếm\": hàng gắn liền card bảng, khối nút cao 32px bo tròn hai đầu, icon outline, chấm đỏ ở phần Tìm kiếm, thùng rác đỏ",
   "behavior": "So trên showcase (desktop) các trường hợp: hai filter, nhiều filter + applyOn \"search\", có quick search, container ≤ 550px, menu savedFilters mở khi chưa lọc và đang lọc, không bật savedFilters",
   "expected_result": "giao diện khớp các artboard trên canvas, gồm hai khung G2 \"Một nút kèm menu bộ lọc đã lưu\" và \"Khi không bật lưu bộ lọc, hoặc không có nút Tìm kiếm\": hàng gắn liền card bảng, khối nút cao 32px bo tròn hai đầu, icon outline, chấm đỏ ở phần Tìm kiếm, thùng rác đỏ",
   "verification_kind": "manual",
   "blocking": true,
   "requirement_refs": [
    "R-001",
    "R-002",
    "R-003",
    "R-004",
    "R-015",
    "R-017"
   ],
   "task_refs": []
  },
  {
   "id": "AC-014",
   "type": "acceptance-criterion",
   "statement": "Chạy cổng kiểm tra của repo sau khi rollout -> full test v19 có --code-coverage pass, build v19 pass, npm run check:sync và npm run test:scripts pass, lint không có finding trên dòng thêm hoặc sửa; sd-table.md, sd-page-list.md, CHANGELOG.md và showcase đã cập nhật",
   "behavior": "Chạy cổng kiểm tra của repo sau khi rollout",
   "expected_result": "full test v19 có --code-coverage pass, build v19 pass, npm run check:sync và npm run test:scripts pass, lint không có finding trên dòng thêm hoặc sửa; sd-table.md, sd-page-list.md, CHANGELOG.md và showcase đã cập nhật",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-011"
   ],
   "task_refs": []
  },
  {
   "id": "AC-015",
   "type": "acceptance-criterion",
   "statement": "Render filter.mode \"query-bar\" với filter.applyOn \"search\", \"commit\", không đặt, và chỉ đặt qua SD_TABLE_CONFIGURATION -> \"search\": thanh dùng applyOn \"search\" và chờ nút Tìm kiếm như test manualFilter hiện có; \"commit\" hoặc không đặt: applyOn \"commit\"; cấu hình chung được áp khi option không đặt",
   "behavior": "Render filter.mode \"query-bar\" với filter.applyOn \"search\", \"commit\", không đặt, và chỉ đặt qua SD_TABLE_CONFIGURATION",
   "expected_result": "\"search\": thanh dùng applyOn \"search\" và chờ nút Tìm kiếm như test manualFilter hiện có; \"commit\" hoặc không đặt: applyOn \"commit\"; cấu hình chung được áp khi option không đặt",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-012"
   ],
   "task_refs": []
  },
  {
   "id": "AC-016",
   "type": "acceptance-criterion",
   "statement": "Mở bảng Thiết lập của pattern shell và màn danh sách order; chạy npm run pattern:docs -- --check -> có lựa chọn applyOn thay công tắc manualFilter, không còn công tắc thu gọn và số ô mỗi hàng; chọn \"search\" làm bảng order hiện nút Tìm kiếm; pattern:docs --check pass",
   "behavior": "Mở bảng Thiết lập của pattern shell và màn danh sách order; chạy npm run pattern:docs -- --check",
   "expected_result": "có lựa chọn applyOn thay công tắc manualFilter, không còn công tắc thu gọn và số ô mỗi hàng; chọn \"search\" làm bảng order hiện nút Tìm kiếm; pattern:docs --check pass",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-013"
   ],
   "task_refs": []
  },
  {
   "id": "AC-017",
   "type": "acceptance-criterion",
   "statement": "Đặt giá trị ở ô external filter, ô từ khoá quick search và một lọc dưới cột (bảng có một giá trị mặc định khác rỗng), rồi bấm Bỏ lọc; lặp lại với savedFilters bật -> mọi giá trị về mặc định, kể cả giá trị mặc định khác rỗng; onClearFilter được gọi một lần; dữ liệu đọc một lần; sau đó nút Bỏ lọc ẩn (hoặc mục Bỏ lọc bị khoá) dù giá trị mặc định khác rỗng",
   "behavior": "Đặt giá trị ở ô external filter, ô từ khoá quick search và một lọc dưới cột (bảng có một giá trị mặc định khác rỗng), rồi bấm Bỏ lọc; lặp lại với savedFilters bật",
   "expected_result": "mọi giá trị về mặc định, kể cả giá trị mặc định khác rỗng; onClearFilter được gọi một lần; dữ liệu đọc một lần; sau đó nút Bỏ lọc ẩn (hoặc mục Bỏ lọc bị khoá) dù giá trị mặc định khác rỗng",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-014"
   ],
   "task_refs": []
  },
  {
   "id": "AC-018",
   "type": "acceptance-criterion",
   "statement": "Render với savedFilters { key } và applyOn \"search\", \"commit\"; không đặt savedFilters; filter.mode \"query-bar\"; điện thoại; bảng không có externalFilters -> \"search\": nút mở menu ghép cạnh Tìm kiếm; \"commit\": một nút bookmark_border; aria-label \"Tuỳ chọn lọc\", aria-haspopup=\"menu\", aria-expanded đổi theo menu; các trường hợp còn lại không có nút mở menu; SD_TABLE_CONFIGURATION.filter không nhận savedFilters",
   "behavior": "Render với savedFilters { key } và applyOn \"search\", \"commit\"; không đặt savedFilters; filter.mode \"query-bar\"; điện thoại; bảng không có externalFilters",
   "expected_result": "\"search\": nút mở menu ghép cạnh Tìm kiếm; \"commit\": một nút bookmark_border; aria-label \"Tuỳ chọn lọc\", aria-haspopup=\"menu\", aria-expanded đổi theo menu; các trường hợp còn lại không có nút mở menu; SD_TABLE_CONFIGURATION.filter không nhận savedFilters",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-015"
   ],
   "task_refs": []
  },
  {
   "id": "AC-019",
   "type": "acceptance-criterion",
   "statement": "Nhập external filter (chữ, nhiều giá trị, khoảng ngày), từ khoá quick search, một lọc dưới cột có operator và xoá một ô có giá trị mặc định; lưu với một tên; bỏ lọc; tạo lại bảng cùng key; chọn bộ lọc vừa lưu -> hàng và filterRegister có lại đúng các giá trị đã lưu, ngày là Date, ô đã xoá vẫn trống; dữ liệu đọc đúng một lần với cả hai applyOn; trang về đầu; sắp xếp, cột và số dòng không đổi",
   "behavior": "Nhập external filter (chữ, nhiều giá trị, khoảng ngày), từ khoá quick search, một lọc dưới cột có operator và xoá một ô có giá trị mặc định; lưu với một tên; bỏ lọc; tạo lại bảng cùng key; chọn bộ lọc vừa lưu",
   "expected_result": "hàng và filterRegister có lại đúng các giá trị đã lưu, ngày là Date, ô đã xoá vẫn trống; dữ liệu đọc đúng một lần với cả hai applyOn; trang về đầu; sắp xếp, cột và số dòng không đổi",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-016",
    "R-017"
   ],
   "task_refs": []
  },
  {
   "id": "AC-020",
   "type": "acceptance-criterion",
   "statement": "Chọn bộ lọc đã lưu có một field bảng không còn và thiếu giá trị của một ô bắt buộc; lưu khi một ô custom có giá trị là object lạ; localStorage chứa JSON hỏng; localStorage báo lỗi khi ghi -> field lạ bị bỏ, ô bắt buộc giữ giá trị đang có; object lạ không được ghi; JSON hỏng hiện thông báo lỗi đọc trong menu và không làm hỏng bảng; ghi lỗi thì danh sách trở về như cũ và có toast lỗi",
   "behavior": "Chọn bộ lọc đã lưu có một field bảng không còn và thiếu giá trị của một ô bắt buộc; lưu khi một ô custom có giá trị là object lạ; localStorage chứa JSON hỏng; localStorage báo lỗi khi ghi",
   "expected_result": "field lạ bị bỏ, ô bắt buộc giữ giá trị đang có; object lạ không được ghi; JSON hỏng hiện thông báo lỗi đọc trong menu và không làm hỏng bảng; ghi lỗi thì danh sách trở về như cũ và có toast lỗi",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-016",
    "R-017"
   ],
   "task_refs": []
  },
  {
   "id": "AC-021",
   "type": "acceptance-criterion",
   "statement": "Mở menu bằng bàn phím và chuột: đi bằng mũi tên, Home, End, → tới thùng rác, Delete, Esc; xoá một bộ lọc rồi Hoàn tác; mở menu khi chưa có giá trị lọc -> thứ tự mục đúng R-017; tiêu điểm đi qua Bỏ lọc, các bộ lọc và Lưu bộ lọc hiện tại, bỏ qua mục bị khoá; Esc trả tiêu điểm về nút mở menu; Hoàn tác đưa bộ lọc về đúng vị trí cũ; chưa có giá trị lọc thì Lưu bị khoá",
   "behavior": "Mở menu bằng bàn phím và chuột: đi bằng mũi tên, Home, End, → tới thùng rác, Delete, Esc; xoá một bộ lọc rồi Hoàn tác; mở menu khi chưa có giá trị lọc",
   "expected_result": "thứ tự mục đúng R-017; tiêu điểm đi qua Bỏ lọc, các bộ lọc và Lưu bộ lọc hiện tại, bỏ qua mục bị khoá; Esc trả tiêu điểm về nút mở menu; Hoàn tác đưa bộ lọc về đúng vị trí cũ; chưa có giá trị lọc thì Lưu bị khoá",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-017"
   ],
   "task_refs": []
  },
  {
   "id": "AC-022",
   "type": "acceptance-criterion",
   "statement": "Chạy test hiện có của menu bộ lọc đã lưu trong sd-query-bar; đọc màu thùng rác khi dòng được rê chuột, ở bảng và ở sd-query-bar -> các test hành vi của sd-query-bar pass mà không sửa kỳ vọng; khoá localStorage của sd-query-bar không đổi; thùng rác có màu var(--sd-error) ở cả hai nơi",
   "behavior": "Chạy test hiện có của menu bộ lọc đã lưu trong sd-query-bar; đọc màu thùng rác khi dòng được rê chuột, ở bảng và ở sd-query-bar",
   "expected_result": "các test hành vi của sd-query-bar pass mà không sửa kỳ vọng; khoá localStorage của sd-query-bar không đổi; thùng rác có màu var(--sd-error) ở cả hai nơi",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-017"
   ],
   "task_refs": []
  },
  {
   "id": "AC-023",
   "type": "acceptance-criterion",
   "statement": "Render external filter với hidden: true, defaultShowing true/false, required và hidden: true; bật một ô ẩn ở Thiết lập › Bộ lọc -> chỉ ô hidden: true hoặc defaultShowing: false bị ẩn lúc đầu, ô required luôn hiện; bật ở Thiết lập thì ô hiện trên hàng và được nhớ; ẩn hết ô, không có nút Tìm kiếm và nút mở menu thì không có hàng",
   "behavior": "Render external filter với hidden: true, defaultShowing true/false, required và hidden: true; bật một ô ẩn ở Thiết lập › Bộ lọc",
   "expected_result": "chỉ ô hidden: true hoặc defaultShowing: false bị ẩn lúc đầu, ô required luôn hiện; bật ở Thiết lập thì ô hiện trên hàng và được nhớ; ẩn hết ô, không có nút Tìm kiếm và nút mở menu thì không có hàng",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-018"
   ],
   "task_refs": []
  },
  {
   "type": "assumption",
   "id": "A-001",
   "statement": "Giá trị \"đã áp dụng\" là bản sao sâu của externalFilter mỗi khi filterRegister phát giá trị; so sánh dùng cùng quy tắc rỗng như #filtered (mảng rỗng, chuỗi rỗng, null, undefined và khoảng ngày không from/to coi là trống).",
   "source": "inferred",
   "confidence": "high",
   "status": "proposed",
   "blocking": false,
   "evidence_refs": [
    "external-filter.component.ts#filtered"
   ],
   "consequence_if_wrong": "Chấm có thể hiện sai khi giá trị chỉ khác dạng biểu diễn trống",
   "validation_method": "AC-006",
   "owner": "implementer",
   "rationale": "externalFilter bị [(model)] sửa tại chỗ nên phải giữ bản sao riêng",
   "impacted_refs": [
    "R-004"
   ]
  },
  {
   "type": "assumption",
   "id": "A-002",
   "statement": "Container query (container-type: inline-size) đã dùng ở quick search nên dùng được cho hàng mới trên mọi trình duyệt Core UI hỗ trợ.",
   "source": "inferred",
   "confidence": "high",
   "status": "confirmed",
   "blocking": false,
   "evidence_refs": [
    "quick-search.component.scss"
   ],
   "consequence_if_wrong": "Ô không xếp dọc ở container hẹp",
   "validation_method": "AC-003",
   "owner": "implementer",
   "rationale": "Quick search đang dùng @container (max-width: 550px)",
   "impacted_refs": [
    "R-002",
    "R-008"
   ]
  },
  {
   "type": "assumption",
   "id": "A-003",
   "statement": "serializeTableQueryState và parseTableQueryState (đồng bộ bộ lọc lên URL) dùng lại được để ghi và đọc bộ lọc đã lưu, kể cả khi bảng không bật syncQueryParams.",
   "source": "inferred",
   "confidence": "high",
   "status": "proposed",
   "blocking": false,
   "evidence_refs": [
    "table-query-params.util.ts"
   ],
   "consequence_if_wrong": "Phải viết định dạng lưu riêng cho bảng",
   "validation_method": "AC-019 và AC-020",
   "owner": "implementer",
   "rationale": "Hai hàm đã giữ ngày, khoảng ngày, giá trị đã xoá và bỏ field lạ",
   "impacted_refs": [
    "R-016"
   ]
  },
  {
   "type": "assumption",
   "id": "A-004",
   "statement": "Menu bộ lọc đã lưu của sd-query-bar tách được thành phần nội bộ dùng chung (nhận danh sách và nội dung đầu menu, không biết định dạng giá trị) mà không đổi hành vi của sd-query-bar.",
   "source": "inferred",
   "confidence": "medium",
   "status": "proposed",
   "blocking": false,
   "evidence_refs": [
    "saved-filters-menu.component.ts"
   ],
   "consequence_if_wrong": "Phải có hai bản menu phải giữ giống nhau",
   "validation_method": "AC-021 và AC-022",
   "owner": "sdcorejs-architecture",
   "rationale": "Component hiện gộp nút, panel, lưu trữ và kiểu SdQuery; bảng đã phụ thuộc sd-query-bar nên chiều phụ thuộc không đổi",
   "impacted_refs": [
    "R-017"
   ]
  },
  {
   "id": "D-001",
   "type": "decision",
   "statement": "Là hàng đầu tiên trong card bảng, như hàng quick search; không dùng sd-section",
   "question": "External filter hiển thị ở đâu?",
   "selected_value": "Là hàng đầu tiên trong card bảng, như hàng quick search; không dùng sd-section",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng muốn filter dính vào bảng cho gọn",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-001",
    "AC-001"
   ],
   "task_refs": []
  },
  {
   "id": "D-002",
   "type": "decision",
   "statement": "Bỏ cả hai; tên \"Bộ lọc\" chỉ còn cho trình đọc màn hình",
   "question": "Giữ tiêu đề \"Bộ lọc\" và thu gọn/mở rộng không?",
   "selected_value": "Bỏ cả hai; tên \"Bộ lọc\" chỉ còn cho trình đọc màn hình",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Đã tiết kiệm diện tích nên không cần thu gọn; label nổi của ô đủ ngữ cảnh",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-001",
    "R-007",
    "AC-009"
   ],
   "task_refs": []
  },
  {
   "id": "D-004",
   "type": "decision",
   "statement": "sd-button light primary, icon search, chấm đỏ (indicator mặc định) khi có thay đổi chưa áp dụng",
   "question": "Nút Tìm kiếm (applyOn \"search\") trông thế nào?",
   "selected_value": "sd-button light primary, icon search, chấm đỏ (indicator mặc định) khi có thay đổi chưa áp dụng",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng chọn kính lúp, màu light và chấm báo thay đổi; chọn giữ màu đỏ",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-004",
    "AC-005",
    "AC-006"
   ],
   "task_refs": []
  },
  {
   "id": "D-005",
   "type": "decision",
   "statement": "Cố định 220px; container ≤ 550px xếp dọc 100%; bỏ phụ thuộc externalFilterPerRow",
   "question": "Độ rộng ô filter?",
   "selected_value": "Cố định 220px; container ≤ 550px xếp dọc 100%; bỏ phụ thuộc externalFilterPerRow",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng muốn bỏ phụ thuộc externalFilterPerRow",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-002",
    "R-007",
    "AC-003"
   ],
   "task_refs": []
  },
  {
   "id": "D-006",
   "type": "decision",
   "statement": "Gộp một hàng",
   "question": "Có quick search thì một hay hai hàng?",
   "selected_value": "Gộp một hàng",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng chọn phương án gọn nhất",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-008",
    "AC-010"
   ],
   "task_refs": []
  },
  {
   "id": "D-007",
   "type": "decision",
   "statement": "Không; trang tự dựng filter thì không khai báo externalFilters",
   "question": "Có giữ cách ẩn cả hàng filter không?",
   "selected_value": "Không; trang tự dựng filter thì không khai báo externalFilters",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Không có nhu cầu thật",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-001",
    "AC-002"
   ],
   "task_refs": []
  },
  {
   "id": "D-008",
   "type": "decision",
   "statement": "Bỏ hẳn, không có cờ ẩn/hiện thay thế cho từng nút",
   "question": "Xử lý hideExternalFilterToolbar thế nào?",
   "selected_value": "Bỏ hẳn, không có cờ ẩn/hiện thay thế cho từng nút",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng muốn bỏ cờ ẩn chung; sau khi gộp nút (D-015, D-016) không còn nút nào cần cờ riêng",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-006",
    "AC-008"
   ],
   "task_refs": []
  },
  {
   "id": "D-010",
   "type": "decision",
   "statement": "Mọi chấm dùng màu error mặc định, kể cả nút thiết lập ở footer",
   "question": "Màu chấm indicator trong sd-table?",
   "selected_value": "Mọi chấm dùng màu error mặc định, kể cả nút thiết lập ở footer",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng muốn thống nhất một màu đỏ",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-009",
    "AC-011"
   ],
   "task_refs": []
  },
  {
   "id": "D-011",
   "type": "decision",
   "statement": "Không; external filter vẫn nằm trong mobile filter bottom sheet",
   "question": "Điện thoại có đổi không?",
   "selected_value": "Không; external filter vẫn nằm trong mobile filter bottom sheet",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Thiết kế mới chỉ cho desktop",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-010",
    "AC-002"
   ],
   "task_refs": []
  },
  {
   "id": "D-012",
   "type": "decision",
   "statement": "Giữ trong type, @deprecated, không còn tác dụng",
   "question": "Các option thu gọn và externalFilterPerRow xử lý thế nào?",
   "selected_value": "Giữ trong type, @deprecated, không còn tác dụng",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Đã chốt trên canvas; tránh vỡ build của consumer",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-007",
    "AC-009"
   ],
   "task_refs": []
  },
  {
   "id": "D-013",
   "type": "decision",
   "statement": "Bỏ hẳn manualFilter; thay bằng filter.applyOn: \"commit\" | \"search\" (mặc định \"commit\") ở cấp filter",
   "question": "Giữ manualFilter không, và cờ thay thế đặt ở đâu?",
   "selected_value": "Bỏ hẳn manualFilter; thay bằng filter.applyOn: \"commit\" | \"search\" (mặc định \"commit\") ở cấp filter",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Chế độ áp dụng chi phối cả external filter và query bar nên thuộc cấp filter; tên và giá trị trùng applyOn sẵn có của sd-query-bar, đọc rõ hơn một boolean searchable dễ nhầm với quick search",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-005",
    "R-006",
    "R-013",
    "AC-007",
    "AC-008",
    "AC-016"
   ],
   "task_refs": []
  },
  {
   "id": "D-014",
   "type": "decision",
   "statement": "Truyền thẳng filter.applyOn xuống sd-query-bar",
   "question": "Query bar lấy chế độ áp dụng từ đâu khi bỏ manualFilter?",
   "selected_value": "Truyền thẳng filter.applyOn xuống sd-query-bar",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Một option cho cả hai giao diện lọc, cùng từ vựng với sd-query-bar; mặc định \"commit\" của bảng giữ hành vi hiện tại dù sd-query-bar đứng riêng mặc định \"search\"",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-012",
    "AC-015"
   ],
   "task_refs": []
  },
  {
   "id": "D-015",
   "type": "decision",
   "statement": "Hướng G2: một khối nút Tìm kiếm kèm menu Bỏ lọc / Bộ lọc đã lưu / Lưu bộ lọc hiện tại",
   "question": "Giảm số nút ở hàng lọc bằng cách nào?",
   "selected_value": "Hướng G2: một khối nút Tìm kiếm kèm menu Bỏ lọc / Bộ lọc đã lưu / Lưu bộ lọc hiện tại",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng thấy cụm ba nút quá nhiều, xem tám hướng trên canvas và chọn hướng G có thêm bộ lọc đã lưu",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-003",
    "R-015",
    "R-017",
    "AC-018"
   ],
   "task_refs": []
  },
  {
   "id": "D-016",
   "type": "decision",
   "statement": "Bỏ khỏi hàng lọc; bật/tắt ô ở modal Thiết lập, tab Bộ lọc",
   "question": "Nút Tuỳ chỉnh đặt ở đâu?",
   "selected_value": "Bỏ khỏi hàng lọc; bật/tắt ô ở modal Thiết lập, tab Bộ lọc",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng muốn đưa vào popup chung; tab Bộ lọc đã có sẵn công tắc cho từng ô",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-003",
    "R-018",
    "AC-004",
    "AC-023"
   ],
   "task_refs": []
  },
  {
   "id": "D-017",
   "type": "decision",
   "statement": "\"Bỏ lọc\" màu chữ thường; màu đỏ chỉ dùng cho thùng rác xoá bộ lọc đã lưu",
   "question": "Chữ và màu của mục bỏ lọc và nút xoá bộ lọc đã lưu?",
   "selected_value": "\"Bỏ lọc\" màu chữ thường; màu đỏ chỉ dùng cho thùng rác xoá bộ lọc đã lưu",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng chọn cách 2: \"Xoá bộ lọc\" cạnh danh sách đã lưu dễ hiểu thành xoá bộ lọc đã lưu; error trong Core UI dành cho thao tác xoá hẳn",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-014",
    "R-017",
    "AC-022"
   ],
   "task_refs": []
  },
  {
   "id": "D-018",
   "type": "decision",
   "statement": "Outline: dùng bộ mặc định của sd-icon, không đặt fontSet riêng",
   "question": "Kiểu icon?",
   "selected_value": "Outline: dùng bộ mặc định của sd-icon, không đặt fontSet riêng",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng yêu cầu icon outline; mặc định của sd-icon đã là material-icons-outlined",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-003",
    "AC-013"
   ],
   "task_refs": []
  },
  {
   "id": "D-019",
   "type": "decision",
   "statement": "Bỏ hẳn; Bỏ lọc tự hiện khi đang lọc",
   "question": "Giữ externalFilterActions { clearable, customizable } không?",
   "selected_value": "Bỏ hẳn; Bỏ lọc tự hiện khi đang lọc",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "customizable hết việc (D-016); clearable mặc định false để hàng không có nút thừa, nay nút chỉ hiện khi có gì để bỏ nên không cần cờ; option chưa phát hành nên bỏ không phá ai",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-005",
    "R-014",
    "AC-004",
    "AC-007"
   ],
   "task_refs": []
  },
  {
   "id": "D-020",
   "type": "decision",
   "statement": "filter.savedFilters: { key }, chỉ ở option của bảng",
   "question": "Option bật bộ lọc đã lưu đặt tên và ở đâu?",
   "selected_value": "filter.savedFilters: { key }, chỉ ở option của bảng",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Cùng tên và dạng với filter.queryBar.savedFilters đã có; key chung cho mọi bảng sẽ trộn danh sách",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": true,
    "category": "public-api-naming"
   },
   "downstream_refs": [
    "R-015",
    "AC-018"
   ],
   "task_refs": []
  },
  {
   "id": "D-021",
   "type": "decision",
   "statement": "Không; hai danh sách riêng, mỗi giao diện bật bằng option của nó",
   "question": "Danh sách đã lưu của hàng lọc và của query bar có chung không?",
   "selected_value": "Không; hai danh sách riêng, mỗi giao diện bật bằng option của nó",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Định dạng của query bar không chứa được ô custom và phần lớn ô ngày; chuyển qua lại sẽ mất giá trị",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-016",
    "AC-022"
   ],
   "task_refs": []
  },
  {
   "id": "D-022",
   "type": "decision",
   "statement": "Hiện sẵn; hidden: true mới ẩn; defaultShowing thành deprecated",
   "question": "Ô external filter hiện hay ẩn lúc đầu?",
   "selected_value": "Hiện sẵn; hidden: true mới ẩn; defaultShowing thành deprecated",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng chốt trong lúc thực thi bản 1 và yêu cầu tên trường theo nghĩa mặc định là hiện",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-018",
    "AC-023"
   ],
   "task_refs": []
  },
  {
   "id": "INV-001",
   "type": "invariant",
   "statement": "Giá trị lọc gửi đi, thời điểm reload (với option tương ứng: manualFilter: true cũ = applyOn \"search\" mới), cache, autoId và giao diện điện thoại/query-bar/card giữ nguyên; chỉ bố cục desktop của external filter và các option đã nêu thay đổi.",
   "protected_refs": [
    "R-010",
    "AC-002",
    "AC-012"
   ],
   "task_refs": [],
   "evidence_refs": []
  }
 ],
 "history": [
  {
   "revision": 1,
   "active": [
    {
     "id": "R-001",
     "type": "requirement"
    },
    {
     "id": "R-002",
     "type": "requirement"
    },
    {
     "id": "R-003",
     "type": "requirement"
    },
    {
     "id": "R-004",
     "type": "requirement"
    },
    {
     "id": "R-005",
     "type": "requirement"
    },
    {
     "id": "R-006",
     "type": "requirement"
    },
    {
     "id": "R-007",
     "type": "requirement"
    },
    {
     "id": "R-008",
     "type": "requirement"
    },
    {
     "id": "R-009",
     "type": "requirement"
    },
    {
     "id": "R-010",
     "type": "requirement"
    },
    {
     "id": "R-011",
     "type": "requirement"
    },
    {
     "id": "R-012",
     "type": "requirement"
    },
    {
     "id": "R-013",
     "type": "requirement"
    },
    {
     "id": "AC-001",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-002",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-003",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-004",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-005",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-006",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-007",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-008",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-009",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-010",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-011",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-012",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-013",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-014",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-015",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-016",
     "type": "acceptance-criterion"
    },
    {
     "id": "A-001",
     "type": "assumption"
    },
    {
     "id": "A-002",
     "type": "assumption"
    },
    {
     "id": "D-001",
     "type": "decision"
    },
    {
     "id": "D-002",
     "type": "decision"
    },
    {
     "id": "D-003",
     "type": "decision"
    },
    {
     "id": "D-004",
     "type": "decision"
    },
    {
     "id": "D-005",
     "type": "decision"
    },
    {
     "id": "D-006",
     "type": "decision"
    },
    {
     "id": "D-007",
     "type": "decision"
    },
    {
     "id": "D-008",
     "type": "decision"
    },
    {
     "id": "D-009",
     "type": "decision"
    },
    {
     "id": "D-010",
     "type": "decision"
    },
    {
     "id": "D-011",
     "type": "decision"
    },
    {
     "id": "D-012",
     "type": "decision"
    },
    {
     "id": "D-013",
     "type": "decision"
    },
    {
     "id": "D-014",
     "type": "decision"
    },
    {
     "id": "INV-001",
     "type": "invariant"
    }
   ],
   "tombstones": []
  },
  {
   "revision": 2,
   "active": [
    {
     "id": "R-001",
     "type": "requirement"
    },
    {
     "id": "R-002",
     "type": "requirement"
    },
    {
     "id": "R-003",
     "type": "requirement"
    },
    {
     "id": "R-004",
     "type": "requirement"
    },
    {
     "id": "R-005",
     "type": "requirement"
    },
    {
     "id": "R-006",
     "type": "requirement"
    },
    {
     "id": "R-007",
     "type": "requirement"
    },
    {
     "id": "R-008",
     "type": "requirement"
    },
    {
     "id": "R-009",
     "type": "requirement"
    },
    {
     "id": "R-010",
     "type": "requirement"
    },
    {
     "id": "R-011",
     "type": "requirement"
    },
    {
     "id": "R-012",
     "type": "requirement"
    },
    {
     "id": "R-013",
     "type": "requirement"
    },
    {
     "id": "R-014",
     "type": "requirement"
    },
    {
     "id": "R-015",
     "type": "requirement"
    },
    {
     "id": "R-016",
     "type": "requirement"
    },
    {
     "id": "R-017",
     "type": "requirement"
    },
    {
     "id": "R-018",
     "type": "requirement"
    },
    {
     "id": "AC-001",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-002",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-003",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-004",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-005",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-006",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-007",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-008",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-009",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-010",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-011",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-012",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-013",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-014",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-015",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-016",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-017",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-018",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-019",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-020",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-021",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-022",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-023",
     "type": "acceptance-criterion"
    },
    {
     "id": "A-001",
     "type": "assumption"
    },
    {
     "id": "A-002",
     "type": "assumption"
    },
    {
     "id": "A-003",
     "type": "assumption"
    },
    {
     "id": "A-004",
     "type": "assumption"
    },
    {
     "id": "D-001",
     "type": "decision"
    },
    {
     "id": "D-002",
     "type": "decision"
    },
    {
     "id": "D-004",
     "type": "decision"
    },
    {
     "id": "D-005",
     "type": "decision"
    },
    {
     "id": "D-006",
     "type": "decision"
    },
    {
     "id": "D-007",
     "type": "decision"
    },
    {
     "id": "D-008",
     "type": "decision"
    },
    {
     "id": "D-010",
     "type": "decision"
    },
    {
     "id": "D-011",
     "type": "decision"
    },
    {
     "id": "D-012",
     "type": "decision"
    },
    {
     "id": "D-013",
     "type": "decision"
    },
    {
     "id": "D-014",
     "type": "decision"
    },
    {
     "id": "D-015",
     "type": "decision"
    },
    {
     "id": "D-016",
     "type": "decision"
    },
    {
     "id": "D-017",
     "type": "decision"
    },
    {
     "id": "D-018",
     "type": "decision"
    },
    {
     "id": "D-019",
     "type": "decision"
    },
    {
     "id": "D-020",
     "type": "decision"
    },
    {
     "id": "D-021",
     "type": "decision"
    },
    {
     "id": "D-022",
     "type": "decision"
    },
    {
     "id": "INV-001",
     "type": "invariant"
    }
   ],
   "tombstones": [
    {
     "id": "D-003",
     "type": "decision",
     "retired_revision": 2,
     "reason": "Nút Xoá và Tuỳ chỉnh riêng ở hàng lọc không còn; thay bằng D-015, D-016, D-017"
    },
    {
     "id": "D-009",
     "type": "decision",
     "retired_revision": 2,
     "reason": "externalFilterActions bị bỏ trước khi phát hành; thay bằng D-019"
    }
   ]
  }
 ]
}
```

## Authority and review provenance

- Hội thoại 2026-12-15: tại cổng duyệt spec bản 2 (tóm tắt nêu rõ ba đề xuất D-019, D-020, D-021 được chốt khi duyệt), người dùng trả lời "Duyệt".
- Người dùng xem bản tóm tắt và link bản nháp; không xác nhận đã đọc toàn văn tài liệu (document_review_performed: false).
- Các vòng sửa trước khi duyệt: (1) đổi tên ba cờ sang hậu tố -able và bỏ hẳn manualFilter; (2) đưa chế độ lọc thủ công ra cấp filter thành filter.applyOn: 'commit' | 'search' dùng chung cho query bar; (3) externalFilterActions { clearable, customizable } mặc định false.
- Tự rà soát: decision coverage hợp lệ ở stage spec (future gap task/evidence chờ plan gán); architecture gate required với tín hiệu public-api-contract; một khối spec_context duy nhất, parse được và khớp số AC (16, 1 manual).

## Skill provenance

sdcorejs-spec (self-review attempt 1 / 3; authority: explicit-user-choice)
