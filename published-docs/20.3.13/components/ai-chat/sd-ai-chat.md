# SdAiChat

`@sdcorejs/angular/components/ai-chat`

`sd-ai-chat` cung cấp một luồng hội thoại cho panel, trang riêng, nút nổi, vùng nhúng và hộp hỏi nhanh. Ứng dụng cung cấp dữ liệu và luồng phản hồi qua `SD_AI_CHAT_ADAPTER`.

## Tích hợp

```ts
import { Component } from '@angular/core';
import { SD_AI_CHAT_ADAPTER, SD_AI_PRESET, SdAiChat, type SdAiProfile, type SdAiProposalEvent } from '@sdcorejs/angular';

@Component({
  imports: [SdAiChat],
  providers: [{ provide: SD_AI_CHAT_ADAPTER, useExisting: MyChatAdapter }],
  template: `
    <sd-ai-chat layout="panel" [profile]="profile" [context]="context" sessionKey="contract:118" (apply)="applyToDraft($event)" />
  `,
})
export class ContractChat {
  readonly profile: SdAiProfile = {
    key: 'contract',
    name: 'Lumi',
    intro: 'Mình đọc được hợp đồng đang mở.',
    capabilities: SD_AI_PRESET.editor,
    suggestions: [{ label: 'Tóm tắt hợp đồng', icon: 'description' }],
  };
  readonly context = [{ kind: 'contract', id: '118', label: 'HĐ-2024-118 · Thuê kho' }];

  applyToDraft(event: SdAiProposalEvent): void {
    event.complete(this.draft.applyChanges(event.changes, event.force));
  }
}
```

`event.complete` nhận `boolean`, kết quả theo từng trường, hoặc `Promise` của một trong hai dạng. Xử lý `(undo)` cùng cách và trả lại giá trị trước khi AI điền. `[pageActions]` nhận `currentValue(key)` để kiểm tra xung đột và `save()` nếu trang hỗ trợ nút Lưu từ khung chat. Dùng `sdAiDraftField` trên vùng chứa trường để hiển thị **Từ AI**, và `(sdAiDraftUndo)` để xử lý thao tác hoàn tác.

## Adapter và phiên

| API                                                    | Công dụng                                                                                                             |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `send(request)`                                        | Nhận hồ sơ, khả năng, mức AI, ngữ cảnh, văn bản đã che bí mật và ID tệp đã tải. Trả về `Observable<SdAiStreamEvent>`. |
| `stop(requestId)`                                      | Hủy lượt đang chạy. Client giữ các khối đã nhận.                                                                      |
| `sessions(key)`, `load(sessionId)`, `closeSession(id)` | Danh sách, đọc lại, và đóng phiên.                                                                                    |
| `mention(query, context)`, `upload(file)`              | Tìm đối tượng qua @ và tải tệp, ảnh.                                                                                  |

Adapter có thể gửi `SdAiPart` trực tiếp. Để cập nhật hoặc nối văn bản, dùng `{ kind: 'part', id, part, append }` với cùng `id`. Kết thúc bằng `{ kind: 'done', followups }` hoặc hoàn thành Observable. Với `steps`, `current` bắt đầu từ 0. Adapter nên lấy `sessionId` và `requestId` từ yêu cầu để nối đúng phiên và hủy đúng lượt.

`sessionKey` mặc định lấy `profile.key`. Dùng chung key, adapter, cấu hình hiệu lực và bộ nhãn để tiếp tục cuộc trò chuyện khi chuyển layout. Output `(expand)` cung cấp `sessionId` và layout nguồn. Lịch sử cục bộ chỉ lưu các phiên có tin nhắn. Việc khôi phục qua lần tải trang mới do adapter đảm nhiệm.

## Layout và cấu hình

- `panel` có rail 48px, `[(collapsed)]`, phím Ctrl/⌘ J và lưu trạng thái theo `sessionKey`.
- `page` có danh sách phiên. `inline` nhúng vào card hoặc biểu mẫu.
- `bubble` và `command` hỗ trợ `[(open)]`. Ctrl/⌘ K mở hộp hỏi nhanh. Escape đóng menu hoặc ảnh trước khi đóng hộp.
- `[(tier)]`, `[notice]`, `[placeholder]`, `(feedback)`, và `(retryConnect)` cho phép tích hợp theo ngữ cảnh ứng dụng.
- `SD_AI_CHAT_CONFIG` có thể chỉnh phím tắt, giới hạn ký tự, danh sách định dạng tệp, dung lượng, số ảnh, dòng an toàn và che bí mật. `SD_AI_CHAT_I18N` nhận map ghi đè nhãn, ví dụ `{ send: 'Send', undo: 'Undo' }`. Màu có thể ghi đè qua `--sd-ai-chat-*`.

## Khả năng và tùy biến

| Capability                                              | Khối hoặc thao tác                                                   |
| ------------------------------------------------------- | -------------------------------------------------------------------- |
| `cite`, `ask-back`, `show-steps`, `show-table`          | Nguồn, lựa chọn hoặc nhóm câu hỏi `ask`, bước và bảng                |
| `propose`, `fill-form`, `run-action`                    | Đề xuất. Ứng dụng nhận thao tác Dùng, Hoàn tác và tự kiểm tra quyền. |
| `generate-file`                                         | Thẻ tệp để mở hoặc tải                                               |
| `attach-file`, `attach-image`, `mention`, `choose-tier` | Điều khiển ô nhập                                                    |

Văn bản và lỗi luôn được bật. Khối không khả dụng dùng `fallbackText` nếu adapter cung cấp. Mở rộng `SdAiCapabilityMap` bằng declaration merging cho tên khối riêng và dùng `<ng-template sdAiBlock="contract-summary" let-data>…</ng-template>`. Với deep import, augment module `@sdcorejs/angular/components/ai-chat`.

