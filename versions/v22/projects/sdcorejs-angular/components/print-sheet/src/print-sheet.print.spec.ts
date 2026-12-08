import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { SD_PRINT_SHEET_ADAPTER, type SdPrintSheetAdapter, sdWindowPrintSheetAdapter } from './print-sheet.adapter';
import { SdPrintSheet } from './print-sheet.component';
import { SdPrintLabelDirective } from './print-sheet.templates';

/** Records calls in order and closes the "dialog" on demand. */
class FakeAdapter implements SdPrintSheetAdapter {
  readonly log: string[] = [];
  readonly #callbacks = new Set<() => void>();
  print(): void {
    this.log.push('print');
  }
  onAfterPrint(callback: () => void): () => void {
    this.#callbacks.add(callback);
    return () => this.#callbacks.delete(callback);
  }
  get listeners(): number {
    return this.#callbacks.size;
  }
  closeDialog(): void {
    for (const callback of [...this.#callbacks]) callback();
  }
}

interface Parcel {
  readonly code: string;
}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdPrintSheet, SdPrintLabelDirective],
  template: `
    <sd-print-sheet
      autoId="parcels"
      paper="label-100x150"
      [items]="items()"
      [ready]="ready()"
      (sdBeforePrint)="log.push('sdBeforePrint')"
      (sdAfterPrint)="log.push('sdAfterPrint')">
      <ng-template [sdPrintLabel]="items()" let-parcel>
        <strong class="code">{{ parcel.code }}</strong>
      </ng-template>
    </sd-print-sheet>
  `,
})
class LabelsHost {
  readonly sheet = viewChild.required(SdPrintSheet);
  readonly items = signal<readonly Parcel[]>([{ code: 'VD-001' }, { code: 'VD-002' }, { code: 'VD-003' }]);
  readonly ready = signal(true);
  log: string[] = [];
}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdPrintSheet],
  template: `<sd-print-sheet autoId="slip" paper="A5"><p>Phiếu thu PT-0001</p></sd-print-sheet>`,
})
class DocumentHost {
  readonly sheet = viewChild.required(SdPrintSheet);
}

