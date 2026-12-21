import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, inject, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { SD_TAB, SdTabRouterOutletComponent } from '@sdcorejs/angular/components/tab-router';
import { I18N_MESSAGES, SD_I18N_PRELOADED } from '@sdcorejs/angular/i18n';
import { SdConfirmService } from '@sdcorejs/angular/services/confirm';
import { SdNotifyService } from '@sdcorejs/angular/services/notify';
import { SdViewTabs } from './view-tabs.component';
import type { SdViewTab, SdViewTabStore } from './view-tabs.model';
import { SYSTEM_VIEWS, memoryStore, personal, status, type Order } from './view-tabs.testing';

/** Runs in the host's constructor, before the first change detection: what the URL meets on opening. */
let configure: (host: ViewTabsSyncHost) => void = () => undefined;

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  selector: 'sd-view-tabs-sync-host',
  imports: [SdViewTabs],
  template: `
    <sd-view-tabs
      ariaLabel="Order views"
      [views]="views()"
      [(selectedId)]="selectedId"
      [autoId]="autoId()"
      [syncQueryParams]="sync()"
      [store]="store()"
      [storeKey]="storeKey()"
      (sdChange)="changes.push($event.id)" />
  `,
})
class ViewTabsSyncHost {
  readonly views = signal<readonly SdViewTab<Order>[]>([
    ...SYSTEM_VIEWS,
    { id: 'blocked', label: 'Bị khoá', query: status('blocked'), scope: 'system', disabled: true },
  ]);
  readonly selectedId = signal<string | null>(null);
  readonly autoId = signal<string | undefined>('orders');
  readonly sync = signal(true);
  readonly store = signal<SdViewTabStore<Order> | undefined>(undefined);
  readonly storeKey = signal<string | undefined>(undefined);
  readonly changes: string[] = [];

  constructor() {
    configure(this);
  }
}

describe('SdViewTabs syncQueryParams', () => {
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideNoopAnimations(),
        provideRouter([{ path: 'p', component: ViewTabsSyncHost }]),
        { provide: SD_I18N_PRELOADED, useValue: I18N_MESSAGES },
        { provide: SdConfirmService, useValue: jasmine.createSpyObj('SdConfirmService', ['confirm']) },
        { provide: SdNotifyService, useValue: jasmine.createSpyObj('SdNotifyService', ['success', 'error', 'info', 'warning']) },
      ],
    });
    router = TestBed.inject(Router);
  });

  const settle = async (harness: RouterTestingHarness): Promise<void> => {
    for (let i = 0; i < 4; i++) {
      harness.fixture.detectChanges();
      await Promise.resolve();
      await harness.fixture.whenStable();
    }
    harness.fixture.detectChanges();
  };

  const open = async (url: string, setup: (host: ViewTabsSyncHost) => void = () => undefined) => {
    configure = setup;
    const harness = await RouterTestingHarness.create();
    const host = await harness.navigateByUrl(url, ViewTabsSyncHost);
    configure = () => undefined;
    await settle(harness);
    return { harness, host };
  };

  it('is off by default: no param is written or read', async () => {
    const { harness, host } = await open('/p?view-orders=done', h => h.sync.set(false));
    expect(host.selectedId()).toBe('pending');
    host.selectedId.set('shipping');
    await settle(harness);
    expect(router.url).toBe('/p?view-orders=done');
  });

  it('writes the open view and removes the param back at the default view', async () => {
    const { harness, host } = await open('/p');
    expect(router.url).toBe('/p');

    host.selectedId.set('shipping');
    await settle(harness);
    expect(router.url).toBe('/p?view-orders=shipping');

    host.selectedId.set('pending');
    await settle(harness);
    expect(router.url).toBe('/p');
  });

  it('opens the view from the URL and emits sdChange so the table follows it', async () => {
    const { harness, host } = await open('/p?view-orders=done');
    expect(host.selectedId()).toBe('done');
    // why: chỉ một sdChange — mở view mặc định rồi mới đổi sang view trên URL làm bảng đọc hai lần.
    expect(host.changes).toEqual(['done']);

    await router.navigateByUrl('/p?view-orders=shipping');
    await settle(harness);
    expect(host.selectedId()).toBe('shipping');
    expect(host.changes.at(-1)).toBe('shipping');
  });

  it('ignores an unknown or disabled view and writes the open view back', async () => {
    const { harness, host } = await open('/p?view-orders=blocked');
    expect(host.selectedId()).toBe('pending');
    expect(host.changes).toEqual(['pending']);
    expect(router.url).toBe('/p');

    await router.navigateByUrl('/p?view-orders=nope');
    await settle(harness);
    expect(host.selectedId()).toBe('pending');
    expect(router.url).toBe('/p');
  });

  it('opens a personal view from the URL once the store has listed it', async () => {
    const store = memoryStore([personal('mine', 'Đơn gấp', status('pending'))]);
    const { host } = await open('/p?view-orders=mine', h => {
      h.store.set(store);
      h.storeKey.set('orders');
    });
    expect(store.list).toHaveBeenCalled();
    expect(host.selectedId()).toBe('mine');
    expect(host.changes).toEqual(['mine']);
    expect(router.url).toBe('/p?view-orders=mine');
  });

  it('keeps the open view when the param disappears', async () => {
    const { harness, host } = await open('/p?view-orders=done');
    await router.navigateByUrl('/p');
    await settle(harness);
    expect(host.selectedId()).toBe('done');
    expect(router.url).toBe('/p?view-orders=done');
  });

  it('warns once and does not sync without autoId', async () => {
    const warn = spyOn(console, 'warn');
    const { harness, host } = await open('/p', h => h.autoId.set(undefined));
    host.selectedId.set('shipping');
    await settle(harness);
    expect(router.url).toBe('/p');
    expect(warn.calls.allArgs().filter(args => String(args[0]).includes('syncQueryParams')).length).toBe(1);
  });
});

