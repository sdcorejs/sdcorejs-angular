import { DOCUMENT } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import {
  SD_AI_CHAT_ADAPTER,
  SD_AI_PRESET,
  SdAiChat,
  SdAiDraftFieldDirective,
  type SdAiChatAdapter,
  type SdAiContext,
  type SdAiLayout,
  type SdAiNotice,
  type SdAiProfile,
  type SdAiProposalEvent,
  type SdAiStreamEvent,
  type SdAiUploadEvent,
} from '@sdcorejs/angular';
import { SdButton } from '@sdcorejs/angular/components/button';
import { EMPTY, concat, delay, of, throwError, type Observable } from 'rxjs';

const PROFILES = {
  contract: {
    key: 'contract',
    name: 'Lumi',
    intro: 'Mình đọc được hợp đồng đang mở và các tệp bạn gửi.',
    tier: 'standard',
    capabilities: SD_AI_PRESET.editor,
    teaser: 'Bạn cần mình kiểm tra điều khoản nào?',
    suggestions: [
      { label: 'Tóm tắt hợp đồng', icon: 'description' },
      { label: 'Đề xuất mức phạt', icon: 'edit_note' },
      { label: 'Xuất bảng so sánh', icon: 'download' },
      { label: 'Chọn bản hợp đồng', icon: 'rule' },
    ],
  },
  support: {
    key: 'support',
    name: 'Mây',
    intro: 'Mình tra cứu được những thông tin dịch vụ thường gặp.',
    tier: 'fast',
    capabilities: SD_AI_PRESET.readOnly,
    teaser: 'Bạn muốn tra cứu điều khoản dịch vụ?',
    suggestions: [
      { label: 'So sánh các gói dịch vụ', icon: 'table_chart' },
      { label: 'Tóm tắt dịch vụ', icon: 'description' },
      { label: 'Chọn bản hợp đồng', icon: 'rule' },
    ],
  },
  hr: {
    key: 'hr',
    name: 'Sen',
    intro: 'Mình hỗ trợ tra cứu chính sách nhân sự và tệp bạn gửi.',
    tier: 'strong',
    capabilities: SD_AI_PRESET.assistant,
    teaser: 'Mình có thể giúp tra cứu chính sách.',
    suggestions: [
      { label: 'Tóm tắt chính sách', icon: 'description' },
      { label: 'Chọn bản hợp đồng', icon: 'rule' },
      { label: 'Xuất bảng so sánh', icon: 'download' },
    ],
  },
} satisfies Record<string, SdAiProfile>;

type ProfileKey = keyof typeof PROFILES;

const CONTEXTS: Record<ProfileKey, SdAiContext[]> = {
  contract: [{ kind: 'contract', id: '118', label: 'HĐ-2024-118 · Thuê kho', icon: 'description' }],
  support: [{ kind: 'package', id: 'services', label: 'Danh mục dịch vụ', icon: 'inventory_2' }],
  hr: [{ kind: 'policy', id: 'leave', label: 'Chính sách nghỉ phép', icon: 'event_available' }],
};

const LAYOUTS: SdAiLayout[] = ['panel', 'page', 'bubble', 'inline', 'command'];
const PROPOSAL = {
  type: 'proposal',
  id: 'penalty',
  title: 'Đề xuất sửa biểu mẫu',
  changes: [{ key: 'penalty', label: 'Mức phạt', from: '5%', to: '8%', op: 'change' }],
} satisfies SdAiStreamEvent;

