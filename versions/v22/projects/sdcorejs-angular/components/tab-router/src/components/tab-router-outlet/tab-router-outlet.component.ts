import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  effect,
  ErrorHandler,
  Injector,
  OnDestroy,
  Type,
  inject,
  input,
  signal,
  untracked,
  viewChild,
  createNgModule,
  NgModuleFactory,
} from '@angular/core';
import {
  ActivatedRoute,
  ActivatedRouteSnapshot,
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationSkipped,
  NavigationSkippedCode,
  Router,
  RouterOutlet,
  RoutesRecognized,
} from '@angular/router';
import { CommonModule, Location } from '@angular/common';
import { Title } from '@angular/platform-browser';
import { MatTooltipModule } from '@angular/material/tooltip';
import { defer, EMPTY, ReplaySubject, Subscription, isObservable, lastValueFrom } from 'rxjs';
import { catchError, concatMap, filter, map, startWith } from 'rxjs/operators';

import { SdNotifyService } from '@sdcorejs/angular/services/notify';
import { ɵSD_QUERY_PARAM_SCOPE } from '@sdcorejs/angular/services/query-params';
import { ɵSD_UNSAVED_CHANGES_OWNER, type ɵSdUnsavedChangesOwner } from '@sdcorejs/angular/services/unsaved-changes';
import { I18nService } from '@sdcorejs/angular/i18n';
import { Utilities } from '@sdcorejs/utils/fns';
import { SdTabActivated, SdTabDeactivated } from '../../events/tab-router.event';
import { ɵsdConnectTabComponentBuilders } from '../../decorators/tab.decorator';
import { SdTabAction } from '../../actions/tab-router.action';
import { SdTabInfo, SdTabRouterTab, SD_TAB } from '../../models';
import { sdTabInfoFromBuilders } from '../../pipes/tab-info.pipe';
import { SdTabDecoratorService } from '../../services/tab-decorator.service';
import { SdTabRouterService } from '../../services/tab-router.service';
import { SdTabRouterNavComponent } from '../tab-router-nav/tab-router-nav.component';
import { SdTabActivatedRouteRef, shallowEqual } from '../../utils/tab-activated-route';
import { tabNavigationExtras } from '../../utils/tab-navigation';

type TabRouterNavigationEvent = RoutesRecognized | NavigationEnd | NavigationSkipped | NavigationCancel | NavigationError;

interface TabRouterNavigationContext {
  event: TabRouterNavigationEvent;
  navigationState: Record<string, any>;
  /** Route lá và ActivatedRoute của nó, chụp đúng lúc router phát NavigationEnd / NavigationSkipped. */
  route?: ActivatedRouteSnapshot | null;
  activatedRoute?: ActivatedRoute | null;
}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  selector: 'sd-tab-router-outlet',
  templateUrl: './tab-router-outlet.component.html',
  styleUrl: './tab-router-outlet.component.scss',
  standalone: true,
  imports: [CommonModule, MatTooltipModule, RouterOutlet, SdTabRouterNavComponent],
})
export class SdTabRouterOutletComponent implements OnDestroy {
  disabled = input(false, { transform: booleanAttribute });
  /**
   * Đặt tiêu đề trình duyệt theo tab đang mở: `{tên tab} – {tên app}`, thêm "● " ở đầu khi tab `dirty`. Tên app là
   * tiêu đề lúc outlet khởi tạo; tắt, `disabled` hay huỷ outlet thì trả lại tiêu đề đó. Mặc định tắt.
   */
  syncBrowserTitle = input(false, { transform: booleanAttribute });

  tabRouterNav = viewChild<SdTabRouterNavComponent>('tabRouterNav');

  tabs = signal<SdTabRouterTab[]>([]);

  #router = inject(Router);
  readonly #location = inject(Location);
  #errorHandler = inject(ErrorHandler);
  #injector = inject(Injector);
  #tabRouterService = inject(SdTabRouterService);
  #sdNotifyService = inject(SdNotifyService);
  readonly #i18n = inject(I18nService);
  readonly #title = inject(Title);
  readonly #appTitle = this.#title.getTitle();
  #titleChanged = false;
  // why: @SdTabComponent KHÔNG còn đọc BehaviorSubject tĩnh này nữa (đã chuyển sang collection
  // tĩnh + drain ở constructor bên dưới). Vẫn inject để `SdTabDecoratorService.tabRouterService`
  // tiếp tục phát instance service ra cho consumer cũ. Không dùng trực tiếp ở đây.
  #tabDecoratorService = inject(SdTabDecoratorService);

