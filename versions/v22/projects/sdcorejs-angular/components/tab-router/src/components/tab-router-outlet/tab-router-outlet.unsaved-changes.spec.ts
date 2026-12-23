import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, DestroyRef, NgModule, inject, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { Router, RouterModule, RouterOutlet, provideRouter } from '@angular/router';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdNotifyService } from '@sdcorejs/angular/services/notify';
import {
  SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER,
  SD_UNSAVED_CHANGES_WINDOW,
  type SdUnsavedChangesPromptContext,
  SdUnsavedChangesService,
  createSdUnsavedChangesCloseGuard,
  sdUnsavedChangesGuard,
} from '@sdcorejs/angular/services/unsaved-changes';

import { SdTabRouterOutletComponent } from './tab-router-outlet.component';
import { SD_TAB } from '../../models';
import { SdTabDecoratorService } from '../../services/tab-decorator.service';
import { SdTabRouterService } from '../../services/tab-router.service';

const saves = { a: 0, b: 0 };

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  template: '<span>A</span>',
})
class PageAComponent {
  readonly ref = inject(SdUnsavedChangesService).register({ id: 'a', isDirty: signal(true), save: () => void saves.a++ });
}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  template: '<span>B</span>',
})
class PageBComponent {
  readonly ref = inject(SdUnsavedChangesService).register({ id: 'b', isDirty: signal(true), save: () => void saves.b++ });
}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  template: '<span>Lazy</span>',
})
class LazyPageComponent {}
@NgModule({ imports: [RouterModule.forChild([{ path: '', component: LazyPageComponent }])] })
class LazyPageModule {}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdTabRouterOutletComponent],
  template: `<sd-tab-router-outlet />`,
})
class HostComponent {}

