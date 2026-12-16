import { TestBed } from '@angular/core/testing';
import { SdStorageService } from '@sdcorejs/angular/services';
import { BehaviorSubject } from 'rxjs';
import { sdTableHasCustomSetup } from '../config-custom.util';
import { SdTableExternalFilter, TableFilterConfiguration } from './table-filter.model';
import { SdTableFilterService } from './table-filter.service';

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
    const args = { id: 'orders', columns: [], externalFilters: [], filterDefs: [] };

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
    const subject = new BehaviorSubject({ inlineExternal: {} });
    const first = {
      get: () => ({ inlineExternal: {} }),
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

    expect(() => service.register(undefined, { id: 'partial', columns: [], externalFilters: [], filterDefs: [] })).toThrow();
    expect(first.destroy).toHaveBeenCalledTimes(1);
  });
});

describe('SdTableFilterService value.default()', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('returns what remove() stores, without writing it', () => {
    TestBed.configureTestingModule({ providers: [SdTableFilterService] });
    const service = TestBed.inject(SdTableFilterService);
    const register = service.register(undefined, {
      id: `default-${Math.random()}`,
      columns: [
        { field: 'code', title: 'Code', type: 'string', filter: { default: 'DH', operator: { enable: true, default: 'EQUAL' } } },
      ] as never,
      externalFilters: [{ field: 'period', title: 'Period', type: 'daterange', default: { from: '2026/10/01' } }],
      filterDefs: [],
      quickSearch: {
        filters: [
          {
            field: 'tenant',
            title: 'Tenant',
            type: 'values',
            default: 'north',
            option: { items: [], valueField: 'id', displayField: 'name' },
          },
        ],
      },
    });
    register.value.set({ columnFilter: { code: 'X' } });

    const defaults = register.value.default!();
    expect(defaults).toEqual({
      columnFilter: { code: 'DH' },
      externalFilter: { period: { from: '2026/10/01', to: undefined } },
      columnOperator: { code: 'EQUAL' },
      quickSearch: { term: '', filters: { tenant: 'north' } },
    });
    expect(register.value.get().columnFilter).toEqual({ code: 'X' });

    defaults.columnOperator!['code'] = 'CONTAIN';
    expect(register.value.default!().columnOperator).toEqual({ code: 'EQUAL' });
  });
});

// The filter mode the user picks in the settings modal is stored with the inline external filters.
describe('SdTableFilterService configuration.mode', () => {
  let key: string;

  const register = (force = false) =>
    TestBed.inject(SdTableFilterService).register({ key } as never, {
      id: key,
      columns: [{ field: 'code', title: 'Code', type: 'string' }] as never,
      externalFilters: [
        { field: 'status', title: 'Status', type: 'string' },
        { field: 'note', title: 'Note', type: 'string', hidden: true },
      ],
      filterDefs: [],
      force,
    });

  beforeEach(() => {
    key = `filter-mode-${Math.random().toString(36).slice(2)}`;
    TestBed.configureTestingModule({ providers: [SdTableFilterService] });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    localStorage.clear();
  });

  it('stores the mode, and keeps it when only the inline external filters change', () => {
    const configuration = register().configuration;
    expect(configuration.get().mode).toBeUndefined();
    configuration.set({ mode: 'query-bar' });
    expect(configuration.get()).toEqual({ inlineExternal: { status: true, note: false }, mode: 'query-bar' });
    configuration.set({ inlineExternal: { status: false, note: true } });
    expect(configuration.get()).toEqual({ inlineExternal: { status: false, note: true }, mode: 'query-bar' });
  });

  it('clears the mode on an explicit undefined and keeps the inline external filters', () => {
    const configuration = register().configuration;
    configuration.set({ inlineExternal: { status: false, note: true }, mode: 'default' });
    configuration.set({ mode: undefined });
    expect(configuration.get()).toEqual({ inlineExternal: { status: false, note: true } });
  });

  it('reads the stored mode back after a reload', () => {
    register().configuration.set({ mode: 'query-bar' });
    expect(register(true).configuration.get().mode).toBe('query-bar');
  });

  it('drops a stored mode it does not know when it reads the storage', () => {
    // why: set() đã bỏ giá trị lạ — ghi thẳng vào storage (bản cũ, sửa tay) để đi đúng nhánh đọc lại. `default` là một
    // phần identity của entry nên phải trùng với default mà service dùng.
    const raw = TestBed.inject(SdStorageService).create<unknown>(
      { prefix: 'GRID-FILTER-CONFIGURATION', key },
      { default: { inlineExternal: { status: true, note: false } } }
    );
    raw.set({ inlineExternal: { status: false, note: true }, mode: 'grid', shownByDefault: true });
    raw.destroy();
    expect(register().configuration.get()).toEqual({ inlineExternal: { status: false, note: true } });
  });

  it('removes the mode with the inline external filters', () => {
    const configuration = register().configuration;
    configuration.set({ inlineExternal: { status: false, note: true }, mode: 'query-bar' });
    configuration.remove();
    expect(configuration.get()).toEqual({ inlineExternal: { status: true, note: false } });
  });
});

