import { TestBed } from '@angular/core/testing';
import { SdStorageService } from '@sdcorejs/angular/services';
import { BehaviorSubject } from 'rxjs';
import { SdTableOptionFilter, TableFilterConfiguration, TableFilterRegister } from './table-filter.model';
import { SdTableFilterService } from './table-filter.service';
import { SdTableSearchFilter } from './table-search.model';

describe('SdTableFilterService storage ownership', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('destroys replaced storage facades and every retained facade on injector destroy', () => {
    const handles: { destroy: jasmine.Spy; value: unknown }[] = [];
    const create = jasmine.createSpy('create').and.callFake((_key: unknown, option: { default: unknown }) => {
      const subject = new BehaviorSubject(option.default);
      const handle = {
        value: option.default,
        get: () => handle.value,
        set: (value: unknown) => {
          handle.value = value;
          subject.next(value);
        },
        setSilent: (value: unknown) => {
          handle.value = value;
        },
        has: () => true,
        remove: () => undefined,
        destroy: jasmine.createSpy('destroy'),
        subject,
        observer: subject.asObservable(),
      };
      handles.push(handle);
      return handle;
    });
    TestBed.configureTestingModule({
      providers: [SdTableFilterService, { provide: SdStorageService, useValue: { create } }],
    });
    const service = TestBed.inject(SdTableFilterService);
    const args = { id: 'orders', columns: [] };

    const first = service.register(undefined, args);
    expect(create).toHaveBeenCalledTimes(2);
    expect(first.value.set({ notReload: true }).notReload).toBeTrue();

    const replaced = service.register(undefined, { ...args, force: true });
    expect(replaced).not.toBe(first);
    expect(create).toHaveBeenCalledTimes(4);
    expect(handles[0].destroy).toHaveBeenCalledTimes(1);
    expect(handles[1].destroy).toHaveBeenCalledTimes(1);

    TestBed.resetTestingModule();
    expect(handles[2].destroy).toHaveBeenCalledTimes(1);
    expect(handles[3].destroy).toHaveBeenCalledTimes(1);
  });

  it('destroys a partially-created registration when the second storage facade cannot be created', () => {
    const subject = new BehaviorSubject({ visible: {} });
    const first = {
      get: () => ({ visible: {} }),
      set: () => undefined,
      setSilent: () => undefined,
      has: () => true,
      remove: () => undefined,
      destroy: jasmine.createSpy('destroy'),
      subject,
      observer: subject.asObservable(),
    };
    const create = jasmine.createSpy('create').and.returnValues(first, undefined);
    TestBed.configureTestingModule({
      providers: [SdTableFilterService, { provide: SdStorageService, useValue: { create } }],
    });
    const service = TestBed.inject(SdTableFilterService);

    expect(() => service.register(undefined, { id: 'partial', columns: [] })).toThrow();
    expect(first.destroy).toHaveBeenCalledTimes(1);
  });
});

describe('SdTableFilterService value.default()', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('returns what remove() stores, without writing it', () => {
    TestBed.configureTestingModule({ providers: [SdTableFilterService] });
    const service = TestBed.inject(SdTableFilterService);
    const register = service.register(
      {
        search: {
          filters: [
            { field: 'period', title: 'Period', type: 'daterange', default: { from: '2026/10/01' } },
            {
              field: 'tenant',
              title: 'Tenant',
              type: 'values',
              default: 'north',
              option: { items: [], valueField: 'id', displayField: 'name' },
            },
          ] as SdTableSearchFilter[],
        },
      },
      {
        id: `default-${Math.random()}`,
        columns: [
          { field: 'code', title: 'Code', type: 'string', filter: { default: 'DH', operator: { enable: true, default: 'EQUAL' } } },
        ] as never,
      }
    );
    register.value.set({ columnFilter: { code: 'X' } });

    const defaults = register.value.default!();
    expect(defaults).toEqual({
      columnFilter: { code: 'DH' },
      columnOperator: { code: 'EQUAL' },
      search: { term: '', filters: { period: { from: '2026/10/01', to: undefined }, tenant: 'north' } },
    });
    expect(register.value.get().columnFilter).toEqual({ code: 'X' });

    defaults.columnOperator!['code'] = 'CONTAIN';
    expect(register.value.default!().columnOperator).toEqual({ code: 'EQUAL' });
  });
});

