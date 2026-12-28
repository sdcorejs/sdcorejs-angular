# `<sd-table>`

## Khởi tạo và lịch đọc

Table chờ snapshot cấu hình, lookup của các cột hiển thị và filter mặc định/đã lưu
hydrate xong trước khi phát **một initial read**. Giá trị từ URL được truyền qua
default hoặc `filterRegister.value.set(...)` được đưa vào request khi áp dụng;
Core không tự đọc URL. Snapshot đầu của storage chỉ khởi tạo state, không phải
một thao tác đổi filter. Cấu hình hoặc lookup đến bất đồng bộ cũng theo cùng
lifecycle; kết quả cũ không được ghi vào cấu hình/cache khi option đổi hoặc table
bị destroy.

Các thao tác tự động dùng chung một lịch đọc có thể hủy: paging/sort/cấu hình chờ
200 ms; thay đổi filter giữ tổng thời gian chờ cũ 500 + 200 ms. Thay đổi liên tiếp
thay thế lịch đang chờ. `notReload` chỉ commit giá trị; với
`filter.applyOn: 'search'`, mọi bộ lọc chờ nút Tìm kiếm. Ô `required` của `filter.search` (ví dụ tenant) còn trống thì tiếp tục chặn loader.

`onFilter` chạy đồng bộ trong bước chuẩn bị request. Nếu hook hydrate URL/saved
filter qua `setFilter()` hoặc `filterRegister.value.set(...)`, các giá trị đó
được đưa vào chính request hiện tại; không tạo một lịch đọc khác để tự hủy lần
đọc đang chạy. Cặp `setFilter()` rồi `notReload: true` vẫn render response đầu
tiên, bao gồm khi URL không có filter. Required tenant được kiểm tra lại sau
hook. Thay đổi filter sau bước chuẩn bị vẫn hủy hiệu lực response cũ như thường.

`reload()` hủy lịch tự động đang chờ và đọc lại chủ động, kể cả payload giống lần
trước. Refresh trong lúc lookup khởi tạo đang chạy chờ hydrate rồi dùng chính lần
đọc đó. Lookup của cột `values` (`option.items`) lỗi — Promise reject hoặc lỗi đồng
bộ — không chặn dữ liệu: bảng vẫn đọc, ô hiện mã thô và lỗi được `console.error`.
Cột lỗi không được ghi cache nên lần cấu hình sau thử lại lookup. Lỗi khởi tạo cấu
hình khác hiển thị error state/Retry kể cả trước khi có cấu hình, tuân theo
`hideReadError` và custom error template; `retryRead()` thực hiện hydrate lại.
Lỗi đọc paging vẫn retry đúng snapshot thất bại như bên dưới. Không cần bật
auto-cache/dedupe cho POST để bảo đảm một initial read.

Nếu gọi `reload()` trước effect khởi tạo hoặc ngay sau khi input `option` đổi,
lời gọi kết thúc an toàn và lần khởi tạo option mới sẽ tải dữ liệu. Không gọi
loader của option cũ trong khoảng chờ effect; reload đang chờ lookup cũng bị bỏ
qua khi option đổi hoặc component bị hủy.

## Trạng thái đọc server và retry

`readState()` là signal readonly `SdReadState`; `(sdReadStateChange)` phát snapshot
`TABLE` với status `idle/loading/ready/empty/error`. Chỉ `error` chứa exception
nguyên bản (`unknown`). `retryRead(): Promise<void>` đọc lại đúng loader và snapshot
filter/paging/sort thất bại, không reset trang hoặc chạy lại `onFilter`.
Request cũ không ghi đè kết quả mới, kể cả trong formatter bất đồng bộ.

Chỉ loader lỗi mới là lỗi đọc. Callback hiển thị của cột (`transform`, `htmlTemplate`,
`tooltip`, `useBadge`, `lazy-values` `views`) ném lỗi hoặc reject thì chỉ ô đó rơi về
giá trị thô (mảng nối bằng `, `, rỗng là `--`); lần đọc vẫn `ready`/`empty` và mỗi cột
log một lần cho mỗi lượt format.

Dữ liệu và lỗi không bao giờ cùng hiển thị: lần đọc hiện hành lỗi sẽ gỡ rows/total
(và tổng aggregate) của lần đọc trước rồi mới hiện `SdDataState` lỗi; retry vẫn dùng
đúng snapshot đã lỗi. Không tạo response giả `{ items: [], total: 0 }`.

Response thành công rỗng dùng empty mặc định 3 nhánh như bảng local: filter không có
kết quả, chưa chọn bộ lọc bắt buộc, hoặc chưa có dữ liệu — ảnh thay được qua
`SD_TABLE_CONFIGURATION.images`. Khi consumer khai báo `sdDataStateTemplate`, empty
đi qua template đó. Vùng empty chỉ hiện khi bảng không có dòng nào.
`hideReadError` (boolean transform, default `false`) ẩn toàn bộ vùng lỗi, bao gồm
custom template, nhưng vẫn giữ signal/output/retry. Local mode giữ luồng hiện có.

```html
<sd-table #table [option]="option" (sdReadStateChange)="readState.set($event)" (sdDataStateAction)="create()">
  <ng-template sdDataStateTemplate let-state let-retry="retry" let-action="action">
    <p>{{ state }}</p>
    <button type="button" (click)="retry()">Thử lại</button>
    <button type="button" (click)="action()">Tạo đơn hàng</button>
  </ng-template>
</sd-table>
```

`action()` trong context phát output `sdDataStateAction` của bảng (trước đây không có ai nghe nên nút không chạy).

Import directive từ `@sdcorejs/angular/components/data-state`; types từ
`@sdcorejs/angular/utilities/read-state`. Xem
[contract và migration](../../utilities/read-state/sd-read-state.md).

Bảng local lỗi (loader ném lỗi hoặc không trả mảng) hiện cùng `SdDataState` lỗi như bảng
server, cùng nhánh `sdDataStateTemplate`; nút thử lại gọi `reload()`. Toast cảnh báo
của bảng local vẫn giữ.

## Loading

Nothing covers the table while it loads: the header, inline filters, sort, the
Search bar or Query bar, the paginator and the scrollbars stay usable, and the keyboard is never
blocked. What shows depends on whether rows are on screen:

| `data-loading-view` | When | What shows |
| --- | --- | --- |
| `none` | not loading, or a read faster than `showDelay` | the rows |
| `skeleton` | `loading()` with no rows (first read, after an empty result or an error); also before the configuration is ready and while the first read of an option waits in its debounce | skeleton rows under the real header (`aria-hidden`), at once; mobile cards: up to 3 skeleton cards |
| `refresh` | `loading()` with rows for longer than `showDelay` (300 ms), then at least `minDuration` (400 ms) | the table body (`tbody`) at `--sd-table-loading-dim` and ignoring the pointer, buttons in cells included, plus a 2px progress bar under the last header row (mobile: the card list, bar at its top) |

- New rows render as soon as they arrive; only the bar and the dimming wait for `minDuration`.
  An empty or failed result ends `refresh` at once, so the empty/error region shows.
- A read that replaces another (paging, sort, filter) keeps an already visible bar or skeleton
  through the debounce between them; a debounce alone never shows the bar.
- `data-loading` and `aria-busy` are unchanged: they follow `loading()` at once, without delay.
- Skeleton rows: 5, or enough to fill a table with a fixed height (fill mode, `style.maxHeight`),
  at most `paginate.pageSize` and 20. Bar widths follow the column type and `align`.
- Desktop tree and expand buttons stay in the DOM while their children/details load, so focus
  stays on them: the tree chevron becomes a 16px spinner (`aria-busy`, `aria-disabled`); the
  expand `sd-button` shows its own loading spinner (`aria-busy` on the `sd-button`). Mobile tree
  and expand buttons show the 16px spinner and stay `disabled` while loading.

```ts
// Per table (wins field by field)
option: SdTableOption<Order> = { type: 'server', items: this.load, columns, loading: { showDelay: 500, dim: false } };

// For every table of the app
providers: [{ provide: SD_TABLE_CONFIGURATION, useValue: { loading: { skeletonRows: 8 } } }];
```

| `SdTableOptionLoading` field | Default | Notes |
| --- | --- | --- |
| `skeleton` | `true` | `false`: a read without rows waits `showDelay`, then shows only the progress bar. |
| `skeletonRows` | 5, or fill a fixed-height table | Rounded down to 1–20. Mobile cards show at most 3. |
| `showDelay` | `300` | ms before the bar and dimming show over existing rows. `0` shows them at once. |
| `minDuration` | `400` | ms the bar stays once shown. `0` hides it as soon as the read ends. |
| `dim` | `true` | `false`: progress bar only; the rows stay at full opacity and clickable. |

Negative numbers and values of the wrong type count as not set. Colours:
`--sd-table-skeleton-bg`, `--sd-table-skeleton-highlight`, `--sd-table-progress-track` and
`--sd-table-spinner` (see `assets/THEME.md`, "Table tokens"). Component CSS variable:
`--sd-table-loading-dim` (default `0.55`). Animations stop with `prefers-reduced-motion`; with
`forced-colors: active` the bars use `GrayText` and the progress bar `Canvas`/`CanvasText`/`Highlight`.

## Ngôn ngữ của bộ phân trang

Không cần chờ `I18nService.initialize()` để mở bảng. Trong lúc nạp bản dịch, các nút
chuyển trang và bộ chọn số dòng dùng nhãn mặc định của Angular Material. Khi nạp
xong hoặc đổi ngôn ngữ bằng `setLanguage(lang, { reload: false })`, cả hai kiểu
phân trang cập nhật nhãn ngay trên bảng đang mở. Tổng số dùng định dạng của
ngôn ngữ hiện tại (ví dụ `1-25/1.234` trong tiếng Việt và `1-25/1,234` trong tiếng Anh).

## Phân trang không biết tổng (`paginate.total: 'unknown'`)

Dùng cho API phân trang theo offset/limit nhưng không trả tổng số bản ghi (ví dụ
endpoint chỉ nhận `first`/`max` và trả một danh sách). Khai báo tường minh
`paginate.total: 'unknown'` trên bảng `type: 'server'`; `items()` trả
`SdTableServerHasMoreResult<T>` = `{ items, hasMore }` thay cho `{ items, total }`.
Bảng không khai báo (mặc định `'known'`) và bảng `type: 'local'` giữ nguyên hành vi cũ.

```ts
import { firstValueFrom } from 'rxjs';
import { SdTableOption, SdTableServerHasMoreResult } from '@sdcorejs/angular/components/table';

readonly option: SdTableOption<AuditEvent> = {
  type: 'server',
  rowKey: 'id',
  paginate: { total: 'unknown', pageSize: 25, pages: [25, 50, 100] },
  columns: [
    { field: 'time', type: 'datetime', title: 'Thời điểm' },
    { field: 'type', type: 'string', title: 'Sự kiện' },
  ],
  items: async (filter, paging): Promise<SdTableServerHasMoreResult<AuditEvent>> => {
    const max = paging.pageSize!;
    const first = paging.pageNumber! * max; // offset tăng theo pageSize, không theo số dòng lookahead
    // Lấy dư 1 dòng: có dòng thứ max+1 thì chắc chắn còn trang sau.
    const rows = await firstValueFrom(this.api.events({ first, max: max + 1, type: filter.search?.filters['type'] }));
    return { items: rows.slice(0, max), hasMore: rows.length > max };
  },
};
```

| | Known (mặc định) | Unknown |
| --- | --- | --- |
| Kết quả `items()` | `{ items, total }` | `{ items, hasMore: boolean }` |
| Paginator | `mat-paginator`: `1-25/1.234`, first/prev/next/last | Paginator cùng style, token và nhãn `SdTablePaginatorIntl`: page size, range thật (`26-32`), Trước/Sau; nút Trang đầu khi `showFirstLastButtons` (desktop). Không có Trang cuối, không hiện tổng |
| `table.total()` | Tổng của server | Luôn `undefined` |

**Phân chia trách nhiệm.** Consumer: map `pageNumber`/`pageSize` sang offset/limit
của API, quyết định `hasMore` (khuyến nghị lấy `pageSize + 1` dòng), giữ HTTP/auth/
nghiệp vụ trong loader. Không suy `hasMore` chỉ vì `items.length === pageSize` — một
trang đủ dòng vẫn có thể là trang cuối. Table: lịch đọc, khoá thao tác khi đang tải,
bỏ response cũ, chỉ commit trang/range khi render thành công, retry đúng request lỗi.
Table bỏ qua response cũ nhưng không abort HTTP; loader tự huỷ nếu cần.

**Trang yêu cầu và trang đang hiển thị là hai trạng thái riêng.** Request dùng trang
yêu cầu; range, STT (`index`) và nút Sau chỉ đọc trang đang hiển thị, do một lần render
thành công ghi. Vì vậy:

- Range chỉ phản ánh dòng đang hiển thị: trang 2 nhận 7 dòng với `pageSize: 25` là
  `26-32`. Không có dòng thì không có range.
- Trong lúc trang mới đang tải, dòng cũ vẫn hiển thị với range của chính nó. Trước/Sau,
  Trang đầu và page size bị khoá từ lúc lên lịch đến khi tải xong (`aria-busy="true"`);
  nút giữ focus (`disabledInteractive`) nên bấm lặp không tạo request trùng.
- Sau chỉ bật khi trang đang hiển thị đã ổn định và loader báo `hasMore: true`. Trước
  tắt ở trang đầu.
- Lỗi tải trang sau/trước hoặc lỗi đổi page size: theo luật dữ liệu/lỗi không cùng hiển
  thị, table gỡ dòng cũ và hiện `SdDataState` lỗi cùng Thử lại trong vùng bảng, phía trên
  paginator; range ẩn, không bao giờ có dòng trang 1 mang nhãn trang 2. Paginator đứng
  ở trang lỗi: Trước về trang liền trước nó, Sau khoá, page size vẫn đổi được.
  `retryRead()` gửi lại đúng filter/paging/sort đã lỗi.
- Đổi bộ lọc, từ khoá hoặc sort: về trang đầu, giữ page size. Đổi page size: về
  trang đầu với size mới. Paginator khoá ngay trong thời gian debounce nên không bấm
  được Sau của truy vấn cũ.
- `items` dài hơn `pageSize`: table cắt về `pageSize` và coi là còn trang sau. Trang rỗng
  luôn là trang cuối, kể cả khi loader báo `hasMore: true`, nên dữ liệu bị xoá giữa chừng
  không tạo vòng Sau vô hạn; Trước vẫn mở.
- Loader trả thiếu `hasMore` boolean (ví dụ vẫn trả `{ items, total }`): lần đọc lỗi
  với thông báo rõ, table không đoán.
- Trang đầu là trang duy nhất (`hasMore: false` ở trang 1): paginator ẩn như khi
  known-total có `total <= pageSize`; desktop hiện `Đang hiển thị 1-N`, không có `/tổng`.
  Đây cũng là trường hợp duy nhất `filter.hideInlineFilter: 'auto'` biết đủ số dòng để ẩn
  filter dưới cột (N ≤ 10, chưa lọc).
- Commit filter không reload (`notReload`, ví dụ `setFilter()` rồi `notReload: true`) hủy
  lần đọc filter đang chờ hoặc làm response đang tải bị bỏ: paginator quay về trang đang
  hiển thị, không bị khoá giữa hai trang; lần chuyển trang kế tiếp dùng filter đã commit.
- Bảng known-total nhận `{ items, hasMore }` không có `total` sẽ `console.warn` một lần
  (thiếu `paginate.total: 'unknown'`) và giữ hành vi cũ `total = 0`.

**Export mặc định** (không khai báo `export.items`) gọi `items()` theo chunk
`maxItemsPerRequest` cho đến khi `hasMore: false` hoặc gặp chunk rỗng; dòng lookahead của
mỗi chunk bị cắt. `export.items` trả mảng thì dừng ở chunk không đúng một trang (ngắn hơn
là trang cuối, dài hơn là nguồn không phân trang). `export.max` tính theo số dòng đã tải;
không khai báo `export.max` thì giới hạn là 1.048.575 dòng (một sheet Excel), để nguồn bỏ
qua offset và luôn báo `hasMore: true` không chạy vô hạn. Nút export không hiện phần trăm.

**Giới hạn.** Offset pagination không có snapshot ổn định: thêm/xoá dữ liệu nguồn giữa
hai lần chuyển trang có thể làm lặp hoặc sót dòng. Table không quét toàn bộ dữ liệu để
tính tổng.

**Chuyển từ paginator đặt ngoài table:** bỏ paginator ngoài cùng state offset/`hasMore`/
loading/error tự quản; thêm `paginate: { total: 'unknown', pageSize, pages }`; chuyển lời
gọi API vào `items(filter, paging)` với `first = paging.pageNumber * paging.pageSize`; dùng
`reload()`, `retryRead()`, `sdReadStateChange` và `sdDataStateTemplate` thay cho UI lỗi tự
dựng.

**Type**: Component (generic over `T`)
**Selector**: `sd-table`
**Import path**: `@sdcorejs/angular/components/table` (or barrel: `@sdcorejs/angular/components`)
**Class**: `SdTable<T = unknown>` (implements `AfterViewInit`, `OnDestroy`)
**Standalone**: yes
**Change detection**: `OnPush`

## One-line purpose

The standard list/table component of SDCoreJS — renders tabular data with paging, sorting, a search bar or a one-input query bar, inline column filters, saved filters, multi-select with bulk actions, row commands, expansion, grouping, sticky columns, drag-and-drop row reorder, **drag-to-resize columns with persistence**, Excel/CSV export, and column-config persistence. Used on virtually every list page.

## When to use

- Any list page (master data, transactions, search results)
- Both **local** mode (`type: 'local'`, full client-side data) and **server** mode (`type: 'server'`, paged + filtered + sorted server-side)
- Multi-select operations on rows (approve, delete, export, …)
- Per-row commands (edit, view detail, custom actions)
- Hierarchical / grouped views (with `option.group`) and parent-detail expansion (with `option.expand`)
- Pages that need user-customizable column visibility/order/width (config saved in storage when `option.key` is set)
- Pages that need drag-to-resize columns at runtime (set `option.config.resizable: true`; width persists into the same storage entry as the column-config dialog)

## When NOT to use

- For ≤ 5 simple cards / a small read-only list → use a regular Angular `@for` with custom layout
- For "key-value detail" display → use `<sd-view>`, not a 1-row table
- For tree-structured data with inline child rows → use `option.tree` (configurable depth via `maxDepth`)
- For master-detail panel below a row → use `option.expand` + `[sdTableExpandDef]`
- For editable spreadsheets — cell editing is not first-class; use a different grid library if heavy in-place editing is required

## The contract: `[option]` is the only required input

Everything is configured via the `SdTableOption<T>` object passed to `[option]`. The option discriminates on `type: 'local' | 'server'`.

### `SdTableOption<T>` (top-level)

