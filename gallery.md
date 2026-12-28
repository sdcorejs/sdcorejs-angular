# Ảnh, DOM và cây trợ năng Chrome

Từng hàng mở tệp JSON của lần chạy và ảnh theo thứ tự thao tác. Trong các ca kiểm tra ô nhập, xem `focusedControl.name` của Chrome cùng `playwrightName`, `sources` và `dom`. Tên rỗng ở bản 22.3.15 là kết quả tái hiện trước khi sửa.

## npm 22.3.15 · nhập trước khi dịch

| Luồng và dữ liệu | Ảnh |
| --- | --- |
| [cards-field](ui/before/field-early/cards-field/accessibility.json) | [01-opener](ui/before/field-early/cards-field/01-opener.png) · [03-empty](ui/before/field-early/cards-field/03-empty.png) · [04-typed](ui/before/field-early/cards-field/04-typed.png) · [05-translated](ui/before/field-early/cards-field/05-translated.png) · [06-refocus](ui/before/field-early/cards-field/06-refocus.png) · [07-refresh-ax](ui/before/field-early/cards-field/07-refresh-ax.png) |
| [table-field](ui/before/field-early/table-field/accessibility.json) | [01-opener](ui/before/field-early/table-field/01-opener.png) · [02-all](ui/before/field-early/table-field/02-all.png) · [03-empty](ui/before/field-early/table-field/03-empty.png) · [04-typed](ui/before/field-early/table-field/04-typed.png) · [05-translated](ui/before/field-early/table-field/05-translated.png) · [06-refocus](ui/before/field-early/table-field/06-refocus.png) · [07-refresh-ax](ui/before/field-early/table-field/07-refresh-ax.png) |

## npm 22.3.15 · chờ dịch rồi nhập

| Luồng và dữ liệu | Ảnh |
| --- | --- |
| [cards-field](ui/before/field-empty/cards-field/accessibility.json) | [01-opener](ui/before/field-empty/cards-field/01-opener.png) · [03-empty](ui/before/field-empty/cards-field/03-empty.png) · [05-translated](ui/before/field-empty/cards-field/05-translated.png) · [06-typed-late](ui/before/field-empty/cards-field/06-typed-late.png) |
| [table-field](ui/before/field-empty/table-field/accessibility.json) | [01-opener](ui/before/field-empty/table-field/01-opener.png) · [02-all](ui/before/field-empty/table-field/02-all.png) · [03-empty](ui/before/field-empty/table-field/03-empty.png) · [05-translated](ui/before/field-empty/table-field/05-translated.png) · [06-typed-late](ui/before/field-empty/table-field/06-typed-late.png) |

## npm 22.3.15 · mở sau khi dịch

| Luồng và dữ liệu | Ảnh |
| --- | --- |
| [cards-field](ui/before/field-reference/cards-field/accessibility.json) | [01-opener](ui/before/field-reference/cards-field/01-opener.png) · [03-empty](ui/before/field-reference/cards-field/03-empty.png) · [04-typed](ui/before/field-reference/cards-field/04-typed.png) |
| [table-field](ui/before/field-reference/table-field/accessibility.json) | [01-opener](ui/before/field-reference/table-field/01-opener.png) · [02-all](ui/before/field-reference/table-field/02-all.png) · [03-empty](ui/before/field-reference/table-field/03-empty.png) · [04-typed](ui/before/field-reference/table-field/04-typed.png) |

## v19 · PR #246 · nhập trước khi dịch

| Luồng và dữ liệu | Ảnh |
| --- | --- |
| [cards-field](ui/v19/field-early/cards-field/accessibility.json) | [01-opener](ui/v19/field-early/cards-field/01-opener.png) · [03-empty](ui/v19/field-early/cards-field/03-empty.png) · [04-typed](ui/v19/field-early/cards-field/04-typed.png) · [05-translated](ui/v19/field-early/cards-field/05-translated.png) · [06-refocus](ui/v19/field-early/cards-field/06-refocus.png) · [07-refresh-ax](ui/v19/field-early/cards-field/07-refresh-ax.png) · [08-en](ui/v19/field-early/cards-field/08-en.png) · [09-vi](ui/v19/field-early/cards-field/09-vi.png) |
| [table-field](ui/v19/field-early/table-field/accessibility.json) | [01-opener](ui/v19/field-early/table-field/01-opener.png) · [02-all](ui/v19/field-early/table-field/02-all.png) · [03-empty](ui/v19/field-early/table-field/03-empty.png) · [04-typed](ui/v19/field-early/table-field/04-typed.png) · [05-translated](ui/v19/field-early/table-field/05-translated.png) · [06-refocus](ui/v19/field-early/table-field/06-refocus.png) · [07-refresh-ax](ui/v19/field-early/table-field/07-refresh-ax.png) · [08-en](ui/v19/field-early/table-field/08-en.png) · [09-vi](ui/v19/field-early/table-field/09-vi.png) |

