import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import type { SdQuery } from '@sdcorejs/angular/components/query-bar';
import { I18N_MESSAGES, SD_I18N_PRELOADED } from '@sdcorejs/angular/i18n';
import { SdConfirmService } from '@sdcorejs/angular/services/confirm';
import { SdNotifyService } from '@sdcorejs/angular/services/notify';
import { SdViewTabs } from './view-tabs.component';
import type {
  SdViewTab,
  SdViewTabCount,
  SdViewTabCountFn,
  SdViewTabShareScope,
  SdViewTabStore,
  SdViewTabStoreErrorEvent,
  SdViewTabsAppearance,
  SdViewTabsDensity,
} from './view-tabs.model';

// Spec-only helpers of sd-view-tabs: nothing in the library imports this file.

export interface Order {
  status: string;
  carrier: string;
}

export const status = (value: string): SdQuery<Order> => ({ filters: [{ field: 'status', operator: 'EQUAL', data: value }] });

/** Three system views of a fictional order queue. */
export const SYSTEM_VIEWS: readonly SdViewTab<Order>[] = [
  // @i18n-ignore test fixture: the specs read the default Vietnamese labels
  { id: 'pending', label: 'Chờ xử lý', query: status('pending'), scope: 'system', default: true },
  // @i18n-ignore
  { id: 'shipping', label: 'Đang giao', query: status('shipping'), scope: 'system' },
  // @i18n-ignore
  { id: 'done', label: 'Hoàn tất', query: status('done'), scope: 'system' },
];

export const personal = (
  id: string,
  label: string,
  query: SdQuery<Order> = status('pending'),
  extra: Partial<SdViewTab<Order>> = {}
): SdViewTab<Order> => ({
  id,
  label,
  query,
  scope: 'personal',
  ...extra,
});

/** In-memory store with spies; `list` resolves `initial` unless replaced. */
export function memoryStore(initial: readonly SdViewTab<Order>[] = []): SdViewTabStore<Order> & {
  views: SdViewTab<Order>[];
  list: jasmine.Spy;
  save: jasmine.Spy;
  remove: jasmine.Spy;
} {
  const store = {
    views: [...initial],
    list: jasmine.createSpy('list'),
    save: jasmine.createSpy('save'),
    remove: jasmine.createSpy('remove'),
  };
  store.list.and.callFake(async () => [...store.views]);
  store.save.and.callFake(async (_key: string, view: SdViewTab<Order>) => {
    const index = store.views.findIndex(item => item.id === view.id);
    if (index >= 0) store.views[index] = view;
    else store.views.push(view);
    return view;
  });
  store.remove.and.callFake(async (_key: string, id: string) => {
    store.views = store.views.filter(item => item.id !== id);
  });
  return store;
}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdViewTabs],
  template: `<div [style.width.px]="width()">
    <sd-view-tabs
      autoId="orders"
      ariaLabel="Order views"
      [views]="views()"
      [(selectedId)]="selectedId"
      [current]="current()"
      [counts]="counts()"
      [count]="count()"
      [store]="store()"
      [storeKey]="storeKey()"
      [shareScopes]="shareScopes()"
      [maxVisible]="maxVisible()"
      [appearance]="appearance()"
      [density]="density()"
      [controls]="controls()"
      (sdChange)="changes.push($event)"
      (sdSaved)="saved.push($event)"
      (sdRemoved)="removed.push($event)"
      (sdStoreError)="errors.push($event)"></sd-view-tabs>
    <div id="orders-table"></div>
  </div>`,
})
export class ViewTabsHost {
  readonly width = signal(2400);
  readonly views = signal<readonly SdViewTab<Order>[]>(SYSTEM_VIEWS);
  readonly selectedId = signal<string | null>(null);
  readonly current = signal<SdQuery<Order> | null>(null);
  readonly counts = signal<Readonly<Record<string, SdViewTabCount>> | undefined>(undefined);
  readonly count = signal<SdViewTabCountFn<Order> | undefined>(undefined);
  readonly store = signal<SdViewTabStore<Order> | undefined>(undefined);
  readonly storeKey = signal<string | undefined>(undefined);
  readonly shareScopes = signal<readonly SdViewTabShareScope[]>([]);
  readonly maxVisible = signal(6);
  readonly appearance = signal<SdViewTabsAppearance>('underline');
  readonly density = signal<SdViewTabsDensity>('default');
  readonly controls = signal<string | undefined>(undefined);
  readonly changes: SdViewTab<Order>[] = [];
  readonly saved: SdViewTab<Order>[] = [];
  readonly removed: string[] = [];
  readonly errors: SdViewTabStoreErrorEvent[] = [];
  readonly tabs = viewChild.required(SdViewTabs<Order>);
}

