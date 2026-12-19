import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, NgModule, inject, signal } from '@angular/core';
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
  sdUnsavedChangesGuard,
} from '@sdcorejs/angular/services/unsaved-changes';

import { SdTabRouterOutletComponent } from './tab-router-outlet.component';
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
