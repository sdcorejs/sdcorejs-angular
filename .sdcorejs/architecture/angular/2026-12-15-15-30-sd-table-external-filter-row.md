---
approval_hash: "sha256:v1:92ae49a5874be465fcd2615b60ce97b6d8e39c6848e25a7d1758666a70d91f07"
approval_source: "explicit-user-choice"
approved_at: "2026-12-15T09:19:57.000Z"
approved_by: "user"
artifact_id: "architecture-sd-table-external-filter-row-r2"
artifact_kind: "architecture"
change_control:
  revision: 2
  supersedes: "architecture-sd-table-external-filter-row-r1"
change_ref: "sd-table-external-filter-row"
commit_policy: "with-change"
contract_id: "sd-table-external-filter-row"
document_review_performed: false
execution_host_repository_id: "sdcorejs-workspace"
instruction_reference: "Hội thoại 2026-12-15: tại cổng duyệt kiến trúc bản 2, người dùng trả lời \"Duyệt\""
integration_owner_repository_id: "sdcorejs-angular"
owner: "sdcorejs-architecture"
owner_module_id: "components/table"
owner_repository_id: "sdcorejs-angular"
owner_repository_role: "library"
parent_references:
  - approval_hash: "sha256:v1:24fce7c1b54d10de6a6e5614d20dfe1c016fc627507bc8f308d46fdea7b757c2"
    artifact_id: "spec-sd-table-external-filter-row-r2"
    artifact_kind: "spec"
    repository_id: "sdcorejs-angular"
    revision: "96672aaa2335a93602524d1371a243b5c0fd4cdc"
parent_repository_id: "sdcorejs-angular"
profile_confidence: "high"
repository_relative_path: ".sdcorejs/architecture/angular/2026-12-15-15-30-sd-table-external-filter-row.md"
requirement_id: "R-001"
schema_version: 1
sourceDraftPath: ".sdcorejs/docs/architecture/2026-12-15-15-30-sd-table-external-filter-row-architecture.md"
source_plan: "none"
source_revision: "96672aaa2335a93602524d1371a243b5c0fd4cdc"
source_spec: ".sdcorejs/specs/angular/2026-12-15-14-40-sd-table-external-filter-row.md"
stack_profile: "core-ui-angular"
status: "approved"
supersedes: "architecture-sd-table-external-filter-row-r1"
target_root_kind: "target-project"
track: "angular"
---
# sd-table: hàng external filter, cụm nút gộp và bộ lọc đã lưu (Core UI) - Approved Architecture

> Bản chụp bất biến, lập sau khi người dùng duyệt tường minh (explicit-user-choice). Người dùng duyệt dựa trên bản tóm tắt các quyết định ở cổng duyệt; không xác nhận đã đọc toàn văn. Không sửa trực tiếp; thay đổi thì tạo revision mới qua `sdcorejs-architecture`.

## Approved contract

# Kiến trúc bản 2 - sd-table: hàng external filter, cụm nút gộp và bộ lọc đã lưu (Core UI)

Đặc tả đã duyệt: `.sdcorejs/specs/angular/2026-12-15-14-40-sd-table-external-filter-row.md` (`sha256:v1:24fce7c1b54d10de6a6e5614d20dfe1c016fc627507bc8f308d46fdea7b757c2`). Thay thế kiến trúc bản 1 (`.sdcorejs/architecture/angular/2026-12-14-17-08-sd-table-external-filter-row.md`), đã làm xong và chưa commit. Chỉ chốt những điểm các phần việc độc lập có thể hiểu khác nhau; thứ tự file và task để plan quyết định.

## Ranh giới

**BND-001** (sửa). Hàng filter không có quick search: host của ExternalFilterComponent là hàng, nằm trong .sd-table-surface trước vùng bảng, nền và đệm như quick search, container-type: inline-size, role="search" chỉ gắn khi hàng đứng riêng và rowVisible(). Đổi: hàng đứng riêng luôn render actionsTemplate khi rowVisible(), không phụ thuộc hasActions(), để nút ✕ có chỗ.

**BND-002** (sửa). Hàng filter có quick search: như bản 1 (TableQuickSearchComponent là hàng duy nhất, external-filter embedded giữ form và trạng thái, hai template fieldsTemplate và actionsTemplate được chèn sang). Đổi: hasActions chỉ còn là "có nút luôn hiện", tức applyOn "search" hoặc savedFilters bật. rowVisible() vẫn cần hasActions() hoặc ít nhất một ô đang hiện; nút ✕ không tính (R-018). Bảng luôn truyền actionsTemplate khi rowVisible(), kể cả khi hasActions() là false, để nút ✕ có chỗ. Phần đệm trước rightTemplate luôn có, vạch ngăn chỉ vẽ khi cụm có nút nhìn thấy được (hasActions() hoặc ✕ đang hiện).

**BND-003** (giữ từ bản 1). Landmark: luôn đúng một role="search" cho hàng. Đã làm ở bản 1, không đổi.

**BND-004** (sửa). Style: như bản 1, mọi rule viết theo class trên phần tử trong template, không dựa vào :host. Thêm: hai nút ghép liền bằng ::ng-deep button.c-button bên dưới một class bọc khai báo trong actionsTemplate (tiền lệ: desktop-command.component.scss), chỉ đặt border-radius từng phía và vạch ngăn 1px. Không thêm input, token hay class public nào cho sd-button.

**BND-005** (sửa). Gộp cấu hình trong bước resolve option của table.component.ts: applyOn như bản 1; bỏ toàn bộ nhánh gộp externalFilterActions. savedFilters chỉ đọc từ option của bảng: type của SD_TABLE_CONFIGURATION.filter không khai field này và table.component.ts không đọc nó từ configuration, kể cả khi bị ép kiểu. savedFilters.key rỗng coi như không đặt.

**BND-006** (giữ từ bản 1). Ba nơi tiêu thụ applyOn đã gộp: tự áp dụng khi đổi ô, hiển thị nút Tìm kiếm, và SdQueryBarOption.applyOn. Đã làm ở bản 1, không đổi.

**BND-007** (sửa). Chấm "có thay đổi chưa áp dụng" thuộc ExternalFilterComponent như bản 1 (dirty so giá trị đang nhập với lần phát gần nhất của filterRegister). Hàm so sánh giá trị lọc (dạng trống bằng nhau, chuỗi ngày không phân biệt - và /) chuyển sang một util nội bộ trong services/table-filter để BND-008 dùng chung; không có hàm so sánh thứ hai. Hàm nhận thêm type của filter: date và daterange so theo ngày lịch mà control hiển thị, datetime so theo thời điểm. Lý do: sd-date-range ghi lại Date thành chuỗi ngày khi người dùng chỉ đi qua ô, nên so theo thời điểm làm chấm và ✕ bật dù không ai đổi gì.