function demoAdapter(): SdAiChatAdapter {
  const csvHref = new URL('assets/demo-ai-chat.csv', inject(DOCUMENT).baseURI).pathname;
  let fail = true;
  return {
    send(request) {
      const text = request.text.toLowerCase();
      const steps = ['Đọc thông tin đang mở', 'So sánh nội dung', 'Chuẩn bị câu trả lời'];
      let body: SdAiStreamEvent[];
      if (/đề xuất/u.test(text)) {
        body = [PROPOSAL];
      } else if (/chọn bản/u.test(text)) {
        body = [
          {
            type: 'choices',
            question: 'Dùng bản nào?',
            options: [
              { id: 'current', label: 'Bản hiện tại' },
              { id: 'previous', label: 'Bản trước đó' },
            ],
          },
        ];
      } else if (/xuất/u.test(text)) {
        body = [{ type: 'file', name: 'So sánh điều khoản', meta: 'CSV · 1 KB', href: csvHref }];
      } else if (/so sánh/u.test(text)) {
        body = [
          {
            type: 'table',
            head: ['Gói', 'Mức phạt', 'Hỗ trợ'],
            rows: [
              ['Tiêu chuẩn', '5%', 'Giờ hành chính'],
              ['Nâng cao', '8%', '24/7'],
            ],
          },
        ];
      } else if (/lỗi/u.test(text) && fail) {
        fail = false;
        return concat(
          of<SdAiStreamEvent>({ type: 'text', markdown: 'Đã đọc thông tin trên trang.' }).pipe(delay(180)),
          throwError(() => new Error('offline'))
        );
      } else {
        body = [
          { type: 'text', markdown: '**Điểm chính**\n\n- Thời hạn 12 tháng.\n- Kiểm tra điều khoản bàn giao và mức phạt.', citations: [1] },
          { type: 'sources', items: [{ n: 1, label: 'Điều khoản hợp đồng', href: csvHref }] },
        ];
      }
      return concat(
        of<SdAiStreamEvent>({ type: 'steps', current: 0, items: steps }).pipe(delay(120)),
        of<SdAiStreamEvent>({ type: 'steps', current: 1, items: steps }).pipe(delay(280)),
        of(...body).pipe(delay(300)),
        of<SdAiStreamEvent>({ kind: 'done', followups: request.choiceId ? [] : ['So sánh các gói', 'Tóm tắt dịch vụ'] }).pipe(delay(150))
      );
    },
    stop: () => undefined,
    sessions: () => of([]),
    load: () => EMPTY,
    closeSession: () => of(undefined),
    mention: query =>
      of(
        [{ id: 'minh-phat', label: 'Công ty Minh Phát', kind: 'Đối tác', icon: 'apartment' }].filter(item =>
          item.label.toLowerCase().includes(query.trim().toLowerCase())
        )
      ),
    upload: file => {
      const result: SdAiUploadEvent = { kind: 'done', id: 'demo:' + file.name, href: csvHref };
      return of(result).pipe(delay(700));
    },
  };
}

