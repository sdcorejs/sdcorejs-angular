---
acceptance_criteria_count: 16
approval_hash: "sha256:v1:9973ea5525567ae8f9f28f6f31e769adde37cfe4a646755936d153faa362ec4b"
approval_source: "explicit-user-choice"
approved_at: "2026-12-14T10:04:39.000Z"
approved_by: "user"
approved_spec_hash: "sha256:v1:9973ea5525567ae8f9f28f6f31e769adde37cfe4a646755936d153faa362ec4b"
artifact_id: "spec-sd-table-external-filter-row-r1"
artifact_kind: "spec"
change_control:
  change_reason: null
  revision: 1
  supersedes: null
change_ref: "sd-table-external-filter-row"
commit_policy: "with-change"
contract_id: "sd-table-external-filter-row"
description: "External filter của sd-table thành hàng đầu trong card bảng (không sd-section, không tiêu đề/thu gọn, ô 220px, gộp với quick search); externalFilterActions { clearable, customizable } mặc định false; filter.applyOn thay manualFilter cho cả query bar; bỏ hideExternalFilterToolbar; mọi indicator đỏ."
document_review_performed: false
execution_host_repository_id: "sdcorejs-workspace"
instruction_reference: "Hội thoại 2026-12-14: tại cổng duyệt spec (sau 3 lần sửa: tên cờ -able, bỏ manualFilter thay bằng filter.applyOn, externalFilterActions mặc định false), người dùng trả lời \"Duyệt\""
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
repository_relative_path: ".sdcorejs/specs/angular/2026-12-14-15-53-sd-table-external-filter-row.md"
requirement_id: "R-001"
schema_version: 1
sourceDraftPath: ".sdcorejs/docs/angular/2026-12-14-15-53-sd-table-external-filter-row-spec.md"
source_plan: "none"
source_revision: "96672aaa2335a93602524d1371a243b5c0fd4cdc"
source_spec: "none"
stack_profile: "core-ui-angular"
status: "approved"
supersedes: null
target_root_kind: "target-project"
track: "angular"
---
# sd-table: external filter gắn vào card bảng (Core UI) - Approved Spec

> Bản chụp bất biến, lập sau khi người dùng duyệt tường minh (explicit-user-choice). Người dùng duyệt dựa trên bản tóm tắt và các thay đổi đã trao đổi ở cổng duyệt; không xác nhận đã đọc toàn văn. Không sửa trực tiếp; thay đổi thì tạo revision mới qua `sdcorejs-spec`.

## Approved contract

# Spec - sd-table: external filter gắn vào card bảng (Core UI) - 2026-12-14 15:53

`draft` · revision 1 · 16 AC (1 manual) · architecture required · track `angular`

> [!WARNING]
> Breaking cho consumer: `filter.hideExternalFilterToolbar` và `filter.manualFilter` bị bỏ khỏi type (D-008, D-013). Consumer đang dùng phải chuyển sang `filter.externalFilterActions` (`clearable`, `customizable`, mặc định `false`) và `filter.applyOn`; mọi bảng không đặt gì sẽ không còn hai nút Xoá bộ lọc và Tuỳ chỉnh; CHANGELOG cần mục BREAKING kèm hướng dẫn.

> [!IMPORTANT]
> Kiến trúc: **required** (tín hiệu `public-api-contract`). Sau khi duyệt spec, bước tiếp là `sdcorejs-architecture` rồi mới tới plan.
>
> Lần sửa 4: `externalFilterActions` chỉ còn `clearable` / `customizable`, mặc định `false` (D-009); bỏ hẳn `manualFilter`, thay bằng `filter.applyOn: 'commit' | 'search'` ở cấp filter, dùng chung cho external filter và query bar (D-013, D-014); pattern shell nằm trong phạm vi (R-013).

**Summary**

- **Goal:** External filter trên desktop thành hàng đầu tiên của card bảng, gọn như quick search, không tiêu đề và không thu gọn.
- **Scope:** `components/table` (external-filter, quick-search, table, query-bar wiring, model, configuration, layout token, i18n, docs) cùng consumer nội bộ `entity-picker`, `generic-list`, `sd-page-list`, pattern shell và showcase.
- **Files:** 0 tạo mới, khoảng 33 sửa ở v19 (chưa tính v20–v22 do sync sinh ra).
- **Acceptance:** 16 tiêu chí, 1 kiểm tra thủ công.
- **Non-goals:** điện thoại, chế độ card, giao diện query-bar (chỉ đổi nguồn cờ applyOn), filter dưới cột, xoá hẳn option deprecated.
- **Risks:** breaking `hideExternalFilterToolbar` và `manualFilter`; mặc định không còn nút Xoá bộ lọc/Tuỳ chỉnh; gộp hàng với quick search; sd-page-list mất thu gọn khi màn thấp.

