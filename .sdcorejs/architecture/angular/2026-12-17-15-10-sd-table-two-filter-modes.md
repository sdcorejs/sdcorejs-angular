---
approval_hash: "sha256:v1:54dbfd979897edb353805d192549b2c4271c5bcec4f8cc786c0b4aa11830b2f7"
approval_source: "explicit-user-choice"
approved_at: "2026-12-17T08:59:44.000Z"
approved_by: "user"
artifact_id: "architecture-sd-table-two-filter-modes-r1"
artifact_kind: "architecture"
change_control:
  revision: 1
  supersedes: null
change_ref: "sd-table-two-filter-modes"
commit_policy: "with-change"
contract_id: "sd-table-two-filter-modes"
document_review_performed: false
execution_host_repository_id: "sdcorejs-workspace"
instruction_reference: "Hội thoại 2026-12-17: tại cổng duyệt chung cho spec revision 2 và kiến trúc, người dùng trả lời \"Duyệt\""
integration_owner_repository_id: "sdcorejs-angular"
owner: "sdcorejs-architecture"
owner_module_id: "components/table"
owner_repository_id: "sdcorejs-angular"
owner_repository_role: "library"
parent_references:
  - approval_hash: "sha256:v1:46c355efe5a9de102d3702f449037dc81276cee4fe5208d7f3275d00a0fc68c7"
    artifact_id: "spec-sd-table-two-filter-modes-r2"
    artifact_kind: "spec"
    repository_id: "sdcorejs-angular"
    revision: "ac4db4c3c0e579b99ec971cacd8e9bcf3f18fa75"
parent_repository_id: "sdcorejs-angular"
profile_confidence: "high"
repository_relative_path: ".sdcorejs/architecture/angular/2026-12-17-15-10-sd-table-two-filter-modes.md"
requirement_id: "R-001"
schema_version: 1
sourceDraftPath: ".sdcorejs/docs/architecture/2026-12-17-15-10-sd-table-two-filter-modes-architecture.md"
source_plan: "none"
source_revision: "ac4db4c3c0e579b99ec971cacd8e9bcf3f18fa75"
source_spec: ".sdcorejs/specs/angular/2026-12-17-15-40-sd-table-two-filter-modes.md"
stack_profile: "core-ui-angular"
status: "approved"
supersedes: null
target_root_kind: "target-project"
track: "angular"
---
# sd-table: hai dạng lọc, Search bar và Query bar (Core UI) - Approved Architecture

> Bản chụp bất biến, lập sau khi người dùng duyệt tường minh (explicit-user-choice). Người dùng duyệt dựa trên bản tóm tắt các quyết định ở cổng duyệt; không xác nhận đã đọc toàn văn. Không sửa trực tiếp; thay đổi thì tạo revision mới qua `sdcorejs-architecture`.

## Approved contract

# Kiến trúc - sd-table: hai dạng lọc, Search bar và Query bar (Core UI)

Đặc tả đã duyệt: `.sdcorejs/specs/angular/2026-12-17-15-40-sd-table-two-filter-modes.md` (revision 2, `sha256:v1:46c355efe5a9de102d3702f449037dc81276cee4fe5208d7f3275d00a0fc68c7`). Hợp đồng này thay hợp đồng hàng external filter; kiến trúc của hợp đồng đó (`.sdcorejs/architecture/angular/2026-12-15-15-30-sd-table-external-filter-row.md`) là lịch sử, không còn áp dụng cho phần bị bỏ.

Tài liệu chỉ chốt những điểm mà các phần việc làm riêng có thể hiểu khác nhau. Thứ tự file và task do plan quyết định.

## Cần biết trước khi duyệt

Một số điểm làm thay đổi spec đã duyệt, nên có spec revision 2 đi kèm, kèm danh sách thay đổi. Các điểm còn lại spec chưa nói rõ, kiến trúc chọn thay. Đồng ý kiến trúc là đồng ý cả những điểm này.

1. **Bảng local: mọi ô lọc đều lọc dòng**, trừ `custom` (BND-016, D-019). Ở 3.14 external filter của bảng local không lọc dòng, còn dropdown quick search thì có; nay là một loại ô nên không giữ được cả hai. Kèm theo: ô bắt buộc còn trống thì bảng local không hiện dòng nào; dòng có giá trị dạng mảng, ngày lưu bằng số epoch, boolean lưu bằng `1`/`0` thì không khớp.
2. **Điện thoại: ô `values` bắt buộc ở hàng đầu, ô lọc khác ở bottom sheet và hàng chip** (BND-017, D-020). Dropdown quick search không bắt buộc vì vậy rời hàng đầu; external filter loại `values` bắt buộc thì lên hàng đầu.
3. **`data-autoid` đổi tên** (API-010). External filter và dropdown quick search nay là một loại ô, nên hai kiểu tên cũ gộp thành `-search-<field>`. Test tự động của ứng dụng phải sửa theo; `data-filter-mode` cũng đổi giá trị.
4. **Ô đang tắt mà có giá trị** (BND-013). Tự hiện ra cho tới khi giá trị về mặc định. Tắt một ô đang có giá trị, hoặc ẩn một cột đang lọc ở Search bar, thì giá trị bị bỏ, có toast.
5. **`setFilter`** (API-007). Phần `search` không truyền thì giữ nguyên; ở 3.14 external filter không truyền thì bị xoá.
6. **`reload()`** (BND-009). Với `applyOn: "search"`, hàm này không áp dụng phần người dùng đang nhập dở; chỉ nút Tải lại trên bảng mới áp dụng. Ở 3.14 với `manualFilter` thì có áp dụng. Bảng `commit` (mặc định) không đổi.
7. **`onChange` của từng ô** (BND-021). Chạy ngay khi người dùng đổi giá trị, ở cả hai dạng. Query bar hiện gọi lúc áp dụng, nên chỉ khác khi `applyOn: "search"`.
8. **`sd-view-tabs`** (DAT-005). `sdViewsFromSavedFilters("sd-table:<key>")` chỉ còn thấy bộ lọc lưu trước khi nâng cấp.
9. **Dữ liệu cũ** (BND-019). Giá trị lọc và ô đang bật của 3.14 có thể không tìm lại được nếu ứng dụng đổi giá trị mặc định, đổi cột hoặc đổi danh sách ô lọc trong lúc nâng cấp, hoặc có hơn 4 ô `values` nằm lẫn ở cả hai danh sách cũ. Khi đó bảng mở với mặc định. Danh sách bộ lọc đã lưu và liên kết không bị ảnh hưởng.
10. **Field do ứng dụng giữ** (BND-012, BND-013). Ô `hidden` hoặc `disabled` không làm hiện chấm đỏ, không bị Bỏ lọc và không nằm trong bộ lọc đã lưu.

## Đã thử ở bước này

Test tạm trên v19 (Angular 19.2), chạy đạt rồi xoá; chưa thử trên v20 đến v22 (VAL-014).

- **A-001 đúng**: nút biết có `(click)` ngay lần vẽ đầu, cả khi nằm trong `@if`, khi nghe bằng code và khi ngừng nghe. Giữ được `output()` và `.emit`.
- Input tên `ɵ…` gắn được từ template của component cha, nhưng biểu thức trong template không đọc được tên `ɵ…`; component phải đọc qua một computed tên thường.
- Tìm bản ghi cache của 3.14 bằng cách dựng lại giá trị mặc định: tìm đúng 1 trong 16 cách chia, thứ tự field không quan trọng, không ghi gì khi tìm, khoảng 19 ms cho cả 16 lần thử. Chưa thử với bản ghi hiển thị (`inlineExternal`) và bản ghi trước 1.4 (VAL-011).
- `FilterUtilities.match` đúng với mọi điều kiện mà các ô lọc sinh ra: chữ, số, boolean, `IN`, khoảng ngày dạng chuỗi lẫn `Date`. Không khớp: boolean ghi bằng `1`, mảng, số epoch, chuỗi không múi giờ có phần lẻ của giây; tên field có dấu cách thì báo lỗi (BND-016).

## Ranh giới: sd-button

**BND-001 · Biết nút có gắn `(click)`** (sửa). `SdButton.click` vẫn là `output<Event>()`, nên kiểu public và `.emit` không đổi. Nút bọc `subscribe` của chính output đó để đếm người nghe; `bound` đúng khi có ít nhất một người nghe. Mọi cách nghe đều được đếm: `(click)` trong template, `subscribe()`, `outputToObservable()`. Không thêm input. Không dùng `outputFromObservable` như spec revision 1 dự kiến, vì cách đó làm mất `.emit` khỏi kiểu public.

**BND-002 · Hai phần của nút** (sửa). Phần chính là một thẻ `<button>` duy nhất cho cả `light` và `fill`, nên đổi qua lại không tạo lại thẻ. Mũi tên là thẻ `<button type="button">` thứ hai trong cùng host, không phải một `sd-button` khác. Mũi tên có mặt khi nút có menu, `bound`, và (`openOnHover` tắt hoặc thiết bị không rê được). "Không rê được" đọc từ một signal dùng chung cho cả ứng dụng, nghe `matchMedia("(hover: none)")`; không có `matchMedia` thì coi là rê được. `htmlType` chỉ bị ép về `button` khi nút có menu mà không `bound`. `disabled` và `loading` khoá cả hai thẻ. Bấm mũi tên không phát `click` và không nổi bọt ra ngoài.

**BND-003 · Một hợp đồng menu, một nơi giữ trạng thái mở** (mới). `SdButton` giữ toàn bộ cách mở: chờ rê 200 ms khi `bound` và 0 ms khi không; đóng 150 ms sau khi con trỏ rời cả nút lẫn menu; lần bấm đầu giữ menu đang mở do rê; sau khi bấm `(click)` thì không mở bằng rê cho tới khi con trỏ rời nút; phím, ARIA và việc tắt tooltip. Menu chỉ biết mở, đóng, đặt tiêu điểm, cho hay không cho mở bằng rê, và báo con trỏ vào ra hoặc tiêu điểm vào, qua hợp đồng nội bộ `ɵSdButtonMenu`. Tiêu điểm đã vào menu thì menu không tự đóng khi con trỏ rời đi, như hiện nay. Có hai cài đặt: `SdActionPopover` cho `sd-button-item`, và `sdQueryPanelButton` cho panel. Directive này chỉ gắn panel vào nút và gỡ ra khi huỷ; nó thôi tự nghe sự kiện và thôi tự ghi ARIA. Menu tự đóng (Esc, bấm ra ngoài, chọn mục) thì nút đọc `opened` và xoá trạng thái của mình. Nút có cả mục lẫn panel thì panel thắng. Giới hạn 300 ms của output `click` chỉ áp dụng cho `(click)`, không áp dụng cho việc mở menu.

```ts
// Nội bộ (ɵ), không thuộc SemVer
interface ɵSdButtonMenu {
  readonly opened: Signal<boolean>;
  readonly id: Signal<string>;                       // aria-controls
  readonly hoverable: Signal<boolean>;               // false: chỉ mở bằng bấm hoặc phím
  open(trigger: HTMLButtonElement, focus: 'first' | 'last' | 'none'): void;
  focus(target: 'first' | 'last'): void;
  close(restoreFocus?: boolean): void;
}
// SdButton: gắn một menu ngoài; trả về chỗ để menu báo lại và hàm gỡ
ɵattachMenu(menu: ɵSdButtonMenu): {
  pointer(inside: boolean): void;
  retain(): void;                                    // tiêu điểm đã vào menu: thôi tự đóng
  detach(): void;
};
```

## Ranh giới: sd-query-bar và khối nút

**BND-004 · Chữ đang gõ và từ khoá là hai thứ** (sửa). Thanh giữ chữ đang gõ trong một signal riêng. Model `search` chỉ đổi khi Enter, bấm Tìm kiếm, sửa hoặc xoá chip từ khoá, Bỏ lọc, chọn bộ lọc đã lưu; mỗi lần phát một lần. Hiện nay `search` phát theo từng phím gõ. Chip từ khoá không nằm trong `filters` và luôn đứng cuối, cả khi vẽ lẫn khi đi bằng phím. Enter trong lúc bộ gõ tiếng Việt, Nhật, Hàn, Trung còn đang soạn thì bỏ qua. Enter từ khoá chạy như bấm Tìm kiếm: áp dụng cả các chip đang chờ. Nút Tải lại không lấy chữ đang gõ trên Query bar.

**BND-005 · Danh sách điều kiện** (sửa). Ô nhập là combobox của một danh sách duy nhất, dùng lại field picker và panel đang có. Dòng Tìm “<chữ>” là một mục của danh sách đó. Mode `inline` và `popover` chỉ khác chỗ nhập giá trị sau khi chọn điều kiện. Danh sách đóng vì bất cứ lý do gì cũng không xoá chữ đang gõ (hiện nay có xoá). Rê chuột mở menu của khối nút thì danh sách đóng, tiêu điểm giữ nguyên. Đang mở chỗ nhập giá trị của một chip thì rê chuột không mở menu: đóng chỗ nhập là xác nhận chip, và với `commit` sẽ sinh một lần đọc người dùng không định làm. Bấm hoặc phím thì vẫn mở.

**BND-006 · Khối nút dùng chung** (mới). Component nội bộ `ɵSdFilterActions` nằm trong `components/query-bar`, thay phần nút của `SdQueryActionsBar` và thay `SdQuerySavedFiltersMenu`; nút AND/OR ở lại trên thanh. Mọi quy tắc R-011 đến R-015 (icon, chấm, nền đậm, khoá, có hay không có menu, thứ tự mục) chỉ viết ở đây. Component không giữ giá trị lọc: nó đọc và gọi một object `ɵSdFilterActionsHost`. Nút close nằm trong ô của Query bar (R-015) do thanh vẽ, vẫn gọi `clear()` của object đó. `ɵSdSavedFiltersPanel` là nơi duy nhất đọc và ghi danh sách đã lưu sau khi bảng mở; trước đó phiên lọc chép danh sách cũ một lần (BND-019) rồi mới đưa nguồn cho panel. Giới hạn 10 là một hằng số của panel.

