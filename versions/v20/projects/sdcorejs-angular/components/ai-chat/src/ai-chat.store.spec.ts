import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { EMPTY, NEVER, Subject, of, throwError } from 'rxjs';
import {
  SD_AI_CHAT_ADAPTER,
  SD_AI_PRESET,
  type SdAiChatAdapter,
  type SdAiAsk,
  type SdAiRequest,
  type SdAiStreamEvent,
  type SdAiUploadEvent,
} from './ai-chat.models';
import { SdAiChatStore, askKey, maskSecrets } from './ai-chat.store';

describe('SdAiChatStore', () => {
  const profile = { key: 'contracts', name: 'Lumi', intro: '', capabilities: SD_AI_PRESET.editor, suggestions: [] };
  const options = { profile, context: [], tier: 'standard', notice: null } as const;
  let adapter: jasmine.SpyObj<SdAiChatAdapter>;
  let replies: Subject<SdAiStreamEvent>[];
  let upload: Subject<SdAiUploadEvent>;
  let store: SdAiChatStore;

  beforeEach(() => {
    adapter = jasmine.createSpyObj<SdAiChatAdapter>('adapter', ['send', 'stop', 'sessions', 'load', 'closeSession', 'mention', 'upload']);
    replies = [];
    upload = new Subject();
    adapter.send.and.callFake(() => {
      const reply = new Subject<SdAiStreamEvent>();
      replies.push(reply);
      return reply;
    });
    adapter.sessions.and.returnValue(of([]));
    adapter.load.and.returnValue(EMPTY);
    adapter.closeSession.and.returnValue(EMPTY);
    adapter.upload.and.returnValue(upload);
    TestBed.configureTestingModule({ providers: [{ provide: SD_AI_CHAT_ADAPTER, useValue: adapter }] });
    store = TestBed.inject(SdAiChatStore);
  });

  it('masks secrets in the request, visible history, and every retry', () => {
    const channel = store.channel('record:1');
    const text = 'mật khẩu: thử-nghiệm, token=sample and api key "another secret"';
    expect(maskSecrets(text)).toBe('mật khẩu: ••••••, token=•••••• and api key ••••••');
    channel.draft.set(text);
    expect(channel.send(options)).toBeTrue();
    const first = adapter.send.calls.mostRecent().args[0];
    expect(first.text).toBe(maskSecrets(text));
    expect(channel.messages()[0].masked).toBeTrue();
    expect(JSON.stringify(channel.messages())).not.toContain('another secret');
    const answer = channel.lastAi()!;
    channel.stop();
    expect(channel.retry(answer.id, null)).toBeTrue();
    const second = adapter.send.calls.mostRecent().args[0];
    expect(second).toEqual({ ...first, requestId: second.requestId });
    expect(second.requestId).not.toBe(first.requestId);
  });

  it('updates a step and appends text chunks in place and keeps the reply on stop', () => {
    const channel = store.channel('record:1');
    channel.send({ ...options, text: 'Tóm tắt' });
    const reply = replies[0];
    reply.next({ type: 'steps', items: ['Đọc', 'So sánh'], current: 0 });
    reply.next({ kind: 'part', id: 'body', part: { type: 'text', markdown: 'A' } });
    reply.next({ type: 'steps', items: ['Đọc', 'So sánh'], current: 1 });
    reply.next({ kind: 'part', id: 'body', append: true, part: { type: 'text', markdown: 'B' } });
    channel.draft.set('Bản nháp tiếp theo');
    expect(channel.send(options)).toBeFalse();
    channel.stop();
    reply.next({ type: 'text', markdown: 'Lượt đã dừng' });
    expect(channel.lastAi()).toEqual(
      jasmine.objectContaining({
        status: 'stopped',
        parts: [
          { type: 'steps', current: 1, items: ['Đọc', 'So sánh'] },
          { type: 'text', markdown: 'AB', citations: undefined },
        ],
      })
    );
    expect(channel.draft()).toBe('Bản nháp tiếp theo');
    expect(adapter.stop).toHaveBeenCalledOnceWith(adapter.send.calls.mostRecent().args[0].requestId);
  });

  it('keeps received content after a stream error, then retries without duplicating the user turn', () => {
    const channel = store.channel('record:1');
    channel.send({ ...options, text: 'Tóm tắt' });
    replies[0].next({ type: 'text', markdown: 'Một phần' });
    replies[0].error(new Error('offline'));
    const answer = channel.lastAi()!;
    expect(answer.status).toBe('error');
    expect(answer.parts.map(part => part.type)).toEqual(['text', 'error']);
    expect(channel.retry(answer.id, null)).toBeTrue();
    replies[1].next({ type: 'text', markdown: 'Xong' });
    replies[1].next({ kind: 'done', followups: ['Kiểm tra tiếp'] });
    expect(channel.messages().length).toBe(2);
    expect(channel.lastAi()?.followups).toEqual(['Kiểm tra tiếp']);
  });

  it('locks old choices, and regeneration remains locked until applied draft changes are undone', () => {
    const channel = store.channel('record:1');
    channel.send({ ...options, text: 'Cập nhật' });
    const choice = { id: 'new', label: 'Dùng bản mới' };
    replies[0].next({ type: 'choices', question: 'Bản nào?', options: [choice] });
    replies[0].complete();
    const first = channel.lastAi()!;
    expect(channel.pickChoice(first.id, choice, options)).toBeTrue();
    replies[1].next({ type: 'proposal', id: 'p', title: 'Sửa', changes: [{ key: 'amount', label: 'Giá', from: '1', to: '2' }] });
    replies[1].complete();
    const second = channel.lastAi()!;
    expect(channel.pickChoice(first.id, choice, options)).toBeFalse();
    expect(channel.canRegenerate(first.id)).toBeFalse();
    channel.details().pendingProposals.set(new Set([second.id + '/p']));
    expect(channel.regenerate(second.id, null)).toBeFalse();
    channel.details().pendingProposals.set(new Set());
    channel.setProposalState(second.id, 'p', 'used');
    expect(channel.canRegenerate(second.id)).toBeFalse();
    channel.setProposalState(second.id, 'p', 'undone');
    expect(channel.canRegenerate(second.id)).toBeTrue();
  });

  it('blocks upload in progress, rejects large files, and sends valid files without text', () => {
    const channel = store.channel('record:1');
    const big = new File([new Uint8Array(11 * 1024 * 1024)], 'large.pdf', { type: 'application/pdf' });
    channel.addAttachment(big);
    channel.addAttachment(new File(['small'], 'doc.pdf', { type: 'application/pdf' }));
    expect(channel.attachments().map(file => file.status)).toEqual(['error', 'uploading']);
    expect(adapter.upload.calls.count()).toBe(1);
    expect(channel.send({ ...options, text: 'Tệp này' })).toBeFalse();
    upload.next({ kind: 'done', id: 'doc-1' });
    expect(channel.send(options)).toBeTrue();
    const outbound: SdAiRequest = adapter.send.calls.mostRecent().args[0];
    expect(outbound.text).toBe('');
    expect(outbound.attachments.map(attachment => attachment.id)).toEqual(['doc-1']);
  });

  it('scopes drafts to a key and stops and archives a running conversation on new session', () => {
    const first = store.channel('record:1');
    const second = store.channel('record:2');
    expect(store.channel('record:1')).toBe(first);
    first.send({ ...options, text: 'Lượt trước' });
    const id = first.activeSessionId();
    second.draft.set('Bản ghi khác');
    first.newSession();
    expect(first.messages()).toEqual([]);
    expect(second.draft()).toBe('Bản ghi khác');
    expect(first.sessions()[0].id).toBe(id);
    first.openSession(id);
    expect(first.lastAi()?.status).toBe('stopped');
  });

  it('resumes the original turn, drops replayed event IDs, and applies a patch without another send', fakeAsync(() => {
    const resume = jasmine
      .createSpy('resume')
      .and.returnValue(
        of<SdAiStreamEvent[]>(
          { kind: 'part', eventId: 'a', part: { type: 'text', markdown: 'duplicate' } },
          { kind: 'patch', eventId: 'b', index: 0, part: { markdown: 'AB' } },
          { kind: 'done' }
        )
      );
    adapter.resume = resume;
    const channel = store.channel('resume');
    channel.send({ ...options, text: 'hi' });
    replies[0].next({ kind: 'part', eventId: 'a', part: { type: 'text', markdown: 'A' } });
    replies[0].next({ kind: 'status', status: 'reconnecting' });
    expect(channel.running()).toBeTrue();
    expect(channel.streamStatus()).toBe('reconnecting');
    tick(999);
    expect(resume).not.toHaveBeenCalled();
    tick(1);
    expect(resume).toHaveBeenCalledOnceWith(adapter.send.calls.first().args[0].requestId, 'a');
    expect(channel.lastAi()?.parts).toEqual([{ type: 'text', markdown: 'AB' }]);
    expect(channel.running()).toBeFalse();
    expect(adapter.send).toHaveBeenCalledTimes(1);
  }));

  it('bounds retry backoff including a hanging resume, and cancels reconnect on stop', fakeAsync(() => {
    const resume = jasmine.createSpy('resume').and.returnValues(
      throwError(() => new Error()),
      NEVER
    );
    adapter.resume = resume;
    const channel = store.channel('timeout', adapter, { ...store.config, reconnectTimeoutMs: 5000 });
    channel.send({ ...options, text: 'hi' });
    replies[0].next({ type: 'text', markdown: 'kept' });
    replies[0].error(new Error());
    tick(1000);
    expect(resume).toHaveBeenCalledTimes(1);
    tick(1999);
    expect(resume).toHaveBeenCalledTimes(1);
    tick(1);
    expect(resume).toHaveBeenCalledTimes(2);
    tick(2000);
    expect(channel.lastAi()?.status).toBe('error');
    expect(channel.lastAi()?.parts.map(part => part.type)).toEqual(['text', 'error']);
    channel.send({ ...options, text: 'again' });
    replies[1].error(new Error());
    channel.stop();
    tick(30000);
    expect(resume).toHaveBeenCalledTimes(2);
    expect(channel.lastAi()?.status).toBe('stopped');
  }));

  it('validates required answers and masks free text in structured answers, history and retries', () => {
    const channel = store.channel('ask', adapter, { ...store.config, maxChars: 8 });
    const ask: SdAiAsk = {
      type: 'ask',
      id: 'q',
      questions: [
        { key: 'owner', question: 'Owner?', short: 'Owner', options: [], allowOther: true },
        { key: 'optional', question: 'Extra?', options: [], required: false },
      ],
    };
    channel.send({ ...options, text: 'question' });
    replies[0].next(ask);
    replies[0].complete();
    const id = channel.lastAi()!.id;
    const key = askKey(id, 'q');
    channel.details().answers.set(new Map([[key, [{ questionKey: 'owner', otherText: '  ' }]]]));
    expect(channel.answerAsk(id, ask, options)).toBeFalse();
    channel.details().answers.set(new Map([[key, [{ questionKey: 'owner', otherText: 'token=secret' }]]]));
    channel.draft.set('next');
    channel.addAttachment(new File(['draft'], 'notes.pdf', { type: 'application/pdf' }));
    expect(channel.answerAsk(id, ask, options)).toBeTrue();
    expect(channel.draft()).toBe('next');
    expect(channel.uploading()).toBeTrue();
    upload.next({ kind: 'done', id: 'draft' });
    expect(channel.attachments()[0].uploaded?.id).toBe('draft');
    expect(adapter.send.calls.mostRecent().args[0].attachments).toEqual([]);
    const request = adapter.send.calls.mostRecent().args[0];
    expect(request.answers).toEqual([{ questionKey: 'owner', otherText: 'token=••••••' }]);
    expect(request.text).toBe('Owner: token=••••••');
    expect(channel.details().answers().get(key)).toEqual(request.answers);
    expect(channel.answerAsk(id, ask, options)).toBeFalse();
    channel.stop();
    channel.retry(channel.lastAi()!.id, null);
    expect(adapter.send.calls.mostRecent().args[0].answers).toEqual(request.answers);
  });

  it('isolates pins, quota, and cleared locks when switching between sessions', () => {
    const channel = store.channel('quota');
    const session = channel.activeSessionId();
    const pins = [{ id: 'p', kind: 'file', label: 'Plan' }];
    channel.details().pins.set(pins);
    channel.send({ ...options, text: 'quota', author: { id: 'me', name: 'Alex' } });
    expect(adapter.send.calls.mostRecent().args[0].pins).toEqual(pins);
    expect(channel.messages()[0].author?.id).toBe('me');
    replies[0].next({ type: 'limit', code: 'quota', text: 'No credits' });
    replies[0].complete();
    expect(channel.send({ ...options, text: 'new' })).toBeFalse();
    expect(channel.regenerate(channel.lastAi()!.id, null)).toBeFalse();
    channel.newSession();
    expect(channel.details().pins()).toEqual([]);
    expect(channel.details().limit()).toBeNull();
    channel.openSession(session);
    expect(channel.details().pins()).toEqual(pins);
    expect(channel.details().limit()?.code).toBe('quota');
    channel.details().limit.set(null);
    expect(channel.send({ ...options, text: 'new' })).toBeTrue();
  });

  it('shares equivalent scopes and isolates masking policies and label overrides', () => {
    const open = store.channel('same', adapter, { ...store.config, maskSecrets: false });
    const safe = store.channel('same');
    expect(store.channel('same', adapter, { ...store.config, shortcuts: { ...store.config.shortcuts } })).toBe(safe);
    expect(store.channel('same', adapter, store.config, { session: 'Session' })).not.toBe(safe);
    expect(open).not.toBe(safe);
    open.send({ ...options, text: 'token=first' });
    safe.send({ ...options, text: 'token=second' });
    expect(adapter.send.calls.mostRecent().args[0].text).toBe('token=••••••');
    expect(JSON.stringify(safe.messages())).not.toContain('first');
  });

  it('respects explicit remote limit snapshots including a cleared historical lock', () => {
    const channel = store.channel('remote');
    const quota = { type: 'limit', code: 'quota', text: 'Limit' } as const;
    const messages = [{ id: 'm', role: 'ai', status: 'done', createdAt: '', parts: [quota] }] as const;
    for (const [i, limit] of [undefined, null, { ...quota, lockInput: false }, quota].entries()) {
      const id = 'remote-' + i;
      adapter.load.and.returnValue(of({ id, label: id, updatedAt: '', messages, limit }));
      channel.openSession(id);
      expect(channel.canSend({ text: 'go', notice: null })).toBe(i === 1 || i === 2);
    }
  });

  it('resets per-field results and selection when regenerating a proposal with the same ID', () => {
    const channel = store.channel('replay');
    channel.send({ ...options, text: 'review' });
    const proposal = { type: 'proposal', id: 'p', title: 'Review', changes: [] } as const;
    replies[0].next(proposal);
    replies[0].complete();
    const id = channel.lastAi()!.id;
    const key = id + '/p';
    channel.details().results.set(new Map([[key, [{ key: 'old', ok: false }]]]));
    channel.details().selection.set(new Map([[key, ['old']]]));
    expect(channel.regenerate(id, null)).toBeTrue();
    replies[1].next(proposal);
    expect(channel.details().selection().has(key)).toBeFalse();
    expect(channel.details().results().has(key)).toBeFalse();
  });

  it('blocks sending while offline and skips unexpectedly empty uploads', () => {
    const channel = store.channel('record:1');
    expect(channel.send({ ...options, text: 'A', notice: { kind: 'offline', text: 'Mất kết nối' } })).toBeFalse();
    adapter.upload.and.returnValue(EMPTY);
    channel.addAttachment(new File(['small'], 'doc.pdf', { type: 'application/pdf' }));
    expect(channel.attachments()[0].status).toBe('error');
    expect(channel.running()).toBeFalse();
  });
});