**BND-008** (mới). Trạng thái của hàng thuộc TableComponent, vì chỉ bảng thấy đủ bốn phần: giá trị đang nhập ở ô external filter, dropdown đã áp dụng và chữ đang có trong ô từ khoá của quick search, lọc dưới cột, operator. ExternalFilterComponent cho đọc bản nháp qua một computed trả về bản sao nông mới mỗi khi form phát (các ô sửa object tại chỗ nên không được đưa thẳng object đó). Phần đã áp dụng đọc từ #appliedFilter() và #filterRegisterRevision(), không đọc columnFilter / columnOperator (field thường, không phải signal). Từ khoá được trim như khi nhấn Enter. Tập field lọc được, dùng chung cho BND-011 và BND-012: như tập của đồng bộ URL, trừ quick filter đang hidden hoặc disabled, trừ cột hidden, và trừ mọi cột khi hideInlineFilter là true. Từ trạng thái này suy ra đúng hai cờ, chỉ xét tập field đó: changed = có field khác giá trị mặc định của register, dùng để hiện ✕ hoặc mở khoá mục Bỏ lọc; filled = có ít nhất một giá trị lọc, dùng để mở khoá Lưu bộ lọc hiện tại. Operator chỉ tính khi cột có giá trị, hoặc operator là NULL / NOT_NULL.

**BND-009** (mới). Bảng đưa trạng thái và thao tác xuống external-filter bằng một input nội bộ duy nhất, object ổn định gồm: changed và filled (Signal<boolean>), storageKey (Signal<string | undefined>, "sd-table:savedFilters:<key>" hoặc undefined khi tắt), clear(), snapshot(): string, apply(value: string). snapshot() đọc thẳng giá trị đang nhập lúc được gọi, không dùng bản sao của computed, vì ô custom có thể đổi giá trị mà form không phát. ExternalFilterComponent chỉ vẽ nút, menu và gọi các hàm này; không tự đọc quick search, cột, hay định dạng lưu. Truyền signal chứ không truyền giá trị, để template con tự đọc và bảng không phải tính lại binding theo trạng thái của con.

**BND-010** (mới). Bỏ lọc là một hàm nội bộ mới của bảng, dùng cho cả ✕ và mục menu: gọi clearFilter() của bảng (register về mặc định, xoá chữ đang gõ trong ô từ khoá) rồi gọi filter.onClearFilter một lần; không gọi onChange của từng filter. clearFilter() public vẫn không gọi onClearFilter và đường Xoá lọc của query bar không đổi. Đọc dữ liệu đi đường cũ của register (một lần, về trang đầu). Nút ✕ ẩn bằng visibility: hidden nên vẫn giữ chỗ và tự rời khỏi thứ tự Tab; nếu tiêu điểm đang ở ✕ thì sau khi bấm, đợi lượt render kế tiếp rồi chuyển sang nút Tìm kiếm nếu có và không bị khoá, không thì sang ô đầu tiên đang hiện.

**BND-011** (mới). Bản ghi đã lưu của bảng là { id, name, value }; value là chuỗi do util cạnh table-query-params tạo từ trạng thái của hàng và đọc lại bằng parseTableQueryState. Ghi đủ mọi field trong tập của BND-008, kể cả field đang bằng mặc định (không chỉ phần khác mặc định), field trống ghi null: nhờ vậy ứng dụng đổi giá trị mặc định về sau không làm đổi bộ lọc đã lưu. Không ghi sort, trang, số dòng; field có giá trị không phải giá trị đơn, mảng giá trị đơn hoặc { from, to } thì bỏ qua không ghi. Kiểu giữ như lúc lưu: Date đọc lại là Date, chuỗi ngày vẫn là chuỗi. Field ngoài tập (ví dụ tenant dùng chung đang khoá, cột ứng dụng tự lọc) không bao giờ được ghi. Định dạng của URL không đổi.

**BND-012** (mới). Chọn một bộ lọc đã lưu: đọc value bằng parseTableQueryState với ngữ cảnh không có sort và trang, field lạ bị bỏ, field không có trong bản ghi về mặc định, field ngoài tập của BND-008 giữ nguyên giá trị đang có. External filter và quick filter required mà bản ghi không có khoá hoặc để trống thì giữ giá trị đang có trên hàng; điều này xét trên bản ghi trước khi điền mặc định và thắng quy tắc về mặc định. Operator đã lưu mà cột không còn nhận thì bỏ cả giá trị của cột đó, để không lọc sai nghĩa. Ghi bằng đúng một lần filterRegister.value.set (không đặt notReload), không đụng sort, cột, số dòng; đặt chữ ô từ khoá theo từ khoá mới. Sau khi ghi, gọi một lần cho mỗi filter vừa đổi so với trạng thái của hàng ngay trước khi ghi (gồm giá trị đang nhập): onChange của external filter (trừ type custom), của quick filter, của cột, và filter.operatorChange. column-filter coi giá trị vừa khôi phục là đã báo, không gọi lại onChange khi người dùng rời ô. value không đọc được thì không làm gì.

**BND-013** (mới). Menu dùng chung nằm trong components/query-bar: tách phần panel, danh sách, đọc/ghi localStorage, hỏi tên, xoá, Hoàn tác và bàn phím khỏi SdQuerySavedFiltersMenu thành một component nội bộ không có nút mở, dùng cho mọi bản ghi { id, name, … }. Nơi dùng cấp: khoá localStorage đầy đủ, hàm kiểm tra và đọc một bản ghi, hàm tạo phần nội dung khi lưu, canSave, autoId, nhãn menu (tuỳ chọn) và mục đầu menu { label, icon, disabled, autoId } (tuỳ chọn). Component lộ panel để nơi dùng gắn nút mở, và tự xác định thiết bị chạm mỗi khi panel mở (hiện việc này do nút mở làm). Component phát apply(bản ghi) và clear(). Nó không biết SdQuery hay định dạng của bảng. SdQuerySavedFiltersMenu còn lại nút bookmark và phần nối với SdQuery; input, output, DOM, autoId, khoá localStorage giữ nguyên. Đỏ của thùng rác (var(--sd-error)) đặt trong component chung nên đổi ở cả hai nơi.

