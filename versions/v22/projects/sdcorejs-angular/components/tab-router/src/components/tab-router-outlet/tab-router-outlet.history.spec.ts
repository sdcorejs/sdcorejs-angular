import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Location } from '@angular/common';
import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { ActivatedRoute, NavigationEnd, Params, Router, provideRouter } from '@angular/router';
import { filter, firstValueFrom, map } from 'rxjs';

import { I18nService } from '@sdcorejs/angular/i18n';
import { SdNotifyService } from '@sdcorejs/angular/services/notify';
import { ɵsdQueryParamSync } from '@sdcorejs/angular/services/query-params';
import { SdTabActivated, SdTabDeactivated } from '../../events/tab-router.event';
import { SD_TAB } from '../../models/tab-router.model';
import { SdTabRouterService } from '../../services/tab-router.service';
import { SdTabRouterItemComponent } from '../tab-router-item/tab-router-item.component';
import { SdTabRouterOutletComponent } from './tab-router-outlet.component';

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  selector: 'sd-test-history-list',
  template: '',
})
class ListComponent {}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  selector: 'sd-test-history-detail',
  template: '',
})
class DetailComponent {
  readonly tab = inject(SD_TAB);
  readonly route = inject(ActivatedRoute);
  readonly sync = ɵsdQueryParamSync();
  readonly queries: Params[] = [];
  readonly selections: (string | null)[] = [];
  readonly fragments: (string | null)[] = [];
  draft = '';

  constructor() {
    this.route.queryParams.pipe(takeUntilDestroyed()).subscribe(params => this.queries.push(params));
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => this.selections.push(params.get('tab')));
    this.route.fragment.pipe(takeUntilDestroyed()).subscribe(fragment => this.fragments.push(fragment));
  }
}