Thiết kế tham chiếu: canvas "sd-table · External filter gắn vào table" (https://claude.ai/code/artifact/3fca165e-5450-4d71-ad5a-7a573035ddcb).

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
    "rationale": "Đổi public API của sd-table: bỏ filter.hideExternalFilterToolbar (breaking), thêm filter.externalFilterActions ở option và SD_TABLE_CONFIGURATION, deprecate collapsible/externalFilterCollapsed/externalFilterPerRow và SdTableLayout.externalFilterCollapsed; entity-picker, generic-list và sd-page-list là consumer nội bộ phải chuyển theo.",
    "blockers": [],
    "blocker_messages": []
  },
  "contract_id": "sd-table-external-filter-row",
  "requirement_id": "R-001",
  "approved_spec_path": "",
  "approved_spec_hash": "",
  "supersedes": null,
  "target_root": "sdcorejs-angular",
  "target_root_kind": "target-project",
  "owner_repository_id": "sdcorejs-angular",
  "owner_repository_role": "library",
  "owner_module_id": "components/table",
  "execution_host_repository_id": "sdcorejs-workspace",
  "track": "angular",
  "stack_profile": "core-ui-angular",
  "profile_confidence": "high",
  "source_requirement_context": "Hội thoại 2026-12-14: canvas \"sd-table · External filter gắn vào table\" và các lựa chọn của người dùng (gộp 1 hàng, ô 220px, nút icon, không ẩn cả hàng, nút Tìm kiếm light + kính lúp + chấm đỏ, mọi chấm đỏ, bỏ hideExternalFilterToolbar và manualFilter, externalFilterActions { clearable, customizable }, filter.applyOn dùng chung cho query bar); người dùng yêu cầu \"lên spec\", rồi \"Cần sửa\" (tên cờ boolean, bỏ manualFilter), rồi yêu cầu review vị trí cờ lọc thủ công và chọn filter.applyOn.",
  "acceptance_criteria_count": 16,
  "manual_criteria_count": 1,
  "non_goals": [
    "Giao diện điện thoại, chế độ card, giao diện filter.mode \"query-bar\" (chỉ đổi nguồn applyOn)",
    "Filter dưới cột",
    "Xoá hẳn các option deprecated"
  ],
  "risks": [
    "Breaking do bỏ hideExternalFilterToolbar và manualFilter",
    "Gộp hàng với quick search làm hai component phụ thuộc bố cục của nhau",
    "Mất thu gọn ở sd-page-list màn thấp"
  ],
  "assumptions": [
    "A-001",
    "A-002"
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
    "revision": 1,
    "supersedes": null,
    "change_reason": null
  },
  "goal_backward_review": {
    "schema_version": 1,
    "mode": "sdcorejs-plan:goal-backward",
    "stage": "spec",
    "future_gaps": "task_refs và evidence_refs của R/AC/D/INV chờ plan gán (31 mục)"
  }
}
```

## Problem & Goals

Hiện external filter của `sd-table` nằm trong một `sd-section` riêng phía trên bảng (`table.component.html` render `<external-filter class="mb-16">` ngoài `.sd-table-surface`). Section có header cao 48px với icon, tiêu đề "Bộ lọc", nút Xoá bộ lọc, nút Tuỳ chỉnh và nút thu gọn; thân dùng lưới bootstrap `col-md-3 col-sm-6 col-lg-2/3` với đệm 16px 8px; nút "Tìm kiếm" của `manualFilter` chiếm một dòng riêng. Kết quả là hai card tách nhau, tốn khoảng 73px chiều cao, và tiêu đề lẫn thu gọn trở nên thừa.

Mục tiêu:
- Filter là một phần của card bảng, giống hàng quick search đang có.
- Bỏ tiêu đề và thu gọn; cụm nút gọn ở cuối hàng; nút Tìm kiếm thành icon button có chấm báo thay đổi chưa áp dụng.
- Cho phép bật/tắt từng nút bằng cờ boolean rõ nghĩa, thay cho `hideExternalFilterToolbar` và `manualFilter`.
- Không đổi hành vi lọc, dữ liệu gửi đi hay giao diện điện thoại.

## Requirements

- **R-001** - Trên desktop (không phải BrowserUtilities.isMobile(), không ở chế độ card, không ở filter.mode "query-bar", filter không disabled, có externalFilters), external filter là hàng đầu tiên bên trong card bảng (.sd-table-surface): không dùng sd-section, không có tiêu đề "Bộ lọc", không có nút thu gọn/mở rộng, không margin-bottom 16px tách khỏi bảng; nền var(--sd-table-bg), đệm 12px 16px, không viền ngăn với header bảng; hàng là landmark role="search" có aria-label từ khoá core.component.table.filter.
- **R-002** - Ô filter rộng cố định 220px, tự xuống dòng (khoảng cách 16px dọc, 12px ngang), bỏ lưới col-md-3/col-sm-6/col-lg-2/col-lg-3. Khi container của hàng ≤ 550px, ô xếp dọc và rộng 100%, cụm nút xuống dưới cùng và căn phải.
- **R-003** - Cụm nút nằm cuối hàng (margin-left: auto), luôn bám hàng đầu tiên khi ô xuống dòng, theo thứ tự Xoá bộ lọc → Tuỳ chỉnh → Tìm kiếm. Xoá bộ lọc là sd-button type text chỉ có icon cleaning_services, tooltip core.component.table.clear-selection, bị khoá khi chưa có giá trị lọc. Tuỳ chỉnh là sd-button type text chỉ có icon settings, tooltip core.component.table.customize, menu sd-button-item [checked] bật/tắt từng filter; filter bắt buộc bị khoá.
- **R-004** - Khi filter.applyOn là "search", nút Tìm kiếm là sd-button type light, color primary, chỉ có icon search, tooltip và aria-label core.component.table.search; bị khoá khi form không hợp lệ; bấm thì áp dụng giá trị như onSubmit hiện tại. Nút có [indicator]="true" (màu mặc định error) khi giá trị đang nhập khác giá trị đã áp dụng gần nhất, kèm indicatorLabel từ một khoá i18n mới ("Có thay đổi chưa áp dụng"); chấm tắt sau khi áp dụng hoặc xoá bộ lọc.
- **R-005** - Thêm hai option ở cấp filter, cả ở option của bảng và SD_TABLE_CONFIGURATION.filter (option thắng; externalFilterActions gộp theo từng field): (1) filter.externalFilterActions?: { clearable?: boolean; customizable?: boolean }, mặc định false / false (không đặt thì không có hai nút; bật từng nút bằng true), ẩn/hiện nút Xoá bộ lọc và nút Tuỳ chỉnh; (2) filter.applyOn?: "commit" | "search", mặc định "commit". "commit": chọn giá trị là áp dụng ngay, không có nút Tìm kiếm. "search" (thay manualFilter): hiện nút Tìm kiếm, chọn giá trị chưa áp dụng, chỉ áp dụng khi bấm nút hoặc Enter.
- **R-006** - Bỏ hẳn hideExternalFilterToolbar và manualFilter khỏi SdTableOptionFilter và SD_TABLE_CONFIGURATION.filter (breaking). entity-picker và generic-list chỉ cần bỏ hideExternalFilterToolbar vì mặc định đã không có hai nút. Hướng dẫn chuyển đổi: hideExternalFilterToolbar: true → bỏ dòng này; bảng trước đây có hai nút (không đặt hoặc hideExternalFilterToolbar: false) muốn giữ thì đặt externalFilterActions: { clearable: true, customizable: true } (hoặc đặt một lần trong SD_TABLE_CONFIGURATION.filter); manualFilter: true → applyOn: "search".
- **R-007** - collapsible, externalFilterCollapsed, externalFilterPerRow (cả trong SD_TABLE_CONFIGURATION.filter), SdTableLayout.externalFilterCollapsed và sd-page-list externalFilterCollapsed giữ trong type, đánh dấu @deprecated và không còn tác dụng; SdTableLayout.externalFilterCollapsed thành optional. Input nội bộ collapsedByDefault của external-filter và externalFilterCollapsedByDefault của table bị bỏ.
- **R-008** - Khi bảng có cả quick search và external filter (cùng điều kiện R-001), tất cả nằm trong một hàng duy nhất theo thứ tự: ô external filter, dropdown của quick search, ô từ khoá, cụm nút, đường ngăn 1px, slot sdQuickSearchRight. Hàng có đúng một landmark role="search". Ở container ≤ 550px, hàng xếp dọc như quick search hiện tại.
- **R-009** - Mọi indicator dạng chấm trong sd-table dùng màu mặc định error: nút thiết lập ở footer bỏ indicatorColor="primary"; tài liệu mô tả chấm đỏ.
- **R-010** - Không đổi: giá trị và thời điểm áp dụng qua filterRegister, cache, pagingReq, Enter để áp dụng ô chữ, tự áp dụng khi chọn giá trị khi applyOn là "commit", clearFilter gọi filter.onClearFilter, lưu inlineExternal; autoId của các nút (<base>-external-clear, -setting, -setting-<field>, -submit) và của từng ô; giao diện điện thoại (bottom sheet mobile filter), chế độ card và filter.mode "query-bar".
- **R-011** - Theo quy trình repo: sửa ở versions/v19 rồi rollout bằng npm run sync; cập nhật sd-table.md, sd-page-list.md, CHANGELOG.md mục [Unreleased] (Changed/Removed BREAKING có hướng dẫn chuyển đổi, Added, Changed, Deprecated), khoá i18n mới cho mọi locale, ví dụ showcase; full test v19 có coverage, build v19, check:sync và test:scripts pass; lint không có finding trên dòng thêm hoặc sửa.
- **R-012** - filter.mode "query-bar" truyền filter.applyOn (đã gộp với SD_TABLE_CONFIGURATION, mặc định "commit") thẳng xuống applyOn của sd-query-bar thay cho manualFilter; hành vi của thanh trong từng chế độ giữ nguyên.
- **R-013** - Pattern shell và showcase theo API mới: bảng Thiết lập của pattern thay công tắc manualFilter bằng lựa chọn applyOn ("commit"/"search") và bỏ các công tắc không còn tác dụng (thu gọn external filter, số ô mỗi hàng); màn danh sách order truyền applyOn; ví dụ query-bar và external filter của showcase dùng applyOn; chạy npm run pattern:docs để sinh lại source pattern.

Nguồn của mọi yêu cầu: người dùng (canvas và các câu trả lời trong hội thoại 2026-12-14, gồm lần sửa 2). Chủ: `components/table`.

## Decisions

- **D-001** - External filter hiển thị ở đâu? **Là hàng đầu tiên trong card bảng, như hàng quick search; không dùng sd-section.** Lý do: Người dùng muốn filter dính vào bảng cho gọn.
- **D-002** - Giữ tiêu đề "Bộ lọc" và thu gọn/mở rộng không? **Bỏ cả hai; tên "Bộ lọc" chỉ còn cho trình đọc màn hình.** Lý do: Đã tiết kiệm diện tích nên không cần thu gọn; label nổi của ô đủ ngữ cảnh.
- **D-003** - Nút Xoá bộ lọc hiển thị thế nào? **Chỉ icon cleaning_services + tooltip, như Tuỳ chỉnh dùng icon settings.** Lý do: Người dùng chọn phương án gọn.
- **D-004** - Nút Tìm kiếm (applyOn "search") trông thế nào? **sd-button light primary, icon search, chấm đỏ (indicator mặc định) khi có thay đổi chưa áp dụng.** Lý do: Người dùng chọn kính lúp, màu light và chấm báo thay đổi; chọn giữ màu đỏ.
- **D-005** - Độ rộng ô filter? **Cố định 220px; container ≤ 550px xếp dọc 100%; bỏ phụ thuộc externalFilterPerRow.** Lý do: Người dùng muốn bỏ phụ thuộc externalFilterPerRow.
- **D-006** - Có quick search thì một hay hai hàng? **Gộp một hàng.** Lý do: Người dùng chọn phương án gọn nhất.
- **D-007** - Có giữ cách ẩn cả hàng filter không? **Không; trang tự dựng filter thì không khai báo externalFilters.** Lý do: Không có nhu cầu thật.
- **D-008** - Xử lý hideExternalFilterToolbar thế nào? **Bỏ hẳn; thêm cờ riêng cho nút clear, nút thiết lập và nút tìm kiếm.** Lý do: Người dùng muốn bật/tắt từng nút thay cho một cờ ẩn chung.
- **D-009** - Ba cờ đặt tên và nhóm thế nào? **filter.externalFilterActions: { clearable?, customizable? }, mặc định false / false (bật khi cần), có ở SD_TABLE_CONFIGURATION.filter và gộp theo field.** Lý do: Người dùng muốn tên thể hiện boolean; hậu tố -able khớp clearable, collapsible, sortable, modeSelectable đang có trong repo; nút Tìm kiếm không cần cờ riêng vì đi theo applyOn (D-013); mặc định false theo yêu cầu người dùng, hàng filter mặc định chỉ có ô.
- **D-010** - Màu chấm indicator trong sd-table? **Mọi chấm dùng màu error mặc định, kể cả nút thiết lập ở footer.** Lý do: Người dùng muốn thống nhất một màu đỏ.
- **D-011** - Điện thoại có đổi không? **Không; external filter vẫn nằm trong mobile filter bottom sheet.** Lý do: Thiết kế mới chỉ cho desktop.
- **D-012** - Các option thu gọn và externalFilterPerRow xử lý thế nào? **Giữ trong type, @deprecated, không còn tác dụng.** Lý do: Đã chốt trên canvas; tránh vỡ build của consumer.
- **D-013** - Giữ manualFilter không, và cờ thay thế đặt ở đâu? **Bỏ hẳn manualFilter; thay bằng filter.applyOn: "commit" | "search" (mặc định "commit") ở cấp filter, không nằm trong externalFilterActions.** Lý do: Chế độ áp dụng chi phối cả external filter và query bar nên thuộc cấp filter; tên và giá trị trùng applyOn sẵn có của sd-query-bar, đọc rõ hơn một boolean searchable dễ nhầm với quick search.
- **D-014** - Query bar lấy chế độ áp dụng từ đâu khi bỏ manualFilter? **Truyền thẳng filter.applyOn xuống sd-query-bar.** Lý do: Một option cho cả hai giao diện lọc, cùng từ vựng với sd-query-bar; mặc định "commit" của bảng giữ hành vi hiện tại dù sd-query-bar đứng riêng mặc định "search".

## Assumptions

- **A-001** - Giá trị "đã áp dụng" là bản sao sâu của externalFilter mỗi khi filterRegister phát giá trị; so sánh dùng cùng quy tắc rỗng như #filtered (mảng rỗng, chuỗi rỗng, null, undefined và khoảng ngày không from/to coi là trống). Nguồn: inferred; trạng thái: proposed; không chặn. Nếu sai: Chấm có thể hiện sai khi giá trị chỉ khác dạng biểu diễn trống. Kiểm chứng: AC-006.
- **A-002** - Container query (container-type: inline-size) đã dùng ở quick search nên dùng được cho hàng mới trên mọi trình duyệt Core UI hỗ trợ. Nguồn: inferred; trạng thái: confirmed; không chặn. Nếu sai: Ô không xếp dọc ở container hẹp. Kiểm chứng: AC-003.

## Invariants

- **INV-001** - Giá trị lọc gửi đi, thời điểm reload, cache, autoId và giao diện điện thoại/query-bar/card giữ nguyên; chỉ bố cục desktop của external filter và các option đã nêu thay đổi.

## Architecture gate classification

- Status: required.
- Signals: `public-api-contract`.
- Rationale: Đổi public API của sd-table: bỏ filter.hideExternalFilterToolbar (breaking), thêm filter.externalFilterActions ở option và SD_TABLE_CONFIGURATION, deprecate collapsible/externalFilterCollapsed/externalFilterPerRow và SdTableLayout.externalFilterCollapsed; entity-picker, generic-list và sd-page-list là consumer nội bộ phải chuyển theo.

## Non-goals

- Không đổi mobile filter (bottom sheet, chip "Bộ lọc"), chế độ card và giao diện `filter.mode: 'query-bar'`; query bar chỉ đổi nguồn của `applyOn` (R-012).
- Không đổi filter dưới cột (inline/column filter) hay modal Thiết lập.
- Không thêm loại external filter mới, không đổi `SdTableExternalFilter`.
- Không xoá hẳn `collapsible`, `externalFilterCollapsed`, `externalFilterPerRow`, `SdTableLayout.externalFilterCollapsed` ở release này.
- Không đổi `sd-section`, `sd-button` hay `sd-search-field`.

## Architecture

**Vị trí.** `<external-filter>` chuyển vào trong `.sd-table-surface`, trước vùng bảng và cùng nhánh với `sd-table-quick-search`; điều kiện render giữ như hiện tại (không query-bar, không card, filter không disabled, có externalFilters) và `isMobileOrTablet` vẫn ẩn nó trên điện thoại. Host bỏ `mb-16`; nền `var(--sd-table-bg)`, đệm 12px 16px, `--sd-control-label-bg` theo nền bảng như quick search, `container-type: inline-size`.

**Bố cục hàng.** Một flex row: vùng ô (flex-wrap, gap 16px 12px, mỗi ô `flex: 0 0 220px`) và cụm nút (`margin-left: auto`, `align-self: flex-start`). `@container (max-width: 550px)`: hàng thành cột, ô `flex: 1 1 100%`, cụm nút căn phải ở cuối. Ô vẫn là các control `size="sm"` `appearance="outline"` như hiện tại.

**Gộp với quick search (D-006).** Khi có cả hai, chỉ render một hàng. Hướng mặc định để architecture xác nhận: `sd-table-quick-search` nhận nội dung đầu hàng (các ô external filter) và cụm nút qua template input/content projection, giữ một `role="search"` cho cả hàng; khi không có quick search, external-filter tự render hàng của nó. Hai component dùng chung quy tắc bố cục (220px, ≤550px) qua một mixin SCSS nội bộ.

**Cụm nút.** `sd-button` mặc định size sm (32px, tròn theo Material 3). Xoá bộ lọc và Tuỳ chỉnh là `type="text"` chỉ có `prefixIcon` và `tooltip` (aria-label sinh từ tooltip). Tìm kiếm (chỉ khi `applyOn: 'search'`) là `type="light" color="primary" prefixIcon="search"` với `[indicator]="dirty()"` và `[indicatorLabel]` từ khoá i18n mới. Hiển thị từng nút theo `externalFilterActions` đã gộp (option thắng cấu hình chung theo field), resolve một lần trong `table.component.ts` như các field filter khác.

**Trạng thái thay đổi (A-001).** external-filter giữ `applied` là bản sao sâu của `externalFilter` mỗi khi `filterRegister.value` phát; `dirty` là computed so sánh giá trị đang nhập (đọc lại khi `form.valueChanges` phát, vì object bị sửa tại chỗ) với `applied`, coi các dạng trống là bằng nhau.

**API công khai.**
- Thêm `SdTableOptionFilter.externalFilterActions?: SdTableExternalFilterActions` và cùng field trong `SD_TABLE_CONFIGURATION.filter`; export interface mới từ entry `@sdcorejs/angular/components/table`.
- Bỏ `hideExternalFilterToolbar` và `manualFilter` khỏi hai nơi trên. `onFilter` của external-filter và `applyOn` của query bar đọc `filter.applyOn` đã gộp thay cho `manualFilter`.
- `@deprecated` (không tác dụng): `collapsible`, `externalFilterCollapsed`, `externalFilterPerRow`, `SdTableLayout.externalFilterCollapsed` (thành optional), `SdPageList.externalFilterCollapsed`.
- Đối chiếu naming (AGENTS.md): object nhóm như `filter.queryBar`; cờ boolean hậu tố `-able` như `clearable` (sd-input/sd-search-field), `collapsible`, `sortable`, `modeSelectable`; `externalFilterActions` mặc định `false` (D-009, đổi hành vi hiện tại có chủ đích). Chế độ áp dụng là `filter.applyOn`, cùng tên và giá trị với `SdQueryBarOption.applyOn` (`'search' | 'commit'`); khác duy nhất là mặc định của bảng là `'commit'` để giữ hành vi hiện tại, docs ghi rõ.

## Stack profile and technology assumptions

- Track: angular
- Stack profile: core-ui-angular
- Profile evidence: `versions/v19/projects/sdcorejs-angular/components/table`, `AGENTS.md` (v19 là nguồn, v20–v22 dẫn xuất), standalone components + signals, Karma/Jasmine.
- Technology assumptions: container query (A-002); `sd-button` đã có `indicator`/`indicatorLabel`; không thêm dependency.

## File structure

Đường dẫn tính từ `versions/v19/projects/sdcorejs-angular/` (v20–v22 cập nhật bằng `npm run sync`):

- `components/table/src/components/filter/external-filter/external-filter.component.html` - sửa: bỏ sd-section, hàng mới, cụm nút, nút Tìm kiếm + indicator.
- `components/table/src/components/filter/external-filter/external-filter.component.ts` - sửa: bỏ collapse/col/collapsedByDefault, thêm actions đã resolve, applied/dirty.
- `components/table/src/components/filter/external-filter/external-filter.component.scss` - sửa: bố cục hàng, 220px, @container.
- `components/table/src/components/filter/external-filter/external-filter.component.spec.ts` - sửa: thay test sd-section/collapsible bằng test hàng, nút, cờ, chấm.
- `components/table/src/components/filter/quick-search/quick-search.component.{html,ts,scss}` - sửa: nhận nội dung đầu hàng và cụm nút khi gộp.
- `components/table/src/table.component.html` - sửa: chuyển external-filter vào .sd-table-surface, gộp với quick search, bỏ indicatorColor="primary".
- `components/table/src/table.component.ts` - sửa: resolve externalFilterActions, applyOn của query bar theo filter.applyOn, bỏ hideExternalFilterToolbar, manualFilter và externalFilterCollapsedByDefault.
- `components/table/src/table.component.query-bar.spec.ts`, `table.component.initial-read.spec.ts`, `configurations/table.configuration.spec.ts` - sửa: manualFilter → applyOn.
- `components/table/src/table.component.fill.spec.ts` và spec bảng liên quan - sửa: bỏ test thu gọn, thêm test gộp hàng và indicator.
- `components/table/src/services/table-filter/table-filter.model.ts` - sửa: thêm SdTableExternalFilterActions, bỏ hideExternalFilterToolbar, @deprecated.
- `components/table/src/configurations/table.configuration.ts`, `table-layout.ts` - sửa.
- `components/table/index.ts` (hoặc barrel tương ứng) - sửa: export interface mới.
- `components/table/sd-table.md` - sửa: Filter option, external filter, toolbar, settings indicator, query-bar ignored list.
- `i18n/src/{en,vi,ja,ko,zh}.ts` - sửa: khoá nhãn "Có thay đổi chưa áp dụng".
- `forms/entity-picker/src/entity-picker.component.ts` (+ spec nếu có) - sửa: externalFilterActions.
- `modules/generic/src/pages/list/generic-list.page.ts`, `generic-list.page.spec.ts` - sửa.
- `modules/layout/components/page-list/page-list.component.ts`, `page-list.component.spec.ts`, `sd-page-list.md` - sửa: deprecated, bỏ mô tả thu gọn.
- `modules/pattern/core/pattern-shell/settings/pattern-settings.store.ts`, `settings-button.component.ts`, `modules/pattern/features/order/pages/list/list.component.ts` - sửa; `pattern-source.generated.ts` và docs pattern - sinh lại bằng `npm run pattern:docs`.
- Root: `CHANGELOG.md` - sửa; `showcase/src/app/pages/components/table/table-demo.component.ts`, `examples/table-query-bar.example.{ts,html}` - sửa (bỏ externalFilterPerRow và manualFilter, dùng externalFilterActions).

## Acceptance criteria

| ID | Criterion | Verification |
|---|---|---|
| AC-001 | Render sd-table desktop có externalFilters → external-filter nằm bên trong .sd-table-surface trước vùng bảng; không có phần tử sd-section, không có chữ "Bộ lọc" hiển thị, không có nút thu gọn; hàng có role="search" và aria-label "Bộ lọc"; host không còn class mb-16 | automated |
| AC-002 | Render lần lượt với filter.disabled, không có externalFilters, filter.mode "query-bar", chế độ card và BrowserUtilities.isMobile() = true → hàng external filter không xuất hiện trong mọi trường hợp; mobile filter và query bar vẫn render như trước | automated |
| AC-003 | Đo bề rộng ô filter khi container rộng 1200px rồi 500px → ở 1200px mỗi ô rộng 220px và xuống dòng khi hết chỗ; ở 500px mỗi ô rộng bằng vùng nội dung của hàng và cụm nút nằm dưới cùng, căn phải | automated |
| AC-004 | Render với externalFilterActions { clearable: true, customizable: true } và applyOn "search", giá trị lọc rỗng rồi có giá trị; mở menu Tuỳ chỉnh và bấm một filter không bắt buộc và một filter bắt buộc → thứ tự nút là clear → setting → submit; clear bị khoá khi rỗng và mở khi có giá trị; menu đổi inlineExternal của filter không bắt buộc, mục bắt buộc bị khoá và không đổi | automated |
| AC-005 | Render với filter.applyOn: "search", để một filter bắt buộc trống rồi điền và bấm Tìm kiếm → nút Tìm kiếm có type light, color primary, icon search, aria-label "Tìm kiếm"; bị khoá khi form không hợp lệ; sau khi điền, bấm làm filterRegister nhận externalFilter mới đúng một lần | automated |
| AC-006 | Với filter.applyOn: "search", đổi một giá trị mà không bấm Tìm kiếm; sau đó bấm Tìm kiếm; đổi lại rồi bấm Xoá bộ lọc → sau khi đổi, nút có indicator dạng chấm màu error và aria-describedby trỏ tới nhãn "Có thay đổi chưa áp dụng"; sau khi áp dụng chấm biến mất; đổi giá trị về đúng giá trị đã áp dụng cũng làm chấm biến mất; sau khi xoá bộ lọc chấm biến mất | automated |
| AC-007 | Render với các tổ hợp externalFilterActions, applyOn và cùng các field trong SD_TABLE_CONFIGURATION.filter; chọn một giá trị select với applyOn "commit" và "search" → không đặt gì: không có clear, setting hay submit và chọn giá trị là reload ngay; clearable/customizable true hiện đúng nút đó; applyOn "search" hiện submit, chọn giá trị không reload cho tới khi bấm submit hoặc Enter; giá trị của option thắng cấu hình chung (externalFilterActions theo từng field) | automated |
| AC-008 | Biên dịch thư viện và chạy test của entity-picker, generic-list → SdTableOptionFilter và SD_TABLE_CONFIGURATION.filter không còn hideExternalFilterToolbar và manualFilter; entity-picker và generic-list không còn truyền hideExternalFilterToolbar, không đặt externalFilterActions, và hàng filter của chúng không có nút clear và setting | automated |
| AC-009 | Render với collapsible: false, externalFilterCollapsed: true, externalFilterPerRow: 4, và trong sd-page-list khi compact() là true → hàng filter luôn hiện đủ ô, không có trạng thái thu gọn, ô vẫn rộng 220px; các option còn trong type với JSDoc @deprecated và build không lỗi | automated |
| AC-010 | Render bảng có cả quickSearch (có dropdown và slot sdQuickSearchRight) và externalFilters → chỉ có một hàng phía trên bảng chứa ô external filter, dropdown, ô từ khoá, cụm nút và slot phải theo đúng thứ tự; trong hàng chỉ có một phần tử role="search"; Enter trong ô từ khoá vẫn áp dụng từ khoá như trước | automated |
| AC-011 | Render bảng có thiết lập riêng đang dùng để nút thiết lập ở footer hiện indicator → indicator của nút thiết lập có data-color="error"; trong template sd-table không còn indicatorColor="primary" | automated |
| AC-012 | Chạy các test lọc hiện có (Enter, tự áp dụng khi không manual, clear gọi onClearFilter, lưu inlineExternal, autoId) → tất cả pass mà không sửa kỳ vọng về giá trị lọc, thời điểm reload hay autoId | automated |
| AC-013 | So trên showcase (desktop) các trường hợp: hai filter, nhiều filter + applyOn "search", có quick search, container ≤ 550px → giao diện khớp các artboard trên canvas: hàng gắn liền card bảng, nút tròn 32px, icon 16px, chấm đỏ ở góc trên phải nút Tìm kiếm | manual |
| AC-014 | Chạy cổng kiểm tra của repo sau khi rollout → full test v19 có --code-coverage pass, build v19 pass, npm run check:sync và npm run test:scripts pass, lint không có finding trên dòng thêm hoặc sửa; sd-table.md, sd-page-list.md, CHANGELOG.md và showcase đã cập nhật | automated |
| AC-015 | Render filter.mode "query-bar" với filter.applyOn "search", "commit", không đặt, và chỉ đặt qua SD_TABLE_CONFIGURATION → "search": thanh dùng applyOn "search" và chờ nút Tìm kiếm như test manualFilter hiện có; "commit" hoặc không đặt: applyOn "commit"; cấu hình chung được áp khi option không đặt | automated |
| AC-016 | Mở bảng Thiết lập của pattern shell và màn danh sách order; chạy npm run pattern:docs -- --check → có lựa chọn applyOn thay công tắc manualFilter, không còn công tắc thu gọn và số ô mỗi hàng; chọn "search" làm bảng order hiện nút Tìm kiếm; pattern:docs --check pass | automated |

## Risks & mitigations

- **Risk:** Bỏ `hideExternalFilterToolbar` và `manualFilter` làm vỡ build của consumer. -> **Mitigation:** Mục `Changed (BREAKING for consumers)` trong CHANGELOG có diff chuyển đổi (`hideExternalFilterToolbar: true` → bỏ dòng; muốn giữ hai nút → `externalFilterActions: { clearable: true, customizable: true }`; `manualFilter: true` → `applyOn: 'search'`); chuyển mọi consumer nội bộ trong cùng thay đổi.
- **Risk:** Mặc định `false` làm mọi bảng đang có external filter mất nút Xoá bộ lọc và Tuỳ chỉnh sau khi nâng cấp, kể cả consumer không đặt option nào (đổi hành vi không báo lỗi build). -> **Mitigation:** Ghi trong `Before upgrading` của CHANGELOG, chỉ cách bật lại một lần qua `SD_TABLE_CONFIGURATION.filter.externalFilterActions`; showcase ví dụ external filter bật cả hai cờ.
- **Risk:** `filter.applyOn` của bảng mặc định `'commit'` trong khi `sd-query-bar` đứng riêng mặc định `'search'`, dễ nhầm. -> **Mitigation:** JSDoc và sd-table.md nêu rõ mặc định của bảng; AC-015 kiểm tra cả khi không đặt.
- **Risk:** Gộp hàng làm quick-search và external-filter phụ thuộc bố cục của nhau. -> **Mitigation:** Bước architecture chốt ranh giới (ai render hàng, landmark, slot); mixin SCSS chung; AC-010 kiểm tra thứ tự và một landmark.
- **Risk:** `sd-page-list` màn thấp mất thu gọn nên filter chiếm chỗ. -> **Mitigation:** Hàng mới thấp hơn khoảng 73px so với section cũ; ghi rõ trong docs và changelog; consumer cần thì tắt bớt filter qua Tuỳ chỉnh.
- **Risk:** Chấm báo sai vì object filter bị sửa tại chỗ. -> **Mitigation:** Bản sao sâu khi áp dụng (A-001) và AC-006 kiểm tra cả trường hợp đổi về giá trị cũ.
- **Risk:** Quên rollout v20–v22. -> **Mitigation:** `npm run sync` và `npm run check:sync` trong AC-014.

## Out of scope (deferred)

- Xoá hẳn các option `@deprecated` - defer until release kế tiếp có mục BREAKING được lên kế hoạch.
- Đổi chú thích cũ "mở mobile-filter drawer" ở `table.component.html` thành bottom sheet - defer until có thay đổi chạm vào phần mobile (có thể làm kèm nếu plan thấy rẻ).

## Phụ lục - decision_coverage

```json
{
 "schema_version": 1,
 "revision": 1,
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
   "statement": "Cụm nút nằm cuối hàng (margin-left: auto), luôn bám hàng đầu tiên khi ô xuống dòng, theo thứ tự Xoá bộ lọc → Tuỳ chỉnh → Tìm kiếm. Xoá bộ lọc là sd-button type text chỉ có icon cleaning_services, tooltip core.component.table.clear-selection, bị khoá khi chưa có giá trị lọc. Tuỳ chỉnh là sd-button type text chỉ có icon settings, tooltip core.component.table.customize, menu sd-button-item [checked] bật/tắt từng filter; filter bắt buộc bị khoá.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-004",
   "type": "requirement",
   "statement": "Khi filter.applyOn là \"search\", nút Tìm kiếm là sd-button type light, color primary, chỉ có icon search, tooltip và aria-label core.component.table.search; bị khoá khi form không hợp lệ; bấm thì áp dụng giá trị như onSubmit hiện tại. Nút có [indicator]=\"true\" (màu mặc định error) khi giá trị đang nhập khác giá trị đã áp dụng gần nhất, kèm indicatorLabel từ một khoá i18n mới (\"Có thay đổi chưa áp dụng\"); chấm tắt sau khi áp dụng hoặc xoá bộ lọc.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-005",
   "type": "requirement",
   "statement": "Thêm hai option ở cấp filter, cả ở option của bảng và SD_TABLE_CONFIGURATION.filter (option thắng; externalFilterActions gộp theo từng field): (1) filter.externalFilterActions?: { clearable?: boolean; customizable?: boolean }, mặc định false / false (không đặt thì không có hai nút; bật từng nút bằng true), ẩn/hiện nút Xoá bộ lọc và nút Tuỳ chỉnh; (2) filter.applyOn?: \"commit\" | \"search\", mặc định \"commit\". \"commit\": chọn giá trị là áp dụng ngay, không có nút Tìm kiếm. \"search\" (thay manualFilter): hiện nút Tìm kiếm, chọn giá trị chưa áp dụng, chỉ áp dụng khi bấm nút hoặc Enter.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-006",
   "type": "requirement",
   "statement": "Bỏ hẳn hideExternalFilterToolbar và manualFilter khỏi SdTableOptionFilter và SD_TABLE_CONFIGURATION.filter (breaking). entity-picker và generic-list chỉ cần bỏ hideExternalFilterToolbar vì mặc định đã không có hai nút. Hướng dẫn chuyển đổi: hideExternalFilterToolbar: true → bỏ dòng này; bảng trước đây có hai nút (không đặt hoặc hideExternalFilterToolbar: false) muốn giữ thì đặt externalFilterActions: { clearable: true, customizable: true } (hoặc đặt một lần trong SD_TABLE_CONFIGURATION.filter); manualFilter: true → applyOn: \"search\".",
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
   "statement": "Không đổi: giá trị và thời điểm áp dụng qua filterRegister, cache, pagingReq, Enter để áp dụng ô chữ, tự áp dụng khi chọn giá trị khi applyOn là \"commit\", clearFilter gọi filter.onClearFilter, lưu inlineExternal; autoId của các nút (<base>-external-clear, -setting, -setting-<field>, -submit) và của từng ô; giao diện điện thoại (bottom sheet mobile filter), chế độ card và filter.mode \"query-bar\".",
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
   "statement": "Render với externalFilterActions { clearable: true, customizable: true } và applyOn \"search\", giá trị lọc rỗng rồi có giá trị; mở menu Tuỳ chỉnh và bấm một filter không bắt buộc và một filter bắt buộc -> thứ tự nút là clear → setting → submit; clear bị khoá khi rỗng và mở khi có giá trị; menu đổi inlineExternal của filter không bắt buộc, mục bắt buộc bị khoá và không đổi",
   "behavior": "Render với externalFilterActions { clearable: true, customizable: true } và applyOn \"search\", giá trị lọc rỗng rồi có giá trị; mở menu Tuỳ chỉnh và bấm một filter không bắt buộc và một filter bắt buộc",
   "expected_result": "thứ tự nút là clear → setting → submit; clear bị khoá khi rỗng và mở khi có giá trị; menu đổi inlineExternal của filter không bắt buộc, mục bắt buộc bị khoá và không đổi",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-003"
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
   "statement": "Với filter.applyOn: \"search\", đổi một giá trị mà không bấm Tìm kiếm; sau đó bấm Tìm kiếm; đổi lại rồi bấm Xoá bộ lọc -> sau khi đổi, nút có indicator dạng chấm màu error và aria-describedby trỏ tới nhãn \"Có thay đổi chưa áp dụng\"; sau khi áp dụng chấm biến mất; đổi giá trị về đúng giá trị đã áp dụng cũng làm chấm biến mất; sau khi xoá bộ lọc chấm biến mất",
   "behavior": "Với filter.applyOn: \"search\", đổi một giá trị mà không bấm Tìm kiếm; sau đó bấm Tìm kiếm; đổi lại rồi bấm Xoá bộ lọc",
   "expected_result": "sau khi đổi, nút có indicator dạng chấm màu error và aria-describedby trỏ tới nhãn \"Có thay đổi chưa áp dụng\"; sau khi áp dụng chấm biến mất; đổi giá trị về đúng giá trị đã áp dụng cũng làm chấm biến mất; sau khi xoá bộ lọc chấm biến mất",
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
   "statement": "Render với các tổ hợp externalFilterActions, applyOn và cùng các field trong SD_TABLE_CONFIGURATION.filter; chọn một giá trị select với applyOn \"commit\" và \"search\" -> không đặt gì: không có clear, setting hay submit và chọn giá trị là reload ngay; clearable/customizable true hiện đúng nút đó; applyOn \"search\" hiện submit, chọn giá trị không reload cho tới khi bấm submit hoặc Enter; giá trị của option thắng cấu hình chung (externalFilterActions theo từng field)",
   "behavior": "Render với các tổ hợp externalFilterActions, applyOn và cùng các field trong SD_TABLE_CONFIGURATION.filter; chọn một giá trị select với applyOn \"commit\" và \"search\"",
   "expected_result": "không đặt gì: không có clear, setting hay submit và chọn giá trị là reload ngay; clearable/customizable true hiện đúng nút đó; applyOn \"search\" hiện submit, chọn giá trị không reload cho tới khi bấm submit hoặc Enter; giá trị của option thắng cấu hình chung (externalFilterActions theo từng field)",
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
   "statement": "Biên dịch thư viện và chạy test của entity-picker, generic-list -> SdTableOptionFilter và SD_TABLE_CONFIGURATION.filter không còn hideExternalFilterToolbar và manualFilter; entity-picker và generic-list không còn truyền hideExternalFilterToolbar, không đặt externalFilterActions, và hàng filter của chúng không có nút clear và setting",
   "behavior": "Biên dịch thư viện và chạy test của entity-picker, generic-list",
   "expected_result": "SdTableOptionFilter và SD_TABLE_CONFIGURATION.filter không còn hideExternalFilterToolbar và manualFilter; entity-picker và generic-list không còn truyền hideExternalFilterToolbar, không đặt externalFilterActions, và hàng filter của chúng không có nút clear và setting",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-006"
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
   "statement": "Chạy các test lọc hiện có (Enter, tự áp dụng khi không manual, clear gọi onClearFilter, lưu inlineExternal, autoId) -> tất cả pass mà không sửa kỳ vọng về giá trị lọc, thời điểm reload hay autoId",
   "behavior": "Chạy các test lọc hiện có (Enter, tự áp dụng khi không manual, clear gọi onClearFilter, lưu inlineExternal, autoId)",
   "expected_result": "tất cả pass mà không sửa kỳ vọng về giá trị lọc, thời điểm reload hay autoId",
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
   "statement": "So trên showcase (desktop) các trường hợp: hai filter, nhiều filter + applyOn \"search\", có quick search, container ≤ 550px -> giao diện khớp các artboard trên canvas: hàng gắn liền card bảng, nút tròn 32px, icon 16px, chấm đỏ ở góc trên phải nút Tìm kiếm",
   "behavior": "So trên showcase (desktop) các trường hợp: hai filter, nhiều filter + applyOn \"search\", có quick search, container ≤ 550px",
   "expected_result": "giao diện khớp các artboard trên canvas: hàng gắn liền card bảng, nút tròn 32px, icon 16px, chấm đỏ ở góc trên phải nút Tìm kiếm",
   "verification_kind": "manual",
   "blocking": true,
   "requirement_refs": [
    "R-001",
    "R-002",
    "R-003",
    "R-004",
    "R-008"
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
   "id": "D-003",
   "type": "decision",
   "statement": "Chỉ icon cleaning_services + tooltip, như Tuỳ chỉnh dùng icon settings",
   "question": "Nút Xoá bộ lọc hiển thị thế nào?",
   "selected_value": "Chỉ icon cleaning_services + tooltip, như Tuỳ chỉnh dùng icon settings",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng chọn phương án gọn",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-003",
    "AC-004"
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
   "statement": "Bỏ hẳn; thêm cờ riêng cho nút clear, nút thiết lập và nút tìm kiếm",
   "question": "Xử lý hideExternalFilterToolbar thế nào?",
   "selected_value": "Bỏ hẳn; thêm cờ riêng cho nút clear, nút thiết lập và nút tìm kiếm",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng muốn bật/tắt từng nút thay cho một cờ ẩn chung",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-005",
    "R-006",
    "AC-007",
    "AC-008"
   ],
   "task_refs": []
  },
  {
   "id": "D-009",
   "type": "decision",
   "statement": "filter.externalFilterActions: { clearable?, customizable? }, mặc định false / false (bật khi cần), có ở SD_TABLE_CONFIGURATION.filter và gộp theo field",
   "question": "Ba cờ đặt tên và nhóm thế nào?",
   "selected_value": "filter.externalFilterActions: { clearable?, customizable? }, mặc định false / false (bật khi cần), có ở SD_TABLE_CONFIGURATION.filter và gộp theo field",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "repository",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng muốn tên thể hiện boolean; hậu tố -able khớp clearable, collapsible, sortable, modeSelectable đang có trong repo; nút Tìm kiếm không cần cờ riêng vì đi theo applyOn (D-013); mặc định false theo yêu cầu người dùng, hàng filter mặc định chỉ có ô",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": true,
    "category": "public-api-naming"
   },
   "downstream_refs": [
    "R-005",
    "AC-007"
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
   "statement": "Bỏ hẳn manualFilter; thay bằng filter.applyOn: \"commit\" | \"search\" (mặc định \"commit\") ở cấp filter, không nằm trong externalFilterActions",
   "question": "Giữ manualFilter không, và cờ thay thế đặt ở đâu?",
   "selected_value": "Bỏ hẳn manualFilter; thay bằng filter.applyOn: \"commit\" | \"search\" (mặc định \"commit\") ở cấp filter, không nằm trong externalFilterActions",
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
  }
 ]
}
```

## Authority and review provenance

- Hội thoại 2026-12-14: tại cổng duyệt spec (sau 3 lần sửa: tên cờ -able, bỏ manualFilter thay bằng filter.applyOn, externalFilterActions mặc định false), người dùng trả lời "Duyệt".
- Người dùng xem bản tóm tắt và link bản nháp; không xác nhận đã đọc toàn văn tài liệu (document_review_performed: false).
- Các vòng sửa trước khi duyệt: (1) đổi tên ba cờ sang hậu tố -able và bỏ hẳn manualFilter; (2) đưa chế độ lọc thủ công ra cấp filter thành filter.applyOn: 'commit' | 'search' dùng chung cho query bar; (3) externalFilterActions { clearable, customizable } mặc định false.
- Tự rà soát: decision coverage hợp lệ ở stage spec (future gap task/evidence chờ plan gán); architecture gate required với tín hiệu public-api-contract; một khối spec_context duy nhất, parse được và khớp số AC (16, 1 manual).

## Skill provenance

sdcorejs-spec (self-review attempt 4 / 3 vòng sửa theo yêu cầu người dùng; authority: explicit-user-choice)