**BND-014** (mới). Nút mở menu của bảng là sd-button. aria-haspopup, aria-expanded, aria-controls và tiêu điểm đặt trên thẻ button gốc bên trong (SdButton.trigger) bằng một directive nội bộ của components/table: đọc trigger() và ghi thuộc tính sau lượt render, nghe sự kiện trên chính thẻ button đó (output click của sd-button bị giới hạn 300ms). Không gắn sdQueryPanelTrigger lên host sd-button, vì host không nhận tiêu điểm và không có role. Mở bằng phím thì tiêu điểm vào mục đầu tiên không bị khoá; đóng bằng Esc trả tiêu điểm về thẻ button đó. Mục Bỏ lọc nằm trong vòng mũi tên của menu.

## Hướng phụ thuộc

- **components/table** → components/query-bar (component menu nội bộ, tiền tố ɵ). Chiều phụ thuộc đã có; query-bar không import components/table. index.ts của query-bar chỉ xuất thêm đúng những tên ɵ mà bảng dùng, không đổi API public.
- **TableComponent** → ExternalFilterComponent, TableQuickSearchComponent. Bảng quyết định khi nào gộp hàng, giữ trạng thái của hàng và truyền object thao tác (BND-009) xuống external-filter.
- **ExternalFilterComponent** → TableFilterRegister (ô và nút Tìm kiếm), object thao tác của bảng (Bỏ lọc, bộ lọc đã lưu), SdButton. Component vẽ ô và nút; không import TableComponent.
- **TableQuickSearchComponent** → TemplateRef (startTemplate, actionsTemplate, rightTemplate). Quick search không biết về external-filter; chỉ thêm một input nội bộ cho việc tô đường ngăn (BND-002).
- **entity-picker, generic-list, sd-page-list, pattern shell, showcase** → SdTableOptionFilter. Consumer nội bộ chỉ đổi option truyền vào; không phụ thuộc component con của bảng.

## Chủ sở hữu trạng thái

- Giá trị đang nhập, bản applied, dirty, trạng thái bật/tắt từng ô (inlineExternal): `ExternalFilterComponent (không đổi)`.
- Giá trị đã áp dụng, giá trị mặc định và cấu hình lọc lưu trữ: `TableFilterRegister (không đổi)`.
- option.filter.applyOn đã gộp; trạng thái của hàng và hai cờ changed, filled; định dạng và việc áp bộ lọc đã lưu của bảng: `TableComponent`.
- Danh sách bộ lọc đã lưu đang hiện, lỗi đọc/ghi, Hoàn tác: `Component menu dùng chung (components/query-bar)`.
- Chữ đang gõ và dropdown của quick search: `TableQuickSearchComponent (không đổi)`.

## Gate

Giữ nguyên gate của spec: `required`, tín hiệu `public-api-contract`.

## Hợp đồng public

- **API-001** - `Bỏ SdTableOptionFilter.externalFilterActions, SdTableExternalFilterActions và field tương ứng trong SD_TABLE_CONFIGURATION.filter`. Tương thích: Chưa phát hành nên không phá consumer nào. Thay cho API-001 của bản 1. Chuyển đổi: Không cần. Muốn người dùng bật/tắt ô lọc: config.visible: true (Thiết lập, tab Bộ lọc).
- **API-002** - `SdTableOptionFilter.applyOn?: 'commit' | 'search' (mặc định 'commit'); cùng field trong SD_TABLE_CONFIGURATION.filter`. Tương thích: Như bản 1. Chuyển đổi: manualFilter: true → applyOn: 'search'.
- **API-003** - `Bỏ SdTableOptionFilter.hideExternalFilterToolbar và manualFilter, cùng hai field tương ứng trong SD_TABLE_CONFIGURATION.filter`. Tương thích: BREAKING, như bản 1. Chuyển đổi: hideExternalFilterToolbar: true → bỏ dòng; manualFilter: true → applyOn: 'search'.
- **API-004** - `@deprecated, không tác dụng: collapsible, externalFilterCollapsed, externalFilterPerRow, SdTableLayout.externalFilterCollapsed, SdPageListComponent.externalFilterCollapsed`. Tương thích: Như bản 1. Chuyển đổi: Xoá dòng khi tiện.
- **API-005** - `Khoá i18n mới cho 5 locale: core.component.table.filter-clear, core.component.table.filter-options (cùng filter-pending của bản 1). Nhãn trong menu dùng lại core.component.query-bar.saved-filters.*`. Tương thích: Không đổi type. core.component.table.clear-selection giữ lại cho nút bỏ chọn dòng. Chuyển đổi: Không cần.
- **API-006** - `SdTableOptionFilter.savedFilters?: { key: string }, chỉ ở option của bảng; dữ liệu ở localStorage "sd-table:savedFilters:<key>" dạng [{ id, name, value }]`. Tương thích: Mới, tuỳ chọn, mặc định tắt. Định dạng value là nội bộ, không cam kết cho ứng dụng đọc trực tiếp. Chuyển đổi: Không cần. Danh sách sd-query-bar:savedFilters:* không bị đọc, chuyển hay xoá.
- **API-007** - `SdTableExternalFilter.hidden?: boolean; defaultShowing @deprecated (R-018)`. Tương thích: Đã làm khi thực thi bản 1; ghi lại để hợp đồng đầy đủ. true của defaultShowing không có tác dụng, false vẫn ẩn, hidden thắng. Chuyển đổi: defaultShowing: true → bỏ dòng; ô cần ẩn lúc đầu → hidden: true.

## API consistency (theo AGENTS.md)

- `filter.savedFilters: { key }` trùng tên và dạng với `filter.queryBar.savedFilters`; cùng quy tắc chỉ đọc từ option của bảng. Danh sách của hai bên tách riêng (D-021), docs ghi rõ.
- Chọn bộ lọc đã lưu gọi `onChange` sau khi ghi, như query bar và sheet lọc trên điện thoại; Bỏ lọc chỉ gọi `onClearFilter`, như hiện tại.
- Màu: `error` chỉ cho xoá hẳn (thùng rác) và chấm; Bỏ lọc dùng màu chữ thường.
- Component dùng chung và directive mang tiền tố `ɵ`, không nằm trong SemVer, không vào docs.
- Bốn dòng Angular: chỉ sửa v19 rồi `npm run sync`.

## Frontend profile cho plan

Không có route, store hay provider mới. Một component nội bộ mới trong `components/query-bar` (menu dùng chung), một directive nội bộ trong `components/table` (nút mở menu), hai util nội bộ trong `components/table/src/services` (so sánh giá trị lọc; ghi và đọc bộ lọc đã lưu). Test: util bằng unit test; cụm nút, Bỏ lọc và bộ lọc đã lưu bằng TestBed với `sd-table` thật. Liên kết INV-001.

