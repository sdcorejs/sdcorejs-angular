---
approval_hash: "sha256:v1:c1fa841404b709ff9b201026fdb396852c6c87b9d238e7e3786f804efd5e36dd"
approval_source: "explicit-user-choice"
approved_at: "2026-12-14T10:17:06.000Z"
approved_by: "user"
artifact_id: "architecture-sd-table-external-filter-row-r1"
artifact_kind: "architecture"
change_control:
  revision: 1
  supersedes: null
change_ref: "sd-table-external-filter-row"
commit_policy: "with-change"
contract_id: "sd-table-external-filter-row"
document_review_performed: false
execution_host_repository_id: "sdcorejs-workspace"
instruction_reference: "Hội thoại 2026-12-14: tại cổng duyệt kiến trúc (sau review độc lập chỉ đọc, 6 điểm nên sửa đã áp dụng), người dùng trả lời \"Duyệt\""
integration_owner_repository_id: "sdcorejs-angular"
owner: "sdcorejs-architecture"
owner_module_id: "components/table"
owner_repository_id: "sdcorejs-angular"
owner_repository_role: "library"
parent_references:
  - approval_hash: "sha256:v1:9973ea5525567ae8f9f28f6f31e769adde37cfe4a646755936d153faa362ec4b"
    artifact_id: "spec-sd-table-external-filter-row-r1"
    artifact_kind: "spec"
    repository_id: "sdcorejs-angular"
    revision: "96672aaa2335a93602524d1371a243b5c0fd4cdc"
parent_repository_id: "sdcorejs-angular"
profile_confidence: "high"
repository_relative_path: ".sdcorejs/architecture/angular/2026-12-14-17-08-sd-table-external-filter-row.md"
requirement_id: "R-001"
schema_version: 1
sourceDraftPath: ".sdcorejs/docs/architecture/2026-12-14-17-08-sd-table-external-filter-row-architecture.md"
source_plan: "none"
source_revision: "96672aaa2335a93602524d1371a243b5c0fd4cdc"
source_spec: ".sdcorejs/specs/angular/2026-12-14-15-53-sd-table-external-filter-row.md"
stack_profile: "core-ui-angular"
status: "approved"
supersedes: null
target_root_kind: "target-project"
track: "angular"
---
# sd-table: external filter gắn vào card bảng (Core UI) - Approved Architecture

> Bản chụp bất biến, lập sau khi người dùng duyệt tường minh (explicit-user-choice). Người dùng duyệt dựa trên bản tóm tắt các quyết định ở cổng duyệt; không xác nhận đã đọc toàn văn. Không sửa trực tiếp; thay đổi thì tạo revision mới qua `sdcorejs-architecture`.

## Approved contract

# Kiến trúc - sd-table: external filter gắn vào card bảng (Core UI)

Đặc tả đã duyệt: `.sdcorejs/specs/angular/2026-12-14-15-53-sd-table-external-filter-row.md` (`sha256:v1:9973ea5525567ae8f9f28f6f31e769adde37cfe4a646755936d153faa362ec4b`). Chỉ chốt những điểm các phần việc độc lập có thể hiểu khác nhau; thứ tự file và task để plan quyết định.

## Ranh giới

**BND-001.** Hàng filter không có quick search: host của ExternalFilterComponent là hàng (nền var(--sd-table-bg), đệm 12px 16px, container-type: inline-size, --sd-control-label-bg theo nền bảng; role="search" + aria-label core.component.table.filter chỉ gắn khi hàng đứng riêng và rowVisible()). table.component.html đặt <external-filter> bên trong .sd-table-surface, trước quick search và vùng bảng; bỏ class mb-16; .sd-table-surface--quick-search (bo góc, nền) mở rộng cho cả trường hợp chỉ có hàng external filter. Hệ quả: hàng nằm dưới slot [sdTableTop] (hiện nó nằm trên) — ghi trong docs và CHANGELOG.

