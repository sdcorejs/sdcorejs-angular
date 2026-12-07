import { ComponentFixture, TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

import { SD_SCAN_DECODER } from './scan-input.decoder';
import { SdScanContext, SdScanResult } from './scan-input.model';
import { ScanHostComponent, deferredValidate, scan } from './scan-input.testing';
import { ɵSdScanDuplicateLog, ɵSdScanQueue } from './scan-input.wedge';

describe('sd-scan-input queue and duplicates', () => {
  describe('ɵSdScanQueue', () => {
    it('keeps the order and refuses an item past the capacity', () => {
      const queue = new ɵSdScanQueue<string>();
      expect(queue.offer('a', 2)).toBeTrue();
      expect(queue.offer('b', 2)).toBeTrue();
      expect(queue.offer('c', 2)).toBeFalse();
      expect(queue.size).toBe(2);
      expect(queue.take()).toBe('a');
      expect(queue.take()).toBe('b');
      expect(queue.take()).toBeUndefined();
    });

    it('a capacity of 0 refuses everything', () => {
      expect(new ɵSdScanQueue<string>().offer('a', 0)).toBeFalse();
    });
  });

  describe('ɵSdScanDuplicateLog', () => {
    it('counts sends of a code inside the window, the boundary included', () => {
      const log = new ɵSdScanDuplicateLog();
      expect(log.record('A', 0, 10_000)).toBe(1);
      expect(log.record('B', 100, 10_000)).toBe(1);
      expect(log.record('A', 10_000, 10_000)).toBe(2);
      expect(log.record('A', 20_001, 10_000)).toBe(1);
    });

    it('forgets one send', () => {
      const log = new ɵSdScanDuplicateLog();
      log.record('A', 0, 10_000);
      log.record('A', 5, 10_000);
      log.forget('A', 5);
      expect(log.record('A', 6, 10_000)).toBe(2);
      log.clear();
      expect(log.size).toBe(0);
    });
  });

  describe('in the component', () => {
    let fixture: ComponentFixture<ScanHostComponent>;
    let host: ScanHostComponent;
    const root = (): HTMLElement => fixture.nativeElement;
    const field = (): HTMLInputElement => root().querySelector('[data-autoid="forms-scan-input-t"]')!;
    const statusRegion = (): HTMLElement => root().querySelector('[role="status"]')!;
    const alertRegion = (): HTMLElement => root().querySelector('[role="alert"]')!;

    beforeEach(() => {
      TestBed.configureTestingModule({
        imports: [ScanHostComponent],
        providers: [provideNoopAnimations(), { provide: SD_SCAN_DECODER, useValue: null }],
      });
      fixture = TestBed.createComponent(ScanHostComponent);
      host = fixture.componentInstance;
    });

    function render(): void {
      fixture.detectChanges();
      tick();
      fixture.detectChanges();
    }

    function settle(): void {
      tick();
      fixture.detectChanges();
    }

    it('[SCN-U-06] shows "Đang kiểm tra…" and aria-busy while validate runs', fakeAsync(() => {
      const pending = deferredValidate();
      host.validate = pending.validate;
      render();
      scan(field(), 'PK-1001');
      settle();

      expect(statusRegion().textContent).toContain('PK-1001');
      expect(statusRegion().textContent).toContain('Đang kiểm tra…');
      expect(root().querySelector('.sd-scan-input')!.getAttribute('aria-busy')).toBe('true');
      expect(statusRegion().getAttribute('aria-busy')).toBe('true');
      expect(root().querySelector('.sd-scan-input__spinner')).not.toBeNull();

      pending.resolveNext();
      settle();
      expect(root().querySelector('.sd-scan-input')!.getAttribute('aria-busy')).toBeNull();
      flush();
    }));

    it('[SCN-U-07] five scans wait while validate runs and come out in the order they were sent', fakeAsync(() => {
      const pending = deferredValidate();
      host.validate = pending.validate;
      render();
      const codes = ['C-1', 'C-2', 'C-3', 'C-4', 'C-5', 'C-6'];
      for (const code of codes) scan(field(), code);
      settle();
      expect(pending.validate).toHaveBeenCalledTimes(1);

      for (let index = 0; index < codes.length; index++) {
        pending.resolveNext();
        settle();
      }

      expect(host.scans.map(event => event.code)).toEqual(codes);
      expect(host.errors).toEqual([]);
      expect(pending.validate.calls.allArgs().map(([code]) => code)).toEqual(codes);
      flush();
    }));

    it('[SCN-U-08] queueSize 2: the third waiting scan is refused with queue-full and an alert', fakeAsync(() => {
      const pending = deferredValidate();
      host.validate = pending.validate;
      host.queueSize = 2;
      render();
      scan(field(), 'Q-1');
      scan(field(), 'Q-2');
      scan(field(), 'Q-3');
      scan(field(), 'Q-4');
      settle();

      expect(host.errors).toEqual([{ code: 'Q-4', reason: 'queue-full' }]);
      expect(alertRegion().textContent).toContain('Q-4');
      expect(alertRegion().textContent).toContain('Đang xử lý 3 mã');
      const refused = root().querySelector('tr[data-code="Q-4"]');
      expect(refused?.getAttribute('data-status')).toBe('rejected');

      pending.resolveNext();
      settle();
      pending.resolveNext();
      settle();
      pending.resolveNext();
      settle();
      expect(host.scans.map(event => event.code)).toEqual(['Q-1', 'Q-2', 'Q-3']);
      flush();
    }));

    it('[SCN-U-09] validate rejects: validate-failed, the value stays', fakeAsync(() => {
      const pending = deferredValidate();
      host.validate = pending.validate;
      render();
      scan(field(), 'OK-1');
      settle();
      pending.resolveNext('accepted');
      settle();
      expect(host.value).toBe('OK-1');

      scan(field(), 'BAD-1');
      settle();
      const failure = new Error('network');
      pending.rejectNext(failure);
      settle();

      expect(host.errors).toEqual([{ code: 'BAD-1', reason: 'validate-failed', error: failure }]);
      expect(host.value).toBe('OK-1');
      expect(host.scans.map(event => event.code)).toEqual(['OK-1']);
      expect(alertRegion().textContent).toContain('Không kiểm tra được BAD-1');
      flush();
    }));

    it('[SCN-U-09] a result that is not an SdScanResult counts as validate-failed', fakeAsync(() => {
      host.validate = () => Promise.resolve(undefined as unknown as SdScanResult);
      render();
      scan(field(), 'ODD-1');
      settle();

      expect(host.errors.length).toBe(1);
      expect(host.errors[0].reason).toBe('validate-failed');
      flush();
    }));

    it('[SCN-U-13] block: the same code twice in 10s does not call validate again', fakeAsync(() => {
      const validate = jasmine.createSpy('validate').and.resolveTo({ status: 'accepted' });
      host.validate = validate;
      host.duplicate = 'block';
      render();
      scan(field(), 'DUP-1');
      settle();
      tick(2_000);
      scan(field(), 'DUP-1');
      settle();

      expect(validate).toHaveBeenCalledTimes(1);
      expect(host.scans.map(event => event.result.status)).toEqual(['accepted', 'duplicate']);
      expect(host.errors).toEqual([{ code: 'DUP-1', reason: 'duplicate' }]);
      expect(alertRegion().textContent).toContain('Đã quét 2 lần DUP-1 trong 10 giây.');
      flush();
    }));

    it('[SCN-U-14] warn: validate gets ctx.count 2 and the result shows as a duplicate', fakeAsync(() => {
      const contexts: SdScanContext[] = [];
      host.validate = (_code, context) => {
        contexts.push(context);
        return Promise.resolve({ status: 'accepted', message: 'Kiện 2/40' });
      };
      render();
      scan(field(), 'DUP-2');
      settle();
      scan(field(), 'DUP-2');
      settle();

      expect(contexts.map(context => context.count)).toEqual([1, 2]);
      expect(contexts[0].source).toBe('scanner');
      expect(contexts[0].signal).toEqual(jasmine.any(AbortSignal));
      expect(host.scans.map(event => event.result.status)).toEqual(['accepted', 'duplicate']);
      expect(host.errors).toEqual([]);
      expect(alertRegion().textContent).toContain('Trùng');
      expect(alertRegion().textContent).toContain('Kiện 2/40');
      expect(root().querySelector('.sd-scan-input__feedback')!.getAttribute('data-state')).toBe('duplicate');
      flush();
    }));

    it('[SCN-U-14] warn keeps a rejection as a rejection', fakeAsync(() => {
      host.validate = () => Promise.resolve({ status: 'rejected' });
      render();
      scan(field(), 'DUP-3');
      settle();
      scan(field(), 'DUP-3');
      settle();

      expect(host.scans.map(event => event.result.status)).toEqual(['rejected', 'rejected']);
      flush();
    }));

    it('[SCN-U-15] the same code 1ms after the window is a new scan', fakeAsync(() => {
      const counts: number[] = [];
      host.validate = (_code, context) => {
        counts.push(context.count);
        return Promise.resolve({ status: 'accepted' });
      };
      host.duplicate = 'block';
      render();
      scan(field(), 'WIN-1');
      settle();
      // Each send happens when Enter is pressed, 5 x 5ms after the first character: 10001ms between the two sends.
      tick(10_001 - 5 * 'WIN-1'.length);
      scan(field(), 'WIN-1');
      settle();

      expect(counts).toEqual([1, 1]);
      expect(host.scans.map(event => event.result.status)).toEqual(['accepted', 'accepted']);
      flush();
    }));

    it('allow: a duplicate is a new scan, ctx.count still counts', fakeAsync(() => {
      const counts: number[] = [];
      host.validate = (_code, context) => {
        counts.push(context.count);
        return Promise.resolve({ status: 'accepted' });
      };
      host.duplicate = 'allow';
      render();
      scan(field(), 'AL-1');
      settle();
      scan(field(), 'AL-1');
      settle();

      expect(counts).toEqual([1, 2]);
      expect(host.scans.map(event => event.result.status)).toEqual(['accepted', 'accepted']);
      flush();
    }));

    it('[SCN-E-07] 50 scans of 13 characters, validate 100ms, 300ms apart: none lost, in order', fakeAsync(() => {
      host.validate = code => new Promise(resolve => setTimeout(() => resolve({ status: 'accepted', message: code }), 100));
      host.historySize = 50;
      render();
      const codes = Array.from({ length: 50 }, (_, index) => `893504950${String(index).padStart(4, '0')}`);
      for (const code of codes) {
        scan(field(), code);
        tick(300 - 13 * 5);
      }
      tick(1_000);
      fixture.detectChanges();

      expect(host.scans.map(event => event.code)).toEqual(codes);
      expect(host.errors).toEqual([]);
      expect(root().querySelectorAll('tbody tr[data-code]').length).toBe(50);
      flush();
    }));
  });
});
