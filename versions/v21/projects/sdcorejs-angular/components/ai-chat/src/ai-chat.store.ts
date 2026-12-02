import { Injectable, computed, inject, signal } from '@angular/core';
import { Subscription, take } from 'rxjs';
import {
  DEFAULT_AI_CHAT_CONFIG,
  SD_AI_CHAT_ADAPTER,
  SD_AI_CHAT_CONFIG,
  type SdAiAttachment,
  type SdAiChatAdapter,
  type SdAiChange,
  type SdAiContext,
  type SdAiFeedback,
  type SdAiMessage,
  type SdAiNotice,
  type SdAiProfile,
  type SdAiProposalState,
  type SdAiRequest,
  type SdAiSession,
  type SdAiSessionSummary,
  type SdAiStreamEvent,
  type SdAiTier,
} from './ai-chat.models';

interface AttachmentDraft {
  id: string;
  file: File;
  status: 'uploading' | 'ready' | 'error';
  error?: 'size' | 'type' | 'upload';
  uploaded?: SdAiAttachment;
  previewUrl?: string;
}

interface SendOptions {
  profile: SdAiProfile;
  context: readonly SdAiContext[];
  tier: SdAiTier;
  notice: SdAiNotice | null;
  text?: string;
  choiceId?: string;
  replace?: boolean;
}

interface Turn {
  messageId: string;
  request: SdAiRequest;
  subscription: Subscription;
  parts: Map<string, number>;
}