| Field               | Type                                                             | Required     | Notes                                                                                                                                                                                                                                        |
| ------------------- | ---------------------------------------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`              | `'local' \| 'server'`                                            | yes          | Discriminator.                                                                                                                                                                                                                               |
| `items` (local)     | `() => T[] \| Promise<T[]>`                                      | yes (local)  | Returns the full dataset. Filtering/sorting/paging done client-side.                                                                                                                                                                         |
| `items` (server)    | `(filterReq, pagingReq) => Promise<{items: T[]; total: number}>` | yes (server) | Server fetches; both `SdTableFilterRequest` and `PagingReq` are passed. With `paginate.total: 'unknown'` it resolves `{ items, hasMore }` instead (`SdTableServerHasMoreResult<T>`).                                                       |
| `onFilter` (server) | `(filterReq, { searchValid }) => void`                           | no           | Called BEFORE each server fetch; useful to cancel / log / sync URL. `searchValid` is `false` while a `required` field of `filter.search` is empty (the read is then skipped).                                                                  |
| `columns`           | `SdTableColumn<T>[]`                                             | yes          | Column definitions (see schema below).                                                                                                                                                                                                       |
| `key`               | `string`                                                         | no           | Storage key for persisted user column-config (visibility/order/width).                                                                                                                                                                       |
| `configurationKey`  | `string`                                                         | no           | `key` of the `SD_TABLE_CONFIGURATION` entry applied to this table, laid over the portal default. See **Configurations by key**.                                                                                                              |
| `rowKey`            | `string`                                                         | no           | Field that identifies a row (dot-notation supported, e.g. `'id'` / `'user.id'`). Becomes `SdTableItem.meta.id` — the mat-table `trackBy` key, the `preserveSelection` key, the tree expand-state key and the per-row `data-autoid` suffix. See **Row identity** below. |
| `config`            | `TableOptionConfig`                                              | no           | `{ visible?, resizable?, onResize? }` — gear button, drag-to-resize, resize callback. See **Column resize** section.                                                                                                                         |
| `selector`          | `SdTableOptionSelector<T>`                                       | no           | Multi-select + bulk actions.                                                                                                                                                                                                                 |
| `expand`            | `SdTableOptionExpand<T>`                                         | no           | Per-row expansion (master-detail).                                                                                                                                                                                                           |
| `tree`              | `SdTableOptionTree<T>`                                           | no           | Tree rows — inline child rows with expand/collapse.                                                                                                                                                                                          |
| `sort`              | `{ enable?: boolean }`                                           | no           | Master switch for sortable headers. Omitted and `enable: false` create no sort control, sort focus target, `aria-sort`, or sort icon.                                                                                                                                                                        |
| `paginate`          | `SdTableOptionPaginate`                                          | no           | `{ pageSize?, pages?, showFirstLastButtons?, hidePageSize?, hidden?, total? }`. `total: 'unknown'` (server only) pages without a record count — see **Phân trang không biết tổng**.                                                         |
| `reload`            | `{ visible?, onReload? }`                                        | no           | Show the reload button and run `onReload` after refresh. When visible, the reload action stays enabled for empty results (`items.length === 0` or `total === 0`) so users can retry.                                                          |
| `loading`           | `SdTableOptionLoading`                                           | no           | `{ skeleton?, skeletonRows?, showDelay?, minDuration?, dim? }` — skeleton rows, progress bar delay and hold, dimming. Merged field by field over `SD_TABLE_CONFIGURATION.loading`. See **Loading**.                                     |
| `export`            | `SdTableOptionExportDefault \| SdTableOptionExportCustom`        | no           | Excel/CSV/Custom export config.                                                                                                                                                                                                              |
| `group`             | `{ fields: string[]; htmlTemplate: (rows) => string }`           | no           | Group rows by `fields` and render an HTML group header.                                                                                                                                                                                      |
| `filter`            | `SdTableOptionFilter`                                            | no           | `{ search?, mode?, applyOn?, savedFilters?, queryBar?, hideInlineFilter?, operatorChange?, onClearFilter?, … }`. See **Filter option**.                                                                                                       |
| `commands`          | `SdTableCommand<T>[]`                                            | no           | Per-row action buttons.                                                                                                                                                                                                                      |
| `command`           | `{ align?: 'left' \| 'right'; commands?: SdTableCommand<T>[] }`  | no           | Newer per-row commands API with alignment.                                                                                                                                                                                                   |
| `style`             | `{ shadow?, maxHeight?, minHeight?, rowCss? }`                   | no           | Shadow toggle, scroll bounds, per-row CSS.                                                                                                                                                                                                   |
| `rowReorder`        | `{ enabled?, onChange?, icon?, disabled?(row,i) }`               | no           | Drag-and-drop row reordering. Respects groups.                                                                                                                                                                                               |
| `index`             | `{ enabled?, title?, width? }`                                   | no           | Adds a leading STT (row-number) column. Default `title: '#'`, `width: '50px'`. Numbering is global across pages — `pageIndex * pageSize + i + 1`. Placed after selector/tree/command(left)/group, before data columns. Hidden on group rows. |

| `mobile` | `{ rowLabel?: (row: T) => string; template?: SdTableMobileTemplate<T> \| false }` | no | `rowLabel`: names the row in the accessible labels of row controls (desktop and phone) and in the command-bar title of mobile cards; falls back to `rowKey`, then row ordinal. `template`: card body on phones — a `TemplateRef`, or `{ data }` to build the card from row values; `false` keeps the desktop table. See [Card body](#card-body-mobiletemplate-and-autotemplate). |

### Row identity (`rowKey` → `SdTableItem.meta.id`)

See also [Mobile row cards](#mobile-row-cards-sdtablerowmobiledef) for the template and accessible row-label API.

Every row the table renders is wrapped in an `SdTableItem` whose `meta.id` is the row's identity. It is used for:

- the mat-table `trackBy` (which DOM row view is reused for which data row),
- `selector.preserveSelection` (the key of the internal selected-items map),
- the tree expand/collapse state map,
- the per-row `data-autoid` suffixes (`…-expand-<rowId>`, `…-tree-toggle-<rowId>`).

**How the id is derived:**

| `option.rowKey` | Resulting `meta.id`                                                                  | Survives a server re-fetch? |
| --------------- | ------------------------------------------------------------------------------------ | --------------------------- |
| set (e.g. `'id'`) | `String(row.id)` — readable and deterministic                                       | yes                         |
| unset           | generated `sd-row-<n>`, pinned to the row data object's **identity** (via a `WeakMap`) | no                          |

Without `rowKey`, the same data object always maps back to the same id (so local filtering, sorting, paging and tree child re-formatting all keep their ids), but a **new** object — which is what a server fetch produces — gets a new id.

> **Changed (BREAKING for consumers who relied on the old behaviour).** `meta.id` used to be a **content hash** (`Utilities.hash({ data })`). That made two rows with equal content share one id — which corrupted row-view recycling, made `flattenTree` drop the duplicate, and collided in the expand-state / preserved-selection maps. It also made *every* group header share a single id. Ids are no longer derived from content.
>
> **Migration:** add `rowKey: '<your id field>'` to `option` if you use any of:
>
> - `selector.preserveSelection` on a `type: 'server'` table (selection must survive a re-fetch),
> - `tree` on a `type: 'server'` table (expand state must survive a re-fetch),
> - per-row `data-autoid` values as E2E selectors (they must be stable across page loads).
>
> Everything else works unchanged with no option edit. A side effect of the fix: two rows with identical content are now rendered as two distinct rows (previously the second one could be swallowed by the tree flattener).

### Local sorting

When `items` supplies the full array, local sorting places `null`, `undefined` and `''` **last in both ASC and DESC**.
For `date`, `datetime` and `time`, values are compared as timestamps: valid `Date` objects, numeric epoch milliseconds (including `0`) and strings accepted by JavaScript `Date` are supported. Invalid dates are treated as empty. Bare time strings such as `'12:30'` are not parsed as clock times; supply a valid date/time value.
For `number`, numeric strings are compared numerically; `0` is a real value, distinct from empty. `NaN` and nonnumeric strings are treated as empty. Infinities retain their numeric order.
For `string`, nonempty values use case-sensitive string comparison; `0` and `false` are preserved as `'0'` and `'false'`.

Equal values and empty/invalid values retain their input row order in either direction. Sorting happens before pagination and does not mutate the supplied array. The comparator returns only `-1`, `0` or `1`; direction is applied to nonempty comparisons, without reversing the sorted array. Server sorting remains the server's responsibility. Column types and `filter: { type: 'daterange' }` keep their existing filter behavior.

### Column schema (`SdTableColumn<T>`)

A discriminated union over `type`. All variants share `SdTableColumnBase`:

| Field                             | Type                                                                                                             | Notes                                                                                                                                                                                                                                                               |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `field`                           | `NestedKeyOf<T>` (or `string` for `'children'`)                                                                  | Nested key supported (e.g. `'user.name'`), read with `getNestedValue`. A key it rejects (spaces, `*`) is read literally or dot-split, own property only; `__proto__`, `prototype` and `constructor` read as empty.                                                  |
| `type`                            | `'string' \| 'number' \| 'boolean' \| 'date' \| 'datetime' \| 'time' \| 'values' \| 'lazy-values' \| 'children'` | Determines cell renderer + filter UI + sort comparator.                                                                                                                                                                                                             |
| `title`                           | `string \| { title: string; templateRef?: TemplateRef<any> }`                                                    | Header text or templated header.                                                                                                                                                                                                                                    |
| `cell`                            | `{ templateRef?, copiable?, truncate?: { enable?, type?: 'more' \| 'tooltip' } }`                                | Custom cell renderer / copy-on-hover / truncation behavior.                                                                                                                                                                                                         |
| `width` / `minWidth` / `maxWidth` | `string`                                                                                                         | CSS sizes.                                                                                                                                                                                                                                                          |
| `hidden`                          | `boolean`                                                                                                        | Always hidden (not even in column-config).                                                                                                                                                                                                                          |
| `invisible`                       | `boolean`                                                                                                        | Hidden by default but toggleable in column-config.                                                                                                                                                                                                                  |
| `fixed`                           | `boolean`                                                                                                        | Sticky column.                                                                                                                                                                                                                                                      |
| `align`                           | `'right'`                                                                                                        | Right-align (numbers, currency).                                                                                                                                                                                                                                    |
| `htmlTemplate`                    | `(value, row) => string`                                                                                         | HTML string renderer (sanitized via `sdSafeHtml`).                                                                                                                                                                                                                  |
| `transform`                       | `(value, row, { isExport? }) => string \| Promise<string>`                                                       | Format the value (display + export).                                                                                                                                                                                                                                |
| `tooltip`                         | `(value, row) => string`                                                                                         | Hover tooltip on the cell.                                                                                                                                                                                                                                          |
| `click`                           | `(value, row) => void`                                                                                           | Cell click handler — turns cell into a link.                                                                                                                                                                                                                        |
| `sortable`                        | `boolean`                                                                                                        | Enable sort on this column (also requires `option.sort.enable`).                                                                                                                                                                                                    |
| `filter`                          | `{ disabled?, default?, onChange?, operator?, filterDef? }`                                                      | Inline column filter. `onChange(value, column, columnFilter)` fires when the committed value changes; for text/number inputs this is Enter or blur. `operator: { default?, enable?, list? }` controls the operator picker (a prefix chip inside default controls, a separate `sd-operator size="sm"` beside `filterDef` / split filters); the menu lists the operators in the order of `list`. Without `default` (column or table configuration) no operator is picked. `filterDef` is a custom `TemplateRef`. |
| `export`                          | `{ disabled?, description? }`                                                                                    | Export-specific overrides.                                                                                                                                                                                                                                          |

#### Type-specific column variants

| `type`                           | Extra fields                                                                                                                                               |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `'string'`                       | `useBadge?: (value, row) => SdBadgeData`                                                                                                                   |
| `'number'`                       | `useBadge?`, `filter?: { type?: 'split-number' }`                                                                                                          |
| `'boolean'`                      | `useBadge?`, `option?: { displayOnTrue?, displayOnFalse? }`                                                                                                |
| `'date' \| 'datetime' \| 'time'` | `useBadge?`, `filter?: { type?: 'daterange' \| 'date' \| 'split-date' }`                                                                                   |
| `'values'`                       | `option: { items: K[] \| Signal<K[]> \| () => Promise<K[]>; valueField; displayField; selection?: 'MULTIPLE' }`, `useBadge?: (value, row, items) => SdBadgeData` |
| `'lazy-values'`                  | `option: { items: SdSearch<K>; valueField; displayField; views?(values) => Promise<K[]>; selection?: 'MULTIPLE' }`                                         |
| `'children'`                     | `children: SdTableColumnNormal<T>[]` — produces a multi-row header with this group on top of its children.                                                 |

`useBadge` returns `SdBadgeData` (`@sdcorejs/angular/components/badge`): `{ title?, type?, color?, icon?, label?, tooltip? }`, rendered as a `<sd-badge>` in the cell. `type` defaults to `'round'`. `title` replaces the cell text. `label` is the left part of `type: 'pair'`. `tooltip` shows only when the column has no `tooltip`. The badge is a button (`role="button"`, focusable, hover) only when the column has `click`; otherwise it is a plain status. The cell tooltip goes to the badge's own `tooltip` input, so a badge whose text is cut still shows a single tooltip.

Desktop inline filters belong to data columns. An empty custom filter template shows a disabled placeholder aligned with the other data filters. Selection, index, commands, expansion, row reorder and filler have no filter control. Utility labels and actions stay centered in their headers.

**Grouped column headers:** `type: 'children'` uses a compact group title with a subtle background and divider above its child columns. Standalone titles are vertically centered across both title rows. Filters occupy a separate aligned sticky row; with the Search bar, `filter.hideInlineFilter` (including `'auto'`) shows or hides that row for all columns, and the Query bar never has it. No consumer CSS is required. Numeric child titles keep their configured alignment.

**Header height:** 40px without the inline filter row (Query bar, `hideInlineFilter`, `filter.disabled`), 88px with it, filters included. Grouped titles take 32px per title row. A title on two lines makes its row taller.

**Rendering convention:** status/state columns should use `useBadge` or a projected `<sd-badge>`. Do not hand-roll `.status-*`, `.pill-*`, or badge-like CSS classes for plain state display.

### Config option (`TableOptionConfig`) — gear button + column resize

```ts
export interface TableOptionConfig {
  visible?: boolean; // show the gear (column-config) button in the toolbar
  resizable?: boolean; // enable drag-to-resize on data column headers
  onResize?: (field: string, width: string, columnWidth: Record<string, string>) => void;
}
```

| Field       | Type                                  | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ----------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `visible`   | `boolean`                             | Shows the settings (⚙) button in the footer. The settings modal lets users show, hide, reorder (mouse or keyboard), rename, resize, fix and shorten columns, and pick the filter form and the fields of the Search bar; the button carries a dot while the table uses custom settings. See **Settings modal**.                                                                                                                                                                                         |
| `resizable` | `boolean`                             | When `true`, a 6px drag handle appears on the right edge of every **data** column header. Cursor switches to `col-resize` on hover; dragging updates the width live (mousemove updates inline style outside Angular zone for smoothness) and persists on mouseup. **Excluded from resize:** the special columns `sdSelection`, `sdCommand`, `sdGroup`, `sdSubInformation`, `sdReorder`, `sdIndex`, and `type: 'children'` parent header cells. |
| `onResize`  | `(field, width, columnWidth) => void` | Fires once per resize, on `mouseup`; a click on the grip that does not change the width stores nothing and does not fire. `field` = column resized, `width` = new width (e.g. `'220px'`), `columnWidth` = snapshot `Record<field, width>` of **all** data columns that currently have a width set (including ones not resized this time). Useful for syncing width state to a remote profile or analytics.                                                                                                                                     |

#### Settings modal

`sd-modal width="sm"` with two tabs, **Cột** and **Bộ lọc** (`role="tablist"`, ← → / Home / End, `-config-tab-columns` / `-config-tab-filters`), and one footer for both. It always opens on **Cột**. Without a **Bộ lọc** tab (below) there is no tab bar. Stored data, storage key and `loadConfigurationResult` are unchanged.

- **List:** one 44px row per configurable column, in display order: drag handle `⠿`, **Hiện** checkbox, then a button that opens the row. The button shows the title (the renamed one, greyed while hidden), `push_pin` when fixed, `short_text` when shortened, and the width: `120 px`, **Tự động** (no width), the value as written when it is not px (`20%`), or **Đang ẩn**. It carries `aria-expanded` / `aria-controls`; one row is open at a time.
- **Open row:** **Tiêu đề cột** (`sd-input size="sm"`, the original title as placeholder; when renamed, “Gốc: … · Khôi phục” clears the rename), **Rộng**, and the **Cố định khi cuộn ngang** / **Rút gọn nội dung dài** options: rows with the label and a description on the left and an `sd-switch` on the right. A hidden column can be opened but its details are locked; its **Hiện** checkbox never is.
- **Width:** a positive number is stored as `${n}px`, an empty field (or zero / a negative number) as `undefined` (the option width, or auto). A width in another unit (`%`, `rem`) is shown as written, without the px suffix; typing a number turns it into px. On blur and on Apply an edited width is rounded and kept within the column's px `minWidth` / `maxWidth`; a bound in another unit is ignored, and a width nobody edited is saved as it was.
- **Toolbar:** wraps in a narrow modal. A find box above eight columns (current or original title, accent- and case-insensitive; a row it filters out closes), “Hiện {shown}/{total} cột” and **Hiện tất cả** (disabled when every column is shown; on a phone it is not there then). The hint under it (`core.component.table.config.drag-hint`) names both ways to reorder; while searching, reordering is off and the hint says so (`drag-disabled-search`). On a phone the hint sits under the count and speaks of dragging only (`drag-hint-touch`), the list runs to both edges of the modal with 48px rows, and the footer buttons stay `sm`.
- **Reorder:** drag the handle (pressing the handle of the open row closes it first), or focus it and press Space / Enter to pick the row up, ↑ / ↓ to move it, Space / Enter to drop it, Escape to put the order back. Leaving the handle drops the row. While a row is held, Escape does not close the modal. A live region inside the modal reads each step (`reorder-picked`, `-moved`, `-dropped`, `-cancelled`).
- **Bộ lọc tab:** shown on desktop when the table has a filter the user can change and `filter.disabled` is off. With `filter.modeSelectable: false` it is shown only when `search.filters` has a field.
  - **Kiểu lọc:** two radio cards, **Thanh tìm kiếm** (`'search-bar'`) and **Thanh bộ lọc** (`'query-bar'`), checked from the stored choice, else `filter.mode` (`-config-mode-search-bar` / `-config-mode-query-bar`). Hidden with `filter.modeSelectable: false`. **Thanh bộ lọc** is disabled, with a note naming them, while a `required` field of `filter.search` cannot go on the Query bar (the read would be blocked with no place to fill it).
  - **Bộ lọc hiển thị:** only while **Thanh tìm kiếm** is picked: one switch row per field of `search.filters` (`-config-filter-<field>`), stored in `TableFilterConfiguration.visible`. This is the only place where users turn a field of the Search bar on or off. A `required` field is locked on (“Bắt buộc”); a `hidden` field is not listed. The Query bar always offers every field, so it has no such list.
  - Applying another filter form drops the conditions the new form cannot show, see **Switching forms**. A field turned off goes back to its default.
  - The tabs follow the APG tablist: only the selected tab has `aria-controls`, and the panel is focusable (`tabindex="0"`) for when every switch in it is locked.
- **Footer:** **Khôi phục mặc định** on the left (`type="text"`, `restart_alt`), **Bỏ qua** (outline) and **Áp dụng** (filled) on the right, all `size="sm"`, for both tabs. Apply stores the columns when they changed and, when the **Bộ lọc** tab changed, the shown fields and the filter form (a form equal to `filter.mode` is not stored, so the table keeps following the option). Restore defaults asks for confirmation (`config.confirm-reset`), removes the stored columns, puts the fields of the Search bar back to their default (shown, unless `invisible`) and clears the stored filter form. Skip drops the edits of both tabs.
  - **Reads:** stored columns, and Restore defaults, make the table load its configuration again (with the `values` lookups of newly shown columns) and read the data once, dropping a read in flight. Apply with the same columns, a value set back to its original included, reads nothing, and a read in flight still renders. The **Bộ lọc** tab reads once, and only when a condition was dropped or a field with a value was turned off.

**Settings button indicator:** the footer settings button (`-config`) shows a red dot, labelled “Đang dùng thiết lập riêng” for screen readers (`indicatorLabel`), while the table uses custom settings:

- the stored columns differ from the option in order, or from their stored original in visibility, title, width, fixed or truncate. A width dragged on the table counts (same storage entry);
- the shown fields of the Search bar differ from their default (shown, unless `invisible`);
- the stored filter form differs from `filter.mode` (while `filter.modeSelectable` is not `false`).

Columns added to or removed from the option since the settings were stored do not count, and neither does a title changed in code. Without `option.key` it follows the session storage. Restore defaults turns it off at once. Mobile shows no dot (the tools button is unchanged).

**Persistence:** When `option.key` is provided, resize writes to the same storage entry used by the column-config dialog (under the prefix `TABLE_CONFIG`). Without a key it falls back to session storage keyed by `Utilities.hash(option)`.

**Reload semantics:** Resizing does **NOT** trigger a data reload, value cache refresh, or filter re-register — it only updates the configuration signal locally and writes storage silently (via the new `SdStorage.setSilent`). Safe to use on heavy server-mode tables.

**Width clamp:** During drag, width is clamped to `[column.minWidth, column.maxWidth]`. If either is unset or not a `'NNpx'` string, defaults apply: `minWidth = 40px`, `maxWidth = ∞`. Other units (`%`, `rem`, …) are ignored by the clamp parser.

### Reserved column names (internal `matColumnDef`)

The table adds these special columns conditionally — **do not** define a data column with the same `field`:

| Name                     | When rendered                   | Position                                                    |
| ------------------------ | ------------------------------- | ----------------------------------------------------------- |
| `sdReorder`              | `rowReorder.enabled`            | very first (unshifted)                                      |
| `sdSelection`            | `selector.visible`              | left, sticky                                                |
| `sdCommand`              | `commands` / `command.commands` | left if `command.align !== 'right'`, else right (stickyEnd) |
| `sdGroup`                | `group.fields.length`           | left                                                        |
| `sdIndex`                | `index.enabled`                 | after group, before data columns (sticky)                   |
| `sdSubInformation`       | `expand` configured             | render under each row                                       |
| `sdSubInformationAction` | `expand` configured             | right (stickyEnd)                                           |

### Selector option (`SdTableOptionSelector<T>`)

| Field             | Type                                  | Notes                                                                                                                                                                                        |
| ----------------- | ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `visible`         | `boolean`                             | Show the checkbox column.                                                                                                                                                                    |
| `single`          | `boolean`                             | Radio-style single-select (default is multi-select).                                                                                                                                         |
| `actions`         | `SdTableAction<T>[]`                  | Bulk-action buttons shown when ≥ 1 row selected. Each action: `{ icon?, fontSet?, tooltip?, title?, color?, type?, hidden?, isGrouped?, click(selectedItems) }` (or grouped via `children`). |
| `message`         | `string \| (selected) => string`      | Selection summary text in the action bar.                                                                                                                                                    |
| `onSelect`        | `(rowData, selectedItems) => void`    | Row toggle callback.                                                                                                                                                                         |
| `onSelectAll`     | `(selectedItems) => void`             | Header checkbox callback.                                                                                                                                                                    |
| `disabled`        | `(rowData, selectedItems) => boolean` | Per-row disable predicate.                                                                                                                                                                   |
| `defaultSelected` | `(rowData) => boolean`                | Pre-select after each load.                                                                                                                                                                  |
| `preserveSelection` | `boolean`                           | Keep the selection across paging / filtering / sorting / reload; `selectedTableItems()` then returns every selected row including off-page ones. Matching is by `meta.id` — **set `option.rowKey`** when the table is `type: 'server'`, otherwise a re-fetch produces new row objects with new ids and the selection is not restored. See **Row identity**. |

The selection message/action toolbar is inset 8px from both horizontal table edges, including when its actions wrap on narrow screens. Its visibility, selection callbacks and clear-selection behavior are unchanged.

Header select-all operates only on visible rows that are selectable. Rows disabled by `disabled` or incompatible with the currently available `actions` are skipped. The header is checked only when every selectable visible row is selected; when no visible row is selectable, it stays unchecked. A row that is already selected remains enabled so the user can deselect it.

### Expand option (`SdTableOptionExpand<T>`)

`{ disabled?(row), onExpand?(row) => any \| Promise<any>, multiple?, always? }` — `always: true` keeps every row expanded; `multiple` allows multiple expanded simultaneously.

### Tree option (`SdTableOptionTree<T>`)

Inline child rows rendered beneath parent rows (tree table). **Discriminated union on `loadType`** — pick `'static'` (children embedded) or `'lazy'` (loaded on demand). `loadType` is required.

```typescript
// loadType: 'static' — children embedded in each row
tree?: {
  loadType: 'static';
  childrenKey?: NestedKeyOf<T> | 'children';  // default 'children'
  maxDepth?: number;                           // undefined = unlimited
  defaultExpanded?: boolean | number;          // false | true | open to depth N
  indentSize?: number;                         // default 20px per level
}

