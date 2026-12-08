import { TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { FakeResizeObserver, deferred, type Deferred } from '../../../testing/schedule-testing';
import { ɵSdViewTabCountQueue } from './view-tabs.count-queue';
import { ɵsdViewTabsCompactCount, ɵsdViewTabsFullCount } from './view-tabs.format';
import type { SdViewTab } from './view-tabs.model';
import { SYSTEM_VIEWS, ViewTabsHost, configureViewTabs, createViewTabs, status, type Order } from './view-tabs.testing';

const eight: readonly SdViewTab<Order>[] = Array.from({ length: 8 }, (_, index) => ({
  id: `v${index}`,
  label: `Hàng ${index}`,
  query: status(`s${index}`),
  scope: 'system' as const,
}));

describe('sd-view-tabs counts', () => {
  it('[VTB-U-06] formats counts compactly for the locale (vi, en)', () => {
    const compact = (value: number, locale: string): string =>
      new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
    for (const locale of ['vi-VN', 'en-US']) {
      for (const value of [18, 1200, 1250000]) expect(ɵsdViewTabsCompactCount(value, locale)).toBe(compact(value, locale));
    }
    expect(ɵsdViewTabsCompactCount(18, 'en-US')).toBe('18');
    expect(ɵsdViewTabsCompactCount(1200, 'en-US')).toBe('1.2K');
    expect(ɵsdViewTabsCompactCount(1250000, 'en-US')).toBe('1.3M');
    // Vietnamese: decimal comma, its own compact suffix.
    expect(ɵsdViewTabsCompactCount(1200, 'vi-VN')).toContain('1,2');
    expect(ɵsdViewTabsFullCount(1200, 'en-US')).toBe('1,200');
    expect(ɵsdViewTabsFullCount(1200, 'vi-VN')).toBe('1.200');
  });

  it('[VTB-U-07] shows ··· while loading and ! on error, each with its own accessible name', async () => {
    const t = await createViewTabs(host => host.counts.set({ pending: 18, shipping: 'loading', done: 'error' }));
    const chip = (id: string): string | undefined => t.tab(id).querySelector('.sd-view-tabs__count')?.textContent?.trim();
    expect(chip('pending')).toBe('18');
    expect(chip('shipping')).toBe('···');
    expect(chip('done')).toBe('!');
    expect(t.tab('pending').getAttribute('aria-label')).toBe('Chờ xử lý, 18');
    expect(t.tab('shipping').getAttribute('aria-label')).toBe('Đang giao, đang tải số lượng');
    expect(t.tab('done').getAttribute('aria-label')).toBe('Hoàn tất, không tải được số lượng');
    expect(t.tab('done').querySelector('.sd-view-tabs__count')?.getAttribute('data-state')).toBe('error');
    // A view with a failed count still opens.
    t.tab('done').click();
    await t.stable();
    expect(t.selected()).toBe('done');
  });

  it('[VTB-U-07] counts in thousands show compact text and the full number in the name', async () => {
    const t = await createViewTabs(host => host.counts.set({ pending: 1200 }));
    expect(t.tab('pending').getAttribute('aria-label')).toBe('Chờ xử lý, 1.200');
    expect(t.tab('pending').querySelector('.sd-view-tabs__count')?.textContent?.trim()).toBe(ɵsdViewTabsCompactCount(1200, 'vi-VN'));
  });

  it('[VTB-U-08] runs count() at most 3 at a time and aborts every signal when destroyed', async () => {
    const calls: { id: string; signal: AbortSignal; result: Deferred<number> }[] = [];
    const t = await createViewTabs(host => {
      host.views.set(eight);
      host.maxVisible.set(10);
      host.count.set((view, signal) => {
        const result = deferred<number>();
        calls.push({ id: view.id, signal, result });
        return result.promise;
      });
    });
    expect(calls.map(call => call.id)).toEqual(['v0', 'v1', 'v2']);
    expect(t.tab('v0').querySelector('.sd-view-tabs__count')?.textContent?.trim()).toBe('···');

    calls[0].result.resolve(5);
    await t.stable();
    expect(calls.map(call => call.id)).toEqual(['v0', 'v1', 'v2', 'v3']);
    expect(t.tab('v0').querySelector('.sd-view-tabs__count')?.textContent?.trim()).toBe('5');

    calls[1].result.reject(new Error('offline'));
    await t.stable();
    expect(t.tab('v1').querySelector('.sd-view-tabs__count')?.getAttribute('data-state')).toBe('error');
    expect(calls.length).toBe(5);

    t.fixture.destroy();
    expect(calls.slice(2).every(call => call.signal.aborted)).toBeTrue();
  });

  it('counts wins over count(); new views abort and restart only what is unknown', async () => {
    const count = jasmine.createSpy('count').and.resolveTo(3);
    const t = await createViewTabs(host => {
      host.count.set(count);
      host.counts.set({ pending: 1 });
    });
    expect(count).not.toHaveBeenCalled();
    t.host.counts.set(undefined);
    await t.stable();
    expect(count).toHaveBeenCalledTimes(3);
    t.host.views.set([...SYSTEM_VIEWS, { id: 'late', label: 'Trễ hạn', query: status('late'), scope: 'system' }]);
    await t.stable();
    expect(count).toHaveBeenCalledTimes(4);
    expect(count.calls.mostRecent().args[0].id).toBe('late');

    t.host.tabs().refreshCounts();
    await t.stable();
    expect(count).toHaveBeenCalledTimes(8);
  });

  it('ɵSdViewTabCountQueue keeps the limit and drops results after abort', async () => {
    const results: [string, number | 'error'][] = [];
    const queue = new ɵSdViewTabCountQueue((id, value) => results.push([id, value]), 2);
    const jobs = ['a', 'b', 'c'].map(id => ({ id, pending: deferred<number>() }));
    let running = 0;
    let peak = 0;
    queue.add(
      jobs.map(job => ({
        id: job.id,
        run: () => {
          running++;
          peak = Math.max(peak, running);
          return job.pending.promise.finally(() => running--);
        },
      }))
    );
    expect(queue.pending).toBe(3);
    jobs[0].pending.resolve(1);
    // why: a fixed number of `await Promise.resolve()` depends on how many microtasks `finally` and the queue's
    // `then` take, which differs between Promise implementations (zone.js, coverage builds). One macrotask drains them.
    await new Promise(resolve => setTimeout(resolve));
    expect(results).toEqual([['a', 1]]);
    expect(queue.pending).toBe(2);
    queue.abort();
    jobs[1].pending.resolve(2);
    jobs[2].pending.resolve(3);
    await new Promise(resolve => setTimeout(resolve));
    expect(peak).toBe(2);
    expect(results).toEqual([['a', 1]]);
    expect(queue.pending).toBe(0);
  });

  it('[VTB-U-09] announces count changes in one polite region, at most once a second', fakeAsync(() => {
    const restore = FakeResizeObserver.install();
    try {
      configureViewTabs();
      const fixture = TestBed.createComponent(ViewTabsHost);
      fixture.componentInstance.counts.set({ pending: 18, shipping: 6 });
      fixture.detectChanges();
      tick(50);
      const live = fixture.nativeElement.querySelector('[aria-live="polite"]') as HTMLElement;
      expect(live.textContent?.trim()).toBe('');
      const seen: string[] = [];
      const record = (): void => {
        const text = live.textContent?.trim() ?? '';
        if (text !== (seen[seen.length - 1] ?? '')) seen.push(text);
      };
      for (let step = 1; step <= 5; step++) {
        fixture.componentInstance.counts.set({ pending: 18 + step, shipping: 6 });
        fixture.detectChanges();
        tick(150);
        fixture.detectChanges();
        record();
      }
      expect(seen).toEqual([]);
      tick(1000);
      fixture.detectChanges();
      record();
      tick(2000);
      fixture.detectChanges();
      record();
      expect(seen).toEqual(['Chờ xử lý, 23']);
      flush();
      fixture.destroy();
    } finally {
      restore();
    }
  }));
});