export interface ViewTabsTest {
  readonly fixture: ComponentFixture<ViewTabsHost>;
  readonly host: ViewTabsHost;
  readonly confirm: jasmine.SpyObj<SdConfirmService>;
  readonly notify: jasmine.SpyObj<SdNotifyService>;
  /** Change detection, then every pending promise and timer of the zone. */
  stable(): Promise<void>;
  root(): HTMLElement;
  /** Tabs in the tablist, in order. */
  tabs(): HTMLElement[];
  tab(id: string): HTMLElement;
  ids(): (string | null)[];
  selected(): string | null;
  by(autoIdSuffix: string): HTMLElement | null;
}

/** TestBed with spies for confirm (accepts) and notify. */
export function configureViewTabs(): { confirm: jasmine.SpyObj<SdConfirmService>; notify: jasmine.SpyObj<SdNotifyService> } {
  const confirm = jasmine.createSpyObj<SdConfirmService>('SdConfirmService', ['confirm']);
  confirm.confirm.and.resolveTo(true);
  const notify = jasmine.createSpyObj<SdNotifyService>('SdNotifyService', ['success', 'error', 'info', 'warning']);
  TestBed.configureTestingModule({
    imports: [ViewTabsHost],
    providers: [
      provideNoopAnimations(),
      // why: same catalog as the global test setup, so a run limited to these specs (--include) has it too; a fakeAsync
      // spec cannot wait for the lazily loaded one.
      { provide: SD_I18N_PRELOADED, useValue: I18N_MESSAGES },
      { provide: SdConfirmService, useValue: confirm },
      { provide: SdNotifyService, useValue: notify },
    ],
  });
  return { confirm, notify };
}

/** `configureViewTabs()` and a host; `setup` runs on the host before the first change detection. */
export async function createViewTabs(setup: (host: ViewTabsHost) => void = () => undefined): Promise<ViewTabsTest> {
  const { confirm, notify } = configureViewTabs();
  const fixture = TestBed.createComponent(ViewTabsHost);
  setup(fixture.componentInstance);
  const root = (): HTMLElement => fixture.nativeElement.querySelector('.sd-view-tabs') as HTMLElement;
  const tabs = (): HTMLElement[] => Array.from(root().querySelectorAll<HTMLElement>('[role="tablist"] > [role="tab"]'));
  const test: ViewTabsTest = {
    fixture,
    host: fixture.componentInstance,
    confirm,
    notify,
    async stable() {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    },
    root,
    tabs,
    tab: id => {
      const element = tabs().find(item => item.getAttribute('data-view-id') === id);
      if (!element) throw new Error(`no tab ${id}`);
      return element;
    },
    ids: () => tabs().map(item => item.getAttribute('data-view-id')),
    selected: () =>
      tabs()
        .find(item => item.getAttribute('aria-selected') === 'true')
        ?.getAttribute('data-view-id') ?? null,
    by: suffix => document.querySelector<HTMLElement>(`[data-autoid="components-view-tabs-orders-${suffix}"]`),
  };
  await test.stable();
  return test;
}

export function key(target: HTMLElement, name: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}
