import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { By } from '@angular/platform-browser';
import { ReplaySubject } from 'rxjs';
import { SdTabRouterService } from '@sdcorejs/angular/components/tab-router';
import type { SdTabInfo } from '@sdcorejs/angular/components/tab-router';
import { SdAutoidInspector } from './autoid-inspector.component';
import { SD_AUTOID_INSPECTOR_CONFIGURATION } from './models/autoid-inspector-config.model';
import type { SdAutoidInspectorConfiguration } from './models/autoid-inspector-config.model';
import { SdAutoidExportService } from './services/autoid-export.service';

const STORAGE_KEY = 'sd-autoid-inspector.steps';

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  selector: 'sd-inspector-test-host',
  standalone: true,
  imports: [SdAutoidInspector],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <main #root id="inspector-test-root">
      <button data-autoid="save" aria-label="Lưu bộ lọc" (click)="clicked = clicked + 1">Save</button>
      <button data-autoid="save" data-invalid="true" data-error-message="Bắt buộc">Duplicate</button>
      <input data-autoid="hidden-field" style="display: none" />
      <sd-input><input placeholder="Thiếu AutoID" /></sd-input>
      <sd-table data-autoid="orders"><input data-autoid="table-search" /></sd-table>
      <div class="custom-required"></div>
    </main>
    <sd-autoid-inspector
      [disabled]="disabled"
      [config]="{ root, includeOverlays: config.includeOverlays, includeShell: config.includeShell }" />
  `,
})
class TestHost {
  disabled = false;
  clicked = 0;
  config: SdAutoidInspectorConfiguration = {};
}

describe('SdAutoidInspector', () => {
  let fixture: ComponentFixture<TestHost>;
  let inspector: SdAutoidInspector;
  let overlayContainer: HTMLElement | undefined;
  let testOutlet: HTMLElement | undefined;

  function mount(): void {
    fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    inspector = fixture.debugElement.query(By.directive(SdAutoidInspector)).componentInstance as SdAutoidInspector;
  }

  beforeEach(async () => {
    sessionStorage.removeItem(STORAGE_KEY);
    await TestBed.configureTestingModule({
      imports: [TestHost, NoopAnimationsModule],
      providers: [{ provide: SD_AUTOID_INSPECTOR_CONFIGURATION, useValue: { extraRequireSelectors: ['.custom-required'] } }],
    }).compileComponents();
    mount();
  });

  afterEach(() => {
    fixture.destroy();
    overlayContainer?.remove();
    testOutlet?.remove();
    overlayContainer = undefined;
    testOutlet = undefined;
    sessionStorage.removeItem(STORAGE_KEY);
  });

  const panel = () => fixture.nativeElement.querySelector('aside[aria-label="AutoId Inspector"]') as HTMLElement;
  const root = () => fixture.nativeElement.querySelector('main') as HTMLElement;
  const rows = () => [...panel().querySelectorAll<HTMLElement>('.sd-autoid-inspector__row')];
  const button = (label: string) =>
    [...panel().querySelectorAll<HTMLButtonElement>('button')].find(
      el =>
        el.getAttribute('aria-label') === label ||
        el.textContent?.trim() === label ||
        el.querySelector('.c-title:not([hidden])')?.textContent?.trim() === label
    ) as HTMLButtonElement;

  function open(): void {
    inspector.openPanel();
    fixture.detectChanges();
  }

  function click(label: string): void {
    button(label).click();
    fixture.detectChanges();
  }

  it('AI-01 and AI-16 open a 420px complementary panel without blocking app interaction', () => {
    const fab = fixture.nativeElement.querySelector('[data-autoid="sd-autoid-inspector-fab"]') as HTMLButtonElement;
    expect(fab.getAttribute('data-opened')).toBe('false');
    fab.click();
    fixture.detectChanges();
    expect(fab.getAttribute('data-opened')).toBe('true');
    expect(fab.closest('[hidden]')).not.toBeNull();
    expect(getComputedStyle(panel()).position).toBe('fixed');
    expect(panel().getBoundingClientRect().right).toBe(document.documentElement.clientWidth);
    expect(panel().getBoundingClientRect().width).toBe(Math.min(420, innerWidth));
    expect(getComputedStyle(panel()).height).toBe(`${window.innerHeight}px`);
    expect(fixture.nativeElement.querySelector('.sd-autoid-inspector__backdrop')).toBeNull();
    expect(panel().dataset['view']).toBe('list');
    expect(panel().dataset['highlightOn']).toBe('true');
    expect(panel().dataset['picking']).toBe('false');
    expect(panel().dataset['stepCount']).toBe('0');
    root().querySelector('button')?.click();
    expect(fixture.componentInstance.clicked).toBe(1);
  });

  it('does not open when disabled and clears styling when disabled after opening', () => {
    open();
    expect(root().querySelector('button')?.hasAttribute('data-sd-autoid-highlight')).toBeTrue();
    const originalCursor = document.documentElement.style.cursor;
    inspector.startPick();
    expect(document.documentElement.style.cursor).toBe('crosshair');
    fixture.componentInstance.disabled = true;
    fixture.detectChanges();
    inspector.openPanel();
    fixture.detectChanges();
    expect(panel()).toBeNull();
    expect(root().querySelector('button')?.hasAttribute('data-sd-autoid-highlight')).toBeFalse();
    expect(document.documentElement.style.cursor).toBe(originalCursor);
    expect(fixture.nativeElement.querySelector('[data-autoid="sd-autoid-inspector-fab"]')).toBeNull();
    fixture.componentInstance.disabled = false;
    fixture.detectChanges();
    open();
    expect(panel()).not.toBeNull();
    expect(root().querySelector('button')?.hasAttribute('data-sd-autoid-highlight')).toBeTrue();
  });

  it('defaults to active and coerces the disabled boolean attribute', () => {
    const standalone = TestBed.createComponent(SdAutoidInspector);
    try {
      standalone.detectChanges();
      const fab = () => standalone.nativeElement.querySelector('[data-autoid="sd-autoid-inspector-fab"]');
      expect(standalone.componentInstance.disabled()).toBeFalse();
      expect(fab()).not.toBeNull();
      standalone.componentRef.setInput('disabled', '');
      standalone.detectChanges();
      expect(fab()).toBeNull();
      standalone.componentRef.setInput('disabled', 'false');
      standalone.detectChanges();
      expect(fab()).not.toBeNull();
    } finally {
      standalone.destroy();
    }
  });

  it('AI-04 refreshes after switching tabs and removes highlight from the old pane', fakeAsync(() => {
    testOutlet = document.createElement('sd-tab-router-outlet');
    testOutlet.innerHTML = `<div id="first" class="tab-router__pane active"><button data-autoid="first-item"></button></div>
      <div id="second" class="tab-router__pane"><button data-autoid="next-item"></button></div>
      <div id="third" class="tab-router__pane"><button data-autoid="other-item"></button></div>`;
    document.body.appendChild(testOutlet);
    const router = TestBed.inject(SdTabRouterService);
    const first = new ReplaySubject<SdTabInfo>(1);
    const second = new ReplaySubject<SdTabInfo>(1);
    first.next({ name: 'First' });
    second.next({ name: 'Next' });
    router.setCurrentTab({ component: TestHost, key: 'first', url: '/first', isActive: true, tabInfoChanges: first });
    open();
    const marked = (id: string) => testOutlet?.querySelector(`#${id} button`)?.hasAttribute('data-sd-autoid-highlight');
    expect(inspector.elements().map(e => e.autoid)).toEqual(['first-item']);
    expect(marked('first')).toBeTrue();
    testOutlet.querySelector('#first')?.classList.remove('active');
    testOutlet.querySelector('#second')?.classList.add('active');
    router.setCurrentTab({ component: TestHost, key: 'second', url: '/second', isActive: true, tabInfoChanges: second });
    tick(149);
    expect(marked('first')).toBeTrue();
    tick(1);
    fixture.detectChanges();
    expect(inspector.elements().map(e => e.autoid)).toEqual(['next-item']);
    expect(marked('first')).toBeFalse();
    expect(marked('second')).toBeTrue();
    expect(panel().textContent).toContain('Bỏ qua 2 tab khác');
  }));

  it('AI-03 rescans when an overlay opens and detaches', async () => {
    open();
    overlayContainer = document.createElement('div');
    overlayContainer.className = 'cdk-overlay-container';
    overlayContainer.innerHTML =
      '<div class="cdk-overlay-pane"><h2 mat-dialog-title>Xác nhận</h2><button data-autoid="confirm"></button></div>';
    document.body.appendChild(overlayContainer);
    await new Promise(resolve => setTimeout(resolve, 170));
    fixture.detectChanges();
    expect(panel().querySelector('[data-region-kind]')?.getAttribute('data-region-kind')).toBe('overlay');
    expect(panel().textContent).toContain('Xác nhận');
    expect(inspector.elements()[0].autoid).toBe('confirm');
    overlayContainer.replaceChildren();
    await new Promise(resolve => setTimeout(resolve, 170));
    fixture.detectChanges();
    expect(panel().querySelector('[data-region-kind="overlay"]')).toBeNull();
    expect(inspector.elements().some(e => e.autoid === 'confirm')).toBeFalse();
  });

  it('AI-06 and AI-09 exclude Inspector AutoIDs and filter audit results and text', () => {
    open();
    expect(inspector.elements().some(e => e.autoid.startsWith('sd-autoid-inspector'))).toBeFalse();
    expect(inspector.audit().missingCount).toBe(2);
    expect(panel().dataset['elementCount']).toBe('7');
    expect(panel().dataset['missingCount']).toBe('2');
    expect(panel().dataset['duplicateCount']).toBe('1');
    expect(panel().textContent).toContain('2 thiếu autoid · 1 autoid trùng');
    click('Xem');
    expect(rows().length).toBe(4);
    click('Bỏ lọc');
    expect(rows().length).toBe(7);
    const search = panel().querySelector('input[sdSearchFieldInput]') as HTMLInputElement;
    search.value = 'LƯU BỘ';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(rows().length).toBe(1);
    expect(rows()[0].textContent).toContain('Lưu bộ lọc');
  });

  it('AI-07 and AI-10 show active states and identify a hidden element', () => {
    open();
    const hidden = rows().find(row => row.textContent?.includes('hidden-field'));
    expect(hidden?.classList.contains('is-hidden')).toBeTrue();
    expect(hidden?.textContent).toContain('ẩn');
    expect(panel().textContent).toContain('invalid: Bắt buộc');
    const save = rows().find(row => row.textContent?.includes('Lưu bộ lọc'));
    save?.dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    expect(root().querySelector('button')?.style.outline).toContain('var(--sd-primary');
    save?.dispatchEvent(new MouseEvent('mouseleave'));
    expect(root().querySelector('button')?.style.outline).toContain('var(--sd-error');
    inspector.closePanel();
    expect(root().querySelector('button')?.hasAttribute('data-sd-autoid-highlight')).toBeTrue();
  });

  it('AI-11 selects a page element without triggering its handler and expands its group', fakeAsync(() => {
    open();
    click('Thu nhóm Trang');
    click('Chọn trên trang');
    expect(panel().dataset['picking']).toBe('true');
    expect(document.documentElement.style.cursor).toBe('crosshair');
    root().querySelector('button')?.click();
    fixture.detectChanges();
    tick(20);
    expect(fixture.componentInstance.clicked).toBe(0);
    expect(panel().dataset['picking']).toBe('false');
    expect(panel().querySelector('.is-selected')?.textContent).toContain('Lưu bộ lọc');
    click('Chọn trên trang');
    const esc = () => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    esc();
    fixture.detectChanges();
    expect(inspector.open()).toBeTrue();
    expect(panel().dataset['picking']).toBe('false');
    esc();
    fixture.detectChanges();
    expect(panel()).toBeNull();
    expect(document.documentElement.style.cursor).not.toBe('crosshair');
  }));

  it('AI-12 captures included groups and unique labels, persists requirement, and restores the bundle', () => {
    open();
    click('Xuất nhóm orders');
    const first = inspector.captureStep('Khách hàng');
    const next = inspector.captureStep('Khách hàng');
    expect(first.elements.some(e => e.autoid === 'table-search')).toBeFalse();
    expect(next.label).toBe('Khách hàng (2)');
    fixture.detectChanges();
    click('Xuất cho AI');
    const requirement = panel().querySelector('textarea') as HTMLTextAreaElement;
    requirement.value = 'AC1';
    requirement.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(panel().querySelector('pre')?.textContent).toContain('AC1');
    fixture.destroy();
    mount();
    expect(inspector.steps().map(step => step.label)).toEqual(['Khách hàng', 'Khách hàng (2)']);
    open();
    click('Xuất cho AI');
    expect(panel().querySelector('textarea')?.value).toBe('AC1');
    click('Bỏ bước 1');
    expect(inspector.steps().length).toBe(1);
    inspector.clearSteps();
    expect(inspector.steps()).toEqual([]);
  });

  it('AI-12, AI-14 and AI-16 auto-capture an empty bundle and copy or download the selected format', async () => {
    const service = TestBed.inject(SdAutoidExportService);
    const copy = spyOn(service, 'copyToClipboard').and.resolveTo();
    const download = spyOn(service, 'download');
    open();
    click('Xuất cho AI');
    expect(panel().dataset['view']).toBe('export');
    expect(panel().dataset['stepCount']).toBe('1');
    expect(panel().querySelector('pre')?.textContent).toContain('# Ngữ cảnh màn hình');
    await inspector.copyBundle('json');
    expect(JSON.parse(copy.calls.mostRecent().args[0]).version).toBe(2);
    inspector.exportBundle('csv');
    expect(download).toHaveBeenCalledOnceWith(
      jasmine.stringMatching(/^step,region/u),
      jasmine.stringMatching(/\.csv$/u),
      'text/csv;charset=utf-8'
    );
  });

  it('ignores an unreadable persisted bundle', () => {
    fixture.destroy();
    sessionStorage.setItem(STORAGE_KEY, 'not-json');
    mount();
    expect(inspector.steps()).toEqual([]);
  });
});
