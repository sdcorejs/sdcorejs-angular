import { Observable, Subscriber, Subscription } from 'rxjs';
import type { SdAiChatAdapter, SdAiRequest, SdAiStreamEvent } from './ai-chat.models';

/** Keep one live transport per turn. A resume cursor identifies an event, not a text block. */
export function chatStream(adapter: SdAiChatAdapter, request: SdAiRequest, timeoutMs: number): Observable<SdAiStreamEvent> {
  return new Observable(observer => {
    const lifetime = new Subscription();
    let transport: Subscriber<SdAiStreamEvent>;
    let deadline: ReturnType<typeof setTimeout> | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let delay = 1000;
    let cursor: string | undefined;
    const seen = new Set<string>();
    const clearDeadline = () => {
      clearTimeout(deadline);
      deadline = undefined;
      delay = 1000;
    };
    lifetime.add(() => {
      clearTimeout(retry);
      clearDeadline();
    });
    observer.add(lifetime);

    function reconnect(): void {
      transport.unsubscribe();
      if (!adapter.resume || timeoutMs <= 0) {
        observer.error(new Error('Disconnected'));
        return;
      }
      if (deadline === undefined) {
        observer.next({ kind: 'status', status: 'reconnecting' });
        deadline = setTimeout(() => observer.error(new Error('Reconnect timed out')), timeoutMs);
      }
      retry = setTimeout(() => connect(true), delay);
      delay *= 2;
    }

    function connect(resuming: boolean): void {
      let received = false;
      transport = new Subscriber<SdAiStreamEvent>({
        next(event) {
          if ('kind' in event && event.eventId !== undefined) {
            if (seen.has(event.eventId)) return;
            seen.add(event.eventId);
            cursor = event.eventId;
          }
          if ('kind' in event && event.kind === 'status' && event.status === 'reconnecting') {
            reconnect();
            return;
          }
          if (resuming && !received) {
            clearDeadline();
            if (!('kind' in event && event.kind === 'status')) observer.next({ kind: 'status', status: 'resumed' });
          }
          received = true;
          observer.next(event);
          if ('kind' in event && (event.kind === 'done' || event.kind === 'error')) observer.complete();
        },
        error: reconnect,
        complete: () => (resuming && !received ? reconnect() : observer.complete()),
      });
      lifetime.add(transport);
      try {
        const stream = resuming ? adapter.resume!(request.requestId, cursor) : adapter.send(request);
        stream.subscribe(transport);
      } catch {
        reconnect();
      }
    }
    connect(false);
  });
}