// loadType: 'lazy' — children fetched on first expand
tree?: {
  loadType: 'lazy';
  maxDepth?: number;                           // undefined = unlimited
  onExpandChildren: (row: T) => Promise<T[]>;  // required; result cached under 'children'
  hasChildren?: (row: T) => boolean;           // optional; gate the expand icon (see below)
  indentSize?: number;                         // default 20px per level
}
```

- **`static`:** each row may contain a nested array at `childrenKey`. No async call on expand.
- **`lazy`:** no `childrenKey`/`defaultExpanded` (always stores under `'children'`, can't pre-expand un-loaded branches). On expand, `onExpandChildren(row)` is called once and the result cached on the row.
  - **`hasChildren?`** — without it, **every** lazy node shows an expand icon (you can't know until you load). Provide it to gate the icon: it shows only when `hasChildren(row)` returns `true` (a `false` row is a leaf — no icon, `onExpandChildren` never called). A row that already has embedded children always shows the icon regardless.
- **Toggle placement:** there is **no separate toggle column**. The expand icon (`chevron_right` collapsed / `expand_more` expanded, light hover bg) sits in the **first column** — the `sdIndex` cell when `index.enabled` (indent + chevron + hierarchical STT), otherwise the first data column (indent + chevron + cell), indented `level * indentSize`.
- **Pagination (server):** only root rows are paginated; `total` = root count.
- **Coexist** with `expand` (master-detail). **Cannot combine** with `group`.
- **Row reorder:** only root rows (level 0) are draggable.
- **Child-level search** (`type: 'local'` + `loadType: 'static'` only): when an inline column filter is active, the table searches the **whole subtree**, not just root rows — a branch is kept if the node itself **or any descendant** matches. Matching branches are **pruned** (non-matching siblings hidden) and **auto-expanded** so the matched descendants are revealed. Clearing the filter restores the full tree at its default expand state. (Lazy trees and `type: 'server'` tables filter on the server / root only.)

Example (static):

```typescript
tree: { loadType: 'static', maxDepth: 3, defaultExpanded: 1 },
items: () => [
  { id: 1, name: 'Parent', children: [{ id: 2, name: 'Child' }] },
],
```

Example (lazy):

```typescript
tree: {
  loadType: 'lazy',
  hasChildren: row => row.type === 'Folder',   // only folders get an expand icon
  onExpandChildren: row => api.getChildren(row.id),
},
```

### Filter option (`SdTableOptionFilter`)

A table has two filter forms, picked with `filter.mode`. Both show the same values and send the same `pagingReq`:

| | `'search-bar'` (default) | `'query-bar'` |
| --- | --- | --- |
| Top of the card | fields of `search.filters`, the keyword field, the buttons | one input: conditions and the keyword are chips |
| Filters under the column titles | yes, unless `hideInlineFilter` | never; every filterable column is a condition of the input |
| Phone | its own UI, see *Filters, sort and tools on phones* | same as `'search-bar'` |

```ts
filter: {
  mode: 'search-bar',              // or 'query-bar'
  applyOn: 'commit',               // or 'search'
  savedFilters: { key: 'orders' },
  search: {
    containFields: ['code', 'customer.name'],
    placeholder: 'Mã đơn, khách hàng…',
    filters: [
      { field: 'payment', title: 'Thanh toán', type: 'values', option: { items: PAYMENTS, valueField: 'id', displayField: 'name' } },
      { field: 'deliveredAt', title: 'Ngày giao', type: 'daterange' },
      { field: 'note', title: 'Ghi chú', type: 'string', invisible: true }, // off at first; users turn it on in the settings modal
    ],
  },
}
```

| Option | Default | Effect |
| --- | --- | --- |
| `search` | — | The keyword and the fields above the table, for both forms. See **Search fields**. |
| `mode` | `'search-bar'` | The filter form. `SD_TABLE_CONFIGURATION.filter.mode` sets it for every table; the option wins. |
| `modeSelectable` | `true` | Lets the user pick the form in the settings modal. The choice is stored with the filter settings (`TableFilterConfiguration.mode`; with `filter.key` it survives reloads, without it it lasts until the table gets a new option object), wins over `mode`, turns on the dot of the settings button while it differs from `mode`, and is cleared by **Khôi phục mặc định**. `false` always uses `mode` and ignores a stored choice. `SD_TABLE_CONFIGURATION.filter.modeSelectable` sets it for every table; the option wins. |
| `applyOn` | `'commit'` | When values start to filter. See **When values apply**. `SD_TABLE_CONFIGURATION.filter.applyOn` sets it for every table; the option wins. A stand-alone `sd-query-bar` defaults to `'search'`. |
| `savedFilters` | — | `{ key }` turns on saved filters. See **Saved filters**. Read from the table option only: one shared key would mix the saved filters of every table. |
| `queryBar` | — | `{ editor?, pinned?, exclude? }` for `'query-bar'`. See **Query bar**. `SD_TABLE_CONFIGURATION.filter.queryBar` is merged under it, field by field. |
| `hideInlineFilter` | `false` | Search bar only: hides the filters under the column titles. `'auto'` hides them on a table of 10 rows or fewer. |
| `key`, `cacheable` | — | Where the values and the choices of the settings modal are kept. |
| `disabled` | `false` | No filter UI at all. |
| `operatorChange`, `onClearFilter` | — | Callbacks: the user changed the operator of a column; the user pressed “Bỏ lọc” (after every filter is back to its default). |

**Filter placement rule for generated pages:** give each field one place. A field that is a filterable column stays a column; use `search.filters` for fields that are not columns, or whose column filter is disabled on purpose. When the same field is in both, the Query bar offers only the one of `search.filters`; the column shows up as a chip only while it has a value.

#### Search fields (`filter.search`)

| Option | Type | Behavior |
| --- | --- | --- |
| `containFields` | `string[]` | Fields matched with `CONTAIN` against the keyword. |
| `equalFields` | `string[]` | Fields matched with `EQUAL` against the keyword. |
| `placeholder` | `string` | What the keyword accepts, e.g. name, complete phone number or code. Both forms use it. |
| `filters` | `SdTableSearchFilter[]` | The filter fields, joined with AND. |
| `hideTerm` | `boolean` | `true`: no keyword (`term`), only the fields. |

**Keyword.** The fields in both arrays form **one OR group**, ANDed with the other filters. Paths can refer to fields absent from `columns`. Avoid putting the same field in both arrays: the OR would also allow partial matches. Local keyword matching is case-insensitive; server case sensitivity follows the backend. Both arrays are optional: without them no condition is generated, but the applied keyword is still in `filterReq.search`:

```ts
{
  term: 'KH-001',
  filters: { tenantId: 'north' },
}
```

`items(filterReq, pagingReq)` gets this state plus the generated `pagingReq.filters`, in this order: the fields of `search.filters`, the columns, the keyword group. When calling `SdConvertToPagingReq` by hand, pass the option: `SdConvertToPagingReq(filterReq, { columns, search: option.filter?.search })`. Paging, sorting, reload and export use the **applied** values, never what is still being typed.

**Fields.** Each entry of `filters` has `field`, `title`, `type` and these options:

| Option | Effect |
| --- | --- |
| `default` | Value at the start and after “Bỏ lọc”. A value, or a `Signal` for a value the application shares between screens: the signal is read before the first request, wins over the cached value (`null` included), and the table follows it whenever it changes. With a plain `default`, the cached value wins, also when it was cleared. |
| `required` | Without a value the table does not read, and a local table shows no rows. The field is always shown; `0` and `false` are values. See **Required fields**. |
| `invisible` | Hidden at first. Users turn it on in the settings modal, which needs `config.visible: true`. Search bar only: the Query bar lists every field. Same meaning as `columns[].invisible`. |
| `hidden` | `boolean` or `Signal`. The field is gone and users cannot bring it back. Its value still filters, and `required` still applies. Same meaning as `columns[].hidden`. Permission checks stay with the application and the backend. |
| `disabled` | `boolean` or `Signal`. Shown, but read-only. |
| `defaultOperator` | Replaces the operator of the type (below). |
| `onChange` | `(value) => void`, when the user has changed the value, without waiting for Search. Not called for values from the application, the cache, a link, “Bỏ lọc” or a change of form. Not called for `custom` fields, whose template has its own events. |
| `data` | Anything the application wants to keep with the field. |

| `type` | Value | Sent in `pagingReq.filters` |
| --- | --- | --- |
| `'string'` | `string` | `CONTAIN`, or `defaultOperator`. With `defaultOperator: 'EQUAL'`, commas split the text into `IN`. |
| `'number'` | `number` | `EQUAL`, or `defaultOperator` |
| `'boolean'` | `boolean`; labels in `option.displayOnTrue` / `displayOnFalse` | `EQUAL` |
| `'date'`, `'datetime'` | `Date \| string` | needs `defaultOperator` `'GREATER_OR_EQUAL'` or `'LESS_OR_EQUAL'`; without it the field sends nothing. `date` compares whole days. |
| `'daterange'` | `{ from, to }`, either end may be empty | `GREATER_OR_EQUAL` the first day and `LESS_THAN` the day after the last one |
| `'values'`, `'lazy-values'` | one value, or an array with `option.selection: 'MULTIPLE'` | `EQUAL` (or `defaultOperator`); `IN` for an array |
| `'custom'` | anything; `filterDef` is a template with the context `{ form, filters, autoId }` that writes `filters[field]`; `autoId` is the one for this field | one value: `EQUAL`, an array: `IN` |

`option.items`, `valueField`, `displayField` and `selection` of `values` / `lazy-values` are the same as for columns; `lazy-values` takes an `SdSearch` loader.

A field users cannot change here — `hidden` or `disabled`, and likewise a column with `hidden` or `filter.disabled` — belongs to the application: it does not count as filtering, “Bỏ lọc” and saved filters leave it alone, and it is never saved.

**Shared tenant.** Inject the same application-owned store into both screens:

```ts
import { Injectable, computed, inject, signal } from '@angular/core';
import { SdTableOption } from '@sdcorejs/angular/components/table';

@Injectable({ providedIn: 'root' })
export class TenantSelection {
  readonly id = signal<string | null>('north');
  readonly canChoose = signal(true);
}

// Inside each standalone table consumer:
readonly tenant = inject(TenantSelection);
readonly tenantHidden = computed(() => !this.tenant.canChoose());
readonly option: SdTableOption<Customer> = {
  type: 'server',
  items: (filterReq, pagingReq) => this.api.search(pagingReq),
  columns: [{ field: 'name', title: 'Name', type: 'string' }],
  filter: {
    search: {
      containFields: ['name', 'email'],
      equalFields: ['phone', 'code'],
      placeholder: 'Name, email, complete phone number or code…',
      filters: [{
        field: 'tenantId', title: 'Tenant', type: 'values', required: true,
        default: this.tenant.id,
        hidden: this.tenantHidden,
        option: {
          valueField: 'id', displayField: 'name',
          items: [{ id: 'north', name: 'North' }, { id: 'south', name: 'South' }],
        },
        onChange: value => this.tenant.id.set(typeof value === 'string' ? value : null),
      }],
    },
  },
};
```

Replace `Customer` and `this.api` with application types/services. A table on screen B resolves `tenant.id()` on creation, so a tenant selected on screen A is already selected. Keeping a screen mounted also follows later changes of the signal.

**Local tables** (`type: 'local'`) filter their rows by every type except `custom`, with the condition a server table would send. A row matches when its value satisfies that condition, so:

- a row without the field never matches; a nested path (`customer.name`) is read like a column field;
- a row value that is an array never matches; use a `values` column for such data;
- dates on the row need a full date string or a `Date`: a timestamp number, or a text without a time zone that has fractions of a second, does not match;
- a boolean stored as `1` / `0` does not match a `boolean` field.

#### Search bar (`mode: 'search-bar'`)

The first row of the table card, under `[sdTableTop]`: the fields of `search.filters` in the declared order, the keyword field, the buttons, then the `sdTableSearchRightDef` template behind a 1px divider (only while a button is visible). It is one landmark, `role="search"`. Fields are 220px wide and wrap; the buttons stay on the first line. At a container width of 550px or less the fields stack at full width with the buttons under them.

The row is there while the keyword or a field is shown, or with `savedFilters`. It is absent with `filter.disabled`.

- **Keyword field:** 32px high, with the search icon, a clear button while it holds text and an ↵ hint. Typing or leaving the field does not filter; Enter does, with the trimmed text. Its clear button removes the keyword only. At a container width of 550px or less, or on a coarse pointer, it is 44px high with 16px text.
- **Fields turned off:** an `invisible` field, or one the user turned off, shows itself while its value differs from its default (set by the application, a link or a saved filter), so the table never filters by something the user cannot see. A `disabled` field the user turned off stays off: turning it off does not change its value, which belongs to the application.
- Built-in controls use `size="sm"` and `hideInlineError`. A `custom` template owns the size and the errors of its control; keep it within the 220px field.

Import **`SdTableSearchRightDefDirective`** in the consumer's standalone `imports` to add controls at the end of the row. In the Query bar they follow the input. No wrapper is rendered without the template; on a narrow container they wrap below the fields.

```html
<sd-table [option]="option" autoId="customers">
  <ng-template sdTableSearchRightDef>
    <sd-checkbox label="Only active" size="sm" [model]="onlyActive()"
      (sdChange)="applyActiveFilter($event)" />
  </ng-template>