## v19 · PR #246 · chờ dịch rồi nhập

| Luồng và dữ liệu | Ảnh |
| --- | --- |
| [cards-field](ui/v19/field-empty/cards-field/accessibility.json) | [01-opener](ui/v19/field-empty/cards-field/01-opener.png) · [03-empty](ui/v19/field-empty/cards-field/03-empty.png) · [05-translated](ui/v19/field-empty/cards-field/05-translated.png) · [06-typed-late](ui/v19/field-empty/cards-field/06-typed-late.png) · [08-en](ui/v19/field-empty/cards-field/08-en.png) · [09-vi](ui/v19/field-empty/cards-field/09-vi.png) |
| [table-field](ui/v19/field-empty/table-field/accessibility.json) | [01-opener](ui/v19/field-empty/table-field/01-opener.png) · [02-all](ui/v19/field-empty/table-field/02-all.png) · [03-empty](ui/v19/field-empty/table-field/03-empty.png) · [05-translated](ui/v19/field-empty/table-field/05-translated.png) · [06-typed-late](ui/v19/field-empty/table-field/06-typed-late.png) · [08-en](ui/v19/field-empty/table-field/08-en.png) · [09-vi](ui/v19/field-empty/table-field/09-vi.png) |

## v19 · PR #246 · mở sau khi dịch

| Luồng và dữ liệu | Ảnh |
| --- | --- |
| [cards-field](ui/v19/field-reference/cards-field/accessibility.json) | [01-opener](ui/v19/field-reference/cards-field/01-opener.png) · [03-empty](ui/v19/field-reference/cards-field/03-empty.png) · [04-typed](ui/v19/field-reference/cards-field/04-typed.png) |
| [table-field](ui/v19/field-reference/table-field/accessibility.json) | [01-opener](ui/v19/field-reference/table-field/01-opener.png) · [02-all](ui/v19/field-reference/table-field/02-all.png) · [03-empty](ui/v19/field-reference/table-field/03-empty.png) · [04-typed](ui/v19/field-reference/table-field/04-typed.png) |

## v20 · PR #246 · nhập trước khi dịch

| Luồng và dữ liệu | Ảnh |
| --- | --- |
| [cards-field](ui/v20/field-early/cards-field/accessibility.json) | [01-opener](ui/v20/field-early/cards-field/01-opener.png) · [03-empty](ui/v20/field-early/cards-field/03-empty.png) · [04-typed](ui/v20/field-early/cards-field/04-typed.png) · [05-translated](ui/v20/field-early/cards-field/05-translated.png) · [06-refocus](ui/v20/field-early/cards-field/06-refocus.png) · [07-refresh-ax](ui/v20/field-early/cards-field/07-refresh-ax.png) · [08-en](ui/v20/field-early/cards-field/08-en.png) · [09-vi](ui/v20/field-early/cards-field/09-vi.png) |
| [table-field](ui/v20/field-early/table-field/accessibility.json) | [01-opener](ui/v20/field-early/table-field/01-opener.png) · [02-all](ui/v20/field-early/table-field/02-all.png) · [03-empty](ui/v20/field-early/table-field/03-empty.png) · [04-typed](ui/v20/field-early/table-field/04-typed.png) · [05-translated](ui/v20/field-early/table-field/05-translated.png) · [06-refocus](ui/v20/field-early/table-field/06-refocus.png) · [07-refresh-ax](ui/v20/field-early/table-field/07-refresh-ax.png) · [08-en](ui/v20/field-early/table-field/08-en.png) · [09-vi](ui/v20/field-early/table-field/09-vi.png) |

## v20 · PR #246 · chờ dịch rồi nhập

| Luồng và dữ liệu | Ảnh |
| --- | --- |
| [cards-field](ui/v20/field-empty/cards-field/accessibility.json) | [01-opener](ui/v20/field-empty/cards-field/01-opener.png) · [03-empty](ui/v20/field-empty/cards-field/03-empty.png) · [05-translated](ui/v20/field-empty/cards-field/05-translated.png) · [06-typed-late](ui/v20/field-empty/cards-field/06-typed-late.png) · [08-en](ui/v20/field-empty/cards-field/08-en.png) · [09-vi](ui/v20/field-empty/cards-field/09-vi.png) |
| [table-field](ui/v20/field-empty/table-field/accessibility.json) | [01-opener](ui/v20/field-empty/table-field/01-opener.png) · [02-all](ui/v20/field-empty/table-field/02-all.png) · [03-empty](ui/v20/field-empty/table-field/03-empty.png) · [05-translated](ui/v20/field-empty/table-field/05-translated.png) · [06-typed-late](ui/v20/field-empty/table-field/06-typed-late.png) · [08-en](ui/v20/field-empty/table-field/08-en.png) · [09-vi](ui/v20/field-empty/table-field/09-vi.png) |