describe('sd-print-sheet print()', () => {
  let adapter: FakeAdapter;

  beforeEach(() => {
    adapter = new FakeAdapter();
    TestBed.configureTestingModule({
      imports: [LabelsHost, DocumentHost],
      providers: [provideNoopAnimations(), { provide: SD_PRINT_SHEET_ADAPTER, useValue: adapter }],
    });
  });

  function render<T>(type: new () => T): ComponentFixture<T> {
    const fixture = TestBed.createComponent(type);
    fixture.detectChanges();
    fixture.detectChanges();
    return fixture;
  }

  const printButton = (fixture: ComponentFixture<unknown>, autoId: string): HTMLButtonElement =>
    fixture.nativeElement.querySelector(`[data-autoid="components-print-sheet-${autoId}-print"] button`);

  it('[PRS-U-05] waits for ready before it calls the adapter, then prints at once', async () => {
    const fixture = render(LabelsHost);
    fixture.componentInstance.ready.set(false);
    fixture.detectChanges();
    expect(printButton(fixture, 'parcels').closest('[data-loading]')?.getAttribute('data-loading')).toBe('true');

    let settled = false;
    const job = fixture.componentInstance
      .sheet()
      .print()
      .then(() => (settled = true));
    await fixture.whenStable();
    expect(adapter.log).toEqual([]);
    expect(fixture.componentInstance.log).toEqual([]);

    fixture.componentInstance.ready.set(true);
    fixture.detectChanges();
    await Promise.resolve();
    await Promise.resolve();
    expect(adapter.log).toEqual(['print']);
    expect(settled).toBeFalse();
    adapter.closeDialog();
    await job;
    expect(settled).toBeTrue();
  });

  it('rejects a print that waits for ready when the sheet is destroyed', async () => {
    const fixture = render(LabelsHost);
    fixture.componentInstance.ready.set(false);
    fixture.detectChanges();
    const job = fixture.componentInstance.sheet().print();
    fixture.destroy();
    await expectAsync(job).toBeRejectedWithError(/destroyed/);
    expect(adapter.log).toEqual([]);
  });

  it('rejects a print whose dialog is still open when the sheet is destroyed, and stops listening', async () => {
    const fixture = render(LabelsHost);
    const job = fixture.componentInstance.sheet().print();
    await Promise.resolve();
    expect(adapter.listeners).toBe(1);
    fixture.destroy();
    await expectAsync(job).toBeRejectedWithError(/destroyed/);
    expect(adapter.listeners).toBe(0);
  });

  it('[PRS-U-06] emits sdBeforePrint, prints, then emits sdAfterPrint after afterprint', async () => {
    const fixture = render(LabelsHost);
    const host = fixture.componentInstance;
    const order: string[] = [];
    spyOn(adapter, 'print').and.callFake(() => order.push(...host.log.splice(0), 'adapter.print'));
    const job = host.sheet().print();
    await Promise.resolve();
    expect(order).toEqual(['sdBeforePrint', 'adapter.print']);
    expect(host.log).toEqual([]);
    adapter.closeDialog();
    await job;
    expect(host.log).toEqual(['sdAfterPrint']);
    expect(adapter.listeners).toBe(0);
  });

  it('[PRS-U-07] moves focus back to the print button and announces the labels sent', async () => {
    const fixture = render(LabelsHost);
    const button = printButton(fixture, 'parcels');
    button.click();
    await Promise.resolve();
    (document.activeElement as HTMLElement | null)?.blur();
    adapter.closeDialog();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(document.activeElement).toBe(button);
    const live = fixture.nativeElement.querySelector('[data-autoid="components-print-sheet-parcels-live"]') as HTMLElement;
    expect(live.getAttribute('aria-live')).toBe('polite');
    expect(live.textContent?.trim()).toBe('Đã gửi 3 nhãn tới hộp thoại in');
  });

  it('announces a document in document mode', async () => {
    const fixture = render(DocumentHost);
    const job = fixture.componentInstance.sheet().print();
    await Promise.resolve();
    adapter.closeDialog();
    await job;
    fixture.detectChanges();
    const live = fixture.nativeElement.querySelector('[data-autoid="components-print-sheet-slip-live"]') as HTMLElement;
    expect(live.textContent?.trim()).toBe('Đã gửi bản in tới hộp thoại in');
    expect(document.activeElement).toBe(printButton(fixture, 'slip'));
  });

  it('[PRS-U-08] does not intercept Ctrl+P or Cmd+P', () => {
    render(LabelsHost);
    for (const init of [
      { key: 'p', ctrlKey: true },
      { key: 'p', metaKey: true },
    ]) {
      const event = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
      document.dispatchEvent(event);
      expect(event.defaultPrevented).toBeFalse();
    }
    expect(adapter.log).toEqual([]);
  });

  it('shares one job between calls made while a dialog is open, and rejects an adapter error', async () => {
    const fixture = render(LabelsHost);
    const sheet = fixture.componentInstance.sheet();
    const first = sheet.print();
    expect(sheet.print()).toBe(first);
    await Promise.resolve();
    adapter.closeDialog();
    await first;
    expect(adapter.log).toEqual(['print']);

    spyOn(adapter, 'print').and.throwError('blocked');
    await expectAsync(sheet.print()).toBeRejectedWithError('blocked');
    expect(adapter.listeners).toBe(0);
  });
});

describe('sd-print-sheet default adapter', () => {
  it('prints through window.print() and listens to afterprint until removed', () => {
    const target = new EventTarget();
    const view = Object.assign(target, { print: jasmine.createSpy('print') }) as unknown as Window;
    const adapter = sdWindowPrintSheetAdapter(view);
    const after = jasmine.createSpy('after');
    const off = adapter.onAfterPrint(after);
    adapter.print();
    expect(view.print).toHaveBeenCalledTimes(1);
    target.dispatchEvent(new Event('afterprint'));
    expect(after).toHaveBeenCalledTimes(1);
    off();
    target.dispatchEvent(new Event('afterprint'));
    expect(after).toHaveBeenCalledTimes(1);
  });
});