</sd-table>
```

The checkbox belongs to the consumer and adds no condition on its own. Also import `SdCheckbox` and implement its state and handler.

#### When values apply (`filter.applyOn`)

`applyOn` covers the whole table: the fields, the keyword and the filters under the columns, with their operators.

| | `'commit'` (default) | `'search'` |
| --- | --- | --- |
| Picking a value or an operator | filters at once | waits for Search |
| Enter in a text or number field | filters | applies everything, like Search |
| Leaving a field | stores its value without a read | waits for Search |
| Reload button | reads with what is in the fields, except unconfirmed keyword text | applies everything, then reads |
| `reload()` | same as the Reload button | reads with the applied values |
| “Bỏ lọc”, picking a saved filter | one read | one read; nothing stays pending |
| Paging, sorting | applied values | applied values; what is typed keeps waiting |

- The Reload button goes back to the first page when the filters have changed since the last read. `reload()` keeps the page.
- A Search bar without a row (see above) has no place for a Search button and runs as `'commit'`. So does the phone. The Query bar always follows `applyOn`.
- `onChange` and `operatorChange` run when the user has finished a change, also while the value still waits for Search.
- A field with an input error (an invalid date, a number out of range) is not applied. With `'search'` nothing is applied while a field has an error.

#### The buttons

One block of round 32px buttons at the end of the row, the same in both forms and without an option for each button.

| | `applyOn: 'commit'` | `applyOn: 'search'` |
| --- | --- | --- |
| `savedFilters` | one button, `bookmark_border`, that opens the menu | Search (`search`), which also carries the menu |
| no `savedFilters` | “Bỏ lọc” alone: `cleaning_services` on the Search bar, ✕ inside the input of the Query bar; only while there is something to clear | Search, with “Bỏ lọc” (`close`) joined at its left while there is something to clear |

- The menu opens when the pointer rests on the button, or with ↓. On a device without hover, Search gets a small arrow (`keyboard_arrow_down`) that opens it. The menu holds “Bỏ lọc” (red), “Lưu bộ lọc hiện tại” and the saved filters; the first two are disabled while nothing is filtered.
- **Red dot:** the table is filtering — some filter, applied or not, differs from its default. `required` fields and fields of the application do not count. Screen readers hear “Đang có bộ lọc”.
- **Search turns solid** (`type="fill"`) while what is typed differs from what is applied (“Có thay đổi chưa áp dụng”). It is disabled while a `required` field is empty or a field has an error.
- **“Bỏ lọc”** puts every filter of the table back to its default, keyword, columns and operators included, reads once and calls `filter.onClearFilter`, with `applyOn: 'search'` too. A `required` field keeps its value; a field of the application is not touched. After a press focus moves to Search, else to the first field.

#### Saved filters (`filter.savedFilters`)

`savedFilters: { key }` turns on saved filters on desktop; the phone has none. One list serves both forms, so a filter saved on the Search bar can be picked on the Query bar. A saved filter holds the keyword, the fields of `search.filters` and the column filters with their operators — not the sort, the columns, the page size or the page. It works on a table that only has column filters too.

They stay in this browser, under `sd-table:savedFilters:<key>` in `localStorage`. Give each table its own `key`. Tables or browser tabs with the same `key` use one list, but an open one does not show what another saves until it is created again. Saving, deleting and Undo work on the list stored at that moment, so they do not remove each other's filters.

- **Save** asks for a name. Nothing on the table changes after a save. At most 10 filters: then the item is disabled and reads “Đã đủ 10”. A longer list from an earlier version is kept and can still be picked.
- **Picking** one fills the table, reads once from the first page, also with `applyOn: 'search'`, and calls `onChange` / `operatorChange` of the filters whose value changed. A filter that was empty when it was saved becomes empty, not its default. A `required` field keeps its value when the saved filter has none for it.
- Fields the table no longer has are ignored. A condition the current form cannot show is dropped, see **Switching forms**.
- Dates come back as `Date`. A default such as “the first day of this month” is saved as that day, not as a rule. Only single values, arrays of single values and `{ from, to }` ranges are saved; a `custom` field that holds anything else (an object, a `File`) is left out, and picking the saved filter puts it back to its default.
- **Deleting** asks nothing and offers Undo in a toast. Unreadable storage shows an error in the menu and the table keeps working; a failed write puts the list back and shows a toast.

The menu is the one of `sd-query-bar`; keyboard and `data-autoid` are in `sd-query-bar.md`, *Saved filters*. A stand-alone `sd-query-bar` keeps its own list (`[savedFiltersKey]`).

#### Query bar (`mode: 'query-bar'`)

One `sd-query-bar` at the top of the card replaces the fields, the keyword field and the filters under the columns. Every field of `search.filters` and every filterable column is a condition; text confirmed with Enter is the keyword, the last chip. How the input works (list of conditions, keys, chips) is in `sd-query-bar.md`, *The input*.

```ts
filter: {
  mode: 'query-bar',
  queryBar: { pinned: ['warehouseId'], exclude: ['internalCode'] },
  search: { containFields: ['code', 'customer.name'], placeholder: 'Mã đơn, khách hàng…', filters: [/* … */] },
}
```

| `queryBar` option | Default | Effect |
| --- | --- | --- |
| `editor` | `'inline'` | `'inline'` edits the operator and value of a chip on the bar; `'popover'` edits them in a popover. A stand-alone `sd-query-bar` defaults to `'popover'`. |
| `pinned` | — | `field`s of `search.filters` or `columns` that have a chip from the start, without a value. `required` fields always have one, listed here or not. |
| `exclude` | — | `field`s that are not offered as conditions. |

**Chips.** A `required` or pinned chip has no remove button; empty it reads `Tất cả`, or `Chọn giá trị` when it is `required`. The other conditions are added from the list, grouped “Bộ lọc” (`search.filters`) and “Cột”. Operators are limited to what the table can keep:

| Source | Bar field | Operators | Value in the table |
| --- | --- | --- | --- |
| keyword | last chip | OR over `containFields` / `equalFields` | `search.term` |
| field `string` / `number` | same type | `defaultOperator ?? CONTAIN` / `?? EQUAL` | `search.filters[field]` (`EQUAL` + commas → `IN`) |
| field `boolean` | `boolean` (`displayOnTrue/False` labels) | `EQUAL` | `true` / `false` |
| field `date` / `datetime` | same type | its `defaultOperator` | one date |
| field `daterange` | `date` | `BETWEEN`, either end may stay empty | `{ from, to }` |
| field `values` / `lazy-values` | same type | `MULTIPLE` → `IN`; else `defaultOperator ?? EQUAL` | value or array |
| column `string` / `number` | same type | `operator.list` without `BETWEEN` / `IN` / `NOT_IN` when `operator.enable`; else `operator.default ?? CONTAIN / EQUAL` | `columnFilter[field]`, `columnOperator[field]` |
| column `number` + `filter.type: 'split-number'` | `number` | `BETWEEN`, either end may stay empty | `{ from, to }` |
| column `boolean` | `boolean` | `EQUAL` | `'1'` / `'0'` |
| column `values` / `lazy-values` | same type | `MULTIPLE` → `IN`; else `operator.list` ∩ `EQUAL`, `NOT_EQUAL` (default `EQUAL`) | value or array |
| column `date` / `datetime`, `filter.type: 'date'` | `date` | `EQUAL` (whole day) | one date |
| column `date` / `datetime`, other filter types | `date` | `BETWEEN`, either end may stay empty | `{ from, to }` |

Columns whose `operator.list` holds `NULL` / `NOT_NULL` (default controls) offer them too. Column `date` / `datetime` and `daterange` fields use date-only pickers, since the request covers whole days.

**Not on the bar** (a dev-mode `console.warn` lists them once per table): `custom` fields, fields and columns with an `sdTableFilterDef` or `filter.filterDef` template, `time` columns, `hidden` fields and columns, columns with `filter.disabled`, `date` / `datetime` fields without `defaultOperator` `GREATER_OR_EQUAL` / `LESS_OR_EQUAL`, and `queryBar.exclude`. `hideInlineFilter` has no effect here. A `disabled` field, a column with the same field as one of `search.filters`, and a column the user hid in the settings have a chip only while they have a value. Children of grouped headers are offered like any other column.

**Applying.** With `applyOn: 'commit'`, a popover that closes with a change, an inline chip that is finished, removing a chip that had a value, and Enter each apply once (the 700 ms read debounce of the table). Changes from outside (`setFilter`, a signal `default`) wait while a chip is being edited and never overwrite other edits.

**Header icons.** Every leaf column that is a condition of the bar gets a 20 × 20 `button.sd-table-filter-trigger` (`filter_alt`) beside its title — after it, or before it for `align: 'right'`. It is invisible (still focusable) until the header cell is hovered or focused, or on a coarse pointer, and stays visible in `--sd-primary` while the field filters by an applied value. Clicking it opens that field's chip without sorting or resizing: with the inline editor it focuses the chip, or starts building one when the field has none; with `editor: 'popover'` it opens the chip popover (adding the chip when needed) and focus returns to the icon when the popover closes. `aria-label`: `core.component.table.filter-by` / `filtering-by` with the column title; `aria-haspopup` follows what opens: `dialog` with `editor: 'popover'` (the chip popover); with the inline editor nothing when the field has a chip (it only gets focus), else what building the chip opens: `menu` (operator menu), `listbox` (value picker) or `dialog` (date picker).

#### Required fields

While a `required` field is empty the table does not read. The empty block of the table, where the rows will be, shows the filter-required image and “Chọn Tenant để xem dữ liệu” (`core.component.query-bar.required` with the titles of every empty required field, `hidden` ones included) instead of `core.component.table.choose-filter-hint`. The status region reads the same text. Nothing is added under the row, so the table does not move when the value is chosen.

On the Search bar the keyword field is disabled meanwhile and described by that text. On the Query bar the empty chip has the error look, `aria-invalid` and the same description; once it has a value it cannot be emptied, and its operators exclude `NULL` / `NOT_NULL`.

#### Switching forms

The user switches in the settings modal, or the application changes `filter.mode`. Conditions the new form can show keep their value. A condition it cannot show goes back to its default, and one toast names what was dropped (`core.component.table.filters-dropped`), so the table never filters by something the user cannot see:

- **to the Query bar:** what is listed under *Not on the bar*;
- **to the Search bar:** columns, when `hideInlineFilter` is `true` or the column is hidden in the settings. Hiding a column in the settings while the Search bar is on does the same.

`required` fields and fields of the application keep their value. The same check runs for the cached values and a link when the table opens, and for a saved filter. `setFilter()` is not checked: the application knows what it sets.

#### Data stored by 3.14

Users keep what they had; the table reads the old form and writes only the new one.

- **Cached values and links:** values of `externalFilters` (key `e` in a link) are read into `search.filters` by `field`.
- **Fields turned on or off:** kept. Keep the field names to keep the choices.
- **Saved filters:** the list of the old query bar (`sd-query-bar:savedFilters:sd-table:<key>`) is copied once to `sd-table:savedFilters:<key>` when that list does not exist yet. The old list is not removed.
- **Filter form:** a stored `'default'` is read as `'search-bar'`.

#### Inline column filter — commit semantics

Chỉ có với Search bar. Dưới đây là `applyOn: 'commit'` (mặc định); với `applyOn: 'search'` mọi giá trị và operator dưới cột chờ nút Tìm kiếm, xem **When values apply**.

- **Enter** trên `sd-input` / `sd-input-number` → commit value vào `filterRegister` **và** trigger reload (debounce 500ms + 200ms).
- **Blur** (focus rời input) → lưu value mà **không** gọi API (`notReload: true`). Giá trị đã gõ nhưng chưa Enter không bị mất nếu user chuyển sang filter khác hoặc bấm Reload.
- **Enter rồi Tab** trong lúc lần đọc filter còn chờ → blur không có giá trị mới nên không commit lại và **không** hủy lần đọc Enter vừa lên lịch. Nếu user sửa giá trị trước khi blur, commit `notReload` mới vẫn thay thế và hủy lần đọc đang chờ như cũ.
- **Click nút Reload** hoặc gọi `reload()` → table lưu giá trị đang nhập trước khi build filter request, nên giá trị ở ô còn focus cũng được gửi lên. Với `applyOn: 'search'`, chỉ nút Reload làm vậy; `reload()` đọc bằng giá trị đã áp dụng.
- **Empty result:** khi `reload.visible` là `true`, nút Reload vẫn enabled với `items.length === 0` hoặc `total === 0`; export và paginator vẫn giữ điều kiện hiển thị hiện tại.
- **`sd-select` / `sd-date-range` / `sd-date`** vẫn dùng `(sdChange)` → commit + reload tức thì.
- **Đổi operator** (chip trong ô hoặc `sd-operator`) khi ô đã có giá trị → commit + reload tức thì; ô trống chỉ lưu operator vào `filterRegister` (notReload:true). `filter.operatorChange` vẫn được gọi trước.
- **Vị trí operator** (thiết kế đợt 2 · G): với control mặc định (`string`, `number`, `boolean`, `values`, `lazy-values`, `date`, `datetime`, `time`), operator là chip tiền tố bên trong ô — column-filter truyền `[operators]` và `[(operator)]` xuống control, không còn `<sd-operator class="mr-4">` đứng riêng. Cột có `filter.filterDef` (template custom), filter `split-number` / `split-date` (hai ô) và danh sách chỉ một operator vẫn giữ `sd-operator` riêng như cũ (control nhận một operator sẽ tự đặt nó và phát `operatorChange` lúc khởi tạo). `filter.operatorChange`, `filterChange`, `filterCommit` và thời điểm emit không đổi. Chọn `NULL` / `NOT_NULL` trong chip thì control xoá giá trị và khoá ô; `SdConvertToPagingReq` gửi `{ field, operator }` **không có `data`** (kể cả khi ô trống), bảng local giữ dòng có giá trị `null` / `undefined` (NULL) hoặc khác (NOT_NULL), và chọn hay rời khỏi hai operator này đều lọc lại ngay. Cột `filterDef` / split vẫn chỉ lọc khi có giá trị.
- **Dense controls:** custom `sdTableFilterDef` templates, editable table-cell controls, templates of `custom` fields in `filter.search`, and dashboard/table toolbar controls must use `size="sm"` where supported and `hideInlineError` on SD form components (`sd-input`, `sd-select`, `sd-autocomplete`, `sd-date`, `sd-date-range`, `sd-datetime`, `sd-input-number`, `sd-textarea`, `sd-chip`, `sd-chip-calendar`, `sd-input-color`) so inputs do not inflate row/header/toolbar height or inject inline error text into dense surfaces.

#### Grouped headers and split filters

- **Columns under a grouped header** (`type: 'children'`) filter like flat columns. `SdConvertToPagingReq`, local filtering and local sorting, `filter.default`, the cache and `SD_TABLE_CONFIGURATION.filter.operator` all work on leaf columns; the grouped header itself sends nothing. Before, only top-level `columns` were read, so a child column's filter was never sent, matched or restored. Passing `option.columns` to `SdConvertToPagingReq` by hand now includes the children too. The list of a child `values` column is loaded like a top-level one, for its cells, its filter and the export.
- **Split filters survive a reset.** Clearing the filters (`clearFilter()`, “Bỏ lọc”, `setFilter` without the field) can drop the `{ from, to }` of a `split-number` / `split-date` column from the shared `columnFilter`. The column filter now shows both ends empty and recreates `{ from, to }` when one is typed; before, change detection threw `Cannot read properties of undefined (reading 'from')`.

#### Inline column filter — local matching semantics (`type: 'local'`)

Mục này nói về lọc dưới cột; các ô của `filter.search` theo luật ở **Search fields**, *Local tables*. Client-side matching sống ở `matchesColumnFilter` (`services/table-local/table-local.util.ts`) và bám theo đúng operator mà `SdConvertToPagingReq` gửi lên server ở `type: 'server'`:

| Column `type`                      | Luật khớp                                                                                                                                                                                                                                                                            |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `'string'`                         | operator đã chọn, mặc định `CONTAIN`; hỗ trợ `NOT_CONTAIN`, `EQUAL`, `NOT_EQUAL`, `START_WITH`, `NOT_START_WITH`, `END_WITH`, `NOT_END_WITH`; không phân biệt hoa thường                                                                                                             |
| `'number'`                         | operator đã chọn, mặc định `EQUAL`; hỗ trợ `NOT_EQUAL`, `GREATER_THAN`, `GREATER_OR_EQUAL`, `LESS_THAN`, `LESS_OR_EQUAL`. Prefix `>` / `>=` / `<` / `<=` gõ trong ô thắng operator. `split-number` `{ from, to }` = khoảng đóng, thiếu một đầu thì biên đó mở. `0` là giá trị hợp lệ |
| `'boolean'`                        | `'1'`/`'true'` vs `'0'`/`'false'`                                                                                                                                                                                                                                                    |
| `'date'` / `'datetime'` / `'time'` | range `{ from, to }`, thiếu một đầu thì biên đó mở                                                                                                                                                                                                                                   |
| `'values'` / `'lazy-values'`       | chọn nhiều giá trị = **OR** (tương đương `IN`); dữ liệu hàng dạng mảng thì khớp khi **giao khác rỗng**                                                                                                                                                                               |

Operator lấy từ `columnOperator[field]` (giá trị chọn trên `sd-operator`), không có thì `column.filter.operator.default` — cùng fallback với `SdConvertToPagingReq`. Trước bản sửa này local bỏ qua operator: cột number luôn so `=`, prefix luôn ra rỗng, filter `0` bị bỏ và dòng có giá trị `0` bị ẩn khi cột đang lọc.

`'values'` / `'lazy-values'` **không** đọc `option.selection` lúc so khớp — nhánh được chọn theo hình dạng giá trị thực tế. Nhờ vậy cột `selection: 'MULTIPLE'` lọc đúng cho cả dữ liệu hàng scalar (`status: 'ACTIVE'`) và dữ liệu hàng mảng (`statuses: [{ id, name }]`), và `filter.default` dạng string trên cột MULTIPLE cũng là input hợp lệ.

#### Time zone (`ISdCoreConfiguration.timeZone`)

Khi cấu hình `timeZone`, mọi phép tính ngày của table theo múi giờ đó thay vì múi giờ trình duyệt:

- **Filter server** (`SdConvertToPagingReq`): một ngày là `[đầu ngày, đầu ngày kế tiếp)` trong zone, gửi dạng instant (`toISOString()`). Với `'Asia/Ho_Chi_Minh'`, ngày `1960/05/20` gửi `GREATER_OR_EQUAL '1960-05-19T16:00:00.000Z'` và `LESS_THAN '1960-05-20T16:00:00.000Z'`; ngày `1975/06/12` (dài 25 giờ) có biên trên `'1975-06-12T17:00:00.000Z'`. Giá trị datetime không múi giờ (`'1960/05/20 08:00:00'`) là giờ đồng hồ trong zone.
- **Filter client, sort local, aggregate MIN/MAX:** giá trị hàng không múi giờ được đọc là giờ đồng hồ trong zone; instant giữ nguyên. Cột `'time'` không có zone.
- **Ô hiển thị và export Excel:** cột `date` / `datetime` / `time` ghi giờ đồng hồ của zone (`'1960-05-19T16:00:00Z'` → `'1960/05/20'`, `'1960/05/20 00:00:00'`).
- Gọi `SdConvertToPagingReq` thủ công thì truyền `dateTime: inject(SdDateTimeService)` để có cùng biên; bỏ trống (hoặc zone `'local'`) giữ đúng payload cũ.

Không cấu hình (hoặc `'local'`) thì mọi giá trị giữ nguyên như trước. Xem [`SdDateTimeService`](../../services/date-time/sd-date-time.md).

#### Inline column filter — server payload for `split-number` (`type: 'server'`)

`SdConvertToPagingReq` gửi giá trị `{ from, to }` của cột `type: 'number'` + `filter: { type: 'split-number' }` thành một filter khoảng đóng, bỏ qua operator trên `sd-operator`. Một đầu là `undefined`, `null` hoặc `''` thì coi là trống; `0` là giá trị hợp lệ.

| Giá trị filter             | `pagingReq.filters`                                          |
| -------------------------- | ------------------------------------------------------------ |
| `{ from: 10, to: 20 }`     | `{ field, operator: 'BETWEEN', data: { from: 10, to: 20 } }` |
| `{ from: 10, to: null }`   | `{ field, operator: 'GREATER_OR_EQUAL', data: 10 }`          |
| `{ from: null, to: 20 }`   | `{ field, operator: 'LESS_OR_EQUAL', data: 20 }`             |
| `{ from: null, to: null }` | không gửi filter                                             |

Release `3.1` trở về trước gửi `{ field, operator: 'EQUAL', data: { from, to } }` (hoặc operator đã chọn kèm object), kể cả khi hai đầu đều trống. Backend nhận cột này phải hỗ trợ `BETWEEN` với `data: { from, to }`, `GREATER_OR_EQUAL` và `LESS_OR_EQUAL`.

### Commands (`SdTableCommandNormal<T>`)

`{ color?, icon?: string \| (row)=>string, fontSet?, title?: string \| (row)=>string, disabled?: boolean \| (row)=>boolean, hidden?: boolean \| (row)=>boolean \| Promise<boolean>, click(row), htmlTemplate?(row)=>string }`. Group via `{ ... children: SdTableCommandNormal<T>[] }`.

Command icons default to Material Symbols Outlined (`material-icons-outlined`). Child command menu items use the same default unless `child.fontSet` is provided. Use icon + title for child commands so menu rows align consistently.

Desktop command `children`, selection action `children` and the selection toolbar More menu use a compact CDK overlay menu: white background, 8px corners, 36px minimum rows, 18px icons and a 4px gap from the trigger. Touch/narrow-screen menu rows remain at least 44px. Menus escape clipped table cells, support arrow-key/typeahead navigation and restore trigger focus on Escape or selection. Existing child visibility, disabled state, custom HTML and callbacks remain supported; no consumer configuration changes are required.

Desktop row commands keep their touch targets within each 24px button so adjacent actions and menu triggers remain independently clickable. Mobile action controls retain their existing sizing.

Disabled desktop row-command icons inherit the button's disabled color from the Material theme, making them visibly muted instead of retaining the active icon color. Disabled child menu items are muted and cannot be activated.

```ts
command: {
  align: 'right',
  commands: [
    { icon: 'visibility', title: 'View', click: row => this.onView(row) },
    { icon: 'edit', title: 'Edit', color: 'primary', click: row => this.onEdit(row) },
    {
      icon: 'more_vert',
      title: 'More',
      children: [
        { icon: 'content_copy', title: 'Duplicate', click: row => this.onDuplicate(row) },
        { icon: 'delete', title: 'Delete', color: 'error', click: row => this.onDelete(row) },
      ],
    },
  ],
}
```

### Switches in cells

Switches (`sd-switch`) rendered within the table use the compact `sm` appearance (36×20px track), including projected consumer cell templates and mobile cards. This table styling takes precedence over the switch size; switches outside the table still default to `md`.

## Inputs (the host element)

| Name     | Type                          | Default     | Notes                                                                 |
| -------- | ----------------------------- | ----------- | --------------------------------------------------------------------- |
| `autoId` | `string \| null \| undefined` | `undefined` | Generates `data-autoId="components-table-<value>"` for E2E selectors. |
| `option` | `SdTableOption<T>` (REQUIRED) | —           | The whole table configuration (see schema above).                     |
| `hideReadError` | `boolean` | `false` | Hides the integrated error region (see "Trạng thái đọc server và retry"). |
| `syncQueryParams` | `boolean` | `false` | `booleanAttribute` transform. Writes filters, sort and page to the query param `table-<autoId>` and reads them back when the link is opened. Needs `autoId`. See [URL state](#url-state-syncqueryparams). |

## URL state (`syncQueryParams`)

```html
<!-- /customers?table-customers=%7B%22c%22%3A%7B%22name%22%3A%22An%22%7D%2C%22s%22%3A%5B%22createdAt%22%2C%22desc%22%5D%2C%22p%22%3A2%7D -->
<sd-table autoId="customers" syncQueryParams [option]="option"></sd-table>
```

A copied link opens the table with the same filters, sort and page.

- **Param name:** `table-<autoId>` — the `autoId` you pass, not the prefixed `data-autoId`. Without `autoId` nothing is synced and a warning is logged once. Two tables on one page need two `autoId`s.
- **Value:** compact JSON with only what differs from the default state; at the default the param is removed.

  | Key | Content |
  | --- | --- |
  | `q` | `filter.search`: `t` keyword, `f` values of the fields (`null` = cleared a field that has a default) |
  | `c` | filters under the columns, by field |
  | `o` | column operators that differ from the default operator |
  | `s` | `[field, "asc" \| "desc"]` |
  | `p` | page, 1-based |
  | `z` | page size (only values in `paginate.pages`) |

  A `Date` value is written as ISO text and read back as a `Date`. Links made by 3.14 still open: their `e` (external filters) is read into the fields of `filter.search`.
- **Opening a link:** the URL wins over the cached filters (`filter.key` / `cacheable`) and goes into the first read — the table reads once. Without the param the table starts as before (cache included) and then writes its state if it is not the default, so the URL is right from the start.
- **Changes:** every filter, sort, page or page-size change updates the URL with `replaceUrl` (no history entry per change); writes from several components in one turn go out as one navigation, and other query params and the fragment are kept.
- **Param changed from outside** (another link, the back button): the table applies it and reads once. **Param removed** (a menu link to the same page without a query): the table keeps its state and writes the param again. A malformed value, an unknown field, a column whose filter is `disabled` (or every filter when `filter.disabled`), an operator outside the column's `filter.operator.list` and a page size outside `paginate.pages` are ignored — the URL is untrusted input, so a link can only set what the user could set on screen. A condition the current filter form cannot show is dropped with a toast, see **Switching forms**.
- **`paginate.total: 'unknown'`:** only the page size is restored; the page starts at 1 (without a total the table cannot know that page N exists).
- **Not in the URL:** column setup (visible columns, order, widths), filter mode, selection, expanded rows.
- **Inside `sd-tab-router-outlet`:** the same path with another query is the same tab, so writing the param never opens a new router tab, and a table in a background tab does not write over the URL of the open one.
- No effect without Angular routes (`provideRouter`). Long filter values make long URLs — keep it for list screens whose state is worth sharing.

### Link tới danh sách có bộ lọc

Use `sdTableQueryParams` to link to a table with a filter applied on its first read. Pass the destination's `autoId` and enable `syncQueryParams` on that table.

```ts
import { sdTableQueryParams } from '@sdcorejs/angular/components/table';