## v20 · PR #246 · mở sau khi dịch

| Luồng và dữ liệu | Ảnh |
| --- | --- |
| [cards-field](ui/v20/field-reference/cards-field/accessibility.json) | [01-opener](ui/v20/field-reference/cards-field/01-opener.png) · [03-empty](ui/v20/field-reference/cards-field/03-empty.png) · [04-typed](ui/v20/field-reference/cards-field/04-typed.png) |
| [table-field](ui/v20/field-reference/table-field/accessibility.json) | [01-opener](ui/v20/field-reference/table-field/01-opener.png) · [02-all](ui/v20/field-reference/table-field/02-all.png) · [03-empty](ui/v20/field-reference/table-field/03-empty.png) · [04-typed](ui/v20/field-reference/table-field/04-typed.png) |

## v21 · PR #246 · nhập trước khi dịch

| Luồng và dữ liệu | Ảnh |
| --- | --- |
| [cards-field](ui/v21/field-early/cards-field/accessibility.json) | [01-opener](ui/v21/field-early/cards-field/01-opener.png) · [03-empty](ui/v21/field-early/cards-field/03-empty.png) · [04-typed](ui/v21/field-early/cards-field/04-typed.png) · [05-translated](ui/v21/field-early/cards-field/05-translated.png) · [06-refocus](ui/v21/field-early/cards-field/06-refocus.png) · [07-refresh-ax](ui/v21/field-early/cards-field/07-refresh-ax.png) · [08-en](ui/v21/field-early/cards-field/08-en.png) · [09-vi](ui/v21/field-early/cards-field/09-vi.png) |
| [table-field](ui/v21/field-early/table-field/accessibility.json) | [01-opener](ui/v21/field-early/table-field/01-opener.png) · [02-all](ui/v21/field-early/table-field/02-all.png) · [03-empty](ui/v21/field-early/table-field/03-empty.png) · [04-typed](ui/v21/field-early/table-field/04-typed.png) · [05-translated](ui/v21/field-early/table-field/05-translated.png) · [06-refocus](ui/v21/field-early/table-field/06-refocus.png) · [07-refresh-ax](ui/v21/field-early/table-field/07-refresh-ax.png) · [08-en](ui/v21/field-early/table-field/08-en.png) · [09-vi](ui/v21/field-early/table-field/09-vi.png) |

## v21 · PR #246 · chờ dịch rồi nhập

| Luồng và dữ liệu | Ảnh |
| --- | --- |
| [cards-field](ui/v21/field-empty/cards-field/accessibility.json) | [01-opener](ui/v21/field-empty/cards-field/01-opener.png) · [03-empty](ui/v21/field-empty/cards-field/03-empty.png) · [05-translated](ui/v21/field-empty/cards-field/05-translated.png) · [06-typed-late](ui/v21/field-empty/cards-field/06-typed-late.png) · [08-en](ui/v21/field-empty/cards-field/08-en.png) · [09-vi](ui/v21/field-empty/cards-field/09-vi.png) |
| [table-field](ui/v21/field-empty/table-field/accessibility.json) | [01-opener](ui/v21/field-empty/table-field/01-opener.png) · [02-all](ui/v21/field-empty/table-field/02-all.png) · [03-empty](ui/v21/field-empty/table-field/03-empty.png) · [05-translated](ui/v21/field-empty/table-field/05-translated.png) · [06-typed-late](ui/v21/field-empty/table-field/06-typed-late.png) · [08-en](ui/v21/field-empty/table-field/08-en.png) · [09-vi](ui/v21/field-empty/table-field/09-vi.png) |

## v21 · PR #246 · mở sau khi dịch

| Luồng và dữ liệu | Ảnh |
| --- | --- |
| [cards-field](ui/v21/field-reference/cards-field/accessibility.json) | [01-opener](ui/v21/field-reference/cards-field/01-opener.png) · [03-empty](ui/v21/field-reference/cards-field/03-empty.png) · [04-typed](ui/v21/field-reference/cards-field/04-typed.png) |
| [table-field](ui/v21/field-reference/table-field/accessibility.json) | [01-opener](ui/v21/field-reference/table-field/01-opener.png) · [02-all](ui/v21/field-reference/table-field/02-all.png) · [03-empty](ui/v21/field-reference/table-field/03-empty.png) · [04-typed](ui/v21/field-reference/table-field/04-typed.png) |

## v22 · PR #246 · nhập trước khi dịch

