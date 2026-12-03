import { DOCUMENT } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, viewChild, computed, inject, signal } from '@angular/core';
import {
  SD_AI_CHAT_ADAPTER,
  SD_AI_PRESET,
  SD_AI_CHAT_EN,
  provideSdAiChatI18n,
  SdAiComposerToolsDirective,
  SdAiMessageActionsDirective,
  type SdAiRequest,
  type SdAiSession,
  type SdAiMentionItem,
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

function workspaceAdapter(): SdAiChatAdapter {
  const catalog: SdAiMentionItem[] = [
    { id: 'prices', kind: 'file', label: 'Bảng giá', group: 'Project files', pin: true, version: 'v2' },
    { id: 'draft', kind: 'file', label: 'Bảng nháp', group: 'Project files', pin: true, disabled: 'Processing' },
    { id: 'schedule', kind: 'file', label: 'Schedule', group: 'Project files', pin: true },
    { id: 'notes', kind: 'file', label: 'Meeting notes', group: 'Project files', pin: true },
    { id: 'guide', kind: 'guide', label: 'Bảng hướng dẫn', group: 'Documentation' },
  ];
  let mentionFailures = 0;
  const fold = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/đ/gu, 'd');
  const session: SdAiSession = {
    id: 'team',
    label: 'Team planning',
    updatedAt: '2026-10-12T10:20:00Z',
    messages: [
      {
        id: 'from-ava',
        role: 'user',
        author: { id: 'ava', name: 'Ava Tran' },
        createdAt: '2026-10-12T10:20:00Z',
        status: 'done',
        parts: [{ type: 'text', markdown: 'Can we review the plan together?' }],
      },
    ],
  };
  return {
    ...demoAdapter(),
    sessions: () => of([session]),
    load: () => of(session),
    mention: query =>
      query === 'unavailable' && mentionFailures++ === 0
        ? throwError(() => new Error('Unavailable'))
        : of({ items: catalog.filter(item => fold(item.label).includes(fold(query))), limit: 2 }).pipe(delay(200)),
    send(request: SdAiRequest): Observable<SdAiStreamEvent> {
      if (request.answers?.length) return of({ type: 'text', markdown: 'Planning answers received.' });
      switch (request.text.toLowerCase()) {
        case 'plan a project':
          return of({
            type: 'ask',
            id: 'brief',
            intro: 'A few details for the brief.',
            questions: [
              {
                key: 'scope',
                short: 'Scope',
                question: 'What is the scope?',
                options: [
                  { id: 'pilot', label: 'Pilot' },
                  { id: 'full', label: 'Full rollout' },
                ],
              },
              {
                key: 'owner',
                short: 'Owner',
                question: 'Who owns delivery?',
                options: [{ id: 'team', label: 'Our team' }],
                allowOther: true,
              },
              {
                key: 'timing',
                short: 'When',
                question: 'When should we start?',
                options: [{ id: 'now', label: 'This week' }],
                allowOther: true,
              },
            ],
          });
        case 'review changes':
          return of({
            type: 'proposal',
            id: 'plan',
            title: 'Project settings',
            changes: [
              { key: 'title', label: 'Project title', from: 'Draft', to: 'Pilot' },
              { key: 'reviewer', label: 'Reviewer', from: '', to: 'Ava', op: 'add' },
              { key: 'archive', label: 'Archived category', from: 'Legacy', to: '', op: 'remove', selected: false },
            ],
          });
        case 'check allowance':
          return of({
            type: 'limit',
            code: 'quota',
            text: 'Your project has used its allowance.',
            action: { id: 'quota', label: 'Request more', doneLabel: 'Request sent to the owner' },
          });
        case 'resume a reply':
          return concat(
            of<SdAiStreamEvent>({ kind: 'status', status: 'reading' }),
            of<SdAiStreamEvent>({ kind: 'part', eventId: '1', part: { type: 'text', markdown: 'Reading the brief…' } }).pipe(delay(250)),
            of<SdAiStreamEvent>({ kind: 'status', status: 'reconnecting' }).pipe(delay(300))
          );
        default:
          return of<SdAiStreamEvent[]>(
            {
              type: 'text',
              markdown: request.pins?.length
                ? 'Using ' + request.pins.map(pin => pin.label).join(', ')
                : request.context.some(item => item.kind === 'response-length' && item.id === 'Detailed')
                  ? 'Project brief is ready. It covers scope, ownership and timing.'
                  : 'Project brief is ready.',
            },
            { type: 'sources', items: [{ n: 1, label: 'Project brief', kind: 'document', ref: 'brief' }] }
          );
      }
    },
    resume: () =>
      of<SdAiStreamEvent[]>(
        { kind: 'status', status: 'resumed' },
        { kind: 'patch', index: 0, eventId: '2', part: { type: 'text', markdown: 'Reading the brief… Complete.' } },
        { kind: 'done' }
      ),
  };
}

