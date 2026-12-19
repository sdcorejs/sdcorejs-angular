---
acceptance_criteria_count: 32
approval_hash: "sha256:v1:46c355efe5a9de102d3702f449037dc81276cee4fe5208d7f3275d00a0fc68c7"
approval_source: "explicit-user-choice"
approved_at: "2026-12-17T08:59:20.000Z"
approved_by: "user"
approved_spec_hash: "sha256:v1:46c355efe5a9de102d3702f449037dc81276cee4fe5208d7f3275d00a0fc68c7"
artifact_id: "spec-sd-table-two-filter-modes-r2"
artifact_kind: "spec"
change_control:
  change_reason: "Sửa những chỗ bước kiến trúc phát hiện không làm được hoặc chưa rõ: lọc ở bảng local, vị trí ô lọc trên điện thoại, cột trùng field, chữ đang gõ, field do ứng dụng giữ, reload() và onChange"
  revision: 2
  supersedes: ".sdcorejs/specs/angular/2026-12-17-11-30-sd-table-two-filter-modes.md"
change_ref: "sd-table-two-filter-modes"
commit_policy: "with-change"
contract_id: "sd-table-two-filter-modes"
description: "sd-table chỉ còn Search bar và Query bar: bỏ externalFilters, quickSearch thành search, mode search-bar, savedFilters chung, sd-query-bar một ô nhập, khối nút chung có menu mở khi rê chuột, sd-button tách (click) và menu."
document_review_performed: false
execution_host_repository_id: "sdcorejs-workspace"
instruction_reference: "Hội thoại 2026-12-17: tại cổng duyệt chung cho spec revision 2 và kiến trúc (tóm tắt nêu rõ các thay đổi so với revision 1, gồm D-019 và D-020), người dùng trả lời \"Duyệt\""
manual_criteria_count: 2
name: "sd-table-two-filter-modes"
owner: "sdcorejs-spec"
owner_module_id: "components/table"
owner_repository_id: "sdcorejs-angular"
owner_repository_role: "library"
parent_references: []
parent_repository_id: null
profile_confidence: "high"
redaction_applied: false
repository_relative_path: ".sdcorejs/specs/angular/2026-12-17-15-40-sd-table-two-filter-modes.md"
requirement_id: "R-001"
schema_version: 1
sourceDraftPath: ".sdcorejs/docs/angular/2026-12-17-15-40-sd-table-two-filter-modes-spec.md"
source_plan: "none"
source_revision: "ac4db4c3c0e579b99ec971cacd8e9bcf3f18fa75"
source_spec: ".sdcorejs/specs/angular/2026-12-17-11-30-sd-table-two-filter-modes.md"
stack_profile: "core-ui-angular"
status: "approved"
supersedes: ".sdcorejs/specs/angular/2026-12-17-11-30-sd-table-two-filter-modes.md"
target_root_kind: "target-project"
track: "angular"
---
# sd-table: chỉ còn hai dạng lọc, Search bar và Query bar (Core UI) - Approved Spec

> Bản chụp bất biến, lập sau khi người dùng duyệt tường minh (explicit-user-choice). Người dùng duyệt dựa trên bản tóm tắt ở cổng duyệt; không xác nhận đã đọc toàn văn. Không sửa trực tiếp; thay đổi thì tạo revision mới qua `sdcorejs-spec`.

## Approved contract

# Spec - sd-table: chỉ còn hai dạng lọc, Search bar và Query bar (Core UI) - 2026-12-17 15:40

`draft` · revision 2 · 32 AC (2 manual) · architecture required · track `angular`

> [!WARNING]
> Breaking cho consumer: bỏ `externalFilters` và `filterReq.rawExternalFilter`, đổi `quickSearch` thành `search`, đổi `mode: 'default'` thành `'search-bar'`, bỏ `queryBar.savedFilters`, và nút `sd-button` gắn cả `(click)` lẫn menu đổi cách chạy. Không có bản tương thích (D-017).

> [!IMPORTANT]
> Kiến trúc: **required** (`cross-module-boundary`, `persisted-data-model-contract`, `public-api-contract`). Bản kiến trúc viết theo revision này và trình duyệt cùng lúc.
>
> Quyết định mới, do agent đề xuất và người dùng chốt khi duyệt revision này: D-019, D-020.

> [!NOTE]
> Thay thế `.sdcorejs/specs/angular/2026-12-17-11-30-sd-table-two-filter-modes.md` (revision 1, đã duyệt ngày 2026-12-17). Cần người kiểm tra: AC-030, AC-031.

## Thay đổi so với revision 1

Mọi phần không nêu ở đây giữ nguyên.

- **Bảng local (R-020, AC-018, AC-032, INV-001, D-019).** Bản 1 đòi kết quả lọc local y như 3.14. Không làm được: ở 3.14 external filter không lọc dòng còn dropdown quick search thì có, mà nay hai thứ là một loại ô. Bản 2 chọn: mọi ô trừ `custom` đều lọc dòng, và ô bắt buộc còn trống thì bảng không hiện dòng nào.
- **Điện thoại (R-028, AC-027, D-020).** Bản 1 ghi "giữ giao diện hiện nay" nhưng dropdown quick search và external filter đang ở hai chỗ khác nhau. Bản 2 chọn: ô `values` bắt buộc ở hàng đầu, còn lại ở bottom sheet và hàng chip.
- **Trùng field (R-024, AC-023).** Ô lọc và cột cùng field thì danh sách của Query bar chỉ có một mục, nhưng cột đang có giá trị vẫn có chip.
- **Chữ đang gõ trên Query bar (R-008, R-012).** Chưa Enter thì không làm hiện chấm đỏ hay nền đậm. Còn field bắt buộc trống thì Enter tạo chip nhưng chưa áp dụng.
- **reload() và onChange (R-023).** Với `applyOn: "search"`, hàm `reload()` không áp dụng phần đang nhập, chỉ nút Tải lại mới áp dụng. `onChange` chạy ngay khi đổi giá trị ở cả hai dạng.
- **Field do ứng dụng giữ (R-012, R-016, R-017, AC-015).** Ô `hidden` hoặc `disabled`, cột ẩn trong option và cột tắt lọc: không tính là đang lọc, không bị Bỏ lọc, không được lưu. Nếu không, bộ lọc lưu ở tenant này sẽ đưa tenant cũ trở lại.

**Summary**

- **Goal:** Phía trên bảng chỉ còn hai dạng lọc, dùng chung một khối nút; chuyển qua lại thì giữ mọi điều kiện còn hiện được.
- **Scope:** `components/button`, `components/query-bar`, `components/table`, i18n, docs, cùng `entity-picker`, module generic, `sd-page-list`, pattern shell và showcase.
- **Files:** khoảng 180 file nguồn ở v19 và showcase bị sửa, đổi tên hoặc bỏ (chưa tính v20 đến v22 do sync sinh ra).
- **Acceptance:** 32 tiêu chí, 2 kiểm tra thủ công.
- **Non-goals:** điện thoại, chế độ card, bản tương thích cho tên cũ, lưu bộ lọc trên máy chủ, schema backend của generic.
- **Risks:** breaking cho mọi bảng có external filter hoặc quick search; option kiểu `any` không báo lỗi; `hideInlineFilter` không còn giấu cột khỏi Query bar.