| Luồng và dữ liệu | Ảnh |
| --- | --- |
| [cards-field](ui/v22/field-early/cards-field/accessibility.json) | [01-opener](ui/v22/field-early/cards-field/01-opener.png) · [03-empty](ui/v22/field-early/cards-field/03-empty.png) · [04-typed](ui/v22/field-early/cards-field/04-typed.png) · [05-translated](ui/v22/field-early/cards-field/05-translated.png) · [06-refocus](ui/v22/field-early/cards-field/06-refocus.png) · [07-refresh-ax](ui/v22/field-early/cards-field/07-refresh-ax.png) · [08-en](ui/v22/field-early/cards-field/08-en.png) · [09-vi](ui/v22/field-early/cards-field/09-vi.png) |
| [table-field](ui/v22/field-early/table-field/accessibility.json) | [01-opener](ui/v22/field-early/table-field/01-opener.png) · [02-all](ui/v22/field-early/table-field/02-all.png) · [03-empty](ui/v22/field-early/table-field/03-empty.png) · [04-typed](ui/v22/field-early/table-field/04-typed.png) · [05-translated](ui/v22/field-early/table-field/05-translated.png) · [06-refocus](ui/v22/field-early/table-field/06-refocus.png) · [07-refresh-ax](ui/v22/field-early/table-field/07-refresh-ax.png) · [08-en](ui/v22/field-early/table-field/08-en.png) · [09-vi](ui/v22/field-early/table-field/09-vi.png) |

## v22 · PR #246 · chờ dịch rồi nhập

| Luồng và dữ liệu | Ảnh |
| --- | --- |
| [cards-field](ui/v22/field-empty/cards-field/accessibility.json) | [01-opener](ui/v22/field-empty/cards-field/01-opener.png) · [03-empty](ui/v22/field-empty/cards-field/03-empty.png) · [05-translated](ui/v22/field-empty/cards-field/05-translated.png) · [06-typed-late](ui/v22/field-empty/cards-field/06-typed-late.png) · [08-en](ui/v22/field-empty/cards-field/08-en.png) · [09-vi](ui/v22/field-empty/cards-field/09-vi.png) |
| [table-field](ui/v22/field-empty/table-field/accessibility.json) | [01-opener](ui/v22/field-empty/table-field/01-opener.png) · [02-all](ui/v22/field-empty/table-field/02-all.png) · [03-empty](ui/v22/field-empty/table-field/03-empty.png) · [05-translated](ui/v22/field-empty/table-field/05-translated.png) · [06-typed-late](ui/v22/field-empty/table-field/06-typed-late.png) · [08-en](ui/v22/field-empty/table-field/08-en.png) · [09-vi](ui/v22/field-empty/table-field/09-vi.png) |

## v22 · PR #246 · mở sau khi dịch

| Luồng và dữ liệu | Ảnh |
| --- | --- |
| [cards-field](ui/v22/field-reference/cards-field/accessibility.json) | [01-opener](ui/v22/field-reference/cards-field/01-opener.png) · [03-empty](ui/v22/field-reference/cards-field/03-empty.png) · [04-typed](ui/v22/field-reference/cards-field/04-typed.png) |
| [table-field](ui/v22/field-reference/table-field/accessibility.json) | [01-opener](ui/v22/field-reference/table-field/01-opener.png) · [02-all](ui/v22/field-reference/table-field/02-all.png) · [03-empty](ui/v22/field-reference/table-field/03-empty.png) · [04-typed](ui/v22/field-reference/table-field/04-typed.png) |

## v22 · Nhãn ô nhập theo ngôn ngữ và ngưỡng hiển thị mobile