**BND-002.** Hàng filter có quick search: TableQuickSearchComponent là hàng duy nhất. ExternalFilterComponent vẫn được render (giữ form, giá trị, trạng thái), luôn đặt trước quick search trong cùng khối hoặc khối cha để biến tham chiếu #ef thấy được từ quick search; với input embedded = true host là display: none. Hai <ng-template> fieldsTemplate và actionsTemplate khai báo ở cấp cao nhất của template external-filter, ngoài mọi @if, đọc bằng viewChild.required. ExternalFilterComponent công khai (trong component, không export) computed rowVisible (filter không disabled, có externalFilters, không BrowserUtilities.isMobile()) và hasActions (clearable || customizable || applyOn "search"). Bảng chỉ truyền startTemplate = ef.fieldsTemplate() khi rowVisible(), actionsTemplate = ef.actionsTemplate() khi rowVisible() && hasActions(). Quick search chèn startTemplate trước các dropdown và actionsTemplate sau ô từ khoá, cả hai trong .sd-quick-search-controls; rightTemplate giữ ngoài controls, đường ngăn 1px chỉ vẽ khi có cả actionsTemplate và rightTemplate.

**BND-003.** Landmark: luôn đúng một role="search" cho hàng. Đứng riêng: host external-filter (khi rowVisible()). Gộp: .sd-quick-search-controls như hiện tại; aria-label là core.component.table.filter khi có startTemplate, giữ core.component.table.search khi không có.

**BND-004.** Style: mọi rule cho ô và cụm nút của external-filter viết bằng class trên phần tử trong template (không dùng :host làm tổ tiên, không đặt CSS variable trên :host) để vẫn áp dụng khi template được chèn sang quick search. fieldsTemplate có một phần tử gốc cho mỗi ô (class sd-external-filter-field, flex 0 0 220px) để các ô là con trực tiếp của vùng flex-wrap. Quy tắc 220px và @container (max-width: 550px) xếp dọc 100% nằm trong một partial SCSS nội bộ; quick search chỉ dùng partial này cho các phần tử từ startTemplate/actionsTemplate, giữ nguyên gap 12px và kích thước dropdown/ô từ khoá hiện có.

**BND-005.** Cấu hình gộp trong bước resolve option của table.component.ts, theo đúng kiểu hideInlineFilter (option.filter là object của consumer, bị ghi tại chỗ): option.filter.applyOn = option.filter.applyOn ?? configuration.filter.applyOn (không ghi literal "commit"); option.filter.externalFilterActions chỉ ghi khi configuration có giá trị: { ...configuration.filter.externalFilterActions, ...option.filter.externalFilterActions }. Mặc định áp khi đọc: applyOn ?? "commit", clearable === true, customizable === true. Không nơi nào khác đọc SD_TABLE_CONFIGURATION cho hai field này.

**BND-006.** Ba nơi tiêu thụ applyOn đã gộp (đọc với ?? "commit"): ExternalFilterComponent.onFilter (tự áp dụng khi khác "search"), hiển thị nút Tìm kiếm (khi "search"), và query bar (truyền thẳng vào SdQueryBarOption.applyOn). Thay cho mọi chỗ đọc manualFilter hiện có.

**BND-007.** Trạng thái "có thay đổi chưa áp dụng" thuộc ExternalFilterComponent. Mọi lần filterRegister.value phát đều coi là đã áp dụng, kể cả updateFilter() với notReload và khi reload bị chặn vì thiếu field bắt buộc (khớp hành vi dữ liệu hiện tại). applied = structuredClone của externalFilter tại lần phát đó. dirty là computed đọc cả signal externalFilter() và một signal phiên bản tăng khi form.valueChanges phát, so với applied bằng một hàm so sánh nội bộ: bỏ qua khác biệt giữa các dạng trống theo quy tắc #filtered; Date so bằng getTime(), Date với chuỗi ISO cùng thời điểm coi là bằng; mảng so theo thứ tự; object so theo key. Chỉ dùng cho indicator của nút Tìm kiếm.

## Hướng phụ thuộc

