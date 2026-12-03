import { Injectable, computed, inject, signal } from '@angular/core';
import { chatStream } from './ai-chat-stream';
import { Subscription, take } from 'rxjs';
import {
  DEFAULT_AI_CHAT_CONFIG,
  SD_AI_CHAT_ADAPTER,
  SD_AI_CHAT_CONFIG,
  SD_AI_CHAT_I18N,
  type SdAiAnswer,
  type SdAiAsk,
  type SdAiAuthor,
  type SdAiChangeResult,
  type SdAiLimit,
  type SdAiPin,
  type SdAiStreamStatus,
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
  answers?: readonly SdAiAnswer[];
  author?: SdAiAuthor | null;
}

interface Turn {
  messageId: string;
  request: SdAiRequest;
  subscription: Subscription;
  parts: Map<string, number>;
}

class SessionInteractions {
  readonly pins = signal<readonly SdAiPin[]>([]);
  readonly limit = signal<SdAiLimit | null>(null);
  readonly limitActions = signal<ReadonlyMap<string, 'pending' | 'done'>>(new Map());
  readonly answers = signal<ReadonlyMap<string, readonly SdAiAnswer[]>>(new Map());
  readonly submitted = signal<ReadonlySet<string>>(new Set());
  readonly pendingProposals = signal<ReadonlySet<string>>(new Set());
  readonly selection = signal<ReadonlyMap<string, readonly string[]>>(new Map());
  readonly results = signal<ReadonlyMap<string, readonly SdAiChangeResult[]>>(new Map());
  readonly proposals = signal<ReadonlyMap<string, SdAiProposalState>>(new Map());
  readonly applied = new Map<string, readonly SdAiChange[]>();
}

