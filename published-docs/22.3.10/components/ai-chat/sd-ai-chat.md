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

`event.complete` nhận `boolean | Promise<boolean>`. Xử lý `(undo)` cùng cách và trả lại giá trị trước khi AI điền. `[pageActions]` nhận `currentValue(key)` để kiểm tra xung đột và `save()` nếu trang hỗ trợ nút Lưu từ khung chat. Dùng `sdAiDraftField` trên vùng chứa trường để hiển thị **Từ AI**, và `(sdAiDraftUndo)` để xử lý thao tác hoàn tác.

## Adapter và phiên

| API                                                    | Công dụng                                                                                                             |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `send(request)`                                        | Nhận hồ sơ, khả năng, mức AI, ngữ cảnh, văn bản đã che bí mật và ID tệp đã tải. Trả về `Observable<SdAiStreamEvent>`. |
| `stop(requestId)`                                      | Hủy lượt đang chạy. Client giữ các khối đã nhận.                                                                      |
| `sessions(key)`, `load(sessionId)`, `closeSession(id)` | Danh sách, đọc lại, và đóng phiên.                                                                                    |
| `mention(query, context)`, `upload(file)`              | Tìm đối tượng qua @ và tải tệp, ảnh.                                                                                  |

Adapter có thể gửi `SdAiPart` trực tiếp. Để cập nhật hoặc nối văn bản, dùng `{ kind: 'part', id, part, append }` với cùng `id`. Kết thúc bằng `{ kind: 'done', followups }` hoặc hoàn thành Observable. Với `steps`, `current` bắt đầu từ 0. Adapter nên lấy `sessionId` và `requestId` từ yêu cầu để nối đúng phiên và hủy đúng lượt.

`sessionKey` mặc định lấy `profile.key`. Dùng chung key và adapter để tiếp tục cuộc trò chuyện khi chuyển layout. Output `(expand)` cung cấp `sessionId` và layout nguồn. Lịch sử cục bộ chỉ lưu các phiên có tin nhắn. Việc khôi phục qua lần tải trang mới do adapter đảm nhiệm.

## Layout và cấu hình

- `panel` có rail 48px, `[(collapsed)]`, phím Ctrl/⌘ J và lưu trạng thái theo `sessionKey`.
- `page` có danh sách phiên. `inline` nhúng vào card hoặc biểu mẫu.
- `bubble` và `command` hỗ trợ `[(open)]`. Ctrl/⌘ K mở hộp hỏi nhanh. Escape đóng menu hoặc ảnh trước khi đóng hộp.
- `[(tier)]`, `[notice]`, `[placeholder]`, `(feedback)`, và `(retryConnect)` cho phép tích hợp theo ngữ cảnh ứng dụng.
- `SD_AI_CHAT_CONFIG` có thể chỉnh phím tắt, giới hạn ký tự, danh sách định dạng tệp, dung lượng, số ảnh, dòng an toàn và che bí mật. `SD_AI_CHAT_I18N` nhận map ghi đè nhãn, ví dụ `{ send: 'Send', undo: 'Undo' }`. Màu có thể ghi đè qua `--sd-ai-chat-*`.

## Khả năng và tùy biến

| Capability                                              | Khối hoặc thao tác                                                   |
| ------------------------------------------------------- | -------------------------------------------------------------------- |
| `cite`, `ask-back`, `show-steps`, `show-table`          | Nguồn, lựa chọn, bước và bảng                                        |
| `propose`, `fill-form`, `run-action`                    | Đề xuất. Ứng dụng nhận thao tác Dùng, Hoàn tác và tự kiểm tra quyền. |
| `generate-file`                                         | Thẻ tệp để mở hoặc tải                                               |
| `attach-file`, `attach-image`, `mention`, `choose-tier` | Điều khiển ô nhập                                                    |

Văn bản và lỗi luôn được bật. Khối không khả dụng dùng `fallbackText` nếu adapter cung cấp. Mở rộng `SdAiCapabilityMap` bằng declaration merging cho tên khối riêng và dùng `<ng-template sdAiBlock="contract-summary" let-data>…</ng-template>`. Với deep import, augment module `@sdcorejs/angular/components/ai-chat`.

Markdown cơ bản hỗ trợ đoạn, danh sách, chữ đậm, link và code. Link chỉ nhận HTTP(S), đường dẫn nội bộ hoặc anchor. Lọc mẫu bí mật trong văn bản diễn ra trước khi gọi adapter. Adapter vẫn chịu trách nhiệm kiểm tra quyền và xử lý nội dung tệp.

Showcase có demo tại `/demo/ai-chat` cho 5 layout và 3 profile. Dùng `data-role="user-msg|ai-msg"` và `data-part` để định vị test.