- **TableComponent (table.component.html/ts)** → ExternalFilterComponent, TableQuickSearchComponent. Bảng quyết định khi nào gộp (có quick search, không query-bar, không card), truyền option đã gộp và nối template của external-filter sang quick-search.
- **TableQuickSearchComponent** → TemplateRef (startTemplate, actionsTemplate, rightTemplate). Quick search không import hay biết về ExternalFilterComponent; chỉ chèn template được truyền vào.
- **ExternalFilterComponent** → TableFilterRegister, SdButton (indicator), các control form. Giữ nguyên nguồn sự thật của giá trị lọc là filterRegister; chỉ thêm đọc applyOn/externalFilterActions từ filter input.
- **entity-picker, generic-list, sd-page-list, pattern shell, showcase** → SdTableOptionFilter. Consumer nội bộ chỉ đổi option truyền vào; không phụ thuộc vào component con của bảng.

## Chủ sở hữu trạng thái

- Giá trị đang nhập, bản applied, dirty, trạng thái bật/tắt từng ô (inlineExternal): `ExternalFilterComponent`.
- Giá trị đã áp dụng và cấu hình lọc lưu trữ: `TableFilterRegister (không đổi)`.
- option.filter đã gộp (externalFilterActions, applyOn): `TableComponent`.
- Từ khoá và dropdown của quick search: `TableQuickSearchComponent (không đổi)`.

## Gate

Giữ nguyên gate của spec: `required`, tín hiệu `public-api-contract`. Ngoài các thay đổi spec nêu ở lý do gate, bản spec đã duyệt còn bỏ `manualFilter` và thêm `filter.applyOn` (dùng chung với query bar); hai điểm này nằm trong API-002 và API-003 dưới đây.

## Hợp đồng public

- **API-001** - `SdTableOptionFilter.externalFilterActions?: SdTableExternalFilterActions; export interface SdTableExternalFilterActions { clearable?: boolean; customizable?: boolean } từ @sdcorejs/angular/components/table; cùng field trong SD_TABLE_CONFIGURATION.filter`. Tương thích: Mới, tuỳ chọn; mặc định false/false nên bảng không đặt gì mất nút Xoá bộ lọc và Tuỳ chỉnh (đổi hành vi không lỗi build). Chuyển đổi: Muốn giữ hai nút: đặt { clearable: true, customizable: true } ở từng bảng hoặc một lần trong SD_TABLE_CONFIGURATION.filter. Ghi trong Before upgrading.
- **API-002** - `SdTableOptionFilter.applyOn?: 'commit' | 'search' (mặc định 'commit'); cùng field trong SD_TABLE_CONFIGURATION.filter; cùng tên và giá trị với SdQueryBarOption.applyOn`. Tương thích: Mới, tuỳ chọn; 'commit' giữ hành vi mặc định hiện tại cho cả external filter và query bar. Chuyển đổi: manualFilter: true → applyOn: 'search'.
- **API-003** - `Bỏ SdTableOptionFilter.hideExternalFilterToolbar và manualFilter, cùng hai field tương ứng trong SD_TABLE_CONFIGURATION.filter`. Tương thích: BREAKING: consumer đang đặt hai field này lỗi biên dịch. Chuyển đổi: hideExternalFilterToolbar: true → bỏ dòng; manualFilter: true → applyOn: 'search'. Mục Changed (BREAKING for consumers) có diff.
- **API-004** - `@deprecated, không tác dụng: SdTableOptionFilter.collapsible, externalFilterCollapsed, externalFilterPerRow (và field trong SD_TABLE_CONFIGURATION.filter); SdTableLayout.externalFilterCollapsed thành optional; SdPageListComponent.externalFilterCollapsed`. Tương thích: Giữ type để không vỡ build; giá trị bị bỏ qua. Chuyển đổi: Xoá dòng khi tiện; sẽ bị bỏ ở release BREAKING sau.
- **API-005** - `Hiển thị: nút thiết lập ở footer dùng indicator màu error (bỏ indicatorColor="primary"); thêm khoá i18n core.component.table.filter-pending cho 5 locale (Record<string,string>, không bắt buộc với locale tuỳ biến)`. Tương thích: Không đổi type; chỉ đổi màu chấm. Chuyển đổi: Không cần.