  #rootRoute?: ActivatedRoute;
  #subscription = new Subscription();
  #disconnectTabBuilders: (() => void) | undefined;

  // Lưu state theo navigation id để các navigation chồng lấn không ghi đè lẫn nhau.
  #pendingNavigationStates = new Map<number, Record<string, any>>();
  // Serialize mọi #activeRoute (router events + initial sync) để tránh race tạo duplicate tab.
  #activationQueue: Promise<void> = Promise.resolve();
  // why: tab mà router vừa tới (NavigationEnd) nhưng hàng đợi kích hoạt chưa dựng xong (vd đang nạp module lazy). Trong
  // lúc đó tabs() vẫn đánh dấu tab cũ là active; guard rời trang của route mới không được hỏi về tab cũ. Gắn theo id của
  // navigation để chỉ đúng lần kích hoạt đó xoá được.
  #incoming: { readonly id: number; readonly key: string } | null = null;
  #destroyed = false;
  // why: đóng tab chờ `beforeClose` (hộp xác nhận) có thể xong sau khi outlet bị tắt rồi bật lại: trang của tab đã bị huỷ
  // và dựng lại dù tab, key và injector vẫn như cũ. Mỗi lần `disabled` đổi giá trị cho một object mới, nên câu trả lời
  // của lần đóng trước đó bị bỏ, kể cả khi hai lần đổi xảy ra giữa hai lần change detection.
  readonly #lifecycle = computed(() => ({ disabled: this.disabled() }));
  // Route render ra outlet (route của component chứa nó; root khi outlet nằm ở AppComponent).
  readonly #hostRoute = inject(ActivatedRoute, { optional: true });
  #pendingActivations = 0;

  constructor() {
    // why: replaceState đổi đường dẫn trên trình duyệt nhưng không phát NavigationEnd.
    // Ghi nhớ URL khi chuyển tab, không điều hướng hoặc phát sự kiện kích hoạt lần nữa.
    this.#subscription.add(this.#location.onUrlChange(() => this.#rememberView()));
    this.#subscription.add(
      this.#router.events
        .pipe(
          // KHÔNG unwrap event.routerEvent (vd Scroll wrap NavigationEnd):
          // Angular emit NavigationEnd RAW trước, RouterScroller emit Scroll(NavigationEnd) sau.
          // Nếu unwrap thêm Scroll → handler fire 2 lần cho 1 nav → race condition tạo duplicate tabs.
          // Navigation thành công cần CẢ HAI event vì mỗi event chứa data ở thời điểm khác nhau.
          // - RoutesRecognized: navigation đang in-flight → getCurrentNavigation().extras.state đọc được
          // - NavigationEnd: navigation hoàn tất → routerState.root đã update với route mới (cần cho lazy routes)
          // Các terminal event khác chỉ xử lý same-URL forceReload hoặc dọn state theo navigation id.
          filter(
            (event): event is TabRouterNavigationEvent =>
              event instanceof RoutesRecognized ||
              event instanceof NavigationEnd ||
              event instanceof NavigationSkipped ||
              event instanceof NavigationCancel ||
              event instanceof NavigationError
          ),
          // Chụp getCurrentNavigation đồng bộ vì concatMap có thể chạy sau khi Angular đã xoá navigation hiện tại.
          // why: route của tab cũng phải chụp ở đây. Khi hàng đợi kích hoạt còn bận (tab trước chờ nạp module lazy),
          // router đã sang URL sau trước khi tác vụ của URL này chạy; đọc routerState lúc đó làm tab nhận component,
          // route và tên của URL sau.
          map((event): TabRouterNavigationContext => {
            const navigation = this.#router.getCurrentNavigation();
            const context: TabRouterNavigationContext = {
              event,
              // Browser history restores state, including commands meant only for the original navigation.
              navigationState: navigation?.trigger === 'imperative' ? (navigation.extras.state ?? {}) : {},
            };
            if (event instanceof NavigationEnd || event instanceof NavigationSkipped) {
              const route = this.#getActivatedRouteSnapshot(this.#router.routerState.snapshot.root);
              context.route = route;
              context.activatedRoute = route ? this.#findActivatedRouteForSnapshot(this.#router.routerState.root, route) : null;
              // Keep active-route observers current during NavigationEnd, before queued activation.
              // A delayed activation must commit its snapshot before later queries are delivered.
              if (
                !this.#pendingActivations &&
                event instanceof NavigationEnd &&
                route &&
                !this.disabled() &&
                !context.navigationState['forceReload']
              ) {
                const active = this.tabs().find(tab => tab.isActive);
                if (active?.url === tabPath(event.urlAfterRedirects) && active.injector instanceof SdOutletInjector) {
                  active.injector.setRoute(context.activatedRoute, route);
                }
              }
            }
            if (event instanceof NavigationEnd && !this.disabled()) {
              this.#incoming = { id: event.id, key: tabKey(event.urlAfterRedirects || event.url) };
            }
            return context;
          }),
          // Serialize: #handleEvent async (await getBestInjector). 2 nav liên tiếp
          // không await xen kẽ → tránh race đọc this.tabs() = [] khi tab đầu chưa kịp set.
          concatMap(context =>
            defer(() => this.#handleEvent(context)).pipe(
              // why: Cô lập lỗi từng lần chuyển tab để router.events tiếp tục nhận menu sau đó.
              catchError(error => {
                this.#errorHandler.handleError(error);
                return EMPTY;
              })
            )
          )
        )
        .subscribe()
    );