**BND-007 · Ai dựng object của khối nút** (mới). Trong bảng, phiên lọc (BND-008) dựng một object cho cả hai dạng. Search bar truyền thẳng vào khối nút. Query bar nhận qua input nội bộ `[ɵactions]` rồi bọc lại, vì chữ đang gõ và chip chưa nhập xong chỉ thanh biết. Tìm kiếm hoặc Enter: thanh xác nhận chip đang mở, biến chữ đang gõ thành từ khoá, ghi `filters` và `search` vào phiên qua hai model, rồi gọi `submit()` đúng một lần; với `commit`, các lần ghi trong thao tác này không tự áp dụng mà chờ `submit()`. Bỏ lọc: thanh bỏ chip chưa nhập xong và chữ đang gõ, đóng chỗ nhập, rồi gọi `clear()` đúng một lần. Các thay đổi chip khác chỉ ghi vào phiên; phiên quyết định có áp dụng hay không theo `applyOn`. Bảng không nghe `(apply)`, nên chỉ có một đường áp dụng. Có `[ɵactions]` thì thanh bỏ qua `applyOn`, `showSavedFilters`, `savedFiltersKey`, `onClearAll` và `clearDisabled` của option. Không truyền qua DI, vì một `sd-query-bar` nằm trong template của ứng dụng bên trong bảng sẽ nhận nhầm. `sd-query-bar` đứng riêng tự dựng object từ option của nó, vẫn phát `apply` và vẫn lưu `SdQuery` như hiện nay.

```ts
// Nội bộ (ɵ), không thuộc SemVer
interface ɵSdFilterActionsHost {
  readonly applyOn: Signal<'commit' | 'search'>;     // đã là giá trị hiệu lực
  readonly active: Signal<boolean>;                  // chấm đỏ, mở khoá Lưu
  readonly canClear: Signal<boolean>;                // mở khoá Bỏ lọc; bảng: bằng active, thanh đứng riêng: active && !clearDisabled
  readonly pending: Signal<boolean>;                 // nút Tìm kiếm nền đậm
  readonly valid: Signal<boolean>;                   // false thì khoá Tìm kiếm
  readonly clearable: Signal<boolean>;               // false: không có Bỏ lọc (showClearAll: false)
  readonly saved: Signal<ɵSdSavedFiltersSource | undefined>;  // undefined: không có menu
  submit(): void;
  clear(): void;
}
interface ɵSdSavedFiltersSource<T extends { id: string; name: string } = any> {
  readonly storageKey: string;
  isRecord(value: unknown): value is T;
  content(): Omit<T, 'id' | 'name'>;                 // phần đang nhập, đọc lúc bấm Lưu
  apply(record: T): void;
}
```

## Ranh giới: sd-table

**BND-008 · Phiên lọc: một nơi giữ phần đang nhập** (mới). Lớp nội bộ `SdTableFilterSession`, mỗi bảng một cái, do `SdTable` tạo và truyền xuống component con bằng input. Đây là nơi duy nhất giữ phần đang nhập (từ khoá, `search.filters`, lọc dưới cột, operator), giá trị mặc định và các cờ của R-012, R-013. Có hai ngoại lệ: chữ đang gõ và chip chưa nhập xong nằm trên Query bar; bottom sheet của điện thoại sửa trên bản sao của nó, và chỉ khi bấm Áp dụng mới giao lại cho phiên một thay đổi duy nhất, như hiện nay. Chip của Query bar trong bảng là bản chiếu của phần đang nhập: chip đổi thì ghi vào phiên, phiên đổi từ ngoài thì dựng lại chip. `columnFilter` và `search.filters` giữ nguyên tham chiếu, vì `column-filter` và template của ứng dụng sửa tại chỗ; phiên tăng một số đếm mỗi lần được báo đổi và các cờ tính lại theo số đếm đó. Template sửa tại chỗ mà không báo, nên với field dùng template, phiên so lại giá trị ở mỗi vòng change detection của bảng và một lần nữa ngay trước khi áp dụng, lưu hay bỏ lọc.

**BND-009 · Đang nhập và đã áp dụng** (sửa). Giá trị đã áp dụng là giá trị trong `TableFilterRegister`. Đọc dữ liệu, đổi trang, sắp xếp, xuất dữ liệu, `filterReq` và URL luôn lấy từ đó. Áp dụng là một lần ghi vào register.

Với `search`, áp dụng ghi toàn bộ phần đang nhập. Chỉ Tìm kiếm, Enter trong ô chữ và ô số, Bỏ lọc, chọn bộ lọc đã lưu và nút Tải lại mới áp dụng; rời ô không ghi. Phần đang nhập không hợp lệ thì Enter không làm gì, còn nút Tải lại đọc bằng giá trị đã áp dụng. Hàm public `reload()` luôn đọc bằng giá trị đã áp dụng, vì ứng dụng gọi nó sau khi thêm, sửa, xoá một dòng.

Với `commit`, mỗi thay đổi tự áp dụng, thời điểm như 3.14, kể cả việc rời ô thì ghi mà không đọc. Lần ghi đó gồm mọi chỗ đang khác, trừ từ khoá chưa xác nhận và ô đang báo lỗi nhập: hai thứ này ở lại trong ô. Từ khoá được xác nhận bằng Enter hoặc nút xoá chữ, như 3.14. Nút Tải lại và hàm `reload()` cũng ghi phần đang khác rồi mới đọc, như 3.14; template của ứng dụng sửa giá trị tại chỗ rồi gọi `reload()` là dựa vào điều này. Field required để trống không phải lỗi nhập: giá trị trống vẫn được ghi và bảng ngừng đọc (INV-003).

Ghi không kèm đọc (`notReload`) bị bỏ qua khi không có gì đổi, vì nó huỷ lần đọc đang chờ. Ghi thường luôn kéo theo một lần đọc, kể cả khi giá trị không đổi (`setFilter()`, Tìm kiếm).

Ứng dụng ghi từ ngoài bằng `setFilter`, `default` dạng Signal, hoặc `filterRegister.value.set()` (API có tài liệu). `setFilter` ghi đè ở cả phần đang nhập lẫn phần đã áp dụng cho mọi phần được truyền vào (và `columnFilter` bỏ trống, API-007), kể cả field có giá trị bằng giá trị đã áp dụng; phần không truyền giữ nguyên phần đang nhập. Hai đường còn lại không nói rõ field nào được đặt, nên phiên so với giá trị đã áp dụng trước đó: field khác thì nhận giá trị mới ở cả hai bản, field giống thì giữ phần đang nhập. Mọi lần register phát mà không do phiên ghi đều theo luật này, `notReload` vẫn có tác dụng.

**BND-010 · `applyOn` có hiệu lực** (mới). Phiên tính một giá trị hiệu lực và mọi nơi chỉ đọc giá trị đó. Nó là `commit` trên điện thoại và khi bảng ở dạng Search bar mà không có hàng Search bar; còn lại theo `filter.applyOn`. Khi giá trị hiệu lực đổi (đổi bề rộng màn hình, ô cuối cùng bị ẩn) thì phần đang nhập quay về giá trị đã áp dụng.

**BND-011 · Nghĩa của các cờ** (mới). Đang lọc: có ít nhất một bộ lọc người dùng đổi được (không required, không thuộc nhóm do ứng dụng giữ ở BND-013), ở phần đang nhập hoặc đã áp dụng, khác mặc định. Chưa áp dụng: phần đang nhập khác phần đã áp dụng. Chữ đang gõ trên Query bar không thuộc phần đang nhập nên không làm đổi hai cờ này. Nút Tìm kiếm bấm được khi ở phần đang nhập mọi field required, kể cả `hidden`, có giá trị và form đang vẽ không có lỗi. Việc đọc dữ liệu và `searchValid` chỉ xét field required ở phần đã áp dụng; một ô đang nhập dở bị lỗi không chặn đổi trang hay sắp xếp. Mọi phép so sánh dùng `sameTableFilterValue` đang có, kèm loại của field; không viết hàm so sánh thứ hai.

**BND-012 · Bỏ lọc và chọn bộ lọc đã lưu** (sửa). Bỏ lọc: mọi field về mặc định; field required giữ giá trị đang nhập, đang để trống thì giữ giá trị đã áp dụng, như hiện nay; field do ứng dụng giữ không đổi; áp dụng một lần; gọi `onClearFilter` một lần. Hàm public `clearFilter()` giữ như 3.14: đưa cả field required về mặc định và không gọi `onClearFilter`. Chọn bộ lọc đã lưu: field có trong bản ghi lấy giá trị của bản ghi, field không có thì về mặc định, field required mà bản ghi để trống thì giữ giá trị đang có, operator lạ bị bỏ; áp dụng một lần. Field do ứng dụng giữ (BND-013) không được lưu, và chọn bộ lọc đã lưu không đổi nó: bộ lọc lưu ở tenant này không được đưa tenant cũ trở lại.

**BND-021 · Lúc nào gọi callback của từng ô** (sửa). `onChange` của ô, `onChange` và `operatorChange` của cột chạy khi người dùng đổi xong giá trị đó (chọn, rời ô, xác nhận hoặc xoá chip), ở cả hai dạng và cả hai `applyOn`, không chờ Tìm kiếm; external filter ở 3.14 đã chạy như vậy. Trong bottom sheet của điện thoại thì chạy sau khi bấm Áp dụng, như hiện nay. Thứ tự: ghi vào phần đang nhập, gọi callback, rồi mới áp dụng nếu là `commit`. Callback gọi `setFilter()` để đặt lại ô phụ thuộc thì vẫn chỉ một lần đọc. Bỏ lọc không gọi callback từng ô, kể cả cho field required, vì ô đó đã báo lúc người dùng đổi. Chọn bộ lọc đã lưu thì gọi cho các ô đổi giá trị. Cache, liên kết, `setFilter` và đổi dạng không gọi.

**BND-013 · Một điều kiện có chỗ hiện hay không** (mới). Một hàm thuần trả lời cho từng field ở dạng đang dùng. **Có chỗ**: đang hiện hoặc người dùng tự mở ra được. **Không có chỗ**: cột khi Search bar có `hideInlineFilter: true` hoặc khi cột đang ẩn; ở Query bar là ô `custom`, cột dùng template, cột loại `time`, ô ngày không khai operator ≥ hoặc ≤, field trong `queryBar.exclude`. **Do ứng dụng giữ**: ô `hidden` hoặc `disabled`, cột `hidden` trong option, cột có `filter.disabled`. Field required và field do ứng dụng giữ không bao giờ bị bỏ giá trị. Trên điện thoại mọi ô và mọi cột lọc được đều có chỗ, vì bottom sheet hiện cả ô `custom`, template và cột khi `hideInlineFilter: true`. `hideInlineFilter: "auto"` tính là có chỗ. Ở Query bar, `invisible` và công tắc trong Thiết lập không có tác dụng, vì mọi ô đều nằm trong danh sách điều kiện.

Cột người dùng đang ẩn, hoặc trùng field với một ô của `search.filters`, không nằm trong danh sách điều kiện của Query bar và bottom sheet, nhưng đang có giá trị thì vẫn có chip hoặc mục.

Ô đang tắt ở Search bar mà phần đang nhập hoặc phần đã áp dụng khác mặc định thì tự hiện, cho tới khi cả hai về mặc định. Đây là một phép tính liên tục, đúng với mọi nguồn giá trị (cache, liên kết, bộ lọc đã lưu, `setFilter`), và không ghi vào lựa chọn đã lưu. Công tắc trong Thiết lập cho thấy ô đó đang hiện; người dùng tắt nó rồi bấm Áp dụng thì giá trị về mặc định, có toast.

**BND-014 · Lúc nào xét chỗ hiện** (mới). Điều kiện không có chỗ mà khác mặc định thì về mặc định và được nêu tên trong một toast. Việc này chỉ xảy ra ở bốn lúc: đổi dạng đang dùng (ở Thiết lập, hoặc màn hình đổi giữa điện thoại và desktop), Áp dụng trong Thiết lập, sau khi đọc cache hoặc URL lúc mở bảng, và khi chọn bộ lọc đã lưu. Hai lúc sau gộp vào lần ghi của thao tác đó. Khi đổi dạng thì chỉ ghi đúng các field bị bỏ: thay đổi khác đang chờ Tìm kiếm vẫn chờ, trừ khi `applyOn` hiệu lực cũng đổi (BND-010); không có gì phải bỏ thì không ghi, không đọc. Ứng dụng gọi `setFilter` thì không xét: đó là giá trị ứng dụng đặt (INV-002). Field required mà Query bar không hiện được thì Thiết lập không cho chọn Query bar, như hiện nay.

**BND-015 · Chuyển thành `pagingReq`** (sửa). Mọi ô của `search.filters` đi một đường chuyển đổi. Luật từng loại giữ nguyên: mảng thành `IN`; `string` với `EQUAL` và dấu phẩy thành `IN`; ngày theo múi giờ; còn lại theo `defaultOperator`. Thứ tự trong `filters`: các ô của `search.filters`, rồi cột, rồi từ khoá (OR). Ở 3.14 dropdown của quick search đứng sau cột, nay đứng trước. Các điều kiện nối với nhau bằng AND nên kết quả không đổi; INV-001 so tập điều kiện, không so thứ tự. Khoá mà ứng dụng đưa vào `setFilter` nhưng không khai trong `search.filters` vẫn tới `filterReq.search.filters`, không vào `pagingReq` và không tính là đang lọc.

**BND-016 · Bảng `type: "local"`** (sửa). Bảng local lọc dòng bằng đúng các điều kiện mà bảng server gửi đi cho các ô của `search.filters`, chạy qua `FilterUtilities.match` của `@sdcorejs/utils` như quick search ở 3.14; từ khoá giữ nguyên luật 3.14. Vì vậy mọi loại ô trừ `custom` đều lọc dòng (D-019). Khác 3.14 ở hai chỗ: giá trị của dòng lấy bằng `resolveFieldValue` (hiện nay tên field có dấu cách làm `match` báo lỗi và hỏng cả lần đọc), và truyền `timeZone` đang cấu hình khi nó khác `local`. Lọc dưới cột giữ hàm so khớp riêng của nó. Field của ô không có trên dòng thì dòng không khớp. Không khớp được, và ghi trong docs: dòng có giá trị dạng mảng (như dropdown quick search ở 3.14), ngày lưu bằng số epoch hoặc chuỗi không múi giờ có phần lẻ của giây, boolean lưu bằng `1` hay `0`. Điều kiện của `search.filters` cũng kích hoạt tìm trong cây con, như quick search ở 3.14.