Markdown cơ bản hỗ trợ đoạn, danh sách, chữ đậm, link và code. Link chỉ nhận HTTP(S), đường dẫn nội bộ hoặc anchor. Lọc mẫu bí mật trong văn bản diễn ra trước khi gọi adapter. Adapter vẫn chịu trách nhiệm kiểm tra quyền và xử lý nội dung tệp.

Showcase có demo tại `/demo/ai-chat` cho 5 layout và 3 profile. Dùng `data-role="user-msg|ai-msg"` và `data-part` để định vị test.

## Dùng trong ứng dụng có nhiều người và nhiều loại dữ liệu

Ví dụ **Project workspace (EN)** trong Showcase có thể chạy bằng adapter cục bộ. Mở **Team planning** để xem tên, giờ và avatar của người khác. Truyền `[currentUser]="{ id, name }"` và `author` trên tin do adapter tải về. Với dữ liệu phân quyền, đưa định danh người dùng và tài nguyên vào `sessionKey`.

| Nhu cầu                      | Dữ liệu và hành vi                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hỏi nhiều câu trong một lượt | Gửi `{ type: 'ask', id, questions }`. Mỗi câu có `key`, `question`, `options`, có thể thêm `short`, `required: false`, `allowOther: true`. Sau khi người dùng gửi, adapter nhận một request với `answers: [{ questionKey, optionId?, otherText? }]`.                                                                                                                                                                                                            |
| Dùng một phần đề xuất        | Mỗi thay đổi có `key`, `op: 'add' \| 'change' \| 'remove'`, `selected?: boolean`. `(apply)` nhận các dòng được chọn. Gọi `event.complete(results)` với `{key, ok, reason?}[]` trong handler, hoặc truyền ngay một Promise. Thiếu kết quả cho một dòng được xem là từ chối. `(undo)` nhận những dòng thực sự đã áp dụng. `(reveal)` mang `messageId, proposalId, key` để trang đưa focus về trường.                                                              |
| Tìm và ghim ngữ cảnh         | `mention(query, context)` nhận truy vấn sau 180 ms. Adapter dùng chỉ mục hoặc so khớp không dấu và giữ thứ tự kết quả. Trả mảng như trước hoặc `{ items, limit?, pinned? }`, với `pinned` là số chỗ đã dùng ngoài danh sách ghim cục bộ. Item có thể có `group`, `sub`, lý do `disabled`, `pin: true`, `version`. Mỗi lượt gửi mang `request.pins`. `maxPins` mặc định 5. Để khôi phục qua tải trang, trả `pins` từ `load()`.                                   |
| Nối lại luồng                | Gửi `{kind:'status', status:'reading' \| 'generating' \| 'saving' \| 'reconnecting' \| 'resumed'}`. Cung cấp `resume(requestId, lastEventId)` và gắn `eventId` duy nhất cho mỗi sự kiện transport. `id` trong `kind:'part'` định danh khối để nối văn bản. `{kind:'patch',index,part}` cập nhật khối đã có. Client giữ nội dung đã nhận, thử lại sau 1, 2, 4 giây cho đến `reconnectTimeoutMs` (mặc định 30.000 ms). Dừng hoặc đổi phiên sẽ hủy cả lần nối lại. |
| Hạn mức hoặc chính sách      | `{type:'limit',code:'quota' \| 'policy',text,lockInput?,action?:{id,label,doneLabel?}}`. Quota mặc định khóa gửi, vẫn cho soạn. Handler `(limitAction)` gọi `event.complete(booleanOrPromise)` để xác nhận yêu cầu. Khi có quyền gửi lại, gọi `chat.clearLimit()`. Khi tải lịch sử, trả `session.limit: null` nếu quyền đã được khôi phục.                                                                                                                      |
| Nguồn nội bộ                 | Với `{n,label,kind,ref}` không có URL, `(sourceClick)` trả về `{messageId,source}`. Ứng dụng quyết định điều hướng và kiểm tra quyền đối với `source.ref`.                                                                                                                                                                                                                                                                                                      |
| Nhãn giao diện               | Thêm `provideSdAiChatI18n(SD_AI_CHAT_EN)` vào providers, hoặc truyền map nhãn riêng. Nội dung do adapter, profile và template cung cấp dùng ngôn ngữ của ứng dụng.                                                                                                                                                                                                                                                                                              |

```html
<sd-ai-chat
  #chat
  [profile]="profile"
  [currentUser]="me"
  (sourceClick)="openSource($event.source)"
  (limitAction)="$event.complete(requestAllowance())">
  <ng-template sdAiComposerTools><app-response-options /></ng-template>
  <ng-template sdAiMessageActions let-message>
    <button type="button" (click)="saveReply(message)">Save reply</button>
  </ng-template>
</sd-ai-chat>
```

Import `SdAiComposerToolsDirective` và `SdAiMessageActionsDirective` cùng `SdAiChat`. Slot công cụ thay bộ chọn mức AI. Slot hành động nhận `SdAiMessage` qua biến ngầm định. Các API cũng được export từ `@sdcorejs/angular/components/ai-chat`.

Adapter của 3.10 có thể tiếp tục phát trực tiếp `SdAiPart`, trả mảng từ `mention()` và xác nhận cả lô bằng `complete(true)`. Nếu ứng dụng gọi `mention()` qua interface chung, kiểm tra `'items' in result` trước khi đọc kiểu kết quả mới. Với consumer kiểm tra exhaustive các union, thêm nhánh cho các loại part và stream event mới.