@Component({
  selector: 'app-ai-chat-workspace-example',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdAiChat, SdAiComposerToolsDirective, SdAiMessageActionsDirective],
  providers: [{ provide: SD_AI_CHAT_ADAPTER, useFactory: workspaceAdapter }, provideSdAiChatI18n(SD_AI_CHAT_EN)],
  template: `
    <sd-ai-chat
      #chat
      layout="page"
      [profile]="profile"
      [currentUser]="user"
      [context]="responseContext()"
      (apply)="apply($event)"
      (undo)="undo($event)"
      (reveal)="activity.set('Field: ' + $event.key)"
      (sourceClick)="activity.set('Opened: ' + $event.source.label)"
      (limitAction)="$event.complete(true)">
      <ng-template sdAiComposerTools
        ><select aria-label="Response length" [value]="length()" (change)="setLength($event)">
          <option>Brief</option>
          <option>Detailed</option>
        </select></ng-template
      >
      <ng-template sdAiMessageActions let-message><button type="button" (click)="saved.set(message.id)">Save reply</button></ng-template>
    </sd-ai-chat>
    <p aria-live="polite">
      Project title: {{ title() }}. {{ activity() }}
      @if (saved()) {
        Reply saved.
      }
    </p>
    <button type="button" (click)="chat.clearLimit()">Restore allowance</button>
  `,
  styles: `
    :host {
      display: block;
    }
    sd-ai-chat {
      height: min(660px, 76vh);
      min-height: 400px;
    }
    select {
      max-width: 100%;
      height: 32px;
    }
  `,
})
export class AiChatWorkspaceExample {
  protected readonly user = { id: 'me', name: 'Alex' };
  protected readonly profile: SdAiProfile = {
    key: 'workspace-example',
    name: 'Studio',
    intro: 'I can help plan your project.',
    capabilities: SD_AI_PRESET.editor,
    suggestions: ['Plan a project', 'Review changes', 'Check allowance', 'Resume a reply', 'Find sources'].map(label => ({ label })),
  };
  protected readonly title = signal('Draft');
  protected readonly activity = signal('');
  protected readonly saved = signal('');
  protected readonly length = signal('Brief');
  protected readonly responseContext = computed(() => [
    { kind: 'response-length', id: this.length(), label: this.length() + ' responses' },
  ]);
  protected setLength(event: Event): void {
    this.length.set((event.target as HTMLSelectElement).value);
  }
  protected apply(event: SdAiProposalEvent): void {
    event.complete(
      event.changes.map(change => {
        if (change.key === 'title') {
          this.title.set(change.to);
          return { key: change.key, ok: true };
        }
        return { key: change.key, ok: false, reason: 'Read-only setting' };
      })
    );
  }
  protected undo(event: SdAiProposalEvent): void {
    for (const change of event.changes) if (change.key === 'title') this.title.set(change.from);
    event.complete(true);
  }
}

@Component({
  selector: 'app-ai-chat-demo',
  standalone: true,
  imports: [SdAiChat, SdAiDraftFieldDirective, SdButton, AiChatWorkspaceExample],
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
              <input #penaltyField id="demo-penalty" [value]="penalty()" (input)="setPenalty($event)" />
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
          (reveal)="penaltyInput?.focus()"
          (retryConnect)="offline.set(false)"
          (expand)="selectLayout(layout() === 'bubble' ? 'page' : 'panel')" />
      </div>
      <details #integration (toggle)="integrationOpen.set(integration.open)">
        <summary>Ví dụ tích hợp ứng dụng · Project workspace (EN)</summary>
        @if (integrationOpen()) {
          <app-ai-chat-workspace-example />
        }
      </details>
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

  protected readonly integrationOpen = signal(false);
  private readonly penaltyField = viewChild<ElementRef<HTMLInputElement>>('penaltyField');
  protected get penaltyInput() {
    return this.penaltyField()?.nativeElement;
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
    ['ask-back', 'choices, ask'],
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