**BND-017 · Search bar và điện thoại** (sửa). Component `search-bar` thay cả `external-filter` lẫn `quick-search`: vẽ ô, giữ `FormGroup`, báo hợp lệ cho phiên. Ô từ khoá vẫn bị khoá khi còn field required trống, như 3.14. Trên điện thoại, cả khi có card lẫn không, hàng đầu dùng lại component này với ba thứ: ô từ khoá, các ô `values` hoặc `lazy-values` đang required, và slot phải (D-020). Mọi ô khác của `search.filters` nằm ở bottom sheet, và ở hàng chip khi có card, như external filter hiện nay. Ô đã nằm ở hàng đầu thì không lặp lại ở hàng chip.

**BND-018 · Chiều cao header** (sửa). Chỉ dùng CSS: một class trên bảng cho biết có hàng lọc dưới cột hay không, không đo bằng JavaScript. Không có hàng lọc thì hàng tiêu đề có chiều cao tối thiểu 40px và tự cao lên theo nội dung. Header nhóm giữ 32px mỗi hàng; `fillWhenEmpty` vẫn dùng chiều cao đo được như hiện nay.

**BND-019 · Dữ liệu của bản 3.14** (mới). Một module nội bộ là nơi duy nhất biết định dạng 3.14; trong source, tên cũ chỉ được còn ở đó. Bản ghi mới dùng khoá gốc khác khoá 3.14, vì `SdStorageService` tự chép dữ liệu cũ khi trùng khoá gốc. Khi bảng mở, theo đúng thứ tự: có bản ghi mới thì dùng; không có thì tìm bản ghi 3.14, đổi sang dạng mới; rồi mới tạo chỗ lưu mới. Bảng luôn ghi bản ghi mới ngay lúc mở, nên mỗi bảng với mỗi bộ giá trị mặc định (ví dụ mỗi tenant) chỉ tìm một lần mà không cần dấu riêng.

Khoá lưu trữ của 3.14 tính cả giá trị mặc định, nên module dựng lại mặc định 3.14 rồi thử. Loại ô chỉ external filter mới có thì chắc chắn là external; ô `values`, `lazy-values` có thể từng thuộc một trong hai danh sách, nên thử mọi cách chia khi có tối đa 4 ô như vậy, nhiều hơn thì chỉ thử hai cách chia trọn vẹn. Dừng ở cách chia đầu tiên tìm thấy. Có hai bản ghi phải tìm, xét riêng từng bản: giá trị lọc (khi bảng có `filter.key` và `cacheable`), và lựa chọn hiển thị cùng dạng lọc (khi bảng có `filter.key`). Mặc định cũ của bản ghi thứ hai là `{ inlineExternal: { [field]: !invisible } }`; chỉ lựa chọn khác mặc định mới được mang sang.

URL: ghi `q`, `c`, `o`, `s`, `p`, `z`; phần `e` của liên kết cũ được đọc vào `search.filters`, trùng field thì `q` thắng. Danh sách của Query bar: khi danh sách mới chưa tồn tại và danh sách cũ có bộ lọc thì chép một lần, đổi khoá chip `quick:` và `external:` thành `search:`. Việc chép dựa trên toàn bộ cột và ô lọc của option, không dựa trên những gì Query bar đang hiện, nên chạy được cả khi bảng đang ở Search bar. Dữ liệu cũ không bị sửa hay xoá.

Trình duyệt đã dùng bảng từ trước bản 1.4 còn một bản ghi cũ hơn nữa, và `SdStorageService` trả về bản đó mỗi khi không thấy khoá đang hỏi, nên cách chia sai đầu tiên sẽ lấy nhầm bộ lọc từ nhiều tháng trước. Vì vậy `services/storage` có thêm một cách đọc nội bộ: chỉ đọc đúng khoá, không lùi về bản ghi cũ, không ghi, không giữ handle. Module thử hết các cách chia bằng cách đọc đó; không thấy thì mới đọc theo cách thường để lấy bản ghi trước 1.4, như 3.14.

**BND-020 · Consumer trong repo** (sửa). `entity-picker` thôi gửi điều kiện qua bộ lọc của bảng: nó giữ `query()` của mình, gọi `setFilter()` để về trang đầu và đọc lại, `loadPage` đọc `query()`. Module generic ánh xạ `list.externalFilters` sang `search: { hideKeyword: true, filters }`. `sd-page-list` bỏ `externalFilterCollapsed`. Pattern shell đổi `quickSearch` sang `search`, dropdown kho và tenant giữ `default`, `hidden`, `disabled` dạng Signal.

```ts
// Public
interface SdTableSearchValue { term: string; filters: Record<string, unknown> }
interface TableFilterValue {
  search?: SdTableSearchValue;
  columnFilter?: Record<string, any>;
  columnOperator?: Record<string, Operator>;
  notReload?: boolean;                               // có sẵn ở 3.14
  filtered?: boolean;                                // có sẵn ở 3.14
}
setFilter(value?: {
  columnFilter?: Record<string, any>;                // bỏ trống: về {} như 3.14
  search?: Partial<SdTableSearchValue>;              // bỏ trống phần nào: giữ phần đó
}): void;
```

## Ranh giới: services/storage

Chỉ thêm một cách đọc nội bộ cho BND-019; API public và dữ liệu đang lưu không đổi.

```ts
// Nội bộ (ɵ), không thuộc SemVer. SdStorageService
ɵpeek<T>(key: string | object, option?: { default?: T; type?: 'local' | 'session' }): T | undefined;
// chỉ bản ghi đúng khoá; không đọc bản ghi trước 1.4, không ghi, không tạo handle
```

## Hướng phụ thuộc

- **components/table** → components/query-bar → components/button → i18n. Một chiều. `components/button` không import query-bar hay table; `components/query-bar` không import table. `components/button` là chỗ mới cần i18n (tên mũi tên, mô tả phím ↓); i18n, configurations, core và modules/icon không import button nên không tạo vòng.
- **sdQueryPanelButton (components/query-bar)** → `ɵattachMenu` của SdButton. Panel gắn vào nút; nút không biết panel là gì.
- **Search bar, lọc dưới cột, Query bar, Thiết lập, giao diện điện thoại** → SdTableFilterSession → TableFilterRegister → SdStorageService. Trong thư viện chỉ phiên ghi vào register; ứng dụng vẫn ghi được qua `filterRegister` (BND-009).
- **TableFilterService, đọc URL, bộ lọc đã lưu của bảng** → module dữ liệu 3.14. Module này đọc bản ghi cũ qua `ɵpeek` của `SdStorageService`, đổi sang dạng mới và không giữ trạng thái. Không nơi nào khác biết tên cũ.
- **entity-picker, generic, page-list, pattern, showcase** → API public của SdTable. Không dùng component con hay type nội bộ của bảng.

## Chủ sở hữu trạng thái

| Trạng thái | Nơi giữ |
| --- | --- |
| Có người nghe `(click)` hay không; menu mở bởi phần nào, do rê hay do bấm; đồng hồ rê | SdButton |
| Thiết bị có rê chuột được hay không | một signal cấp root trong components/button |
| Menu đang mở, tiêu điểm trong menu | SdActionPopover hoặc ɵSdQueryPanelDirective |
| Chữ đang gõ, chip chưa nhập xong, danh sách điều kiện đang mở | SdQueryBar |
| Phần đang nhập, giá trị mặc định, các cờ, `applyOn` hiệu lực | SdTableFilterSession |
| Bản sao đang sửa trong bottom sheet của điện thoại | mobile-filter |
| Giá trị đã áp dụng, lựa chọn dạng lọc và ô đang bật, bản ghi lưu trữ | TableFilterRegister / TableFilterService |
| Form và lỗi của các ô đang vẽ | search-bar (báo cho SdTableFilterSession) |
| Dạng lọc đang dùng: lựa chọn của người dùng, option, điện thoại | SdTable |
| Danh sách bộ lọc đã lưu, lỗi đọc/ghi, Hoàn tác, giới hạn 10 | ɵSdSavedFiltersPanel |
| Nội dung một bộ lọc đã lưu: của bảng; việc chép danh sách cũ một lần | SdTableFilterSession |
| Nội dung một bộ lọc đã lưu: của `sd-query-bar` đứng riêng | SdQueryBar |

## Gate

Giữ nguyên gate của spec: `required`, tín hiệu `cross-module-boundary`, `persisted-data-model-contract`, `public-api-contract`.

## Hợp đồng public

- **API-001** (components/button) - `sd-button` có menu và có `(click)`: phần chính phát `click`, menu mở bằng mũi tên, rê chuột hoặc ↓.
  - Tương thích: BREAKING về hành vi; ở 3.14 `(click)` của nút có menu không bao giờ chạy. Input và output không đổi tên, không đổi kiểu. Nghe `click` bằng code cũng tính là có `(click)`.
  - Chuyển đổi: Nút có menu mà `(click)` là code thừa: xoá `(click)`.
- **API-002** (components/query-bar) - `SdQueryBarOption`, `filters`, `logic`, `apply`, `queryChange`, slot `sdQueryBarEnd`: giữ nguyên. `search` (hai chiều) phát khi xác nhận từ khoá, không phát theo từng phím.
  - Tương thích: Không đổi type. Ứng dụng nghe `searchChange` để tìm theo từng phím gõ sẽ chỉ nhận khi Enter hoặc Tìm kiếm.
  - Chuyển đổi: Không cần với ứng dụng dùng `apply`.
- **API-003** (components/table) - `filter.search?: SdTableOptionSearch { containFields, equalFields, placeholder, filters?: SdTableSearchFilter[], hideKeyword? }`.
  - Tương thích: BREAKING: thay `filter.quickSearch` và `filter.externalFilters`.
  - Chuyển đổi: Theo bảng chuyển đổi trong spec.
- **API-004** (components/table) - `SdTableSearchFilter`: mọi loại của external filter cũ, cộng `default`, `required`, `onChange`, `defaultOperator`, `invisible?: boolean`, `hidden?` và `disabled?` (boolean hoặc Signal). `default` của mọi loại nhận giá trị hoặc Signal.
  - Tương thích: BREAKING: `defaultShowing` không còn. `default` dạng Signal trước đây chỉ có ở dropdown của quick search; Signal thắng cache và đổi lúc nào thì bảng nhận lúc đó, như 3.14.
  - Chuyển đổi: Không đặt `defaultShowing: true` ở 3.14 thì thêm `invisible: true`.
- **API-005** (components/table) - `filter.mode?: "search-bar" | "query-bar"`; `filter.applyOn?: "commit" | "search"`; `filter.savedFilters?: { key: string }`.
  - Tương thích: BREAKING: giá trị `"default"` không còn trong type; `applyOn` thay `manualFilter`; `filter.queryBar` không còn `savedFilters`. `applyOn` đặt được ở `SD_TABLE_CONFIGURATION.filter`, `savedFilters` thì không.
  - Chuyển đổi: `mode: "default"`: xoá dòng. `manualFilter: true` → `applyOn: "search"`. `queryBar.savedFilters`: chuyển lên `filter.savedFilters`.
- **API-006** (components/table) - `filterReq.search?: { term, filters }`; `onFilter(filterReq, { searchValid })`; `SdConvertToPagingReq(filterReq, { columns, search, … })`.
  - Tương thích: BREAKING: thay `rawExternalFilter`, `quickSearch`, `externalFilterValid`, `quickSearchValid`, tham số `externalFilters`. `filterReq.search` không có khi bảng không khai `filter.search`.
  - Chuyển đổi: `filterReq.rawExternalFilter.x` → `filterReq.search?.filters["x"]`.
- **API-007** (components/table) - `setFilter({ columnFilter?, search?: { term?, filters? } })`. `search.filters` được đưa vào thì thay cả bộ, field không nêu là trống. Phần được truyền ghi đè cả phần đang nhập.
  - Tương thích: BREAKING: bỏ `externalFilter`, `quickSearch`. Khác 3.14 ở một điểm: gọi `setFilter({ columnFilter })` không còn xoá các ô lọc, vì chúng nay thuộc `search` và `search` bỏ trống thì giữ.
  - Chuyển đổi: Muốn xoá các ô lọc: thêm `search: { filters: {} }`.
- **API-008** (components/table) - `sdTableQueryParams(autoId, { search?: { term?, filters? }, columnFilter?, columnOperator?, sort?, pageSize? })`.
  - Tương thích: BREAKING: thay `quickSearch` (chuỗi) và `externalFilter`. Liên kết đã tạo bằng bản cũ vẫn mở được.
  - Chuyển đổi: `quickSearch: "a"` → `search: { term: "a" }`; `externalFilter: x` → `search: { filters: x }`.
- **API-009** (components/table) - Directive `sdTableSearchRightDef`. Hai loại template cùng nhận `{ form, filters, autoId }`: `filterDef` của ô `custom` (vẽ trên hàng Search bar và trong bottom sheet) và `sdTableFilterDef` (chỉ vẽ trong bottom sheet của điện thoại, như 3.14).
  - Tương thích: BREAKING: thay `sdTableQuickSearchRightDef` và biến `externalFilter` trong template. `filterDef` có kiểu `TemplateRef<any>` nên dùng tên biến cũ KHÔNG báo lỗi biên dịch; CHANGELOG nêu ở phần phải tìm bằng tay.
  - Chuyển đổi: Đổi `let-externalFilter="externalFilter"` thành `let-filters="filters"`.
- **API-010** (components/table) - `data-autoid`: ô từ khoá `<autoId>-search-term`, ô lọc `<autoId>-search-<field>`, khối nút `<autoId>-filter-submit`, `-filter-options`, `-filter-clear`; trong Query bar dùng tiền tố `<autoId>-query-bar`. Mũi tên của nút có autoId: thêm `-menu`.
  - Tương thích: BREAKING cho test tự động của ứng dụng. Hai cách đặt cũ (`-external-<field>`, `-quick-search-<field>`) nay là một nên không giữ được cả hai. Ô từ khoá trên điện thoại cũng đổi thành `<autoId>-search-term`. Tên của lọc dưới cột, hàng chip, bottom sheet và footer không đổi. Thuộc tính `data-filter-mode` trên `sd-table` đổi giá trị `default` thành `search-bar`, cả trên điện thoại.
  - Chuyển đổi: Tìm và thay theo bảng trong CHANGELOG.