readonly orderParams = sdTableQueryParams('orders', {
  columnFilter: { customerId: 'C-102' },
  sort: { field: 'createdAt', direction: 'desc' },
});
```

```html
<a routerLink="/orders" [queryParams]="orderParams">View customer orders</a>
```

The helper also accepts `search: { term?, filters? }` (the keyword and the fields of `filter.search`), `columnOperator` and `pageSize`. Both filter forms use the same URL format. Empty values are omitted. The destination validates fields, operators and page size against its own options.

## Outputs

| Name                | Payload       | Fires when                                                                                                                        |
| ------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `sdReadStateChange` | `SdReadState` | The read state of a server table changes (loading, ready, empty, error).                                                          |
| `sdDataStateAction` | `void`        | A custom `sdDataStateTemplate` calls its `action()` context function, e.g. a "Create order" button in the empty state.            |

Other callbacks live inside the `option` object (`onSelect`, `onReload`, `commands[].click`, `expand.onExpand`, `rowReorder.onChange`, `selector.actions[].click`, …). Use a `@ViewChild(SdTable)` ref for imperative API.

## Row accessible names

Desktop row controls are named after the row, from `mobile.rowLabel`, then the `rowKey` value, then "Row {n}" (i18n `core.component.table.mobile.row`; `n` counts data rows across pages, not group headings), the same label the phone cards use:

- the select-all checkbox reads `core.component.table.mobile.select-page` ("Select this page");
- each row checkbox or radio reads `core.component.table.mobile.select-row` ("Select ĐH-1024"); a group checkbox uses the group values as the row;
- the expand button has the tooltip and name `core.component.table.mobile.expand-row` ("Toggle details for ĐH-1024");
- an icon row command reads "{title}, {row}" ("Edit, ĐH-1024"). A command with `children` keeps its title as its name.

Set `mobile.rowLabel` (or `rowKey`) on tables with selection, expansion or row commands so these names say which record they act on.

## Public API (via template ref)

```ts
@ViewChild(SdTable) tableRef!: SdTable<MyEntity>;
```

- `tableRef.reload(force = true, scrollTop = true)` — re-fetch (server) or re-filter (local)
- `tableRef.reloadFirstPage()` — read the first page again with the current filters and sort. Call it when a condition outside the table changes (status tabs, score cards): `reload()` keeps the current page.
- `tableRef.dataItems: T[]` — current rendered rows (data only)
- `tableRef.selectedItems: T[]` — current selection
- `tableRef.clearFilter()` — puts every filter back to its default, `required` fields included; the keyword becomes empty and signal defaults are read again. Unlike the “Bỏ lọc” button it does not call `filter.onClearFilter`.
- `tableRef.setFilter({ columnFilter?, search? })` — set filter values from code and read once, whatever `applyOn` is. What you pass replaces the typed and the applied values. Omitting `columnFilter` clears the column filters; omitting `search`, or its `term` / `filters`, keeps that part. `search.filters` is the whole set: a field you leave out becomes empty. Values typed but not applied yet stay pending. Before the table is ready the call does nothing.
- `tableRef.exportExcel(columns?)` / `exportCSV(columns?)` / `exportCustom()` — trigger export
- `tableRef.onClearSelection(items?)` — clear selected rows (defaults to all)
- `tableRef.detectChanges()` — force CD

## Column aggregate — tổng và subtotal độc lập với footer

Khai báo `aggregate` trên ít nhất một **leaf column đang hiển thị** để tự hiện hàng
tổng ngay phía trên footer. Không cần khai báo `option.aggregate` cho trường hợp
thông thường. Footer `sdTableFooterDef` vẫn nhận `{ items: SdTableItem<T>[], column }`;
aggregate nhận **raw `T`**, không có wrapper, group header hay summary row.
Paginator giữ nguyên vị trí và số bản ghi. Aggregate không tham gia selection,
row click, command, drag/drop, sort hoặc export dữ liệu nghiệp vụ.

```ts
const option: SdTableOption<Order> = {
  type: 'local', items: () => orders,
  columns: [
    { field: 'name', title: 'Tên', type: 'string', aggregate: 'COUNT' },
    { field: 'amount', title: 'Số tiền', type: 'number', aggregate: 'SUM' },
    { field: 'active', title: 'Active', type: 'boolean', aggregate: 'COUNT' },
    { field: 'date', title: 'Ngày đầu tiên', type: 'date', aggregate: 'MIN' },
    { field: 'updated', title: 'Cập nhật cuối', type: 'datetime', aggregate: 'MAX' },
  ],
};
```

### Built-in, COUNT và dữ liệu rỗng

| Loại cột | Built-in hợp lệ |
| --- | --- |
| `number` | `SUM`, `AVERAGE`, `COUNT`, `MIN`, `MAX` |
| `date`, `datetime` | `COUNT`, `MIN`, `MAX` |
| `string`, `boolean`, `time`, `values`, `lazy-values` | `COUNT` |

Mọi data column đều dùng được callback hoặc template. Cột cha `type: 'children'`
chỉ nhóm header; cấu hình aggregate trên từng con. Selection/STT/command/filler
không nhận aggregate và luôn để trống. TypeScript từ chối built-in sai loại cột,
`time` với MIN/MAX, callback async và object `{}` rỗng. Runtime cũng kiểm tra
phép tính; cấu hình sai/callback ném lỗi được báo qua `console.error`, cell hiển
thị placeholder `--`, `isComplete=false`, không che lỗi bằng số 0.

`COUNT` đếm **số dòng có raw field được xem là có giá trị**, độc lập với type,
label lookup, HTML, `column.transform` hay format:

- Bỏ qua `null`, `undefined`, chuỗi rỗng/whitespace, `[]`, `NaN`, `Infinity`,
  `-Infinity`, `Invalid Date`.
- Vẫn đếm `0`, `false`, `{}`, `[null]`, mảng không rỗng và chuỗi không rỗng.
  Mỗi dòng tối đa một lần, không đếm phần tử mảng hoặc duyệt sâu.
- `values`/`lazy-values` đếm raw key/mảng key, không chờ label để quyết định có giá trị.
- `aggregate: items => items.length` đếm tất cả bản ghi trong scope; khác COUNT.

Ví dụ raw values `[null, undefined, '', '  ', [], 0, false, {}, [null]]`:
COUNT = **4**, `items.length` = **9**. Chuỗi `'invalid date'` vẫn được COUNT đếm;
COUNT không parse ngày hay kiểm tra nghiệp vụ theo type.

SUM/AVERAGE/MIN/MAX number dùng number hữu hạn hoặc numeric string được
`NumberUtilities.isNumber`/number formatter hiện có chấp nhận. Loại boolean,
chuỗi trống và chuỗi locale như `'1.200.000 đ'`; không tự parse tiền tệ.
AVERAGE chia cho **số number hợp lệ**, không lấy COUNT làm mẫu số.
MIN/MAX date/datetime nhận `Date`, epoch milliseconds hoặc date string mà native
`Date` parse được, cùng semantics với local sort. ISO kèm timezone so sánh theo
instant; hiển thị theo date/datetime formatter hiện có của ứng dụng. Không thêm
parser cho ngày địa phương hoặc so sánh chuỗi đã format.

Sau khi tải thành công tập hợp rỗng: SUM/COUNT = `0`; AVERAGE/MIN/MAX = `null`.
Renderer dùng `SdFormatNumberPipe`, `SdFormatDatePipe` hoặc `SdFormatDatetimePipe`;
COUNT luôn là số nguyên. `null`/`undefined` hiển thị `--` theo convention table.
Callback trả string được escape thành text. Không gọi `column.transform` với
row giả; custom HTML phải đi qua `templateRef`.

### Callback và TemplateRef có typed context

`column.aggregate` nhận một trong các dạng sau:

```ts
aggregate: 'SUM'
aggregate: (items, context) => `${context.scope}: ${items.length} bản ghi`
aggregate: { calculate: items => items.filter(item => item.active).length }
aggregate: { templateRef: summaryTemplate }
aggregate: { calculate: 'SUM', templateRef: summaryTemplate }
aggregate: { calculate: items => items.length, templateRef: summaryTemplate }
```

Callback đồng bộ, thuần, không mutate array/data hoặc gọi API. Result public là
`string | number | boolean | Date | null | undefined`; Promise/Observable không
được hỗ trợ. `calculate` quyết định giá trị, `templateRef` quyết định cách render.
Template-only có `value=undefined`; dùng `items` và context để hiển thị.

| Context | Ý nghĩa |
| --- | --- |
| `column` | Leaf data column đang tính |
| `kind` | `'total'`, `'group'`, `'tree'` |
| `scope` | Scope yêu cầu `'page'` hoặc `'filtered'` |
| `group` | Khi subtotal nhóm: `{ key, values }`, values là raw group fields |
| `parent` | Khi subtotal nhánh: raw parent, không nằm trong subtotal items |
| `isComplete` | Đầy đủ trong scope/node set yêu cầu, không phải toàn database |
| `$implicit`, `items` | Chỉ trên template: cùng readonly raw item array |
| `value` | Chỉ trên template: kết quả calculate, hoặc undefined |

Imports public từ `@sdcorejs/angular/components/table`:
`SdTableAggregateOperation`, `SdTableAggregateResult`, `SdTableAggregateCallback`,
`SdTableAggregateContext`, `SdTableAggregateTemplateContext<T, R>`,
`SdTableAggregateGroup`, `SdTableAggregateDefinition`, `SdTableColumnAggregate`,
`SdTableOptionAggregate`.

Ví dụ standalone hoàn chỉnh; static query được resolve trước `ngOnInit`, tránh
đọc `viewChild.required()` trước khi template sẵn sàng:

```ts
import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import {
  SdTable, SdTableOption, SdTableAggregateTemplateContext, SdMaterialFooterDefDirective,
} from '@sdcorejs/angular/components/table';

interface Order { name: string; amount: number | null; }

@Component({
  selector: 'app-order-totals',
  imports: [SdTable, DecimalPipe, SdMaterialFooterDefDirective],
  template: `
    <ng-template #summary let-items let-value="value" let-kind="kind" let-isComplete="isComplete">
      @if (isComplete) {
        <strong>{{ value | number:'1.0-2' }}</strong>
        <small>{{ kind }} · {{ items.length }} bản ghi</small>
      } @else { <span>Chưa đủ dữ liệu</span> }
    </ng-template>
    @if (option) {
      <sd-table [option]="option">
        <ng-template sdTableFooterDef="amount" let-items="items">
          Footer riêng: {{ items.length }} dòng trên trang
        </ng-template>
      </sd-table>
    }
  `,
})
export class OrderTotals implements OnInit {
  @ViewChild('summary', { static: true }) summary!: TemplateRef<SdTableAggregateTemplateContext<Order, number | null>>;
  option?: SdTableOption<Order>;
  ngOnInit(): void {
    this.option = {
      type: 'local', items: () => [{ name: 'A', amount: 40 }, { name: 'B', amount: 60 }],
      aggregate: { scope: 'filtered' },
      columns: [
        { field: 'name', title: 'Tên', type: 'string', aggregate: (items, ctx) =>
          ctx.kind === 'group' ? 'Tổng nhóm' : ctx.scope === 'page' ? 'Tổng trang' : 'Tổng sau lọc' },
        { field: 'amount', title: 'Số tiền', type: 'number',
          aggregate: { calculate: 'SUM', templateRef: this.summary } },
      ],
    };
  }
}
```

Để dùng template-only, bỏ `calculate` và đổi nội dung template sang hiển thị
`items/context`; `value` sẽ undefined. Table không tự chèn label vào cell đã có
aggregate. Callback ở cột `name` trong ví dụ trên minh họa label do consumer chọn.

### Scope, grouping, tree và dữ liệu chưa đầy đủ

```ts
aggregate: {
  scope: 'page',       // default; hoặc 'filtered' cho local
  group: false,        // default; true để thêm subtotal nhóm
  tree: {
    items: 'leaves',   // default; hoặc 'roots', 'all'
    subtotal: false,   // default; true để thêm subtotal nhánh
  },
}
```

- `page`: raw rows thuộc trang hiện tại sau filter/sort/pagination. Không lấy
  selected rows hoặc DOM viewport làm nguồn tính.
- `filtered`: toàn bộ kết quả local sau filter, trước pagination. Ví dụ 50 bản
  ghi khớp, pageSize 10: page có tối đa 10 giá trị, filtered tối đa 50.
- Server: trang tải xong có thể complete với scope page. Không lấy pagination
  `total` làm COUNT, không tự tải thêm trang. Server filtered báo diagnostic và
  `isComplete=false`; built-in trả undefined, **không fallback thành page**.
  Callback/template nhận phần dữ liệu sẵn có và cờ incomplete. Chưa có contract
  backend aggregate trong API này.
- Loading ẩn snapshot cũ; lỗi hoặc required filter chưa hợp lệ không trở thành
  tổng 0 của một dataset rỗng thành công. `isComplete` mô tả dữ liệu trong scope.
- `group:true` thêm subtotal cuối nội dung nhóm đang mở. Thu gọn ẩn subtotal
  của nhóm, không đổi grand total hay tính lại callback. Nhóm theo nhiều fields
  hiện là **combined bucket**, không phải nested row groups. Group AVERAGE và
  grand AVERAGE luôn tính từ raw items, không average-of-averages.
- Grouped headers hiện hỗ trợ một cấp `children`. Chỉ leaf đang hiển thị tham
  gia aggregate, theo thứ tự/visibility của grid. Parent không có merged summary.
  Hidden/invisible child bị loại khỏi cả header/body/aggregate; sticky child
  đồng bộ với body. Không mở rộng thêm nested header/group capability.
- `option.aggregate.tree` không bật tree mode. Khi có `option.tree`, tree ưu
  tiên hơn row grouping theo hành vi table hiện tại.

| `tree.items` | Grand total | Subtotal nhánh |
| --- | --- | --- |
| `roots` | Các root thuộc scope | Các con trực tiếp của parent |
| `leaves` | Các leaf đã xác định | Leaf bên dưới parent |
| `all` | Mọi node, gồm cha và con | Mọi descendant, loại parent |

Cha 100, hai con 40 và 60: grand roots=100, leaves=100, all=200. Shared descendants
được tính một lần trong từng phép tính; không cộng lại subtotal vào tổng. Collapse
hoặc `maxDepth` hiển thị không loại raw node đã có. Static tree filter giữ/prune
nhánh theo pipeline hiện có; parent đã biết có children không trở thành leaf chỉ
vì các con bị filter ẩn.

Lazy node chưa tải children và chưa được xác định là leaf không được tính như
leaf. Thiếu descendants cần dùng khiến leaves/all incomplete; roots vẫn complete
nếu các root cần tính đã có. Subtotal roots cần children trực tiếp đã tải.
Built-in incomplete trả undefined và placeholder; callback/template có thể ghi
“Chưa đủ dữ liệu”. Mở nhánh tải children (kể cả kết quả rỗng) cập nhật snapshot;
aggregate không tự gọi loader.

### Lifecycle, sticky và mobile

Kết quả, text và context được tính một lần theo data/config lifecycle. Filter,
paging, `reload()`, đổi option/cấu hình và lazy load cập nhật aggregate. Sau khi
sửa data tại chỗ, gọi API hiện có `table.detectChanges()` để invalidation; dùng
`reload(false)` để áp lại filter/pagination hoặc `reload()` để tải nguồn mới.
Chỉ resize/reposition, selection, collapse/expand dữ liệu đã có hoặc một lần
Angular change detection không chạy lại reducer/callback.

Aggregate và footer là hai Material footer rows hợp lệ, tổng đứng trước footer.
Sticky offset đo theo chiều cao thực tế, có theo dõi thay đổi kích thước template
nhiều dòng. Mobile card mode dùng cùng snapshot cho vùng tổng và subtotal; không
có engine tính riêng. Table hiện không có virtual-scroll viewport; aggregate
không phụ thuộc số DOM rows đang render.

Showcase **Column aggregate** có bộ dữ liệu với `null`, `undefined`, `''`, `[]`,
`0`, `false`, lựa chọn numeric operation và page/filtered, COUNT string/boolean/
array, date MIN/datetime MAX, callback, template-only, built-in + template,
footer cùng tổng, grouped headers, nhóm dòng, static tree và lazy caveat.

## Row height and fill mode

A one-line row is 36px high (`--mat-table-row-item-container-height: 36px` on the host; Material's default is 52px). Rows with longer text, buttons or other taller content grow.

Every data cell has 6px of vertical padding, so the text of a cell with two or more lines keeps away from the row lines and from the next row. 20px of text plus the padding still fits in 36px, so one-line rows keep their height. A cell whose content is taller than 24px (a 32px button, a stacked template) makes its row taller by the padding. Set `--sd-table-cell-padding-block` on the table or on a parent to change it:

```css
sd-table.compact {
  --sd-table-cell-padding-block: 0px;
}
```

The cards on a phone, group rows, skeleton rows and the command and selection columns do not use this padding.

Inside `sd-page-list`, the main table runs in **fill mode**: the page list provides `SD_TABLE_LAYOUT` (`@sdcorejs/angular/components/table`) and names the table, or a wrapper around it, as its fill target. The host then gets the class `sd-table--fill` and:

- takes the height left in its flex column (`flex: 1 1 0`) instead of `height: 100%`;
- keeps the data area at least as tall as the header plus five 36px rows; when that does not fit, the host keeps its minimum and the page body scrolls instead of the table;
- gives the footer at least 48px, so the paginator does not move between the paginator, the "Đang hiển thị" line and an empty footer.

The minimum is measured from the rendered header and the fixed parts of the table (Search bar or Query bar, selection bar, footer). Tables outside `sd-page-list`, and other tables on a page list, keep their own height. See `modules/layout/components/page-list/sd-page-list.md`.

**Phone cards never fill.** While a phone shows cards the table drops fill mode, and the host (class `sd-table--cards`) gets `height: auto; overflow: visible`: the cards flow with the page and the page body (or the nearest scrolling parent) scrolls once. Before, the cards scrolled inside a short box between the page header and the paginator, and on a short screen the page scrolled around it too. The phone footer is at least 48px, so the 48px touch targets of ‹ › stay inside the table. `style.maxHeight` still applies to the card list when the option sets it.

### Date and time cells in client XLSX export

Default `exportExcel()` writes untransformed date/time columns as numeric Excel
date/time cells. No opt-in option is needed:

| Column type | Excel format | Stored value | Example display |
| --- | --- | --- | --- |
| `date` | `dd/mm/yyyy` | Whole calendar-day serial; time removed | `28/10/2026` |
| `datetime` | `dd/mm/yyyy hh:mm:ss` | Calendar-day serial plus time fraction; milliseconds removed | `28/10/2026 14:05:09` |
| `time` | `hh:mm:ss` | Seconds since midnight / 86400, in `[0, 1)`; no hidden date | `14:05:09` |

Parsing and timezone interpretation still come from `SdDateTimeService` and
`ISdCoreConfiguration.timeZone`. Instants (`Date`, epoch milliseconds including
`0`, strings with offsets) are converted to the configured wall clock once;
accepted zone-less strings retain the existing parser behavior. The default zone
is `local`. This does not add parsing for `dd/MM/yyyy` strings or bare clock
strings: supply values already accepted by the date service.

`null`, `undefined`, empty strings and parser-invalid values produce blank cells.
Date/datetime values from `1900-01-01` through `9999-12-31` use the Excel 1900
calendar: January 1 = serial 1, February 28 = 59, March 1 = 61. No real date maps
to Excel's fictitious February 29, 1900 (serial 60). Valid dates outside that
range stay formatted text (`dd/MM/yyyy` or `dd/MM/yyyy HH:mm:ss`); time-only
exports use the valid input's clock independently of its year.

Existing transforms keep priority: an effective `export.columns[].transform`
wins over `column.transform`, then the default conversion applies only when
neither transform handles the field. A transformed string such as `28/10/2026`
stays text; date-looking transform results are never reparsed. Preserve the
legacy distinction that export-column transforms are resolved only with explicit
`export.type: 'default'`; omitting `type` does not activate those transforms.
Column transforms retain their supported async behavior. Source rows and column
options are not mutated.

CSV remains text in `yyyy/MM/dd`, `yyyy/MM/dd HH:mm:ss`, and `HH:mm:ss`; CSV has no
cell-type metadata. Custom export callbacks and other column types keep their
existing behavior.

**Migration:** consumers reading generated XLSX files must accept numeric/date
cells instead of relying on the previous date strings. ExcelJS readers may
interpret the earliest 1900 serials differently because of the fictitious leap
day; the exported numeric serials follow Excel's calendar. The table still owns
timezone conversion; `SdExcelService` only writes the supplied values and format.

## Content projection (slots / directive children)

- `[sdTableCellDef]="'<field>'"` — custom cell template per column. Inside `<ng-template sdTableCellDef="fieldName" let-row>...</ng-template>`.
- `[sdTableTitleDef]="'<field>'"` — custom header template per column.
- `[sdTableFooterDef]="'<field>'"` — custom footer cell (totals row). Presence of any footer def turns on the footer row. The cell has the same 8px side padding as the header and the data cells; `align` of the column does not apply to it, so add `text-right` for a number.
- `[sdTableFilterDef]="'<field>'"` — a filter control drawn only in the filter sheet of the phone, with the context `{ form, filters, autoId }`; `filters` holds the values of the fields of `filter.search`. A field with such a template is not offered on the Query bar. For a control under a column title use `columns[].filter.filterDef`, a `TemplateRef` with the context `{ columnFilter, autoId }` (example 4); for a field of your own above the table, a `custom` field of `filter.search`.
- `sdTableSearchRightDef` — optional template at the end of the Search bar or the Query bar; rendered only while the table has that row.
- `[sdTableExpandDef]` — custom row-expansion (sub-information) template.
- `[sdTableCommandHeaderDef]` — content for the **header cell of the command column**, which is otherwise empty. No field argument (there is only one command column). Use it for a table-level action — typically "add row" — so it sits directly above the per-row command buttons instead of needing its own strip below the table. Rendered centered; the cell stays 50px wide, so keep it to one icon button. Nothing is rendered (no wrapper element) when the template is absent.

```html
<sd-table [option]="option">
  <ng-template sdTableCommandHeaderDef>
    <sd-button prefixIcon="add" type="text" color="primary" tooltip="Thêm dòng" (click)="addRow()"></sd-button>
  </ng-template>