| Luồng và dữ liệu | Ảnh |
| --- | --- |
| [1024x768/vi-cards](ui/extras/sizes/1024x768/vi-cards/accessibility.json) | [01-wait](ui/extras/sizes/1024x768/vi-cards/01-wait.png) · [02-ready](ui/extras/sizes/1024x768/vi-cards/02-ready.png) |
| [1024x768/vi-table](ui/extras/sizes/1024x768/vi-table/accessibility.json) | [01-wait](ui/extras/sizes/1024x768/vi-table/01-wait.png) · [02-ready](ui/extras/sizes/1024x768/vi-table/02-ready.png) |
| [320x640/vi-cards](ui/extras/sizes/320x640/vi-cards/accessibility.json) | [01-wait](ui/extras/sizes/320x640/vi-cards/01-wait.png) · [02-ready](ui/extras/sizes/320x640/vi-cards/02-ready.png) |
| [320x640/vi-table](ui/extras/sizes/320x640/vi-table/accessibility.json) | [01-wait](ui/extras/sizes/320x640/vi-table/01-wait.png) · [02-ready](ui/extras/sizes/320x640/vi-table/02-ready.png) |
| [412x839/en-cards](ui/extras/sizes/412x839/en-cards/accessibility.json) | [01-wait](ui/extras/sizes/412x839/en-cards/01-wait.png) · [02-ready](ui/extras/sizes/412x839/en-cards/02-ready.png) |
| [412x839/en-table](ui/extras/sizes/412x839/en-table/accessibility.json) | [01-wait](ui/extras/sizes/412x839/en-table/01-wait.png) · [02-ready](ui/extras/sizes/412x839/en-table/02-ready.png) |
| [412x839/ja-cards](ui/extras/sizes/412x839/ja-cards/accessibility.json) | [01-wait](ui/extras/sizes/412x839/ja-cards/01-wait.png) · [02-ready](ui/extras/sizes/412x839/ja-cards/02-ready.png) |
| [412x839/ja-table](ui/extras/sizes/412x839/ja-table/accessibility.json) | [01-wait](ui/extras/sizes/412x839/ja-table/01-wait.png) · [02-ready](ui/extras/sizes/412x839/ja-table/02-ready.png) |
| [412x839/ko-cards](ui/extras/sizes/412x839/ko-cards/accessibility.json) | [01-wait](ui/extras/sizes/412x839/ko-cards/01-wait.png) · [02-ready](ui/extras/sizes/412x839/ko-cards/02-ready.png) |
| [412x839/ko-table](ui/extras/sizes/412x839/ko-table/accessibility.json) | [01-wait](ui/extras/sizes/412x839/ko-table/01-wait.png) · [02-ready](ui/extras/sizes/412x839/ko-table/02-ready.png) |
| [412x839/vi-cards](ui/extras/sizes/412x839/vi-cards/accessibility.json) | [01-wait](ui/extras/sizes/412x839/vi-cards/01-wait.png) · [02-ready](ui/extras/sizes/412x839/vi-cards/02-ready.png) |
| [412x839/vi-table](ui/extras/sizes/412x839/vi-table/accessibility.json) | [01-wait](ui/extras/sizes/412x839/vi-table/01-wait.png) · [02-ready](ui/extras/sizes/412x839/vi-table/02-ready.png) |
| [412x839/zh-cards](ui/extras/sizes/412x839/zh-cards/accessibility.json) | [01-wait](ui/extras/sizes/412x839/zh-cards/01-wait.png) · [02-ready](ui/extras/sizes/412x839/zh-cards/02-ready.png) |
| [412x839/zh-table](ui/extras/sizes/412x839/zh-table/accessibility.json) | [01-wait](ui/extras/sizes/412x839/zh-table/01-wait.png) · [02-ready](ui/extras/sizes/412x839/zh-table/02-ready.png) |
| [767x1024/vi-cards](ui/extras/sizes/767x1024/vi-cards/accessibility.json) | [01-wait](ui/extras/sizes/767x1024/vi-cards/01-wait.png) · [02-ready](ui/extras/sizes/767x1024/vi-cards/02-ready.png) |
| [767x1024/vi-table](ui/extras/sizes/767x1024/vi-table/accessibility.json) | [01-wait](ui/extras/sizes/767x1024/vi-table/01-wait.png) · [02-ready](ui/extras/sizes/767x1024/vi-table/02-ready.png) |
| [768x1024/vi-cards](ui/extras/sizes/768x1024/vi-cards/accessibility.json) | [01-wait](ui/extras/sizes/768x1024/vi-cards/01-wait.png) · [02-ready](ui/extras/sizes/768x1024/vi-cards/02-ready.png) |
| [768x1024/vi-table](ui/extras/sizes/768x1024/vi-table/accessibility.json) | [01-wait](ui/extras/sizes/768x1024/vi-table/01-wait.png) · [02-ready](ui/extras/sizes/768x1024/vi-table/02-ready.png) |

## v22 · Nhãn trên trường số, ngày, ngày giờ và văn bản có chọn toán tử

| Luồng và dữ liệu | Ảnh |
| --- | --- |
| [date](ui/extras/kinds/date/accessibility.json) | [01-pending](ui/extras/kinds/date/01-pending.png) · [02-loaded](ui/extras/kinds/date/02-loaded.png) · [03-english](ui/extras/kinds/date/03-english.png) |
| [datetime](ui/extras/kinds/datetime/accessibility.json) | [01-pending](ui/extras/kinds/datetime/01-pending.png) · [02-loaded](ui/extras/kinds/datetime/02-loaded.png) · [03-english](ui/extras/kinds/datetime/03-english.png) |
| [number](ui/extras/kinds/number/accessibility.json) | [01-pending](ui/extras/kinds/number/01-pending.png) · [02-loaded](ui/extras/kinds/number/02-loaded.png) · [03-english](ui/extras/kinds/number/03-english.png) |
| [operators](ui/extras/kinds/operators/accessibility.json) | [01-pending](ui/extras/kinds/operators/01-pending.png) · [02-loaded](ui/extras/kinds/operators/02-loaded.png) · [03-english](ui/extras/kinds/operators/03-english.png) |

## v22 · Nhập, quay lại, áp dụng và xác nhận kết quả lọc