- **API-011** (components/table, modules/layout) - Bỏ `manualFilter`, `hideExternalFilterToolbar`, `externalFilterPerRow`, `collapsible`, `externalFilterCollapsed` (filter, `SD_TABLE_CONFIGURATION.filter`, `SdTableLayout`, `SdPageList`).
  - Tương thích: BREAKING: lỗi biên dịch.
  - Chuyển đổi: `manualFilter`: xem API-005. Các tên còn lại: xoá dòng.
- **API-012** (i18n) - Khoá mới cho 5 ngôn ngữ: tên mũi tên, mô tả phím ↓, "Đang có bộ lọc", "Đã đủ 10", toast bỏ điều kiện, tên hai dạng lọc, placeholder của ô nhập.
  - Tương thích: Chỉ thêm. Các khoá `quick-search.*` giữ tên.
  - Chuyển đổi: Ứng dụng có catalog riêng thì thêm khoá mới.
- **API-013** (components/table) - Type export: bỏ `SdTableExternalFilter`, `SdTableQuickFilter`, `SdTableOptionQuickSearch`, `SdTableQuickSearchFilter`, `SdTableQuickSearchFilterValue`, `SdTableQuickSearchValue`; thêm `SdTableOptionSearch`, `SdTableSearchFilter`, `SdTableSearchValue`. Thành viên của `SdTable`: bỏ `externalFilter`, `quickSearchOption`, `quickSearchValue`, `onQuickSearchChange`.
  - Tương thích: BREAKING. Bốn thành viên của `SdTable` không có trong docs nhưng gọi được qua `viewChild(SdTable)`; phần thay thế là nội bộ.
  - Chuyển đổi: Đọc giá trị đang áp dụng bằng `filterRegister.value.get()` hoặc `filterReq`, ghi bằng `setFilter()`.
- **API-014** (components/table) - Đổi hành vi, KHÔNG có lỗi biên dịch: `reload()` của bảng có `applyOn: "search"` đọc bằng giá trị đã áp dụng.
  - Tương thích: BREAKING với bảng từng đặt `manualFilter: true`: ở 3.14 `reload()` áp dụng luôn giá trị đang nhập. Bảng `commit` không đổi.
  - Chuyển đổi: Muốn áp dụng giá trị của mình thì gọi `setFilter()`.
- **API-015** (components/table) - Đổi hành vi, KHÔNG có lỗi biên dịch: ở bảng `type: "local"`, ô từng là external filter nay lọc dòng, và ô required còn trống thì bảng không hiện dòng nào.
  - Tương thích: BREAKING với bảng local có external filter. Dạng dữ liệu không khớp được: xem BND-016.
  - Chuyển đổi: Ứng dụng tự lọc trong `items()`: bỏ phần tự lọc, hoặc dùng ô `custom`.
- **API-016** (components/table) - Đổi hành vi, KHÔNG có lỗi biên dịch: ở Query bar, `onChange` và `operatorChange` chạy khi xác nhận chip thay vì khi áp dụng.
  - Tương thích: Chỉ khác khi `applyOn: "search"`. Search bar không đổi.
  - Chuyển đổi: Cần lúc áp dụng thì dùng `onFilter`.

## Hợp đồng dữ liệu đã lưu

- **DAT-001** (components/table) - Cache giá trị lọc (3.14: `GRID-FILTER-VALUE`): `{ search: { term, filters }, columnFilter, columnOperator }`.
  - Tương thích: Định dạng nội bộ, khoá gốc mới. Bản ghi 3.14 được đọc một lần (BND-019).
  - Chuyển đổi: Ứng dụng: không cần.
- **DAT-002** (components/table) - Lựa chọn lọc của người dùng (3.14: `GRID-FILTER-CONFIGURATION`): `{ mode?: "search-bar" | "query-bar", visible: { [field]: boolean } }`.
  - Tương thích: Type public `TableFilterConfiguration` đổi `inlineExternal` thành `visible`. `mode: "default"` đã lưu đọc là `"search-bar"`; trùng với option thì không tính là thiết lập riêng. Khoá gốc mới; bản ghi 3.14 được tìm và đổi một lần (BND-019).
  - Chuyển đổi: Ứng dụng đọc type này thì đổi `inlineExternal` thành `visible`.
- **DAT-003** (components/table) - URL của `syncQueryParams`: `table-<autoId>={"q":{"t","f"},"c","o","s","p","z"}`; `q.f` chứa mọi ô của `search.filters`.
  - Tương thích: Đọc được liên kết 3.14 có `e`. Liên kết mới mở ở ứng dụng còn dùng 3.14 sẽ thiếu các ô từng là external filter.
  - Chuyển đổi: Không cần.
- **DAT-004** (components/table) - `localStorage["sd-table:savedFilters:<key>"]`: `[{ id, name, value }]`; `value` là chuỗi cùng cách mã hoá với `q`, `c`, `o` của URL, ghi đủ mọi field người dùng đổi được, kể cả field đang bằng mặc định.
  - Tương thích: Mới so với 3.14. `value` là định dạng nội bộ.
  - Chuyển đổi: Danh sách `sd-query-bar:savedFilters:sd-table:<key>` được chép một lần, bản cũ giữ nguyên.
- **DAT-005** (components/query-bar) - `localStorage["sd-query-bar:savedFilters:<key>"]` của `sd-query-bar` đứng riêng: giữ nguyên.
  - Tương thích: Không đổi. `sdViewsFromSavedFilters("sd-table:<key>")` của `sd-view-tabs` vẫn chạy nhưng chỉ thấy các bộ lọc đã lưu trước khi nâng cấp, vì bảng thôi ghi vào khoá này.
  - Chuyển đổi: Bảng cần tab từ bộ lọc mới thì dùng `sdLocalViewStore`. Docs của `sd-view-tabs` sửa một dòng.

## API consistency (theo AGENTS.md)

- `hidden` và `invisible` cùng nghĩa với `SdTableColumn`; `disabled`, `hidden` nhận Signal như dropdown quick search. `hideKeyword` theo `hideInlineFilter`.
- `applyOn`, `savedFilters`, `pinned`, `exclude` giữ tên và nghĩa đang có. `openOnHover` giữ tên đã phát hành; không thêm `showOnHover`.
- Khác biệt có chủ đích: `search` trong `SdQuery` và `SdQueryBarOption` là chuỗi từ khoá, còn `filter.search` của bảng là một object (D-002). Docs của hai component nói rõ.
- `setFilter`: `columnFilter` bỏ trống thì về `{}`, `search` bỏ trống thì giữ. Không đồng đều, nhưng đây là hành vi 3.14 của `columnFilter` và `quickSearch`; đổi `columnFilter` sẽ làm ứng dụng sai mà không có lỗi biên dịch.
- `default` của mọi ô nhận giá trị hoặc Signal, cùng cách với `hidden`, `disabled`. `clearDisabled` của `SdQueryBarOption` giữ nghĩa đã phát hành.
- Callback trong option giữ dạng `on<Action>`. Mọi thành phần dùng chung nội bộ mang tiền tố `ɵ`, không vào docs.
- v20 đến v22 chỉ sinh bằng `npm run sync`.

## Frontend profile cho plan

Không có route, provider hay dependency mới. Cây component phía trên bảng:

```text
SdTable (giữ SdTableFilterSession)
├─ search-bar            mode "search-bar": ô lọc, từ khoá, slot phải
│  └─ ɵSdFilterActions   khối nút, gắn ɵSdSavedFiltersPanel
├─ sd-query-bar          mode "query-bar", nhận [ɵactions]
│  └─ ɵSdFilterActions
├─ column-filter         hàng lọc dưới cột, chỉ ở "search-bar"
├─ mobile-filter         điện thoại: bottom sheet, sửa trên bản sao
└─ config                Thiết lập
```

Hàm thuần có unit test riêng: chỗ hiện của điều kiện, module dữ liệu 3.14, chuyển đổi chip, mã hoá bộ lọc đã lưu. Phiên lọc là lớp TypeScript test được mà không cần dựng bảng. Liên kết INV-001, INV-002, INV-003.

## Invariant và nghĩa vụ kiểm chứng

- **INV-001**: Cùng một giá trị lọc cho ra cùng pagingReq.filters và cùng kết quả lọc local như bản 3.14, ở cả hai dạng lọc. Ngoại lệ: các ô của search.filters trước đây là external filter nay lọc dòng ở bảng local (D-019). Kiểm: So với kết quả của tag v3.14 trên cùng bộ giá trị (VAL-006); spec pagingReq của consumer trong repo đạt (VAL-013); dữ liệu cũ cho cùng kết quả (VAL-011).
- **INV-002**: Không có điều kiện nào lọc dữ liệu mà người dùng không thấy được, trừ giá trị do ứng dụng đặt (required, hidden, giá trị mặc định). Kiểm: Unit test hàm chỗ hiện cho mọi loại field và spec các đường đưa giá trị vào bảng (VAL-009); chấm và nhãn trạng thái (VAL-004).
- **INV-003**: Field required còn trống thì bảng không đọc dữ liệu, ở mọi dạng, kể cả khi field đó đang ẩn. Kiểm: Spec đọc dữ liệu với field required trống ở hai dạng, trên điện thoại, và khi field đang hidden (VAL-005, VAL-008, VAL-012).

Ba invariant của spec đều nói về lọc. Các ranh giới của `sd-button` gắn với INV-001 vì nút là nơi gọi áp dụng.

| Nghĩa vụ | Bằng chứng | AC |
| --- | --- | --- |
| VAL-001 | Spec `sd-button` trên cả bốn tổ hợp có/không `(click)`, `openOnHover` bật/tắt: chuột, cảm ứng (giả lập `matchMedia`), phím, ARIA, form submit, disabled, loading; `click.emit()` và `subscribe()` vẫn dùng được. | AC-001, AC-002, AC-003, AC-004 |
| VAL-002 | Cùng bộ spec chạy với panel gắn bằng `sdQueryPanelButton`; đổi `light` ↔ `fill` giữ đúng thẻ và tiêu điểm. | AC-005 |
| VAL-003 | Spec ô nhập của `sd-query-bar`: bố cục, từ khoá, danh sách điều kiện, Backspace, bộ gõ; spec cũ về `filters`, `logic`, `apply`, `queryChange` không đổi kỳ vọng. Đóng danh sách không mất chữ; đang nhập giá trị một chip thì rê vào khối nút không xác nhận chip. | AC-006, AC-007, AC-008, AC-009 |
| VAL-004 | Một bộ spec của khối nút chạy qua ba nơi dùng: Search bar, Query bar trong bảng, `sd-query-bar` đứng riêng; gồm chấm, nền đậm, khoá, menu, giới hạn 10 và trường hợp không có menu. | AC-010, AC-011, AC-012, AC-013, AC-014 |
| VAL-005 | Unit test của phiên lọc: các cờ, Bỏ lọc, lưu và chọn bộ lọc, ghi từ ngoài (gồm `filterRegister.value.set` có và không có `notReload`) khi còn phần chưa áp dụng, template sửa tại chỗ, `applyOn` hiệu lực đổi. Spec trên `sd-table` thật, ở cả hai dạng, đếm số lần đọc và số lần gọi từng callback: gõ từ khoá dở rồi đổi một ô với `commit`; chữ đang gõ rồi Tìm kiếm và Bỏ lọc trên Query bar; rời ô khi đang có lần đọc chờ; `reload()` và nút Tải lại khi còn phần chưa áp dụng, ở cả hai `applyOn`, gồm template sửa tại chỗ rồi gọi `reload()`; `onChange` gọi `setFilter()` đặt ô phụ thuộc về trống khi ô đó đang có giá trị chưa áp dụng; ô đang lỗi khi đổi trang; ô `hidden` và `disabled` khi lưu, chọn bộ lọc và Bỏ lọc. | AC-015, AC-016, AC-022 |
| VAL-006 | Bộ giá trị mẫu cho từng loại ô, kết quả lấy từ code của tag `v3.14` rồi lưu làm fixture: so tập điều kiện `pagingReq.filters`, và các dòng của bảng local với từ khoá, dropdown, lọc dưới cột. Riêng bảng local có từng loại ô lọc: các dòng còn lại đúng với điều kiện đã gửi, gồm múi giờ cấu hình khác múi giờ máy và field có dấu cách. | AC-018, AC-032 |
| VAL-007 | Biên dịch từng option dùng tên đã bỏ phải lỗi; quét source, docs, showcase không còn tên cũ ngoài module dữ liệu 3.14, khoá schema generic và CHANGELOG. | AC-017 |
| VAL-008 | Spec Search bar và Thiết lập: `disabled`, `hidden`, `invisible`, `required`, template, thứ tự, hàng có hoặc không, 500px, tên hai dạng, giá trị `default` đã lưu. | AC-019, AC-020, AC-021, AC-023 |
| VAL-009 | Unit test của hàm "có chỗ hiện hay không" cho mọi loại field ở hai dạng và trên điện thoại; spec đổi dạng, thu hẹp rồi mở rộng màn hình, cache, URL, bộ lọc đã lưu, tắt ô đang có giá trị: giá trị, toast và đúng một lần đọc. | AC-024 |
| VAL-010 | Playwright đo chiều cao header ở các cấu hình của AC-025, so với 40px và 88px. | AC-025 |
| VAL-011 | localStorage và URL do code của tag `v3.14` ghi ra, lưu làm fixture: có và không có quick search, ô `values` ở mỗi danh sách, hơn 4 ô `values`, `default` dạng Signal với hai tenant, lựa chọn hiển thị của bảng không `cacheable`, bản ghi trước 1.4 đứng một mình và đứng cạnh bản ghi 3.14, danh sách chép khi bảng đang ở Search bar và có cột bị ẩn; mở hai lần, xoá rồi mở lại; khoá cũ còn nguyên. | AC-026 |
| VAL-012 | Spec điện thoại và card hiện có đạt sau khi đổi cấu hình; thêm điện thoại không có card, ô `values` required ở hàng đầu và không required ở bottom sheet, slot phải, `applyOn: "search"`, `savedFilters`. | AC-027 |
| VAL-013 | Test của entity-picker, generic, page-list, pattern; `pattern:docs --check`; e2e showcase, gồm các màn pattern. | AC-028 |
| VAL-014 | Full test v19 có coverage, build, `check:sync`, `test:scripts`, build và test v20 đến v22 (gồm VAL-001 để kiểm cách đếm người nghe trên từng bản Angular), lint trên dòng đổi, docs và CHANGELOG. | AC-029 |
| VAL-015 | Người kiểm: so với canvas; trình đọc màn hình và thiết bị cảm ứng thật. | AC-030, AC-031 |