</sd-table>
```

### Standalone imports for projected table templates

`<sd-table>` is standalone, but Angular still requires every directive and pipe used by projected templates to be imported by the host standalone component. This is the most common source of AI-generated compile errors.

```ts
import { Component } from '@angular/core';
import {
  SdTable,
  SdTableCellDefDirective,
  SdTableExpandDefDirective,
  SdTableFilterDefDirective,
  SdTableFooterDefDirective,
  SdTableOption,
  SdTableTitleDefDirective,
} from '@sdcorejs/angular/components/table';
import { SdInput, SdInputNumber, SdSelect } from '@sdcorejs/angular/forms';
import { SdFormatDatePipe, SdFormatDatetimePipe, SdFormatNumberPipe, SdViewPipe } from '@sdcorejs/angular/pipes';

@Component({
  standalone: true,
  imports: [
    SdTable,
    SdTableCellDefDirective,
    SdTableFilterDefDirective,
    SdTableTitleDefDirective,
    SdTableFooterDefDirective,
    SdTableExpandDefDirective,
    SdInput,
    SdInputNumber,
    SdSelect,
    SdFormatNumberPipe,
    SdFormatDatePipe,
    SdFormatDatetimePipe,
    SdViewPipe,
  ],
  template: `
    <sd-table [option]="tableOption">
      <ng-template sdTableCellDef="amount" let-row>
        {{ row.amount | sdFormatNumber: 0 | sdView }}
      </ng-template>

      <ng-template sdTableCellDef="createdAt" let-row>
        {{ row.createdAt | sdFormatDatetime: 'dd/MM/yyyy HH:mm' | sdView }}
      </ng-template>

      <ng-template sdTableFilterDef="keyword" let-filters="filters">
        <sd-input size="sm" hideInlineError [(model)]="filters!['keyword']"></sd-input>
      </ng-template>
    </sd-table>
  `,
})
export class InvoiceListComponent {
  tableOption!: SdTableOption<unknown>;
}
```

| Template usage                           | Required import             |
| ---------------------------------------- | --------------------------- | ---------------------- |
| `<ng-template sdTableCellDef="field">`   | `SdTableCellDefDirective`   |
| `<ng-template sdTableFilterDef="field">` | `SdTableFilterDefDirective` |
| `<ng-template sdTableTitleDef="field">`  | `SdTableTitleDefDirective`  |
| `<ng-template sdTableFooterDef="field">` | `SdTableFooterDefDirective` |
| `<ng-template sdTableExpandDef>`         | `SdTableExpandDefDirective` |
| `                                        | sdFormatNumber`             | `SdFormatNumberPipe`   |
| `                                        | sdFormatDate`               | `SdFormatDatePipe`     |
| `                                        | sdFormatDatetime`           | `SdFormatDatetimePipe` |
| `                                        | sdView`                     | `SdViewPipe`           |

### Dense editable controls inside table cells

When rendering form controls inside cells, custom inline filters, `custom` fields of `filter.search`, dashboard filter bars, or table toolbars, always use `size="sm"` where supported and `hideInlineError`. This keeps dense surfaces compact and uses the error icon/tooltip instead of expanding the row with inline error text.

**Quy tắc label, required và hướng dẫn trong cell:**

- Input, dropdown/select, date/datetime và các control khác trong cell dùng `size="sm"`; **không truyền label hiển thị** vì title của cột đã mô tả dữ liệu. Không dùng placeholder để lặp lại title; chỉ dùng khi cần gợi ý định dạng hoặc giá trị.
- Cột có dữ liệu bắt buộc hiển thị **`*` màu error ngay sau title**, cùng một hàng. Dùng token Core qua `text-error`; không viết title dài như “Họ và tên (bắt buộc)” hoặc lặp chữ “Bắt buộc” trong mỗi cell.
- Guide/help của cột dùng **icon `info` kèm tooltip ở header**, sau title và dấu `*` nếu có. Không đặt đoạn hướng dẫn dài trong header/cell hoặc lặp lại `helperText` cho mọi hàng. Tooltip cần truy cập được bằng bàn phím và icon có tên truy cập; thao tác xem trợ giúp không được kích hoạt sort.
- Vẫn giữ `required`/validator trên từng control; dấu `*` ở header chỉ là thông tin hiển thị, không thay thế validation. Không bỏ tên truy cập của control khi bỏ label hiển thị; bảo đảm người dùng screen reader vẫn nhận biết trường và hàng đang chỉnh sửa.
- Quy tắc không lặp label áp dụng cho cell có title cột tương ứng. Filter/toolbar độc lập và mobile card không có header cột hiển thị vẫn cần nhãn/ngữ cảnh nhận diện trường.

Dùng API hiện có: `<ng-template sdTableTitleDef="field">` hoặc `column.title.templateRef` cho header và `sdTableCellDef` cho cell. Giữ `column.title` (hoặc `column.title.title`) là tên dữ liệu ngắn, ví dụ `Số lượng`; không thêm API `column.required`/`headerTooltip` vì các field này chưa tồn tại.

Ví dụ dưới đây dùng `SdTableTitleDefDirective`, `SdTableCellDefDirective`, `SdIcon` và `MatTooltipModule` trong imports của consumer, cùng các control tương ứng. Cột `quantity` có title `Số lượng` trong `tableOption`.

```html
<sd-table [option]="tableOption">
  <ng-template sdTableTitleDef="quantity">
    <span style="display: inline-flex; align-items: center; gap: 4px">
      <span>Số lượng <span class="text-error" aria-hidden="true">*</span></span>
      <sd-icon
        name="info"
        size="16px"
        tabindex="0"
        role="img"
        aria-label="Hướng dẫn số lượng"
        matTooltip="Nhập số nguyên dương. Đây là dữ liệu bắt buộc."
        (click)="$event.stopPropagation()"
        (keydown)="$event.stopPropagation()"></sd-icon>
    </span>
  </ng-template>

  <ng-template sdTableCellDef="quantity" let-row>
    <sd-input-number size="sm" hideInlineError required type="positive" [precision]="0" [(model)]="row.quantity"></sd-input-number>
  </ng-template>

  <ng-template sdTableCellDef="status" let-row>
    <sd-select size="sm" hideInlineError [items]="statusList" valueField="code" displayField="name" [(model)]="row.status"></sd-select>
  </ng-template>

  <ng-template sdTableCellDef="note" let-row>
    <sd-input size="sm" hideInlineError [(model)]="row.note"></sd-input>
  </ng-template>
</sd-table>
```

### Display pipes in custom cells

Prefer shared pipes instead of app-local formatting pipes or ad-hoc template expressions.

```html
<ng-template sdTableCellDef="amount" let-row> {{ row.amount | sdFormatNumber : 0 | sdView }} </ng-template>

<ng-template sdTableCellDef="issueDate" let-row> {{ row.issueDate | sdFormatDate | sdView }} </ng-template>

<ng-template sdTableCellDef="updatedAt" let-row> {{ row.updatedAt | sdFormatDatetime : 'dd/MM/yyyy HH:mm' | sdView }} </ng-template>

<ng-template sdTableCellDef="tags" let-row> {{ row.tags | sdView }} </ng-template>
```

### Dense filter/cell controls

When rendering SD form controls in `sdTableFilterDef`, editable cells, `custom` fields of `filter.search`, dashboard filter bars, or compact table toolbars, use `size="sm"` where supported and `hideInlineError`. This prevents Material's inline error/subscript row from increasing header, row, or toolbar height; validation remains available through the compact error icon/tooltip.

```html
<ng-template #keywordFilter let-columnFilter="columnFilter">
  <sd-input size="sm" hideInlineError [(model)]="columnFilter.keyword" (keyupEnter)="table.reload()"></sd-input>
</ng-template>
```

## Visual cues (helps agent map screenshots → component)

The settings modal lists one 44px row per column (handle, **Hiện** checkbox, summary) inside a bordered list that uses the modal body's gutters, aligned with the footer actions; see **Settings modal**.

Colours come from the theme (see `assets/THEME.md`, "Table tokens"): the header band, row dividers, hover, selected, activated and group rows are `color-mix()` of the palette over `--sd-table-bg`, so dark mode and presets follow. Sort arrows are tinted `--sd-text-secondary` at rest and `--sd-text` on the sorted column; the drag preview, reorder handle and hover overlays use theme tokens too.

The desktop table uses subtle 6px outer corners: the existing scroll area rounds the top corners and the paginator rounds the bottom corners. No additional clipping or scroll container is introduced, preserving sticky headers and columns. Mobile cards retain their existing shape.

- **Search bar** (top of the card, `filter.mode: 'search-bar'`): filter fields, the keyword field and one block of round buttons at the end. A red dot on the block means the table is filtering; a solid Search button means there are changes not applied yet.
- **Toolbar**: reload button, column-config gear, export menu, selection-action bar (when rows selected).
- **Query bar** (`filter.mode: 'query-bar'`, desktop): one input (icon `filter_alt`, chips, text) at the top of the card instead of the Search bar and the filters under the columns; a funnel icon appears beside a filterable column title on hover and stays blue while that column filters.
- **Header row**: column titles, sort arrows on sortable columns, and with the Search bar an inline filter row beneath (input/select/daterange depending on column `type`). 40px high without that row, 88px with it. Sticky on scroll.
- **Body rows**: standard row height, hover highlight, per-row commands cell on the **right** (default) or `command.align='left'`. Tree expand toggle (`chevron_right` collapsed / `expand_more` expanded, light hover bg) is **embedded in the first column** — the `sdIndex` cell when `index.enabled`, otherwise the first data column — indented per depth (no separate toggle column). Expand caret for master-detail when `expand` configured.
- **Selection column**: leftmost checkbox column when `selector.visible`. Header checkbox toggles select-all.
- **Selection-action bar** (`<selector-action>`, contained; the same bar as `sd-tree`, with a primary icon cell; it stacks below 600px of its own width, not of the viewport): opens only when rows are selected **and** `selector.actions` resolves to at least one action the selection is allowed to run. A table with `selector.visible` but no `actions` never opens the bar — it would restate the checkbox state with `×` as its only control; deselect through the checkboxes instead. The per-row allow-list still applies, so a selection mixing rows with different permitted actions can resolve to zero and keep the bar closed.
- **Sticky columns**: any column with `fixed: true` stays pinned while horizontal scroll happens; rendered with a subtle box-shadow on the boundary (via `StickyShadowDirective`).
- **Group rows**: spanning row with HTML rendered from `group.htmlTemplate`, separating sub-sections.
- **Empty state**: one of three illustrated messages, for local and server tables alike — filter/search returned nothing (`images.filterEmpty`), a required filter is still empty (`images.filterRequired`), or there is no data yet (`images.dataEmpty`). A projected `sdDataStateTemplate` replaces it for server reads. It only renders when the table has no rows. A failed read, local or server, shows the `sd-data-state` error block with a retry button.
- **Loading**: no overlay. Without rows: grey skeleton bars under the real header (mobile: skeleton cards). With rows, after 300 ms: the table body fades to 55% and a 2px bar runs under the last header row. A tree chevron or expand button that is loading shows a small spinner in place of its icon. See **Loading**.
- **Pagination bar** (bottom) shows the range, page-size selector and first/prev/next/last buttons. `SdTablePaginatorIntl` follows the active catalog. With `paginate.total: 'unknown'`, the bar shows the page-size selector, loaded range only (`26-32`, no total), prev/next and first when `showFirstLastButtons` is enabled. It never shows a last button. Automation ids are `<autoId>-paginator`, `-paginator-previous`, `-paginator-next`, `-paginator-first` and `-paginator-page-size`.
- **Drag handle** (when `rowReorder.enabled`): leftmost icon column `sdReorder` with the configured icon (default `drag_indicator`); rows can be reordered within the same group.
- **Row-number (STT) column** (when `index.enabled`): sticky `sdIndex` column rendering the global row number (`pageIndex * pageSize + i + 1`). Sits after selector/tree/command(left)/group, before data columns. Title defaults to `'#'`, width `'50px'`. Hidden on group spanning rows.
- **Column resize handle** (when `config.resizable`): a 6px transparent strip at the right edge of each data-column header. Cursor changes to `col-resize` on hover; a subtle dark overlay appears on hover for affordance. The handle does not show on `sdSelection`/`sdCommand`/`sdGroup`/`sdSubInformation`/`sdReorder`/`sdIndex` columns or on `type: 'children'` parent headers.

## Configuration provider

```ts
provide: SD_TABLE_CONFIGURATION,
useValue: {
  paginate: { pageSize: 50, pages: [10, 25, 50, 100], showFirstLastButtons: true },
  filter: { hideInlineFilter: false, operator: { default: { string: 'CONTAIN', ... }, list: { ... } } },
  // Dạng lọc mặc định cho mọi bảng (option.filter.mode thắng); queryBar gộp theo từng field.
  // modeSelectable: false giữ cố định mode — người dùng không đổi được trong Thiết lập › Bộ lọc.
  // filter: { mode: 'query-bar', modeSelectable: false, queryBar: { editor: 'popover' } },
  // Mọi bảng chờ nút Tìm kiếm mới lọc. savedFilters chỉ đặt ở option của từng bảng.
  // filter: { applyOn: 'search' },
  // Ảnh thay cho 3 trạng thái empty mặc định (bỏ trống thì dùng ảnh của core).
  images: { dataEmpty: 'assets/empty.svg', filterEmpty: 'assets/no-results.svg', filterRequired: 'assets/choose-filter.svg' },
  // Lớp loading cho mọi bảng; option.loading của từng bảng thắng theo từng field.
  loading: { showDelay: 300, minDuration: 400 },
} satisfies ISdTableConfiguration
```

### Default column operators

A column with `filter.operator.enable` takes its operators from the first source that has them:

1. `column.filter.operator.list`.
2. `SD_TABLE_CONFIGURATION.filter.operator.list[column.type]` — the application list for that column type. An empty array means "no operators for this type".
3. The list built into the library:

| Column `type` | Operators | Preselected |
| --- | --- | --- |
| `string` | `CONTAIN`, `NOT_CONTAIN`, `EQUAL`, `NOT_EQUAL`, `START_WITH`, `END_WITH`, `NULL`, `NOT_NULL` | `CONTAIN` |
| `number` | `EQUAL`, `NOT_EQUAL`, `GREATER_THAN`, `GREATER_OR_EQUAL`, `LESS_THAN`, `LESS_OR_EQUAL`, `NULL`, `NOT_NULL` | `EQUAL` |
| any other type | none | none |

- Only `string` and `number` have a built-in list: they are the types for which the table uses the chosen operator, both in the server request (`SdConvertToPagingReq`) and in local filtering. `boolean`, `date`, `datetime`, `time`, `values` and `lazy-values` send a fixed operator (`EQUAL` / `BETWEEN` / `IN`), so they get operators only from the column or the application.
- The preselected operator comes from `column.filter.operator.default` (when it is in the list), else `SD_TABLE_CONFIGURATION.filter.operator.default[column.type]`. The built-in preselection applies only together with the built-in list: a column or an application that declares its own list without a default keeps no preselected operator.
- The application configuration is read per type: declaring `list.string` leaves `number` on the built-in list.
- Every operator in a list must be supported by the backend that serves the table. A portal whose modules call different backends should narrow the list per type in its configuration, or per column.

```ts
// Narrow the text operators for every table, and turn the number operators off.
{ provide: SD_TABLE_CONFIGURATION, useValue: { filter: { operator: { list: { string: ['CONTAIN', 'EQUAL'], number: [] } } } } }
```

Per-table options always override these defaults.

### Configurations by key

A portal whose modules call different backends can declare one configuration per module, the same way as `SD_UPLOAD_FILE_CONFIGURATION` and `SD_PERMISSION_CONFIGURATION`: the token takes one configuration or several, each with a `key`, and a table picks one with `option.configurationKey`.

```ts
// app.config.ts — an array in useValue, or one provider per configuration with multi: true
{
  provide: SD_TABLE_CONFIGURATION,
  useValue: [
    // No key: the portal default, for every table.
    { paginate: { pageSize: 50 }, images: { dataEmpty: 'assets/empty.svg' } },
    // The sales backend only supports two text operators and no number operators.
    { key: 'sales', filter: { operator: { list: { string: ['CONTAIN', 'EQUAL'], number: [] } } } },
    { key: 'stock', paginate: { pageSize: 20 } },
  ] satisfies ISdTableConfiguration[],
}

// A table of the sales module
option: SdTableOption<Order> = { type: 'server', configurationKey: 'sales', columns: [...], items: ... };
```

Each setting is read from the first source that has it:

1. the table option (and, for operators, the column);
2. the configuration whose `key` equals `option.configurationKey`;
3. the configuration without a `key` (the portal default);
4. the library default.

- Steps 2 and 3 are merged field by field, so a module declares only what differs: the `sales` tables above keep `pageSize: 50` and the portal images.
- Arrays are replaced as a whole, never concatenated: `filter.operator.list.string` of the module replaces the portal list for `string` and leaves the other types alone; `paginate.pages` works the same way. A field set to `undefined` does not erase the portal value.
- A table without `configurationKey`, or with a key that no configuration declares, uses the portal default.
- Two configurations with the same `key` (two without a `key` included) throw `[sd-table] Duplicate table configuration key: <key>` when a table is created.
- Use the same `key` as the module's upload and permission configurations, so one key names everything that belongs to that module.
- Declare the configurations at the application root. A lazy route that provides `SD_TABLE_CONFIGURATION` itself replaces the root entries for its own subtree (`multi` providers of a child injector are not added to the parent's), and a table rendered in a dialog opened from a root service still reads the root entries.
- An application that provides a single configuration needs no change.

## Export button label (i18n)

The export button's label comes from the i18n catalog, so it follows the app language — it used to be the hard-coded English string `Export`, which showed up untranslated for Vietnamese users.

| Key | vi | en |
|---|---|---|
| `core.component.table.export` | Xuất dữ liệu | Export |
| `core.component.table.exporting` | Đang xuất...{percent}% | Exporting...{percent}% |
| `core.component.table.export-excel` | Xuất excel | Export Excel |
| `core.component.table.export-csv` | Xuất CSV | Export CSV |

`TableExportService.exportTitle` is a `computed()` over the current language plus the export progress; drive progress with `setExportProgress(percent | null)` (`null` restores the idle label). Do not assign to `exportTitle` — it is no longer writable.

## Export row limit (`export.max`) — BREAKING

`export.max` used to be declared on `SdTableOptionExportDefault` but never read, so an export with
100 000 rows went ahead even with `max: 5000`. It is now enforced for Excel and CSV export:

- Before any data is fetched, the table total (server total, or the filtered row count of a local table)
  is compared with `max`.
- While exporting, the total reported by `items` / `export.items` (`{ items, total }`) and the number
  of rows fetched so far are checked again, so a stale table total cannot slip through.
- When the limit is exceeded, no file is written, the export button returns to its idle state and a
  warning toast shows `core.component.table.export-max-exceeded` with `{max}` and `{total}`.
- Only a positive finite number is a limit. Leaving `max` unset (or `0`, a negative number, `NaN`)
  keeps the export unlimited, as before.
- `export.type: 'custom'` is not affected — `onExport` owns its own limits.

| Key | vi | en |
|---|---|---|
| `core.component.table.export-max-exceeded` | Không thể xuất {total} dòng. Giới hạn là {max} dòng — hãy thu hẹp bộ lọc rồi thử lại. | Cannot export {total} rows. The limit is {max} rows — narrow the filter and try again. |

## Permission gating

None built in. The package ships no license or permission gate of its own. Bulk actions (`selector.actions`) and per-row `commands` are gated at the application level (hide via the `hidden(row)` predicate, or omit the option when composing it). To gate the whole table, wrap the host with `*sdPermission`.

## Examples

### 1. Server-paginated list with filters, selection, commands, export — typical CRUD list page

```html
<sd-page title="Quản lý nhân viên">
  <ng-container headerRight>
    <sd-button
      *sdPermission="'HR_C_EMPLOYEE_CREATE'; sdPermissionKey: 'hr'"
      title="Tạo mới"
      type="fill"
      color="primary"
      prefixIcon="add"
      (click)="onCreate()">
    </sd-button>
  </ng-container>

  <sd-table #tableRef autoId="employee" [option]="tableOption"></sd-table>
</sd-page>
```

```ts
import { SdTable, SdTableOption } from '@sdcorejs/angular/components/table';

@ViewChild(SdTable) tableRef!: SdTable<Employee>;