## Invariant và nghĩa vụ kiểm chứng

INV-001: Giá trị lọc gửi đi, thời điểm reload, cache, autoId của ô và của nút Bỏ lọc, Tìm kiếm, giao diện điện thoại/query-bar/card giữ nguyên (trừ màu thùng rác của query bar); bảng không đặt savedFilters không đọc, không ghi localStorage của bộ lọc đã lưu.

| Nghĩa vụ | Bằng chứng | AC |
| --- | --- | --- |
| VAL-001 | Spec external-filter và table của bản 1 về vị trí hàng, landmark và điều kiện không render vẫn pass, trừ các kỳ vọng về việc có hay không có khối cụm nút trong hàng (BND-001, BND-002). | AC-001, AC-002 |
| VAL-002 | Spec bố cục: ô 220px, xếp dọc ≤ 550px; ✕ hiện/ẩn không làm ô đổi vị trí; Tìm kiếm đứng yên; hai nút ghép liền; không có nút Tuỳ chỉnh. | AC-003, AC-004 |
| VAL-003 | Spec nút Tìm kiếm và chấm: form invalid, áp dụng một lần, chấm tắt sau áp dụng, Bỏ lọc, chọn bộ lọc đã lưu. | AC-005, AC-006 |
| VAL-004 | Spec cấu hình và type: applyOn ở option và cấu hình chung; externalFilterActions không còn; savedFilters không nhận từ cấu hình chung. | AC-007, AC-015, AC-018 |
| VAL-005 | Build và spec consumer nội bộ: entity-picker, generic-list, sd-page-list, pattern shell; pattern:docs --check. | AC-008, AC-009, AC-016 |
| VAL-006 | Spec hàng gộp với quick search: một hàng, đúng thứ tự, một role="search", đường ngăn chỉ tô khi có nút nhìn thấy, Enter vẫn áp dụng từ khoá. | AC-010 |
| VAL-007 | Các spec lọc hiện có pass không đổi kỳ vọng về giá trị lọc, thời điểm reload và autoId; test Bỏ lọc của external-filter chuyển lên sd-table thật (BND-010); indicator footer màu error; so trực quan với hai khung G2 trên canvas. | AC-011, AC-012, AC-013 |
| VAL-008 | Full test v19 có coverage, e2e page-list / table-filter-menus / query-bar, build v19, sync, check:sync, test:scripts, lint trên dòng đổi; docs và CHANGELOG cập nhật. | AC-014 |
| VAL-009 | Spec Bỏ lọc với mặc định khác rỗng, kể cả chuỗi ngày dạng - mà control ghi lại dạng /, và Date có giờ trong ngày khi người dùng chỉ đi qua ô: về mặc định, đọc một lần, onClearFilter một lần, sau đó changed là false. | AC-017 |
| VAL-010 | Spec lưu rồi chọn trên bảng tạo lại: đủ loại giá trị và giữ đúng kiểu đã lưu, ô đã xoá khỏi mặc định vẫn trống, đọc một lần với cả hai applyOn, sort/cột/số dòng giữ nguyên; field lạ, ô bắt buộc, object lạ, operator không còn hợp lệ, quick filter đang khoá không bị ghi đè, onChange gọi một lần, JSON hỏng, ghi lỗi; util có test riêng cho trường hợp mặc định đổi sau khi lưu. | AC-019, AC-020 |
| VAL-011 | Spec menu ở bảng (thứ tự, phím, Esc, Hoàn tác, mục bị khoá) và spec hiện có của menu trong sd-query-bar pass không đổi kỳ vọng; thùng rác màu error ở cả hai nơi. | AC-021, AC-022 |
| VAL-012 | Spec hidden / defaultShowing / required và bật ô ở Thiết lập; hàng biến mất khi không còn ô và nút luôn hiện. | AC-023 |

## Lựa chọn và giới hạn

- Tách component menu dùng chung, thay vì cho `SdQuerySavedFiltersMenu` nhận thêm chế độ của bảng (component sẽ biết hai định dạng), hay chép menu sang bảng (hai bản phải giữ giống nhau). Test hiện có của menu chỉ đổi phần dựng: lấy instance của component bên trong; không đổi kỳ vọng.
- Lưu đủ mọi field thay vì chỉ phần khác mặc định như URL: chuỗi dài hơn, đổi lại bộ lọc đã lưu không đổi nghĩa khi ứng dụng đổi mặc định. Mặc định động (ví dụ "30 ngày gần nhất") được lưu thành ngày cố định.
- "Bỏ lọc" so với mặc định bằng hàm so sánh giá trị lọc, không so chuỗi của URL: mặc định `2026-01-02` được control ghi lại thành `2026/01/02`, so chuỗi thì ✕ không bao giờ tắt.
- Giới hạn giữ nguyên từ menu của query bar: hai bảng hoặc hai tab cùng `key` không tự cập nhật danh sách của nhau; lần ghi sau ghi đè lần trước.
- Chữ đang gõ trong ô từ khoá (chưa Enter) được tính vào trạng thái của hàng: lưu bộ lọc sẽ lưu cả chữ đó, Bỏ lọc sẽ xoá nó. Nút Tìm kiếm vẫn chỉ áp dụng ô external filter như R-004; từ khoá vẫn cần Enter.
- Giới hạn giữ từ bản 1: ô custom sửa giá trị mà không qua control đăng ký trong `form` thì chấm, ✕ và nút Lưu chỉ cập nhật ở lần form phát kế tiếp; nội dung được lưu vẫn đúng (BND-009).
- Phạm vi repository: chỉ `sdcorejs-angular`.

## Review

Tự rà soát: hash và graph của spec cha hợp lệ; chủ sở hữu và gate khớp spec; tham chiếu R/AC/A/D/INV hợp lệ qua validateArchitectureContext; cả 23 tiêu chí gắn với một nghĩa vụ kiểm chứng; đường dẫn ghi nằm trong phạm vi cho phép. Review độc lập chỉ đọc (agent riêng, đối chiếu với code, không chạy test): 3 lỗi chặn (BND-001, BND-011, BND-012), 7 điểm nên sửa và 2 ghi chú; tất cả đã sửa trong bản này. Bản sau khi sửa chưa được review độc lập lần hai. `approved_architecture_path` và `approved_architecture_hash` để trống cho tới khi duyệt.

## Architecture context