## Lựa chọn đã bỏ

- **`outputFromObservable` cho `click`**: gọn hơn, nhưng `.click.emit()` biến mất khỏi kiểu public; test của ứng dụng đang dùng cách này.
- **Hai phiên lọc riêng cho hai dạng**: đổi dạng phải chép qua lại và dễ lệch; bảng cần một phần đang nhập chung để một nút Tìm kiếm phục vụ cả lọc dưới cột.
- **Truyền object của khối nút bằng DI**: ít input hơn, nhưng thanh lồng trong template của ứng dụng sẽ nhận nhầm.
- **Cho khối nút vào `components/button`**: `components/button` sẽ phải biết bộ lọc đã lưu và localStorage.
- **Khoá lưu trữ mới không phụ thuộc giá trị mặc định**: dễ tìm hơn, nhưng ứng dụng đổi giá trị mặc định sẽ không tới được người đã mở bảng; 3.14 đang dựa vào điều đó.

- **Bảng local chỉ cho `values` lọc dòng**: gần 3.14 hơn, nhưng external filter loại `values` vẫn đổi hành vi, còn ô chữ và ô ngày thì hiện ra mà không làm gì.
- **Điện thoại: đưa mọi ô `values` lên hàng đầu**: giữ được dropdown cũ, nhưng bảng có nhiều external filter sẽ có một cột ô lọc dài chiếm màn hình.
- **Dấu "đã tìm dữ liệu cũ" riêng**: không cần, vì bảng luôn ghi bản ghi mới lúc mở; một dấu theo `filter.key` còn làm mất dữ liệu của tenant thứ hai.

## Review

Tự rà soát: hash của spec revision 2 hợp lệ; chủ sở hữu và gate khớp spec; mọi tham chiếu hợp lệ qua `validateArchitectureContext`; cả 32 tiêu chí gắn với đúng một nghĩa vụ kiểm chứng; đường dẫn ghi nằm trong phạm vi cho phép. Review độc lập hai lượt, chỉ đọc. Lượt 1: 4 lỗi chặn và 14 góp ý; lượt 2 xác nhận 4 lỗi chặn đã đóng và nêu thêm 6 điểm. Tất cả đã sửa ở bản này; các sửa đổi của lượt 2 do người viết tự kiểm lại, chưa qua lượt review thứ ba.

`approved_architecture_path` và `approved_architecture_hash` để trống cho tới khi duyệt.

## Architecture context