let sequence = 0;
function nextId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${++sequence}`;
}

const SECRET_VALUE = /((?:mật\s*khẩu|password|api[\s_-]*key|token)\s*(?:(?:[:=]|\bis\b)\s*|\s+))(?:"[^"\n]+"|'[^'\n]+'|[^\s,;]+)/giu;

export function maskSecrets(text: string): string {
  return text.replace(SECRET_VALUE, '$1••••••');
}

function noticeLocksInput(notice: SdAiNotice | null): boolean {
  return notice?.kind === 'offline' || Boolean(notice?.lockInput);
}

@Injectable({ providedIn: 'root' })
export class SdAiChatStore {
  readonly adapter = inject(SD_AI_CHAT_ADAPTER, { optional: true });
  readonly config = { ...DEFAULT_AI_CHAT_CONFIG, ...inject(SD_AI_CHAT_CONFIG, { optional: true }) };
  readonly #channels = new Map<string, AiChatChannel>();

  channel(key: string, adapter = this.adapter): AiChatChannel {
    const current = this.#channels.get(key);
    if (current && current.adapter === adapter) return current;
    const channel = new AiChatChannel(key, adapter, this.config);
    this.#channels.set(key, channel);
    return channel;
  }
}

export class AiChatChannel {
  readonly activeSessionId = signal(nextId());
  readonly messages = signal<readonly SdAiMessage[]>([]);
  readonly sessions = signal<readonly SdAiSessionSummary[]>([]);
  readonly draft = signal('');
  readonly tier = signal<SdAiTier | undefined>(undefined);
  readonly attachments = signal<readonly AttachmentDraft[]>([]);
  readonly running = signal(false);
  readonly loading = signal(false);
  readonly selectedChoice = signal<ReadonlyMap<string, string>>(new Map());
  readonly feedback = signal<ReadonlyMap<string, SdAiFeedback>>(new Map());
  readonly proposals = signal<ReadonlyMap<string, SdAiProposalState>>(new Map());
  readonly uploading = computed(() => this.attachments().some(attachment => attachment.status === 'uploading'));
  readonly lastAi = computed(() =>
    this.messages()
      .filter(message => message.role === 'ai')
      .at(-1)
  );

  readonly #requests = new Map<string, SdAiRequest>();
  readonly #applied = new Map<string, readonly SdAiChange[]>();
  readonly #saved = new Map<string, SdAiSession>();
  readonly #uploads = new Map<string, Subscription>();
  readonly #ui = new Map<
    string,
    {
      choices: ReadonlyMap<string, string>;
      feedback: ReadonlyMap<string, SdAiFeedback>;
      proposals: ReadonlyMap<string, SdAiProposalState>;
    }
  >();
  #turn?: Turn;
  #load?: Subscription;
  #history?: Subscription;

  constructor(
    readonly key: string,
    readonly adapter: SdAiChatAdapter | null,
    readonly config: typeof DEFAULT_AI_CHAT_CONFIG
  ) {}

  canSend(options: Pick<SendOptions, 'notice' | 'text'>): boolean {
    const text = (options.text ?? this.draft()).trim();
    return Boolean(
      this.adapter &&
      !this.running() &&
      !this.loading() &&
      !this.uploading() &&
      !noticeLocksInput(options.notice) &&
      text.length <= this.config.maxChars &&
      (text || this.attachments().some(attachment => attachment.status === 'ready'))
    );
  }

  send(options: SendOptions): boolean {
    if (!this.canSend(options)) return false;
    const text = (options.text ?? this.draft()).trim();
    const outbound = this.config.maskSecrets ? maskSecrets(text) : text;
    const attachments = this.attachments().flatMap(draft => (draft.uploaded ? [draft.uploaded] : []));
    const request: SdAiRequest = {
      requestId: nextId(),
      sessionId: this.activeSessionId(),
      sessionKey: this.key,
      profileKey: options.profile.key,
      capabilities: [...options.profile.capabilities],
      context: [...options.context],
      text: outbound,
      attachments,
      tier: options.tier,
      choiceId: options.choiceId,
    };
    const createdAt = new Date().toISOString();
    const message: SdAiMessage = {
      id: nextId(),
      role: 'user',
      parts: [{ type: 'text', markdown: outbound }],
      status: 'done',
      createdAt,
      attachments,
      masked: text !== outbound,
    };
    this.#resetDraft();
    this.messages.update(messages => [...(options.replace ? [] : messages), message]);
    this.#start(request, nextId());
    return true;
  }

  stop(): void {
    const turn = this.#turn;
    if (!turn) return;
    this.#finish(turn, 'stopped');
    try {
      this.adapter?.stop(turn.request.requestId);
    } catch {
      /* Client cancellation is already complete. */
    }
  }

  retry(messageId: string, notice: SdAiNotice | null): boolean {
    const last = this.lastAi();
    return Boolean(
      last?.id === messageId &&
      (last.status === 'stopped' || last.parts.some(part => part.type === 'error' && part.retryable && part.code !== 'quota')) &&
      this.#replay(messageId, notice)
    );
  }

  canRegenerate(messageId: string): boolean {
    const last = this.lastAi();
    return (
      last?.id === messageId &&
      last.status === 'done' &&
      this.#requests.has(messageId) &&
      !last.parts.some(part => part.type === 'proposal' && ['used', 'saved'].includes(this.proposalState(messageId, part.id)))
    );
  }

  regenerate(messageId: string, notice: SdAiNotice | null): boolean {
    if (!this.canRegenerate(messageId) || !this.#replay(messageId, notice)) return false;
    this.feedback.update(entries => {
      const next = new Map(entries);
      next.delete(messageId);
      return next;
    });
    this.proposals.update(entries => new Map([...entries].filter(([id]) => !id.startsWith(messageId + '/'))));
    return true;
  }

  pickChoice(messageId: string, option: { id: string; label: string }, options: SendOptions): boolean {
    if (this.messages().at(-1)?.id !== messageId || this.selectedChoice().has(messageId)) return false;
    if (!this.send({ ...options, text: option.label, choiceId: option.id })) return false;
    this.selectedChoice.update(picked => new Map(picked).set(messageId, option.id));
    return true;
  }

  setFeedback(feedback: SdAiFeedback): void {
    this.feedback.update(entries => new Map(entries).set(feedback.messageId, feedback));
  }

  proposalState(messageId: string, proposalId: string): SdAiProposalState {
    return this.proposals().get(`${messageId}/${proposalId}`) ?? 'pending';
  }

  appliedChanges(messageId: string, proposalId: string): readonly SdAiChange[] | undefined {
    return this.#applied.get(`${messageId}/${proposalId}`);
  }

  setProposalState(messageId: string, proposalId: string, state: SdAiProposalState, changes?: readonly SdAiChange[]): void {
    const key = `${messageId}/${proposalId}`;
    if (state === 'used' && changes) this.#applied.set(key, changes);
    else if (state !== 'used') this.#applied.delete(key);
    this.proposals.update(states => new Map(states).set(key, state));
  }

  addAttachment(file: File): 'limit' | undefined {
    const image = file.type.startsWith('image/');
    if (image && this.attachments().filter(attachment => attachment.file.type.startsWith('image/')).length >= this.config.maxImages) {
      return 'limit';
    }
    const id = nextId();
    const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    const accepted = this.config.accept.split(',').some(value => {
      const entry = value.trim().toLowerCase();
      return entry === extension || entry === file.type || (entry.endsWith('/*') && file.type.startsWith(entry.slice(0, -1)));
    });
    const error = file.size > this.config.maxFileMB * 1024 * 1024 ? 'size' : !accepted ? 'type' : !this.adapter ? 'upload' : undefined;
    const previewUrl = image && !error && typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : undefined;
    this.attachments.update(attachments => [...attachments, { id, file, status: error ? 'error' : 'uploading', error, previewUrl }]);
    if (error || !this.adapter) return undefined;
    const subscription = new Subscription();
    this.#uploads.set(id, subscription);
    const update = (uploaded?: SdAiAttachment) => {
      this.attachments.update(attachments =>
        attachments.map(entry =>
          entry.id === id ? { ...entry, status: uploaded ? 'ready' : 'error', error: uploaded ? undefined : 'upload', uploaded } : entry
        )
      );
      this.#uploads.delete(id);
      subscription.unsubscribe();
    };
    try {
      subscription.add(
        this.adapter.upload(file).subscribe({
          next: event => {
            if (event.kind === 'done') update({ id: event.id, name: file.name, size: file.size, mime: file.type, href: event.href });
          },
          error: () => update(),
          complete: () => {
            if (this.#uploads.has(id)) update();
          },
        })
      );
    } catch {
      update();
    }
    return undefined;
  }

  removeAttachment(id: string): void {
    this.#uploads.get(id)?.unsubscribe();
    this.#uploads.delete(id);
    const previewUrl = this.attachments().find(attachment => attachment.id === id)?.previewUrl;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    this.attachments.update(attachments => attachments.filter(attachment => attachment.id !== id));
  }

  refreshSessions(): void {
    this.#history?.unsubscribe();
    if (!this.adapter) return;
    this.#history = this.adapter
      .sessions(this.key)
      .pipe(take(1))
      .subscribe({
        next: remote => {
          const byId = new Map(remote.map(item => [item.id, item]));
          for (const { messages: _, ...local } of this.#saved.values()) {
            const existing = byId.get(local.id);
            byId.set(local.id, existing?.closed ? existing : local);
          }
          this.sessions.set([...byId.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
        },
        error: () => undefined,
      });
  }

  newSession(): void {
    this.#load?.unsubscribe();
    this.loading.set(false);
    this.stop();
    this.#saveLocal();
    this.#resetDraft();
    this.activeSessionId.set(nextId());
    this.#setMessages([]);
  }

  openSession(id: string): void {
    if (id === this.activeSessionId()) return;
    this.#load?.unsubscribe();
    this.loading.set(false);
    this.stop();
    this.#saveLocal();
    const local = this.#saved.get(id);
    if (local) {
      this.#activate(local);
    } else if (this.adapter) {
      this.loading.set(true);
      this.#load = this.adapter
        .load(id)
        .pipe(take(1))
        .subscribe({
          next: session => this.#activate(session),
          error: () => this.loading.set(false),
          complete: () => this.loading.set(false),
        });
    }
  }

  closeSession(): void {
    const id = this.activeSessionId();
    if (!this.adapter || this.running() || !this.messages().length) return;
    this.adapter.closeSession(id).subscribe({
      next: () => this.#markClosed(id),
      complete: () => this.#markClosed(id),
      error: () => undefined,
    });
  }

  #markClosed(id: string): void {
    const saved = this.#saved.get(id);
    if (saved) saved.closed = true;
    this.sessions.update(sessions => sessions.map(session => (session.id === id ? { ...session, closed: true } : session)));
  }

  #activate(session: SdAiSession): void {
    this.#resetDraft();
    this.activeSessionId.set(session.id);
    this.#setMessages(session.messages);
  }

  #setMessages(messages: readonly SdAiMessage[]): void {
    this.messages.set(messages);
    const ui = this.#ui.get(this.activeSessionId());
    this.selectedChoice.set(ui?.choices ?? new Map());
    this.feedback.set(ui?.feedback ?? new Map());
    this.proposals.set(ui?.proposals ?? new Map());
  }

  #resetDraft(): void {
    this.draft.set('');
    for (const attachment of this.attachments()) this.removeAttachment(attachment.id);
  }

  #saveLocal(): void {
    const messages = this.messages();
    if (!messages.length) return;
    const id = this.activeSessionId();
    const current = this.sessions().find(session => session.id === id) ?? this.#saved.get(id);
    const first = messages.find(message => message.role === 'user');
    const firstText = first?.parts.find(part => part.type === 'text')?.markdown;
    const summary = {
      id,
      label: current?.label ?? (firstText?.slice(0, 80) || first?.attachments?.[0]?.name || 'Cuộc trò chuyện'),
      updatedAt: messages.at(-1)?.createdAt ?? new Date().toISOString(),
      closed: current?.closed,
    };
    this.#saved.set(id, { ...summary, messages });
    this.#ui.set(id, { choices: this.selectedChoice(), feedback: this.feedback(), proposals: this.proposals() });
    this.sessions.update(sessions => [summary, ...sessions.filter(session => session.id !== id)]);
  }

  #replay(messageId: string, notice: SdAiNotice | null): boolean {
    const request = this.#requests.get(messageId);
    if (!this.adapter || !request || this.running() || this.loading() || this.uploading() || noticeLocksInput(notice)) return false;
    this.#start({ ...request, requestId: nextId() }, messageId);
    return true;
  }

  #start(request: SdAiRequest, id: string): void {
    const turn: Turn = { request, messageId: id, subscription: new Subscription(), parts: new Map() };
    this.#turn = turn;
    this.#requests.set(id, request);
    this.running.set(true);
    this.messages.update(messages => [
      ...messages.filter(message => message.id !== id),
      { id, role: 'ai', parts: [], status: 'running', tier: request.tier, createdAt: new Date().toISOString() },
    ]);
    try {
      turn.subscription.add(
        this.adapter?.send(request).subscribe({
          next: event => this.#receive(turn, event),
          error: () => {
            if (this.#turn !== turn) return;
            this.#receive(turn, { type: 'error', code: 'network', text: 'Mất kết nối. Hãy thử lại.', retryable: true });
            this.#finish(turn, 'error');
          },
          complete: () => this.#finish(turn, 'done'),
        })
      );
    } catch {
      this.#receive(turn, { type: 'error', code: 'unknown', text: 'Hãy thử lại.', retryable: true });
      this.#finish(turn, 'error');
    }
  }

  #receive(turn: Turn, event: SdAiStreamEvent): void {
    if (this.#turn !== turn) return;
    if ('kind' in event && event.kind === 'done') {
      this.#finish(turn, 'done', event.followups);
      return;
    }
    const part = 'kind' in event ? event.part : event;
    const id = ('kind' in event ? event.id : undefined) ?? (part.type === 'steps' ? 'steps' : undefined);
    this.#patchMessage(turn.messageId, message => {
      const parts = [...message.parts];
      const index = id === undefined ? undefined : turn.parts.get(id);
      if (index === undefined) {
        if (id !== undefined) turn.parts.set(id, parts.length);
        parts.push(part);
      } else {
        const previous = parts[index];
        parts[index] =
          'kind' in event && event.append && previous.type === 'text' && part.type === 'text'
            ? { ...part, markdown: previous.markdown + part.markdown, citations: part.citations ?? previous.citations }
            : part;
      }
      return { ...message, parts };
    });
  }

  #finish(turn: Turn, status: SdAiMessage['status'], followups?: readonly string[]): void {
    if (this.#turn !== turn) return;
    this.#turn = undefined;
    this.running.set(false);
    turn.subscription.unsubscribe();
    this.#patchMessage(turn.messageId, message => ({
      ...message,
      status: status === 'done' && message.parts.some(part => part.type === 'error') ? 'error' : status,
      followups,
    }));
    this.#saveLocal();
  }

  #patchMessage(id: string, update: (message: SdAiMessage) => SdAiMessage): void {
    this.messages.update(messages => messages.map(message => (message.id === id ? update(message) : message)));
  }
}