// why: tab-router giữ trang của tab khác sống; prompt điều hướng chỉ được hỏi (và lưu) trang của tab đang mở.
describe('SdTabRouterOutletComponent — unsaved changes of background tabs', () => {
  let fixture: ComponentFixture<HostComponent>;
  let router: Router;
  let contexts: SdUnsavedChangesPromptContext[];
  let releaseLazy: () => void;

  beforeEach(async () => {
    saves.a = saves.b = 0;
    contexts = [];
    // why: router nạp module lần đầu; outlet gọi lại loadChildren để dựng injector của tab — giữ lần đó lại để tab mới
    // còn đang dựng trong lúc test hỏi.
    const outletLoad = new Promise<void>(resolve => (releaseLazy = resolve));
    let loads = 0;
    await TestBed.configureTestingModule({
      imports: [HostComponent, NoopAnimationsModule],
      providers: [
        provideRouter([
          { path: 'a', component: PageAComponent, canDeactivate: [sdUnsavedChangesGuard] },
          { path: 'b', component: PageBComponent, canDeactivate: [sdUnsavedChangesGuard] },
          { path: 'lazy', loadChildren: () => (++loads === 1 ? Promise.resolve(LazyPageModule) : outletLoad.then(() => LazyPageModule)) },
        ]),
        SdTabRouterService,
        SdTabDecoratorService,
        { provide: SdNotifyService, useValue: jasmine.createSpyObj('SdNotifyService', ['warning', 'success', 'error', 'info']) },
        { provide: I18nService, useValue: { t: (key: string) => key, instant: (key: string) => key, get: (key: string) => key } },
        { provide: SD_UNSAVED_CHANGES_WINDOW, useValue: null },
        {
          provide: SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER,
          useValue: { confirm: (context: SdUnsavedChangesPromptContext) => (contexts.push(context), 'save') },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    router = TestBed.inject(Router);
    await settle();
  });

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function go(url: string): Promise<void> {
    await router.navigateByUrl(url);
    await settle();
  }

  it('asks about the open tab only and leaves the background tab untouched', async () => {
    await go('/a');
    await go('/b');
    // Leaving /a: only tab A exists yet.
    expect(contexts.map(context => context.watchers.map(watcher => watcher.id))).toEqual([['a']]);

    await go('/a');
    // Leaving /b while tab A, kept alive in the background, still has changes.
    expect(contexts[1].watchers.map(watcher => watcher.id)).toEqual(['b']);
    expect(saves).toEqual({ a: 1, b: 1 });
  });

  // why: trong lúc tab mới còn đang dựng (nạp module lazy), tabs() vẫn đánh dấu tab cũ là active; rời route mới không
  // được hỏi về tab cũ, vì tab cũ vẫn sống.
  it('does not ask about the previous tab while the next tab is still being created', async () => {
    await go('/a');
    await router.navigateByUrl('/lazy');
    expect(contexts.length).withContext('leaving /a asks about a').toBe(1);

    expect(await TestBed.inject(SdUnsavedChangesService).confirmLeave({ reason: 'navigation' })).toBeTrue();
    expect(contexts.length).toBe(1);

    releaseLazy();
    for (let round = 0; round < 3; round++) await settle();
    expect(await TestBed.inject(SdUnsavedChangesService).confirmLeave({ reason: 'navigation' })).toBeTrue();
    expect(contexts.length).withContext('the lazy tab has no changes; tab a is in the background').toBe(1);
  });

  it('stops asking about the pages of a destroyed outlet', async () => {
    await go('/a');
    fixture.destroy();
    const service = TestBed.inject(SdUnsavedChangesService);
    expect(await service.confirmLeave({ reason: 'navigation' })).toBeTrue();
    expect(await service.ɵconfirmNavigation(router.routerState.snapshot)).toBeTrue();
    expect(contexts).toEqual([]);
  });
});

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  template: 'Edit',
})
class EditorComponent {
  constructor() {
    const tab = inject(SD_TAB, { optional: true });
    if (!tab) return; // The disabled outlet uses a plain RouterOutlet.
    const changes = inject(SdUnsavedChangesService);
    const ref = changes.register({ id: 'editor', isDirty: true });
    inject(DestroyRef).onDestroy(() => ref.destroy());
    tab.beforeClose = createSdUnsavedChangesCloseGuard(changes);
  }
}

describe('SdTabRouterOutletComponent — pending close', () => {
  let fixture: ComponentFixture<SdTabRouterOutletComponent>;
  let router: Router;
  let tabs: SdTabRouterService;
  let changes: SdUnsavedChangesService;
  let answer: (allowed: boolean) => void;
  let confirm: jasmine.Spy;

  beforeEach(async () => {
    const decision = new Promise<boolean>(resolve => (answer = resolve));
    confirm = jasmine.createSpy('confirm').and.returnValue(decision);
    await TestBed.configureTestingModule({
      imports: [SdTabRouterOutletComponent, NoopAnimationsModule],
      providers: [
        provideRouter([
          { path: 'edit', component: EditorComponent },
          { path: 'other', component: LazyPageComponent },
          { path: '', component: LazyPageComponent },
        ]),
        SdTabRouterService,
        SdTabDecoratorService,
        { provide: SdNotifyService, useValue: jasmine.createSpyObj('SdNotifyService', ['warning']) },
        { provide: SD_UNSAVED_CHANGES_WINDOW, useValue: null },
        { provide: SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER, useValue: { confirm } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(SdTabRouterOutletComponent);
    router = TestBed.inject(Router);
    tabs = TestBed.inject(SdTabRouterService);
    changes = TestBed.inject(SdUnsavedChangesService);
    fixture.detectChanges();
    await go('/edit');
  });

  async function go(url: string, state = {}): Promise<void> {
    await router.navigateByUrl(url, { state });
    await fixture.whenStable();
    fixture.detectChanges();
  }

  function requestClose(): void {
    expect(changes.registrations()).toHaveSize(1);
    tabs.close();
    expect(confirm).toHaveBeenCalledTimes(1);
  }

  async function settleClose(): Promise<void> {
    // Router and guard continuations run in microtasks. A destroyed fixture cannot report stability.
    await new Promise(resolve => setTimeout(resolve));
  }

  async function decide(allowed: boolean): Promise<void> {
    answer(allowed);
    await settleClose();
  }

  for (const mode of ['destroy', 'disable', 'disable and re-enable'] as const) {
    it(`ignores a close that resolves after ${mode}`, async () => {
      requestClose();
      const outlet = fixture.componentInstance;
      const initial = outlet.tabs();
      const active = tabs.currentTab;
      if (mode === 'destroy') {
        fixture.destroy();
      } else {
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
      }
      expect(changes.registrations()).toHaveSize(0);
      if (mode === 'disable and re-enable') {
        fixture.componentRef.setInput('disabled', false);
        fixture.detectChanges();
        expect(changes.registrations()).toHaveSize(1);
      }
      await decide(true);
      expect(router.url).toBe('/edit');
      expect(outlet.tabs() === initial)
        .withContext('unchanged tab list')
        .toBeTrue();
      expect(tabs.currentTab === active)
        .withContext('unchanged active tab')
        .toBeTrue();
      expect(confirm).toHaveBeenCalledTimes(1);
      if (mode === 'disable and re-enable') expect(changes.hasChanges()).toBeTrue();
    });
  }

  for (const replace of [true, false]) {
    it(`ignores an answer for a tab that was ${replace ? 'replaced' : 'recreated at the same URL'}`, async () => {
      requestClose();
      const old = tabs.currentTab;
      if (replace) await go('/other', { replaceTab: true });
      else await go('/edit', { forceReload: true });
      const current = tabs.currentTab;
      const initial = fixture.componentInstance.tabs();
      expect(current?.injector).not.toBe(old?.injector);
      await decide(true);
      expect(router.url).toBe(replace ? '/other' : '/edit');
      expect(fixture.componentInstance.tabs() === initial)
        .withContext('unchanged tab list')
        .toBeTrue();
      expect(tabs.currentTab === current)
        .withContext('unchanged active tab')
        .toBeTrue();
    });
  }

  it('closes a now inactive editor without navigating away from the new active tab', async () => {
    requestClose();
    await go('/other?x=2');
    const navigate = spyOn(router, 'navigate').and.callThrough();
    await decide(true);
    expect(navigate).not.toHaveBeenCalled();
    expect(router.url).toBe('/other?x=2');
    expect(fixture.componentInstance.tabs().map(tab => tab.url)).toEqual(['/other']);
  });

  it('does not replay a stale close guard when a new outlet subscribes', async () => {
    const guard = jasmine.createSpy('guard').and.returnValue(false);
    tabs.currentTab!.beforeClose = guard;
    tabs.close();
    await settleClose();
    fixture.destroy();
    fixture = TestBed.createComponent(SdTabRouterOutletComponent);
    fixture.detectChanges();
    await settleClose();
    expect(guard).toHaveBeenCalledTimes(1);
    expect(router.url).toBe('/edit');
  });

  it('stops asking other tabs when the kept tab is replaced during closeOthers', async () => {
    await go('/other');
    const kept = tabs.currentTab!;
    await go('/');
    const guard = jasmine.createSpy('guard').and.returnValue(true);
    tabs.currentTab!.beforeClose = guard;
    tabs.closeOthers(kept);
    expect(confirm).toHaveBeenCalledTimes(1);
    await go('/other', { forceReload: true });
    await decide(true);
    expect(guard).not.toHaveBeenCalled();
    expect(fixture.componentInstance.tabs()).toHaveSize(3);
  });

  it('keeps the close valid when only the query changes', async () => {
    requestClose();
    await go('/edit?mode=full');
    await decide(true);
    expect(router.url).toBe('/');
  });

  for (const mode of ['destroy', 'replace editor', 'replace kept tab'] as const) {
    it(`does not act on stale tabs during closeOthers after ${mode}`, async () => {
      await go('/other');
      const kept = tabs.currentTab!;
      await go('/edit');
      tabs.closeOthers(kept);
      expect(confirm).toHaveBeenCalledTimes(1);

      const outlet = fixture.componentInstance;
      if (mode === 'destroy') fixture.destroy();
      else await go(mode === 'replace editor' ? '/edit' : '/other', { forceReload: true });
      const before = outlet.tabs();
      const url = router.url;
      await decide(true);
      expect(router.url).toBe(url);
      expect(outlet.tabs() === before)
        .withContext('unchanged tab list')
        .toBeTrue();
    });
  }

  it('keeps the current tab on cancel, then navigates home on approval', async () => {
    requestClose();
    await decide(false);
    expect(router.url).toBe('/edit');
    expect(fixture.componentInstance.tabs()).toHaveSize(1);
    confirm.and.returnValue(true);
    tabs.close();
    await settleClose();
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(router.url).toBe('/');
  });

  it('uses the current neighbor and restores its query on approval', async () => {
    await go('/other?x=2');
    await go('/edit');
    requestClose();
    await decide(true);
    expect(router.url).toBe('/other?x=2');
    expect(fixture.componentInstance.tabs().map(tab => tab.url)).toEqual(['/other']);
  });
});

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdTabRouterOutletComponent],
  template: `<sd-tab-router-outlet />`,
})
class ShellComponent {}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  template: '<span>Login</span>',
})
class LoginComponent {}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [RouterOutlet],
  template: `<router-outlet />`,
})
class AppHostComponent {}