tableOption: SdTableOption<Employee> = {
  type: 'server',
  key: 'hr.employee.list', // persists user column-config

  items: async (filterReq, pagingReq) => this.api.searchEmployees(pagingReq),

  columns: [
    { field: 'code', title: 'Mã NV', type: 'string', width: '120px', fixed: true,
      sortable: true, filter: { operator: { enable: true, default: 'CONTAIN' } } },

    { field: 'fullName', title: 'Họ và tên', type: 'string', sortable: true,
      cell: { copiable: true, truncate: { enable: true, type: 'tooltip' } },
      click: (_, row) => this.onView(row) },

    { field: 'department.name', title: 'Phòng ban', type: 'lazy-values',
      option: {
        items: this.api.searchDepartments,
        valueField: 'id',
        displayField: 'name',
        selection: 'MULTIPLE',
      } },

    { field: 'status', title: 'Trạng thái', type: 'values',
      option: { items: STATUS_LIST, valueField: 'value', displayField: 'label' },
      useBadge: (val) => ({ color: val === 'ACTIVE' ? 'success' : 'warn',
                            title: val === 'ACTIVE' ? 'Hoạt động' : 'Ngưng' }) },

    { field: 'salary', title: 'Lương', type: 'number', align: 'right', sortable: true },

    { field: 'hiredAt', title: 'Ngày vào', type: 'date', sortable: true,
      filter: { type: 'daterange' } },
  ],

  filter: {
    search: {
      containFields: ['name', 'code'],
      placeholder: 'Tên, mã nhân viên…',
      // Do not repeat `status` here: it already has a filter under its column.
      filters: [{ field: 'probationEndAt', title: 'Hết thử việc', type: 'daterange' }],
    },
  },

  selector: {
    visible: true,
    actions: [
      { icon: 'check_circle', title: 'Kích hoạt', color: 'success', type: 'fill',
        click: (rows) => this.onActivate(rows) },
      { icon: 'block', title: 'Khóa', color: 'warn', type: 'outline',
        click: (rows) => this.onDeactivate(rows) },
    ],
    message: (rows) => `Đã chọn ${rows?.length ?? 0} nhân viên`,
  },

  command: {
    align: 'right',
    commands: [
      { icon: 'visibility', title: 'Xem', click: (row) => this.onView(row) },
      { icon: 'edit', title: 'Sửa', color: 'primary',
        hidden: (row) => !row.canEdit, click: (row) => this.onEdit(row) },
      { icon: 'delete', title: 'Xóa', color: 'warn',
        click: (row) => this.onDelete(row) },
    ],
  },

  paginate: { pageSize: 50, pages: [25, 50, 100, 200] },

  export: {
    type: 'default',
    fileName: 'danh-sach-nhan-vien',
    visible: 'ALL',
    items: (filterReq) => this.api.exportEmployees(filterReq),
  },

  reload: { visible: true },
  config:  { visible: true },
  sort:    { enable: true },
  style:   { shadow: true, maxHeight: 'calc(100vh - 280px)' },
};
```

### 2. Local-mode table with row expansion and grouping

```ts
tableOption: SdTableOption<Order> = {
  type: 'local',
  items: () => this.cachedOrders, // sync array
  columns: [
    { field: 'orderNo', title: 'Số đơn', type: 'string', fixed: true },
    { field: 'customerName', title: 'Khách hàng', type: 'string' },
    { field: 'total', title: 'Tổng tiền', type: 'number', align: 'right' },
  ],
  group: {
    fields: ['status'],
    htmlTemplate: rows => `<strong>${rows[0].status}</strong> &nbsp; (${rows.length} đơn)`,
  },
  expand: {
    multiple: false,
    onExpand: row => this.api.getOrderDetails(row.id), // returns Promise
  },
};
```

```html
<sd-table [option]="tableOption">
  <ng-template sdTableExpandDef let-row>
    <div class="p-3">
      <div>Mã KH: {{ row.customerCode }}</div>
      <div>Ghi chú: {{ row.note }}</div>
      <!-- row.meta.expand.data is the resolved Promise -->
    </div>
  </ng-template>
</sd-table>
```

### 3. Custom cell template with badge + commands

```html
<sd-table [option]="tableOption">
  <ng-template sdTableCellDef="status" let-row>
    <sd-badge
      [title]="row.statusLabel"
      [color]="row.status === 'APPROVED' ? 'success' : 'warn'"
      [icon]="row.status === 'APPROVED' ? 'check' : 'hourglass_empty'">
    </sd-badge>
  </ng-template>
</sd-table>
```

### 4. Custom inline filter for a column

The template goes in `columns[].filter.filterDef`. It edits `columnFilter[field]` in place, then calls `reload()`, which applies the value with `applyOn: 'commit'`. With `applyOn: 'search'` the value waits for the Search button, so leave `reload()` out.

```html
<sd-table #table [option]="tableOption"></sd-table>

<ng-template #scoreFilter let-columnFilter="columnFilter">
  <sd-input-number size="sm" hideInlineError [(model)]="columnFilter.score" (keyupEnter)="table.reload()"></sd-input-number>
</ng-template>
```

```ts
@ViewChild('scoreFilter', { static: true }) scoreFilter!: TemplateRef<unknown>;

ngOnInit() {
  this.tableOption = {
    // …
    columns: [{ field: 'score', title: 'Điểm', type: 'number', filter: { filterDef: this.scoreFilter } }],
  };
}
```

### 5. Resizable columns with min/max constraints and remote profile sync

```ts
tableOption: SdTableOption<Employee> = {
  type: 'server',
  key: 'hr.employee.list', // required for resize to persist across reloads
  items: (req, paging) => this.api.search(paging),

  columns: [
    // Constrained: user cannot shrink below 80px or grow above 300px
    { field: 'code', title: 'Mã', type: 'string', width: '120px', minWidth: '80px', maxWidth: '300px' },
    // Unconstrained: free resize (clamped only to default min 40px)
    { field: 'name', title: 'Họ tên', type: 'string', width: '220px' },
    { field: 'salary', title: 'Lương', type: 'number', width: '140px', align: 'right' },
  ],

  config: {
    visible: true, // also show the gear button so user can reset
    resizable: true, // enable drag handle on data columns
    onResize: (field, width, columnWidth) => {
      // Optional: sync to a remote user profile so widths follow the user
      // across browsers/devices. Fires once per resize (on mouseup).
      console.log(`User resized '${field}' → ${width}`);
      console.log('Current column widths:', columnWidth);
      // e.g. { code: '120px', name: '320px', salary: '140px' }
      this.userPrefs.saveTableLayout('hr.employee.list', columnWidth);
    },
  },
};
```

The drag handle hides automatically for columns excluded from resize. Widths reload from localStorage on next page visit; calling `tableRef.detectChanges()` is not necessary — the component's storage subscriber updates the live configuration signal in place without re-fetching data.

## Anti-patterns

- ❌ Recreating `tableOption` on every change-detection cycle (e.g. computing it inside the template) — every new reference triggers a full re-init via the `effect`. Keep it as a class property.
- ❌ Using `type: 'local'` for ≥ 1k rows that come from the server — paging happens client-side, so all rows are fetched and held in memory. Switch to `type: 'server'`.
- ❌ Skipping `option.key` on a customer-facing list — without it, user column-config is not persisted across page reloads.
- ❌ Turning on `selector.preserveSelection` (or `tree`) on a `type: 'server'` table without `option.rowKey` — a re-fetch produces new row objects, so the ids change and the selection / expand state is not restored. See **Row identity**.
- ❌ Returning a fresh object from `style.rowCss` that encodes state the table cannot see — `rowCss` is resolved **once per render** (and after a tree expand), not on every change-detection pass. Trigger a `reload()` when the styling inputs change.
- ❌ Wiring per-row navigation via the cell `click` callback when the user expects right-click "open in new tab" — use a column with `htmlTemplate` rendering an `<a [sdHref]>` instead.
- ❌ Defining `commands` AND `command.commands` simultaneously — `command` is the newer API; pick one to avoid confusion.
- ❌ Putting a heavy server-side `items()` in front of a daterange filter without honoring the `BETWEEN` / `GREATER_OR_EQUAL` operators emitted in `pagingReq.filters` — the table builds the request correctly; your backend must accept that operator vocabulary.
- ❌ Reading a `split-number` column filter on the server as `EQUAL` with a `{ from, to }` object — after release `3.1` the table sends `BETWEEN` `{ from, to }`, `GREATER_OR_EQUAL` or `LESS_OR_EQUAL` (see "server payload for `split-number`").
- ❌ Using `'lazy-values'` with `selection: 'MULTIPLE'` and forgetting to provide `views` — bulk-display of saved values needs `views(values) => K[]` to render labels for already-stored ids.
- ❌ Mutating row data in-place after a server fetch and expecting the table to redraw — call `tableRef.reload()` or replace the dataset reference.
- ❌ Setting `expand.always: true` AND `expand.onExpand` — `always` keeps every row expanded; `onExpand` is bypassed for toggling but still called once for each row's data on first render. Decide which mode you want.
- ❌ Relying on `output` events — there are none. Use `option`-level callbacks or `@ViewChild` API.
- ❌ Setting `config.resizable: true` without `option.key` and expecting widths to survive reload — without `key` the storage falls back to session storage hashed from the option object; safe for prototypes, not for persistent UX.
- ❌ Using `column.minWidth: '30%'` (or any non-`px` unit) and expecting the resize clamp to honor it — the directive's parser only accepts `'NNpx'`. Other units render fine for static width but are treated as "no clamp" by the resize logic (falls back to default `min = 40px`).
- ❌ Writing to `column.width` programmatically while `config.resizable: true` on a table that already has `option.key` — the persisted user width takes precedence over `column.width` in `option`. Reset via the gear dialog → "Đưa về mặc định" if you want option-defined widths back.
- ❌ Mutating `columnWidth` object inside `onResize` callback expecting it to affect rendering — the snapshot is read-only intent; to push new widths back into the table, set them via `option.columns[i].width` AND clear the user storage (or write your own keyed storage).
- ❌ Rendering statuses with custom pill CSS inside cells — use `useBadge` or a projected `<sd-badge>`.
- ❌ Placing default `md`/`lg` form controls inside table filters or editable cells — use `size="sm"` for dense table UI.
- ❌ Repeating a column title as the visible label of every cell editor, writing “(bắt buộc)” in the title, or repeating long guide text in cells — use a label-free editor, a `text-error` asterisk after the header title, and a header info icon with tooltip.
- Built-in inline column filters and the fields of the Search bar opt their input/number/date/datetime controls into `clearable`, so users can clear an active filter even though those controls default `clearable` to `false` elsewhere.

- ❌ Forgetting to import projected-template directives (`SdTableCellDefDirective`, `SdTableFilterDefDirective`, `SdTableTitleDefDirective`, `SdTableFooterDefDirective`, `SdTableExpandDefDirective`) in a standalone host component.
- ❌ Rendering SD form controls inside table cells without `hideInlineError`; inline `<mat-error>` text expands rows and makes table density unstable.
- ❌ Creating custom number/date/datetime pipes for table cells; use `sdFormatNumber`, `sdFormatDate`, `sdFormatDatetime`, then `sdView`.
- ❌ Writing `{{ value || '--' }}` in cells; it hides valid `0`/`false` values. Use `sdView`.

- Avoid duplicating the same field in both `columns[].filter` and `filter.search.filters`; generated list pages should choose one place per field. Prefer the column filter when the field is already visible as a column; use `search.filters` for criteria that are not columns.

## E2E test attributes

Rendered directly on the `<sd-table>` host element:

| Attribute      | Value                       | Source                                                        |
| -------------- | --------------------------- | ------------------------------------------------------------- |
| `data-autoid`  | `components-table-<autoId>` | input `autoId`                                                |
| `data-loading` | `"true"` / `"false"`        | `loading` signal (toggled by every read)                       |
| `data-loading-view` | `"none"` / `"skeleton"` / `"refresh"` | what the loading layer draws (see **Loading**). `skeleton` shows at once and also while `data-loading` is `"false"` (before the configuration, during the first read's debounce); `refresh` starts `showDelay` after `data-loading` and can stay `minDuration` after it |
| `data-filter-mode` | `"search-bar"` / `"query-bar"` | filter form on screen: the user's choice or `filter.mode`, except that mobile always has `"search-bar"` |

Selector example:

```ts
await expect(page.locator('sd-table[data-autoid="components-table-employees"]')).toHaveAttribute('data-loading', 'false');
// Wait for the loading layer itself to be gone (progress bar held for minDuration):
await expect(page.locator('sd-table[data-autoid="components-table-employees"]')).toHaveAttribute('data-loading-view', 'none');
```

### Inner elements (derived autoIds)

All interactive children derive their autoId from the table base `components-table-<autoId>` and are emitted by `<sd-button>` as `components-button-<base>-<suffix>`. **They render only when the table `autoId` input is set** — otherwise the attribute is omitted (no `undefined…` ids). Let `B = components-table-<autoId>`:

| Element                                               | autoId (`data-autoid`)                                                                                       |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Reload button                                         | `components-button-<B>-reload`                                                                               |
| Export button (custom / menu / excel-only / csv-only) | `components-button-<B>-export` / `-export-excel` / `-export-csv`                                             |
| Export menu items (Excel / CSV)                       | `<B>-export-excel` / `<B>-export-csv`                                                                        |
| Config (settings) button                              | `components-button-<B>-config`                                                                               |
| Mobile filter open button (phone, desktop table)      | `components-button-<B>-mobile-filter-open`                                                                   |
| Phone: Filters chip / one filter chip                 | `<B>-mobile-filter` / `<B>-mobile-filter-<field>` (native `button`)                                          |
| Phone: filter sheet, footer                           | `components-button-<B>-mobile-filter-cancel` (list) / `-back` (page) / `-apply` (both)                         |
| Phone: operator of a filter                           | `<B>-mobile-filter-<field>-operator` (group or chip) / `<B>-mobile-filter-<field>-operator-<OPERATOR>` (native radio) |
| Phone: sort chip or top-row sort button               | `<B>-mobile-sort` (native `button`)                                                                          |
| Phone: ⋮ Tools / Reload (shown on keyboard focus)     | `<B>-mobile-tools` / `<B>-mobile-reload` (native `button`)                                                   |
| Phone: More fields on a card built from data          | `<B>-mobile-row-<rowId>-more` (native `button`)                                                              |
| Tree expand toggle (per row)                          | `components-button-<B>-tree-toggle-<rowId>` (native `button`, `data-autoid`; embedded in first/index column) |
| Detail expand toggle (per row)                        | `components-button-<B>-expand-<rowId>`                                                                       |
| Group collapse toggle (per group)                     | `components-button-<B>-group-toggle-<groupKey>`                                                              |
| Per-row command                                       | `<B>-command-<rowKey>-<commandKey>` (see `desktop-command`)                                                  |
| Selector-action: action buttons                       | `components-button-<B>-action-<index>`                                                                       |
| Selector-action: clear-selection (×)                  | `components-button-<B>-clear-selection`                                                                      |
| Config modal: skip / reset / apply                    | `components-button-<B>-config-skip` / `-config-reset` / `-config-apply`                                      |
| Config modal: find box / show all                     | `forms-input-<B>-config-find` / `components-button-<B>-config-show-all`                                      |
| Search bar: keyword / its clear button                | `<B>-search-term` (native `input`) / `<B>-search-clear`                                                      |
| Search bar: a filter field                            | the control of the field with `autoId="<B>-search-<field>"`, e.g. `forms-select-<B>-search-<field>`          |
| Search bar: Search / menu / Clear                     | `<B>-filter-submit` / `<B>-filter-options` / `<B>-filter-clear` (the `sd-button` host or the menu item); with a menu, the arrow of Search on a device without hover is `components-button-<B>-filter-submit-menu` |
| Query bar (`filter.mode: 'query-bar'`)                | host `<B>-query-bar`; inner controls use it as the `sd-query-bar` autoId prefix, e.g. `<B>-query-bar-search`, `-submit`, `-clear`, and `-options` for the menu button (`-saved-filters` in a stand-alone bar) |
| Header filter icon (query-bar mode)                   | `<B>-filter-trigger-<field>`                                                                                 |

`<rowId>` / `groupKey` come from `SdTableItem.meta.id` / `meta.group.key`, guaranteeing uniqueness per row/group. **Set `option.rowKey` if you want `<rowId>` to be a readable, deterministic value** (e.g. `…-expand-42`) — without it the id is an internally generated `sd-row-<n>` that changes between page loads and is unusable as a stable E2E selector. See **Row identity** above. Group toggles use `meta.group.key` (a hash of the group field values) and stay deterministic regardless. The base autoId is passed down to the Search bar, `mobile-filter`, `column-filter`, `desktop-command`, `selector-action`, and `config` via their `[autoId]` input.

> Not yet covered: `popup-export` (export-template modal) — its buttons have no autoId (follow-up).

## Accessibility

- **Mobile filter button.** On a phone, the table gives its icon-only filter button a translated tooltip that also names the native button. With cards, the Filters chip shows the label and announces the number of active filters. Both controls use `Filter` while the catalog loads and update in place when it arrives or the language changes. The filter sheets do the same: a sheet opened early has its title (`Filter`), with the focus on it, and English button names (`Clear all`, `Cancel`, `Apply`, `Back`, `Clear`). Single-value fields start with the label `Value`. The label updates in place when the translation arrives, preserving focus and the draft value. The desktop view and tables with `filter.disabled` omit the mobile opener.

- **Sort state belongs to the semantic header cell.** For an enabled sortable leaf, `aria-sort` is emitted only on the native `<th>` and the title-only control supplies the accessible name plus mouse/Enter/Space activation. Inline filters and resize handles remain siblings outside that control, so they cannot become nested interactive content or trigger sorting. Disabled, omitted and non-sortable paths emit no sort control, focus target, `aria-sort`, or icon. The Material arrow is not instantiated; the existing SdTable background indicator is the single visible icon in unsorted, ascending and descending states.
- **Loading is announced.** A visually hidden `span.sd-table-live` (`role="status" aria-live="polite" aria-atomic="true"`) is always in the DOM. It reads `core.component.table.loading` when the skeleton or the progress bar shows for a running read, then `core.component.table.loaded` (`loaded-one` for one row) with the number of rows on screen, expanded tree rows included, once the read ends. A new read clears an earlier count. A skeleton that resolves without a running read (column lookups, synchronous local data) announces nothing. When the read ends without rows, it reads the title of the empty block (see below). The default error block announces itself (`role="alert"`), so the region is cleared; with a custom `sdDataStateTemplate` it reads `core.component.table.error-occurred`. Reads faster than `showDelay` announce only an empty result. The scroll container gets `aria-busy="true"` while `loading()` is set. Skeleton rows and the progress bar are `aria-hidden`.
- **Loading buttons keep focus (desktop).** A tree toggle or expand button that is loading stays in the DOM (`aria-busy`; the tree toggle also `aria-disabled`), so keyboard focus does not fall back to the page. The tree toggle is named `core.component.table.tree-toggle` and carries `aria-expanded`. Mobile cards keep their tree and expand buttons `disabled` while loading.
- **Empty state is announced.** When a read ends without rows, `span.sd-table-live` reads the title of the empty block: `core.component.table.no-results` (filtered), `choose-filter-hint` (a required filter is missing) or `no-data`, also after a read faster than `showDelay` and under a custom `sdDataStateTemplate`. The block itself has no live role, because text inserted together with its region is often not read.
- **Row commands are named.** The per-row command buttons (`desktop-command`) dropped `aria-hidden="true"` — they are real `<button>`s that still took tab focus while announcing nothing, because they render an icon with no text. They now expose `aria-label` from the command title, plus `aria-haspopup="menu"` on the submenu trigger.
- **Clickable HTML cells are keyboard reachable.** A cell whose display config supplies `click` renders as `role="button"` + `tabindex="0"` with Enter/Space mirroring the click (it previously carried `aria-hidden="true"`). The handler ignores key events bubbling from consumer-supplied markup inside the cell, so nested controls do not double-fire.
- **Settings modal from the keyboard.** Tab runs the selected tab (← → / Home / End switch **Cột** and **Bộ lọc**) → find box → **Hiện tất cả** → per row handle, **Hiện**, open button → the details of the open row → footer. The handle reorders with Space / Enter, ↑ / ↓ and Escape, and a live region inside the modal (`aria-live="assertive"`) reads each step; one outside an `aria-modal` dialog can be skipped by screen readers. Each handle is named “Kéo để đổi thứ tự cột: {title}” and each **Hiện** checkbox “Hiển thị: {title}” (a visually hidden label); the fixed / shortened flags are named for screen readers. On **Bộ lọc**, the two filter forms are one radio group (arrow keys change the pick) named by the card title and described by its text, and each filter switch is named by the filter title. The settings button dot is described by `indicatorLabel`.

## Related

- `<sd-button>`, `<sd-quick-action>` — used in toolbar / per-row commands
- `<sd-badge>` — used inside cells via `useBadge` or custom cell templates
- `<sd-page>`, `<sd-section>` — typical wrappers for a list page
- `*sdPermission` — for permission-gated rows / commands
- `SD_TABLE_CONFIGURATION` — global default config provider
- `SdSearch<T>` (forms autocomplete pattern) — used by `'lazy-values'` columns
- `PagingReq`, `Operator` — request payload contract for server-mode tables
- Skill ref `30-list-page.md` (if present) — the recommended page-level scaffold using `<sd-table>`


## Mobile row cards (`sdTableRowMobileDef`)

Import `SdTableRowMobileDefDirective` with `SdTable` from `@sdcorejs/angular/components/table` (both are also exported by the components barrel). Project **one** mobile template directly into each table. No provider or additional mobile flag is required. Nested tables own their templates and selection independently.

With a card body — this template, `mobile.template` or `SD_TABLE_CONFIGURATION.mobile.autoTemplate` (see [Card body](#card-body-mobiletemplate-and-autotemplate)) — `SdViewportService.isMobile()` selects the card renderer; its configured Core breakpoint is shared with the rest of the application (default: width below 768px). Without one, the existing table renderer remains in use at every width. Only one renderer exists at a time. `MatSort`, paginator, filters, data, selection and expanded rows belong to the same table instance: resizing neither fetches data nor reapplies `defaultSelected`.

### Complete standalone consumer

```ts
import { DecimalPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import {
  SdTable,
  SdTableOption,
  SdTableRowMobileDefDirective,
} from '@sdcorejs/angular/components/table';

interface Order {
  id: string;
  customerName: string;
  total: number | null;
  locked: boolean;
}

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [DecimalPipe, SdTable, SdTableRowMobileDefDirective],
  template: `
    <sd-table autoId="orders" [option]="tableOption">
      <ng-template
        [sdTableRowMobileDef]="tableOption"
        let-row="item"
        let-index="index"
        let-selected="selected"
        let-selectionDisabled="selectionDisabled"
        let-autoId="autoId">
        <strong>{{ row.id }} · {{ row.customerName }}</strong>
        <p>{{ row.total == null ? '—' : (row.total | number) }} ₫</p>
        <small>{{ index + 1 }} · {{ selected ? 'Đã chọn' : 'Chưa chọn' }}</small>
        @if (selectionDisabled) { <p>Không thể chọn đơn này</p> }
        <button type="button" (click)="message.set('Ghi chú: ' + row.id)">Ghi chú</button>
      </ng-template>
    </sd-table>
    <p role="status">{{ message() }}</p>
  `,
})
export class OrdersComponent {
  readonly message = signal('');
  readonly orders: Order[] = [
    { id: 'DH-001', customerName: 'An', total: 250000, locked: false },
    { id: 'DH-002', customerName: 'Bình', total: null, locked: true },
  ];
  readonly tableOption: SdTableOption<Order> = {
    type: 'local',
    rowKey: 'id',
    items: () => this.orders,
    mobile: { rowLabel: row => `${row.id} · ${row.customerName}` },
    columns: [
      { field: 'id', type: 'string', title: 'Mã đơn', sortable: true },
      { field: 'customerName', type: 'string', title: 'Khách hàng' },
      { field: 'total', type: 'number', title: 'Tổng tiền' },
    ],
    sort: { enable: true },
    paginate: { pageSize: 10 },
    selector: {
      visible: true,
      preserveSelection: true,
      disabled: row => !!row?.locked,
      actions: [{ title: 'Xử lý', click: (rows = []) => this.process(rows) }],
    },
    command: {
      commands: [{ title: 'Xem', click: row => this.message.set(`Xem ${row.id}`) }],
    },
  };