## API consistency (theo AGENTS.md)

- `applyOn` dùng đúng tên, kiểu chuỗi và giá trị của `SdQueryBarOption.applyOn`; khác duy nhất là mặc định của bảng là `'commit'` (sd-query-bar đứng riêng mặc định `'search'`) để giữ hành vi hiện tại. JSDoc ghi rõ.
- `externalFilterActions` là object nhóm như `filter.queryBar`; cờ boolean hậu tố `-able` như `clearable` (sd-input, sd-search-field), `collapsible`, `sortable`, `modeSelectable`.
- `startTemplate` / `actionsTemplate` của quick search (nội bộ, không export) theo cùng kiểu với `rightTemplate` sẵn có.
- Gộp cấu hình: `externalFilterActions` gộp theo field như `queryBar`; `applyOn` theo kiểu `option ?? configuration ?? mặc định` như `hideInlineFilter`.
- Bốn dòng Angular: chỉ sửa v19 rồi `npm run sync`.
- Independent review: đã chạy một lượt review chỉ đọc bằng agent riêng (không chặn; 6 điểm nên sửa và 1 ghi chú đã đưa vào BND-001, BND-002, BND-003, BND-004, BND-005, BND-007 và phần giới hạn). Chưa có review của người.

## Frontend profile cho plan

Không tạo component, route, store hay provider mới. ExternalFilterComponent thêm input nội bộ `embedded` và hai `TemplateRef` (đọc bằng `viewChild.required`); TableQuickSearchComponent thêm hai input template. Partial SCSS nội bộ cho quy tắc hàng. Test bằng TestBed với `sd-table` thật cho bố cục/gộp hàng và test component cho dirty và cờ. Liên kết INV-001.

## Invariant và nghĩa vụ kiểm chứng

INV-001 giữ nguyên từ spec.

| Nghĩa vụ | Bằng chứng | AC |
| --- | --- | --- |
| VAL-001 | Spec external-filter + table: vị trí hàng trong .sd-table-surface, không sd-section, landmark, điều kiện không render (disabled, rỗng, query-bar, card, mobile). | AC-001, AC-002 |
| VAL-002 | Spec bố cục: ô 220px, container ≤ 550px xếp dọc, thứ tự và trạng thái nút, menu Tuỳ chỉnh. | AC-003, AC-004 |
| VAL-003 | Spec nút Tìm kiếm và dirty: applyOn 'search', form invalid, áp dụng một lần, chấm bật/tắt (đổi, áp dụng, đổi về giá trị cũ, xoá). | AC-005, AC-006 |
| VAL-004 | Spec gộp cấu hình: mặc định, option thắng, gộp theo field cho externalFilterActions, applyOn cho external filter và query bar. | AC-007, AC-015 |
| VAL-005 | Build và spec consumer nội bộ: không còn hideExternalFilterToolbar/manualFilter; entity-picker, generic-list, sd-page-list, pattern shell theo API mới; pattern:docs --check. | AC-008, AC-009, AC-016 |
| VAL-006 | Spec gộp hàng với quick search: một hàng, thứ tự start → dropdown → từ khoá → actions → ngăn → right, một role="search", Enter vẫn áp dụng từ khoá. | AC-010 |
| VAL-007 | Indicator footer data-color="error"; các spec lọc hiện có pass không đổi kỳ vọng; so trực quan với canvas. | AC-011, AC-012, AC-013 |
| VAL-008 | Full test v19 có coverage, build v19, sync, check:sync, test:scripts, lint trên dòng đổi; docs và CHANGELOG cập nhật. | AC-014 |

## Lựa chọn và giới hạn