// External filters used to start hidden unless `defaultShowing` was set, and every field was stored with that default.
describe('SdTableFilterService external filters shown by default', () => {
  type Field = Pick<SdTableExternalFilter, 'hidden' | 'defaultShowing' | 'required'>;
  let key: string;

  const toFilters = (fields: Record<string, Field>) =>
    Object.entries(fields).map(([field, option]) => ({ field, title: field, type: 'string', ...option })) as SdTableExternalFilter[];

  /** Registers the table as a page load does: `force` drops the cached register and reads the storage again. */
  const load = (fields: Record<string, Field>, stored = true) =>
    TestBed.inject(SdTableFilterService).register(stored ? ({ key } as never) : undefined, {
      id: key,
      columns: [],
      externalFilters: toFilters(fields),
      filterDefs: [],
      force: true,
    }).configuration;

  /** Writes what the previous version stored: its default is part of the storage key. */
  const storeLegacy = (fields: Record<string, Field>, configuration: TableFilterConfiguration) => {
    const previousDefault = Object.fromEntries(Object.entries(fields).map(([field, option]) => [field, !!option.defaultShowing]));
    const storage = TestBed.inject(SdStorageService).create<TableFilterConfiguration>(
      { prefix: 'GRID-FILTER-CONFIGURATION', key },
      { default: { inlineExternal: previousDefault } }
    );
    storage.set(configuration);
    storage.destroy();
  };

  const dot = (fields: Record<string, Field>, configuration: TableFilterConfiguration) =>
    sdTableHasCustomSetup({
      option: { columns: [], filter: { externalFilters: toFilters(fields) } } as never,
      configuration: undefined,
      inlineExternal: configuration.inlineExternal,
      filterMode: configuration.mode,
    });

  beforeEach(() => {
    key = `shown-by-default-${Math.random().toString(36).slice(2)}`;
    TestBed.configureTestingModule({ providers: [SdTableFilterService] });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('shows every field to a new user, except hidden: true and an explicit defaultShowing: false; hidden wins', () => {
    const fields = {
      plain: {},
      shown: { defaultShowing: true },
      hidden: { hidden: true },
      legacyHidden: { defaultShowing: false },
      hiddenWins: { hidden: true, defaultShowing: true },
      shownWins: { hidden: false, defaultShowing: false },
    };
    const expected = { plain: true, shown: true, hidden: false, legacyHidden: false, hiddenWins: false, shownWins: true };
    expect(load(fields).get()).toEqual({ inlineExternal: expected });
    expect(load(fields, false).get()).withContext('kept for the session').toEqual({ inlineExternal: expected });
  });

  it('shows the fields an older version stored as hidden by default, and keeps the shown ones and the mode', () => {
    const fields = { status: {}, note: {}, area: { hidden: true }, code: { hidden: true } };
    storeLegacy(fields, { inlineExternal: { status: false, note: true, area: true, code: false }, mode: 'query-bar' });
    const expected: TableFilterConfiguration = {
      inlineExternal: { status: true, note: true, area: true, code: false },
      mode: 'query-bar',
    };
    expect(load(fields).get()).toEqual(expected);
    expect(load(fields).get()).withContext('after a reload').toEqual(expected);
  });

  it('drops every stored hide, so no field is left without a way to show it, and keeps the declared default', () => {
    const fields = { status: { defaultShowing: true }, note: {}, area: { defaultShowing: false } };
    storeLegacy(fields, { inlineExternal: { status: false, note: false, area: false }, mode: 'query-bar' });
    expect(load(fields).get()).toEqual({ inlineExternal: { status: true, note: true, area: false }, mode: 'query-bar' });
  });

  it('drops a stored hide also when the default, and with it the storage key, did not change', () => {
    const fields = { status: { defaultShowing: true } };
    storeLegacy(fields, { inlineExternal: { status: false } });
    expect(load(fields).get()).toEqual({ inlineExternal: { status: true } });
    load(fields).set({ inlineExternal: { status: false } });
    expect(load(fields).get())
      .withContext('a hide made after the upgrade')
      .toEqual({ inlineExternal: { status: false } });
  });

  it('keeps a stored true only when the user turned it on: one that repeats the old default follows hidden', () => {
    const fields = { status: { defaultShowing: true, hidden: true }, note: { hidden: true } };
    storeLegacy(fields, { inlineExternal: { status: true, note: true } });
    expect(load(fields).get()).toEqual({ inlineExternal: { status: false, note: true } });
  });

  it('always shows a required field, over hidden and over a stored false', () => {
    const fields = { tenant: { required: true, hidden: true }, note: {} };
    expect(load(fields).get()).toEqual({ inlineExternal: { tenant: true, note: true } });
    load(fields).set({ inlineExternal: { tenant: false, note: false } });
    expect(load(fields).get()).toEqual({ inlineExternal: { tenant: true, note: false } });
  });

  it('looks for an older entry only when the table has a persistent key', () => {
    const create = spyOn(TestBed.inject(SdStorageService), 'create').and.callThrough();
    const configurations = () =>
      create.calls.allArgs().filter(([id]) => (id as { prefix?: string }).prefix === 'GRID-FILTER-CONFIGURATION').length;
    load({ status: {} }, false);
    expect(configurations()).withContext('no key').toBe(1);
    create.calls.reset();
    load({ status: {} });
    expect(configurations()).withContext('with a key').toBe(2);
  });

  it('leaves the settings dot off after the upgrade when the user had changed nothing', () => {
    const fields = { status: {}, note: {}, area: { hidden: true } };
    storeLegacy(fields, { inlineExternal: { status: false, note: false, area: false } });
    const configuration = load(fields).get();
    expect(configuration).toEqual({ inlineExternal: { status: true, note: true, area: false } });
    expect(dot(fields, configuration)).toBeFalse();
  });

  it('upgrades once: a hide, a mode and Restore defaults made afterwards all survive a reload', () => {
    const fields = { status: {}, note: {} };
    storeLegacy(fields, { inlineExternal: { status: false, note: true }, mode: 'query-bar' });
    load(fields).set({ inlineExternal: { status: true, note: false } });
    const hidden: TableFilterConfiguration = { inlineExternal: { status: true, note: false }, mode: 'query-bar' };
    expect(load(fields).get()).toEqual(hidden);
    expect(dot(fields, load(fields).get())).toBeTrue();

    load(fields).set({ mode: 'default' });
    expect(load(fields).get())
      .withContext('a write of the mode alone')
      .toEqual({ ...hidden, mode: 'default' });

    load(fields).remove();
    expect(load(fields).get())
      .withContext('the old entry is not read again')
      .toEqual({ inlineExternal: { status: true, note: true } });

    load(fields).set({ inlineExternal: { status: false, note: true } });
    expect(load(fields).get()).toEqual({ inlineExternal: { status: false, note: true } });
  });

  it('keeps the old entry for a rollback, but does not upgrade it again when the option changes', () => {
    const before = { status: {}, note: {} };
    storeLegacy(before, { inlineExternal: { status: false, note: true }, mode: 'query-bar' });
    load(before).remove();
    expect(load({ status: {}, note: { hidden: true } }).get()).toEqual({ inlineExternal: { status: true, note: false } });

    const old = TestBed.inject(SdStorageService).create<TableFilterConfiguration>(
      { prefix: 'GRID-FILTER-CONFIGURATION', key },
      { default: { inlineExternal: { status: false, note: false } } }
    );
    expect(old.get()).toEqual(jasmine.objectContaining({ inlineExternal: { status: false, note: true }, mode: 'query-bar' }));
    old.destroy();
  });

  it('starts from the defaults when a later option change leads back to the key of an upgraded entry', () => {
    const before = { status: { defaultShowing: true }, note: {} };
    storeLegacy(before, { inlineExternal: { status: false, note: false }, mode: 'query-bar' });
    expect(load(before).get()).toEqual({ inlineExternal: { status: true, note: true }, mode: 'query-bar' });

    const later = { status: {}, note: { hidden: true } };
    expect(load(later).get()).toEqual({ inlineExternal: { status: true, note: false } });
    load(later).set({ inlineExternal: { status: false, note: false } });
    expect(load(later).get())
      .withContext('a hide made now is kept')
      .toEqual({ inlineExternal: { status: false, note: false } });
  });

  it('does not hand the marker of the stored entry to readers and writers', () => {
    const configuration = load({ status: {} });
    const emitted: TableFilterConfiguration[] = [];
    const subscription = configuration.observer.subscribe(value => emitted.push(value));
    const returned = configuration.set({ inlineExternal: { status: false } });
    configuration.remove();
    subscription.unsubscribe();
    expect(returned).toEqual({ inlineExternal: { status: false } });
    expect(emitted).toEqual([
      { inlineExternal: { status: true } },
      { inlineExternal: { status: false } },
      { inlineExternal: { status: true } },
    ]);
  });
});
