# Báo cáo branch `fix/core-ui-top-ten`

Sửa 10 lỗi ưu tiên tìm thấy trong đợt review UI/UX từng component (Design artifact "Core UI review"). Branch cắt từ
`origin/main` tại `7e584c66c` (#210). Cập nhật: 2026-12-19 (commit thứ hai: phạm vi prompt rời trang + hai vòng review sau).

PR: https://github.com/sdcorejs/sdcorejs-angular/pull/211. Đã merge `main` (#207, table/query-bar) vào branch; cách gỡ
xung đột ở mục "Merge main".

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
npx playwright test e2e/pattern e2e/components/view-tabs.e2e.ts e2e/components/kanban.e2e.ts e2e/mobile-viewport.e2e.ts --project=asia-bangkok --reporter=line
```

e2e `kanban` và `view-tabs` ghi đè ảnh PNG đã commit trong `.sdcorejs/handoff/schedule-kanban` và
`.sdcorejs/handoff/issue-184`; chạy xong thì `git checkout -- .sdcorejs/handoff`.

Chạy riêng một nhóm spec thì phải thêm `--include=projects/sdcorejs-angular/testing/global-test-setup.spec.ts`;
thiếu file này i18n trả chuỗi rỗng và khoảng 12 spec form báo lỗi giả.

### Xem UI trong showcase

Showcase dùng thư viện đã build, nên build v19 trước rồi mới chạy (`prestart` tự copy `dist` vào showcase):

```powershell
npm --prefix versions/v19 run build
npm --prefix showcase start
```

Mở `http://localhost:4200` (cổng mặc định của `ng serve`), rồi thêm đường dẫn bên dưới. Lỗi console `404 docs/versions.json`
khi chạy local là bình thường: file đó chỉ có trên Pages.

Đã bấm thử ngày 2026-12-19, chạy đúng:

| Lỗi | Đường dẫn | Cách thử |
| --- | --- | --- |
| 9 | `/pattern/product/create` | Gõ vào "Tên sản phẩm", bấm ← Quay lại: dialog Core "Rời trang khi chưa lưu?" (Ở lại / Rời trang). Esc giữ trang, dữ liệu còn nguyên. |
| 10 | `/pattern/order` | "Tuỳ chỉnh hiển thị" → bấm **công tắc** "Tab trạng thái" (bấm vào chữ không bật), gợi ý ghi `sdSubheader · sd-view-tabs`. Tab có số đếm; bấm "Đang giao" → URL có `view-order-status=shipping`. |
| 7 | `/v/latest/forms/time/examples#forms-time-example-co-ban` | Gõ `0905` → `09:05`; gõ `930` rồi Enter → `09:30`. |
| 8 | `/v/latest/services/notify/examples#services-notify-example-toast-co-action` | Bấm "Toast có nút Hoàn tác" rồi bấm "Hoàn tác": toast đóng. Thu hẹp cửa sổ để xem toast không tràn. |

Có demo, chưa bấm thử:

| Lỗi | Đường dẫn | Cách thử |
| --- | --- | --- |
| 1 | `/v/latest/forms/input-number/examples#forms-input-number-example-co-ban` | Ctrl/Cmd + C, X, A, Z. |
| 2 | `/v/latest/components/code-editor/examples#components-code-editor-example-ngon-ngu-typescript` | Nút Copy; đổi sang VI thấy "Sao chép mã". |
| 3 | `/v/latest/forms/entity-picker/examples#forms-entity-picker-example-server-single-select` | Nhãn hiện ra; tên truy cập gồm nhãn và giá trị (DevTools → Accessibility). |
| 4 | `/v/latest/components/modal/examples#components-modal-example-basic-modal-footer-right` | Mở modal, Esc đóng. |
| 5 | `/v/latest/components/table/examples#components-table-example-loading-empty-error` | Nút trong trạng thái rỗng / lỗi chạy được. |
| 5 | `#components-table-example-full-demo-local`, `#components-table-example-nhom-dong`, `#components-table-example-dong-mo-rong` (cùng trang bảng) | Tên theo dòng của checkbox, nút nhóm, nút mở rộng (DevTools → Accessibility). |
| 6 | `/v/latest/forms/textarea/examples#forms-textarea-example-trang-thai` | Ô `readonly`: chọn và copy được, không sửa được. |

Không có màn demo, chỉ có spec: modal không `title` (nút đóng, tên lấy từ heading), "Lưu và rời" (form `/pattern` chưa
truyền `save`; demo unsaved-changes dùng adapter riêng của showcase), prompt chỉ hỏi tab đang mở của
`sd-tab-router-outlet` (`/demo/tab-router` chỉ có cờ "dirty" của tab, không có form), prompt dạng dialog trên modal bottom
sheet ở điện thoại.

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
| 9 | Rời trang dùng `window.confirm` | Adapter mặc định dùng dialog Core: "Ở lại / Bỏ thay đổi", thêm "Lưu và rời" khi mọi watcher đang sửa có save thật (`canSave`). Esc/nền = ở lại. `sdPageFormLeaveGuard` dùng chung helper, giữ chữ của trang. API mới `SdConfirmService.withActions()`. Với `sd-tab-router-outlet`, prompt điều hướng chỉ hỏi, lưu và bỏ thay đổi của tab đang mở; tab chạy nền giữ nguyên. |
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
  `core.service.unsaved-changes.{title,stay,discard,save}`. Nội bộ (export với tiền tố ɵ): helper `ɵsdAskUnsavedChanges`,
  token `ɵSD_UNSAVED_CHANGES_OWNER` (file `unsaved-changes.owner.ts`, không import confirm; tab-router cấp cho mỗi tab để
  service biết watcher thuộc tab nào), method `SdUnsavedChangesService.ɵconfirmClose` (dùng bởi
  `createSdUnsavedChangesCloseGuard`) và `ɵconfirmNavigation(nextState, options)` (dùng bởi `sdUnsavedChangesGuard`,
  `sdPageFormLeaveGuard`).
- `SdUnsavedChangesWindow.confirm` đánh dấu `@deprecated` (adapter mặc định không còn gọi).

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
| "Lưu và rời" lưu cả watcher của trang khác đang sống trong `sd-tab-router-outlet` | major | Sửa ở vòng hai: tab-router cấp owner cho mỗi tab; prompt điều hướng chỉ hỏi / lưu / bỏ tab đang mở. Spec service + spec tích hợp tab-router (đỏ khi tắt bản sửa). |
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

### Vòng hai

Hai reviewer độc lập mới: một soi sâu bản sửa phạm vi prompt, một rà lại toàn branch (tự đưa phát hiện trước, sau đó mới
đọc báo cáo này để bỏ mục đã biết). Không blocker; mỗi reviewer một major. Mọi bản sửa có spec, và đã kiểm spec đỏ khi tắt
bản sửa.

| Phát hiện | Mức | Xử lý |
| --- | --- | --- |
| Điện thoại: prompt (bottom sheet) đóng luôn modal bottom sheet nó đang giữ, vì Material chỉ giữ một sheet | major | Sửa: `SdConfirmService` mở dialog khi đã có sheet đang mở (kể cả `view: 'bottom-sheet'`). |
| Hai tab cùng màn (`product/1/update`, `product/2/update`) dùng chung registration cùng `id` | major (có từ trước) | Sửa: khớp registration theo cả owner. |
| Close guard (`beforeClose`) của một tab hỏi và bỏ thay đổi của mọi tab | minor | Sửa: guard tạo trong trang chỉ hỏi tab đó + watcher ngoài tab. |
| Prompt đóng đến khi prompt điều hướng đang mở dùng lại câu trả lời của nó | minor | Sửa: chỉ dùng lại khi đã hỏi đủ; không thì hỏi tiếp sau khi prompt trước cho đi. |
| Trong lúc tab lazy đang dựng, guard hỏi nhầm tab cũ | minor | Sửa: outlet ghi key tab sắp mở ngay lúc NavigationEnd. |
| Đóng tab đang mở không qua guard rời trang | minor | Ghi doc: đóng tab chỉ được `beforeClose` bảo vệ; `forceReload` không hỏi (vốn có chủ đích). |
| `sd-time`: Enter chốt IME bị coi là Enter hoàn tất | minor | Sửa + spec. |
| Modal không title, heading riêng ở `sdHeaderLeft` không thành tên | minor | Sửa + spec. |
| Chữ Copy tiếng Việt vẫn là "Copy code" | minor | Sửa: "Sao chép mã" / "Đã sao chép!". |
| `enableBackdropClose` của confirm và modal xử lý Esc khác nhau | minor | Ghi rõ trong `sd-confirm.md` và `sd-modal.md`; không đổi hành vi confirm. |
| Owner giữ outlet sau khi huỷ; doc "runs `saveAll()`"; câu CHANGELOG; `confirm?` của window; JSDoc chồng; dấu phẩy CHANGELOG | nit | Sửa. |
| Tab-router kéo theo `services/confirm` qua entry `unsaved-changes` | nit | Token owner ra file riêng không import confirm; build production tự đánh dấu pure các `new InjectionToken` cấp cao nên phần confirm bị tree-shake khi không dùng. |
| `action()` của data state trong `sd-select` / `sd-autocomplete` không chạy | minor (có từ trước) | Chưa sửa (xem "Còn mở"). |

### Vòng xác nhận

Reviewer độc lập thứ năm đọc riêng các bản sửa của vòng hai. Không blocker; một major.

| Phát hiện | Mức | Xử lý |
| --- | --- | --- |
| Điều hướng ra khỏi route chứa outlet (vd đăng xuất khỏi shell) làm mất thay đổi của tab nền mà không hỏi | major | Sửa: `sdUnsavedChangesGuard` / `sdPageFormLeaveGuard` truyền `nextState`; outlet trả lời route chủ của nó còn trong cây đích không, không còn thì prompt hỏi mọi tab. Spec tích hợp với shell lồng. |
| Marker tab sắp mở kẹt khi outlet chuyển `disabled` | minor | Sửa: marker gắn id navigation, xoá cả ở nhánh disabled. |
| Thay đổi xảy ra trong lúc dialog mở bị bỏ qua | minor | Sửa: câu trả lời cho đi thì hỏi thêm về phần đó. |
| Doc: đóng tab đang mở vẫn chạy guard; câu "close prompts cover every watcher"; "theo trang" chỉ đúng khi đăng ký lúc tạo trang | minor | Sửa doc + CHANGELOG. |
| Modal không title: chữ heading tới sau không thành tên | minor | Sửa: observer theo dõi cả `characterData`; spec. |
| Outlet lồng outlet: tab trong của tab ngoài đang nền vẫn coi là đang mở | nit | Chưa sửa (xem "Còn mở"). |
| Comment file owner nói sai về bundle; spec IME không kiểm riêng keyCode 229; `#runAll` ném đồng bộ | nit | Sửa. |

Reviewer độc lập thứ sáu đọc lại riêng các bản sửa trên. Không blocker; một major.

| Phát hiện | Mức | Xử lý |
| --- | --- | --- |
| Outlet bị gỡ bằng `@if` (layout theo đăng nhập) hay `[disabled]` vẫn được coi là còn, tab nền mất không hỏi | major | Không phát hiện được tổng quát ở guard. Ghi giới hạn trong `sd-tab-router.md`, `sd-unsaved-changes.md`, CHANGELOG: gọi `confirmLeave({ reason: 'manual' })` (hỏi mọi tab) trước khi đăng xuất / tắt outlet. |
| Route chủ khớp ở bất kỳ đâu trong cây đích, sai khi cùng Route object nằm dưới hai cha | minor | Sửa: so từng cấp `pathFromRoot` (Route config + outlet), như luật reuse mặc định. Spec `/vi/shell` → `/en/shell`. |
| Prompt hỏi thêm liệt kê lại phần đã trả lời; có thể lặp vô hạn | minor | Sửa: chỉ hỏi phần chưa hỏi, tối đa một lần. |
| Caller dùng lại prompt không được hỏi thêm phần của nó | minor | Sửa: mỗi caller tự hỏi thêm phần còn lại của nó (vẫn một dialog chung). Spec gốc kiểm "cùng instance promise" đổi sang kiểm hành vi: một dialog, cùng kết quả. |
| Outlet đã huỷ: trang chết lọt vào mọi prompt | nit | Sửa: outlet đã huỷ coi như không còn gì để hỏi. |
| Đọc watcher / owner ném lỗi làm guard ném lỗi | nit | Sửa: giữ trang lại (fail closed). |
| Nhánh disabled xoá marker của navigation mới hơn; doc "cùng id" thiếu điều kiện; CHANGELOG close guard thiếu ý | nit | Sửa. |

## Merge main

`main` có thêm #207 (hai dạng bộ lọc của `sd-table`, query bar một ô) sau khi cắt branch. Xung đột ở bốn file, mỗi file
trên cả bốn version:

| File | Cách gỡ |
| --- | --- |
| `table.component.html` | #207 bỏ `@let _quickSearch` (không còn `quickSearchOption`), branch thêm `@let _rowOffset` ngay cạnh: giữ `_rowOffset`, bỏ `_quickSearch`. |
| `CHANGELOG.md` `[Unreleased]` | Gộp theo section → component bằng script ba phía (base `7e584c66c`); dựng lại từng phía khớp nguyên văn, không mất bullet. Chỉ `Added / Table` đổi ở cả hai phía: giữ cả hai (của #207 trước). Thêm vào khối "Before upgrading" của #207 các bước cho Modal và Unsaved changes, một dòng Highlights, và các key i18n mới của branch vào mục General. |
| `pattern-source.generated.ts` | Sinh lại bằng `npm run pattern:docs` từ code đã merge. |
| `SYNC-STATUS.md` | Chỉ khác giờ; `npm run sync` ghi lại. |

v20–v22 lấy lại từ v19 bằng `npm run sync`. Màn order: #207 đổi bộ lọc trong `.ts`, branch đổi tab trạng thái; Git tự gộp,
hai phần không chạm nhau. Ba `sd-data-state` của bảng sau merge đều nối `sdDataStateAction`.

## Kết quả kiểm tra (local, Node 26)

| Kiểm tra | Kết quả |
| --- | --- |
| Full suite v19 có coverage | Sau merge: 11432/11432, exit 0; Statements 88.55%, Branches 80.90%, Functions 87.60%, Lines 90.75% (trước merge 10927/10927) |
| `npm run build` (v19) | exit 0 (sau merge) |
| e2e `pattern/**`, `view-tabs`, `kanban`, `mobile-viewport`, cùng các spec #207 sửa (`table-filter-menus`, `table-header-height`, `page-list`, `query-bar`, `forms/date-panels`, `time-zone`) | 136/136 sau merge (order có test mới: URL giữ tab qua chi tiết và tải lại; tắt tab thì bỏ param) |
| `npm run sync` + `npm run check:sync` | pass (v20, v21, v22 khớp v19) |
| `npm run test:scripts` | exit 0 |
| `npm run pattern:docs -- --check` | fresh |
| `check:i18n-parity` | 1768 key × 5 ngôn ngữ (sau merge) |
| `test:showcase-changelog` | 10 pass |
| Quét mojibake các file đã chạm | 0 |
| ESLint các vùng đã sửa | sạch |

Chưa chạy local: build v20/v21/v22 (CI chạy), e2e toàn bộ showcase, ảnh chụp trước/sau.
`npm run check:i18n` vẫn đỏ như trên `main` (nợ cũ ở ai-chat, pattern…), không phải cổng của branch này.

## Còn mở

- Watcher đăng ký ngoài injection context (vd trong `ngOnInit`) không biết thuộc tab nào nên vẫn có trong mọi prompt.
- Guard riêng gọi `confirmLeave({ reason: 'navigation' })` không biết đích nên luôn bỏ tab nền (kể cả khi đăng xuất);
  dùng guard có sẵn hoặc đặt guard trên route shell.
- `sd-tab-router-outlet` lồng trong tab của một outlet khác: tab trong của tab ngoài đang nền vẫn được coi là đang mở.
- Outlet bị gỡ bằng `@if` hay `[disabled]` (không phải bằng routing): guard không biết, tab nền không được hỏi; cách tránh
  đã ghi trong doc. `RouteReuseStrategy` tuỳ biến có thể làm phép so route chủ sai.
- Chưa có thêm vòng review sau các bản sửa của reviewer thứ sáu.
- `sd-select` / `sd-autocomplete`: nút gọi `action()` trong `sdDataStateTemplate` không chạy (cùng loại lỗi đã sửa ở
  bảng); cần output mới, để PR riêng.
- Màn mẫu `/pattern` chưa truyền `save` cho form, nên "Lưu và rời" chưa xuất hiện ở đó và chưa có e2e.
- Lưu view cá nhân ở màn order chưa làm: `sd-table.setFilter` chưa đặt được toán tử theo cột cho một `SdQuery`.
- Esc trong modal: `sd-inline-text` không biết consumer có xử lý Esc hay không nên chưa `preventDefault`; `ai-chat` nghe
  Esc ở `document`. Trong modal, Esc ở hai chỗ này vẫn đóng modal.
- Nit của bảng: dấu phân cách `', '` trong tên lệnh dòng chưa qua i18n; nút mở rộng dòng thiếu `aria-expanded`.
- `AGENTS.md` (mục E14) còn liệt kê `table-|tab-|anchor-`; chưa thêm `view-` vì đó là file luật của repo.