  async process(rows: Order[]): Promise<void> {
    // Replace this demonstration with the application's request and outcome handling.
    await new Promise<void>(resolve => setTimeout(resolve, 300));
    this.message.set(`Đã xử lý: ${rows.map(row => row.id).join(', ')}`);
  }
}
```

The bare attribute `sdTableRowMobileDef` is supported, including under `strictTemplates`, but its `item` type defaults to **`any`**: Angular cannot infer a projected directive's generic from the parent's `[option]`. Bind `[sdTableRowMobileDef]="tableOption"` as above to infer `Order` and reject nonexistent properties at compilation. The binding is a type witness, not a separate source of rows. Always pass the owning table's option. Other context properties retain their declared types in both forms.

### Template context

The exported `SdTableRowMobileDefContext<T>` contains:

| Property | Type | Meaning |
| --- | --- | --- |
| `item` | `T` | Business data, not `SdTableItem<T>`. |
| `index` | `number` | Zero-based position among rendered data rows in this page, excluding group headers and expanded-detail blocks. Visible tree children count as data rows. |
| `selected` | `boolean` | Current table selection. |
| `selectionDisabled` | `boolean` | Whether this row can currently be selected. A selected row remains removable even if its eligibility later changes. |
| `autoId` | `string \| undefined` | Table auto-id prefix plus `-mobile-row-<rowId>`; also assigned to the card's `data-autoid`. Absent when table `autoId` is absent. |

Core renders the card frame, selector, command trigger, tree/group/expand controls and action bar. The frame is a grid: with a selector, the checkbox/radio sits in a 44 × 44 zone of a 44px left column (a tap anywhere in the zone selects once); the content takes the middle; ⋯ (`more_horiz`, 44 × 44) sits in the top-right corner. While rows are selected, and when the table has no row commands, the right column narrows to 12px. With `sdTableExpandDef`, **Chi tiết** is the last line of the card, above the details it opens. No separate selector row is needed. A projected `sdTableCommandHeaderDef` is centered above the cards; otherwise there is no header banner. Do not duplicate selection state or add a wrapping button. Links, buttons, inputs, labels, selects, contenteditable controls and nested tables work independently, without consumer `stopPropagation()`. Enter/Space on a focused card matches body activation; pointer scrolling, drag handles and text selection do not activate it.

`mobile.rowLabel(row)` supplies the command title and accessible selector/command labels. Empty/nullish labels fall back to a primitive `rowKey` value and then a one-based row ordinal across pages. Internal generated identities and guessed business fields are never used as visible labels.

### Card body: `mobile.template` and `autoTemplate`

Phones show cards when the table has a card body. By priority:

| Declaration | On a phone |
| --- | --- |
| projected `sdTableRowMobileDef` | Your template inside the card frame. With `mobile.template` set too, the directive wins and a dev warning says so. |
| `mobile.template: TemplateRef` | Your template inside the card frame. |
| `mobile.template: { layout?: 'card', data }` | A card built from row values (below). |
| `mobile.template: false` | The desktop table, even with `autoTemplate`. |
| nothing, `SD_TABLE_CONFIGURATION.mobile.autoTemplate: true` | A card built from the visible columns. |
| nothing | The desktop table, as before. |

```ts
import type { SdTableMobileCardData } from '@sdcorejs/angular/components/table';

const orderCard = (row: Order): SdTableMobileCardData<Order> => ({
  title: 'code',
  subtitle: 'customerName',
  badge: row.locked ? { title: 'Đã khóa', color: 'error' } : 'status',
  highlight: 'total',
  fields: ['createdAt', 'warehouse', 'createdBy'],
});

option: SdTableOption<Order> = {
  // …
  mobile: { rowLabel: row => row.code, template: { data: orderCard } },
};
```

Slots (`SdTableMobileCardData<T>`):

| Slot | Type | On the card |
| --- | --- | --- |
| `title` | field or `{ text }` | First line, 15px medium. Missing or unknown: `mobile.rowLabel`, then `rowKey`, then the row number. |
| `subtitle` | field or `{ text }` | Second line, one line cut with "…". |
| `badge` | field or `SdBadgeData` | After the title. A field must be a column with `useBadge`; otherwise it shows as text. |
| `highlight` | field | First grid cell, medium weight. |
| `fields` | field[] | Two-column grid; each cell has the column title as label. |
| `maxFields` | number | Cells before the "{n} more fields" button, highlight included. Default 4. |

- Fields are `NestedKeyOf<T>`: a typo fails the build. Write the return type (`SdTableMobileCardData<Order>`) when the function lives outside the option, so the editor checks it. `layout` is fixed per table and only `'card'` exists; a card rejects `trailing` (a slot of a future `list` layout).
- At run time a field must be a leaf column of the option (children of grouped headers included). An unknown field drops its slot, with one dev warning per table, field and kind of error.
- Grid values take the desktop cell path: `sdTableCellDef` / `cell.templateRef` when the column has one, otherwise the formatted value (`transform`, date / number format, `displayField` of values / lazy-values, `useBadge`). The title and subtitle are plain text. `{ text }` shows as is.
- Fields you name show even when the column is `hidden`, `invisible` or hidden in the settings (a `hidden` column shows its raw value: the table does not format it).
- `data(item, { index, selected })` runs once per row when the rows are read again (`reload()`, a page), `table.detectChanges()` (`dataRevision`) runs, or the row's index or selection changes — not on change detection. A change of columns or settings re-checks the slots without calling it again. A row whose `data` throws uses the card derived from the columns, with a dev warning.

`autoTemplate` derives the card from the columns on screen: title = the `rowKey` column (else the first column), badge = the first other column with `useBadge`, subtitle = the next `string` column, fields = the rest in column order. Hidden, invisible and settings-hidden columns are left out.

### Filters, sort and tools on phones

The phone does not use `filter.mode`, `applyOn`, `savedFilters` or `filter.queryBar`: it has its own filter UI, which applies at once. With cards, the top of the table is one row: the keyword field of `filter.search`, its `required` `values` / `lazy-values` fields, the `sdTableSearchRightDef` template, then the sort button (`swap_vert`, only without a chip row) and **⋮** (Tools). Under it, when the table has a filter, a scrolling chip row:

- **Bộ lọc** (`tune`) with the number of active filters opens the filter sheet. Its name reads "Bộ lọc, {n} đang lọc".
- **Sort chip**: only an icon while the table is not sorted; the column and an arrow once it is. It opens the sort sheet.
- One chip per filter, in a fixed order (fields of `filter.search`, then columns). A filtering chip is tinted and reads "{name}: {summary}" — the same string as the query bar chip: one value → its label, several → "first +n", ranges → "01/10 – 31/10/2026", "From x" / "To y", a string or number with its operator. Chips are 32px (44px touch area) and at most 240px wide.

The **filter sheet** (bottom sheet, viewport height less 40px) replaces the side drawer. Its list shows every filter with its summary ("Tất cả" when not filtering); a row opens the filter's page. The footer has the same two places on both levels: **Hủy** on the list or **Quay lại** on a page, then **Áp dụng**. There is no ✕ and no arrow at the title, which are out of the thumb's reach. **Xóa tất cả** (list) and **Xóa** (page) sit in the header only while there is something to clear. Controls are 44px and the two boxes of a range carry floating labels (**Từ ngày** / **Đến ngày**). The operator is an [`<sd-operator-group>`](../operator/sd-operator.md#sd-operator-group): chips with an icon when the filter offers several operators, under **Điều kiện**, with **Giá trị** over the box; one read-only chip when it has a single operator; nothing when it has none. `values` show a checkbox list (a radio list for single selection) with a search box above 8 options; `lazy-values` always search. Templates (`sdTableFilterDef`, `custom` fields with a `filterDef`) and `time` columns have a row whose page shows their own control. A column hidden through the settings, or one with the same field as a field of `filter.search`, has its row and chip only while it filters. A `disabled` field is listed read-only while it has a value; a `hidden` one is not listed. The sheet works on a copy: **Áp dụng** writes every filter and reads once; on the list, **Hủy**, the scrim, a swipe down and Back drop the copy; on a page, **Quay lại**, Escape and Back return to the list with the edits kept, and **Áp dụng** applies every filter straight away; **Xóa tất cả** clears the copy only, and keeps `required` fields. A chip opens the same controls for one filter (**Xóa**, **Hủy**, **Áp dụng**).

**Callbacks on the phone.** The sheet controls edit the copy, so the filter callbacks run on **Áp dụng** (filter sheet or one-filter chip sheet), once per filter whose value changed and after the write — the same set as the query bar: column `filter.onChange(value, column, columnFilter)`, `filter.operatorChange(column, operator)` and `onChange(value)` of the fields of `filter.search`. Closing without applying calls nothing, an untouched `default` is not a change, `custom` fields are skipped, and a `time` column (edited through the column filter, which calls `filter.onChange` while editing) is not called twice. The copy keeps `Date` values (a `Date` default stays a `Date`).

The **sort sheet** lists the sortable columns, `invisible` and settings-hidden ones included (not `hidden: true`), under an **Ascending | Descending** switch. A pick sorts at once and closes; changing the direction re-sorts and stays open; **Bỏ sắp xếp** returns to no sort. Phones sort by one column; the old ascending → descending → clear cycle is gone.

**⋮** opens the Tools sheet, a phone sheet like the others (handle, title, swipe down and Back close it). **Xuất dữ liệu** shows the exports as tiles side by side with their file kind (Excel `.xlsx`, CSV `.csv`, or one full-width tile for a custom export); while an export runs its tile shows a spinner and the progress, the other exports wait, and the sheet closes when it is done. **Bảng** has the table settings as a row, marked **Đã tùy chỉnh** while the table uses a setup of its own (the same check as the settings button dot); the settings open once the sheet has closed. The autoIds are unchanged (`{autoId}-mobile-tool-export-excel`, `-tool-export-csv`, `-tool-export`, `-tool-config`). The sheet hides when nothing is left. Filter, sort and reload are no longer in it. The footer holds only the paginator.

**Pull to refresh** replaces Reload (with `reload.visible`): pull the card list down from its top by 64px and release; a round indicator turns with the pull and spins until the read is done. During the pull the page gets `overscroll-behavior-y: contain`, so the browser does not run its own pull to refresh. A pull that starts on a drag handle, while a sheet is open or with two fingers does nothing. A reload button for keyboards and screen readers sits in the top row and shows only when focused. The cards scroll with the page, not inside the table (see **Phone cards never fill** under *Row height and fill mode*).

The sheets keep focus inside, start on the sheet title (so **Xóa**, **Bỏ sắp xếp** and **Xóa tất cả** never open with a focus fill), return it to the chip or button that opened them, and handle the browser Back button (a page goes back to the list, the list closes) through `sd-modal` `closeOnNavigation: false`. Each open level pushes a history entry with the same URL and state; closing from the UI takes it back with `history.go(-n)`, unless the URL changed meanwhile. That `popstate` re-runs a route only with `onSameUrlNavigation: 'reload'`. Inside a dialog or a sheet (`.cdk-overlay-pane`) the table adds no entries: Material closes such an overlay on every `popstate`, so Back closes it as before. Closing a sheet keeps the scroll position of the page, also in an app whose router uses `scrollPositionRestoration`.

### Browsing, selection and actions

With commands configured and no selection, tapping non-interactive card content or `⋯` opens that row's commands without selecting it. Ticking a selector closes row commands and enters selection mode, even for one selected row. Body taps then toggle selection; `⋯` is hidden. Clearing the final row returns to browsing without reopening an old command.

Without row commands, body taps select immediately. `selector.single` uses radio controls and replaces the old selection; selecting the active radio again leaves it selected. Use **Clear selection** to clear it. A hidden selector has no selection control or body-selection behavior. `defaultSelected` is reflected on the first mobile render.

Mobile cards do not display **Select this page**. The shared selection API and desktop page checkbox retain their existing scope and eligibility: current-page group members and visible, loaded tree rows only. Empty eligibility remains unchecked, and page deselection retains off-page rows. **Clear selection** (`table.onClearSelection()`) clears the complete selection, including preserved rows and cached tree children.

For `preserveSelection`, provide a stable `rowKey` with server data. The summary reports the total selected count and the count on this page when they differ. Callbacks receive the complete selection, including preserved rows. Bulk eligibility is intersected over all selected rows; a bulk callback never silently receives a filtered subset. Incompatible grouped actions do not become compatible merely because they share a parent title. A row with disabled selection can still expose eligible row commands.

Row commands open directly in `SdModal` with `view="bottom-sheet"`, titled **Row actions: <row label>**. The sheet lists commands in declaration order, with group headings, disabled states, icons, semantic colors and supported HTML content. Closing it leaves selection unchanged and returns focus to the row trigger.

Only selection uses a contained `SdQuickAction`, with 16px horizontal padding. A highlighted selected count and a labelled clear icon stay centered in separate side columns; flat actions wrap into evenly aligned columns between them. **More** opens a titled `SdModal` bottom sheet for grouped or HTML actions and subsequent actions, preserving declaration order. `selector.message` is omitted on mobile. The full total/on-page summary remains available through the bar's accessible name and a polite live region. The count and clear route remain available without bulk actions. Closing the sheet preserves selection.

The card list sits on a low surface (`--sd-surface-muted` 35% over `--sd-surface`) with `8px 12px` padding and 8px between cards; cards have a 1px `--sd-border` border and 12px corners. A selected card has a primary border and a light primary background.

The footer holds only the shared paginator. After a page change, the page or the box that scrolls moves up to the top of the table when that top is out of view, and the focus stays on the paginator. A scrolling box with a sticky header can set `scroll-padding-top` to its height. `reload()` and pull to refresh keep the position, and so does a table on desktop. **⋮** in the top row opens **Table tools**, a Core bottom sheet with export (two choices laid out flat) and configuration; filters, sort and reload have their own places (see [Filters, sort and tools on phones](#filters-sort-and-tools-on-phones)).

Changing data, filtering, paging or calling `table.detectChanges()` after an in-place edit invalidates row commands. Async `hidden` results are tied to their row and render revision. Renderer changes, owner destruction and enclosing Core modal/drawer closure dismiss owned sheets. Tables keep independent state even when Material replaces a previously open sheet.

### Async results belong to the consumer

Row callbacks still receive `row`; bulk callbacks receive `selectedRows`. Existing `void` callbacks remain supported. If a callback returns a Promise, duplicate actions are disabled until it settles; rejection shows an error and retains selection. Core does not interpret success or clear selection automatically, even after a resolved Promise.

After successful processing, update your business data and `await table.reload()`; use `table.detectChanges()` if only in-place display/eligibility values changed. Call `table.onClearSelection()` only when the application intends to clear everything. For partial success with preservation, remove only confirmed successes using the existing selection API before reloading:

```ts
const succeededIds = new Set(result.succeededIds); // authoritative server outcome
for (const row of table.selectedTableItems()) {
  if (succeededIds.has(row.data.id)) {
    row.meta.selector!.isSelected = false;
    table.onSelect(row); // updates the preserved map, including rows outside this page
  }
}
await table.reload(); // failed rows remain selected when preserveSelection is enabled
```

The consumer owns error reporting, retries and `defaultSelected` predicates; update a default predicate too if it would otherwise reselect a processed row on a new load.

### Desktop-to-mobile mapping

| Feature / slot | Card view |
| --- | --- |
| Columns, `sdTableCellDef`, `sdTableTitleDef` | Columns continue to define filters, sort, configuration and export. The mobile row template supplies the body instead of desktop cell templates. Custom titles remain in footer/configuration; the sort menu uses column title text. |
| `sdTableFilterDef`, inline filters | Filter chips under the search and the two-level filter sheet, sharing the same values and operators. The fields of `filter.search` are there too, except the keyword and the `required` selects, which stay in the row above the cards. Templates and `time` columns open their own control from the sheet. |
| Sort | The sort sheet (sort chip, or `swap_vert` in the top row without a chip row) sets one column and a direction through the same `MatSort` and request fields. Sortable leaf columns are listed, `invisible` and settings-hidden ones included. |
| Pagination, reload, configuration, export | Paginator below the list; ⋮ in the top row opens export and configuration; pull to refresh reloads. Export uses business rows and configured columns, never card DOM. |
| `sdTableCommandHeaderDef` | Centered above the card list. |
| `sdTableFooterDef` | Labelled summary below cards; the original `{ items, column }` scope is unchanged (`items` are current-page `SdTableItem` wrappers). |
| `sdTableExpandDef` | **Chi tiết** line at the end of the card and the detail block under it; keeps its existing `{ item: SdTableItem }` context, `always`, `multiple`, disabled and async behavior. |
| `sdTableGroupDef` | Separate group header using the existing group context and selection/expand controls. |
| Tree | Indentation, level labels and separate expand/collapse controls; lazy children are fetched only on expansion. |
| Reorder | Dedicated CDK drag handle; respects existing disabled/group/tree scope and callbacks. |
| `[sdTableTop]` | Remains above the table content. |

The action bar keeps a layout footprint inside the owning scroll container, so the final card and paginator remain reachable. It follows Core theme tokens and safe-area insets. Applications with their own bottom navigation may set `--sd-table-mobile-bottom-offset` on the table to the occupied height. Template authors should allow wrapping and provide their own null-value presentation, as in the example.

### Selection toolbar layout

The selected-state icon uses the success color. The phone selection bar sits 12px off both screen edges, and its count uses the primary light color.

The desktop selection toolbar reserves space inside its table, immediately above the pagination footer. It does not float over the page. A single message shows the selection count; a custom `selector.message` is preserved verbatim, without another count badge.

The first two permitted actions remain visible as `sd-button size="sm"`; additional actions appear under More. Existing child groups keep their labels and allowed children. The action resolver and callbacks still use the complete selection. The clear-selection control has an accessible name, and action autoIds retain their filtered action indexes. The toolbar wraps on narrow screens. Existing row-command sizing is unchanged.


### Action Popover dùng chung

Desktop command children, selection actions (children/overflow) và menu export Excel/CSV dùng capability Action Popover của SdButton. Consumer giữ nguyên option/model: icon ánh xạ prefixIcon, title thành label, color/fontSet/tooltip và callback dùng dữ liệu row/selection hiện tại. Command hidden/disabled và selection eligibility vẫn do Table xử lý; primitive không giữ row context. Popup riêng sd-table-action-menu đã được bỏ.

Mobile action modal vẫn giữ busy/error/closeBeforeRun và responsive behavior hiện có. Menu cấu hình filter không thuộc thay đổi này. Vùng thông báo/action khi chọn dòng vẫn có padding ngang 8px.

Command có menu con dùng icon-only trigger không kèm chevron, giữ footprint 24px. Action overflow dùng suffixIcon more_horiz thay chevron; action có label và không có suffixIcon vẫn dùng chevron mặc định của sd-button.