@Component({
  selector: 'app-ai-chat-demo',
  standalone: true,
  imports: [SdAiChat, SdAiDraftFieldDirective, SdButton],
  providers: [{ provide: SD_AI_CHAT_ADAPTER, useFactory: demoAdapter }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="demo">
      <header>
        <h1>SD AI Chat</h1>
        <div class="controls" aria-label="Bố cục">
          @for (item of layouts; track item) {
            <sd-button [type]="layout() === item ? 'fill' : 'outline'" color="primary" [title]="item" (click)="selectLayout(item)" />
          }
        </div>
        <label
          >Profile
          <select aria-label="Profile" [value]="profileKey()" (change)="chooseProfile($event)">
            <option value="contract">Lumi · Hợp đồng</option>
            <option value="support">Mây · Hỗ trợ</option>
            <option value="hr">Sen · Nhân sự</option>
          </select>
        </label>
        <label><input type="checkbox" [checked]="offline()" (change)="offline.set(!offline())" /> Chưa kết nối</label>
        @if (layout() === 'command') {
          <sd-button type="fill" color="primary" prefixIcon="search" title="Mở hộp hỏi nhanh" (click)="open.set(true)" />
        }
      </header>
      <div class="workspace" [class.inline-layout]="layout() === 'inline'">
        @if (layout() === 'panel' || layout() === 'inline') {
          <div class="example">
            <h2>Hợp đồng thuê kho</h2>
            <div class="field" [sdAiDraftField]="previous() !== null" (sdAiDraftUndo)="chat.undoDraftField('penalty')">
              <label for="demo-penalty">Mức phạt</label>
              <input id="demo-penalty" [value]="penalty()" (input)="setPenalty($event)" />
            </div>
          </div>
        }
        <sd-ai-chat
          #chat
          [layout]="layout()"
          [profile]="profile()"
          [context]="context()"
          [notice]="notice()"
          [pageActions]="pageActions"
          [(open)]="open"
          [(collapsed)]="collapsed"
          (apply)="apply($event)"
          (undo)="undo($event)"
          (retryConnect)="offline.set(false)"
          (expand)="selectLayout(layout() === 'bubble' ? 'page' : 'panel')" />
      </div>
      <details class="capabilities">
        <summary>Capability và khối trả lời</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Capability</th>
              <th scope="col">Khối</th>
            </tr>
          </thead>
          <tbody>
            @for (row of capabilityRows; track row[0]) {
              <tr>
                <td>{{ row[0] }}</td>
                <td>{{ row[1] }}</td>
              </tr>
            }
          </tbody>
        </table>
      </details>
    </div>
  `,
  styles: `
    .demo {
      padding: 16px;
      min-height: 100vh;
      color: var(--sd-text);
      background: var(--sd-surface-muted);
    }
    header,
    .controls {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }
    h1 {
      margin: 0 8px 0 0;
      font-size: 20px;
    }
    .workspace {
      margin-block: 16px;
      min-height: 440px;
      height: min(66vh, 640px);
      display: flex;
      background: var(--sd-surface);
    }
    .workspace:not(.inline-layout) sd-ai-chat[data-layout='page'] {
      flex: 1;
    }
    .workspace.inline-layout sd-ai-chat {
      width: min(560px, 100%);
    }
    .example {
      min-width: 0;
      flex: 1;
      padding: 16px;
    }
    .field {
      display: grid;
      gap: 6px;
      width: min(240px, 100%);
      margin-block: 20px;
      padding: 6px;
    }
    .field input {
      min-width: 0;
    }
    .capabilities {
      padding: 10px;
    }
    th,
    td {
      padding: 4px 12px;
      text-align: start;
    }
  `,
})
export class AiChatDemoComponent {
  constructor() {
    const root = inject(DOCUMENT).documentElement;
    const route = inject(ActivatedRoute);
    const destroy = inject(DestroyRef);
    if (!route.snapshot.data['standaloneAiChat']) return;
    root.setAttribute('data-sd-ai-chat-demo', '');
    destroy.onDestroy(() => root.removeAttribute('data-sd-ai-chat-demo'));
  }

  protected readonly layouts = LAYOUTS;
  protected readonly layout = signal<SdAiLayout>('panel');
  protected readonly profileKey = signal<ProfileKey>('contract');
  protected readonly profile = computed(() => PROFILES[this.profileKey()]);
  protected readonly context = computed(() => CONTEXTS[this.profileKey()]);
  protected readonly open = signal(false);
  protected readonly collapsed = signal(false);
  protected readonly offline = signal(false);
  protected readonly notice = computed<SdAiNotice | null>(() =>
    this.offline()
      ? {
          kind: 'offline',
          text: 'Chưa kết nối AI. Quản trị viên cần cấu hình nhà cung cấp AI.',
          actionLabel: 'Thử lại',
        }
      : this.profileKey() === 'support'
        ? {
            kind: 'readonly',
            text: 'Bạn chỉ có quyền xem. Mây trả lời câu hỏi nhưng không sửa được dữ liệu.',
          }
        : null
  );
  protected readonly penalty = signal('5%');
  protected readonly previous = signal<string | null>(null);
  protected readonly pageActions = {
    currentValue: (key: string) => (key === 'penalty' ? this.penalty() : undefined),
    save: () => {
      this.previous.set(null);
      return true;
    },
  };
  protected readonly capabilityRows = [
    ['show-steps', 'steps'],
    ['cite', 'sources'],
    ['ask-back', 'choices'],
    ['show-table', 'table'],
    ['generate-file', 'file'],
    ['propose, fill-form, run-action', 'proposal'],
    ['attach-file, attach-image, mention, choose-tier', 'Ô nhập'],
  ];

  protected selectLayout(layout: SdAiLayout): void {
    this.layout.set(layout);
    this.open.set(layout === 'command');
    if (layout === 'panel') this.collapsed.set(false);
  }

  protected chooseProfile(event: Event): void {
    this.profileKey.set((event.target as HTMLSelectElement).value as ProfileKey);
  }

  protected setPenalty(event: Event): void {
    this.penalty.set((event.target as HTMLInputElement).value);
  }

  protected apply(event: SdAiProposalEvent): void {
    const value = event.changes.find(change => change.key === 'penalty');
    if (!value) {
      event.complete(false);
      return;
    }
    this.previous.update(previous => previous ?? this.penalty());
    this.penalty.set(value.to);
    event.complete(true);
  }

  protected undo(event: SdAiProposalEvent): void {
    this.undoField();
    event.complete(true);
  }

  protected undoField(): void {
    const value = this.previous();
    if (value === null) return;
    this.penalty.set(value);
    this.previous.set(null);
  }
}
