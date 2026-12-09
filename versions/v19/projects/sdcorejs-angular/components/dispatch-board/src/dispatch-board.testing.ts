import { flushMicrotasks, type ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { SdScheduler, type SdSchedulerEvent, type SdSchedulerResource } from '@sdcorejs/angular/components/scheduler';
import { SdConfirmService } from '@sdcorejs/angular/services/confirm';
import { configureScheduleTesting, createWith, q, qa, text } from '../../../testing/schedule-testing';
import { SdDispatchBoard } from './dispatch-board.component';
import type {
  SdDispatchAssignError,
  SdDispatchAssigned,
  SdDispatchJob,
  SdDispatchLoadError,
  SdDispatchOption,
  SdDispatchSelect,
  SdDispatchUnassigned,
} from './dispatch-board.model';

// Fixtures of the sd-dispatch-board specs: fictional vehicles and orders on Monday 09/11/2026. Spec-only.

export interface Cargo {
  readonly weight: number;
}

export interface Truck {
  readonly payload: number;
}

export type Board = SdDispatchBoard<Cargo, Cargo, Truck>;
export type Option = SdDispatchOption<Cargo, Cargo, Truck>;
export type Job = SdDispatchJob<Cargo>;

export function trucks(): SdSchedulerResource<Truck>[] {
  return [
    // @i18n-ignore: spec fixture data, not shown to users
    { id: 'truck-a', title: 'Xe A-01', description: '2,5 tấn', icon: 'local_shipping', data: { payload: 2.5 } },
    // @i18n-ignore: spec fixture data, not shown to users
    { id: 'truck-b', title: 'Xe B-02', description: '1 tấn', icon: 'local_shipping', data: { payload: 1 } },
    // @i18n-ignore: spec fixture data, not shown to users
    { id: 'truck-c', title: 'Xe C-03', description: '5 tấn', icon: 'local_shipping', data: { payload: 5 } },
  ];
}

export function trips(): SdSchedulerEvent<Cargo>[] {
  return [
    {
      id: 'trip-1',
      // @i18n-ignore: spec fixture data, not shown to users
      title: 'Chuyến 1',
      resourceId: 'truck-a',
      start: '2026/11/09 08:00:00',
      end: '2026/11/09 09:00:00',
      data: { weight: 1 },
    },
    {
      id: 'trip-2',
      // @i18n-ignore: spec fixture data, not shown to users
      title: 'Chuyến 2',
      resourceId: 'truck-a',
      start: '2026/11/09 13:00:00',
      end: '2026/11/09 14:00:00',
      data: { weight: 0.8 },
    },
  ];
}

export function orders(count = 4): Job[] {
  const jobs: Job[] = [
    {
      id: 'job-1',
      // @i18n-ignore: spec fixture data, not shown to users
      title: 'Đơn 101',
      // @i18n-ignore: spec fixture data, not shown to users
      description: 'Kho Bắc · 1,2 tấn',
      duration: 90,
      // @i18n-ignore: spec fixture data, not shown to users
      badges: [{ label: 'Gấp', color: 'error' }],
      data: { weight: 1.2 },
    },
    // @i18n-ignore: spec fixture data, not shown to users
    { id: 'job-2', title: 'Đơn 102', description: 'Kho Nam · 0,4 tấn', duration: 60, data: { weight: 0.4 } },
    // @i18n-ignore: spec fixture data, not shown to users
    { id: 'job-3', title: 'Đơn 103', description: 'Kho Tây · 0,6 tấn', locked: true, data: { weight: 0.6 } },
    // @i18n-ignore: spec fixture data, not shown to users
    { id: 'job-4', title: 'Đơn 104', description: 'Kho Đông · 2 tấn', duration: 30, data: { weight: 2 } },
  ];
  for (let index = jobs.length; index < count; index++) {
    // @i18n-ignore: spec fixture data, not shown to users
    jobs.push({ id: `job-${index + 1}`, title: `Đơn ${101 + index}`, description: `Kho ${index % 3} · 0,5 tấn`, data: { weight: 0.5 } });
  }
  return jobs.slice(0, count);
}

/** Load in tonnes: the weight of the trips on screen over the payload. */
export function tonnes(
  resource: SdSchedulerResource<Truck>,
  events: readonly SdSchedulerEvent<Cargo>[]
): { used: number; max: number; unit: string } {
  // @i18n-ignore: spec fixture data, not shown to users
  return { used: events.reduce((sum, event) => sum + (event.data?.weight ?? 0), 0), max: resource.data?.payload ?? 1, unit: 'tấn' };
}

export function baseOption(overrides: Partial<Option> = {}): Option {
  return {
    dataSource: { onLoad: () => trips() },
    onAssign: () => true,
    ...overrides,
  };
}

export interface Rendered {
  readonly fixture: ComponentFixture<Board>;
  readonly board: Board;
  readonly host: HTMLElement;
  readonly scheduler: SdScheduler<Cargo, Truck>;
  readonly confirm: jasmine.SpyObj<Pick<SdConfirmService, 'confirm'>>;
  readonly selects: SdDispatchSelect<Cargo, Cargo>[];
  readonly placements: (Job | null)[];
  readonly assigned: SdDispatchAssigned<Cargo>[];
  readonly assignErrors: SdDispatchAssignError<Cargo>[];
  readonly unassigned: SdDispatchUnassigned<Cargo, Cargo>[];
  readonly loadErrors: SdDispatchLoadError[];
  /** Change detection, then pending microtasks, then change detection again. */
  settle(): void;
}

/** Renders `<sd-dispatch-board>` on Monday 09/11/2026 at 1200 × 640; call inside `fakeAsync`. */
export function renderBoard(inputs: Record<string, unknown> = {}, size = { width: 1200, height: 640 }): Rendered {
  const confirm = jasmine.createSpyObj<Pick<SdConfirmService, 'confirm'>>('SdConfirmService', ['confirm']);
  confirm.confirm.and.returnValue(Promise.resolve(undefined));
  configureScheduleTesting({ providers: [{ provide: SdConfirmService, useValue: confirm }] });
  const fixture = createWith(SdDispatchBoard<Cargo, Cargo, Truck>, {
    option: baseOption(),
    resources: trucks(),
    queue: orders(),
    date: '2026/11/09',
    autoId: 'test',
    ...inputs,
  });
  const host = fixture.nativeElement as HTMLElement;
  host.style.display = 'block';
  // why: `:host` has `max-width: 100%`; the Karma window is narrower than the board, which would make it compact.
  host.style.maxWidth = 'none';
  host.style.width = `${size.width}px`;
  host.style.height = `${size.height}px`;
  const board = fixture.componentInstance;
  const selects: SdDispatchSelect<Cargo, Cargo>[] = [];
  const placements: (Job | null)[] = [];
  const assigned: SdDispatchAssigned<Cargo>[] = [];
  const assignErrors: SdDispatchAssignError<Cargo>[] = [];
  const unassigned: SdDispatchUnassigned<Cargo, Cargo>[] = [];
  const loadErrors: SdDispatchLoadError[] = [];
  board.sdSelect.subscribe(value => selects.push(value));
  board.sdPlacementChange.subscribe(value => placements.push(value));
  board.sdAssigned.subscribe(value => assigned.push(value));
  board.sdAssignError.subscribe(value => assignErrors.push(value));
  board.sdUnassigned.subscribe(value => unassigned.push(value));
  board.sdLoadError.subscribe(value => loadErrors.push(value));
  const settle = (): void => {
    fixture.detectChanges();
    flushMicrotasks();
    fixture.detectChanges();
    flushMicrotasks();
    fixture.detectChanges();
  };
  settle();
  const scheduler = fixture.debugElement.query(By.directive(SdScheduler)).componentInstance as SdScheduler<Cargo, Truck>;
  return { fixture, board, host, scheduler, confirm, selects, placements, assigned, assignErrors, unassigned, loadErrors, settle };
}

/** The text of an element without the ligature names of its icons. */
export function label(element: Element | null): string {
  if (!element) return '';
  const clone = element.cloneNode(true) as Element;
  clone.querySelectorAll('sd-icon').forEach(icon => icon.remove());
  return text(clone);
}

export const card = (host: HTMLElement, id: string): HTMLElement | null => q(host, `[data-job-id="${encodeURIComponent(id)}"]`);
export const main = (host: HTMLElement, id: string): HTMLButtonElement | null =>
  q<HTMLButtonElement>(host, `[data-dispatch-job-main="${encodeURIComponent(id)}"]`);
export const menuButton = (host: HTMLElement, id: string): HTMLButtonElement | null =>
  q<HTMLButtonElement>(host, `[data-dispatch-menu="${encodeURIComponent(id)}"]`);
export const jobIds = (host: HTMLElement): string[] =>
  qa(host, '[data-job-id]').map(element => decodeURIComponent(element.getAttribute('data-job-id')!));
/** The live region; `text` folds the trailing no-break space of a repeated message. */
export const status = (host: HTMLElement): string => text(q(host, '[data-dispatch-status]'));
export const banner = (host: HTMLElement): HTMLElement | null => q(host, '[data-dispatch-banner]');
/** Every element a screen reader reads on change: `aria-live` regions and the implicit ones of `status` / `alert`. */
export const liveRegions = (host: HTMLElement): HTMLElement[] =>
  Array.from(host.querySelectorAll<HTMLElement>('[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"]'));
export const failure = (host: HTMLElement): HTMLElement | null => q(host, '[data-dispatch-failure]');
export const resourceCell = (host: HTMLElement, id: string): HTMLElement | null => q(host, `[data-dispatch-resource="${id}"]`);

/** Calls the scheduler's create the way a click on an empty slot does (`creatable`, then `onCreate`). */
export function createOn(
  rendered: Rendered,
  resourceId: string,
  start: string,
  end: string,
  allDay = false
): { allowed: boolean; result: Promise<unknown> | null; signal: AbortController } {
  const create = rendered.scheduler.option().create!;
  const resource = trucks().find(candidate => candidate.id === resourceId)!;
  const context = { resourceId, start, end, allDay, resource };
  const creatable = create.creatable;
  const allowed = typeof creatable === 'function' ? creatable(context) : creatable !== false;
  const controller = new AbortController();
  if (!allowed) return { allowed, result: null, signal: controller };
  const result = Promise.resolve(create.onCreate({ ...context, signal: controller.signal }));
  return { allowed, result, signal: controller };
}
