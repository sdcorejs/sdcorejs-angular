# Báo cáo branch `fix/core-ui-top-ten`

Sửa 10 lỗi ưu tiên tìm thấy trong đợt review UI/UX từng component (Design artifact "Core UI review"). Branch cắt từ
`origin/main` tại `7e584c66c` (#210). Cập nhật: 2026-12-19.

Mọi thay đổi chung nằm ở `versions/v19/**`, sau đó rollout sang v20/v21/v22 bằng `npm run sync`. CHANGELOG ghi ở
`## [Unreleased]` (chưa gán release suffix).

## Kiểm tra trên máy khác

```powershell
git fetch origin
git checkout fix/core-ui-top-ten
# Node 24.22.1 theo chính sách repo (các lần chạy dưới đây làm trên Node 26 local; CI là chuẩn)
npm --prefix versions/v19 ci --legacy-peer-deps
npm --prefix showcase ci --legacy-peer-deps
```

```powershell
cd versions/v19
npx ng test sdcorejs-angular --watch=false --browsers=ChromeHeadless --code-coverage
npm run build
cd ../..
npm run check:sync
npm run test:scripts
npm run pattern:docs -- --check
npm --prefix versions/v19 run check:i18n-parity
npm --prefix showcase run link:library
cd showcase
npx playwright test e2e/pattern/order.e2e.ts e2e/pattern/product.e2e.ts e2e/pattern/settings.e2e.ts e2e/components/view-tabs.e2e.ts --project=asia-bangkok --reporter=line
```

Chạy riêng một nhóm spec thì phải thêm `--include=projects/sdcorejs-angular/testing/global-test-setup.spec.ts`;
thiếu file này i18n trả chuỗi rỗng và khoảng 12 spec form báo lỗi giả.

Xem bằng mắt trong showcase (`npm --prefix showcase start`):

- `/pattern/order` → Tuỳ chỉnh hiển thị → bật "Tab trạng thái": bấm một tab, URL có `view-order-status=…`; mở chi tiết
  rồi quay lại, tải lại trang: vẫn đúng tab. Tắt tab trạng thái: param biến mất.
- Form có `sd-input-number`: Cmd/Ctrl+C/X/A/Z, Enter (submit), Esc đều chạy.
- `sd-time` trên điện thoại (DevTools mobile): gõ `0905` → `09:05`, gõ `930` rồi Enter → `09:30`.
- Modal không có `title`: có nút đóng; Esc đóng modal.
- Rời trang form có thay đổi: dialog Core (theo theme, theo ngôn ngữ) thay cho `window.confirm`.

## Thay đổi theo từng lỗi

| # | Lỗi | Sửa |
| --- | --- | --- |
| 1 | `sd-input-number` chặn phím | Chỉ kiểm ký tự in được (đếm theo code point). Phím điều khiển và phím tắt Ctrl/Cmd đi qua; AltGr vẫn bị kiểm; keydown không có `key` (autofill) bị bỏ qua. |
| 2 | Nút Copy của `sd-code-editor` submit form | `type="button"`; chữ trên nút đi qua i18n và là tên của nút; bỏ tooltip lặp lại chữ. |
| 3 | `sd-entity-picker` a11y / readonly | Tên truy cập = nhãn (hoặc `ariaLabel`) + giá trị; `label` hiện `sd-label` (chế độ xem dùng nhãn xem). Readonly giữ focus với `aria-disabled`, không mở, ẩn nút xoá. |
| 4 | Modal: không title thì không có nút đóng; Esc dính cờ nền | Header có nút đóng khi `!hideClose`. Esc đóng mặc định, tắt bằng `disableEscapeClose`. Modal tự nghe nền và Esc (Material luôn `disableClose: true`), nên Esc mà control con đã xử lý không đóng modal. |
| 5 | Bảng thiếu nhãn dòng, action của empty state không chạy | Checkbox / radio / chọn trang / nhóm / mở rộng / lệnh dòng có tên theo dòng (`mobile.rowLabel` → `rowKey` → số dòng); nút thu/mở nhóm có tên. Output mới `sdDataStateAction` (empty, lỗi local, lỗi lookup). |
| 6 | `sd-textarea` không có readonly | Input `readonly` như `sd-input`. |
| 7 | `sd-time` trên điện thoại không có phím `:` | `sdCompleteTimeDigits`: 4 chữ số điền `:` khi gõ (không khi xoá, không khi IME đang ghép); 1–3 chữ số hoàn tất khi blur hoặc Enter. |
| 8 | Toast tràn 360px; bấm action không đóng | `max-width: calc(100vw - 40px)`; action chạy một lần rồi đóng toast (kể cả giữ Enter trong lúc đóng, kể cả khi `onAction` ném lỗi). |
| 9 | Rời trang dùng `window.confirm` | Adapter mặc định dùng dialog Core: "Ở lại / Bỏ thay đổi", thêm "Lưu và rời" khi mọi watcher đang sửa có save thật (`canSave`). Esc/nền = ở lại. `sdPageFormLeaveGuard` dùng chung helper, giữ chữ của trang. API mới `SdConfirmService.withActions()`. |
| 10 | Màn order tự dựng tab trạng thái | Dùng `sd-view-tabs` (một view hệ thống mỗi trạng thái, có số đếm). Input mới `syncQueryParams` cho `sd-view-tabs`: view đang mở nằm trên URL `view-<autoId>`, mở lại từ link, giữ khi vào trang con. |

## API công khai

Thêm (tương thích ngược):

- `sd-modal`: `disableEscapeClose`.
- `sd-table`: output `sdDataStateAction`; i18n `core.component.table.select-group`, `core.component.table.toggle-group`.
- `sd-textarea`: `readonly`.
- `forms/time`: `sdCompleteTimeDigits(text, final?)`.
- `sd-view-tabs`: `syncQueryParams`.
- `SdConfirmService.withActions(message, { actions })` và type `SdConfirmAction`.
- Unsaved changes: `SdUnsavedChangesWatcher.canSave`, `SdUnsavedChangesPromptContext.canSave`; i18n
  `core.service.unsaved-changes.{title,stay,discard,save}`. Helper nội bộ `ɵsdAskUnsavedChanges` (export với tiền tố ɵ).

Breaking (đã ghi trong CHANGELOG, mục "Changed (BREAKING for consumers)"):

- Modal: Esc đóng mặc định; `disableBackdropClose` (deprecated) không còn chặn Esc; header có nút đóng khi không có title.
- Unsaved changes: adapter mặc định không còn là `window.confirm`; watcher có `save` sẽ thấy nút "Lưu và rời"
  (tắt bằng `canSave: false`); câu `core.service.unsaved-changes.message` không còn là câu hỏi.

Đổi không breaking: `sd-entity-picker` với `label` giờ hiện nhãn thấy được (mục "Changed").

Đối chiếu API: `disableEscapeClose` cùng tên/transform với `sd-window`; `syncQueryParams` của `sd-view-tabs` theo đúng
`sd-table` / `sd-tab-group` / `sd-anchor` (`<prefix>-<autoId>`, dùng chung `ɵsdQueryParamState`); `withActions` cùng
option hiển thị và cách reject `'CANCEL'` với `withInput` / `withSelect`…; `readonly` của textarea như `sd-input`;
`sdDataStateAction` theo `sdAction` của `sd-data-state`.

## Review độc lập

Hai reviewer độc lập (agent mới, chỉ đọc diff, không nhận kết luận của người sửa) chia theo vùng code. Không có blocker;
một major. Cách xử lý:

| Phát hiện | Mức | Xử lý |
| --- | --- | --- |
| "Lưu và rời" lưu cả watcher của trang khác đang sống trong `sd-tab-router-outlet` | major | **Chưa sửa kiến trúc** (xem "Còn mở"). Bỏ thay đổi vốn đã tác động mọi watcher từ trước. Đã ghi giới hạn và cách dùng `scope` trong `sd-unsaved-changes.md`. |
| `sdChange` phát hai lần khi mở link vào view khác view mặc định | minor | Sửa: lần chọn đầu ưu tiên view trên URL; spec kiểm cả danh sách `sdChange`. |
| View cá nhân trong link mất khi `storeKey` đến muộn | minor | Ghi vào doc: đặt `store`/`storeKey` từ lần render đầu. |
| Param trạng thái còn trên URL khi tắt tab | minor | Sửa trong màn order + e2e mới. |
| Esc đóng modal dù control con đã xử lý (nhánh Material tự đóng) | minor | Sửa: modal luôn tự nghe Esc/nền; spec theo hành vi thay cho spec cờ `disableClose`. |
| Prompt rời trang không đóng được bằng Esc; `withActions([])` không đóng được | minor | Sửa: `enableBackdropClose: true`; mảng rỗng reject. |
| Chữ "Thay đổi chưa lưu sẽ bị mất." / "Rời trang" cạnh "Lưu và rời" | minor | Sửa: khi có lưu, dùng câu và nhãn trung tính của service. |
| Save thất bại im lặng | minor | Ghi vào doc và CHANGELOG: `save` trả `false` hoặc ném lỗi và tự báo lỗi. |
| `event.key` undefined (autofill), emoji lọt qua | minor | Sửa + spec. |
| Action toast chạy hai lần bằng bàn phím; không đóng nếu ném lỗi | minor | Sửa + spec. |
| `sd-time` điền lại `:` khi xoá / khi IME; 1–3 số không hoàn tất khi Enter | minor | Sửa + spec. |
| Trạng thái lỗi lookup của bảng không nối `sdDataStateAction` | minor | Sửa. |
| Nhãn nhóm ra `[object Object]` / rỗng; nút thu/mở nhóm không có tên | minor | Sửa + spec, i18n mới cho nhóm. |
| Entity picker: nhãn ở chế độ xem; CHANGELOG để ở Fixed | minor | Sửa nhãn xem; chuyển sang mục "Changed". |
| Chữ Copy cứng tiếng Anh | nit | Sửa. |
| Doc lệch (rowLabel, coerce note, E14, tab-router, query-param-sync, sd-confirm Esc), CHANGELOG thiếu ý breaking, dòng trắng thừa, `actionOrder()` gọi mỗi lần CD, dấu `？` ja/zh | nit | Sửa. |
| `inline-text` không `preventDefault` Esc; `ai-chat` nghe Esc ở `document` | minor | Chưa sửa (xem "Còn mở"). |
| Dấu phân cách `', '` cứng trong tên lệnh dòng; `_rowOffset` trùng `_pageOffset`; số dòng dự phòng của cây; `aria-expanded` của nút mở rộng | nit | Chưa sửa. |

Sau khi sửa, chưa có lượt review độc lập thứ hai trên bản cuối.

## Kết quả kiểm tra (local, Node 26)

| Kiểm tra | Kết quả |
| --- | --- |
| Full suite v19 có coverage | 10897/10897, exit 0; Statements 88.37%, Branches 80.42%, Functions 87.23%, Lines 90.62% |
| `npm run build` (v19) | exit 0 |
| e2e `pattern/order` | 13/13 (có test mới: URL giữ tab qua chi tiết và tải lại; tắt tab thì bỏ param) |
| e2e `pattern/product`, `pattern/settings`, `view-tabs`, `table-filter-menus` | 29/29 |
| `npm run sync` + `npm run check:sync` | pass (v20, v21, v22 khớp v19) |
| `npm run test:scripts` | exit 0 |
| `npm run pattern:docs -- --check` | fresh |
| `check:i18n-parity` | 1753 key × 5 ngôn ngữ |
| `test:showcase-changelog` | 10 pass |
| Quét mojibake 73 file đã chạm | 0 |
| ESLint các vùng đã sửa | sạch |

Chưa chạy local: build v20/v21/v22 (CI chạy), e2e toàn bộ showcase, ảnh chụp trước/sau.
`npm run check:i18n` vẫn đỏ như trên `main` (nợ cũ ở ai-chat, pattern…), không phải cổng của branch này.

## Còn mở

- **Phạm vi prompt rời trang** (review major): service đăng ký toàn cục, prompt không có `scope` tác động mọi watcher
  đang bẩn, kể cả trang chạy nền trong `sd-tab-router-outlet`. Hướng sửa: ghi route sở hữu lúc đăng ký và để guard chỉ
  hỏi các watcher của route đang rời. Nên làm ở PR riêng vì đổi cách guard hoạt động.
- Màn mẫu `/pattern` chưa truyền `save` cho form, nên "Lưu và rời" chưa xuất hiện ở đó và chưa có e2e.
- Lưu view cá nhân ở màn order chưa làm: `sd-table.setFilter` chưa đặt được toán tử theo cột cho một `SdQuery`.
- Esc trong modal: `sd-inline-text` không biết consumer có xử lý Esc hay không nên chưa `preventDefault`; `ai-chat` nghe
  Esc ở `document`. Trong modal, Esc ở hai chỗ này vẫn đóng modal.
- Nit của bảng: dấu phân cách `', '` trong tên lệnh dòng chưa qua i18n; nút mở rộng dòng thiếu `aria-expanded`.
- `AGENTS.md` (mục E14) còn liệt kê `table-|tab-|anchor-`; chưa thêm `view-` vì đó là file luật của repo.