// why: điều hướng ra khỏi shell chứa outlet (vd đăng xuất) huỷ cả tab nền; guard phải hỏi cả về chúng.
describe('SdTabRouterOutletComponent — unsaved changes when leaving the shell of the outlet', () => {
  let fixture: ComponentFixture<AppHostComponent>;
  let router: Router;
  let contexts: SdUnsavedChangesPromptContext[];

  beforeEach(async () => {
    saves.a = saves.b = 0;
    contexts = [];
    await TestBed.configureTestingModule({
      imports: [AppHostComponent, NoopAnimationsModule],
      providers: [
        provideRouter([
          {
            path: 'shell',
            component: ShellComponent,
            children: [
              { path: 'a', component: PageAComponent, canDeactivate: [sdUnsavedChangesGuard] },
              { path: 'b', component: PageBComponent, canDeactivate: [sdUnsavedChangesGuard] },
            ],
          },
          { path: 'login', component: LoginComponent },
        ]),
        SdTabRouterService,
        SdTabDecoratorService,
        { provide: SdNotifyService, useValue: jasmine.createSpyObj('SdNotifyService', ['warning', 'success', 'error', 'info']) },
        { provide: I18nService, useValue: { t: (key: string) => key, instant: (key: string) => key, get: (key: string) => key } },
        { provide: SD_UNSAVED_CHANGES_WINDOW, useValue: null },
        {
          provide: SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER,
          useValue: { confirm: (context: SdUnsavedChangesPromptContext) => (contexts.push(context), 'save') },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(AppHostComponent);
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  async function go(url: string): Promise<void> {
    await router.navigateByUrl(url);
    for (let round = 0; round < 2; round++) {
      fixture.detectChanges();
      await fixture.whenStable();
    }
  }

  // why: cùng một Route object dưới hai cha khác nhau: router tạo lại shell khi đổi cha, nên tab nền cũng mất.
  it('asks about every tab when the shell is recreated under another parent route', async () => {
    const shell = router.config.find(route => route.path === 'shell')!;
    router.resetConfig([{ path: 'vi', children: [shell] }, { path: 'en', children: [shell] }, ...router.config]);
    await go('/vi/shell/a');
    await go('/vi/shell/b');
    expect(contexts.length).toBe(1);

    await go('/en/shell/a');
    expect(contexts[1].watchers.map(watcher => watcher.id)).toEqual(['a', 'b']);
  });

  it('asks about the open tab within the shell, and about every tab when leaving the shell', async () => {
    await go('/shell/a');
    await go('/shell/b');
    await go('/shell/a');
    expect(contexts.map(context => context.watchers.map(watcher => watcher.id))).toEqual([['a'], ['b']]);

    await go('/login');
    expect(contexts[2].watchers.map(watcher => watcher.id)).toEqual(['a', 'b']);
    expect(saves).toEqual({ a: 2, b: 2 });
  });
});