| Luồng và dữ liệu | Ảnh |
| --- | --- |
| [cards-field](ui/extras/edits/cards-field/accessibility.json) | [01-opener](ui/extras/edits/cards-field/01-opener.png) · [03-field](ui/extras/edits/cards-field/03-field.png) · [05-translated](ui/extras/edits/cards-field/05-translated.png) · [07-filtered](ui/extras/edits/cards-field/07-filtered.png) |
| [table-all](ui/extras/edits/table-all/accessibility.json) | [01-opener](ui/extras/edits/table-all/01-opener.png) · [02-all](ui/extras/edits/table-all/02-all.png) · [03-field](ui/extras/edits/table-all/03-field.png) · [04-return](ui/extras/edits/table-all/04-return.png) · [05-translated](ui/extras/edits/table-all/05-translated.png) · [07-filtered](ui/extras/edits/table-all/07-filtered.png) |
| [table-field](ui/extras/edits/table-field/accessibility.json) | [01-opener](ui/extras/edits/table-field/01-opener.png) · [02-all](ui/extras/edits/table-field/02-all.png) · [03-field](ui/extras/edits/table-field/03-field.png) · [05-translated](ui/extras/edits/table-field/05-translated.png) · [06-return-vi](ui/extras/edits/table-field/06-return-vi.png) · [07-filtered](ui/extras/edits/table-field/07-filtered.png) |

## v22 · Tên của nút mở, hộp thoại và tiêu điểm

| Luồng và dữ liệu | Ảnh |
| --- | --- |
| [cards](ui/extras/sheet/cards/accessibility.json) | [01-opener](ui/extras/sheet/cards/01-opener.png) · [02-wait](ui/extras/sheet/cards/02-wait.png) · [03-loaded](ui/extras/sheet/cards/03-loaded.png) · [04-escape](ui/extras/sheet/cards/04-escape.png) |
| [table](ui/extras/sheet/table/accessibility.json) | [01-opener](ui/extras/sheet/table/01-opener.png) · [02-wait](ui/extras/sheet/table/02-wait.png) · [03-loaded](ui/extras/sheet/table/03-loaded.png) · [04-escape](ui/extras/sheet/table/04-escape.png) |

## v22 · Mở, hủy, lọc, xóa, desktop và tắt lọc

| Luồng và dữ liệu | Ảnh |
| --- | --- |
| [desktop/cards-cold](ui/extras/filter/desktop/cards-cold/accessibility.json) | [01-no-opener](ui/extras/filter/desktop/cards-cold/01-no-opener.png) |
| [desktop/cards-disabled](ui/extras/filter/desktop/cards-disabled/accessibility.json) | [01-no-opener](ui/extras/filter/desktop/cards-disabled/01-no-opener.png) |
| [desktop/table-cold](ui/extras/filter/desktop/table-cold/accessibility.json) | [01-no-opener](ui/extras/filter/desktop/table-cold/01-no-opener.png) |
| [desktop/table-disabled](ui/extras/filter/desktop/table-disabled/accessibility.json) | [01-no-opener](ui/extras/filter/desktop/table-disabled/01-no-opener.png) |
| [pixel7/cards-cold](ui/extras/filter/pixel7/cards-cold/accessibility.json) | [02-ready](ui/extras/filter/pixel7/cards-cold/02-ready.png) · [03-focus](ui/extras/filter/pixel7/cards-cold/03-focus.png) · [04-enter](ui/extras/filter/pixel7/cards-cold/04-enter.png) · [05-escape](ui/extras/filter/pixel7/cards-cold/05-escape.png) · [06-en](ui/extras/filter/pixel7/cards-cold/06-en.png) · [07-touch](ui/extras/filter/pixel7/cards-cold/07-touch.png) · [08-cancel](ui/extras/filter/pixel7/cards-cold/08-cancel.png) · [09-code](ui/extras/filter/pixel7/cards-cold/09-code.png) · [10-one](ui/extras/filter/pixel7/cards-cold/10-one.png) · [11-one-en](ui/extras/filter/pixel7/cards-cold/11-one-en.png) · [12-applied](ui/extras/filter/pixel7/cards-cold/12-applied.png) · [13-draft](ui/extras/filter/pixel7/cards-cold/13-draft.png) · [14-clear](ui/extras/filter/pixel7/cards-cold/14-clear.png) |
| [pixel7/cards-disabled](ui/extras/filter/pixel7/cards-disabled/accessibility.json) | [01-no-opener](ui/extras/filter/pixel7/cards-disabled/01-no-opener.png) |
| [pixel7/cards-slow](ui/extras/filter/pixel7/cards-slow/accessibility.json) | [01-pending](ui/extras/filter/pixel7/cards-slow/01-pending.png) · [02-ready](ui/extras/filter/pixel7/cards-slow/02-ready.png) · [03-focus](ui/extras/filter/pixel7/cards-slow/03-focus.png) · [04-enter](ui/extras/filter/pixel7/cards-slow/04-enter.png) · [05-escape](ui/extras/filter/pixel7/cards-slow/05-escape.png) · [06-en](ui/extras/filter/pixel7/cards-slow/06-en.png) · [07-touch](ui/extras/filter/pixel7/cards-slow/07-touch.png) · [08-cancel](ui/extras/filter/pixel7/cards-slow/08-cancel.png) |
| [pixel7/table-cold](ui/extras/filter/pixel7/table-cold/accessibility.json) | [02-ready](ui/extras/filter/pixel7/table-cold/02-ready.png) · [03-focus](ui/extras/filter/pixel7/table-cold/03-focus.png) · [04-enter](ui/extras/filter/pixel7/table-cold/04-enter.png) · [05-escape](ui/extras/filter/pixel7/table-cold/05-escape.png) · [06-en](ui/extras/filter/pixel7/table-cold/06-en.png) · [07-touch](ui/extras/filter/pixel7/table-cold/07-touch.png) · [08-cancel](ui/extras/filter/pixel7/table-cold/08-cancel.png) |
| [pixel7/table-disabled](ui/extras/filter/pixel7/table-disabled/accessibility.json) | [01-no-opener](ui/extras/filter/pixel7/table-disabled/01-no-opener.png) |
| [pixel7/table-slow](ui/extras/filter/pixel7/table-slow/accessibility.json) | [01-pending](ui/extras/filter/pixel7/table-slow/01-pending.png) · [02-ready](ui/extras/filter/pixel7/table-slow/02-ready.png) · [03-focus](ui/extras/filter/pixel7/table-slow/03-focus.png) · [04-enter](ui/extras/filter/pixel7/table-slow/04-enter.png) · [05-escape](ui/extras/filter/pixel7/table-slow/05-escape.png) · [06-en](ui/extras/filter/pixel7/table-slow/06-en.png) · [07-touch](ui/extras/filter/pixel7/table-slow/07-touch.png) · [08-cancel](ui/extras/filter/pixel7/table-slow/08-cancel.png) |