describe('SdTabRouterOutletComponent browser history', () => {
  let fixture: ComponentFixture<SdTabRouterOutletComponent>;
  let outlet: SdTabRouterOutletComponent;
  let service: SdTabRouterService;
  let router: Router;
  let location: Location;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SdTabRouterOutletComponent, NoopAnimationsModule],
      providers: [
        provideRouter([
          { path: 'list', component: ListComponent },
          { path: 'detail/:id', component: DetailComponent },
        ]),
        { provide: SdNotifyService, useValue: {} },
        { provide: I18nService, useValue: { t: (key: string) => key } },
      ],
    });
    router = TestBed.inject(Router);
    location = TestBed.inject(Location);
    service = TestBed.inject(SdTabRouterService);
    fixture = TestBed.createComponent(SdTabRouterOutletComponent);
    outlet = fixture.componentInstance;
    fixture.detectChanges();
  });

  const active = () => outlet.tabs().find(tab => tab.isActive)!;
  const detail = (): DetailComponent =>
    fixture.debugElement.query(By.css('.tab-router__pane.active')).query(By.directive(DetailComponent)).componentInstance;

  const navigate = async (action: () => void) => {
    const end = firstValueFrom(router.events.pipe(filter(event => event instanceof NavigationEnd)));
    action();
    await end;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  const open = (url: string) =>
    navigate(() => {
      location.replaceState(url);
      router.initialNavigation();
    });

  for (const initial of ['', '?tab=first', '?tab=first&ftCode=FT001&projectId=7']) {
    it(`reuses the original pane through five Back/Forward cycles from /detail/1${initial}`, async () => {
      await open('/list');
      await navigate(() => router.navigateByUrl('/detail/1' + initial));
      const original = active();
      const body = detail();
      body.draft = 'unsaved';
      const events = spyOn(service, 'pushEvent').and.callThrough();
      const tree = router.parseUrl(router.url);
      tree.queryParams = { ...tree.queryParams, tab: 'second' };
      location.replaceState(router.serializeUrl(tree), '', location.getState());
      tree.queryParams = { ...tree.queryParams, tab: 'third', 'tab-side': '2', 'table-orders': 'p3' };
      tree.fragment = 'amount';
      const url = router.serializeUrl(tree);
      location.replaceState(url, '', location.getState());
      expect(events).not.toHaveBeenCalled();

      for (let i = 0; i < 5; i++) {
        await navigate(() => location.back());
        expect(router.url).toBe('/list');
        await navigate(() => location.forward());
        expect(location.path(true)).toBe(url);
        expect(router.url).toBe(url);
        expect(outlet.tabs().length).toBe(2);
        expect(active().key).toBe(original.key);
        expect(active().injector === original.injector).toBeTrue();
        expect(active().tabInfoChanges === original.tabInfoChanges).toBeTrue();
        expect(detail() === body).toBeTrue();
        expect(detail().draft).toBe('unsaved');
        expect(active().queryParams).toEqual(tree.queryParams);
        expect(body.route.snapshot.queryParams).toEqual(tree.queryParams);
        expect(body.route.snapshot.queryParamMap.get('tab')).toBe('third');
        expect(body.route.snapshot.fragment).toBe('amount');
        expect(body.queries.at(-1)).toEqual(tree.queryParams);
        expect(body.selections.at(-1)).toBe('third');
        expect(body.fragments.at(-1)).toBe('amount');
        expect(events.calls.allArgs().map(([, type]) => type)).toEqual([
          SdTabDeactivated,
          SdTabActivated,
          SdTabDeactivated,
          SdTabActivated,
        ]);
        events.calls.reset();
      }
      expect(body.selections).toEqual([initial ? 'first' : null, 'third']);
      expect(body.fragments).toEqual([null, 'amount']);
    });
  }

  it('keeps the first record isolated when Angular reuses its route for another id', async () => {
    await open('/detail/1?tab=one&projectId=3#first');
    const first = detail();
    await navigate(() => router.navigateByUrl('/detail/2?tab=two&projectId=4#second'));
    const second = detail();
    expect(outlet.tabs().length).toBe(2);
    expect(first !== second).toBeTrue();
    expect(first.route.snapshot.paramMap.get('id')).toBe('1');
    expect(first.selections).toEqual(['one']);
    expect(first.fragments).toEqual(['first']);
    first.sync.write('tab-side', 'background');
    await Promise.resolve();
    await fixture.whenStable();
    expect(location.path(true)).toBe('/detail/2?tab=two&projectId=4#second');

    await navigate(() => location.back());
    expect(detail() === first).toBeTrue();
    expect(second.route.snapshot.paramMap.get('id')).toBe('2');
    expect(second.selections).toEqual(['two']);
    await navigate(() => location.forward());
    expect(detail() === second).toBeTrue();
    expect(first.selections).toEqual(['one']);
  });

  it('restores the latest query and fragment on tab click and when closing its neighbor', async () => {
    await open('/detail/1?tab=old&filter=x#previous');
    const body = detail();
    const url = '/detail/1?tab=new&filter=x#latest';
    await navigate(() => router.navigateByUrl('/detail/1?tab=new&filter=x'));
    await navigate(() => router.navigateByUrl(url));
    expect(outlet.tabs().length).toBe(1);
    expect(body.fragments).toEqual(['previous', null, 'latest']);
    await navigate(() => router.navigateByUrl('/list'));
    const item: SdTabRouterItemComponent = fixture.debugElement.query(By.directive(SdTabRouterItemComponent)).componentInstance;
    await navigate(() => item.onTabClick(new Event('click')));
    expect(location.path(true)).toBe(url);
    expect(detail() === body).toBeTrue();
    await navigate(() => router.navigateByUrl('/list'));
    await navigate(() => service.close());
    expect(location.path(true)).toBe(url);
    expect(outlet.tabs().length).toBe(1);
    expect(detail() === body).toBeTrue();
  });

  it('applies the business query identity contract while retaining repeated filter values', async () => {
    await open('/detail/1?ftCode=FT001&filter=a&filter=b');
    const first = detail();
    const url = '/detail/1?ftCode=FT002&filter=a&filter=b';
    await navigate(() => router.navigateByUrl(url));
    expect(outlet.tabs().length).toBe(1);
    expect(detail() === first).toBeTrue();
    expect(detail().route.snapshot.queryParamMap.getAll('filter')).toEqual(['a', 'b']);
    expect(detail().route.snapshot.queryParamMap.get('ftCode')).toBe('FT002');
    expect(location.path(true)).toBe(url);
  });

  it('recreates a closed or force-reloaded pane and respects replaceTab for an existing target', async () => {
    await open('/list');
    await navigate(() => router.navigateByUrl('/detail/1?tab=one'));
    const original = detail();
    await navigate(() => service.close());
    expect(outlet.tabs().length).toBe(1);
    await navigate(() => router.navigateByUrl('/detail/1?tab=two'));
    const reopened = detail();
    expect(reopened !== original).toBeTrue();
    await navigate(() => router.navigateByUrl('/detail/1?tab=three', { state: { forceReload: true } }));
    const reloaded = detail();
    expect(reloaded !== reopened).toBeTrue();
    expect(outlet.tabs().length).toBe(2);
    await navigate(() => router.navigateByUrl('/list'));
    await navigate(() => router.navigateByUrl('/detail/1?tab=four', { state: { replaceTab: true } }));
    expect(outlet.tabs().length).toBe(1);
    expect(detail() === reloaded).toBeTrue();
    expect(detail().selections.at(-1)).toBe('four');
  });

  it('remembers a replaced URL when switching tabs before a history navigation', async () => {
    await open('/detail/1?tab=one&projectId=3');
    const body = detail();
    const url = '/detail/1?tab=two&projectId=3#later';
    location.replaceState(url, '', location.getState());
    await navigate(() => router.navigateByUrl('/list'));
    const item: SdTabRouterItemComponent = fixture.debugElement.query(By.directive(SdTabRouterItemComponent)).componentInstance;
    await navigate(() => item.onTabClick(new Event('click')));
    expect(detail() === body).toBeTrue();
    expect(location.path(true)).toBe(url);
    expect(body.route.snapshot.queryParamMap.get('tab')).toBe('two');
    expect(body.route.snapshot.fragment).toBe('later');
  });

  it('preserves a replaced inner tab and fragment when another control syncs a filter', async () => {
    await open('/detail/1?tab=one&projectId=3');
    const body = detail();
    location.replaceState('/detail/1?tab=two&projectId=3#later', '', location.getState());
    await navigate(() => body.sync.write('table-orders', 'p3'));
    expect(location.path(true)).toBe('/detail/1?tab=two&projectId=3&table-orders=p3#later');
    expect(body.route.snapshot.queryParamMap.get('tab')).toBe('two');
    expect(body.route.snapshot.fragment).toBe('later');
    expect(detail() === body).toBeTrue();
    expect(outlet.tabs().length).toBe(1);
  });

  it('keeps a pending active write when a hidden record writes the same key', async () => {
    await open('/detail/1');
    const first = detail();
    await navigate(() => router.navigateByUrl('/detail/2'));
    detail().sync.write('tab-side', 'active');
    first.sync.write('tab-side', 'hidden');
    await Promise.resolve();
    await fixture.whenStable();
    expect(router.url).toBe('/detail/2?tab-side=active');
  });

  for (const flag of ['forceReload', 'replaceTab']) {
    it(`does not replay the ${flag} command on Forward`, async () => {
      await open('/list');
      await navigate(() => router.navigateByUrl('/detail/1?tab=one', { state: { [flag]: true } }));
      const body = detail();
      body.draft = 'keep';
      location.replaceState('/detail/1?tab=two', '', location.getState());
      await navigate(() => location.back());
      expect(outlet.tabs().length).toBe(2);
      await navigate(() => location.forward());
      expect(outlet.tabs().length).toBe(2);
      expect(detail() === body).toBeTrue();
      expect(detail().draft).toBe('keep');
    });
  }

  it('keeps the guard registered by the retained component after a fragment change', async () => {
    await open('/list');
    await navigate(() => router.navigateByUrl('/detail/1#old'));
    const body = detail();
    await navigate(() => router.navigateByUrl('/detail/1#new'));
    const guard = jasmine.createSpy('beforeClose').and.returnValue(false);
    body.tab.beforeClose = guard;
    service.close();
    await fixture.whenStable();
    expect(guard).toHaveBeenCalledTimes(1);
    expect(outlet.tabs().length).toBe(2);
  });

  it('ignores a pending close when the original pane was force reloaded', async () => {
    await open('/list');
    await navigate(() => router.navigateByUrl('/detail/1?tab=one'));
    let confirm!: (answer: boolean) => void;
    active().beforeClose = () => new Promise(resolve => (confirm = resolve));
    service.close();
    await navigate(() => router.navigateByUrl('/detail/1?tab=two', { state: { forceReload: true } }));
    const reloaded = active();
    confirm(true);
    await fixture.whenStable();
    expect(outlet.tabs().length).toBe(2);
    expect(active()?.injector === reloaded.injector).toBeTrue();
  });

  it('exposes the active record query to NavigationEnd observers immediately', async () => {
    await open('/detail/1?tab=one');
    const body = detail();
    const read = firstValueFrom(
      router.events.pipe(
        filter(event => event instanceof NavigationEnd),
        map(() => [body.route.snapshot.queryParamMap.get('tab'), body.selections.at(-1)])
      )
    );
    await navigate(() => router.navigateByUrl('/detail/1?tab=two'));
    expect(await read).toEqual(['two', 'two']);
  });

  it('writes to the routed record when skipLocationChange keeps the previous URL', async () => {
    await open('/detail/1?ftCode=FT001#one');
    await navigate(() => router.navigateByUrl('/detail/1?ftCode=FT002#two', { skipLocationChange: true }));
    const body = detail();
    await navigate(() => body.sync.write('table-orders', 'p3'));
    expect(router.url).toBe('/detail/1?ftCode=FT002&table-orders=p3#two');
    expect(detail() === body).toBeTrue();
  });

  it('forgets a cleared guard across descriptor changes', async () => {
    await open('/list');
    await navigate(() => router.navigateByUrl('/detail/1#old'));
    const body = detail();
    const guard = jasmine.createSpy('guard').and.returnValue(false);
    body.tab.beforeClose = guard;
    await navigate(() => router.navigateByUrl('/detail/1#new'));
    body.tab.beforeClose = undefined;
    service.close();
    await fixture.whenStable();
    expect(guard).not.toHaveBeenCalled();
    expect(outlet.tabs().length).toBe(1);
  });

  it('commits each query once when lazy activation holds up the queue', async () => {
    let release!: () => void;
    const wait = new Promise<void>(resolve => (release = resolve));
    let loads = 0;
    const children = [{ path: '', component: ListComponent }];
    router.resetConfig([
      ...router.config,
      {
        path: 'lazy',
        loadChildren: () => (++loads === 1 ? children : wait.then(() => children)),
      },
    ]);
    await open('/detail/1?tab=one');
    const body = detail();
    await router.navigateByUrl('/lazy');
    await router.navigateByUrl('/detail/1?tab=two');
    await router.navigateByUrl('/detail/1?tab=three');
    const committed = firstValueFrom(service.currentTabChanges.pipe(filter(tab => tab?.queryParams?.['tab'] === 'three')));
    release();
    await committed;
    await fixture.whenStable();
    expect(body.selections).toEqual(['one', 'two', 'three']);
  });

  for (const tab of ['first', 'unknown']) {
    it(`delivers the direct link tab "${tab}" unchanged to the screen on initial navigation`, async () => {
      const url = `/detail/1?tab=${tab}&ftCode=FT001#part`;
      await open(url);
      expect(outlet.tabs().length).toBe(1);
      expect(detail().selections).toEqual([tab]);
      expect(detail().route.snapshot.queryParamMap.get('ftCode')).toBe('FT001');
      expect(location.path(true)).toBe(url);
    });
  }
});
