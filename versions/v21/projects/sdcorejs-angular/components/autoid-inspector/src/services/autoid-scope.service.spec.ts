import { TestBed } from '@angular/core/testing';
import { ReplaySubject } from 'rxjs';
import { SdTabRouterService } from '@sdcorejs/angular/components/tab-router';
import type { SdTabInfo } from '@sdcorejs/angular/components/tab-router';
import { SdAutoidAuditService } from './autoid-audit.service';
import { SdAutoidScannerService } from './autoid-scanner.service';
import { SdAutoidScopeService } from './autoid-scope.service';

class TestPage {}

describe('SdAutoidScopeService', () => {
  let host: HTMLElement;
  let inspector: HTMLElement;
  let service: SdAutoidScopeService;
  let router: SdTabRouterService;
  const scanner = new SdAutoidScannerService();
  const auditor = new SdAutoidAuditService();

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [SdAutoidScopeService] });
    service = TestBed.inject(SdAutoidScopeService);
    router = TestBed.inject(SdTabRouterService);
    host = document.createElement('div');
    inspector = document.createElement('sd-autoid-inspector');
    inspector.innerHTML = '<button data-autoid="inspector-fab">Inspector</button>';
    document.body.append(host, inspector);
  });

  afterEach(() => {
    host.remove();
    inspector.remove();
  });

  it('AI-02 resolves the active pane via the tab key and excludes two inactive tabs from auditing', () => {
    host.innerHTML = `<sd-tab-router-outlet>
      <div id="one" class="tab-router__pane"><button data-autoid="save"></button></div>
      <div id="two" class="tab-router__pane active"><button data-autoid="save"></button></div>
      <div id="three" class="tab-router__pane"><button data-autoid="wrong-tab"></button></div>
    </sd-tab-router-outlet>`;
    const info = new ReplaySubject<SdTabInfo>(1);
    info.next({ name: 'Khách hàng', icon: 'star' });
    router.setCurrentTab({ key: 'two', isActive: true, component: TestPage, url: '/two', tabInfoChanges: info });
    let latest: SdTabInfo | undefined;
    const sub = service.tabInfoChanges.subscribe(value => (latest = value));
    const scope = service.resolve({}, inspector, latest);
    sub.unsubscribe();
    expect(scope.tabName).toBe('Khách hàng');
    expect(scope.tabIcon).toBe('star');
    expect(scope.inactiveTabs).toBe(2);
    expect(scope.roots[0].el.id).toBe('two');
    const rows = scanner.scan(scope.roots).rows;
    expect(rows.map(row => row.element.autoid)).toEqual(['save']);
    expect(auditor.audit(rows).duplicateCount).toBe(0);
  });

  it('AI-03 places newest overlays first, derives their title, and supports disabling overlay capture', () => {
    host.innerHTML = `<main><button data-autoid="page-item"></button></main>
      <div class="cdk-overlay-container">
        <div class="cdk-overlay-pane"><button data-autoid="older"></button></div>
        <div class="cdk-overlay-pane"><h2 mat-dialog-title>Xác nhận</h2><button data-autoid="newer"></button></div>
        <div class="cdk-overlay-pane"></div>
        <div class="cdk-overlay-pane"><span role="tooltip">Tooltip</span></div>
      </div>`;
    const root = host.querySelector('main') as HTMLElement;
    const scope = service.resolve({ root }, inspector);
    expect(scope.roots.map(item => [item.region.kind, item.region.title])).toEqual([
      ['overlay', 'Xác nhận'],
      ['overlay', 'older'],
      ['page', 'Trang'],
    ]);
    expect(scanner.scan(scope.roots).rows.map(item => item.element.autoid)).toEqual(['newer', 'older', 'page-item']);
    expect(service.resolve({ root, includeOverlays: false }, inspector).roots.map(item => item.region.kind)).toEqual(['page']);
  });

  it('AI-05 uses the configured root or body without a tab outlet and de-duplicates the shell', () => {
    host.innerHTML = '<header><button data-autoid="shell-action"></button></header><main><button data-autoid="page-item"></button></main>';
    const root = host.querySelector('main') as HTMLElement;
    expect(service.resolve({}, inspector).roots[0].el).toBe(document.body);
    const list = (includeShell: boolean) =>
      scanner
        .scan(service.resolve({ root, includeShell }, inspector).roots)
        .rows.map(row => row.element.autoid)
        .filter(id => id === 'shell-action' || id === 'page-item' || id === 'inspector-fab');
    expect(list(false)).toEqual(['page-item']);
    expect(list(true)).toEqual(['page-item', 'shell-action']);
  });
});