    this.#subscription.add(
      this.#tabRouterService.actions.subscribe((event: SdTabAction | undefined) => {
        if (this.disabled()) return;

        if (event?.type === 'close') {
          this.#closeTab(event.tab);
        } else if (event?.type === 'close-others') {
          void this.#closeOthers(event.tab);
        }
      })
    );

    // why: @SdTabComponent chỉ ghi builder vào một collection tĩnh (không subscribe gì cả,
    // xem tab.decorator.ts). Outlet là nơi duy nhất chắc chắn có SdTabRouterService nên nó
    // drain collection đó vào service khi khởi tạo, và ngắt kết nối khi destroy.
    this.#disconnectTabBuilders = ɵsdConnectTabComponentBuilders(builder => this.#tabRouterService.addBuilder(builder));

    // Đợt 3 · 3d: tiêu đề trình duyệt theo tab đang mở (tên từ `tabInfoChanges`, trước đó từ `@SdTabComponent`).
    effect(onCleanup => {
      const active = this.syncBrowserTitle() && !this.disabled() ? this.tabs().find(tab => tab.isActive) : undefined;
      if (!active) {
        untracked(() => this.#restoreTitle());
        return;
      }
      const subscription = active.tabInfoChanges.pipe(startWith(null)).subscribe(info => {
        const title = info ?? sdTabInfoFromBuilders(this.#tabRouterService.builders.getValue(), active, this.#i18n);
        untracked(() => this.#showTitle(title, active));
      });
      onCleanup(() => subscription.unsubscribe());
    });

    // Initial navigation có thể hoàn tất trước khi outlet subscribe router.events
    // (blocking init hoặc outlet mount muộn). Catch-up sau first render.
    afterNextRender(() => {
      void this.#syncCurrentRoute();
    });
  }

  ngOnDestroy(): void {
    this.#destroyed = true;
    this.#restoreTitle();
    this.#subscription.unsubscribe();
    this.#pendingNavigationStates.clear();
    this.#disconnectTabBuilders?.();
    this.#disconnectTabBuilders = undefined;
  }

  #rememberView(): void {
    if (this.disabled() || this.#router.getCurrentNavigation()) return;
    const active = this.tabs().find(tab => tab.isActive);
    const url = this.#location.path(true);
    if (!active || active.url !== tabPath(url)) return;
    const { queryParams, fragment } = this.#router.parseUrl(url);
    if (active.fragment === fragment && shallowEqual(active.queryParams, queryParams)) return;
    const updated = updateTab(active, { queryParams, fragment });
    this.tabs.update(tabs => tabs.map(tab => (tab === active ? updated : tab)));
    this.#tabRouterService.setCurrentTab(updated);
  }

  #scheduleActivation = (task: () => Promise<void>): Promise<void> => {
    this.#pendingActivations++;
    const run = this.#activationQueue.then(task).finally(() => {
      this.#pendingActivations--;
    });
    this.#activationQueue = run.catch(() => undefined);
    return run;
  };

  #handleEvent = async ({ event, navigationState, route, activatedRoute }: TabRouterNavigationContext): Promise<void> => {
    if (this.disabled()) {
      this.#pendingNavigationStates.clear();
      // Không xoá marker của navigation mới hơn (outlet có thể bật lại giữa chừng).
      if (this.#incoming && this.#incoming.id <= event.id) this.#incoming = null;
      return;
    }
    if (event instanceof RoutesRecognized) {
      this.#pendingNavigationStates.set(event.id, navigationState);
      return;
    }

    if (event instanceof NavigationCancel || event instanceof NavigationError) {
      this.#pendingNavigationStates.delete(event.id);
      return;
    }

    let state: Record<string, any>;
    let fullUrl: string;
    if (event instanceof NavigationSkipped) {
      this.#pendingNavigationStates.delete(event.id);
      if (event.code !== NavigationSkippedCode.IgnoredSameUrlNavigation || navigationState['forceReload'] !== true) {
        return;
      }
      state = navigationState;
      fullUrl = event.url;
    } else {
      state = this.#pendingNavigationStates.get(event.id) ?? navigationState;
      this.#pendingNavigationStates.delete(event.id);
      fullUrl = event.urlAfterRedirects || event.url;
    }

    try {
      await this.#scheduleActivation(async () => {
        this.#rootRoute = this.#router.routerState.root;
        await this.#activeRoute(fullUrl, route ?? null, state, activatedRoute ?? null);
      });
    } finally {
      // Navigation sau đã ghi marker của nó thì giữ nguyên.
      if (this.#incoming?.id === event.id) this.#incoming = null;
    }
  };

  // Bù initial navigation nếu NavigationEnd đã fire trước khi outlet subscribe.
  #syncCurrentRoute = (): Promise<void> => {
    if (this.disabled() || !this.#router.navigated) {
      return Promise.resolve();
    }

    const route = this.#getActivatedRouteSnapshot(this.#router.routerState.snapshot.root);
    if (!route?.component) {
      return Promise.resolve();
    }

    const key = tabKey(this.#router.url);

    if (this.tabs().some(tab => tab.key === key)) {
      return Promise.resolve();
    }

    return this.#scheduleActivation(async () => {
      if (this.tabs().some(tab => tab.key === key)) {
        return;
      }
      this.#rootRoute = this.#router.routerState.root;
      await this.#activeRoute(this.#router.url, route, {});
    });
  };

  tabTrackBy = (index: number, tab: SdTabRouterTab) => tab.key;

  #showTitle = (info: SdTabInfo, tab: SdTabRouterTab): void => {
    const name = info.name || sdTabInfoFromBuilders(this.#tabRouterService.builders.getValue(), tab, this.#i18n).name;
    this.#title.setTitle(`${info.dirty ? '● ' : ''}${name} – ${this.#appTitle}`);
    this.#titleChanged = true;
  };

  #restoreTitle = (): void => {
    if (!this.#titleChanged) return;
    this.#title.setTitle(this.#appTitle);
    this.#titleChanged = false;
  };

  // `beforeClose` chỉ cho đóng khi trả về true; false, throw hay reject đều giữ tab lại.
  #canClose = async (tab: SdTabRouterTab): Promise<boolean> => {
    try {
      const result = tab.beforeClose ? tab.beforeClose() : true;
      return typeof result === 'boolean' ? result : await result;
    } catch {
      return false;
    }
  };

  // Outlet đã huỷ, hay đã tắt / bật lại từ lúc bắt đầu chờ `beforeClose`: câu trả lời không còn áp cho trang nào.
  #outdated = (lifecycle: { disabled: boolean }): boolean => this.#destroyed || this.#lifecycle() !== lifecycle;

  #closeTab = async (tab: SdTabRouterTab): Promise<void> => {
    const lifecycle = this.#lifecycle();
    if (lifecycle.disabled || this.#destroyed) return;
    // actions là BehaviorSubject. Outlet mới không được chạy lại guard của tab thuộc outlet cũ.
    const matches = sameTab(tab);
    const target = this.tabs().find(matches);
    if (!target) return;
    // Không có guard thì vẫn đóng đồng bộ.
    if (target.beforeClose && (!(await this.#canClose(target)) || this.#outdated(lifecycle))) return;

    // why: đọc lại tab theo lần dựng của nó sau khi chờ: tab có thể đã thành tab nền, đổi query (object mới, cùng
    // injector), hay bị thay (replaceTab, forceReload cùng URL: cùng key, injector mới) — khi đó không đóng tab mới.
    const currentTabs = this.tabs();
    const index = currentTabs.findIndex(matches);
    if (index < 0) return;

    this.tabs.set(currentTabs.filter((_, i) => i !== index));
    if (!currentTabs[index].isActive) return;

    const nextTab = currentTabs[index + 1] || currentTabs[index - 1];
    if (nextTab) {
      this.#router.navigate([nextTab.url], tabNavigationExtras(nextTab));
    } else {
      this.#router.navigateByUrl('/', { state: { switchTab: true } });
    }
  };

  // Menu chuột phải "Đóng các tab khác" (đợt 3 · 3c). Hỏi `beforeClose` lần lượt từng tab (mỗi tab có thể mở hộp xác
  // nhận riêng), rồi gỡ một lần những tab cho đóng. Tab đang mở nằm trong số đó thì mở `keep`.
  #closeOthers = async (keep: SdTabRouterTab): Promise<void> => {
    const lifecycle = this.#lifecycle();
    const isKept = sameTab(keep);
    if (lifecycle.disabled || this.#destroyed || !this.tabs().some(isKept)) return;
    const closing = new Set<unknown>();
    for (const tab of this.tabs()) {
      if (isKept(tab)) continue;
      const target = this.tabs().find(sameTab(tab));
      if (!target) continue;
      if (target.beforeClose) {
        const allowed = await this.#canClose(target);
        // Đừng hỏi hoặc chạy callback của tab tiếp theo khi thao tác đã mất hiệu lực.
        if (this.#outdated(lifecycle) || !this.tabs().some(isKept)) return;
        if (!allowed) continue;
      }
      closing.add(tabIdentity(target));
    }
    if (!closing.size) return;

    // why: đọc lại sau các lần await — tab có thể đã đổi trong lúc chờ hộp xác nhận. Tab giữ lại đã bị thay (forceReload)
    // hay đóng thì lệnh này không còn đúng: không gỡ gì.
    const currentTabs = this.tabs();
    const keptTab = currentTabs.find(isKept);
    const closed = (candidate: SdTabRouterTab): boolean => closing.has(tabIdentity(candidate));
    const remaining = currentTabs.filter(candidate => !closed(candidate));
    if (!keptTab || remaining.length === currentTabs.length) return;
    const closesActive = currentTabs.some(candidate => candidate.isActive && closed(candidate));
    this.tabs.set(remaining);

    if (closesActive) {
      this.#router.navigate([keptTab.url], tabNavigationExtras(keptTab));
    }
  };

  #activeRoute = async (
    fullUrl: string,
    route: ActivatedRouteSnapshot | null,
    state: Record<string, any> = {},
    capturedActivatedRoute: ActivatedRoute | null = null
  ) => {
    if (this.disabled()) return;
    if (!route?.component) return;

    const component = route.component as Type<any>;
    const queryParams = { ...(route.queryParams || {}) };
    const params = { ...(route.params || {}) };
    const data = { ...(route.data || {}) };
    const url = tabPath(fullUrl);
    // Tab identity = hash(path): query và fragment không tách tab. Cùng key giữ tab cũ; chỉ forceReload tạo lại.
    const key = tabKey(fullUrl);

    let existedIndex = -1;
    let activatedIndex = -1;

    const currentTabs = this.tabs();

    // QUAN TRỌNG: scan READ-ONLY, KHÔNG mutate tab.isActive trong loop này.
    //
    // Lý do: NavigationEnd có thể fire nhiều lần cho 1 user-action (do nested outlets,
    // redirect, hoặc Angular internal). Vì #activeRoute là async (await getBestInjector),
    // 2 invocations có thể chạy concurrent và interleave với nhau.
    //
    // Nếu mutate tab.isActive = false ở đây, call thứ 2 sẽ thấy isActive đã bị call 1
    // set false rồi → không tìm thấy active tab → activatedIndex stay -1 → splice bỏ qua
    // → tab cũ không bị remove → xuất hiện duplicate tabs.
    //
    // Cách fix: chỉ ĐỌC isActive, sau đó dùng .map() ở dưới để tạo tab objects mới qua spread.
    for (let i = 0; i < currentTabs.length; i++) {
      const tab = currentTabs[i];
      if (tab.key === key) {
        existedIndex = i;
      } else if (tab.isActive) {
        activatedIndex = i;
        this.#tabRouterService.pushEvent(tab, SdTabDeactivated);
      }
    }

    const replaceTab = state['replaceTab'];
    const forceReload = state['forceReload'] === true;

    // Tab đã có (cùng path) và không forceReload: chỉ kích hoạt + lưu query mới nhất, giữ injector/component. Chạy đồng
    // bộ — không cần resolve injector cho tab sẽ không tạo.
    if (existedIndex >= 0 && !forceReload) {
      const existing = currentTabs[existedIndex];
      const latestRoute = this.#findActivatedRouteForSnapshot(this.#router.routerState.root, route) ?? capturedActivatedRoute;
      // why: component trong tab giữ ActivatedRoute (proxy) từ lúc tạo; trỏ nó sang route mới để subscription
      // `queryParamMap`/`fragment` của màn nhận query đổi kể cả khi tab vừa được mở lại.
      if (existing.injector instanceof SdOutletInjector) existing.injector.setRoute(latestRoute, route);
      const unchanged = existing.isActive && existing.fragment === route.fragment && shallowEqual(existing.queryParams, queryParams);
      const updated: SdTabRouterTab = unchanged
        ? existing
        : updateTab(existing, { isActive: true, url, params, queryParams, fragment: route.fragment, data });

      let updatedTabs = currentTabs.map((tab, index) => {
        if (index === existedIndex) return updated;
        return tab.isActive ? updateTab(tab, { isActive: false }) : tab;
      });
      if (replaceTab && activatedIndex >= 0) {
        updatedTabs = updatedTabs.filter((_, index) => index !== activatedIndex);
      }
      this.#tabRouterService.setCurrentTab(updated);
      // Chỉ phát khi tab chuyển từ nền sang active; đổi query tại chỗ (vd `syncQueryParams`) không phải lần kích hoạt.
      if (!existing.isActive) this.#tabRouterService.pushEvent(updated, SdTabActivated);
      this.tabs.set(updatedTabs);
      return;
    }

    // Resolve injector phù hợp với route. Cần xử lý 3 trường hợp:
    // - Standalone route (Angular đã set _injector trên routeConfig sau khi activate)
    // - NgModule lazy load (cần createNgModule từ class)
    // - Fallback: root injector
    const getBestInjector = async (snapshot: ActivatedRouteSnapshot): Promise<Injector> => {
      // Standalone route: Angular tự lưu environment injector trên routeConfig._injector
      const routeInjector = (snapshot as any)._resolvedGui || (snapshot as any).routeConfig?._injector;
      if (routeInjector) return routeInjector;

      // NgModule lazy: phải gọi lại loadChildren() để lấy module class rồi createNgModule
      const loadChildren = snapshot.parent?.routeConfig?.loadChildren;
      if (typeof loadChildren === 'function') {
        let loaded: any = await loadChildren();

        if (isObservable(loaded)) {
          loaded = await lastValueFrom(loaded);
        }

        // ES module có thể export default
        if (loaded && typeof loaded === 'object' && 'default' in loaded) {
          loaded = loaded.default;
        }

        // Angular cũ: NgModuleFactory
        if (loaded instanceof NgModuleFactory) {
          return loaded.create(this.#injector).injector;
        }

        // Angular mới: NgModule class. Bọc try/catch vì createNgModule throw nếu không phải NgModule.
        if (typeof loaded === 'function' && !Array.isArray(loaded)) {
          try {
            return createNgModule(loaded, this.#injector).injector;
          } catch {
            return this.#injector;
          }
        }
      }
      return this.#injector;
    };

    const finalInjector = await getBestInjector(route);
    // Refresh root sau await: lazy route tree có thể hoàn tất trong lúc resolve injector.
    // why: router có thể đã sang URL khác trong lúc await — snapshot của route này không còn trong cây mới, nên dùng
    // ActivatedRoute đã chụp lúc NavigationEnd.
    this.#rootRoute = this.#router.routerState.root;
    const activatedRoute = this.#findActivatedRouteForSnapshot(this.#rootRoute, route) ?? capturedActivatedRoute;

    // why: Angular dùng lại một ActivatedRoute cho các path cùng Route config (`/edit/1`, `/edit/2`), nên trang của tab
    // nền thấy query của tab đang mở. Component `syncQueryParams` chỉ đọc/ghi URL khi tab của nó đang mở. Cùng luật với
    // owner bên dưới, nhưng đọc `shown()` trước cả `#incoming` để effect gọi nó luôn theo dõi được; `computed` để effect
    // chỉ chạy lại khi tab này mở hay ẩn, không phải mỗi lần danh sách tab đổi.
    const shown = computed(() => this.tabs().some(tab => tab.injector === sdInjector && tab.isActive));
    // Tắt rồi bật outlet dựng lại trang với cùng injector. Tách owner để prompt cũ không hỏi tiếp hoặc
    // bỏ thay đổi của registration mới. Đổi query hay chuyển tab vẫn giữ nguyên owner.
    const owner = computed<ɵSdUnsavedChangesOwner>(() => {
      const lifecycle = this.#lifecycle();
      return {
        active: () => {
          const open = shown();
          if (this.#outdated(lifecycle)) return false;
          return this.#incoming ? this.#incoming.key === key : open;
        },
        keptAlive: next => this.#outdated(lifecycle) || rendersHost(next.root, this.#hostRoute?.pathFromRoot ?? []),
      };
    });
    const sdInjector: SdOutletInjector = new SdOutletInjector(activatedRoute, route, finalInjector, owner);
    const newTab: SdTabRouterTab = {
      key,
      component,
      injector: sdInjector,
      isActive: true,
      url,
      params,
      queryParams,
      fragment: route.fragment,
      data,
      // why: ReplaySubject(1) (vẫn là một Subject) — danh sách tab của thanh dựng hàng khi menu mở, sau khi màn hình đã
      // gửi tên qua đây; Subject thường làm hàng đó mất tên đã đổi.
      tabInfoChanges: new ReplaySubject<SdTabInfo>(1),
    };
    sdInjector.setTab(newTab);

    // Tạo updatedTabs qua spread thay vì mutate (xem lý do ở for loop phía trên).
    // Với tab có isActive không đổi: giữ nguyên reference (tránh trigger ngComponentOutlet
    // re-evaluate không cần thiết). Với tab cần đổi isActive: tạo object mới qua spread,
    // các nested fields (component, injector) vẫn giữ same reference nên component không bị recreate.
    let updatedTabs = currentTabs.map(tab => {
      if (tab.key === key) return tab.isActive ? tab : updateTab(tab, { isActive: true });
      return tab.isActive ? updateTab(tab, { isActive: false }) : tab;
    });

    // replaceTab: thay vì mở tab mới song song, xoá tab đang active rồi mở tab mới ở cuối.
    // Use case: từ tab "chi tiết" bấm "chỉnh sửa" với replaceTab → tab chi tiết bị xoá,
    // tab chỉnh sửa thay thế (giữ số tab không tăng).
    if (replaceTab && activatedIndex >= 0) {
      updatedTabs = updatedTabs.filter((_, i) => i !== activatedIndex);
    }

    if (existedIndex >= 0) {
      // Tới đây chỉ còn forceReload (nhánh không forceReload đã return ở trên): thay SdTabRouterTab + injector để body
      // và nav item được tạo lại.
      //
      // splice phía trên có thể đã shift index nếu activatedIndex < existedIndex.
      const idx = replaceTab && activatedIndex >= 0 && activatedIndex < existedIndex ? existedIndex - 1 : existedIndex;
      updatedTabs = updatedTabs.map((tab, index) => (index === idx ? newTab : tab));
      this.#tabRouterService.setCurrentTab(newTab);
      this.#tabRouterService.pushEvent(newTab, SdTabActivated);
      this.tabs.set(updatedTabs);
    } else {
      // Tab chưa tồn tại → thêm mới ở cuối.
      this.#tabRouterService.setCurrentTab(newTab);
      this.tabs.set([...updatedTabs, newTab]);

      if (this.tabs().length > 30) {
        this.#sdNotifyService.warning(this.#i18n.t('core.component.tab-router.too-many-tabs'));
      }
    }
  };

  // Lần xuống deepest firstChild để lấy snapshot của route lá (route thực sự render component).
  #getActivatedRouteSnapshot = (snapshot: ActivatedRouteSnapshot): ActivatedRouteSnapshot | null => {
    let node = snapshot;
    while (node.firstChild) node = node.firstChild;
    return node;
  };

  // DFS match leaf snapshot → ActivatedRoute instance (ổn định hơn so với so sánh component class).
  #findActivatedRouteForSnapshot = (activatedRoute: ActivatedRoute, targetSnapshot: ActivatedRouteSnapshot): ActivatedRoute | null => {
    if (activatedRoute.snapshot === targetSnapshot) {
      return activatedRoute;
    }
    for (const child of activatedRoute.children) {
      const result = this.#findActivatedRouteForSnapshot(child, targetSnapshot);
      if (result) {
        return result;
      }
    }
    return null;
  };
}

/** Path của URL tab: bỏ query và fragment. */
const tabPath = (fullUrl: string): string => fullUrl.split(/[?#]/)[0];

/** Key tab = hash(path). Query và fragment không tách tab. */
const tabKey = (fullUrl: string): string => Utilities.hash({ url: tabPath(fullUrl) });

// Injector giữ nguyên qua các bản spread (isActive, query) và đổi khi forceReload cùng key.
// Với tab dựng tay không có injector, chỉ cho phép đóng chính đối tượng đã yêu cầu.
const tabIdentity = (tab: SdTabRouterTab): unknown => tab.injector ?? tab;
const sameTab = (tab: SdTabRouterTab) => {
  const identity = tabIdentity(tab);
  return (candidate: SdTabRouterTab): boolean => tabIdentity(candidate) === identity;
};

// why: điều hướng ra khỏi route chủ của outlet (vd đăng xuất khỏi shell) huỷ outlet cùng mọi tab nền. Router (RouteReuseStrategy
// mặc định) chỉ giữ component khi mọi cấp từ root tới route chủ có cùng Route config và outlet, nên so từng cấp của
// pathFromRoot với cây đích. Outlet ở root (pathFromRoot chỉ có root) luôn còn. Outlet bị gỡ bằng `@if` hay `[disabled]`
// thì không biết được ở đây (xem sd-tab-router.md).
const rendersHost = (root: ActivatedRouteSnapshot, hostPath: readonly ActivatedRoute[]): boolean => {
  let level: ActivatedRouteSnapshot | undefined = root;
  for (const host of hostPath.slice(1)) {
    level = level?.children.find(child => child.routeConfig === host.routeConfig && child.outlet === host.outlet);
    if (!level) return false;
  }
  return true;
};

// Custom Injector cho từng tab: override ActivatedRoute thành route của TAB ĐÓ
// (không phải route hiện tại của router). Nếu không override, mọi tab sẽ inject ActivatedRoute
// của route đang active → component cũ trong tab inactive nhận data sai khi user navigate.
// ActivatedRoute cấp ra là proxy sống (SdTabActivatedRouteRef): outlet trỏ nó sang route mới mỗi khi tab được mở lại.
class SdOutletInjector implements Injector {
  #tab?: SdTabRouterTab;
  #routeRef: SdTabActivatedRouteRef | null;

  constructor(
    route: ActivatedRoute | null,
    snapshot: ActivatedRouteSnapshot,
    private parentInjector: Injector,
    private readonly unsavedOwner: () => ɵSdUnsavedChangesOwner
  ) {
    this.#routeRef = route ? new SdTabActivatedRouteRef(route, snapshot) : null;
  }

  setTab(tab: SdTabRouterTab): void {
    this.#tab = tab;
  }

  setRoute(route: ActivatedRoute | null, snapshot: ActivatedRouteSnapshot): void {
    if (!route) return;
    if (this.#routeRef) this.#routeRef.setTarget(route, snapshot);
    else this.#routeRef = new SdTabActivatedRouteRef(route, snapshot);
  }

  get(token: any, notFoundValue?: any): any {
    if (token === ActivatedRoute) {
      return this.#routeRef?.route || notFoundValue;
    }
    if (token === SD_TAB) {
      return this.#tab ?? notFoundValue;
    }
    if (token === ɵSD_UNSAVED_CHANGES_OWNER || token === ɵSD_QUERY_PARAM_SCOPE) {
      return untracked(this.unsavedOwner);
    }
    return this.parentInjector.get(token, notFoundValue);
  }
}

// SD_TAB is held by the component for its entire lifetime. Keep one mutable guard
// even when the navigation bar needs a new descriptor for change detection.
function updateTab(tab: SdTabRouterTab, changes: Partial<SdTabRouterTab>): SdTabRouterTab {
  if (!(tab.injector instanceof SdOutletInjector)) return { ...tab, ...changes };
  const owner: SdTabRouterTab = tab.injector.get(SD_TAB);
  return {
    ...tab,
    ...changes,
    get beforeClose() {
      return owner.beforeClose;
    },
    set beforeClose(guard: SdTabRouterTab['beforeClose']) {
      owner.beforeClose = guard;
    },
  };
}