/** Pages opened in `sd-tab-router-outlet`, by the URL of their tab (`SD_TAB`). */
const tabPages = new Map<string, ViewTabsTabPage>();

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  selector: 'sd-view-tabs-tab-page',
  imports: [SdViewTabs],
  template: `
    <sd-view-tabs
      ariaLabel="Order views"
      autoId="orders"
      syncQueryParams
      [views]="views"
      [(selectedId)]="selectedId"
      (sdChange)="changes.push($event.id)" />
  `,
})
class ViewTabsTabPage {
  readonly views = SYSTEM_VIEWS;
  readonly selectedId = signal<string | null>(null);
  readonly changes: string[] = [];

  constructor() {
    tabPages.set(inject(SD_TAB).url, this);
  }
}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  selector: 'sd-view-tabs-tab-detail',
  template: 'detail',
})
class ViewTabsTabDetail {}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdTabRouterOutletComponent],
  template: '<sd-tab-router-outlet />',
})
class ViewTabsTabShell {}

// why: Angular dùng lại một ActivatedRoute cho hai path cùng Route config (`edit/:id`), và route cha của tab chi tiết
// vẫn trong cây router; trang của tab nền vẫn sống trong outlet và thấy query của tab đang mở.
describe('SdViewTabs syncQueryParams in sd-tab-router-outlet', () => {
  let fixture: ComponentFixture<ViewTabsTabShell>;
  let router: Router;

  beforeEach(async () => {
    tabPages.clear();
    TestBed.configureTestingModule({
      imports: [ViewTabsTabShell],
      providers: [
        provideNoopAnimations(),
        provideRouter([
          { path: 'edit/:id', component: ViewTabsTabPage },
          { path: 'orders', component: ViewTabsTabPage, children: [{ path: ':id', component: ViewTabsTabDetail }] },
        ]),
        { provide: SD_I18N_PRELOADED, useValue: I18N_MESSAGES },
        { provide: SdConfirmService, useValue: jasmine.createSpyObj('SdConfirmService', ['confirm']) },
        { provide: SdNotifyService, useValue: jasmine.createSpyObj('SdNotifyService', ['success', 'error', 'info', 'warning']) },
      ],
    });
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(ViewTabsTabShell);
    await settle();
  });

  async function settle(): Promise<void> {
    for (let i = 0; i < 4; i++) {
      fixture.detectChanges();
      await Promise.resolve();
      await fixture.whenStable();
    }
    fixture.detectChanges();
  }

  async function go(url: string): Promise<void> {
    await router.navigateByUrl(url);
    await settle();
  }

  /** Opens a tab the way the tab bar does: its path, the last query it had, `switchTab`. */
  async function openTab(url: string): Promise<void> {
    const outlet = fixture.debugElement.query(By.directive(SdTabRouterOutletComponent)).componentInstance as SdTabRouterOutletComponent;
    const tab = outlet.tabs().find(item => item.url === url)!;
    await router.navigate([tab.url], { queryParams: tab.queryParams, state: { switchTab: true } });
    await settle();
  }

  it('keeps the view of a background tab of the same route and never writes it over the URL of the open tab', async () => {
    await go('/edit/1?view-orders=shipping');
    const first = tabPages.get('/edit/1')!;
    expect(first.selectedId()).toBe('shipping');

    await go('/edit/2?view-orders=done');
    const second = tabPages.get('/edit/2')!;
    expect(second.selectedId()).toBe('done');
    expect(second.changes).toEqual(['done']);
    expect(first.selectedId()).withContext('the background tab keeps its view').toBe('shipping');
    expect(first.changes).withContext('the background tab emits no sdChange').toEqual(['shipping']);

    // The background page changes its view itself, then a menu item opens the open tab without the query.
    first.selectedId.set('pending');
    await settle();
    expect(router.url).toBe('/edit/2?view-orders=done');
    await go('/edit/2');
    expect(router.url).withContext('only the open tab writes its view back').toBe('/edit/2?view-orders=done');

    // Back to the first tab: it writes its own view, the second one keeps its view in the background.
    await openTab('/edit/1');
    expect(router.url).toBe('/edit/1');
    expect(first.selectedId()).toBe('pending');
    expect(second.selectedId()).toBe('done');

    // Back again, as the browser's back button would.
    await go('/edit/2?view-orders=done');
    expect(router.url).toBe('/edit/2?view-orders=done');
    expect(first.selectedId()).toBe('pending');
    expect(second.selectedId()).toBe('done');
    expect(first.changes).toEqual(['shipping']);
    expect(second.changes).toEqual(['done']);
  });

  it('does not write the view of a list in a background tab onto the URL of its child page', async () => {
    await go('/orders?view-orders=shipping');
    const list = tabPages.get('/orders')!;
    expect(list.selectedId()).toBe('shipping');

    // The child route opens in its own tab; the list's route is its parent and stays in the router state.
    await go('/orders/7');
    expect(router.url).toBe('/orders/7');

    await openTab('/orders');
    expect(router.url).toBe('/orders?view-orders=shipping');
    expect(list.selectedId()).toBe('shipping');
    expect(list.changes).toEqual(['shipping']);
  });
});