```json
{
 "architecture_context": {
  "schema_version": 1,
  "source": "sdcorejs-architecture",
  "contract_id": "sd-table-external-filter-row",
  "requirement_id": "R-001",
  "approved_spec_reference": {
   "repository_id": "sdcorejs-angular",
   "artifact_id": "spec-sd-table-external-filter-row-r2",
   "artifact_kind": "spec",
   "revision": "96672aaa2335a93602524d1371a243b5c0fd4cdc",
   "approval_hash": "sha256:v1:24fce7c1b54d10de6a6e5614d20dfe1c016fc627507bc8f308d46fdea7b757c2"
  },
  "approved_architecture_path": null,
  "approved_architecture_hash": null,
  "owner_repository_id": "sdcorejs-angular",
  "owner_repository_role": "library",
  "owner_module_id": "components/table",
  "execution_host_repository_id": "sdcorejs-workspace",
  "integration_owner_repository_id": "sdcorejs-angular",
  "trigger": {
   "required": true,
   "signals": [
    "public-api-contract"
   ],
   "rationale": "Đổi public API của sd-table: bỏ filter.hideExternalFilterToolbar và filter.manualFilter (breaking), bỏ filter.externalFilterActions chưa phát hành, thêm filter.applyOn, filter.savedFilters và externalFilters[].hidden, deprecate các option thu gọn và defaultShowing; thêm định dạng lưu localStorage của bảng và phần dùng chung giữa sd-table và sd-query-bar; entity-picker, generic-list, sd-page-list và pattern là consumer nội bộ."
  },
  "invariants": [
   {
    "id": "INV-001",
    "statement": "Giá trị lọc gửi đi, thời điểm reload, cache, autoId của ô và của nút Bỏ lọc, Tìm kiếm, giao diện điện thoại/query-bar/card giữ nguyên (trừ màu thùng rác của query bar); bảng không đặt savedFilters không đọc, không ghi localStorage của bộ lọc đã lưu.",
    "scope": "components/table (external-filter, quick-search, table), menu bộ lọc đã lưu của components/query-bar và consumer nội bộ",
    "owner": "sdcorejs-angular",
    "rationale": "Thay đổi là cụm nút và một option bật thêm; không được đổi dữ liệu hay hành vi lọc mà consumer dựa vào.",
    "verification_method": "Các spec lọc, query-bar, menu đã lưu, mobile hiện có pass với kỳ vọng không đổi; spec mới phủ cụm nút, Bỏ lọc và bộ lọc đã lưu.",
    "requirement_refs": [
     "R-001",
     "R-004",
     "R-005",
     "R-010",
     "R-012",
     "R-015",
     "R-017"
    ],
    "decision_refs": [
     "D-011",
     "D-013",
     "D-014",
     "D-021"
    ]
   }
  ],
  "boundaries": [
   {
    "id": "BND-001",
    "statement": "Hàng filter không có quick search: host của ExternalFilterComponent là hàng, nằm trong .sd-table-surface trước vùng bảng, nền và đệm như quick search, container-type: inline-size, role=\"search\" chỉ gắn khi hàng đứng riêng và rowVisible(). Đổi: hàng đứng riêng luôn render actionsTemplate khi rowVisible(), không phụ thuộc hasActions(), để nút ✕ có chỗ.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-002",
    "statement": "Hàng filter có quick search: như bản 1 (TableQuickSearchComponent là hàng duy nhất, external-filter embedded giữ form và trạng thái, hai template fieldsTemplate và actionsTemplate được chèn sang). Đổi: hasActions chỉ còn là \"có nút luôn hiện\", tức applyOn \"search\" hoặc savedFilters bật. rowVisible() vẫn cần hasActions() hoặc ít nhất một ô đang hiện; nút ✕ không tính (R-018). Bảng luôn truyền actionsTemplate khi rowVisible(), kể cả khi hasActions() là false, để nút ✕ có chỗ. Phần đệm trước rightTemplate luôn có, vạch ngăn chỉ vẽ khi cụm có nút nhìn thấy được (hasActions() hoặc ✕ đang hiện).",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-003",
    "statement": "Landmark: luôn đúng một role=\"search\" cho hàng. Đã làm ở bản 1, không đổi.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-004",
    "statement": "Style: như bản 1, mọi rule viết theo class trên phần tử trong template, không dựa vào :host. Thêm: hai nút ghép liền bằng ::ng-deep button.c-button bên dưới một class bọc khai báo trong actionsTemplate (tiền lệ: desktop-command.component.scss), chỉ đặt border-radius từng phía và vạch ngăn 1px. Không thêm input, token hay class public nào cho sd-button.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-005",
    "statement": "Gộp cấu hình trong bước resolve option của table.component.ts: applyOn như bản 1; bỏ toàn bộ nhánh gộp externalFilterActions. savedFilters chỉ đọc từ option của bảng: type của SD_TABLE_CONFIGURATION.filter không khai field này và table.component.ts không đọc nó từ configuration, kể cả khi bị ép kiểu. savedFilters.key rỗng coi như không đặt.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-006",
    "statement": "Ba nơi tiêu thụ applyOn đã gộp: tự áp dụng khi đổi ô, hiển thị nút Tìm kiếm, và SdQueryBarOption.applyOn. Đã làm ở bản 1, không đổi.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-007",
    "statement": "Chấm \"có thay đổi chưa áp dụng\" thuộc ExternalFilterComponent như bản 1 (dirty so giá trị đang nhập với lần phát gần nhất của filterRegister). Hàm so sánh giá trị lọc (dạng trống bằng nhau, chuỗi ngày không phân biệt - và /) chuyển sang một util nội bộ trong services/table-filter để BND-008 dùng chung; không có hàm so sánh thứ hai. Hàm nhận thêm type của filter: date và daterange so theo ngày lịch mà control hiển thị, datetime so theo thời điểm. Lý do: sd-date-range ghi lại Date thành chuỗi ngày khi người dùng chỉ đi qua ô, nên so theo thời điểm làm chấm và ✕ bật dù không ai đổi gì.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-008",
    "statement": "Trạng thái của hàng thuộc TableComponent, vì chỉ bảng thấy đủ bốn phần: giá trị đang nhập ở ô external filter, dropdown đã áp dụng và chữ đang có trong ô từ khoá của quick search, lọc dưới cột, operator. ExternalFilterComponent cho đọc bản nháp qua một computed trả về bản sao nông mới mỗi khi form phát (các ô sửa object tại chỗ nên không được đưa thẳng object đó). Phần đã áp dụng đọc từ #appliedFilter() và #filterRegisterRevision(), không đọc columnFilter / columnOperator (field thường, không phải signal). Từ khoá được trim như khi nhấn Enter. Tập field lọc được, dùng chung cho BND-011 và BND-012: như tập của đồng bộ URL, trừ quick filter đang hidden hoặc disabled, trừ cột hidden, và trừ mọi cột khi hideInlineFilter là true. Từ trạng thái này suy ra đúng hai cờ, chỉ xét tập field đó: changed = có field khác giá trị mặc định của register, dùng để hiện ✕ hoặc mở khoá mục Bỏ lọc; filled = có ít nhất một giá trị lọc, dùng để mở khoá Lưu bộ lọc hiện tại. Operator chỉ tính khi cột có giá trị, hoặc operator là NULL / NOT_NULL.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-009",
    "statement": "Bảng đưa trạng thái và thao tác xuống external-filter bằng một input nội bộ duy nhất, object ổn định gồm: changed và filled (Signal<boolean>), storageKey (Signal<string | undefined>, \"sd-table:savedFilters:<key>\" hoặc undefined khi tắt), clear(), snapshot(): string, apply(value: string). snapshot() đọc thẳng giá trị đang nhập lúc được gọi, không dùng bản sao của computed, vì ô custom có thể đổi giá trị mà form không phát. ExternalFilterComponent chỉ vẽ nút, menu và gọi các hàm này; không tự đọc quick search, cột, hay định dạng lưu. Truyền signal chứ không truyền giá trị, để template con tự đọc và bảng không phải tính lại binding theo trạng thái của con.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-010",
    "statement": "Bỏ lọc là một hàm nội bộ mới của bảng, dùng cho cả ✕ và mục menu: gọi clearFilter() của bảng (register về mặc định, xoá chữ đang gõ trong ô từ khoá) rồi gọi filter.onClearFilter một lần; không gọi onChange của từng filter. clearFilter() public vẫn không gọi onClearFilter và đường Xoá lọc của query bar không đổi. Đọc dữ liệu đi đường cũ của register (một lần, về trang đầu). Nút ✕ ẩn bằng visibility: hidden nên vẫn giữ chỗ và tự rời khỏi thứ tự Tab; nếu tiêu điểm đang ở ✕ thì sau khi bấm, đợi lượt render kế tiếp rồi chuyển sang nút Tìm kiếm nếu có và không bị khoá, không thì sang ô đầu tiên đang hiện.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-011",
    "statement": "Bản ghi đã lưu của bảng là { id, name, value }; value là chuỗi do util cạnh table-query-params tạo từ trạng thái của hàng và đọc lại bằng parseTableQueryState. Ghi đủ mọi field trong tập của BND-008, kể cả field đang bằng mặc định (không chỉ phần khác mặc định), field trống ghi null: nhờ vậy ứng dụng đổi giá trị mặc định về sau không làm đổi bộ lọc đã lưu. Không ghi sort, trang, số dòng; field có giá trị không phải giá trị đơn, mảng giá trị đơn hoặc { from, to } thì bỏ qua không ghi. Kiểu giữ như lúc lưu: Date đọc lại là Date, chuỗi ngày vẫn là chuỗi. Field ngoài tập (ví dụ tenant dùng chung đang khoá, cột ứng dụng tự lọc) không bao giờ được ghi. Định dạng của URL không đổi.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-012",
    "statement": "Chọn một bộ lọc đã lưu: đọc value bằng parseTableQueryState với ngữ cảnh không có sort và trang, field lạ bị bỏ, field không có trong bản ghi về mặc định, field ngoài tập của BND-008 giữ nguyên giá trị đang có. External filter và quick filter required mà bản ghi không có khoá hoặc để trống thì giữ giá trị đang có trên hàng; điều này xét trên bản ghi trước khi điền mặc định và thắng quy tắc về mặc định. Operator đã lưu mà cột không còn nhận thì bỏ cả giá trị của cột đó, để không lọc sai nghĩa. Ghi bằng đúng một lần filterRegister.value.set (không đặt notReload), không đụng sort, cột, số dòng; đặt chữ ô từ khoá theo từ khoá mới. Sau khi ghi, gọi một lần cho mỗi filter vừa đổi so với trạng thái của hàng ngay trước khi ghi (gồm giá trị đang nhập): onChange của external filter (trừ type custom), của quick filter, của cột, và filter.operatorChange. column-filter coi giá trị vừa khôi phục là đã báo, không gọi lại onChange khi người dùng rời ô. value không đọc được thì không làm gì.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-013",
    "statement": "Menu dùng chung nằm trong components/query-bar: tách phần panel, danh sách, đọc/ghi localStorage, hỏi tên, xoá, Hoàn tác và bàn phím khỏi SdQuerySavedFiltersMenu thành một component nội bộ không có nút mở, dùng cho mọi bản ghi { id, name, … }. Nơi dùng cấp: khoá localStorage đầy đủ, hàm kiểm tra và đọc một bản ghi, hàm tạo phần nội dung khi lưu, canSave, autoId, nhãn menu (tuỳ chọn) và mục đầu menu { label, icon, disabled, autoId } (tuỳ chọn). Component lộ panel để nơi dùng gắn nút mở, và tự xác định thiết bị chạm mỗi khi panel mở (hiện việc này do nút mở làm). Component phát apply(bản ghi) và clear(). Nó không biết SdQuery hay định dạng của bảng. SdQuerySavedFiltersMenu còn lại nút bookmark và phần nối với SdQuery; input, output, DOM, autoId, khoá localStorage giữ nguyên. Đỏ của thùng rác (var(--sd-error)) đặt trong component chung nên đổi ở cả hai nơi.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-014",
    "statement": "Nút mở menu của bảng là sd-button. aria-haspopup, aria-expanded, aria-controls và tiêu điểm đặt trên thẻ button gốc bên trong (SdButton.trigger) bằng một directive nội bộ của components/table: đọc trigger() và ghi thuộc tính sau lượt render, nghe sự kiện trên chính thẻ button đó (output click của sd-button bị giới hạn 300ms). Không gắn sdQueryPanelTrigger lên host sd-button, vì host không nhận tiêu điểm và không có role. Mở bằng phím thì tiêu điểm vào mục đầu tiên không bị khoá; đóng bằng Esc trả tiêu điểm về thẻ button đó. Mục Bỏ lọc nằm trong vòng mũi tên của menu.",
    "invariant_refs": [
     "INV-001"
    ]
   }
  ],
  "dependency_directions": [
   {
    "from": "components/table",
    "to": "components/query-bar (component menu nội bộ, tiền tố ɵ)",
    "rationale": "Chiều phụ thuộc đã có; query-bar không import components/table. index.ts của query-bar chỉ xuất thêm đúng những tên ɵ mà bảng dùng, không đổi API public.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "from": "TableComponent",
    "to": "ExternalFilterComponent, TableQuickSearchComponent",
    "rationale": "Bảng quyết định khi nào gộp hàng, giữ trạng thái của hàng và truyền object thao tác (BND-009) xuống external-filter.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "from": "ExternalFilterComponent",
    "to": "TableFilterRegister (ô và nút Tìm kiếm), object thao tác của bảng (Bỏ lọc, bộ lọc đã lưu), SdButton",
    "rationale": "Component vẽ ô và nút; không import TableComponent.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "from": "TableQuickSearchComponent",
    "to": "TemplateRef (startTemplate, actionsTemplate, rightTemplate)",
    "rationale": "Quick search không biết về external-filter; chỉ thêm một input nội bộ cho việc tô đường ngăn (BND-002).",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "from": "entity-picker, generic-list, sd-page-list, pattern shell, showcase",
    "to": "SdTableOptionFilter",
    "rationale": "Consumer nội bộ chỉ đổi option truyền vào; không phụ thuộc component con của bảng.",
    "invariant_refs": [
     "INV-001"
    ]
   }
  ],
  "data_state_owners": [
   {
    "subject": "Giá trị đang nhập, bản applied, dirty, trạng thái bật/tắt từng ô (inlineExternal)",
    "owner_repository_id": "sdcorejs-angular",
    "owner_symbol": "ExternalFilterComponent (không đổi)",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "subject": "Giá trị đã áp dụng, giá trị mặc định và cấu hình lọc lưu trữ",
    "owner_repository_id": "sdcorejs-angular",
    "owner_symbol": "TableFilterRegister (không đổi)",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "subject": "option.filter.applyOn đã gộp; trạng thái của hàng và hai cờ changed, filled; định dạng và việc áp bộ lọc đã lưu của bảng",
    "owner_repository_id": "sdcorejs-angular",
    "owner_symbol": "TableComponent",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "subject": "Danh sách bộ lọc đã lưu đang hiện, lỗi đọc/ghi, Hoàn tác",
    "owner_repository_id": "sdcorejs-angular",
    "owner_symbol": "Component menu dùng chung (components/query-bar)",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "subject": "Chữ đang gõ và dropdown của quick search",
    "owner_repository_id": "sdcorejs-angular",
    "owner_symbol": "TableQuickSearchComponent (không đổi)",
    "invariant_refs": [
     "INV-001"
    ]
   }
  ],
  "public_contracts": [
   {
    "id": "API-001",
    "kind": "api",
    "signature": "Bỏ SdTableOptionFilter.externalFilterActions, SdTableExternalFilterActions và field tương ứng trong SD_TABLE_CONFIGURATION.filter",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "Chưa phát hành nên không phá consumer nào. Thay cho API-001 của bản 1.",
    "migration": "Không cần. Muốn người dùng bật/tắt ô lọc: config.visible: true (Thiết lập, tab Bộ lọc).",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "API-002",
    "kind": "api",
    "signature": "SdTableOptionFilter.applyOn?: 'commit' | 'search' (mặc định 'commit'); cùng field trong SD_TABLE_CONFIGURATION.filter",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "Như bản 1.",
    "migration": "manualFilter: true → applyOn: 'search'.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "API-003",
    "kind": "api",
    "signature": "Bỏ SdTableOptionFilter.hideExternalFilterToolbar và manualFilter, cùng hai field tương ứng trong SD_TABLE_CONFIGURATION.filter",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "BREAKING, như bản 1.",
    "migration": "hideExternalFilterToolbar: true → bỏ dòng; manualFilter: true → applyOn: 'search'.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "API-004",
    "kind": "api",
    "signature": "@deprecated, không tác dụng: collapsible, externalFilterCollapsed, externalFilterPerRow, SdTableLayout.externalFilterCollapsed, SdPageListComponent.externalFilterCollapsed",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "Như bản 1.",
    "migration": "Xoá dòng khi tiện.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "API-005",
    "kind": "api",
    "signature": "Khoá i18n mới cho 5 locale: core.component.table.filter-clear, core.component.table.filter-options (cùng filter-pending của bản 1). Nhãn trong menu dùng lại core.component.query-bar.saved-filters.*",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "Không đổi type. core.component.table.clear-selection giữ lại cho nút bỏ chọn dòng.",
    "migration": "Không cần.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "API-006",
    "kind": "api",
    "signature": "SdTableOptionFilter.savedFilters?: { key: string }, chỉ ở option của bảng; dữ liệu ở localStorage \"sd-table:savedFilters:<key>\" dạng [{ id, name, value }]",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "Mới, tuỳ chọn, mặc định tắt. Định dạng value là nội bộ, không cam kết cho ứng dụng đọc trực tiếp.",
    "migration": "Không cần. Danh sách sd-query-bar:savedFilters:* không bị đọc, chuyển hay xoá.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "API-007",
    "kind": "api",
    "signature": "SdTableExternalFilter.hidden?: boolean; defaultShowing @deprecated (R-018)",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "Đã làm khi thực thi bản 1; ghi lại để hợp đồng đầy đủ. true của defaultShowing không có tác dụng, false vẫn ẩn, hidden thắng.",
    "migration": "defaultShowing: true → bỏ dòng; ô cần ẩn lúc đầu → hidden: true.",
    "invariant_refs": [
     "INV-001"
    ]
   }
  ],
  "security_trust_boundaries": [],
  "cross_repository_integration": [],
  "adopted_decision_refs": [
   "D-001",
   "D-002",
   "D-004",
   "D-005",
   "D-006",
   "D-007",
   "D-008",
   "D-010",
   "D-011",
   "D-012",
   "D-013",
   "D-014",
   "D-015",
   "D-016",
   "D-017",
   "D-018",
   "D-019",
   "D-020",
   "D-021",
   "D-022"
  ],
  "deferred_decision_refs": [],
  "assumption_refs": [
   "A-001",
   "A-002",
   "A-003",
   "A-004"
  ],
  "validation_obligations": [
   {
    "id": "VAL-001",
    "owner": "sdcorejs-angular",
    "expected_proof": "Spec external-filter và table của bản 1 về vị trí hàng, landmark và điều kiện không render vẫn pass, trừ các kỳ vọng về việc có hay không có khối cụm nút trong hàng (BND-001, BND-002).",
    "invariant_refs": [
     "INV-001"
    ],
    "acceptance_criterion_refs": [
     "AC-001",
     "AC-002"
    ]
   },
   {
    "id": "VAL-002",
    "owner": "sdcorejs-angular",
    "expected_proof": "Spec bố cục: ô 220px, xếp dọc ≤ 550px; ✕ hiện/ẩn không làm ô đổi vị trí; Tìm kiếm đứng yên; hai nút ghép liền; không có nút Tuỳ chỉnh.",
    "invariant_refs": [
     "INV-001"
    ],
    "acceptance_criterion_refs": [
     "AC-003",
     "AC-004"
    ]
   },
   {
    "id": "VAL-003",
    "owner": "sdcorejs-angular",
    "expected_proof": "Spec nút Tìm kiếm và chấm: form invalid, áp dụng một lần, chấm tắt sau áp dụng, Bỏ lọc, chọn bộ lọc đã lưu.",
    "invariant_refs": [
     "INV-001"
    ],
    "acceptance_criterion_refs": [
     "AC-005",
     "AC-006"
    ]
   },
   {
    "id": "VAL-004",
    "owner": "sdcorejs-angular",
    "expected_proof": "Spec cấu hình và type: applyOn ở option và cấu hình chung; externalFilterActions không còn; savedFilters không nhận từ cấu hình chung.",
    "invariant_refs": [
     "INV-001"
    ],
    "acceptance_criterion_refs": [
     "AC-007",
     "AC-015",
     "AC-018"
    ]
   },
   {
    "id": "VAL-005",
    "owner": "sdcorejs-angular",
    "expected_proof": "Build và spec consumer nội bộ: entity-picker, generic-list, sd-page-list, pattern shell; pattern:docs --check.",
    "invariant_refs": [
     "INV-001"
    ],
    "acceptance_criterion_refs": [
     "AC-008",
     "AC-009",
     "AC-016"
    ]
   },
   {
    "id": "VAL-006",
    "owner": "sdcorejs-angular",
    "expected_proof": "Spec hàng gộp với quick search: một hàng, đúng thứ tự, một role=\"search\", đường ngăn chỉ tô khi có nút nhìn thấy, Enter vẫn áp dụng từ khoá.",
    "invariant_refs": [
     "INV-001"
    ],
    "acceptance_criterion_refs": [
     "AC-010"
    ]
   },
   {
    "id": "VAL-007",
    "owner": "sdcorejs-angular",
    "expected_proof": "Các spec lọc hiện có pass không đổi kỳ vọng về giá trị lọc, thời điểm reload và autoId; test Bỏ lọc của external-filter chuyển lên sd-table thật (BND-010); indicator footer màu error; so trực quan với hai khung G2 trên canvas.",
    "invariant_refs": [
     "INV-001"
    ],
    "acceptance_criterion_refs": [
     "AC-011",
     "AC-012",
     "AC-013"
    ]
   },
   {
    "id": "VAL-008",
    "owner": "sdcorejs-angular",
    "expected_proof": "Full test v19 có coverage, e2e page-list / table-filter-menus / query-bar, build v19, sync, check:sync, test:scripts, lint trên dòng đổi; docs và CHANGELOG cập nhật.",
    "invariant_refs": [
     "INV-001"
    ],
    "acceptance_criterion_refs": [
     "AC-014"
    ]
   },
   {
    "id": "VAL-009",
    "owner": "sdcorejs-angular",
    "expected_proof": "Spec Bỏ lọc với mặc định khác rỗng, kể cả chuỗi ngày dạng - mà control ghi lại dạng /, và Date có giờ trong ngày khi người dùng chỉ đi qua ô: về mặc định, đọc một lần, onClearFilter một lần, sau đó changed là false.",
    "invariant_refs": [
     "INV-001"
    ],
    "acceptance_criterion_refs": [
     "AC-017"
    ]
   },
   {
    "id": "VAL-010",
    "owner": "sdcorejs-angular",
    "expected_proof": "Spec lưu rồi chọn trên bảng tạo lại: đủ loại giá trị và giữ đúng kiểu đã lưu, ô đã xoá khỏi mặc định vẫn trống, đọc một lần với cả hai applyOn, sort/cột/số dòng giữ nguyên; field lạ, ô bắt buộc, object lạ, operator không còn hợp lệ, quick filter đang khoá không bị ghi đè, onChange gọi một lần, JSON hỏng, ghi lỗi; util có test riêng cho trường hợp mặc định đổi sau khi lưu.",
    "invariant_refs": [
     "INV-001"
    ],
    "acceptance_criterion_refs": [
     "AC-019",
     "AC-020"
    ]
   },
   {
    "id": "VAL-011",
    "owner": "sdcorejs-angular",
    "expected_proof": "Spec menu ở bảng (thứ tự, phím, Esc, Hoàn tác, mục bị khoá) và spec hiện có của menu trong sd-query-bar pass không đổi kỳ vọng; thùng rác màu error ở cả hai nơi.",
    "invariant_refs": [
     "INV-001"
    ],
    "acceptance_criterion_refs": [
     "AC-021",
     "AC-022"
    ]
   },
   {
    "id": "VAL-012",
    "owner": "sdcorejs-angular",
    "expected_proof": "Spec hidden / defaultShowing / required và bật ô ở Thiết lập; hàng biến mất khi không còn ô và nút luôn hiện.",
    "invariant_refs": [
     "INV-001"
    ],
    "acceptance_criterion_refs": [
     "AC-023"
    ]
   }
  ],
  "profile_sections": {
   "frontend_architecture_ref": {
    "reference": "plan_context.frontend_architecture",
    "conformance_invariant_refs": [
     "INV-001"
    ]
   },
   "agent_architecture_ref": null
  },
  "change_control": {
   "revision": 2,
   "supersedes": "architecture-sd-table-external-filter-row-r1"
  }
 }
}
```

## Authority and review provenance

- Hội thoại 2026-12-15: tại cổng duyệt kiến trúc bản 2, người dùng trả lời "Duyệt".
- Người dùng xem bản tóm tắt và link bản nháp; không xác nhận đã đọc toàn văn (document_review_performed: false).
- Review độc lập chỉ đọc (agent riêng) trước khi trình duyệt; kết quả ghi ở mục Review của bản nháp.
- Thay thế kiến trúc bản 1 (`architecture-sd-table-external-filter-row-r1`).
- `approved_architecture_path` và `approved_architecture_hash` trong context là `null`; giá trị thật được điền ở handoff sau khi chụp (không tự tham chiếu trong phần được băm).

## Skill provenance

sdcorejs-architecture (self-review attempt 1 / 3; authority: explicit-user-choice)