## v22 · Mở và đổi ngôn ngữ, bảng và thẻ trên hai kích thước

| Luồng và dữ liệu | Ảnh |
| --- | --- |
| [desktop/en-cards](ui/extras/locales/desktop/en-cards/accessibility.json) | [01-wait](ui/extras/locales/desktop/en-cards/01-wait.png) · [02-ready](ui/extras/locales/desktop/en-cards/02-ready.png) |
| [desktop/en-table](ui/extras/locales/desktop/en-table/accessibility.json) | [01-wait](ui/extras/locales/desktop/en-table/01-wait.png) · [02-ready](ui/extras/locales/desktop/en-table/02-ready.png) |
| [desktop/ja-cards](ui/extras/locales/desktop/ja-cards/accessibility.json) | [01-wait](ui/extras/locales/desktop/ja-cards/01-wait.png) · [02-ready](ui/extras/locales/desktop/ja-cards/02-ready.png) |
| [desktop/ja-table](ui/extras/locales/desktop/ja-table/accessibility.json) | [01-wait](ui/extras/locales/desktop/ja-table/01-wait.png) · [02-ready](ui/extras/locales/desktop/ja-table/02-ready.png) |
| [desktop/ko-cards](ui/extras/locales/desktop/ko-cards/accessibility.json) | [01-wait](ui/extras/locales/desktop/ko-cards/01-wait.png) · [02-ready](ui/extras/locales/desktop/ko-cards/02-ready.png) |
| [desktop/ko-table](ui/extras/locales/desktop/ko-table/accessibility.json) | [01-wait](ui/extras/locales/desktop/ko-table/01-wait.png) · [02-ready](ui/extras/locales/desktop/ko-table/02-ready.png) |
| [desktop/vi-cards](ui/extras/locales/desktop/vi-cards/accessibility.json) | [01-wait](ui/extras/locales/desktop/vi-cards/01-wait.png) · [02-ready](ui/extras/locales/desktop/vi-cards/02-ready.png) |
| [desktop/vi-table](ui/extras/locales/desktop/vi-table/accessibility.json) | [01-wait](ui/extras/locales/desktop/vi-table/01-wait.png) · [02-ready](ui/extras/locales/desktop/vi-table/02-ready.png) |
| [desktop/zh-cards](ui/extras/locales/desktop/zh-cards/accessibility.json) | [01-wait](ui/extras/locales/desktop/zh-cards/01-wait.png) · [02-ready](ui/extras/locales/desktop/zh-cards/02-ready.png) |
| [desktop/zh-table](ui/extras/locales/desktop/zh-table/accessibility.json) | [01-wait](ui/extras/locales/desktop/zh-table/01-wait.png) · [02-ready](ui/extras/locales/desktop/zh-table/02-ready.png) |
| [pixel7/en-cards](ui/extras/locales/pixel7/en-cards/accessibility.json) | [01-wait](ui/extras/locales/pixel7/en-cards/01-wait.png) · [02-ready](ui/extras/locales/pixel7/en-cards/02-ready.png) · [03-space](ui/extras/locales/pixel7/en-cards/03-space.png) · [04-escape](ui/extras/locales/pixel7/en-cards/04-escape.png) · [05-switch](ui/extras/locales/pixel7/en-cards/05-switch.png) |
| [pixel7/en-table](ui/extras/locales/pixel7/en-table/accessibility.json) | [01-wait](ui/extras/locales/pixel7/en-table/01-wait.png) · [02-ready](ui/extras/locales/pixel7/en-table/02-ready.png) · [03-space](ui/extras/locales/pixel7/en-table/03-space.png) · [04-escape](ui/extras/locales/pixel7/en-table/04-escape.png) · [05-switch](ui/extras/locales/pixel7/en-table/05-switch.png) |
| [pixel7/ja-cards](ui/extras/locales/pixel7/ja-cards/accessibility.json) | [01-wait](ui/extras/locales/pixel7/ja-cards/01-wait.png) · [02-ready](ui/extras/locales/pixel7/ja-cards/02-ready.png) · [03-space](ui/extras/locales/pixel7/ja-cards/03-space.png) · [04-escape](ui/extras/locales/pixel7/ja-cards/04-escape.png) · [05-switch](ui/extras/locales/pixel7/ja-cards/05-switch.png) |
| [pixel7/ja-table](ui/extras/locales/pixel7/ja-table/accessibility.json) | [01-wait](ui/extras/locales/pixel7/ja-table/01-wait.png) · [02-ready](ui/extras/locales/pixel7/ja-table/02-ready.png) · [03-space](ui/extras/locales/pixel7/ja-table/03-space.png) · [04-escape](ui/extras/locales/pixel7/ja-table/04-escape.png) · [05-switch](ui/extras/locales/pixel7/ja-table/05-switch.png) |
| [pixel7/ko-cards](ui/extras/locales/pixel7/ko-cards/accessibility.json) | [01-wait](ui/extras/locales/pixel7/ko-cards/01-wait.png) · [02-ready](ui/extras/locales/pixel7/ko-cards/02-ready.png) · [03-space](ui/extras/locales/pixel7/ko-cards/03-space.png) · [04-escape](ui/extras/locales/pixel7/ko-cards/04-escape.png) · [05-switch](ui/extras/locales/pixel7/ko-cards/05-switch.png) |
| [pixel7/ko-table](ui/extras/locales/pixel7/ko-table/accessibility.json) | [01-wait](ui/extras/locales/pixel7/ko-table/01-wait.png) · [02-ready](ui/extras/locales/pixel7/ko-table/02-ready.png) · [03-space](ui/extras/locales/pixel7/ko-table/03-space.png) · [04-escape](ui/extras/locales/pixel7/ko-table/04-escape.png) · [05-switch](ui/extras/locales/pixel7/ko-table/05-switch.png) |
| [pixel7/vi-cards](ui/extras/locales/pixel7/vi-cards/accessibility.json) | [01-wait](ui/extras/locales/pixel7/vi-cards/01-wait.png) · [02-ready](ui/extras/locales/pixel7/vi-cards/02-ready.png) · [03-space](ui/extras/locales/pixel7/vi-cards/03-space.png) · [04-escape](ui/extras/locales/pixel7/vi-cards/04-escape.png) · [05-switch](ui/extras/locales/pixel7/vi-cards/05-switch.png) |
| [pixel7/vi-table](ui/extras/locales/pixel7/vi-table/accessibility.json) | [01-wait](ui/extras/locales/pixel7/vi-table/01-wait.png) · [02-ready](ui/extras/locales/pixel7/vi-table/02-ready.png) · [03-space](ui/extras/locales/pixel7/vi-table/03-space.png) · [04-escape](ui/extras/locales/pixel7/vi-table/04-escape.png) · [05-switch](ui/extras/locales/pixel7/vi-table/05-switch.png) |
| [pixel7/zh-cards](ui/extras/locales/pixel7/zh-cards/accessibility.json) | [01-wait](ui/extras/locales/pixel7/zh-cards/01-wait.png) · [02-ready](ui/extras/locales/pixel7/zh-cards/02-ready.png) · [03-space](ui/extras/locales/pixel7/zh-cards/03-space.png) · [04-escape](ui/extras/locales/pixel7/zh-cards/04-escape.png) · [05-switch](ui/extras/locales/pixel7/zh-cards/05-switch.png) |
| [pixel7/zh-table](ui/extras/locales/pixel7/zh-table/accessibility.json) | [01-wait](ui/extras/locales/pixel7/zh-table/01-wait.png) · [02-ready](ui/extras/locales/pixel7/zh-table/02-ready.png) · [03-space](ui/extras/locales/pixel7/zh-table/03-space.png) · [04-escape](ui/extras/locales/pixel7/zh-table/04-escape.png) · [05-switch](ui/extras/locales/pixel7/zh-table/05-switch.png) |