```json
{
 "architecture_context": {
  "schema_version": 1,
  "source": "sdcorejs-architecture",
  "contract_id": "sd-table-two-filter-modes",
  "requirement_id": "R-001",
  "approved_spec_reference": {
   "repository_id": "sdcorejs-angular",
   "artifact_id": "spec-sd-table-two-filter-modes-r2",
   "artifact_kind": "spec",
   "revision": "ac4db4c3c0e579b99ec971cacd8e9bcf3f18fa75",
   "approval_hash": "sha256:v1:46c355efe5a9de102d3702f449037dc81276cee4fe5208d7f3275d00a0fc68c7"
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
    "cross-module-boundary",
    "persisted-data-model-contract",
    "public-api-contract"
   ],
   "rationale": "Đổi public API của sd-table (bỏ externalFilters, quickSearch thành search, đổi tên mode, gộp savedFilters), của sd-button (nút có cả (click) lẫn menu) và giao diện của sd-query-bar; đổi định dạng cache, URL và bộ lọc đã lưu có đọc dữ liệu cũ; khối nút và menu dùng chung giữa ba component."
  },
  "invariants": [
   {
    "id": "INV-001",
    "statement": "Cùng một giá trị lọc cho ra cùng pagingReq.filters và cùng kết quả lọc local như bản 3.14, ở cả hai dạng lọc. Ngoại lệ: các ô của search.filters trước đây là external filter nay lọc dòng ở bảng local (D-019).",
    "owner": "sdcorejs-angular",
    "scope": "components/table, components/query-bar, forms/entity-picker, modules/generic, modules/pattern",
    "rationale": "Đổi cách nhập và cách khai báo, không đổi dữ liệu người dùng nhận được; ứng dụng và backend dựa vào pagingReq hiện có. Ngoại lệ duy nhất là ô lọc của bảng local (D-019).",
    "verification_method": "So với kết quả của tag v3.14 trên cùng bộ giá trị (VAL-006); spec pagingReq của consumer trong repo đạt (VAL-013); dữ liệu cũ cho cùng kết quả (VAL-011).",
    "requirement_refs": [
     "R-018",
     "R-019",
     "R-020",
     "R-027",
     "R-029"
    ],
    "decision_refs": [
     "D-002",
     "D-014",
     "D-017",
     "D-018",
     "D-019"
    ]
   },
   {
    "id": "INV-002",
    "statement": "Không có điều kiện nào lọc dữ liệu mà người dùng không thấy được, trừ giá trị do ứng dụng đặt (required, hidden, giá trị mặc định).",
    "owner": "sdcorejs-angular",
    "scope": "components/table (phiên lọc, Search bar, Query bar, Thiết lập)",
    "rationale": "Người dùng phải hiểu vì sao bảng thiếu dòng; hai dạng không hiện được cùng một tập điều kiện.",
    "verification_method": "Unit test hàm chỗ hiện cho mọi loại field và spec các đường đưa giá trị vào bảng (VAL-009); chấm và nhãn trạng thái (VAL-004).",
    "requirement_refs": [
     "R-012",
     "R-024",
     "R-025"
    ],
    "decision_refs": [
     "D-005",
     "D-011",
     "D-015"
    ]
   },
   {
    "id": "INV-003",
    "statement": "Field required còn trống thì bảng không đọc dữ liệu, ở mọi dạng, kể cả khi field đó đang ẩn.",
    "owner": "sdcorejs-angular",
    "scope": "components/table, forms/entity-picker, modules/pattern",
    "rationale": "Field required thường là tenant hoặc kho; đọc khi còn trống là đọc sai phạm vi.",
    "verification_method": "Spec đọc dữ liệu với field required trống ở hai dạng, trên điện thoại, và khi field đang hidden (VAL-005, VAL-008, VAL-012).",
    "requirement_refs": [
     "R-013",
     "R-016",
     "R-020"
    ],
    "decision_refs": [
     "D-012",
     "D-016"
    ]
   }
  ],
  "boundaries": [
   {
    "id": "BND-001",
    "statement": "Biết nút có gắn `(click)`. `SdButton.click` vẫn là `output<Event>()`, nên kiểu public và `.emit` không đổi. Nút bọc `subscribe` của chính output đó để đếm người nghe; `bound` đúng khi có ít nhất một người nghe. Mọi cách nghe đều được đếm: `(click)` trong template, `subscribe()`, `outputToObservable()`. Không thêm input. Không dùng `outputFromObservable` như spec revision 1 dự kiến, vì cách đó làm mất `.emit` khỏi kiểu public.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-002",
    "statement": "Hai phần của nút. Phần chính là một thẻ `<button>` duy nhất cho cả `light` và `fill`, nên đổi qua lại không tạo lại thẻ. Mũi tên là thẻ `<button type=\"button\">` thứ hai trong cùng host, không phải một `sd-button` khác. Mũi tên có mặt khi nút có menu, `bound`, và (`openOnHover` tắt hoặc thiết bị không rê được). \"Không rê được\" đọc từ một signal dùng chung cho cả ứng dụng, nghe `matchMedia(\"(hover: none)\")`; không có `matchMedia` thì coi là rê được. `htmlType` chỉ bị ép về `button` khi nút có menu mà không `bound`. `disabled` và `loading` khoá cả hai thẻ. Bấm mũi tên không phát `click` và không nổi bọt ra ngoài.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-003",
    "statement": "Một hợp đồng menu, một nơi giữ trạng thái mở. `SdButton` giữ toàn bộ cách mở: chờ rê 200 ms khi `bound` và 0 ms khi không; đóng 150 ms sau khi con trỏ rời cả nút lẫn menu; lần bấm đầu giữ menu đang mở do rê; sau khi bấm `(click)` thì không mở bằng rê cho tới khi con trỏ rời nút; phím, ARIA và việc tắt tooltip. Menu chỉ biết mở, đóng, đặt tiêu điểm, cho hay không cho mở bằng rê, và báo con trỏ vào ra hoặc tiêu điểm vào, qua hợp đồng nội bộ `ɵSdButtonMenu`. Tiêu điểm đã vào menu thì menu không tự đóng khi con trỏ rời đi, như hiện nay. Có hai cài đặt: `SdActionPopover` cho `sd-button-item`, và `sdQueryPanelButton` cho panel. Directive này chỉ gắn panel vào nút và gỡ ra khi huỷ; nó thôi tự nghe sự kiện và thôi tự ghi ARIA. Menu tự đóng (Esc, bấm ra ngoài, chọn mục) thì nút đọc `opened` và xoá trạng thái của mình. Nút có cả mục lẫn panel thì panel thắng. Giới hạn 300 ms của output `click` chỉ áp dụng cho `(click)`, không áp dụng cho việc mở menu.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-004",
    "statement": "Chữ đang gõ và từ khoá là hai thứ. Thanh giữ chữ đang gõ trong một signal riêng. Model `search` chỉ đổi khi Enter, bấm Tìm kiếm, sửa hoặc xoá chip từ khoá, Bỏ lọc, chọn bộ lọc đã lưu; mỗi lần phát một lần. Hiện nay `search` phát theo từng phím gõ. Chip từ khoá không nằm trong `filters` và luôn đứng cuối, cả khi vẽ lẫn khi đi bằng phím. Enter trong lúc bộ gõ tiếng Việt, Nhật, Hàn, Trung còn đang soạn thì bỏ qua. Enter từ khoá chạy như bấm Tìm kiếm: áp dụng cả các chip đang chờ. Nút Tải lại không lấy chữ đang gõ trên Query bar.",
    "invariant_refs": [
     "INV-001",
     "INV-003"
    ]
   },
   {
    "id": "BND-005",
    "statement": "Danh sách điều kiện. Ô nhập là combobox của một danh sách duy nhất, dùng lại field picker và panel đang có. Dòng Tìm “<chữ>” là một mục của danh sách đó. Mode `inline` và `popover` chỉ khác chỗ nhập giá trị sau khi chọn điều kiện. Danh sách đóng vì bất cứ lý do gì cũng không xoá chữ đang gõ (hiện nay có xoá). Rê chuột mở menu của khối nút thì danh sách đóng, tiêu điểm giữ nguyên. Đang mở chỗ nhập giá trị của một chip thì rê chuột không mở menu: đóng chỗ nhập là xác nhận chip, và với `commit` sẽ sinh một lần đọc người dùng không định làm. Bấm hoặc phím thì vẫn mở.",
    "invariant_refs": [
     "INV-002"
    ]
   },
   {
    "id": "BND-006",
    "statement": "Khối nút dùng chung. Component nội bộ `ɵSdFilterActions` nằm trong `components/query-bar`, thay phần nút của `SdQueryActionsBar` và thay `SdQuerySavedFiltersMenu`; nút AND/OR ở lại trên thanh. Mọi quy tắc R-011 đến R-015 (icon, chấm, nền đậm, khoá, có hay không có menu, thứ tự mục) chỉ viết ở đây. Component không giữ giá trị lọc: nó đọc và gọi một object `ɵSdFilterActionsHost`. Nút close nằm trong ô của Query bar (R-015) do thanh vẽ, vẫn gọi `clear()` của object đó. `ɵSdSavedFiltersPanel` là nơi duy nhất đọc và ghi danh sách đã lưu sau khi bảng mở; trước đó phiên lọc chép danh sách cũ một lần (BND-019) rồi mới đưa nguồn cho panel. Giới hạn 10 là một hằng số của panel.",
    "invariant_refs": [
     "INV-001",
     "INV-002"
    ]
   },
   {
    "id": "BND-007",
    "statement": "Ai dựng object của khối nút. Trong bảng, phiên lọc (BND-008) dựng một object cho cả hai dạng. Search bar truyền thẳng vào khối nút. Query bar nhận qua input nội bộ `[ɵactions]` rồi bọc lại, vì chữ đang gõ và chip chưa nhập xong chỉ thanh biết. Tìm kiếm hoặc Enter: thanh xác nhận chip đang mở, biến chữ đang gõ thành từ khoá, ghi `filters` và `search` vào phiên qua hai model, rồi gọi `submit()` đúng một lần; với `commit`, các lần ghi trong thao tác này không tự áp dụng mà chờ `submit()`. Bỏ lọc: thanh bỏ chip chưa nhập xong và chữ đang gõ, đóng chỗ nhập, rồi gọi `clear()` đúng một lần. Các thay đổi chip khác chỉ ghi vào phiên; phiên quyết định có áp dụng hay không theo `applyOn`. Bảng không nghe `(apply)`, nên chỉ có một đường áp dụng. Có `[ɵactions]` thì thanh bỏ qua `applyOn`, `showSavedFilters`, `savedFiltersKey`, `onClearAll` và `clearDisabled` của option. Không truyền qua DI, vì một `sd-query-bar` nằm trong template của ứng dụng bên trong bảng sẽ nhận nhầm. `sd-query-bar` đứng riêng tự dựng object từ option của nó, vẫn phát `apply` và vẫn lưu `SdQuery` như hiện nay.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-008",
    "statement": "Phiên lọc: một nơi giữ phần đang nhập. Lớp nội bộ `SdTableFilterSession`, mỗi bảng một cái, do `SdTable` tạo và truyền xuống component con bằng input. Đây là nơi duy nhất giữ phần đang nhập (từ khoá, `search.filters`, lọc dưới cột, operator), giá trị mặc định và các cờ của R-012, R-013. Có hai ngoại lệ: chữ đang gõ và chip chưa nhập xong nằm trên Query bar; bottom sheet của điện thoại sửa trên bản sao của nó, và chỉ khi bấm Áp dụng mới giao lại cho phiên một thay đổi duy nhất, như hiện nay. Chip của Query bar trong bảng là bản chiếu của phần đang nhập: chip đổi thì ghi vào phiên, phiên đổi từ ngoài thì dựng lại chip. `columnFilter` và `search.filters` giữ nguyên tham chiếu, vì `column-filter` và template của ứng dụng sửa tại chỗ; phiên tăng một số đếm mỗi lần được báo đổi và các cờ tính lại theo số đếm đó. Template sửa tại chỗ mà không báo, nên với field dùng template, phiên so lại giá trị ở mỗi vòng change detection của bảng và một lần nữa ngay trước khi áp dụng, lưu hay bỏ lọc.",
    "invariant_refs": [
     "INV-001",
     "INV-002"
    ]
   },
   {
    "id": "BND-009",
    "statement": "Đang nhập và đã áp dụng. Giá trị đã áp dụng là giá trị trong `TableFilterRegister`. Đọc dữ liệu, đổi trang, sắp xếp, xuất dữ liệu, `filterReq` và URL luôn lấy từ đó. Áp dụng là một lần ghi vào register.\n\nVới `search`, áp dụng ghi toàn bộ phần đang nhập. Chỉ Tìm kiếm, Enter trong ô chữ và ô số, Bỏ lọc, chọn bộ lọc đã lưu và nút Tải lại mới áp dụng; rời ô không ghi. Phần đang nhập không hợp lệ thì Enter không làm gì, còn nút Tải lại đọc bằng giá trị đã áp dụng. Hàm public `reload()` luôn đọc bằng giá trị đã áp dụng, vì ứng dụng gọi nó sau khi thêm, sửa, xoá một dòng.\n\nVới `commit`, mỗi thay đổi tự áp dụng, thời điểm như 3.14, kể cả việc rời ô thì ghi mà không đọc. Lần ghi đó gồm mọi chỗ đang khác, trừ từ khoá chưa xác nhận và ô đang báo lỗi nhập: hai thứ này ở lại trong ô. Từ khoá được xác nhận bằng Enter hoặc nút xoá chữ, như 3.14. Nút Tải lại và hàm `reload()` cũng ghi phần đang khác rồi mới đọc, như 3.14; template của ứng dụng sửa giá trị tại chỗ rồi gọi `reload()` là dựa vào điều này. Field required để trống không phải lỗi nhập: giá trị trống vẫn được ghi và bảng ngừng đọc (INV-003).\n\nGhi không kèm đọc (`notReload`) bị bỏ qua khi không có gì đổi, vì nó huỷ lần đọc đang chờ. Ghi thường luôn kéo theo một lần đọc, kể cả khi giá trị không đổi (`setFilter()`, Tìm kiếm).\n\nỨng dụng ghi từ ngoài bằng `setFilter`, `default` dạng Signal, hoặc `filterRegister.value.set()` (API có tài liệu). `setFilter` ghi đè ở cả phần đang nhập lẫn phần đã áp dụng cho mọi phần được truyền vào (và `columnFilter` bỏ trống, API-007), kể cả field có giá trị bằng giá trị đã áp dụng; phần không truyền giữ nguyên phần đang nhập. Hai đường còn lại không nói rõ field nào được đặt, nên phiên so với giá trị đã áp dụng trước đó: field khác thì nhận giá trị mới ở cả hai bản, field giống thì giữ phần đang nhập. Mọi lần register phát mà không do phiên ghi đều theo luật này, `notReload` vẫn có tác dụng.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-010",
    "statement": "`applyOn` có hiệu lực. Phiên tính một giá trị hiệu lực và mọi nơi chỉ đọc giá trị đó. Nó là `commit` trên điện thoại và khi bảng ở dạng Search bar mà không có hàng Search bar; còn lại theo `filter.applyOn`. Khi giá trị hiệu lực đổi (đổi bề rộng màn hình, ô cuối cùng bị ẩn) thì phần đang nhập quay về giá trị đã áp dụng.",
    "invariant_refs": [
     "INV-001",
     "INV-002"
    ]
   },
   {
    "id": "BND-011",
    "statement": "Nghĩa của các cờ. Đang lọc: có ít nhất một bộ lọc người dùng đổi được (không required, không thuộc nhóm do ứng dụng giữ ở BND-013), ở phần đang nhập hoặc đã áp dụng, khác mặc định. Chưa áp dụng: phần đang nhập khác phần đã áp dụng. Chữ đang gõ trên Query bar không thuộc phần đang nhập nên không làm đổi hai cờ này. Nút Tìm kiếm bấm được khi ở phần đang nhập mọi field required, kể cả `hidden`, có giá trị và form đang vẽ không có lỗi. Việc đọc dữ liệu và `searchValid` chỉ xét field required ở phần đã áp dụng; một ô đang nhập dở bị lỗi không chặn đổi trang hay sắp xếp. Mọi phép so sánh dùng `sameTableFilterValue` đang có, kèm loại của field; không viết hàm so sánh thứ hai.",
    "invariant_refs": [
     "INV-002",
     "INV-003"
    ]
   },
   {
    "id": "BND-012",
    "statement": "Bỏ lọc và chọn bộ lọc đã lưu. Bỏ lọc: mọi field về mặc định; field required giữ giá trị đang nhập, đang để trống thì giữ giá trị đã áp dụng, như hiện nay; field do ứng dụng giữ không đổi; áp dụng một lần; gọi `onClearFilter` một lần. Hàm public `clearFilter()` giữ như 3.14: đưa cả field required về mặc định và không gọi `onClearFilter`. Chọn bộ lọc đã lưu: field có trong bản ghi lấy giá trị của bản ghi, field không có thì về mặc định, field required mà bản ghi để trống thì giữ giá trị đang có, operator lạ bị bỏ; áp dụng một lần. Field do ứng dụng giữ (BND-013) không được lưu, và chọn bộ lọc đã lưu không đổi nó: bộ lọc lưu ở tenant này không được đưa tenant cũ trở lại.",
    "invariant_refs": [
     "INV-002",
     "INV-003"
    ]
   },
   {
    "id": "BND-021",
    "statement": "Lúc nào gọi callback của từng ô. `onChange` của ô, `onChange` và `operatorChange` của cột chạy khi người dùng đổi xong giá trị đó (chọn, rời ô, xác nhận hoặc xoá chip), ở cả hai dạng và cả hai `applyOn`, không chờ Tìm kiếm; external filter ở 3.14 đã chạy như vậy. Trong bottom sheet của điện thoại thì chạy sau khi bấm Áp dụng, như hiện nay. Thứ tự: ghi vào phần đang nhập, gọi callback, rồi mới áp dụng nếu là `commit`. Callback gọi `setFilter()` để đặt lại ô phụ thuộc thì vẫn chỉ một lần đọc. Bỏ lọc không gọi callback từng ô, kể cả cho field required, vì ô đó đã báo lúc người dùng đổi. Chọn bộ lọc đã lưu thì gọi cho các ô đổi giá trị. Cache, liên kết, `setFilter` và đổi dạng không gọi.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-013",
    "statement": "Một điều kiện có chỗ hiện hay không. Một hàm thuần trả lời cho từng field ở dạng đang dùng. **Có chỗ**: đang hiện hoặc người dùng tự mở ra được. **Không có chỗ**: cột khi Search bar có `hideInlineFilter: true` hoặc khi cột đang ẩn; ở Query bar là ô `custom`, cột dùng template, cột loại `time`, ô ngày không khai operator ≥ hoặc ≤, field trong `queryBar.exclude`. **Do ứng dụng giữ**: ô `hidden` hoặc `disabled`, cột `hidden` trong option, cột có `filter.disabled`. Field required và field do ứng dụng giữ không bao giờ bị bỏ giá trị. Trên điện thoại mọi ô và mọi cột lọc được đều có chỗ, vì bottom sheet hiện cả ô `custom`, template và cột khi `hideInlineFilter: true`. `hideInlineFilter: \"auto\"` tính là có chỗ. Ở Query bar, `invisible` và công tắc trong Thiết lập không có tác dụng, vì mọi ô đều nằm trong danh sách điều kiện.\n\nCột người dùng đang ẩn, hoặc trùng field với một ô của `search.filters`, không nằm trong danh sách điều kiện của Query bar và bottom sheet, nhưng đang có giá trị thì vẫn có chip hoặc mục.\n\nÔ đang tắt ở Search bar mà phần đang nhập hoặc phần đã áp dụng khác mặc định thì tự hiện, cho tới khi cả hai về mặc định. Đây là một phép tính liên tục, đúng với mọi nguồn giá trị (cache, liên kết, bộ lọc đã lưu, `setFilter`), và không ghi vào lựa chọn đã lưu. Công tắc trong Thiết lập cho thấy ô đó đang hiện; người dùng tắt nó rồi bấm Áp dụng thì giá trị về mặc định, có toast.",
    "invariant_refs": [
     "INV-002"
    ]
   },
   {
    "id": "BND-014",
    "statement": "Lúc nào xét chỗ hiện. Điều kiện không có chỗ mà khác mặc định thì về mặc định và được nêu tên trong một toast. Việc này chỉ xảy ra ở bốn lúc: đổi dạng đang dùng (ở Thiết lập, hoặc màn hình đổi giữa điện thoại và desktop), Áp dụng trong Thiết lập, sau khi đọc cache hoặc URL lúc mở bảng, và khi chọn bộ lọc đã lưu. Hai lúc sau gộp vào lần ghi của thao tác đó. Khi đổi dạng thì chỉ ghi đúng các field bị bỏ: thay đổi khác đang chờ Tìm kiếm vẫn chờ, trừ khi `applyOn` hiệu lực cũng đổi (BND-010); không có gì phải bỏ thì không ghi, không đọc. Ứng dụng gọi `setFilter` thì không xét: đó là giá trị ứng dụng đặt (INV-002). Field required mà Query bar không hiện được thì Thiết lập không cho chọn Query bar, như hiện nay.",
    "invariant_refs": [
     "INV-001",
     "INV-002",
     "INV-003"
    ]
   },
   {
    "id": "BND-015",
    "statement": "Chuyển thành `pagingReq`. Mọi ô của `search.filters` đi một đường chuyển đổi. Luật từng loại giữ nguyên: mảng thành `IN`; `string` với `EQUAL` và dấu phẩy thành `IN`; ngày theo múi giờ; còn lại theo `defaultOperator`. Thứ tự trong `filters`: các ô của `search.filters`, rồi cột, rồi từ khoá (OR). Ở 3.14 dropdown của quick search đứng sau cột, nay đứng trước. Các điều kiện nối với nhau bằng AND nên kết quả không đổi; INV-001 so tập điều kiện, không so thứ tự. Khoá mà ứng dụng đưa vào `setFilter` nhưng không khai trong `search.filters` vẫn tới `filterReq.search.filters`, không vào `pagingReq` và không tính là đang lọc.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-016",
    "statement": "Bảng `type: \"local\"`. Bảng local lọc dòng bằng đúng các điều kiện mà bảng server gửi đi cho các ô của `search.filters`, chạy qua `FilterUtilities.match` của `@sdcorejs/utils` như quick search ở 3.14; từ khoá giữ nguyên luật 3.14. Vì vậy mọi loại ô trừ `custom` đều lọc dòng (D-019). Khác 3.14 ở hai chỗ: giá trị của dòng lấy bằng `resolveFieldValue` (hiện nay tên field có dấu cách làm `match` báo lỗi và hỏng cả lần đọc), và truyền `timeZone` đang cấu hình khi nó khác `local`. Lọc dưới cột giữ hàm so khớp riêng của nó. Field của ô không có trên dòng thì dòng không khớp. Không khớp được, và ghi trong docs: dòng có giá trị dạng mảng (như dropdown quick search ở 3.14), ngày lưu bằng số epoch hoặc chuỗi không múi giờ có phần lẻ của giây, boolean lưu bằng `1` hay `0`. Điều kiện của `search.filters` cũng kích hoạt tìm trong cây con, như quick search ở 3.14.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-017",
    "statement": "Search bar và điện thoại. Component `search-bar` thay cả `external-filter` lẫn `quick-search`: vẽ ô, giữ `FormGroup`, báo hợp lệ cho phiên. Ô từ khoá vẫn bị khoá khi còn field required trống, như 3.14. Trên điện thoại, cả khi có card lẫn không, hàng đầu dùng lại component này với ba thứ: ô từ khoá, các ô `values` hoặc `lazy-values` đang required, và slot phải (D-020). Mọi ô khác của `search.filters` nằm ở bottom sheet, và ở hàng chip khi có card, như external filter hiện nay. Ô đã nằm ở hàng đầu thì không lặp lại ở hàng chip.",
    "invariant_refs": [
     "INV-001",
     "INV-003"
    ]
   },
   {
    "id": "BND-018",
    "statement": "Chiều cao header. Chỉ dùng CSS: một class trên bảng cho biết có hàng lọc dưới cột hay không, không đo bằng JavaScript. Không có hàng lọc thì hàng tiêu đề có chiều cao tối thiểu 40px và tự cao lên theo nội dung. Header nhóm giữ 32px mỗi hàng; `fillWhenEmpty` vẫn dùng chiều cao đo được như hiện nay.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-019",
    "statement": "Dữ liệu của bản 3.14. Một module nội bộ là nơi duy nhất biết định dạng 3.14; trong source, tên cũ chỉ được còn ở đó. Bản ghi mới dùng khoá gốc khác khoá 3.14, vì `SdStorageService` tự chép dữ liệu cũ khi trùng khoá gốc. Khi bảng mở, theo đúng thứ tự: có bản ghi mới thì dùng; không có thì tìm bản ghi 3.14, đổi sang dạng mới; rồi mới tạo chỗ lưu mới. Bảng luôn ghi bản ghi mới ngay lúc mở, nên mỗi bảng với mỗi bộ giá trị mặc định (ví dụ mỗi tenant) chỉ tìm một lần mà không cần dấu riêng.\n\nKhoá lưu trữ của 3.14 tính cả giá trị mặc định, nên module dựng lại mặc định 3.14 rồi thử. Loại ô chỉ external filter mới có thì chắc chắn là external; ô `values`, `lazy-values` có thể từng thuộc một trong hai danh sách, nên thử mọi cách chia khi có tối đa 4 ô như vậy, nhiều hơn thì chỉ thử hai cách chia trọn vẹn. Dừng ở cách chia đầu tiên tìm thấy. Có hai bản ghi phải tìm, xét riêng từng bản: giá trị lọc (khi bảng có `filter.key` và `cacheable`), và lựa chọn hiển thị cùng dạng lọc (khi bảng có `filter.key`). Mặc định cũ của bản ghi thứ hai là `{ inlineExternal: { [field]: !invisible } }`; chỉ lựa chọn khác mặc định mới được mang sang.\n\nURL: ghi `q`, `c`, `o`, `s`, `p`, `z`; phần `e` của liên kết cũ được đọc vào `search.filters`, trùng field thì `q` thắng. Danh sách của Query bar: khi danh sách mới chưa tồn tại và danh sách cũ có bộ lọc thì chép một lần, đổi khoá chip `quick:` và `external:` thành `search:`. Việc chép dựa trên toàn bộ cột và ô lọc của option, không dựa trên những gì Query bar đang hiện, nên chạy được cả khi bảng đang ở Search bar. Dữ liệu cũ không bị sửa hay xoá.\n\nTrình duyệt đã dùng bảng từ trước bản 1.4 còn một bản ghi cũ hơn nữa, và `SdStorageService` trả về bản đó mỗi khi không thấy khoá đang hỏi, nên cách chia sai đầu tiên sẽ lấy nhầm bộ lọc từ nhiều tháng trước. Vì vậy `services/storage` có thêm một cách đọc nội bộ: chỉ đọc đúng khoá, không lùi về bản ghi cũ, không ghi, không giữ handle. Module thử hết các cách chia bằng cách đọc đó; không thấy thì mới đọc theo cách thường để lấy bản ghi trước 1.4, như 3.14.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "BND-020",
    "statement": "Consumer trong repo. `entity-picker` thôi gửi điều kiện qua bộ lọc của bảng: nó giữ `query()` của mình, gọi `setFilter()` để về trang đầu và đọc lại, `loadPage` đọc `query()`. Module generic ánh xạ `list.externalFilters` sang `search: { hideKeyword: true, filters }`. `sd-page-list` bỏ `externalFilterCollapsed`. Pattern shell đổi `quickSearch` sang `search`, dropdown kho và tenant giữ `default`, `hidden`, `disabled` dạng Signal.",
    "invariant_refs": [
     "INV-001",
     "INV-003"
    ]
   }
  ],
  "dependency_directions": [
   {
    "from": "components/table",
    "to": "components/query-bar → components/button → i18n",
    "rationale": "Một chiều. `components/button` không import query-bar hay table; `components/query-bar` không import table. `components/button` là chỗ mới cần i18n (tên mũi tên, mô tả phím ↓); i18n, configurations, core và modules/icon không import button nên không tạo vòng.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "from": "sdQueryPanelButton (components/query-bar)",
    "to": "`ɵattachMenu` của SdButton",
    "rationale": "Panel gắn vào nút; nút không biết panel là gì.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "from": "Search bar, lọc dưới cột, Query bar, Thiết lập, giao diện điện thoại",
    "to": "SdTableFilterSession → TableFilterRegister → SdStorageService",
    "rationale": "Trong thư viện chỉ phiên ghi vào register; ứng dụng vẫn ghi được qua `filterRegister` (BND-009).",
    "invariant_refs": [
     "INV-001",
     "INV-002"
    ]
   },
   {
    "from": "TableFilterService, đọc URL, bộ lọc đã lưu của bảng",
    "to": "module dữ liệu 3.14",
    "rationale": "Module này đọc bản ghi cũ qua `ɵpeek` của `SdStorageService`, đổi sang dạng mới và không giữ trạng thái. Không nơi nào khác biết tên cũ.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "from": "entity-picker, generic, page-list, pattern, showcase",
    "to": "API public của SdTable",
    "rationale": "Không dùng component con hay type nội bộ của bảng.",
    "invariant_refs": [
     "INV-001"
    ]
   }
  ],
  "data_state_owners": [
   {
    "subject": "Có người nghe `(click)` hay không; menu mở bởi phần nào, do rê hay do bấm; đồng hồ rê",
    "owner_repository_id": "sdcorejs-angular",
    "owner_symbol": "SdButton",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "subject": "Thiết bị có rê chuột được hay không",
    "owner_repository_id": "sdcorejs-angular",
    "owner_symbol": "một signal cấp root trong components/button",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "subject": "Menu đang mở, tiêu điểm trong menu",
    "owner_repository_id": "sdcorejs-angular",
    "owner_symbol": "SdActionPopover hoặc ɵSdQueryPanelDirective",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "subject": "Chữ đang gõ, chip chưa nhập xong, danh sách điều kiện đang mở",
    "owner_repository_id": "sdcorejs-angular",
    "owner_symbol": "SdQueryBar",
    "invariant_refs": [
     "INV-002"
    ]
   },
   {
    "subject": "Phần đang nhập, giá trị mặc định, các cờ, `applyOn` hiệu lực",
    "owner_repository_id": "sdcorejs-angular",
    "owner_symbol": "SdTableFilterSession",
    "invariant_refs": [
     "INV-001",
     "INV-002",
     "INV-003"
    ]
   },
   {
    "subject": "Bản sao đang sửa trong bottom sheet của điện thoại",
    "owner_repository_id": "sdcorejs-angular",
    "owner_symbol": "mobile-filter",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "subject": "Giá trị đã áp dụng, lựa chọn dạng lọc và ô đang bật, bản ghi lưu trữ",
    "owner_repository_id": "sdcorejs-angular",
    "owner_symbol": "TableFilterRegister / TableFilterService",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "subject": "Form và lỗi của các ô đang vẽ",
    "owner_repository_id": "sdcorejs-angular",
    "owner_symbol": "search-bar (báo cho SdTableFilterSession)",
    "invariant_refs": [
     "INV-003"
    ]
   },
   {
    "subject": "Dạng lọc đang dùng: lựa chọn của người dùng, option, điện thoại",
    "owner_repository_id": "sdcorejs-angular",
    "owner_symbol": "SdTable",
    "invariant_refs": [
     "INV-002"
    ]
   },
   {
    "subject": "Danh sách bộ lọc đã lưu, lỗi đọc/ghi, Hoàn tác, giới hạn 10",
    "owner_repository_id": "sdcorejs-angular",
    "owner_symbol": "ɵSdSavedFiltersPanel",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "subject": "Nội dung một bộ lọc đã lưu: của bảng; việc chép danh sách cũ một lần",
    "owner_repository_id": "sdcorejs-angular",
    "owner_symbol": "SdTableFilterSession",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "subject": "Nội dung một bộ lọc đã lưu: của `sd-query-bar` đứng riêng",
    "owner_repository_id": "sdcorejs-angular",
    "owner_symbol": "SdQueryBar",
    "invariant_refs": [
     "INV-001"
    ]
   }
  ],
  "public_contracts": [
   {
    "id": "API-001",
    "kind": "api",
    "signature": "`sd-button` có menu và có `(click)`: phần chính phát `click`, menu mở bằng mũi tên, rê chuột hoặc ↓",
    "owner": "components/button / sdcorejs-angular",
    "compatibility": "BREAKING về hành vi; ở 3.14 `(click)` của nút có menu không bao giờ chạy. Input và output không đổi tên, không đổi kiểu. Nghe `click` bằng code cũng tính là có `(click)`.",
    "migration": "Nút có menu mà `(click)` là code thừa: xoá `(click)`.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "API-002",
    "kind": "api",
    "signature": "`SdQueryBarOption`, `filters`, `logic`, `apply`, `queryChange`, slot `sdQueryBarEnd`: giữ nguyên. `search` (hai chiều) phát khi xác nhận từ khoá, không phát theo từng phím",
    "owner": "components/query-bar / sdcorejs-angular",
    "compatibility": "Không đổi type. Ứng dụng nghe `searchChange` để tìm theo từng phím gõ sẽ chỉ nhận khi Enter hoặc Tìm kiếm.",
    "migration": "Không cần với ứng dụng dùng `apply`.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "API-003",
    "kind": "api",
    "signature": "`filter.search?: SdTableOptionSearch { containFields, equalFields, placeholder, filters?: SdTableSearchFilter[], hideKeyword? }`",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "BREAKING: thay `filter.quickSearch` và `filter.externalFilters`.",
    "migration": "Theo bảng chuyển đổi trong spec.",
    "invariant_refs": [
     "INV-001",
     "INV-003"
    ]
   },
   {
    "id": "API-004",
    "kind": "api",
    "signature": "`SdTableSearchFilter`: mọi loại của external filter cũ, cộng `default`, `required`, `onChange`, `defaultOperator`, `invisible?: boolean`, `hidden?` và `disabled?` (boolean hoặc Signal). `default` của mọi loại nhận giá trị hoặc Signal",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "BREAKING: `defaultShowing` không còn. `default` dạng Signal trước đây chỉ có ở dropdown của quick search; Signal thắng cache và đổi lúc nào thì bảng nhận lúc đó, như 3.14.",
    "migration": "Không đặt `defaultShowing: true` ở 3.14 thì thêm `invisible: true`.",
    "invariant_refs": [
     "INV-001",
     "INV-002"
    ]
   },
   {
    "id": "API-005",
    "kind": "api",
    "signature": "`filter.mode?: \"search-bar\" | \"query-bar\"`; `filter.applyOn?: \"commit\" | \"search\"`; `filter.savedFilters?: { key: string }`",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "BREAKING: giá trị `\"default\"` không còn trong type; `applyOn` thay `manualFilter`; `filter.queryBar` không còn `savedFilters`. `applyOn` đặt được ở `SD_TABLE_CONFIGURATION.filter`, `savedFilters` thì không.",
    "migration": "`mode: \"default\"`: xoá dòng. `manualFilter: true` → `applyOn: \"search\"`. `queryBar.savedFilters`: chuyển lên `filter.savedFilters`.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "API-006",
    "kind": "api",
    "signature": "`filterReq.search?: { term, filters }`; `onFilter(filterReq, { searchValid })`; `SdConvertToPagingReq(filterReq, { columns, search, … })`",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "BREAKING: thay `rawExternalFilter`, `quickSearch`, `externalFilterValid`, `quickSearchValid`, tham số `externalFilters`. `filterReq.search` không có khi bảng không khai `filter.search`.",
    "migration": "`filterReq.rawExternalFilter.x` → `filterReq.search?.filters[\"x\"]`.",
    "invariant_refs": [
     "INV-001",
     "INV-003"
    ]
   },
   {
    "id": "API-007",
    "kind": "api",
    "signature": "`setFilter({ columnFilter?, search?: { term?, filters? } })`. `search.filters` được đưa vào thì thay cả bộ, field không nêu là trống. Phần được truyền ghi đè cả phần đang nhập",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "BREAKING: bỏ `externalFilter`, `quickSearch`. Khác 3.14 ở một điểm: gọi `setFilter({ columnFilter })` không còn xoá các ô lọc, vì chúng nay thuộc `search` và `search` bỏ trống thì giữ.",
    "migration": "Muốn xoá các ô lọc: thêm `search: { filters: {} }`.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "API-008",
    "kind": "api",
    "signature": "`sdTableQueryParams(autoId, { search?: { term?, filters? }, columnFilter?, columnOperator?, sort?, pageSize? })`",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "BREAKING: thay `quickSearch` (chuỗi) và `externalFilter`. Liên kết đã tạo bằng bản cũ vẫn mở được.",
    "migration": "`quickSearch: \"a\"` → `search: { term: \"a\" }`; `externalFilter: x` → `search: { filters: x }`.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "API-009",
    "kind": "api",
    "signature": "Directive `sdTableSearchRightDef`. Hai loại template cùng nhận `{ form, filters, autoId }`: `filterDef` của ô `custom` (vẽ trên hàng Search bar và trong bottom sheet) và `sdTableFilterDef` (chỉ vẽ trong bottom sheet của điện thoại, như 3.14)",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "BREAKING: thay `sdTableQuickSearchRightDef` và biến `externalFilter` trong template. `filterDef` có kiểu `TemplateRef<any>` nên dùng tên biến cũ KHÔNG báo lỗi biên dịch; CHANGELOG nêu ở phần phải tìm bằng tay.",
    "migration": "Đổi `let-externalFilter=\"externalFilter\"` thành `let-filters=\"filters\"`.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "API-010",
    "kind": "api",
    "signature": "`data-autoid`: ô từ khoá `<autoId>-search-term`, ô lọc `<autoId>-search-<field>`, khối nút `<autoId>-filter-submit`, `-filter-options`, `-filter-clear`; trong Query bar dùng tiền tố `<autoId>-query-bar`. Mũi tên của nút có autoId: thêm `-menu`",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "BREAKING cho test tự động của ứng dụng. Hai cách đặt cũ (`-external-<field>`, `-quick-search-<field>`) nay là một nên không giữ được cả hai. Ô từ khoá trên điện thoại cũng đổi thành `<autoId>-search-term`. Tên của lọc dưới cột, hàng chip, bottom sheet và footer không đổi. Thuộc tính `data-filter-mode` trên `sd-table` đổi giá trị `default` thành `search-bar`, cả trên điện thoại.",
    "migration": "Tìm và thay theo bảng trong CHANGELOG.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "API-011",
    "kind": "api",
    "signature": "Bỏ `manualFilter`, `hideExternalFilterToolbar`, `externalFilterPerRow`, `collapsible`, `externalFilterCollapsed` (filter, `SD_TABLE_CONFIGURATION.filter`, `SdTableLayout`, `SdPageList`)",
    "owner": "components/table, modules/layout / sdcorejs-angular",
    "compatibility": "BREAKING: lỗi biên dịch.",
    "migration": "`manualFilter`: xem API-005. Các tên còn lại: xoá dòng.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "API-012",
    "kind": "api",
    "signature": "Khoá mới cho 5 ngôn ngữ: tên mũi tên, mô tả phím ↓, \"Đang có bộ lọc\", \"Đã đủ 10\", toast bỏ điều kiện, tên hai dạng lọc, placeholder của ô nhập",
    "owner": "i18n / sdcorejs-angular",
    "compatibility": "Chỉ thêm. Các khoá `quick-search.*` giữ tên.",
    "migration": "Ứng dụng có catalog riêng thì thêm khoá mới.",
    "invariant_refs": [
     "INV-002"
    ]
   },
   {
    "id": "API-013",
    "kind": "api",
    "signature": "Type export: bỏ `SdTableExternalFilter`, `SdTableQuickFilter`, `SdTableOptionQuickSearch`, `SdTableQuickSearchFilter`, `SdTableQuickSearchFilterValue`, `SdTableQuickSearchValue`; thêm `SdTableOptionSearch`, `SdTableSearchFilter`, `SdTableSearchValue`. Thành viên của `SdTable`: bỏ `externalFilter`, `quickSearchOption`, `quickSearchValue`, `onQuickSearchChange`",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "BREAKING. Bốn thành viên của `SdTable` không có trong docs nhưng gọi được qua `viewChild(SdTable)`; phần thay thế là nội bộ.",
    "migration": "Đọc giá trị đang áp dụng bằng `filterRegister.value.get()` hoặc `filterReq`, ghi bằng `setFilter()`.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "API-014",
    "kind": "api",
    "signature": "Đổi hành vi, KHÔNG có lỗi biên dịch: `reload()` của bảng có `applyOn: \"search\"` đọc bằng giá trị đã áp dụng",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "BREAKING với bảng từng đặt `manualFilter: true`: ở 3.14 `reload()` áp dụng luôn giá trị đang nhập. Bảng `commit` không đổi.",
    "migration": "Muốn áp dụng giá trị của mình thì gọi `setFilter()`.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "API-015",
    "kind": "api",
    "signature": "Đổi hành vi, KHÔNG có lỗi biên dịch: ở bảng `type: \"local\"`, ô từng là external filter nay lọc dòng, và ô required còn trống thì bảng không hiện dòng nào",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "BREAKING với bảng local có external filter. Dạng dữ liệu không khớp được: xem BND-016.",
    "migration": "Ứng dụng tự lọc trong `items()`: bỏ phần tự lọc, hoặc dùng ô `custom`.",
    "invariant_refs": [
     "INV-001",
     "INV-003"
    ]
   },
   {
    "id": "API-016",
    "kind": "api",
    "signature": "Đổi hành vi, KHÔNG có lỗi biên dịch: ở Query bar, `onChange` và `operatorChange` chạy khi xác nhận chip thay vì khi áp dụng",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "Chỉ khác khi `applyOn: \"search\"`. Search bar không đổi.",
    "migration": "Cần lúc áp dụng thì dùng `onFilter`.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "DAT-001",
    "kind": "data-model",
    "signature": "Cache giá trị lọc (3.14: `GRID-FILTER-VALUE`): `{ search: { term, filters }, columnFilter, columnOperator }`",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "Định dạng nội bộ, khoá gốc mới. Bản ghi 3.14 được đọc một lần (BND-019).",
    "migration": "Ứng dụng: không cần.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "DAT-002",
    "kind": "data-model",
    "signature": "Lựa chọn lọc của người dùng (3.14: `GRID-FILTER-CONFIGURATION`): `{ mode?: \"search-bar\" | \"query-bar\", visible: { [field]: boolean } }`",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "Type public `TableFilterConfiguration` đổi `inlineExternal` thành `visible`. `mode: \"default\"` đã lưu đọc là `\"search-bar\"`; trùng với option thì không tính là thiết lập riêng. Khoá gốc mới; bản ghi 3.14 được tìm và đổi một lần (BND-019).",
    "migration": "Ứng dụng đọc type này thì đổi `inlineExternal` thành `visible`.",
    "invariant_refs": [
     "INV-001",
     "INV-002"
    ]
   },
   {
    "id": "DAT-003",
    "kind": "data-model",
    "signature": "URL của `syncQueryParams`: `table-<autoId>={\"q\":{\"t\",\"f\"},\"c\",\"o\",\"s\",\"p\",\"z\"}`; `q.f` chứa mọi ô của `search.filters`",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "Đọc được liên kết 3.14 có `e`. Liên kết mới mở ở ứng dụng còn dùng 3.14 sẽ thiếu các ô từng là external filter.",
    "migration": "Không cần.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "DAT-004",
    "kind": "data-model",
    "signature": "`localStorage[\"sd-table:savedFilters:<key>\"]`: `[{ id, name, value }]`; `value` là chuỗi cùng cách mã hoá với `q`, `c`, `o` của URL, ghi đủ mọi field người dùng đổi được, kể cả field đang bằng mặc định",
    "owner": "components/table / sdcorejs-angular",
    "compatibility": "Mới so với 3.14. `value` là định dạng nội bộ.",
    "migration": "Danh sách `sd-query-bar:savedFilters:sd-table:<key>` được chép một lần, bản cũ giữ nguyên.",
    "invariant_refs": [
     "INV-001"
    ]
   },
   {
    "id": "DAT-005",
    "kind": "data-model",
    "signature": "`localStorage[\"sd-query-bar:savedFilters:<key>\"]` của `sd-query-bar` đứng riêng: giữ nguyên",
    "owner": "components/query-bar / sdcorejs-angular",
    "compatibility": "Không đổi. `sdViewsFromSavedFilters(\"sd-table:<key>\")` của `sd-view-tabs` vẫn chạy nhưng chỉ thấy các bộ lọc đã lưu trước khi nâng cấp, vì bảng thôi ghi vào khoá này.",
    "migration": "Bảng cần tab từ bộ lọc mới thì dùng `sdLocalViewStore`. Docs của `sd-view-tabs` sửa một dòng.",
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
   "D-014",
   "D-015",
   "D-016",
   "D-017",
   "D-018",
   "D-019",
   "D-020"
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
    "expected_proof": "Spec `sd-button` trên cả bốn tổ hợp có/không `(click)`, `openOnHover` bật/tắt: chuột, cảm ứng (giả lập `matchMedia`), phím, ARIA, form submit, disabled, loading; `click.emit()` và `subscribe()` vẫn dùng được.",
    "invariant_refs": [
     "INV-001"
    ],
    "acceptance_criterion_refs": [
     "AC-001",
     "AC-002",
     "AC-003",
     "AC-004"
    ]
   },
   {
    "id": "VAL-002",
    "owner": "sdcorejs-angular",
    "expected_proof": "Cùng bộ spec chạy với panel gắn bằng `sdQueryPanelButton`; đổi `light` ↔ `fill` giữ đúng thẻ và tiêu điểm.",
    "invariant_refs": [
     "INV-001"
    ],
    "acceptance_criterion_refs": [
     "AC-005"
    ]
   },
   {
    "id": "VAL-003",
    "owner": "sdcorejs-angular",
    "expected_proof": "Spec ô nhập của `sd-query-bar`: bố cục, từ khoá, danh sách điều kiện, Backspace, bộ gõ; spec cũ về `filters`, `logic`, `apply`, `queryChange` không đổi kỳ vọng. Đóng danh sách không mất chữ; đang nhập giá trị một chip thì rê vào khối nút không xác nhận chip.",
    "invariant_refs": [
     "INV-001",
     "INV-002"
    ],
    "acceptance_criterion_refs": [
     "AC-006",
     "AC-007",
     "AC-008",
     "AC-009"
    ]
   },
   {
    "id": "VAL-004",
    "owner": "sdcorejs-angular",
    "expected_proof": "Một bộ spec của khối nút chạy qua ba nơi dùng: Search bar, Query bar trong bảng, `sd-query-bar` đứng riêng; gồm chấm, nền đậm, khoá, menu, giới hạn 10 và trường hợp không có menu.",
    "invariant_refs": [
     "INV-001",
     "INV-002",
     "INV-003"
    ],
    "acceptance_criterion_refs": [
     "AC-010",
     "AC-011",
     "AC-012",
     "AC-013",
     "AC-014"
    ]
   },
   {
    "id": "VAL-005",
    "owner": "sdcorejs-angular",
    "expected_proof": "Unit test của phiên lọc: các cờ, Bỏ lọc, lưu và chọn bộ lọc, ghi từ ngoài (gồm `filterRegister.value.set` có và không có `notReload`) khi còn phần chưa áp dụng, template sửa tại chỗ, `applyOn` hiệu lực đổi. Spec trên `sd-table` thật, ở cả hai dạng, đếm số lần đọc và số lần gọi từng callback: gõ từ khoá dở rồi đổi một ô với `commit`; chữ đang gõ rồi Tìm kiếm và Bỏ lọc trên Query bar; rời ô khi đang có lần đọc chờ; `reload()` và nút Tải lại khi còn phần chưa áp dụng, ở cả hai `applyOn`, gồm template sửa tại chỗ rồi gọi `reload()`; `onChange` gọi `setFilter()` đặt ô phụ thuộc về trống khi ô đó đang có giá trị chưa áp dụng; ô đang lỗi khi đổi trang; ô `hidden` và `disabled` khi lưu, chọn bộ lọc và Bỏ lọc.",
    "invariant_refs": [
     "INV-001",
     "INV-002",
     "INV-003"
    ],
    "acceptance_criterion_refs": [
     "AC-015",
     "AC-016",
     "AC-022"
    ]
   },
   {
    "id": "VAL-006",
    "owner": "sdcorejs-angular",
    "expected_proof": "Bộ giá trị mẫu cho từng loại ô, kết quả lấy từ code của tag `v3.14` rồi lưu làm fixture: so tập điều kiện `pagingReq.filters`, và các dòng của bảng local với từ khoá, dropdown, lọc dưới cột. Riêng bảng local có từng loại ô lọc: các dòng còn lại đúng với điều kiện đã gửi, gồm múi giờ cấu hình khác múi giờ máy và field có dấu cách.",
    "invariant_refs": [
     "INV-001"
    ],
    "acceptance_criterion_refs": [
     "AC-018",
     "AC-032"
    ]
   },
   {
    "id": "VAL-007",
    "owner": "sdcorejs-angular",
    "expected_proof": "Biên dịch từng option dùng tên đã bỏ phải lỗi; quét source, docs, showcase không còn tên cũ ngoài module dữ liệu 3.14, khoá schema generic và CHANGELOG.",
    "invariant_refs": [
     "INV-001"
    ],
    "acceptance_criterion_refs": [
     "AC-017"
    ]
   },
   {
    "id": "VAL-008",
    "owner": "sdcorejs-angular",
    "expected_proof": "Spec Search bar và Thiết lập: `disabled`, `hidden`, `invisible`, `required`, template, thứ tự, hàng có hoặc không, 500px, tên hai dạng, giá trị `default` đã lưu.",
    "invariant_refs": [
     "INV-002",
     "INV-003"
    ],
    "acceptance_criterion_refs": [
     "AC-019",
     "AC-020",
     "AC-021",
     "AC-023"
    ]
   },
   {
    "id": "VAL-009",
    "owner": "sdcorejs-angular",
    "expected_proof": "Unit test của hàm \"có chỗ hiện hay không\" cho mọi loại field ở hai dạng và trên điện thoại; spec đổi dạng, thu hẹp rồi mở rộng màn hình, cache, URL, bộ lọc đã lưu, tắt ô đang có giá trị: giá trị, toast và đúng một lần đọc.",
    "invariant_refs": [
     "INV-001",
     "INV-002"
    ],
    "acceptance_criterion_refs": [
     "AC-024"
    ]
   },
   {
    "id": "VAL-010",
    "owner": "sdcorejs-angular",
    "expected_proof": "Playwright đo chiều cao header ở các cấu hình của AC-025, so với 40px và 88px.",
    "invariant_refs": [
     "INV-001"
    ],
    "acceptance_criterion_refs": [
     "AC-025"
    ]
   },
   {
    "id": "VAL-011",
    "owner": "sdcorejs-angular",
    "expected_proof": "localStorage và URL do code của tag `v3.14` ghi ra, lưu làm fixture: có và không có quick search, ô `values` ở mỗi danh sách, hơn 4 ô `values`, `default` dạng Signal với hai tenant, lựa chọn hiển thị của bảng không `cacheable`, bản ghi trước 1.4 đứng một mình và đứng cạnh bản ghi 3.14, danh sách chép khi bảng đang ở Search bar và có cột bị ẩn; mở hai lần, xoá rồi mở lại; khoá cũ còn nguyên.",
    "invariant_refs": [
     "INV-001"
    ],
    "acceptance_criterion_refs": [
     "AC-026"
    ]
   },
   {
    "id": "VAL-012",
    "owner": "sdcorejs-angular",
    "expected_proof": "Spec điện thoại và card hiện có đạt sau khi đổi cấu hình; thêm điện thoại không có card, ô `values` required ở hàng đầu và không required ở bottom sheet, slot phải, `applyOn: \"search\"`, `savedFilters`.",
    "invariant_refs": [
     "INV-001",
     "INV-003"
    ],
    "acceptance_criterion_refs": [
     "AC-027"
    ]
   },
   {
    "id": "VAL-013",
    "owner": "sdcorejs-angular",
    "expected_proof": "Test của entity-picker, generic, page-list, pattern; `pattern:docs --check`; e2e showcase, gồm các màn pattern.",
    "invariant_refs": [
     "INV-001",
     "INV-003"
    ],
    "acceptance_criterion_refs": [
     "AC-028"
    ]
   },
   {
    "id": "VAL-014",
    "owner": "sdcorejs-angular",
    "expected_proof": "Full test v19 có coverage, build, `check:sync`, `test:scripts`, build và test v20 đến v22 (gồm VAL-001 để kiểm cách đếm người nghe trên từng bản Angular), lint trên dòng đổi, docs và CHANGELOG.",
    "invariant_refs": [
     "INV-001"
    ],
    "acceptance_criterion_refs": [
     "AC-029"
    ]
   },
   {
    "id": "VAL-015",
    "owner": "sdcorejs-angular",
    "expected_proof": "Người kiểm: so với canvas; trình đọc màn hình và thiết bị cảm ứng thật.",
    "invariant_refs": [
     "INV-002"
    ],
    "acceptance_criterion_refs": [
     "AC-030",
     "AC-031"
    ]
   }
  ],
  "profile_sections": {
   "frontend_architecture_ref": {
    "reference": "plan_context.frontend_architecture",
    "conformance_invariant_refs": [
     "INV-001",
     "INV-002",
     "INV-003"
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

- Hội thoại 2026-12-17: tại cổng duyệt chung cho spec revision 2 và kiến trúc, người dùng trả lời "Duyệt".
- Người dùng xem bản tóm tắt và link bản nháp; không xác nhận đã đọc toàn văn (document_review_performed: false).
- Review độc lập chỉ đọc (agent riêng) trước khi trình duyệt; kết quả ghi ở mục Review của bản nháp.
- So với bản đã trình, chỉ đổi phần dẫn chiếu: spec revision 2 đã lưu nên tài liệu trỏ tới bản đó. Nội dung quyết định không đổi.
- `approved_architecture_path` và `approved_architecture_hash` trong context là `null`; giá trị thật được điền ở handoff sau khi chụp (không tự tham chiếu trong phần được băm).

## Skill provenance

sdcorejs-architecture (self-review attempt 1 / 3; authority: explicit-user-choice)