Thiết kế tham chiếu: canvas "sd-table · External filter gắn vào table" (https://claude.ai/artifact/8ssBnu5oXc7H6JLwxQ1Tna), các artboard `Two-modes-*`, `Query-bar-*` và `Button-with-menu`.

## Problem & Goals

Bảng đang có ba chỗ lọc ở phía trên: quick search, external filter và query bar, cộng hàng lọc dưới cột. Quick search và external filter gần giống nhau nhưng có hai option, hai chỗ chứa giá trị và hai luật khác nhau về lúc áp dụng. Query bar có ô tìm riêng và ô thêm điều kiện riêng. Mỗi dạng có khối nút và danh sách bộ lọc đã lưu của mình.

Mục tiêu:
- Còn hai dạng: **Search bar** (ô từ khoá và các ô lọc, đi được cùng lọc dưới cột) và **Query bar** (một ô nhập chứa chip, không có lọc dưới cột).
- Hai dạng đọc cùng một cấu hình và cùng một giá trị lọc, nên đổi dạng thì giữ mọi điều kiện dạng mới hiện được, phần còn lại có báo.
- Một khối nút, một menu, một danh sách bộ lọc đã lưu cho cả hai.
- Bảng không có lọc dưới cột thì header thấp hơn.
- `sd-button` có quy tắc rõ ràng khi một nút vừa chạy lệnh vừa có menu.

## Requirements

### sd-button có menu

- **R-001** - Nút có menu nhưng không gắn (click): bấm là mở menu, không có mũi tên tách riêng. Dấu expand_more nằm trong nút có chữ giữ như hiện nay.
- **R-002** - Nút có menu, có gắn (click), openOnHover tắt: bấm phần chính chạy (click) và không mở menu; một nút mũi tên (keyboard_arrow_down) ghép liền bên phải mở menu. Hiện nay (click) của nút có menu không bao giờ chạy. Phần chính dùng đúng htmlType đã đặt; nút mũi tên luôn là type="button". disabled và loading khoá cả hai phần.
- **R-003** - Nút có menu, có gắn (click), openOnHover bật: trên thiết bị rê chuột được, không có mũi tên; rê vào 0,2 giây thì menu mở, bấm thì chạy (click), đóng menu và không mở lại cho tới khi con trỏ rời nút rồi quay lại. Trên thiết bị không rê được (media query "(hover: none)"), có mũi tên như R-002. Dùng input openOnHover sẵn có, không thêm showOnHover.
- **R-004** - Nút có menu, không gắn (click), openOnHover bật: rê vào là mở ngay; bấm khi menu đang mở do rê chuột thì giữ menu mở (hiện nay bấm làm menu đóng), bấm lần nữa thì đóng.
- **R-005** - Bàn phím và trình đọc màn hình: Enter và Space chạy (click) nếu có, không thì mở menu; ↓ mở menu ở mục đầu, ↑ ở mục cuối; Esc đóng menu và trả tiêu điểm về phần đã mở nó. Nút mũi tên có tên riêng lấy từ khoá i18n mới. Khi không có mũi tên, phần chính mang aria-haspopup, aria-expanded và một mô tả ẩn cho biết ↓ mở menu. Tooltip của nút không hiện khi menu đang mở.
- **R-006** - R-001 đến R-005 áp dụng giống nhau cho menu sd-button-item và cho panel riêng gắn bằng sdQueryPanelButton (menu bộ lọc đã lưu có nút xoá từng dòng). Đổi type giữa "light" và "fill" lúc đang dùng giữ nguyên thẻ button gốc, không mất tiêu điểm.

### sd-query-bar một ô nhập

- **R-007** - sd-query-bar là một ô nhập duy nhất thay cho ô từ khoá, ô "Thêm điều kiện" và nút "+": icon filter_alt ở đầu, các chip, rồi chỗ gõ chữ. Ô cao 32px với density "compact" (bằng ô của Search bar) và 40px với "comfortable"; nhiều chip thì xuống dòng, khối nút đứng yên ở hàng đầu. Áp dụng cho cả mode "inline" lẫn "popover", trong bảng lẫn khi dùng riêng. Placeholder mặc định "Tìm hoặc thêm bộ lọc…"; không có showSearch thì "Thêm bộ lọc…"; option.searchPlaceholder thắng.
- **R-008** - Từ khoá: gõ chữ rồi Enter thì chữ đó thành chip từ khoá và áp dụng ngay. Chỉ có một từ khoá; Enter chữ khác là thay. Chip từ khoá luôn đứng cuối, có icon search, bấm vào để sửa tại chỗ, có nút xoá. Còn field required trống thì chữ vẫn thành chip nhưng chưa áp dụng. Bấm Tìm kiếm khi trong ô còn chữ chưa Enter thì chữ đó được lấy làm từ khoá. Rời ô không làm gì. Không có showSearch thì Enter chọn điều kiện khớp đầu tiên như hiện nay. Model search vẫn là một chuỗi.
- **R-009** - Danh sách điều kiện: mở khi bấm vào ô, gõ chữ, hoặc ↓; không mở khi chỉ Tab tới. Khi có chữ và có showSearch, dòng đầu là Tìm “<chữ>” kèm nhãn Enter và đang được chọn, bên dưới là các điều kiện có tên khớp (bỏ dấu). ↓ rồi Enter, hoặc bấm, để chọn điều kiện; chọn xong thì nhập giá trị ngay trong ô (mode "popover" thì mở popover của chip). Điều kiện đã có chip không còn trong danh sách.
- **R-010** - Ô trống mà nhấn Backspace: lần đầu chọn chip cuối, lần hai mới xoá. Chip của field required không xoá được và luôn có mặt; pinned vẫn dùng được khi ứng dụng tự khai. Trong bảng, mặc định chỉ ghim field required (hiện nay ghim cả các ô lọc đang hiện).

### Khối nút, menu và bộ lọc đã lưu

- **R-011** - Search bar và Query bar dùng chung một khối nút tròn cao 32px ở cuối hàng, type light, color primary. applyOn "commit": icon bookmark_border, không gắn (click). applyOn "search": icon search, bấm là áp dụng. Cả hai bật openOnHover, nên mũi tên chỉ có trên thiết bị cảm ứng và chỉ với "search" (R-003). sd-query-bar đứng riêng dùng cùng khối này khi có savedFiltersKey và showSavedFilters.
- **R-012** - "Đang lọc" là có ít nhất một bộ lọc, đã áp dụng hoặc đang nhập, khác giá trị mặc định; tính cả lọc dưới cột và operator, không tính field required. Chữ đang gõ trên Query bar mà chưa Enter cũng không tính, ở đây và ở R-013, vì nó có thể là tên một điều kiện. Ô hidden hoặc disabled, cột hidden trong option và cột có filter.disabled do ứng dụng giữ: không tính là đang lọc. sd-query-bar đứng riêng không có giá trị mặc định, nên đang lọc là có từ khoá hoặc có chip mang giá trị. Đang lọc thì khối nút có chấm đỏ (indicator, màu error) ở cả hai icon, kèm nhãn ẩn "Đang có bộ lọc". Cùng điều kiện này mở khoá Bỏ lọc và Lưu bộ lọc hiện tại.
- **R-013** - applyOn "search": khi giá trị đang nhập khác giá trị đã áp dụng, nút Tìm kiếm chuyển từ light sang fill và nhãn ẩn thêm "Có thay đổi chưa áp dụng"; đổi về đúng giá trị đã áp dụng thì nút về light. Nút bị khoá khi còn field required trống.
- **R-014** - Menu theo thứ tự: Bỏ lọc (cleaning_services, màu error), Lưu bộ lọc hiện tại (bookmark_add), đường kẻ, tiêu đề "Bộ lọc đã lưu" kèm số đếm n/10, rồi mỗi bộ lọc một dòng (filter_alt, nút xoá delete màu error hiện khi rê chuột hoặc có tiêu điểm). Bỏ lọc và Lưu bị khoá khi không đang lọc. Đủ 10 bộ thì Lưu bị khoá và ghi "Đã đủ 10". Danh sách cũ dài hơn 10 vẫn giữ và chọn được. Hoàn tác, hỏi tên, lỗi đọc/ghi và phím trong menu giữ như hiện nay.
- **R-015** - Không bật bộ lọc đã lưu thì không có menu. "search": nút Tìm kiếm, khi đang lọc thì ghép thêm nút Bỏ lọc (close) bên trái. "commit": Search bar có nút Bỏ lọc (cleaning_services) chỉ hiện khi đang lọc và luôn giữ chỗ; Query bar có nút close ở mép phải trong ô.
- **R-016** - Bỏ lọc đưa mọi bộ lọc của bảng về giá trị mặc định, gọi filter.onClearFilter và đọc dữ liệu một lần, kể cả với applyOn "search". Field required giữ giá trị đang có, field do ứng dụng giữ (R-012) không đổi. Giống nhau ở cả hai dạng.
- **R-017** - Bộ lọc đã lưu bật bằng filter.savedFilters: { key }, một danh sách dùng cho cả hai dạng, lưu ở `sd-table:savedFilters:<key>`; bỏ filter.queryBar.savedFilters. Nội dung lưu: từ khoá, các ô của search.filters, lọc dưới cột và operator; không có sắp xếp, cột, số dòng, trang, và không có field do ứng dụng giữ (R-012); chọn bộ lọc không đổi các field đó. Chọn một bộ lọc thì điền vào và đọc dữ liệu một lần, kể cả với "search". Dùng được cả khi bảng chỉ có lọc dưới cột. Chỉ đọc từ option của bảng, không từ SD_TABLE_CONFIGURATION.

### Cấu hình và giao diện của sd-table

- **R-018** - Bỏ hẳn external filter: filter.externalFilters, externalFilterPerRow, collapsible, externalFilterCollapsed (kể cả trong SD_TABLE_CONFIGURATION.filter), SdTableLayout.externalFilterCollapsed, SdPageList.externalFilterCollapsed, type SdTableExternalFilter và SdTableQuickFilter, filterReq.rawExternalFilter, TableFilterValue.externalFilter, tham số externalFilter của setFilter và externalFilters của SdConvertToPagingReq. Không có bản tương thích: code cũ báo lỗi khi biên dịch.
- **R-019** - filter.quickSearch đổi tên thành filter.search, gồm containFields, equalFields, placeholder, filters và hideKeyword?: boolean (mặc định false; true thì không có ô từ khoá, dùng cho bảng chỉ có các ô lọc). Các tên đi theo: filterReq.search: { term, filters }, TableFilterValue.search, setFilter({ search }), SdConvertToPagingReq({ search }), SdTableOptionSearch, SdTableSearchFilter, SdTableSearchValue, directive sdTableSearchRightDef; context của onFilter chỉ còn searchValid thay externalFilterValid và quickSearchValid. Khoá i18n quick-search.* giữ nguyên.
- **R-020** - search.filters nhận đủ loại của external filter cũ: string, number, boolean, date, datetime, daterange, values, lazy-values, custom; mỗi loại tạo ra đúng pagingReq.filters như trước. Mọi loại có default, required, onChange, defaultOperator, và disabled, hidden như dropdown của quick search (boolean hoặc Signal). hidden: true là ẩn hẳn ô, người dùng không bật lại được, giá trị vẫn có tác dụng. invisible: true là ẩn lúc đầu, người dùng bật lại ở Thiết lập › Bộ lọc; required thì luôn hiện, trừ khi hidden. Hai tên này theo columns[].hidden và columns[].invisible. Ở bảng type: "local", mọi loại trừ custom đều lọc dòng theo đúng điều kiện mà bảng server sẽ gửi, và ô required còn trống thì bảng không hiện dòng nào. default nhận giá trị hoặc Signal. Template sdTableFilterDef nhận { form, filters, autoId }.
- **R-021** - Search bar là hàng đầu tiên trong card bảng, một landmark role="search": các ô của search.filters rộng 220px, ô từ khoá, khối nút, đường ngăn, slot sdTableSearchRightDef. Container ≤ 550px thì xếp dọc như hiện nay. Không có viền ngăn với header bảng. Hàng có mặt khi filter.search còn ít nhất một ô đang hiện (từ khoá hoặc ô lọc), hoặc khi bật filter.savedFilters; filter.disabled thì không có.
- **R-022** - filter.mode: "search-bar" | "query-bar", mặc định "search-bar" thay cho "default". Trong Thiết lập › Bộ lọc, hai lựa chọn tên là "Thanh tìm kiếm" và "Thanh bộ lọc"; phần "Bộ lọc hiển thị" chỉ có khi chọn Thanh tìm kiếm. Giá trị "default" đã lưu trên trình duyệt được đọc là "search-bar".
- **R-023** - applyOn "commit" (mặc định): chọn hoặc xác nhận giá trị là lọc ngay. applyOn "search": mọi thay đổi ở hàng và ở lọc dưới cột (giá trị, operator) chờ bấm Tìm kiếm; hiện nay lọc dưới cột và dropdown của quick search lọc ngay. Enter trong mọi ô chữ và ô số chạy như bấm Tìm kiếm. Bỏ lọc, chọn bộ lọc đã lưu và nút Tải lại áp dụng ngay; hàm reload() thì đọc bằng giá trị đã áp dụng (với "commit", cả hai như 3.14). onChange của từng ô chạy ngay khi người dùng đổi giá trị, không chờ Tìm kiếm, ở cả hai dạng; trong bottom sheet của điện thoại thì sau khi bấm Áp dụng. Đổi trang, sắp xếp thì không áp dụng phần đang nhập. Bảng không có hàng Search bar (R-021) thì luôn chạy như "commit".
- **R-024** - Query bar không bao giờ có hàng lọc dưới cột; mọi cột lọc được đều là điều kiện trên thanh; cột trùng field với một ô của search.filters thì chỉ có chip khi đang có giá trị. Search bar có hàng lọc dưới cột theo filter.hideInlineFilter như hiện nay. hideInlineFilter chỉ có tác dụng với Search bar; hiện nay true cũng loại các cột khỏi Query bar.
- **R-025** - Người dùng đổi dạng trong Thiết lập: điều kiện nào dạng mới hiện được thì giữ nguyên. Điều kiện không hiện được (cột khi Search bar tắt lọc dưới cột; ô custom, cột dùng template, field trong queryBar.exclude khi sang Query bar) về giá trị mặc định, và có toast nêu tên các điều kiện đã bỏ. Field required và hidden giữ giá trị. Chọn bộ lọc đã lưu, mở liên kết hoặc đọc cache có điều kiện không hiện được thì làm như vậy.
- **R-026** - Hàng tiêu đề cột cao 40px khi bảng không có hàng lọc dưới cột, thay cho 56px; tiêu đề hai dòng thì hàng tự cao lên. Áp dụng cho Query bar, Search bar tắt lọc dưới cột và bảng filter.disabled. Bảng có lọc dưới cột giữ tổng 88px. Cột có filter.disabled, cột không lọc được vẫn có ô xám để hàng lọc đều nhau.

### Dữ liệu cũ, điện thoại, consumer, quy trình

- **R-027** - Dữ liệu người dùng đã lưu bằng bản đã phát hành vẫn dùng được: cache giá trị lọc và liên kết syncQueryParams có phần external filter được đọc vào search.filters; lựa chọn bật/tắt ô lọc giữ nguyên; danh sách ở `sd-query-bar:savedFilters:sd-table:<key>` được chép một lần sang danh sách mới khi danh sách mới chưa có, bản cũ không bị xoá. Từ đây bảng chỉ ghi định dạng mới.
- **R-028** - Điện thoại và chế độ card giữ giao diện hiện nay (ô từ khoá, chip, bottom sheet), đọc từ filter.search và cột. Hàng đầu có ô từ khoá, các ô values hoặc lazy-values đang required, và slot phải; mọi ô lọc khác nằm ở bottom sheet, và ở hàng chip khi bảng có card; không có khối nút, không có bộ lọc đã lưu, áp dụng ngay.
- **R-029** - Consumer trong repo chuyển theo: entity-picker, module generic, sd-page-list, pattern shell và các màn order, approval, category, customer, product, showcase, docs. Khoá list.externalFilters trong schema backend của module generic giữ nguyên tên, chỉ ánh xạ sang filter.search.filters. Hành vi lọc của các màn này không đổi.
- **R-030** - Theo quy trình repo: sửa ở versions/v19 rồi npm run sync; gộp main (#208) vào nhánh trước; CHANGELOG [Unreleased] mô tả thay đổi so với bản 3.14, có bảng chuyển đổi từng option, không nhắc những tên chỉ từng có trên nhánh này rồi bị bỏ; cập nhật sd-table.md, sd-query-bar.md, sd-button.md, sd-page-list.md, sd-generic.md và showcase; khoá i18n mới có đủ 5 ngôn ngữ.

Nguồn: canvas và các câu trả lời của người dùng ngày 2026-12-17, trừ phần theo D-012, D-013, D-014, D-015, D-016, D-018, D-019, D-020 do agent đề xuất. Chủ: R-001 đến R-006 `components/button`; R-007 đến R-010 `components/query-bar`; còn lại `components/table`.

## Decisions

- **D-001** - Bảng còn mấy dạng lọc ở phía trên? **Hai: Search bar và Query bar; bỏ hẳn external filter.** Lý do: Người dùng yêu cầu chỉ giữ hai dạng.
- **D-002** - Đổi tên option và mode thế nào? **quickSearch → search; mode "default" → "search-bar".** Lý do: Cả hai dạng đều dùng từ khoá và các ô lọc nên "quick" không còn đúng; "default" không nói lên dạng nào.
- **D-003** - Query bar nhập thế nào? **Một ô nhập chứa chip; Enter chữ là từ khoá; đổi ngay trong sd-query-bar.** Lý do: Người dùng muốn chuyển qua lại với Search bar linh hoạt; mọi nơi dùng giống nhau.
- **D-004** - Khối nút trông thế nào? **Icon lưu khi lọc ngay, icon tìm kiếm khi phải bấm; menu Bỏ lọc, Lưu, danh sách; một khối cho cả hai dạng.** Lý do: Người dùng chọn cách 1 và thay icon theo applyOn.
- **D-005** - Chấm đỏ nghĩa là gì, thay đổi chưa áp dụng báo bằng gì? **Chấm đỏ: đang có bộ lọc, ở cả hai icon. Chưa áp dụng: nút Tìm kiếm chuyển nền đậm.** Lý do: Người dùng cần chấm cả ở chế độ bấm Tìm kiếm; hai ý cần hai dấu hiệu khác nhau.
- **D-006** - Màu của Bỏ lọc? **Đỏ (error).** Lý do: Người dùng chọn lại, thay quyết định chữ thường ở bản trước.
- **D-007** - Tối đa bao nhiêu bộ lọc đã lưu? **10; đủ thì khoá Lưu, không xoá bớt danh sách cũ.** Lý do: Người dùng đặt giới hạn; tự xoá sẽ làm mất dữ liệu.
- **D-008** - Menu của sd-button mở thế nào khi nút có (click)? **Mũi tên khi openOnHover tắt; không mũi tên khi bật, trừ cảm ứng; không (click) thì không mũi tên.** Lý do: Quy tắc người dùng đưa ra.
- **D-009** - Với applyOn "search", lọc dưới cột có chờ bấm Tìm kiếm không? **Có.** Lý do: Một nút Tìm kiếm cho cả bảng thì mọi bộ lọc phải chạy theo nó.
- **D-010** - Header cao bao nhiêu khi không có lọc dưới cột? **40px.** Lý do: Người dùng muốn giảm chiều cao; 40px bằng hàng tiêu đề của bảng có header hai hàng.
- **D-011** - Đổi dạng lọc thì các điều kiện đang có ra sao? **Giữ điều kiện hiện được; bỏ và báo điều kiện không hiện được.** Lý do: Không để bảng lọc ngầm theo điều kiện không nhìn thấy.
- **D-012** (agent đề xuất) - Trong search.filters, ẩn lúc đầu và ẩn hẳn đặt tên gì? **invisible: ẩn lúc đầu; hidden: ẩn hẳn.** Lý do: Dropdown quick search đã phát hành hidden theo nghĩa ẩn hẳn; gộp vào một danh sách thì một tên không thể mang hai nghĩa. columns đã có đúng cặp tên này. Thay hidden của external filter (nghĩa ẩn lúc đầu, chưa phát hành).
- **D-013** (agent đề xuất) - Bảng chỉ có ô lọc, không tìm theo từ khoá thì khai thế nào? **search.hideKeyword: true.** Lý do: Không có cờ này thì mọi bảng chuyển từ external filter sang sẽ có thêm một ô từ khoá không làm gì; tên theo hideInlineFilter cùng chỗ.
- **D-014** (agent đề xuất) - Dữ liệu người dùng đã lưu ở bản cũ xử lý thế nào? **Đọc được và chuyển sang định dạng mới, gồm cả danh sách bộ lọc của query bar.** Lý do: Bộ lọc đã lưu và liên kết đã gửi là của người dùng cuối, họ không tự chuyển được.
- **D-015** (agent đề xuất) - "Đang lọc" tính theo một hay nhiều điều kiện? **Một: khác giá trị mặc định, dùng cho chấm đỏ, Bỏ lọc và Lưu.** Lý do: Có chấm thì cả hai nút bấm được, không có thì cả hai khoá. Trước đây Lưu xét "có giá trị" nên lệch với Bỏ lọc khi bảng có giá trị mặc định.
- **D-016** (agent đề xuất) - Bỏ lọc có xoá field required không? **Không, ở cả hai dạng.** Lý do: Query bar đã làm vậy; xoá thì bảng dừng đọc dữ liệu cho tới khi chọn lại.
- **D-017** - Có giữ tên cũ thêm một bản để chuyển dần không? **Không; bỏ ngay, kèm bảng chuyển đổi trong CHANGELOG.** Lý do: Người dùng yêu cầu bỏ hẳn; giữ hai bộ tên phải nuôi hai đường xử lý giá trị.
- **D-018** (agent đề xuất) - Có đổi khoá list.externalFilters của schema generic không? **Không.** Lý do: Khoá này do backend gửi; đổi tên bắt mọi backend sửa theo mà người dùng không được gì.
- **D-019** (agent đề xuất) - Ở bảng local, ô nào của search.filters lọc dòng? **Mọi loại trừ custom, theo đúng điều kiện bảng server sẽ gửi.** Lý do: Ở 3.14, dropdown của quick search lọc dòng còn external filter thì không; gộp làm một thì không phân biệt được nữa. Một ô lọc không lọc gì là khó hiểu, và chỉ để values lọc thì external values cũng đã đổi hành vi.
- **D-020** (agent đề xuất) - Trên điện thoại, các ô của search.filters nằm ở đâu? **Ô values, lazy-values đang required ở hàng đầu cạnh ô từ khoá; còn lại ở bottom sheet và hàng chip.** Lý do: Ở 3.14, dropdown của quick search ở hàng đầu còn external filter ở bottom sheet. Ô bắt buộc (tenant, kho) phải luôn nhìn thấy vì thiếu nó bảng không đọc; đưa hết lên hàng đầu thì chiếm cả màn hình.

## Assumptions

- **A-001** - sd-button biết được (click) có được gắn hay không mà không cần thêm input. Cách làm: giữ output() và đếm người nghe ở chính output đó. Nguồn: inferred; độ tin: high; trạng thái: proposed; không chặn. Nếu sai: Phải thêm một input để bật phần bấm riêng và đổi R-002, R-003. Kiểm chứng: Đã thử trên v19; v20 đến v22 chạy ở cổng kiểm tra cuối (AC-029).
- **A-002** - Định dạng bộ lọc đã lưu của bảng chứa đủ mọi điều kiện của Query bar, vì Query bar trong bảng chỉ là một cách hiện TableFilterValue và luôn dùng AND. Nguồn: inferred; độ tin: high; trạng thái: proposed; không chặn. Nếu sai: Không dùng chung được một danh sách cho hai dạng. Kiểm chứng: AC-016.
- **A-003** - Danh sách cũ của query bar (SdQuery) chuyển được sang TableFilterValue bằng phần chuyển chip thành giá trị đang có; điều kiện của field không còn thì bỏ. Nguồn: inferred; độ tin: medium; trạng thái: proposed; không chặn. Nếu sai: Bộ lọc cũ bị thiếu điều kiện, hoặc phải bỏ phần chép danh sách. Kiểm chứng: AC-026.
- **A-004** - sd-query-bar dùng riêng chỉ đổi phần nhập và menu; filters, logic, search, apply, savedFiltersKey và applyOn mặc định "search" giữ nguyên nên màn đang dùng không phải sửa code. Nguồn: inferred; độ tin: high; trạng thái: proposed; không chặn. Nếu sai: Màn dùng sd-query-bar riêng phải sửa code. Kiểm chứng: Test hiện có của sd-query-bar về model và output.

## Invariants

- **INV-001** - Cùng một giá trị lọc cho ra cùng pagingReq.filters và cùng kết quả lọc local như bản 3.14, ở cả hai dạng lọc. Ngoại lệ: các ô của search.filters trước đây là external filter nay lọc dòng ở bảng local (D-019).
- **INV-002** - Không có điều kiện nào lọc dữ liệu mà người dùng không thấy được, trừ giá trị do ứng dụng đặt (required, hidden, giá trị mặc định).
- **INV-003** - Field required còn trống thì bảng không đọc dữ liệu, ở mọi dạng, kể cả khi field đó đang ẩn.

## Architecture gate classification

- Status: required.
- Signals: `cross-module-boundary`, `persisted-data-model-contract`, `public-api-contract`.
- Rationale: Đổi public API của sd-table (bỏ externalFilters, quickSearch thành search, đổi tên mode, gộp savedFilters), của sd-button (nút có cả (click) lẫn menu) và giao diện của sd-query-bar; đổi định dạng cache, URL và bộ lọc đã lưu có đọc dữ liệu cũ; khối nút và menu dùng chung giữa ba component.

## Non-goals

- Không thiết kế lại giao diện điện thoại và card; chỉ xếp lại chỗ của các ô lọc theo D-020.
- Không có bản tương thích cho tên cũ, không có script tự chuyển code.
- Không lưu bộ lọc trên máy chủ, theo tài khoản hay chia sẻ; không đổi tên bộ lọc đã lưu, không đánh dấu bộ đang dùng.
- Không có nhiều từ khoá cùng lúc, không có OR giữa các điều kiện trong bảng.
- Không đổi schema backend của module generic.
- Không đổi các nút có menu khác trong thư viện: không nút nào trong thư viện gắn cả (click) lẫn mục menu.
- Không đổi `sd-search-field`, `sd-section`, `sd-view-tabs`.

## Architecture

**Một nguồn giá trị.** `TableFilterValue` còn `search: { term, filters }`, `columnFilter`, `columnOperator`. Search bar và Query bar đều là cách hiện của giá trị này; không dạng nào giữ bản riêng ngoài phần đang nhập. Phần đang nhập của Search bar mở rộng để chứa cả lọc dưới cột, vì với `applyOn: 'search'` chúng cùng chờ một nút.

**Cấu hình mới.**

```ts
filter: {
  mode: 'search-bar',              // hoặc 'query-bar'
  applyOn: 'commit',               // hoặc 'search'
  savedFilters: { key: 'orders' },
  search: {
    containFields: ['code', 'customer.name'],
    placeholder: 'Mã đơn, khách hàng…',
    filters: [
      { field: 'status', title: 'Trạng thái', type: 'values', option: { /* … */ } },
      { field: 'createdAt', title: 'Ngày tạo', type: 'daterange' },
      { field: 'note', title: 'Ghi chú', type: 'string', invisible: true },
    ],
  },
}
```

**Chuyển đổi từ 3.14.**

| 3.14 | Bản mới |
|---|---|
| `externalFilters: [...]` | `search: { filters: [...], hideKeyword: true }`, hoặc thêm vào `search.filters` nếu bảng đã có quick search |
| external filter không đặt `defaultShowing` hoặc đặt `false` | thêm `invisible: true` |
| external filter có `defaultShowing: true` | xoá dòng này |
| external filter có `hidden` (không có tác dụng ở 3.14) | xoá dòng này, vì nay `hidden: true` ẩn hẳn ô |
| `quickSearch: {...}` | `search: {...}` |
| `mode: 'default'` | xoá, hoặc `mode: 'search-bar'` |
| `manualFilter: true` | `applyOn: 'search'` |
| `hideExternalFilterToolbar`, `externalFilterPerRow`, `collapsible`, `externalFilterCollapsed` | xoá |
| `queryBar.savedFilters: { key }` | `savedFilters: { key }` |
| `filterReq.rawExternalFilter.x`, `filterReq.quickSearch` | `filterReq.search?.filters.x`, `filterReq.search` |
| `setFilter({ externalFilter, quickSearch })` | `setFilter({ search: { term, filters } })` |
| `onFilter(req, { externalFilterValid, quickSearchValid })` | `onFilter(req, { searchValid })` |
| `SdConvertToPagingReq(req, { externalFilters, quickSearch })` | `SdConvertToPagingReq(req, { search })` |
| `sdTableQuickSearchRightDef` | `sdTableSearchRightDef` |

**Khối nút.** Một component nội bộ dùng cho cả Search bar và `sd-query-bar`, dựng trên `sd-button` và panel bộ lọc đã lưu. Panel hiện nằm trong `components/query-bar`; bảng phụ thuộc query-bar, query-bar không được import bảng. Trong bảng, nội dung bộ lọc đã lưu luôn do bảng ghi và đọc; `sd-query-bar` đứng riêng vẫn lưu `SdQuery` dưới khoá của nó.

**sd-button.** Phần mở menu (rê chuột, bấm, phím, trạng thái ARIA) phải dùng được cho cả `sd-button-item` lẫn panel ngoài, thay cho việc `sdQueryPanelButton` tự nghe sự kiện trên thẻ button. Cách nhận biết `(click)` (A-001) và cách giữ một thẻ button cho `light` và `fill` nằm trong bản kiến trúc.

**Đối chiếu tên.** `applyOn`, `savedFilters`, `mode`, `pinned`, `exclude` giữ nguyên nghĩa đã có. `hideKeyword` theo `hideInlineFilter`. `hidden` và `invisible` theo `SdTableColumn`. `openOnHover` giữ tên đã phát hành.

## Stack profile and technology assumptions

- Track: angular
- Stack profile: core-ui-angular
- Profile evidence: `versions/v19/projects/sdcorejs-angular`, `AGENTS.md` (v19 là nguồn, v20 đến v22 dẫn xuất), standalone components và signals, Karma/Jasmine, Playwright cho showcase.
- Technology assumptions: `matchMedia('(hover: none)')`; container query đã dùng sẵn; không thêm dependency; A-001 đến A-004.

## File structure

Đường dẫn tính từ `versions/v19/projects/sdcorejs-angular/`; v20 đến v22 cập nhật bằng `npm run sync`. Danh sách từng file do plan chốt.

- `components/button/src/` - sửa: nút hai phần, rê chuột có trễ, một thẻ button cho light và fill; `sd-button.md`.
- `components/query-bar/src/` - sửa: ô nhập duy nhất, chip từ khoá, danh sách điều kiện, menu mới; tạo: khối nút dùng chung; bỏ: ô tìm riêng, nút "+"; `sd-query-bar.md`.
- `components/table/src/components/filter/external-filter/` - bỏ; `quick-search/` - đổi thành `search-bar/`, nhận các ô lọc đủ loại và khối nút.
- `components/table/src/services/table-filter/` - sửa: model, converter, service, adapter query bar; `table-saved-filters/`, `table-query-params/` - sửa: định dạng mới và đọc định dạng cũ.
- `components/table/src/table.component.{ts,html,scss}`, `components/config/`, `components/filter/mobile-filter/`, `directives/`, `configurations/`, `models/` - sửa.
- `services/storage/src/` - sửa: thêm một cách đọc nội bộ, chỉ đọc đúng khoá, để tìm dữ liệu 3.14.
- `i18n/src/{en,vi,ja,ko,zh}.ts` - sửa: khoá mới cho mũi tên, chấm đỏ, số đếm, toast đổi dạng, hai tên dạng lọc, placeholder.
- `forms/entity-picker/`, `modules/generic/`, `modules/layout/components/page-list/`, `modules/pattern/` - sửa theo API mới; source pattern sinh lại bằng `npm run pattern:docs`.
- Root: `CHANGELOG.md`; showcase: ví dụ table, button, page-list, generic, docs sinh lại và e2e.

## Acceptance criteria

| ID | Criterion | Verification |
|---|---|---|
| AC-001 | Render sd-button có menu, không gắn (click), openOnHover tắt rồi bật; bấm nút; rê chuột vào rồi bấm → không có mũi tên tách riêng; openOnHover tắt: bấm mở menu; bật: rê vào mở ngay, bấm lần đầu menu vẫn mở, bấm lần hai menu đóng | automated |
| AC-002 | Render sd-button có menu, có gắn (click), openOnHover tắt, htmlType "submit", trong form; bấm phần chính; bấm mũi tên; đặt disabled rồi loading → bấm phần chính phát click đúng một lần, submit form và không mở menu; mũi tên mở menu, không phát click và không submit; disabled hoặc loading thì cả hai phần không làm gì | automated |
| AC-003 | Render như AC-002 với openOnHover bật, giả lập "(hover: hover)" rồi "(hover: none)"; rê 60 ms, rê 250 ms, bấm, rời nút rồi quay lại → "hover": không có mũi tên; 60 ms không mở, 250 ms mở; bấm phát click, đóng menu và menu không mở lại khi chuột còn trên nút; rời rồi quay lại thì mở được; "none": có mũi tên và chạm mũi tên mở menu | automated |
| AC-004 | Dùng bàn phím trên cả bốn tổ hợp (có/không (click), openOnHover tắt/bật): Enter, Space, ↓, ↑, Esc; đọc tên và thuộc tính ARIA; mở menu khi nút có tooltip → phím chạy đúng R-005; tiêu điểm quay về phần đã mở menu; mũi tên có tên riêng; nút không có mũi tên có aria-haspopup, aria-expanded và mô tả về phím ↓; menu mở thì không có tooltip | automated |
| AC-005 | Lặp AC-001 đến AC-004 với panel gắn bằng sdQueryPanelButton; đặt tiêu điểm vào nút rồi đổi type light → fill → light → kết quả giống menu sd-button-item; thẻ button trước và sau là cùng một phần tử và vẫn giữ tiêu điểm | automated |
| AC-006 | Render sd-query-bar ở mode inline và popover, density compact và comfortable, có và không có showSearch, với 0, 2 và 8 chip → chỉ có một ô nhập, không còn ô tìm riêng, ô Thêm điều kiện hay nút "+"; ô cao 32px và 40px khi một hàng; nhiều chip thì xuống dòng và khối nút ở hàng đầu; placeholder đúng R-007 | automated |
| AC-007 | Gõ "an phát" rồi Enter; gõ chữ khác rồi Enter; bấm chip từ khoá để sửa; gõ chữ rồi bấm Tìm kiếm mà không Enter; gõ rồi rời ô; thêm một điều kiện sau khi có từ khoá → luôn chỉ có một chip từ khoá mang chữ mới nhất và đứng cuối; mỗi lần Enter áp dụng một lần; Tìm kiếm lấy chữ đang gõ; rời ô không áp dụng; điều kiện mới đứng trước chip từ khoá; model search là chuỗi | automated |
| AC-008 | Tab vào ô; bấm vào ô; gõ "khu"; ↓ rồi Enter; chọn điều kiện ở mode inline và popover; làm lại với showSearch tắt → Tab không mở danh sách, bấm thì mở; có dòng Tìm “khu” đang được chọn và điều kiện "Khu vực"; ↓ Enter chọn điều kiện và đưa tiêu điểm vào chỗ nhập giá trị; showSearch tắt: không có dòng Tìm, Enter chọn điều kiện đầu | automated |
| AC-009 | Nhấn Backspace hai lần khi ô trống, với chip cuối thường và chip required; render bảng Query bar có ô lọc đang hiện, có field required, có và không có queryBar.pinned → lần một chọn chip, lần hai xoá; chip required không xoá được; mặc định chỉ field required có chip sẵn; có pinned thì theo pinned | automated |
| AC-010 | Render Search bar và Query bar với applyOn "commit" và "search", có savedFilters; giả lập thiết bị rê được và cảm ứng → hai dạng có cùng một khối nút: icon bookmark_border hoặc search, cao 32px; rê chuột mở menu; chỉ "search" trên cảm ứng có mũi tên; bấm Tìm kiếm áp dụng một lần và không mở menu | automated |
| AC-011 | Với từng applyOn ở từng dạng: chưa lọc; đặt một giá trị; áp dụng; chỉ lọc dưới cột; chỉ đổi operator; bảng có giá trị mặc định khác rỗng; chỉ đổi field required → có chấm đỏ đúng khi một bộ lọc không required khác mặc định, dù đã áp dụng hay chưa; Bỏ lọc và Lưu mở khoá đúng lúc có chấm; bảng đang ở mặc định khác rỗng thì không có chấm; nhãn "Đang có bộ lọc" nằm trong aria-describedby | automated |
| AC-012 | applyOn "search": đổi một giá trị; đổi về như cũ; đổi rồi bấm Tìm kiếm; bỏ hết điều kiện mà chưa bấm; để trống field required → đổi: nút fill có chấm; về như cũ: nút light; sau khi bấm: light có chấm; bỏ hết chưa bấm: fill có chấm; field required trống: nút bị khoá | automated |
| AC-013 | Mở menu khi chưa lọc, khi đang lọc, khi có 9, 10 và 12 bộ; lưu bộ thứ 10; xoá rồi Hoàn tác; đi hết menu bằng phím → thứ tự mục đúng R-014; Bỏ lọc màu error; số đếm 9/10, 10/10, 12/10; từ 10 trở lên Lưu bị khoá kèm "Đã đủ 10"; cả 12 bộ vẫn chọn được; phím và Hoàn tác như trước | automated |
| AC-014 | Render không có savedFilters, từng applyOn ở từng dạng; đặt rồi bỏ một giá trị; đo vị trí các ô → không có menu; nút đúng R-015; nút Bỏ lọc hiện hay ẩn không làm ô nào đổi chỗ | automated |
| AC-015 | Đặt giá trị ở từ khoá, ô lọc, lọc dưới cột có operator một field required và một ô hidden có giá trị khác mặc định, có giá trị chưa áp dụng; bấm Bỏ lọc ở cả hai dạng và hai applyOn → mọi bộ lọc về mặc định, field required và ô hidden giữ giá trị; onClearFilter gọi một lần; đọc dữ liệu một lần; không còn thay đổi chờ áp dụng | automated |
| AC-016 | Lưu ở Search bar (từ khoá, ô chữ, nhiều giá trị, khoảng ngày, lọc dưới cột có operator), chuyển sang Query bar rồi chọn; làm ngược lại; tạo lại bảng cùng key; bảng chỉ có lọc dưới cột → hai dạng thấy cùng danh sách; giá trị và pagingReq sau khi chọn giống nhau ở hai dạng; ngày là Date; đọc dữ liệu một lần với cả hai applyOn; queryBar.savedFilters không còn trong type | automated |
| AC-017 | Biên dịch thư viện; biên dịch một option dùng từng tên đã bỏ ở R-018 và R-019; tìm các tên đó trong source, docs và showcase → thư viện build được; mỗi tên cũ báo lỗi biên dịch; ngoài phần đọc dữ liệu cũ (R-027), khoá schema generic (R-029) và CHANGELOG thì không còn tên cũ | automated |
| AC-018 | Chạy cùng bộ giá trị qua SdConvertToPagingReq cho từng loại của search.filters, gồm string EQUAL có dấu phẩy, khoảng ngày theo múi giờ và giá trị mảng; chạy từ khoá, dropdown values và lọc dưới cột qua lọc local; so với external filter và quick search ở 3.14 → cùng tập điều kiện trong pagingReq.filters; các dòng còn lại của bảng local trùng với 3.14 | automated |
| AC-019 | Render search.filters với disabled, hidden, invisible (hidden và disabled cả dạng Signal), required cùng invisible; bật ô invisible trong Thiết lập; template sdTableFilterDef → hidden: không có ô và không có trong Thiết lập, giá trị vẫn gửi; invisible: không hiện lúc đầu, bật lên thì hiện và được nhớ; required cùng invisible vẫn hiện; template nhận form, filters, autoId | automated |
| AC-020 | Render Search bar đủ thành phần; chỉ có ô lọc và hideKeyword; chỉ có từ khoá; không có search; không có search nhưng có savedFilters; filter.disabled; container 1200px và 500px → thứ tự và một role="search" đúng R-021; hideKeyword thì không có ô từ khoá; hàng có hoặc không đúng R-021; 500px xếp dọc, ô rộng 100% | automated |
| AC-021 | Không đặt mode; đặt từng mode; mở Thiết lập › Bộ lọc; nạp lựa chọn đã lưu là "default" và "query-bar"; modeSelectable false → mặc định là Search bar; tên hai lựa chọn đúng; "Bộ lọc hiển thị" chỉ có với Thanh tìm kiếm; "default" đã lưu thành Search bar và không làm nút Thiết lập có chấm | automated |
| AC-022 | applyOn "search": đổi ô lọc, dropdown, lọc dưới cột, operator; rồi đổi trang, sắp xếp; rồi lần lượt Enter trong ô từ khoá, ô chữ, ô dưới cột; Tải lại; bấm Tìm kiếm. Bảng chỉ có lọc dưới cột với applyOn "search". Lặp lại với "commit" → "search": trước khi bấm không có lần đọc nào vì đổi bộ lọc, đổi trang và sắp xếp đọc bằng giá trị đã áp dụng; Enter, Tải lại, Tìm kiếm áp dụng tất cả trong một lần đọc; bảng chỉ có lọc dưới cột lọc ngay; "commit": mỗi thay đổi lọc ngay như 3.14 | automated |
| AC-023 | Render Query bar và Search bar với hideInlineFilter không đặt, true và "auto" → Query bar không có hàng lọc dưới cột và có đủ điều kiện theo cột trong mọi trường hợp, trừ cột trùng field với một ô lọc và đang không có giá trị; Search bar theo hideInlineFilter như trước | automated |
| AC-024 | Đặt lọc ở cột, ô custom, ô required, ô hidden rồi đổi dạng qua lại trong Thiết lập, với hideInlineFilter true và không; chọn bộ lọc đã lưu, mở liên kết và đọc cache có điều kiện không hiện được → điều kiện hiện được giữ nguyên; điều kiện không hiện được về mặc định và có trong toast; required và hidden giữ giá trị | automated |
| AC-025 | Đo hàng tiêu đề ở Query bar, Search bar có và không có lọc dưới cột, filter.disabled, tiêu đề hai dòng, header nhóm, fillWhenEmpty → 40px khi không có hàng lọc; tiêu đề hai dòng không bị cắt; có hàng lọc: tổng 88px; ô xám có ở cột không lọc được; header nhóm và fillWhenEmpty không vỡ | automated |
| AC-026 | Nạp localStorage và URL do 3.14 ghi: cache có quickSearch và externalFilter, inlineExternal, liên kết có phần e, danh sách bộ lọc của query bar; mở bảng hai lần → giá trị, ô đang bật và liên kết cho kết quả lọc như 3.14; danh sách cũ có trong menu đúng một lần; xoá một bộ rồi mở lại thì bộ đó không quay lại; khoá cũ không bị xoá | automated |
| AC-027 | Render trên điện thoại, có và không có card, với search có từ khoá, đủ loại ô lọc (ô values có và không required), slot phải và cột; đặt applyOn "search" và savedFilters → hàng đầu có ô từ khoá, ô values required và slot phải; ô khác ở bottom sheet, và ở hàng chip khi có card; không có khối nút; chọn là lọc ngay | automated |
| AC-028 | Chạy test của entity-picker, generic, page-list, pattern; chạy pattern:docs --check; mở các màn pattern và showcase → pass; pagingReq của các màn không đổi; schema generic vẫn nhận list.externalFilters; không có lỗi console | automated |
| AC-029 | Chạy cổng kiểm tra của repo sau rollout → full test v19 có coverage, build v19, check:sync, test:scripts pass; build và test v20 đến v22 pass; lint không có finding trên dòng thêm hoặc sửa; docs và CHANGELOG đúng R-030 | automated |
| AC-030 | So showcase với canvas ở desktop: hai dạng, hai applyOn, có và không có lọc dưới cột, menu, các trạng thái của khối nút, sd-button có menu → giao diện khớp các artboard Two-modes-search-bar, Two-modes-query-bar, Two-modes-search-bar-no-inline, Two-modes-clear-button, Button-with-menu, Query-bar-states | manual |
| AC-031 | Thử khối nút và menu bằng một trình đọc màn hình và trên một thiết bị cảm ứng thật → đọc được tên nút, trạng thái lọc, trạng thái chưa áp dụng và cách mở menu; chạm mũi tên mở được menu | manual |
| AC-032 | Bảng type: "local" có từng loại của search.filters (kể cả custom, khoảng ngày theo múi giờ, string EQUAL có dấu phẩy) và bảng cây tĩnh; đặt từng giá trị ở cả hai dạng → các dòng còn lại đúng với điều kiện mà SdConvertToPagingReq tạo ra cho cùng giá trị; ô custom không lọc dòng; ô required trống thì không có dòng; bảng cây tìm cả trong cây con | automated |

## Risks & mitigations

- **Risk:** Mọi ứng dụng dùng `externalFilters`, `quickSearch` hoặc `rawExternalFilter` phải sửa code. -> **Mitigation:** TypeScript báo lỗi từng chỗ; CHANGELOG có bảng chuyển đổi từng option và ví dụ trước/sau (R-030).
- **Risk:** Option truyền qua `any` không báo lỗi biên dịch, nên bộ lọc `required` (ví dụ tenant) có thể mất mà không ai biết. -> **Mitigation:** CHANGELOG nêu rõ ở `Before upgrading`, kèm lệnh tìm các tên cũ trong source.
- **Risk:** Bảng đặt `hideInlineFilter: true` vì backend không lọc theo cột: người dùng chuyển sang Query bar sẽ thấy điều kiện theo cột (R-024). -> **Mitigation:** CHANGELOG và docs chỉ cách chặn: `columns[].filter.disabled`, `queryBar.exclude` hoặc `modeSelectable: false`. AC-023 và AC-028 kiểm tra consumer trong repo.
- **Risk:** Nút đang gắn cả `(click)` lẫn menu đổi cách chạy. -> **Mitigation:** Trong repo chỉ có ví dụ showcase `popover-dynamic` như vậy; CHANGELOG có mục BREAKING cho `sd-button`.
- **Risk:** Laptop vừa có chuột vừa có màn hình cảm ứng: chạm vào nút Tìm kiếm thì chạy, không có mũi tên để mở menu. -> **Mitigation:** Chấp nhận; menu vẫn mở được bằng chuột hoặc phím ↓. Docs ghi rõ.
- **Risk:** Chép danh sách bộ lọc cũ của query bar bị thiếu điều kiện. -> **Mitigation:** Không xoá khoá cũ; AC-026 chạy trên dữ liệu thật do 3.14 ghi.
- **Risk:** Thay đổi lớn, chạm ba component và khoảng 180 file nguồn. -> **Mitigation:** Plan chia ba phần chạy được riêng theo thứ tự `sd-button`, `sd-query-bar`, `sd-table`; mỗi phần có test xong mới sang phần sau.
- **Risk:** PR #207 đang xung đột với `main` (#208). -> **Mitigation:** Gộp `main` vào nhánh trước khi sửa code (R-030).
- **Risk:** Bảng local có external filter và tự lọc trong `items()`: nay bảng lọc thêm một lần nữa, và nếu dòng không có field đó thì bảng trống. -> **Mitigation:** CHANGELOG nêu riêng trường hợp này: dùng ô `custom`, hoặc bỏ phần tự lọc của ứng dụng (D-019).

## Out of scope (deferred)

- Bộ lọc đã lưu theo tài khoản hoặc chia sẻ - defer until có nơi lưu trên máy chủ.
- Khối nút và bộ lọc đã lưu trên điện thoại - defer until có yêu cầu cho điện thoại.
- Đổi khoá `list.externalFilters` của schema generic - defer until backend có đợt đổi schema.
- Gợi ý từ khoá đã tìm gần đây trong ô nhập - defer until có yêu cầu.

## Phụ lục - decision_coverage

```json
{
 "schema_version": 1,
 "revision": 2,
 "records": [
  {
   "id": "R-001",
   "type": "requirement",
   "statement": "Nút có menu nhưng không gắn (click): bấm là mở menu, không có mũi tên tách riêng. Dấu expand_more nằm trong nút có chữ giữ như hiện nay.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/button",
   "task_refs": []
  },
  {
   "id": "R-002",
   "type": "requirement",
   "statement": "Nút có menu, có gắn (click), openOnHover tắt: bấm phần chính chạy (click) và không mở menu; một nút mũi tên (keyboard_arrow_down) ghép liền bên phải mở menu. Hiện nay (click) của nút có menu không bao giờ chạy. Phần chính dùng đúng htmlType đã đặt; nút mũi tên luôn là type=\"button\". disabled và loading khoá cả hai phần.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/button",
   "task_refs": []
  },
  {
   "id": "R-003",
   "type": "requirement",
   "statement": "Nút có menu, có gắn (click), openOnHover bật: trên thiết bị rê chuột được, không có mũi tên; rê vào 0,2 giây thì menu mở, bấm thì chạy (click), đóng menu và không mở lại cho tới khi con trỏ rời nút rồi quay lại. Trên thiết bị không rê được (media query \"(hover: none)\"), có mũi tên như R-002. Dùng input openOnHover sẵn có, không thêm showOnHover.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/button",
   "task_refs": []
  },
  {
   "id": "R-004",
   "type": "requirement",
   "statement": "Nút có menu, không gắn (click), openOnHover bật: rê vào là mở ngay; bấm khi menu đang mở do rê chuột thì giữ menu mở (hiện nay bấm làm menu đóng), bấm lần nữa thì đóng.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/button",
   "task_refs": []
  },
  {
   "id": "R-005",
   "type": "requirement",
   "statement": "Bàn phím và trình đọc màn hình: Enter và Space chạy (click) nếu có, không thì mở menu; ↓ mở menu ở mục đầu, ↑ ở mục cuối; Esc đóng menu và trả tiêu điểm về phần đã mở nó. Nút mũi tên có tên riêng lấy từ khoá i18n mới. Khi không có mũi tên, phần chính mang aria-haspopup, aria-expanded và một mô tả ẩn cho biết ↓ mở menu. Tooltip của nút không hiện khi menu đang mở.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/button",
   "task_refs": []
  },
  {
   "id": "R-006",
   "type": "requirement",
   "statement": "R-001 đến R-005 áp dụng giống nhau cho menu sd-button-item và cho panel riêng gắn bằng sdQueryPanelButton (menu bộ lọc đã lưu có nút xoá từng dòng). Đổi type giữa \"light\" và \"fill\" lúc đang dùng giữ nguyên thẻ button gốc, không mất tiêu điểm.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/button",
   "task_refs": []
  },
  {
   "id": "R-007",
   "type": "requirement",
   "statement": "sd-query-bar là một ô nhập duy nhất thay cho ô từ khoá, ô \"Thêm điều kiện\" và nút \"+\": icon filter_alt ở đầu, các chip, rồi chỗ gõ chữ. Ô cao 32px với density \"compact\" (bằng ô của Search bar) và 40px với \"comfortable\"; nhiều chip thì xuống dòng, khối nút đứng yên ở hàng đầu. Áp dụng cho cả mode \"inline\" lẫn \"popover\", trong bảng lẫn khi dùng riêng. Placeholder mặc định \"Tìm hoặc thêm bộ lọc…\"; không có showSearch thì \"Thêm bộ lọc…\"; option.searchPlaceholder thắng.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/query-bar",
   "task_refs": []
  },
  {
   "id": "R-008",
   "type": "requirement",
   "statement": "Từ khoá: gõ chữ rồi Enter thì chữ đó thành chip từ khoá và áp dụng ngay. Chỉ có một từ khoá; Enter chữ khác là thay. Chip từ khoá luôn đứng cuối, có icon search, bấm vào để sửa tại chỗ, có nút xoá. Còn field required trống thì chữ vẫn thành chip nhưng chưa áp dụng. Bấm Tìm kiếm khi trong ô còn chữ chưa Enter thì chữ đó được lấy làm từ khoá. Rời ô không làm gì. Không có showSearch thì Enter chọn điều kiện khớp đầu tiên như hiện nay. Model search vẫn là một chuỗi.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/query-bar",
   "task_refs": []
  },
  {
   "id": "R-009",
   "type": "requirement",
   "statement": "Danh sách điều kiện: mở khi bấm vào ô, gõ chữ, hoặc ↓; không mở khi chỉ Tab tới. Khi có chữ và có showSearch, dòng đầu là Tìm “<chữ>” kèm nhãn Enter và đang được chọn, bên dưới là các điều kiện có tên khớp (bỏ dấu). ↓ rồi Enter, hoặc bấm, để chọn điều kiện; chọn xong thì nhập giá trị ngay trong ô (mode \"popover\" thì mở popover của chip). Điều kiện đã có chip không còn trong danh sách.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/query-bar",
   "task_refs": []
  },
  {
   "id": "R-010",
   "type": "requirement",
   "statement": "Ô trống mà nhấn Backspace: lần đầu chọn chip cuối, lần hai mới xoá. Chip của field required không xoá được và luôn có mặt; pinned vẫn dùng được khi ứng dụng tự khai. Trong bảng, mặc định chỉ ghim field required (hiện nay ghim cả các ô lọc đang hiện).",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/query-bar",
   "task_refs": []
  },
  {
   "id": "R-011",
   "type": "requirement",
   "statement": "Search bar và Query bar dùng chung một khối nút tròn cao 32px ở cuối hàng, type light, color primary. applyOn \"commit\": icon bookmark_border, không gắn (click). applyOn \"search\": icon search, bấm là áp dụng. Cả hai bật openOnHover, nên mũi tên chỉ có trên thiết bị cảm ứng và chỉ với \"search\" (R-003). sd-query-bar đứng riêng dùng cùng khối này khi có savedFiltersKey và showSavedFilters.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-012",
   "type": "requirement",
   "statement": "\"Đang lọc\" là có ít nhất một bộ lọc, đã áp dụng hoặc đang nhập, khác giá trị mặc định; tính cả lọc dưới cột và operator, không tính field required. Chữ đang gõ trên Query bar mà chưa Enter cũng không tính, ở đây và ở R-013, vì nó có thể là tên một điều kiện. Ô hidden hoặc disabled, cột hidden trong option và cột có filter.disabled do ứng dụng giữ: không tính là đang lọc. sd-query-bar đứng riêng không có giá trị mặc định, nên đang lọc là có từ khoá hoặc có chip mang giá trị. Đang lọc thì khối nút có chấm đỏ (indicator, màu error) ở cả hai icon, kèm nhãn ẩn \"Đang có bộ lọc\". Cùng điều kiện này mở khoá Bỏ lọc và Lưu bộ lọc hiện tại.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-013",
   "type": "requirement",
   "statement": "applyOn \"search\": khi giá trị đang nhập khác giá trị đã áp dụng, nút Tìm kiếm chuyển từ light sang fill và nhãn ẩn thêm \"Có thay đổi chưa áp dụng\"; đổi về đúng giá trị đã áp dụng thì nút về light. Nút bị khoá khi còn field required trống.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-014",
   "type": "requirement",
   "statement": "Menu theo thứ tự: Bỏ lọc (cleaning_services, màu error), Lưu bộ lọc hiện tại (bookmark_add), đường kẻ, tiêu đề \"Bộ lọc đã lưu\" kèm số đếm n/10, rồi mỗi bộ lọc một dòng (filter_alt, nút xoá delete màu error hiện khi rê chuột hoặc có tiêu điểm). Bỏ lọc và Lưu bị khoá khi không đang lọc. Đủ 10 bộ thì Lưu bị khoá và ghi \"Đã đủ 10\". Danh sách cũ dài hơn 10 vẫn giữ và chọn được. Hoàn tác, hỏi tên, lỗi đọc/ghi và phím trong menu giữ như hiện nay.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-015",
   "type": "requirement",
   "statement": "Không bật bộ lọc đã lưu thì không có menu. \"search\": nút Tìm kiếm, khi đang lọc thì ghép thêm nút Bỏ lọc (close) bên trái. \"commit\": Search bar có nút Bỏ lọc (cleaning_services) chỉ hiện khi đang lọc và luôn giữ chỗ; Query bar có nút close ở mép phải trong ô.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-016",
   "type": "requirement",
   "statement": "Bỏ lọc đưa mọi bộ lọc của bảng về giá trị mặc định, gọi filter.onClearFilter và đọc dữ liệu một lần, kể cả với applyOn \"search\". Field required giữ giá trị đang có, field do ứng dụng giữ (R-012) không đổi. Giống nhau ở cả hai dạng.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-017",
   "type": "requirement",
   "statement": "Bộ lọc đã lưu bật bằng filter.savedFilters: { key }, một danh sách dùng cho cả hai dạng, lưu ở sd-table:savedFilters:<key>; bỏ filter.queryBar.savedFilters. Nội dung lưu: từ khoá, các ô của search.filters, lọc dưới cột và operator; không có sắp xếp, cột, số dòng, trang, và không có field do ứng dụng giữ (R-012); chọn bộ lọc không đổi các field đó. Chọn một bộ lọc thì điền vào và đọc dữ liệu một lần, kể cả với \"search\". Dùng được cả khi bảng chỉ có lọc dưới cột. Chỉ đọc từ option của bảng, không từ SD_TABLE_CONFIGURATION.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-018",
   "type": "requirement",
   "statement": "Bỏ hẳn external filter: filter.externalFilters, externalFilterPerRow, collapsible, externalFilterCollapsed (kể cả trong SD_TABLE_CONFIGURATION.filter), SdTableLayout.externalFilterCollapsed, SdPageList.externalFilterCollapsed, type SdTableExternalFilter và SdTableQuickFilter, filterReq.rawExternalFilter, TableFilterValue.externalFilter, tham số externalFilter của setFilter và externalFilters của SdConvertToPagingReq. Không có bản tương thích: code cũ báo lỗi khi biên dịch.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-019",
   "type": "requirement",
   "statement": "filter.quickSearch đổi tên thành filter.search, gồm containFields, equalFields, placeholder, filters và hideKeyword?: boolean (mặc định false; true thì không có ô từ khoá, dùng cho bảng chỉ có các ô lọc). Các tên đi theo: filterReq.search: { term, filters }, TableFilterValue.search, setFilter({ search }), SdConvertToPagingReq({ search }), SdTableOptionSearch, SdTableSearchFilter, SdTableSearchValue, directive sdTableSearchRightDef; context của onFilter chỉ còn searchValid thay externalFilterValid và quickSearchValid. Khoá i18n quick-search.* giữ nguyên.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-020",
   "type": "requirement",
   "statement": "search.filters nhận đủ loại của external filter cũ: string, number, boolean, date, datetime, daterange, values, lazy-values, custom; mỗi loại tạo ra đúng pagingReq.filters như trước. Mọi loại có default, required, onChange, defaultOperator, và disabled, hidden như dropdown của quick search (boolean hoặc Signal). hidden: true là ẩn hẳn ô, người dùng không bật lại được, giá trị vẫn có tác dụng. invisible: true là ẩn lúc đầu, người dùng bật lại ở Thiết lập › Bộ lọc; required thì luôn hiện, trừ khi hidden. Hai tên này theo columns[].hidden và columns[].invisible. Ở bảng type: \"local\", mọi loại trừ custom đều lọc dòng theo đúng điều kiện mà bảng server sẽ gửi, và ô required còn trống thì bảng không hiện dòng nào. default nhận giá trị hoặc Signal. Template sdTableFilterDef nhận { form, filters, autoId }.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-021",
   "type": "requirement",
   "statement": "Search bar là hàng đầu tiên trong card bảng, một landmark role=\"search\": các ô của search.filters rộng 220px, ô từ khoá, khối nút, đường ngăn, slot sdTableSearchRightDef. Container ≤ 550px thì xếp dọc như hiện nay. Không có viền ngăn với header bảng. Hàng có mặt khi filter.search còn ít nhất một ô đang hiện (từ khoá hoặc ô lọc), hoặc khi bật filter.savedFilters; filter.disabled thì không có.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-022",
   "type": "requirement",
   "statement": "filter.mode: \"search-bar\" | \"query-bar\", mặc định \"search-bar\" thay cho \"default\". Trong Thiết lập › Bộ lọc, hai lựa chọn tên là \"Thanh tìm kiếm\" và \"Thanh bộ lọc\"; phần \"Bộ lọc hiển thị\" chỉ có khi chọn Thanh tìm kiếm. Giá trị \"default\" đã lưu trên trình duyệt được đọc là \"search-bar\".",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-023",
   "type": "requirement",
   "statement": "applyOn \"commit\" (mặc định): chọn hoặc xác nhận giá trị là lọc ngay. applyOn \"search\": mọi thay đổi ở hàng và ở lọc dưới cột (giá trị, operator) chờ bấm Tìm kiếm; hiện nay lọc dưới cột và dropdown của quick search lọc ngay. Enter trong mọi ô chữ và ô số chạy như bấm Tìm kiếm. Bỏ lọc, chọn bộ lọc đã lưu và nút Tải lại áp dụng ngay; hàm reload() thì đọc bằng giá trị đã áp dụng (với \"commit\", cả hai như 3.14). onChange của từng ô chạy ngay khi người dùng đổi giá trị, không chờ Tìm kiếm, ở cả hai dạng; trong bottom sheet của điện thoại thì sau khi bấm Áp dụng. Đổi trang, sắp xếp thì không áp dụng phần đang nhập. Bảng không có hàng Search bar (R-021) thì luôn chạy như \"commit\".",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-024",
   "type": "requirement",
   "statement": "Query bar không bao giờ có hàng lọc dưới cột; mọi cột lọc được đều là điều kiện trên thanh; cột trùng field với một ô của search.filters thì chỉ có chip khi đang có giá trị. Search bar có hàng lọc dưới cột theo filter.hideInlineFilter như hiện nay. hideInlineFilter chỉ có tác dụng với Search bar; hiện nay true cũng loại các cột khỏi Query bar.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-025",
   "type": "requirement",
   "statement": "Người dùng đổi dạng trong Thiết lập: điều kiện nào dạng mới hiện được thì giữ nguyên. Điều kiện không hiện được (cột khi Search bar tắt lọc dưới cột; ô custom, cột dùng template, field trong queryBar.exclude khi sang Query bar) về giá trị mặc định, và có toast nêu tên các điều kiện đã bỏ. Field required và hidden giữ giá trị. Chọn bộ lọc đã lưu, mở liên kết hoặc đọc cache có điều kiện không hiện được thì làm như vậy.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-026",
   "type": "requirement",
   "statement": "Hàng tiêu đề cột cao 40px khi bảng không có hàng lọc dưới cột, thay cho 56px; tiêu đề hai dòng thì hàng tự cao lên. Áp dụng cho Query bar, Search bar tắt lọc dưới cột và bảng filter.disabled. Bảng có lọc dưới cột giữ tổng 88px. Cột có filter.disabled, cột không lọc được vẫn có ô xám để hàng lọc đều nhau.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-027",
   "type": "requirement",
   "statement": "Dữ liệu người dùng đã lưu bằng bản đã phát hành vẫn dùng được: cache giá trị lọc và liên kết syncQueryParams có phần external filter được đọc vào search.filters; lựa chọn bật/tắt ô lọc giữ nguyên; danh sách ở sd-query-bar:savedFilters:sd-table:<key> được chép một lần sang danh sách mới khi danh sách mới chưa có, bản cũ không bị xoá. Từ đây bảng chỉ ghi định dạng mới.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-028",
   "type": "requirement",
   "statement": "Điện thoại và chế độ card giữ giao diện hiện nay (ô từ khoá, chip, bottom sheet), đọc từ filter.search và cột. Hàng đầu có ô từ khoá, các ô values hoặc lazy-values đang required, và slot phải; mọi ô lọc khác nằm ở bottom sheet, và ở hàng chip khi bảng có card; không có khối nút, không có bộ lọc đã lưu, áp dụng ngay.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-029",
   "type": "requirement",
   "statement": "Consumer trong repo chuyển theo: entity-picker, module generic, sd-page-list, pattern shell và các màn order, approval, category, customer, product, showcase, docs. Khoá list.externalFilters trong schema backend của module generic giữ nguyên tên, chỉ ánh xạ sang filter.search.filters. Hành vi lọc của các màn này không đổi.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "R-030",
   "type": "requirement",
   "statement": "Theo quy trình repo: sửa ở versions/v19 rồi npm run sync; gộp main (#208) vào nhánh trước; CHANGELOG [Unreleased] mô tả thay đổi so với bản 3.14, có bảng chuyển đổi từng option, không nhắc những tên chỉ từng có trên nhánh này rồi bị bỏ; cập nhật sd-table.md, sd-query-bar.md, sd-button.md, sd-page-list.md, sd-generic.md và showcase; khoá i18n mới có đủ 5 ngôn ngữ.",
   "source": "explicit-user",
   "status": "active",
   "owner_repository_id": "sdcorejs-angular",
   "owner_module_id": "components/table",
   "task_refs": []
  },
  {
   "id": "AC-001",
   "type": "acceptance-criterion",
   "statement": "Render sd-button có menu, không gắn (click), openOnHover tắt rồi bật; bấm nút; rê chuột vào rồi bấm → không có mũi tên tách riêng; openOnHover tắt: bấm mở menu; bật: rê vào mở ngay, bấm lần đầu menu vẫn mở, bấm lần hai menu đóng",
   "behavior": "Render sd-button có menu, không gắn (click), openOnHover tắt rồi bật; bấm nút; rê chuột vào rồi bấm",
   "expected_result": "không có mũi tên tách riêng; openOnHover tắt: bấm mở menu; bật: rê vào mở ngay, bấm lần đầu menu vẫn mở, bấm lần hai menu đóng",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-001",
    "R-004"
   ],
   "task_refs": []
  },
  {
   "id": "AC-002",
   "type": "acceptance-criterion",
   "statement": "Render sd-button có menu, có gắn (click), openOnHover tắt, htmlType \"submit\", trong form; bấm phần chính; bấm mũi tên; đặt disabled rồi loading → bấm phần chính phát click đúng một lần, submit form và không mở menu; mũi tên mở menu, không phát click và không submit; disabled hoặc loading thì cả hai phần không làm gì",
   "behavior": "Render sd-button có menu, có gắn (click), openOnHover tắt, htmlType \"submit\", trong form; bấm phần chính; bấm mũi tên; đặt disabled rồi loading",
   "expected_result": "bấm phần chính phát click đúng một lần, submit form và không mở menu; mũi tên mở menu, không phát click và không submit; disabled hoặc loading thì cả hai phần không làm gì",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-002"
   ],
   "task_refs": []
  },
  {
   "id": "AC-003",
   "type": "acceptance-criterion",
   "statement": "Render như AC-002 với openOnHover bật, giả lập \"(hover: hover)\" rồi \"(hover: none)\"; rê 60 ms, rê 250 ms, bấm, rời nút rồi quay lại → \"hover\": không có mũi tên; 60 ms không mở, 250 ms mở; bấm phát click, đóng menu và menu không mở lại khi chuột còn trên nút; rời rồi quay lại thì mở được; \"none\": có mũi tên và chạm mũi tên mở menu",
   "behavior": "Render như AC-002 với openOnHover bật, giả lập \"(hover: hover)\" rồi \"(hover: none)\"; rê 60 ms, rê 250 ms, bấm, rời nút rồi quay lại",
   "expected_result": "\"hover\": không có mũi tên; 60 ms không mở, 250 ms mở; bấm phát click, đóng menu và menu không mở lại khi chuột còn trên nút; rời rồi quay lại thì mở được; \"none\": có mũi tên và chạm mũi tên mở menu",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-003"
   ],
   "task_refs": []
  },
  {
   "id": "AC-004",
   "type": "acceptance-criterion",
   "statement": "Dùng bàn phím trên cả bốn tổ hợp (có/không (click), openOnHover tắt/bật): Enter, Space, ↓, ↑, Esc; đọc tên và thuộc tính ARIA; mở menu khi nút có tooltip → phím chạy đúng R-005; tiêu điểm quay về phần đã mở menu; mũi tên có tên riêng; nút không có mũi tên có aria-haspopup, aria-expanded và mô tả về phím ↓; menu mở thì không có tooltip",
   "behavior": "Dùng bàn phím trên cả bốn tổ hợp (có/không (click), openOnHover tắt/bật): Enter, Space, ↓, ↑, Esc; đọc tên và thuộc tính ARIA; mở menu khi nút có tooltip",
   "expected_result": "phím chạy đúng R-005; tiêu điểm quay về phần đã mở menu; mũi tên có tên riêng; nút không có mũi tên có aria-haspopup, aria-expanded và mô tả về phím ↓; menu mở thì không có tooltip",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-005"
   ],
   "task_refs": []
  },
  {
   "id": "AC-005",
   "type": "acceptance-criterion",
   "statement": "Lặp AC-001 đến AC-004 với panel gắn bằng sdQueryPanelButton; đặt tiêu điểm vào nút rồi đổi type light → fill → light → kết quả giống menu sd-button-item; thẻ button trước và sau là cùng một phần tử và vẫn giữ tiêu điểm",
   "behavior": "Lặp AC-001 đến AC-004 với panel gắn bằng sdQueryPanelButton; đặt tiêu điểm vào nút rồi đổi type light → fill → light",
   "expected_result": "kết quả giống menu sd-button-item; thẻ button trước và sau là cùng một phần tử và vẫn giữ tiêu điểm",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-006"
   ],
   "task_refs": []
  },
  {
   "id": "AC-006",
   "type": "acceptance-criterion",
   "statement": "Render sd-query-bar ở mode inline và popover, density compact và comfortable, có và không có showSearch, với 0, 2 và 8 chip → chỉ có một ô nhập, không còn ô tìm riêng, ô Thêm điều kiện hay nút \"+\"; ô cao 32px và 40px khi một hàng; nhiều chip thì xuống dòng và khối nút ở hàng đầu; placeholder đúng R-007",
   "behavior": "Render sd-query-bar ở mode inline và popover, density compact và comfortable, có và không có showSearch, với 0, 2 và 8 chip",
   "expected_result": "chỉ có một ô nhập, không còn ô tìm riêng, ô Thêm điều kiện hay nút \"+\"; ô cao 32px và 40px khi một hàng; nhiều chip thì xuống dòng và khối nút ở hàng đầu; placeholder đúng R-007",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-007"
   ],
   "task_refs": []
  },
  {
   "id": "AC-007",
   "type": "acceptance-criterion",
   "statement": "Gõ \"an phát\" rồi Enter; gõ chữ khác rồi Enter; bấm chip từ khoá để sửa; gõ chữ rồi bấm Tìm kiếm mà không Enter; gõ rồi rời ô; thêm một điều kiện sau khi có từ khoá → luôn chỉ có một chip từ khoá mang chữ mới nhất và đứng cuối; mỗi lần Enter áp dụng một lần; Tìm kiếm lấy chữ đang gõ; rời ô không áp dụng; điều kiện mới đứng trước chip từ khoá; model search là chuỗi",
   "behavior": "Gõ \"an phát\" rồi Enter; gõ chữ khác rồi Enter; bấm chip từ khoá để sửa; gõ chữ rồi bấm Tìm kiếm mà không Enter; gõ rồi rời ô; thêm một điều kiện sau khi có từ khoá",
   "expected_result": "luôn chỉ có một chip từ khoá mang chữ mới nhất và đứng cuối; mỗi lần Enter áp dụng một lần; Tìm kiếm lấy chữ đang gõ; rời ô không áp dụng; điều kiện mới đứng trước chip từ khoá; model search là chuỗi",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-008"
   ],
   "task_refs": []
  },
  {
   "id": "AC-008",
   "type": "acceptance-criterion",
   "statement": "Tab vào ô; bấm vào ô; gõ \"khu\"; ↓ rồi Enter; chọn điều kiện ở mode inline và popover; làm lại với showSearch tắt → Tab không mở danh sách, bấm thì mở; có dòng Tìm “khu” đang được chọn và điều kiện \"Khu vực\"; ↓ Enter chọn điều kiện và đưa tiêu điểm vào chỗ nhập giá trị; showSearch tắt: không có dòng Tìm, Enter chọn điều kiện đầu",
   "behavior": "Tab vào ô; bấm vào ô; gõ \"khu\"; ↓ rồi Enter; chọn điều kiện ở mode inline và popover; làm lại với showSearch tắt",
   "expected_result": "Tab không mở danh sách, bấm thì mở; có dòng Tìm “khu” đang được chọn và điều kiện \"Khu vực\"; ↓ Enter chọn điều kiện và đưa tiêu điểm vào chỗ nhập giá trị; showSearch tắt: không có dòng Tìm, Enter chọn điều kiện đầu",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-009"
   ],
   "task_refs": []
  },
  {
   "id": "AC-009",
   "type": "acceptance-criterion",
   "statement": "Nhấn Backspace hai lần khi ô trống, với chip cuối thường và chip required; render bảng Query bar có ô lọc đang hiện, có field required, có và không có queryBar.pinned → lần một chọn chip, lần hai xoá; chip required không xoá được; mặc định chỉ field required có chip sẵn; có pinned thì theo pinned",
   "behavior": "Nhấn Backspace hai lần khi ô trống, với chip cuối thường và chip required; render bảng Query bar có ô lọc đang hiện, có field required, có và không có queryBar.pinned",
   "expected_result": "lần một chọn chip, lần hai xoá; chip required không xoá được; mặc định chỉ field required có chip sẵn; có pinned thì theo pinned",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-010"
   ],
   "task_refs": []
  },
  {
   "id": "AC-010",
   "type": "acceptance-criterion",
   "statement": "Render Search bar và Query bar với applyOn \"commit\" và \"search\", có savedFilters; giả lập thiết bị rê được và cảm ứng → hai dạng có cùng một khối nút: icon bookmark_border hoặc search, cao 32px; rê chuột mở menu; chỉ \"search\" trên cảm ứng có mũi tên; bấm Tìm kiếm áp dụng một lần và không mở menu",
   "behavior": "Render Search bar và Query bar với applyOn \"commit\" và \"search\", có savedFilters; giả lập thiết bị rê được và cảm ứng",
   "expected_result": "hai dạng có cùng một khối nút: icon bookmark_border hoặc search, cao 32px; rê chuột mở menu; chỉ \"search\" trên cảm ứng có mũi tên; bấm Tìm kiếm áp dụng một lần và không mở menu",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-011"
   ],
   "task_refs": []
  },
  {
   "id": "AC-011",
   "type": "acceptance-criterion",
   "statement": "Với từng applyOn ở từng dạng: chưa lọc; đặt một giá trị; áp dụng; chỉ lọc dưới cột; chỉ đổi operator; bảng có giá trị mặc định khác rỗng; chỉ đổi field required → có chấm đỏ đúng khi một bộ lọc không required khác mặc định, dù đã áp dụng hay chưa; Bỏ lọc và Lưu mở khoá đúng lúc có chấm; bảng đang ở mặc định khác rỗng thì không có chấm; nhãn \"Đang có bộ lọc\" nằm trong aria-describedby",
   "behavior": "Với từng applyOn ở từng dạng: chưa lọc; đặt một giá trị; áp dụng; chỉ lọc dưới cột; chỉ đổi operator; bảng có giá trị mặc định khác rỗng; chỉ đổi field required",
   "expected_result": "có chấm đỏ đúng khi một bộ lọc không required khác mặc định, dù đã áp dụng hay chưa; Bỏ lọc và Lưu mở khoá đúng lúc có chấm; bảng đang ở mặc định khác rỗng thì không có chấm; nhãn \"Đang có bộ lọc\" nằm trong aria-describedby",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-012",
    "R-014"
   ],
   "task_refs": []
  },
  {
   "id": "AC-012",
   "type": "acceptance-criterion",
   "statement": "applyOn \"search\": đổi một giá trị; đổi về như cũ; đổi rồi bấm Tìm kiếm; bỏ hết điều kiện mà chưa bấm; để trống field required → đổi: nút fill có chấm; về như cũ: nút light; sau khi bấm: light có chấm; bỏ hết chưa bấm: fill có chấm; field required trống: nút bị khoá",
   "behavior": "applyOn \"search\": đổi một giá trị; đổi về như cũ; đổi rồi bấm Tìm kiếm; bỏ hết điều kiện mà chưa bấm; để trống field required",
   "expected_result": "đổi: nút fill có chấm; về như cũ: nút light; sau khi bấm: light có chấm; bỏ hết chưa bấm: fill có chấm; field required trống: nút bị khoá",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-013"
   ],
   "task_refs": []
  },
  {
   "id": "AC-013",
   "type": "acceptance-criterion",
   "statement": "Mở menu khi chưa lọc, khi đang lọc, khi có 9, 10 và 12 bộ; lưu bộ thứ 10; xoá rồi Hoàn tác; đi hết menu bằng phím → thứ tự mục đúng R-014; Bỏ lọc màu error; số đếm 9/10, 10/10, 12/10; từ 10 trở lên Lưu bị khoá kèm \"Đã đủ 10\"; cả 12 bộ vẫn chọn được; phím và Hoàn tác như trước",
   "behavior": "Mở menu khi chưa lọc, khi đang lọc, khi có 9, 10 và 12 bộ; lưu bộ thứ 10; xoá rồi Hoàn tác; đi hết menu bằng phím",
   "expected_result": "thứ tự mục đúng R-014; Bỏ lọc màu error; số đếm 9/10, 10/10, 12/10; từ 10 trở lên Lưu bị khoá kèm \"Đã đủ 10\"; cả 12 bộ vẫn chọn được; phím và Hoàn tác như trước",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-014"
   ],
   "task_refs": []
  },
  {
   "id": "AC-014",
   "type": "acceptance-criterion",
   "statement": "Render không có savedFilters, từng applyOn ở từng dạng; đặt rồi bỏ một giá trị; đo vị trí các ô → không có menu; nút đúng R-015; nút Bỏ lọc hiện hay ẩn không làm ô nào đổi chỗ",
   "behavior": "Render không có savedFilters, từng applyOn ở từng dạng; đặt rồi bỏ một giá trị; đo vị trí các ô",
   "expected_result": "không có menu; nút đúng R-015; nút Bỏ lọc hiện hay ẩn không làm ô nào đổi chỗ",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-015"
   ],
   "task_refs": []
  },
  {
   "id": "AC-015",
   "type": "acceptance-criterion",
   "statement": "Đặt giá trị ở từ khoá, ô lọc, lọc dưới cột có operator một field required và một ô hidden có giá trị khác mặc định, có giá trị chưa áp dụng; bấm Bỏ lọc ở cả hai dạng và hai applyOn → mọi bộ lọc về mặc định, field required và ô hidden giữ giá trị; onClearFilter gọi một lần; đọc dữ liệu một lần; không còn thay đổi chờ áp dụng",
   "behavior": "Đặt giá trị ở từ khoá, ô lọc, lọc dưới cột có operator một field required và một ô hidden có giá trị khác mặc định, có giá trị chưa áp dụng; bấm Bỏ lọc ở cả hai dạng và hai applyOn",
   "expected_result": "mọi bộ lọc về mặc định, field required và ô hidden giữ giá trị; onClearFilter gọi một lần; đọc dữ liệu một lần; không còn thay đổi chờ áp dụng",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-016"
   ],
   "task_refs": []
  },
  {
   "id": "AC-016",
   "type": "acceptance-criterion",
   "statement": "Lưu ở Search bar (từ khoá, ô chữ, nhiều giá trị, khoảng ngày, lọc dưới cột có operator), chuyển sang Query bar rồi chọn; làm ngược lại; tạo lại bảng cùng key; bảng chỉ có lọc dưới cột → hai dạng thấy cùng danh sách; giá trị và pagingReq sau khi chọn giống nhau ở hai dạng; ngày là Date; đọc dữ liệu một lần với cả hai applyOn; queryBar.savedFilters không còn trong type",
   "behavior": "Lưu ở Search bar (từ khoá, ô chữ, nhiều giá trị, khoảng ngày, lọc dưới cột có operator), chuyển sang Query bar rồi chọn; làm ngược lại; tạo lại bảng cùng key; bảng chỉ có lọc dưới cột",
   "expected_result": "hai dạng thấy cùng danh sách; giá trị và pagingReq sau khi chọn giống nhau ở hai dạng; ngày là Date; đọc dữ liệu một lần với cả hai applyOn; queryBar.savedFilters không còn trong type",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-017"
   ],
   "task_refs": []
  },
  {
   "id": "AC-017",
   "type": "acceptance-criterion",
   "statement": "Biên dịch thư viện; biên dịch một option dùng từng tên đã bỏ ở R-018 và R-019; tìm các tên đó trong source, docs và showcase → thư viện build được; mỗi tên cũ báo lỗi biên dịch; ngoài phần đọc dữ liệu cũ (R-027), khoá schema generic (R-029) và CHANGELOG thì không còn tên cũ",
   "behavior": "Biên dịch thư viện; biên dịch một option dùng từng tên đã bỏ ở R-018 và R-019; tìm các tên đó trong source, docs và showcase",
   "expected_result": "thư viện build được; mỗi tên cũ báo lỗi biên dịch; ngoài phần đọc dữ liệu cũ (R-027), khoá schema generic (R-029) và CHANGELOG thì không còn tên cũ",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-018",
    "R-019"
   ],
   "task_refs": []
  },
  {
   "id": "AC-018",
   "type": "acceptance-criterion",
   "statement": "Chạy cùng bộ giá trị qua SdConvertToPagingReq cho từng loại của search.filters, gồm string EQUAL có dấu phẩy, khoảng ngày theo múi giờ và giá trị mảng; chạy từ khoá, dropdown values và lọc dưới cột qua lọc local; so với external filter và quick search ở 3.14 → cùng tập điều kiện trong pagingReq.filters; các dòng còn lại của bảng local trùng với 3.14",
   "behavior": "Chạy cùng bộ giá trị qua SdConvertToPagingReq cho từng loại của search.filters, gồm string EQUAL có dấu phẩy, khoảng ngày theo múi giờ và giá trị mảng; chạy từ khoá, dropdown values và lọc dưới cột qua lọc local; so với external filter và quick search ở 3.14",
   "expected_result": "cùng tập điều kiện trong pagingReq.filters; các dòng còn lại của bảng local trùng với 3.14",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-020"
   ],
   "task_refs": []
  },
  {
   "id": "AC-019",
   "type": "acceptance-criterion",
   "statement": "Render search.filters với disabled, hidden, invisible (hidden và disabled cả dạng Signal), required cùng invisible; bật ô invisible trong Thiết lập; template sdTableFilterDef → hidden: không có ô và không có trong Thiết lập, giá trị vẫn gửi; invisible: không hiện lúc đầu, bật lên thì hiện và được nhớ; required cùng invisible vẫn hiện; template nhận form, filters, autoId",
   "behavior": "Render search.filters với disabled, hidden, invisible (hidden và disabled cả dạng Signal), required cùng invisible; bật ô invisible trong Thiết lập; template sdTableFilterDef",
   "expected_result": "hidden: không có ô và không có trong Thiết lập, giá trị vẫn gửi; invisible: không hiện lúc đầu, bật lên thì hiện và được nhớ; required cùng invisible vẫn hiện; template nhận form, filters, autoId",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-020"
   ],
   "task_refs": []
  },
  {
   "id": "AC-020",
   "type": "acceptance-criterion",
   "statement": "Render Search bar đủ thành phần; chỉ có ô lọc và hideKeyword; chỉ có từ khoá; không có search; không có search nhưng có savedFilters; filter.disabled; container 1200px và 500px → thứ tự và một role=\"search\" đúng R-021; hideKeyword thì không có ô từ khoá; hàng có hoặc không đúng R-021; 500px xếp dọc, ô rộng 100%",
   "behavior": "Render Search bar đủ thành phần; chỉ có ô lọc và hideKeyword; chỉ có từ khoá; không có search; không có search nhưng có savedFilters; filter.disabled; container 1200px và 500px",
   "expected_result": "thứ tự và một role=\"search\" đúng R-021; hideKeyword thì không có ô từ khoá; hàng có hoặc không đúng R-021; 500px xếp dọc, ô rộng 100%",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-021"
   ],
   "task_refs": []
  },
  {
   "id": "AC-021",
   "type": "acceptance-criterion",
   "statement": "Không đặt mode; đặt từng mode; mở Thiết lập › Bộ lọc; nạp lựa chọn đã lưu là \"default\" và \"query-bar\"; modeSelectable false → mặc định là Search bar; tên hai lựa chọn đúng; \"Bộ lọc hiển thị\" chỉ có với Thanh tìm kiếm; \"default\" đã lưu thành Search bar và không làm nút Thiết lập có chấm",
   "behavior": "Không đặt mode; đặt từng mode; mở Thiết lập › Bộ lọc; nạp lựa chọn đã lưu là \"default\" và \"query-bar\"; modeSelectable false",
   "expected_result": "mặc định là Search bar; tên hai lựa chọn đúng; \"Bộ lọc hiển thị\" chỉ có với Thanh tìm kiếm; \"default\" đã lưu thành Search bar và không làm nút Thiết lập có chấm",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-022"
   ],
   "task_refs": []
  },
  {
   "id": "AC-022",
   "type": "acceptance-criterion",
   "statement": "applyOn \"search\": đổi ô lọc, dropdown, lọc dưới cột, operator; rồi đổi trang, sắp xếp; rồi lần lượt Enter trong ô từ khoá, ô chữ, ô dưới cột; Tải lại; bấm Tìm kiếm. Bảng chỉ có lọc dưới cột với applyOn \"search\". Lặp lại với \"commit\" → \"search\": trước khi bấm không có lần đọc nào vì đổi bộ lọc, đổi trang và sắp xếp đọc bằng giá trị đã áp dụng; Enter, Tải lại, Tìm kiếm áp dụng tất cả trong một lần đọc; bảng chỉ có lọc dưới cột lọc ngay; \"commit\": mỗi thay đổi lọc ngay như 3.14",
   "behavior": "applyOn \"search\": đổi ô lọc, dropdown, lọc dưới cột, operator; rồi đổi trang, sắp xếp; rồi lần lượt Enter trong ô từ khoá, ô chữ, ô dưới cột; Tải lại; bấm Tìm kiếm. Bảng chỉ có lọc dưới cột với applyOn \"search\". Lặp lại với \"commit\"",
   "expected_result": "\"search\": trước khi bấm không có lần đọc nào vì đổi bộ lọc, đổi trang và sắp xếp đọc bằng giá trị đã áp dụng; Enter, Tải lại, Tìm kiếm áp dụng tất cả trong một lần đọc; bảng chỉ có lọc dưới cột lọc ngay; \"commit\": mỗi thay đổi lọc ngay như 3.14",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-023"
   ],
   "task_refs": []
  },
  {
   "id": "AC-023",
   "type": "acceptance-criterion",
   "statement": "Render Query bar và Search bar với hideInlineFilter không đặt, true và \"auto\" → Query bar không có hàng lọc dưới cột và có đủ điều kiện theo cột trong mọi trường hợp, trừ cột trùng field với một ô lọc và đang không có giá trị; Search bar theo hideInlineFilter như trước",
   "behavior": "Render Query bar và Search bar với hideInlineFilter không đặt, true và \"auto\"",
   "expected_result": "Query bar không có hàng lọc dưới cột và có đủ điều kiện theo cột trong mọi trường hợp, trừ cột trùng field với một ô lọc và đang không có giá trị; Search bar theo hideInlineFilter như trước",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-024"
   ],
   "task_refs": []
  },
  {
   "id": "AC-024",
   "type": "acceptance-criterion",
   "statement": "Đặt lọc ở cột, ô custom, ô required, ô hidden rồi đổi dạng qua lại trong Thiết lập, với hideInlineFilter true và không; chọn bộ lọc đã lưu, mở liên kết và đọc cache có điều kiện không hiện được → điều kiện hiện được giữ nguyên; điều kiện không hiện được về mặc định và có trong toast; required và hidden giữ giá trị",
   "behavior": "Đặt lọc ở cột, ô custom, ô required, ô hidden rồi đổi dạng qua lại trong Thiết lập, với hideInlineFilter true và không; chọn bộ lọc đã lưu, mở liên kết và đọc cache có điều kiện không hiện được",
   "expected_result": "điều kiện hiện được giữ nguyên; điều kiện không hiện được về mặc định và có trong toast; required và hidden giữ giá trị",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-025"
   ],
   "task_refs": []
  },
  {
   "id": "AC-025",
   "type": "acceptance-criterion",
   "statement": "Đo hàng tiêu đề ở Query bar, Search bar có và không có lọc dưới cột, filter.disabled, tiêu đề hai dòng, header nhóm, fillWhenEmpty → 40px khi không có hàng lọc; tiêu đề hai dòng không bị cắt; có hàng lọc: tổng 88px; ô xám có ở cột không lọc được; header nhóm và fillWhenEmpty không vỡ",
   "behavior": "Đo hàng tiêu đề ở Query bar, Search bar có và không có lọc dưới cột, filter.disabled, tiêu đề hai dòng, header nhóm, fillWhenEmpty",
   "expected_result": "40px khi không có hàng lọc; tiêu đề hai dòng không bị cắt; có hàng lọc: tổng 88px; ô xám có ở cột không lọc được; header nhóm và fillWhenEmpty không vỡ",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-026"
   ],
   "task_refs": []
  },
  {
   "id": "AC-026",
   "type": "acceptance-criterion",
   "statement": "Nạp localStorage và URL do 3.14 ghi: cache có quickSearch và externalFilter, inlineExternal, liên kết có phần e, danh sách bộ lọc của query bar; mở bảng hai lần → giá trị, ô đang bật và liên kết cho kết quả lọc như 3.14; danh sách cũ có trong menu đúng một lần; xoá một bộ rồi mở lại thì bộ đó không quay lại; khoá cũ không bị xoá",
   "behavior": "Nạp localStorage và URL do 3.14 ghi: cache có quickSearch và externalFilter, inlineExternal, liên kết có phần e, danh sách bộ lọc của query bar; mở bảng hai lần",
   "expected_result": "giá trị, ô đang bật và liên kết cho kết quả lọc như 3.14; danh sách cũ có trong menu đúng một lần; xoá một bộ rồi mở lại thì bộ đó không quay lại; khoá cũ không bị xoá",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-027"
   ],
   "task_refs": []
  },
  {
   "id": "AC-027",
   "type": "acceptance-criterion",
   "statement": "Render trên điện thoại, có và không có card, với search có từ khoá, đủ loại ô lọc (ô values có và không required), slot phải và cột; đặt applyOn \"search\" và savedFilters → hàng đầu có ô từ khoá, ô values required và slot phải; ô khác ở bottom sheet, và ở hàng chip khi có card; không có khối nút; chọn là lọc ngay",
   "behavior": "Render trên điện thoại, có và không có card, với search có từ khoá, đủ loại ô lọc (ô values có và không required), slot phải và cột; đặt applyOn \"search\" và savedFilters",
   "expected_result": "hàng đầu có ô từ khoá, ô values required và slot phải; ô khác ở bottom sheet, và ở hàng chip khi có card; không có khối nút; chọn là lọc ngay",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-028"
   ],
   "task_refs": []
  },
  {
   "id": "AC-028",
   "type": "acceptance-criterion",
   "statement": "Chạy test của entity-picker, generic, page-list, pattern; chạy pattern:docs --check; mở các màn pattern và showcase → pass; pagingReq của các màn không đổi; schema generic vẫn nhận list.externalFilters; không có lỗi console",
   "behavior": "Chạy test của entity-picker, generic, page-list, pattern; chạy pattern:docs --check; mở các màn pattern và showcase",
   "expected_result": "pass; pagingReq của các màn không đổi; schema generic vẫn nhận list.externalFilters; không có lỗi console",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-029"
   ],
   "task_refs": []
  },
  {
   "id": "AC-029",
   "type": "acceptance-criterion",
   "statement": "Chạy cổng kiểm tra của repo sau rollout → full test v19 có coverage, build v19, check:sync, test:scripts pass; build và test v20 đến v22 pass; lint không có finding trên dòng thêm hoặc sửa; docs và CHANGELOG đúng R-030",
   "behavior": "Chạy cổng kiểm tra của repo sau rollout",
   "expected_result": "full test v19 có coverage, build v19, check:sync, test:scripts pass; build và test v20 đến v22 pass; lint không có finding trên dòng thêm hoặc sửa; docs và CHANGELOG đúng R-030",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-030"
   ],
   "task_refs": []
  },
  {
   "id": "AC-030",
   "type": "acceptance-criterion",
   "statement": "So showcase với canvas ở desktop: hai dạng, hai applyOn, có và không có lọc dưới cột, menu, các trạng thái của khối nút, sd-button có menu → giao diện khớp các artboard Two-modes-search-bar, Two-modes-query-bar, Two-modes-search-bar-no-inline, Two-modes-clear-button, Button-with-menu, Query-bar-states",
   "behavior": "So showcase với canvas ở desktop: hai dạng, hai applyOn, có và không có lọc dưới cột, menu, các trạng thái của khối nút, sd-button có menu",
   "expected_result": "giao diện khớp các artboard Two-modes-search-bar, Two-modes-query-bar, Two-modes-search-bar-no-inline, Two-modes-clear-button, Button-with-menu, Query-bar-states",
   "verification_kind": "manual",
   "blocking": true,
   "requirement_refs": [
    "R-007",
    "R-011",
    "R-014",
    "R-021",
    "R-026"
   ],
   "task_refs": []
  },
  {
   "id": "AC-031",
   "type": "acceptance-criterion",
   "statement": "Thử khối nút và menu bằng một trình đọc màn hình và trên một thiết bị cảm ứng thật → đọc được tên nút, trạng thái lọc, trạng thái chưa áp dụng và cách mở menu; chạm mũi tên mở được menu",
   "behavior": "Thử khối nút và menu bằng một trình đọc màn hình và trên một thiết bị cảm ứng thật",
   "expected_result": "đọc được tên nút, trạng thái lọc, trạng thái chưa áp dụng và cách mở menu; chạm mũi tên mở được menu",
   "verification_kind": "manual",
   "blocking": true,
   "requirement_refs": [
    "R-005",
    "R-011",
    "R-012"
   ],
   "task_refs": []
  },
  {
   "id": "AC-032",
   "type": "acceptance-criterion",
   "statement": "Bảng type: \"local\" có từng loại của search.filters (kể cả custom, khoảng ngày theo múi giờ, string EQUAL có dấu phẩy) và bảng cây tĩnh; đặt từng giá trị ở cả hai dạng → các dòng còn lại đúng với điều kiện mà SdConvertToPagingReq tạo ra cho cùng giá trị; ô custom không lọc dòng; ô required trống thì không có dòng; bảng cây tìm cả trong cây con",
   "behavior": "Bảng type: \"local\" có từng loại của search.filters (kể cả custom, khoảng ngày theo múi giờ, string EQUAL có dấu phẩy) và bảng cây tĩnh; đặt từng giá trị ở cả hai dạng",
   "expected_result": "các dòng còn lại đúng với điều kiện mà SdConvertToPagingReq tạo ra cho cùng giá trị; ô custom không lọc dòng; ô required trống thì không có dòng; bảng cây tìm cả trong cây con",
   "verification_kind": "automated",
   "blocking": true,
   "requirement_refs": [
    "R-020"
   ],
   "task_refs": []
  },
  {
   "id": "A-001",
   "type": "assumption",
   "statement": "sd-button biết được (click) có được gắn hay không mà không cần thêm input. Cách làm: giữ output() và đếm người nghe ở chính output đó.",
   "source": "inferred",
   "confidence": "high",
   "status": "proposed",
   "blocking": false,
   "evidence_refs": [
    "components/button/src/button.component.ts#click"
   ],
   "consequence_if_wrong": "Phải thêm một input để bật phần bấm riêng và đổi R-002, R-003",
   "validation_method": "Đã thử trên v19; v20 đến v22 chạy ở cổng kiểm tra cuối (AC-029)",
   "owner": "implementer",
   "rationale": "Đã chạy thử trên v19 ở bước kiến trúc",
   "impacted_refs": [
    "R-002",
    "R-003"
   ]
  },
  {
   "id": "A-002",
   "type": "assumption",
   "statement": "Định dạng bộ lọc đã lưu của bảng chứa đủ mọi điều kiện của Query bar, vì Query bar trong bảng chỉ là một cách hiện TableFilterValue và luôn dùng AND.",
   "source": "inferred",
   "confidence": "high",
   "status": "proposed",
   "blocking": false,
   "evidence_refs": [
    "components/table/src/services/table-filter/table-query-bar.util.ts"
   ],
   "consequence_if_wrong": "Không dùng chung được một danh sách cho hai dạng",
   "validation_method": "AC-016",
   "owner": "implementer",
   "rationale": "Đọc từ code hiện tại, chưa chạy thử",
   "impacted_refs": [
    "R-017"
   ]
  },
  {
   "id": "A-003",
   "type": "assumption",
   "statement": "Danh sách cũ của query bar (SdQuery) chuyển được sang TableFilterValue bằng phần chuyển chip thành giá trị đang có; điều kiện của field không còn thì bỏ.",
   "source": "inferred",
   "confidence": "medium",
   "status": "proposed",
   "blocking": false,
   "evidence_refs": [
    "components/table/src/services/table-filter/table-query-bar.util.ts"
   ],
   "consequence_if_wrong": "Bộ lọc cũ bị thiếu điều kiện, hoặc phải bỏ phần chép danh sách",
   "validation_method": "AC-026",
   "owner": "implementer",
   "rationale": "Đọc từ code hiện tại, chưa chạy thử",
   "impacted_refs": [
    "R-027"
   ]
  },
  {
   "id": "A-004",
   "type": "assumption",
   "statement": "sd-query-bar dùng riêng chỉ đổi phần nhập và menu; filters, logic, search, apply, savedFiltersKey và applyOn mặc định \"search\" giữ nguyên nên màn đang dùng không phải sửa code.",
   "source": "inferred",
   "confidence": "high",
   "status": "proposed",
   "blocking": false,
   "evidence_refs": [
    "components/query-bar/src/query-bar.component.ts"
   ],
   "consequence_if_wrong": "Màn dùng sd-query-bar riêng phải sửa code",
   "validation_method": "Test hiện có của sd-query-bar về model và output",
   "owner": "implementer",
   "rationale": "Đọc từ code hiện tại, chưa chạy thử",
   "impacted_refs": [
    "R-007",
    "R-008"
   ]
  },
  {
   "id": "D-001",
   "type": "decision",
   "statement": "Hai: Search bar và Query bar; bỏ hẳn external filter",
   "question": "Bảng còn mấy dạng lọc ở phía trên?",
   "selected_value": "Hai: Search bar và Query bar; bỏ hẳn external filter",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "public-contract",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng yêu cầu chỉ giữ hai dạng",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-018",
    "R-022"
   ],
   "task_refs": []
  },
  {
   "id": "D-002",
   "type": "decision",
   "statement": "quickSearch → search; mode \"default\" → \"search-bar\"",
   "question": "Đổi tên option và mode thế nào?",
   "selected_value": "quickSearch → search; mode \"default\" → \"search-bar\"",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "public-contract",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Cả hai dạng đều dùng từ khoá và các ô lọc nên \"quick\" không còn đúng; \"default\" không nói lên dạng nào",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-019",
    "R-022"
   ],
   "task_refs": []
  },
  {
   "id": "D-003",
   "type": "decision",
   "statement": "Một ô nhập chứa chip; Enter chữ là từ khoá; đổi ngay trong sd-query-bar",
   "question": "Query bar nhập thế nào?",
   "selected_value": "Một ô nhập chứa chip; Enter chữ là từ khoá; đổi ngay trong sd-query-bar",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "public-contract",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng muốn chuyển qua lại với Search bar linh hoạt; mọi nơi dùng giống nhau",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-007",
    "R-008",
    "R-009",
    "R-010"
   ],
   "task_refs": []
  },
  {
   "id": "D-004",
   "type": "decision",
   "statement": "Icon lưu khi lọc ngay, icon tìm kiếm khi phải bấm; menu Bỏ lọc, Lưu, danh sách; một khối cho cả hai dạng",
   "question": "Khối nút trông thế nào?",
   "selected_value": "Icon lưu khi lọc ngay, icon tìm kiếm khi phải bấm; menu Bỏ lọc, Lưu, danh sách; một khối cho cả hai dạng",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "public-contract",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng chọn cách 1 và thay icon theo applyOn",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-011",
    "R-014",
    "R-015",
    "R-017"
   ],
   "task_refs": []
  },
  {
   "id": "D-005",
   "type": "decision",
   "statement": "Chấm đỏ: đang có bộ lọc, ở cả hai icon. Chưa áp dụng: nút Tìm kiếm chuyển nền đậm",
   "question": "Chấm đỏ nghĩa là gì, thay đổi chưa áp dụng báo bằng gì?",
   "selected_value": "Chấm đỏ: đang có bộ lọc, ở cả hai icon. Chưa áp dụng: nút Tìm kiếm chuyển nền đậm",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "public-contract",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng cần chấm cả ở chế độ bấm Tìm kiếm; hai ý cần hai dấu hiệu khác nhau",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-012",
    "R-013"
   ],
   "task_refs": []
  },
  {
   "id": "D-006",
   "type": "decision",
   "statement": "Đỏ (error)",
   "question": "Màu của Bỏ lọc?",
   "selected_value": "Đỏ (error)",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "public-contract",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng chọn lại, thay quyết định chữ thường ở bản trước",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-014"
   ],
   "task_refs": []
  },
  {
   "id": "D-007",
   "type": "decision",
   "statement": "10; đủ thì khoá Lưu, không xoá bớt danh sách cũ",
   "question": "Tối đa bao nhiêu bộ lọc đã lưu?",
   "selected_value": "10; đủ thì khoá Lưu, không xoá bớt danh sách cũ",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "public-contract",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng đặt giới hạn; tự xoá sẽ làm mất dữ liệu",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-014"
   ],
   "task_refs": []
  },
  {
   "id": "D-008",
   "type": "decision",
   "statement": "Mũi tên khi openOnHover tắt; không mũi tên khi bật, trừ cảm ứng; không (click) thì không mũi tên",
   "question": "Menu của sd-button mở thế nào khi nút có (click)?",
   "selected_value": "Mũi tên khi openOnHover tắt; không mũi tên khi bật, trừ cảm ứng; không (click) thì không mũi tên",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "public-contract",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Quy tắc người dùng đưa ra",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-001",
    "R-002",
    "R-003",
    "R-004",
    "R-005",
    "R-006"
   ],
   "task_refs": []
  },
  {
   "id": "D-009",
   "type": "decision",
   "statement": "Có",
   "question": "Với applyOn \"search\", lọc dưới cột có chờ bấm Tìm kiếm không?",
   "selected_value": "Có",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "public-contract",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Một nút Tìm kiếm cho cả bảng thì mọi bộ lọc phải chạy theo nó",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-023"
   ],
   "task_refs": []
  },
  {
   "id": "D-010",
   "type": "decision",
   "statement": "40px",
   "question": "Header cao bao nhiêu khi không có lọc dưới cột?",
   "selected_value": "40px",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "module",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng muốn giảm chiều cao; 40px bằng hàng tiêu đề của bảng có header hai hàng",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-026"
   ],
   "task_refs": []
  },
  {
   "id": "D-011",
   "type": "decision",
   "statement": "Giữ điều kiện hiện được; bỏ và báo điều kiện không hiện được",
   "question": "Đổi dạng lọc thì các điều kiện đang có ra sao?",
   "selected_value": "Giữ điều kiện hiện được; bỏ và báo điều kiện không hiện được",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "public-contract",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Không để bảng lọc ngầm theo điều kiện không nhìn thấy",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-024",
    "R-025",
    "R-028"
   ],
   "task_refs": []
  },
  {
   "id": "D-012",
   "type": "decision",
   "statement": "invisible: ẩn lúc đầu; hidden: ẩn hẳn",
   "question": "Trong search.filters, ẩn lúc đầu và ẩn hẳn đặt tên gì?",
   "selected_value": "invisible: ẩn lúc đầu; hidden: ẩn hẳn",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "public-contract",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Agent đề xuất, người dùng chốt khi duyệt spec ngày 2026-12-17. Dropdown quick search đã phát hành hidden theo nghĩa ẩn hẳn; gộp vào một danh sách thì một tên không thể mang hai nghĩa. columns đã có đúng cặp tên này. Thay hidden của external filter (nghĩa ẩn lúc đầu, chưa phát hành)",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-020"
   ],
   "task_refs": []
  },
  {
   "id": "D-013",
   "type": "decision",
   "statement": "search.hideKeyword: true",
   "question": "Bảng chỉ có ô lọc, không tìm theo từ khoá thì khai thế nào?",
   "selected_value": "search.hideKeyword: true",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "public-contract",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Agent đề xuất, người dùng chốt khi duyệt spec ngày 2026-12-17. Không có cờ này thì mọi bảng chuyển từ external filter sang sẽ có thêm một ô từ khoá không làm gì; tên theo hideInlineFilter cùng chỗ",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-019",
    "R-021"
   ],
   "task_refs": []
  },
  {
   "id": "D-014",
   "type": "decision",
   "statement": "Đọc được và chuyển sang định dạng mới, gồm cả danh sách bộ lọc của query bar",
   "question": "Dữ liệu người dùng đã lưu ở bản cũ xử lý thế nào?",
   "selected_value": "Đọc được và chuyển sang định dạng mới, gồm cả danh sách bộ lọc của query bar",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "public-contract",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Agent đề xuất, người dùng chốt khi duyệt spec ngày 2026-12-17. Bộ lọc đã lưu và liên kết đã gửi là của người dùng cuối, họ không tự chuyển được",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-027"
   ],
   "task_refs": []
  },
  {
   "id": "D-015",
   "type": "decision",
   "statement": "Một: khác giá trị mặc định, dùng cho chấm đỏ, Bỏ lọc và Lưu",
   "question": "\"Đang lọc\" tính theo một hay nhiều điều kiện?",
   "selected_value": "Một: khác giá trị mặc định, dùng cho chấm đỏ, Bỏ lọc và Lưu",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "public-contract",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Agent đề xuất, người dùng chốt khi duyệt spec ngày 2026-12-17. Có chấm thì cả hai nút bấm được, không có thì cả hai khoá. Trước đây Lưu xét \"có giá trị\" nên lệch với Bỏ lọc khi bảng có giá trị mặc định",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-012",
    "R-014"
   ],
   "task_refs": []
  },
  {
   "id": "D-016",
   "type": "decision",
   "statement": "Không, ở cả hai dạng",
   "question": "Bỏ lọc có xoá field required không?",
   "selected_value": "Không, ở cả hai dạng",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "public-contract",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Agent đề xuất, người dùng chốt khi duyệt spec ngày 2026-12-17. Query bar đã làm vậy; xoá thì bảng dừng đọc dữ liệu cho tới khi chọn lại",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-016"
   ],
   "task_refs": []
  },
  {
   "id": "D-017",
   "type": "decision",
   "statement": "Không; bỏ ngay, kèm bảng chuyển đổi trong CHANGELOG",
   "question": "Có giữ tên cũ thêm một bản để chuyển dần không?",
   "selected_value": "Không; bỏ ngay, kèm bảng chuyển đổi trong CHANGELOG",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "public-contract",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Người dùng yêu cầu bỏ hẳn; giữ hai bộ tên phải nuôi hai đường xử lý giá trị",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-018",
    "R-030"
   ],
   "task_refs": []
  },
  {
   "id": "D-018",
   "type": "decision",
   "statement": "Không",
   "question": "Có đổi khoá list.externalFilters của schema generic không?",
   "selected_value": "Không",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "public-contract",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Agent đề xuất, người dùng chốt khi duyệt spec ngày 2026-12-17. Khoá này do backend gửi; đổi tên bắt mọi backend sửa theo mà người dùng không được gì",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-029"
   ],
   "task_refs": []
  },
  {
   "id": "D-019",
   "type": "decision",
   "statement": "Mọi loại trừ custom, theo đúng điều kiện bảng server sẽ gửi",
   "question": "Ở bảng local, ô nào của search.filters lọc dòng?",
   "selected_value": "Mọi loại trừ custom, theo đúng điều kiện bảng server sẽ gửi",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "public-contract",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Agent đề xuất, người dùng chốt khi duyệt revision 2 ngày 2026-12-17. Ở 3.14, dropdown của quick search lọc dòng còn external filter thì không; gộp làm một thì không phân biệt được nữa. Một ô lọc không lọc gì là khó hiểu, và chỉ để values lọc thì external values cũng đã đổi hành vi",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-020"
   ],
   "task_refs": []
  },
  {
   "id": "D-020",
   "type": "decision",
   "statement": "Ô values, lazy-values đang required ở hàng đầu cạnh ô từ khoá; còn lại ở bottom sheet và hàng chip",
   "question": "Trên điện thoại, các ô của search.filters nằm ở đâu?",
   "selected_value": "Ô values, lazy-values đang required ở hàng đầu cạnh ô từ khoá; còn lại ở bottom sheet và hàng chip",
   "source": "explicit-user",
   "status": "approved",
   "blocking": true,
   "scope": "public-contract",
   "owner_repository_id": "sdcorejs-angular",
   "rationale": "Agent đề xuất, người dùng chốt khi duyệt revision 2 ngày 2026-12-17. Ở 3.14, dropdown của quick search ở hàng đầu còn external filter ở bottom sheet. Ô bắt buộc (tenant, kho) phải luôn nhìn thấy vì thiếu nó bảng không đọc; đưa hết lên hàng đầu thì chiếm cả màn hình",
   "supersedes": null,
   "revisit_condition": null,
   "convention_impact": {
    "candidate": false,
    "category": null
   },
   "downstream_refs": [
    "R-028"
   ],
   "task_refs": []
  },
  {
   "id": "INV-001",
   "type": "invariant",
   "statement": "Cùng một giá trị lọc cho ra cùng pagingReq.filters và cùng kết quả lọc local như bản 3.14, ở cả hai dạng lọc. Ngoại lệ: các ô của search.filters trước đây là external filter nay lọc dòng ở bảng local (D-019).",
   "protected_refs": [
    "R-020",
    "AC-018",
    "AC-022",
    "AC-032"
   ],
   "task_refs": [],
   "evidence_refs": []
  },
  {
   "id": "INV-002",
   "type": "invariant",
   "statement": "Không có điều kiện nào lọc dữ liệu mà người dùng không thấy được, trừ giá trị do ứng dụng đặt (required, hidden, giá trị mặc định).",
   "protected_refs": [
    "R-025",
    "AC-024"
   ],
   "task_refs": [],
   "evidence_refs": []
  },
  {
   "id": "INV-003",
   "type": "invariant",
   "statement": "Field required còn trống thì bảng không đọc dữ liệu, ở mọi dạng, kể cả khi field đó đang ẩn.",
   "protected_refs": [
    "R-020",
    "AC-012",
    "AC-019"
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
     "id": "R-019",
     "type": "requirement"
    },
    {
     "id": "R-020",
     "type": "requirement"
    },
    {
     "id": "R-021",
     "type": "requirement"
    },
    {
     "id": "R-022",
     "type": "requirement"
    },
    {
     "id": "R-023",
     "type": "requirement"
    },
    {
     "id": "R-024",
     "type": "requirement"
    },
    {
     "id": "R-025",
     "type": "requirement"
    },
    {
     "id": "R-026",
     "type": "requirement"
    },
    {
     "id": "R-027",
     "type": "requirement"
    },
    {
     "id": "R-028",
     "type": "requirement"
    },
    {
     "id": "R-029",
     "type": "requirement"
    },
    {
     "id": "R-030",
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
     "id": "AC-024",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-025",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-026",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-027",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-028",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-029",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-030",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-031",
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
     "id": "INV-001",
     "type": "invariant"
    },
    {
     "id": "INV-002",
     "type": "invariant"
    },
    {
     "id": "INV-003",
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
     "id": "R-019",
     "type": "requirement"
    },
    {
     "id": "R-020",
     "type": "requirement"
    },
    {
     "id": "R-021",
     "type": "requirement"
    },
    {
     "id": "R-022",
     "type": "requirement"
    },
    {
     "id": "R-023",
     "type": "requirement"
    },
    {
     "id": "R-024",
     "type": "requirement"
    },
    {
     "id": "R-025",
     "type": "requirement"
    },
    {
     "id": "R-026",
     "type": "requirement"
    },
    {
     "id": "R-027",
     "type": "requirement"
    },
    {
     "id": "R-028",
     "type": "requirement"
    },
    {
     "id": "R-029",
     "type": "requirement"
    },
    {
     "id": "R-030",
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
     "id": "AC-024",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-025",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-026",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-027",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-028",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-029",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-030",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-031",
     "type": "acceptance-criterion"
    },
    {
     "id": "AC-032",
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
     "id": "INV-001",
     "type": "invariant"
    },
    {
     "id": "INV-002",
     "type": "invariant"
    },
    {
     "id": "INV-003",
     "type": "invariant"
    }
   ],
   "tombstones": []
  }
 ]
}
```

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
      "cross-module-boundary",
      "persisted-data-model-contract",
      "public-api-contract"
    ],
    "bypass": null,
    "rationale": "Đổi public API của sd-table (bỏ externalFilters, quickSearch thành search, đổi tên mode, gộp savedFilters), của sd-button (nút có cả (click) lẫn menu) và giao diện của sd-query-bar; đổi định dạng cache, URL và bộ lọc đã lưu có đọc dữ liệu cũ; khối nút và menu dùng chung giữa ba component.",
    "blockers": [],
    "blocker_messages": []
  },
  "contract_id": "sd-table-two-filter-modes",
  "requirement_id": "R-001",
  "approved_spec_path": "",
  "approved_spec_hash": "",
  "supersedes": ".sdcorejs/specs/angular/2026-12-17-11-30-sd-table-two-filter-modes.md",
  "target_root": "sdcorejs-angular",
  "target_root_kind": "target-project",
  "owner_repository_id": "sdcorejs-angular",
  "owner_repository_role": "library",
  "owner_module_id": "components/table",
  "execution_host_repository_id": "sdcorejs-workspace",
  "track": "angular",
  "stack_profile": "core-ui-angular",
  "profile_confidence": "high",
  "source_requirement_context": "Hội thoại 2026-12-17: bỏ externalFilters, chỉ giữ Search bar và Query bar; query bar một ô nhập; inline filter tuỳ chọn và header thấp hơn; khối nút chung có menu mở khi rê chuột, tối đa 10 bộ lọc; quy tắc mũi tên của sd-button; chấm đỏ ở cả hai chế độ; người dùng chọn \"Chốt, viết spec\".",
  "acceptance_criteria_count": 32,
  "manual_criteria_count": 2,
  "non_goals": [
    "Không thiết kế lại giao diện điện thoại và card; chỉ xếp lại chỗ của các ô lọc theo D-020",
    "Không có bản tương thích cho tên cũ, không có script tự chuyển code",
    "Không lưu bộ lọc trên máy chủ, theo tài khoản hay chia sẻ; không đổi tên bộ lọc đã lưu, không đánh dấu bộ đang dùng",
    "Không có nhiều từ khoá cùng lúc, không có OR giữa các điều kiện trong bảng",
    "Không đổi schema backend của module generic",
    "Không đổi các nút có menu khác trong thư viện: không nút nào trong thư viện gắn cả (click) lẫn mục menu",
    "Không đổi `sd-search-field`, `sd-section`, `sd-view-tabs`"
  ],
  "risks": [
    "Mọi ứng dụng dùng `externalFilters`, `quickSearch` hoặc `rawExternalFilter` phải sửa code",
    "Option truyền qua `any` không báo lỗi biên dịch, nên bộ lọc `required` (ví dụ tenant) có thể mất mà không ai biết",
    "Bảng đặt `hideInlineFilter: true` vì backend không lọc theo cột: người dùng chuyển sang Query bar sẽ thấy điều kiện theo cột (R-024)",
    "Nút đang gắn cả `(click)` lẫn menu đổi cách chạy",
    "Laptop vừa có chuột vừa có màn hình cảm ứng: chạm vào nút Tìm kiếm thì chạy, không có mũi tên để mở menu",
    "Chép danh sách bộ lọc cũ của query bar bị thiếu điều kiện",
    "Thay đổi lớn, chạm ba component và khoảng 180 file nguồn",
    "PR #207 đang xung đột với `main` (#208)",
    "Bảng local có external filter và tự lọc trong `items()`: nay bảng lọc thêm một lần nữa, và nếu dòng không có field đó thì bảng trống"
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
    "supersedes": ".sdcorejs/specs/angular/2026-12-17-11-30-sd-table-two-filter-modes.md",
    "change_reason": "Sửa những chỗ bước kiến trúc phát hiện không làm được hoặc chưa rõ: lọc ở bảng local, vị trí ô lọc trên điện thoại, cột trùng field, chữ đang gõ, reload() và onChange"
  },
  "goal_backward_review": {
    "schema_version": 1,
    "mode": "sdcorejs-plan:goal-backward",
    "stage": "spec",
    "future_gaps": "task_refs và evidence_refs của R/AC/D/INV chờ plan gán (85 mục)"
  }
}
```

</details>

## Authority and review provenance

- Hội thoại 2026-12-17: tại cổng duyệt chung cho spec revision 2 và kiến trúc (tóm tắt nêu rõ các thay đổi so với revision 1, gồm D-019 và D-020), người dùng trả lời "Duyệt".
- Người dùng xem bản tóm tắt và link bản nháp; không xác nhận đã đọc toàn văn tài liệu (document_review_performed: false).
- Thiết kế được người dùng chốt trên canvas bằng "Chốt, viết spec"; revision 1 được duyệt cùng ngày 2026-12-17.
- Khi trình duyệt, D-019 và D-020 ghi trạng thái proposed; câu trả lời "Duyệt" chuyển chúng thành approved, kể cả câu ghi chú "chờ chốt" ở đầu tài liệu và ở hai quyết định đó. Không có thay đổi nào khác so với bản đã trình.
- Tự rà soát: decision coverage hợp lệ ở stage spec; architecture gate required; một khối spec_context duy nhất, parse được và khớp số AC (32, 2 manual).

## Skill provenance

sdcorejs-spec (self-review attempt 1 / 3; authority: explicit-user-choice)