export function askKey(messageId: string, askId: string): string {
  return JSON.stringify([messageId, askId]);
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
  readonly labels = inject(SD_AI_CHAT_I18N, { optional: true });
  readonly #channels = new WeakMap<SdAiChatAdapter, Map<string, AiChatChannel>>();
  readonly #withoutAdapter = new Map<string, AiChatChannel>();

  channel(key: string, adapter = this.adapter, config = this.config, labels = this.labels): AiChatChannel {
    let channels = adapter ? this.#channels.get(adapter) : this.#withoutAdapter;
    if (!channels) {
      channels = new Map();
      if (adapter) this.#channels.set(adapter, channels);
    }
    const scope = JSON.stringify([
      key,
      Object.keys(DEFAULT_AI_CHAT_CONFIG).map(name =>
        name === 'shortcuts' ? [config.shortcuts.panel, config.shortcuts.command] : config[name as keyof typeof config]
      ),
      labels &&
        Object.keys(labels)
          .sort()
          .map(name => [name, labels[name]]),
    ]);
    const current = channels.get(scope);
    if (current) return current;
    const channel = new AiChatChannel(key, adapter, config, labels);
    channels.set(scope, channel);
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
  readonly proposals = computed(() => this.details().proposals());
  readonly uploading = computed(() => this.attachments().some(attachment => attachment.status === 'uploading'));
  readonly lastAi = computed(() =>
    this.messages()
      .filter(message => message.role === 'ai')
      .at(-1)
  );

  readonly #requests = new Map<string, SdAiRequest>();
  readonly streamStatus = signal<SdAiStreamStatus | null>(null);
  readonly #interactions = new Map<string, SessionInteractions>();
  readonly details = computed(() => {
    const id = this.activeSessionId();
    let state = this.#interactions.get(id);
    if (!state) {
      state = new SessionInteractions();
      this.#interactions.set(id, state);
    }
    return state;
  });
  readonly #saved = new Map<string, SdAiSession>();
  readonly #uploads = new Map<string, Subscription>();
  readonly #ui = new Map<
    string,
    {
      choices: ReadonlyMap<string, string>;
      feedback: ReadonlyMap<string, SdAiFeedback>;
    }
  >();
  #turn?: Turn;
  #load?: Subscription;
  #history?: Subscription;

  constructor(
    readonly key: string,
    readonly adapter: SdAiChatAdapter | null,
    readonly config: typeof DEFAULT_AI_CHAT_CONFIG,
    readonly labels: Readonly<Record<string, string>> | null = null
  ) {}

  canSend(options: Pick<SendOptions, 'notice' | 'text' | 'answers' | 'choiceId'>): boolean {
    const inline = options.answers !== undefined || options.choiceId !== undefined;
    const text = (options.text ?? this.draft()).trim();
    return Boolean(
      this.adapter &&
      !this.running() &&
      !this.loading() &&
      (inline || !this.uploading()) &&
      !this.details().limit() &&
      !noticeLocksInput(options.notice) &&
      (inline || text.length <= this.config.maxChars) &&
      (text || (!inline && this.attachments().some(attachment => attachment.status === 'ready')))
    );
  }

  send(options: SendOptions): boolean {
    if (!this.canSend(options)) return false;
    const text = (options.text ?? this.draft()).trim();
    const outbound = this.config.maskSecrets ? maskSecrets(text) : text;
    const inline = options.answers !== undefined || options.choiceId !== undefined;
    const attachments = inline ? [] : this.attachments().flatMap(draft => (draft.uploaded ? [draft.uploaded] : []));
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
      ...(options.answers && {
        answers: options.answers.map(answer =>
          this.config.maskSecrets && answer.otherText ? { ...answer, otherText: maskSecrets(answer.otherText) } : answer
        ),
      }),
      ...(this.details().pins().length && { pins: [...this.details().pins()] }),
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
      ...(options.author && { author: options.author }),
      ...(request.pins && { pins: request.pins }),
    };
    if (!inline) this.#resetDraft();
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

  canReplayProposal(message: SdAiMessage): boolean {
    return !message.parts.some(
      part =>
        (part.type === 'limit' && part.action && this.details().limitActions().get(askKey(message.id, part.action.id)) === 'pending') ||
        (part.type === 'proposal' &&
          (this.details()
            .pendingProposals()
            .has(message.id + '/' + part.id) ||
            ['used', 'saved'].includes(this.proposalState(message.id, part.id))))
    );
  }

  retry(messageId: string, notice: SdAiNotice | null): boolean {
    const last = this.lastAi();
    return Boolean(
      last?.id === messageId &&
      this.canReplayProposal(last) &&
      (last.status === 'stopped' || last.parts.some(part => part.type === 'error' && part.retryable && part.code !== 'quota')) &&
      this.#replay(messageId, notice)
    );
  }

  canRegenerate(messageId: string): boolean {
    const last = this.lastAi();
    return last?.id === messageId && last.status === 'done' && this.#requests.has(messageId) && this.canReplayProposal(last);
  }

  regenerate(messageId: string, notice: SdAiNotice | null): boolean {
    return this.canRegenerate(messageId) && this.#replay(messageId, notice);
  }

  pickChoice(messageId: string, option: { id: string; label: string }, options: SendOptions): boolean {
    if (this.messages().at(-1)?.id !== messageId || this.selectedChoice().has(messageId)) return false;
    if (!this.send({ ...options, text: option.label, choiceId: option.id })) return false;
    this.selectedChoice.update(picked => new Map(picked).set(messageId, option.id));
    return true;
  }

  answerAsk(messageId: string, ask: SdAiAsk, options: SendOptions): boolean {
    const key = askKey(messageId, ask.id);
    const details = this.details();
    if (this.messages().at(-1)?.id !== messageId || details.submitted().has(key) || !options.profile.capabilities.includes('ask-back'))
      return false;
    const drafts = details.answers().get(key) ?? [];
    const answers: SdAiAnswer[] = [];
    const lines: string[] = [];
    for (const question of ask.questions) {
      const draft = drafts.find(answer => answer.questionKey === question.key);
      const option = question.options.find(item => item.id === draft?.optionId);
      const other = question.allowOther ? draft?.otherText?.trim().slice(0, 200) : undefined;
      if (option || other) {
        answers.push(option ? { questionKey: question.key, optionId: option.id } : { questionKey: question.key, otherText: other });
        lines.push((question.short ?? question.question) + ': ' + (option?.label ?? other));
      } else if (question.required !== false) return false;
    }
    if (!answers.length || !this.send({ ...options, text: lines.join('\n'), answers })) return false;
    details.answers.update(all =>
      new Map(all).set(
        key,
        answers.map(answer =>
          this.config.maskSecrets && answer.otherText ? { ...answer, otherText: maskSecrets(answer.otherText) } : answer
        )
      )
    );
    details.submitted.update(all => new Set(all).add(key));
    return true;
  }

  setFeedback(feedback: SdAiFeedback): void {
    this.feedback.update(entries => new Map(entries).set(feedback.messageId, feedback));
  }

  proposalState(messageId: string, proposalId: string): SdAiProposalState {
    return this.proposals().get(`${messageId}/${proposalId}`) ?? 'pending';
  }

  appliedChanges(messageId: string, proposalId: string): readonly SdAiChange[] | undefined {
    return this.details().applied.get(`${messageId}/${proposalId}`);
  }

  setProposalState(
    messageId: string,
    proposalId: string,
    state: SdAiProposalState,
    changes?: readonly SdAiChange[],
    details = this.details()
  ): void {
    const key = `${messageId}/${proposalId}`;
    if (state === 'used' && changes) details.applied.set(key, changes);
    else if (state !== 'used' && state !== 'saved') details.applied.delete(key);
    details.proposals.update(states => new Map(states).set(key, state));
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
    const firstLoad = !this.#interactions.has(session.id);
    this.#setMessages(session.messages);
    if (firstLoad) {
      const historicalLimit = session.messages
        .flatMap(message => message.parts)
        .filter(part => part.type === 'limit' && (part.lockInput ?? part.code === 'quota'))
        .at(-1);
      this.details().pins.set(session.pins ?? []);
      const limit = session.limit !== undefined ? session.limit : historicalLimit?.type === 'limit' ? historicalLimit : null;
      this.details().limit.set(limit && (limit.lockInput ?? limit.code === 'quota') ? limit : null);
    }
  }

  #setMessages(messages: readonly SdAiMessage[]): void {
    this.messages.set(messages);
    const ui = this.#ui.get(this.activeSessionId());
    this.selectedChoice.set(ui?.choices ?? new Map());
    this.feedback.set(ui?.feedback ?? new Map());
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
      label: current?.label ?? (firstText?.slice(0, 80) || first?.attachments?.[0]?.name || this.labels?.['session'] || 'Cuộc trò chuyện'),
      updatedAt: messages.at(-1)?.createdAt ?? new Date().toISOString(),
      closed: current?.closed,
    };
    this.#saved.set(id, { ...summary, messages });
    this.#ui.set(id, { choices: this.selectedChoice(), feedback: this.feedback() });
    this.sessions.update(sessions => [summary, ...sessions.filter(session => session.id !== id)]);
  }

  #replay(messageId: string, notice: SdAiNotice | null): boolean {
    const request = this.#requests.get(messageId);
    if (
      !this.adapter ||
      !request ||
      this.running() ||
      this.loading() ||
      this.uploading() ||
      this.details().limit() ||
      noticeLocksInput(notice)
    )
      return false;
    const message = this.lastAi();
    if (!message || message.id !== messageId || !this.canReplayProposal(message)) return false;
    const details = this.details();
    function removeKey<T>(entries: ReadonlyMap<string, T>, key: string): Map<string, T> {
      const next = new Map(entries);
      next.delete(key);
      return next;
    }
    for (const part of message.parts) {
      if (part.type === 'proposal') {
        const key = messageId + '/' + part.id;
        details.selection.update(entries => removeKey(entries, key));
        details.results.update(entries => removeKey(entries, key));
        details.proposals.update(entries => removeKey(entries, key));
        details.applied.delete(key);
      } else if (part.type === 'ask') {
        const key = askKey(messageId, part.id);
        details.answers.update(entries => removeKey(entries, key));
        details.submitted.update(entries => new Set([...entries].filter(id => id !== key)));
      } else if (part.type === 'limit' && part.action) {
        const key = askKey(messageId, part.action.id);
        details.limitActions.update(entries => removeKey(entries, key));
      }
    }
    this.feedback.update(entries => removeKey(entries, messageId));
    this.selectedChoice.update(entries => removeKey(entries, messageId));
    this.#start({ ...request, requestId: nextId() }, messageId);
    return true;
  }

  #start(request: SdAiRequest, id: string): void {
    const turn: Turn = { request, messageId: id, subscription: new Subscription(), parts: new Map() };
    this.#turn = turn;
    this.#requests.set(id, request);
    this.streamStatus.set(null);
    this.running.set(true);
    this.messages.update(messages => [
      ...messages.filter(message => message.id !== id),
      { id, role: 'ai', parts: [], status: 'running', tier: request.tier, createdAt: new Date().toISOString() },
    ]);
    try {
      turn.subscription.add(
        chatStream(this.adapter!, request, this.config.reconnectTimeoutMs).subscribe({
          next: event => this.#receive(turn, event),
          error: () => {
            if (this.#turn !== turn) return;
            this.#receive(turn, {
              type: 'error',
              code: 'network',
              text: this.labels?.['disconnected'] ?? 'Mất kết nối giữa chừng. Phần đã trả lời vẫn được giữ.',
              retryable: true,
            });
            this.#finish(turn, 'error');
          },
          complete: () => this.#finish(turn, 'done'),
        })
      );
    } catch {
      this.#receive(turn, { type: 'error', code: 'unknown', text: this.labels?.['retry'] ?? 'Thử lại', retryable: true });
      this.#finish(turn, 'error');
    }
  }

  #receive(turn: Turn, event: SdAiStreamEvent): void {
    if (this.#turn !== turn) return;
    if ('kind' in event && event.kind === 'done') {
      this.#finish(turn, 'done', event.followups);
      return;
    }
    if ('kind' in event && event.kind === 'status') {
      this.streamStatus.set(event.status);
      return;
    }
    if ('kind' in event && event.kind === 'patch') {
      this.#patchMessage(turn.messageId, message => {
        const current = message.parts[event.index];
        if (!current || (event.part.type && event.part.type !== current.type)) return message;
        const parts = [...message.parts];
        parts[event.index] = { ...current, ...event.part, type: current.type } as typeof current;
        this.#observeLimit(parts[event.index]);
        return { ...message, parts };
      });
      return;
    }
    const part = 'kind' in event ? event.part : event;
    this.#observeLimit(part);
    const id = ('kind' in event && event.kind === 'part' ? event.id : undefined) ?? (part.type === 'steps' ? 'steps' : undefined);
    this.#patchMessage(turn.messageId, message => {
      const parts = [...message.parts];
      const index = id === undefined ? undefined : turn.parts.get(id);
      if (index === undefined) {
        if (id !== undefined) turn.parts.set(id, parts.length);
        parts.push(part);
      } else {
        const previous = parts[index];
        parts[index] =
          'kind' in event && event.kind === 'part' && event.append && previous.type === 'text' && part.type === 'text'
            ? { ...part, markdown: previous.markdown + part.markdown, citations: part.citations ?? previous.citations }
            : part;
      }
      return { ...message, parts };
    });
  }

  #observeLimit(part: SdAiMessage['parts'][number]): void {
    if (part.type === 'limit' && (part.lockInput ?? part.code === 'quota')) this.details().limit.set(part);
  }

  #finish(turn: Turn, status: SdAiMessage['status'], followups?: readonly string[]): void {
    if (this.#turn !== turn) return;
    this.#turn = undefined;
    this.running.set(false);
    this.streamStatus.set(null);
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