// What the user picks in the settings modal, stored by `filter.key`.
describe('SdTableFilterService configuration', () => {
  type Field = Pick<SdTableSearchFilter, 'invisible' | 'required' | 'hidden'>;
  let key: string;

  /** Opens the table as a page load does: `force` drops the cached register and reads the storage again. */
  const load = (fields: Record<string, Field>, stored = true): TableFilterRegister['configuration'] =>
    TestBed.inject(SdTableFilterService).register(
      {
        ...(stored ? { key } : {}),
        search: {
          filters: Object.entries(fields).map(
            ([field, option]) => ({ field, title: field, type: 'string', ...option }) as SdTableSearchFilter
          ),
        },
      },
      { id: key, columns: [], force: true }
    ).configuration;

  beforeEach(() => {
    key = `configuration-${Math.random().toString(36).slice(2)}`;
    TestBed.configureTestingModule({ providers: [SdTableFilterService] });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('shows every filter to a new user except invisible ones; a required filter is always on', () => {
    const fields = { plain: {}, off: { invisible: true }, tenant: { required: true, invisible: true }, owned: { hidden: true } };
    const visible = { plain: true, off: false, tenant: true, owned: true };
    expect(load(fields).get()).toEqual({ visible });
    expect(load(fields, false).get()).withContext('kept for the session').toEqual({ visible });
    load(fields).set({ visible: { plain: false, off: true, tenant: false, owned: true } });
    expect(load(fields).get()).toEqual({ visible: { plain: false, off: true, tenant: true, owned: true } });
  });

  it('stores the mode and the visible filters apart: writing one keeps the other', () => {
    const fields = { status: {}, note: { invisible: true } };
    load(fields).set({ mode: 'query-bar' });
    expect(load(fields).get()).toEqual({ visible: { status: true, note: false }, mode: 'query-bar' });
    load(fields).set({ visible: { status: false, note: true } });
    expect(load(fields).get()).toEqual({ visible: { status: false, note: true }, mode: 'query-bar' });
    load(fields).set({ mode: undefined });
    expect(load(fields).get()).toEqual({ visible: { status: false, note: true } });
  });

  it('removes both with remove()', () => {
    const configuration = load({ status: {} });
    configuration.set({ visible: { status: false }, mode: 'query-bar' });
    configuration.remove();
    expect(configuration.get()).toEqual({ visible: { status: true } });
    expect(load({ status: {} }).get()).toEqual({ visible: { status: true } });
  });

  it('keeps the choices when the option adds a filter, and follows the option for what the user did not choose', () => {
    load({ status: {}, note: {} }).set({ visible: { status: false, note: true } });
    expect(load({ status: {}, note: { invisible: true }, area: {}, code: { invisible: true } }).get()).toEqual({
      visible: { status: false, note: false, area: true, code: false },
    });
  });

  it('ignores a stored mode it does not know', () => {
    const configuration = load({ status: {} });
    configuration.set({ mode: 'grid' as never });
    expect(configuration.get()).toEqual({ visible: { status: true } });
  });

  it('tells observers what get() returns', () => {
    const configuration = load({ status: {} });
    const emitted: TableFilterConfiguration[] = [];
    const subscription = configuration.observer.subscribe(value => emitted.push(value));
    expect(configuration.set({ visible: { status: false } })).toEqual({ visible: { status: false } });
    configuration.remove();
    subscription.unsubscribe();
    expect(emitted).toEqual([{ visible: { status: true } }, { visible: { status: false } }, { visible: { status: true } }]);
  });
});

describe('SdTableFilterService value', () => {
  let key: string;
  const columns = [{ field: 'code', title: 'Code', type: 'string', filter: { default: 'DH' } }] as never;
  const filters = [
    { field: 'status', title: 'Status', type: 'string', default: 'new' },
    { field: 'period', title: 'Period', type: 'daterange' },
  ] as SdTableSearchFilter[];
  const load = (filter: SdTableOptionFilter = {}) =>
    TestBed.inject(SdTableFilterService).register(
      { key, cacheable: true, search: { filters }, ...filter },
      { id: key, columns, force: true }
    ).value;

  beforeEach(() => {
    key = `value-${Math.random().toString(36).slice(2)}`;
    TestBed.configureTestingModule({ providers: [SdTableFilterService] });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('restores the keyword, the filters and the columns; a cleared value stays cleared over a default', () => {
    load().set({
      search: { term: 'abc', filters: { status: null, period: { from: '2026/01/01', to: null } } },
      columnFilter: { code: null },
    });
    const value = load().get();
    expect(value.search).toEqual({ term: 'abc', filters: { status: null, period: { from: '2026/01/01', to: null } } });
    expect(value.columnFilter).toEqual({ code: null });
  });

  it('keeps the parts it is not given, the keyword and the filters apart', () => {
    const value = load();
    value.set({ search: { term: 'abc', filters: { status: 'x' } } });
    value.set({ columnFilter: { code: 'A' }, notReload: true });
    expect(value.get()).toEqual(
      jasmine.objectContaining({ search: { term: 'abc', filters: { status: 'x' } }, columnFilter: { code: 'A' } })
    );
    value.set({ search: { term: '' } as never });
    expect(value.get().search).toEqual({ term: '', filters: { status: 'x' } });
  });

  it('says whether something filters', () => {
    const value = load();
    const filtered = (search: Record<string, unknown>, term = '', columnFilter = {}) => {
      value.set({ search: { term, filters: search }, columnFilter });
      return value.get().filtered;
    };
    expect(filtered({ status: null, period: { from: null, to: null } }, '  ')).toBeFalse();
    expect(filtered({ status: 0 })).toBeTrue();
    expect(filtered({ period: { from: null, to: '2026/01/01' } })).toBeTrue();
    expect(filtered({}, 'abc')).toBeTrue();
    expect(filtered({}, '', { code: 'A' })).toBeTrue();
  });

  it('has no search for a table without one, or with filters off', () => {
    expect('search' in load({ search: undefined }).get()).toBeFalse();
    expect('search' in load({ disabled: true }).get()).toBeFalse();
  });
});
