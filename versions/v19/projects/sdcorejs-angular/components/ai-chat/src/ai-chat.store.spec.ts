import { TestBed } from '@angular/core/testing';
import { EMPTY, Subject, of } from 'rxjs';
import {
  SD_AI_CHAT_ADAPTER,
  SD_AI_PRESET,
  type SdAiChatAdapter,
  type SdAiRequest,
  type SdAiStreamEvent,
  type SdAiUploadEvent,
} from './ai-chat.models';
import { SdAiChatStore, maskSecrets } from './ai-chat.store';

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

  it('blocks sending while offline and skips unexpectedly empty uploads', () => {
    const channel = store.channel('record:1');
    expect(channel.send({ ...options, text: 'A', notice: { kind: 'offline', text: 'Mất kết nối' } })).toBeFalse();
    adapter.upload.and.returnValue(EMPTY);
    channel.addAttachment(new File(['small'], 'doc.pdf', { type: 'application/pdf' }));
    expect(channel.attachments()[0].status).toBe('error');
    expect(channel.running()).toBeFalse();
  });
});