- Chèn template của external-filter vào quick search, thay vì để external-filter bọc quick search (sẽ phải chuyển tiếp mọi input/output của quick search) hay dùng `display: contents` (mất container query và khó sắp thứ tự).
- Giữ một ExternalFilterComponent có trạng thái cho cả hai trường hợp, không tách thành component ô và component nút.
- Không đổi TableFilterRegister, mobile filter, query bar UI.
- Phạm vi repository: chỉ `sdcorejs-angular`.
- Hàng gộp với quick search: thứ tự của R-008 thắng; quy tắc "cụm nút bám hàng đầu" của R-003 chỉ áp dụng cho hàng đứng riêng.
- Giới hạn đã chấp nhận của chấm: ô custom (`filterDef`) sửa giá trị mà không qua control đăng ký trong `form` sẽ không bật chấm cho tới lần đổi giá trị kế tiếp qua form.

## Review

Tự rà soát: hash và graph của spec cha hợp lệ; chủ sở hữu và gate khớp spec; tham chiếu R/AC/A/D/INV hợp lệ qua validateArchitectureContext; cả 16 tiêu chí gắn với một nghĩa vụ kiểm chứng; đường dẫn ghi nằm trong phạm vi cho phép. Review độc lập: không có lỗi chặn; các điểm nên sửa đã áp dụng (điều kiện gộp và hiển thị, khai báo template ngoài @if, style không dựa vào :host, gộp cấu hình không ghi literal, quy tắc so sánh và thời điểm "đã áp dụng" của chấm, vị trí so với [sdTableTop]). `approved_architecture_path` và `approved_architecture_hash` để trống cho tới khi duyệt.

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
   "artifact_id": "spec-sd-table-external-filter-row-r1",
   "artifact_kind": "spec",
   "revision": "96672aaa2335a93602524d1371a243b5c0fd4cdc",
   "approval_hash": "sha256:v1:9973ea5525567ae8f9f28f6f31e769adde37cfe4a646755936d153faa362ec4b"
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
   "rationale": "Đổi public API của sd-table: bỏ filter.hideExternalFilterToolbar (breaking), thêm filter.externalFilterActions ở option và SD_TABLE_CONFIGURATION, deprecate collapsible/externalFilterCollapsed/externalFilterPerRow và SdTableLayout.externalFilterCollapsed; entity-picker, generic-list và sd-page-list là consumer nội bộ phải chuyển theo."
  },
  "invariants": [
   {
    "id": "INV-001",
    "statement": "Giá trị lọc gửi đi, thời điểm reload (manualFilter: true cũ tương đương applyOn 'search'), cache, autoId của nút và ô, giao diện điện thoại/query-bar/card giữ nguyên; chỉ bố cục desktop của external filter và các option đã nêu thay đổi.",
    "scope": "components/table (external-filter, quick-search, table, query-bar wiring) và consumer nội bộ",
    "owner": "sdcorejs-angular",
    "rationale": "Thay đổi là bố cục và API cấu hình; không được đổi dữ liệu hay hành vi lọc mà consumer dựa vào.",
    "verification_method": "Các spec lọc, query-bar, mobile hiện có pass với kỳ vọng không đổi (chỉ đổi tên option manualFilter → applyOn); spec mới phủ bố cục, cờ và dirty.",
    "requirement_refs": [
     "R-001",
     "R-004",
     "R-005",
     "R-010",
     "R-012"
    ],
    "decision_refs": [
     "D-011",
     "D-013",
     "D-014"
    ]
   }
  ],
  "boundaries": [
   {
    "id": "BND-001",
    "statement": "Hàng filter không có quick search: host của ExternalFilterComponent là hàng (nền var(--sd-table-bg), đệm 12px 16px, container-type: inline-size, --sd-control-label-bg theo nền bảng; role=\"search\" + aria-label core.component.table.filter chỉ gắn khi hàng đứng riêng và rowVisible()). table.component.html đặt <external-filter> bên trong .sd-table-surface, trước quick search và vùng bảng; bỏ class mb-16; .sd-table-surface--quick-search (bo góc, nền) mở rộng cho cả trường hợp chỉ có hàng external filter. Hệ quả: hàng nằm dưới slot [sdTableTop] (hiện nó nằm trên) — ghi trong docs và CHANGELOG.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-002",
    "statement": "Hàng filter có quick search: TableQuickSearchComponent là hàng duy nhất. ExternalFilterComponent vẫn được render (giữ form, giá trị, trạng thái), luôn đặt trước quick search trong cùng khối hoặc khối cha để biến tham chiếu #ef thấy được từ quick search; với input embedded = true host là display: none. Hai <ng-template> fieldsTemplate và actionsTemplate khai báo ở cấp cao nhất của template external-filter, ngoài mọi @if, đọc bằng viewChild.required. ExternalFilterComponent công khai (trong component, không export) computed rowVisible (filter không disabled, có externalFilters, không BrowserUtilities.isMobile()) và hasActions (clearable || customizable || applyOn \"search\"). Bảng chỉ truyền startTemplate = ef.fieldsTemplate() khi rowVisible(), actionsTemplate = ef.actionsTemplate() khi rowVisible() && hasActions(). Quick search chèn startTemplate trước các dropdown và actionsTemplate sau ô từ khoá, cả hai trong .sd-quick-search-controls; rightTemplate giữ ngoài controls, đường ngăn 1px chỉ vẽ khi có cả actionsTemplate và rightTemplate.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-003",
    "statement": "Landmark: luôn đúng một role=\"search\" cho hàng. Đứng riêng: host external-filter (khi rowVisible()). Gộp: .sd-quick-search-controls như hiện tại; aria-label là core.component.table.filter khi có startTemplate, giữ core.component.table.search khi không có.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-004",
    "statement": "Style: mọi rule cho ô và cụm nút của external-filter viết bằng class trên phần tử trong template (không dùng :host làm tổ tiên, không đặt CSS variable trên :host) để vẫn áp dụng khi template được chèn sang quick search. fieldsTemplate có một phần tử gốc cho mỗi ô (class sd-external-filter-field, flex 0 0 220px) để các ô là con trực tiếp của vùng flex-wrap. Quy tắc 220px và @container (max-width: 550px) xếp dọc 100% nằm trong một partial SCSS nội bộ; quick search chỉ dùng partial này cho các phần tử từ startTemplate/actionsTemplate, giữ nguyên gap 12px và kích thước dropdown/ô từ khoá hiện có.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-005",
    "statement": "Cấu hình gộp trong bước resolve option của table.component.ts, theo đúng kiểu hideInlineFilter (option.filter là object của consumer, bị ghi tại chỗ): option.filter.applyOn = option.filter.applyOn ?? configuration.filter.applyOn (không ghi literal \"commit\"); option.filter.externalFilterActions chỉ ghi khi configuration có giá trị: { ...configuration.filter.externalFilterActions, ...option.filter.externalFilterActions }. Mặc định áp khi đọc: applyOn ?? \"commit\", clearable === true, customizable === true. Không nơi nào khác đọc SD_TABLE_CONFIGURATION cho hai field này.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-006",
    "statement": "Ba nơi tiêu thụ applyOn đã gộp (đọc với ?? \"commit\"): ExternalFilterComponent.onFilter (tự áp dụng khi khác \"search\"), hiển thị nút Tìm kiếm (khi \"search\"), và query bar (truyền thẳng vào SdQueryBarOption.applyOn). Thay cho mọi chỗ đọc manualFilter hiện có.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-007",
    "statement": "Trạng thái \"có thay đổi chưa áp dụng\" thuộc ExternalFilterComponent. Mọi lần filterRegister.value phát đều coi là đã áp dụng, kể cả updateFilter() với notReload và khi reload bị chặn vì thiếu field bắt buộc (khớp hành vi dữ liệu hiện tại). applied = structuredClone của externalFilter tại lần phát đó. dirty là computed đọc cả signal externalFilter() và một signal phiên bản tăng khi form.valueChanges phát, so với applied bằng một hàm so sánh nội bộ: bỏ qua khác biệt giữa các dạng trống theo quy tắc #filtered; Date so bằng getTime(), Date với chuỗi ISO cùng thời điểm coi là bằng; mảng so theo thứ tự; object so theo key. Chỉ dùng cho indicator của nút Tìm kiếm.",
    "invariant_refs": [
     "INV-001"
    ]
   }
  ],
  "dependency_directions": [
   {
    "from": "TableComponent (table.component.html/ts)",
    "to": "ExternalFilterComponent, TableQuickSearchComponent",
    "rationale": "Bảng quyết định khi nào gộp (có quick search, không query-bar, không card), truyền option đã gộp và nối template của external-filter sang quick-search.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "from": "TableQuickSearchComponent",
    "to": "TemplateRef (startTemplate, actionsTemplate, rightTemplate)",
    "rationale": "Quick search không import hay biết về ExternalFilterComponent; chỉ chèn template được truyền vào.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "from": "ExternalFilterComponent",
    "to": "TableFilterRegister, SdButton (indicator), các control form",
    "rationale": "Giữ nguyên nguồn sự thật của giá trị lọc là filterRegister; chỉ thêm đọc applyOn/externalFilterActions từ filter input.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "from": "entity-picker, generic-list, sd-page-list, pattern shell, showcase",
    "to": "SdTableOptionFilter",
    "rationale": "Consumer nội bộ chỉ đổi option truyền vào; không phụ thuộc vào component con của bảng.",
    "invariant_refs": [
     "INV-001"
    ]
   }
  ],
  "data_state_owners": [
   {
    "subject": "Giá trị đang nhập, bản applied, dirty, trạng thái bật/tắt từng ô (inlineExternal)",
    "owner_repository_id": "sdcorejs-angular",
    "owner_symbol": "ExternalFilterComponent",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "subject": "Giá trị đã áp dụng và cấu hình lọc lưu trữ",
    "owner_repository_id": "sdcorejs-angular",
    "owner_symbol": "TableFilterRegister (không đổi)",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "subject": "option.filter đã gộp (externalFilterActions, applyOn)",
    "owner_repository_id": "sdcorejs-angular",
    "owner_symbol": "TableComponent",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "subject": "Từ khoá và dropdown của quick search",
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
    "signature": "SdTableOptionFilter.externalFilterActions?: SdTableExternalFilterActions; export interface SdTableExternalFilterActions { clearable?: boolean; customizable?: boolean } từ @sdcorejs/angular/components/table; cùng field trong SD_TABLE_CONFIGURATION.filter",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "Mới, tuỳ chọn; mặc định false/false nên bảng không đặt gì mất nút Xoá bộ lọc và Tuỳ chỉnh (đổi hành vi không lỗi build).",
    "migration": "Muốn giữ hai nút: đặt { clearable: true, customizable: true } ở từng bảng hoặc một lần trong SD_TABLE_CONFIGURATION.filter. Ghi trong Before upgrading.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "API-002",
    "kind": "api",
    "signature": "SdTableOptionFilter.applyOn?: 'commit' | 'search' (mặc định 'commit'); cùng field trong SD_TABLE_CONFIGURATION.filter; cùng tên và giá trị với SdQueryBarOption.applyOn",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "Mới, tuỳ chọn; 'commit' giữ hành vi mặc định hiện tại cho cả external filter và query bar.",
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
    "compatibility": "BREAKING: consumer đang đặt hai field này lỗi biên dịch.",
    "migration": "hideExternalFilterToolbar: true → bỏ dòng; manualFilter: true → applyOn: 'search'. Mục Changed (BREAKING for consumers) có diff.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "API-004",
    "kind": "api",
    "signature": "@deprecated, không tác dụng: SdTableOptionFilter.collapsible, externalFilterCollapsed, externalFilterPerRow (và field trong SD_TABLE_CONFIGURATION.filter); SdTableLayout.externalFilterCollapsed thành optional; SdPageListComponent.externalFilterCollapsed",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "Giữ type để không vỡ build; giá trị bị bỏ qua.",
    "migration": "Xoá dòng khi tiện; sẽ bị bỏ ở release BREAKING sau.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "API-005",
    "kind": "api",
    "signature": "Hiển thị: nút thiết lập ở footer dùng indicator màu error (bỏ indicatorColor=\"primary\"); thêm khoá i18n core.component.table.filter-pending cho 5 locale (Record<string,string>, không bắt buộc với locale tuỳ biến)",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "Không đổi type; chỉ đổi màu chấm.",
    "migration": "Không cần.",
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
   "D-003",
   "D-004",
   "D-005",
   "D-006",
   "D-007",
   "D-008",
   "D-009",
   "D-010",
   "D-011",
   "D-012",
   "D-013",
   "D-014"
  ],
  "deferred_decision_refs": [],
  "assumption_refs": [
   "A-001",
   "A-002"
  ],
  "validation_obligations": [
   {
    "id": "VAL-001",
    "owner": "sdcorejs-angular",
    "expected_proof": "Spec external-filter + table: vị trí hàng trong .sd-table-surface, không sd-section, landmark, điều kiện không render (disabled, rỗng, query-bar, card, mobile).",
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
    "expected_proof": "Spec bố cục: ô 220px, container ≤ 550px xếp dọc, thứ tự và trạng thái nút, menu Tuỳ chỉnh.",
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
    "expected_proof": "Spec nút Tìm kiếm và dirty: applyOn 'search', form invalid, áp dụng một lần, chấm bật/tắt (đổi, áp dụng, đổi về giá trị cũ, xoá).",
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
    "expected_proof": "Spec gộp cấu hình: mặc định, option thắng, gộp theo field cho externalFilterActions, applyOn cho external filter và query bar.",
    "invariant_refs": [
     "INV-001"
    ],
    "acceptance_criterion_refs": [
     "AC-007",
     "AC-015"
    ]
   },
   {
    "id": "VAL-005",
    "owner": "sdcorejs-angular",
    "expected_proof": "Build và spec consumer nội bộ: không còn hideExternalFilterToolbar/manualFilter; entity-picker, generic-list, sd-page-list, pattern shell theo API mới; pattern:docs --check.",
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
    "expected_proof": "Spec gộp hàng với quick search: một hàng, thứ tự start → dropdown → từ khoá → actions → ngăn → right, một role=\"search\", Enter vẫn áp dụng từ khoá.",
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
    "expected_proof": "Indicator footer data-color=\"error\"; các spec lọc hiện có pass không đổi kỳ vọng; so trực quan với canvas.",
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
    "expected_proof": "Full test v19 có coverage, build v19, sync, check:sync, test:scripts, lint trên dòng đổi; docs và CHANGELOG cập nhật.",
    "invariant_refs": [
     "INV-001"
    ],
    "acceptance_criterion_refs": [
     "AC-014"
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
   "revision": 1,
   "supersedes": null
  }
 }
}
```

## Authority and review provenance

- Hội thoại 2026-12-14: tại cổng duyệt kiến trúc (sau review độc lập chỉ đọc, 6 điểm nên sửa đã áp dụng), người dùng trả lời "Duyệt".
- Người dùng xem bản tóm tắt và link bản nháp; không xác nhận đã đọc toàn văn (document_review_performed: false).
- Review độc lập chỉ đọc (agent riêng): không có lỗi chặn; 6 điểm nên sửa và 1 ghi chú đã áp dụng trước khi trình duyệt.
- Sau khi duyệt, trước khi chụp: `trigger.rationale` trong context được đặt đúng nguyên văn lý do gate của spec (yêu cầu của kiểm tra handoff), kèm mục "Gate" ghi hai thay đổi API mà lý do gate của spec chưa nhắc (bỏ manualFilter, thêm applyOn). Không đổi quyết định nào.
- `approved_architecture_path` và `approved_architecture_hash` trong context là `null`; giá trị thật được điền ở handoff sau khi chụp (không tự tham chiếu trong phần được băm).

## Skill provenance

sdcorejs-architecture (self-review attempt 2 / 3; authority: explicit-user-choice)
