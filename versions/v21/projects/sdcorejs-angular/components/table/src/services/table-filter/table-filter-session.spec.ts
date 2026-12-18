import { signal, type Signal, type WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SdDateTimeService } from '@sdcorejs/angular/services/date-time';
import { SdTableColumn } from '../../models/table-column.model';
import { tableSavedFiltersStorageKey, type TableSavedFilter } from '../table-saved-filters/table-saved-filters.util';
import { tableFilterState, type TableFilterState, type TableFilterView } from './table-filter-place.util';
import { SdTableFilterSession, type TableSearchField } from './table-filter-session';
import { V314_SAVED_KEY, V314_SAVED_RESULTS, V314_STORAGE_CASES, fromV314Table } from './table-filter-v314.testing';
import { v314SavedFiltersStorageKey } from './table-filter-v314.util';
import { SdTableOptionFilter, TableFilterRegister, TableFilterValue } from './table-filter.model';
import { SdTableFilterService } from './table-filter.service';
import { SdTableSearchFilter } from './table-search.model';

const column = (value: Record<string, unknown>): SdTableColumn => ({ type: 'string', title: value['field'], ...value }) as never;
const item = (value: Record<string, unknown>): SdTableSearchFilter => ({ type: 'string', title: value['field'], ...value }) as never;
const KIND = { type: 'values', field: 'kind', option: { items: [], valueField: 'id', displayField: 'name' } };

let nextTable = 0;

describe('SdTableFilterSession', () => {
  let filter: WritableSignal<SdTableOptionFilter | undefined>;
  let columns: WritableSignal<SdTableColumn[]>;
  /** Giao diện theo màn hình; `undefined`: theo `mode` của option và lựa chọn của người dùng, như trong bảng. */
  let screen: WritableSignal<'mobile' | undefined>;
  let hiddenColumns: WritableSignal<string[]>;
  let filterDefs: WritableSignal<ReadonlySet<string>>;
  let session: SdTableFilterSession;
  let register: TableFilterRegister;
  /** Mỗi lần ghi vào register; `read` là lần ghi làm bảng đọc dữ liệu. */
  let writes: { value: TableFilterState; read: boolean }[];
  let dropped: string[][];
  let calls: unknown[][];

  const called =
    (name: string) =>
    (value: unknown): void =>
      void calls.push([name, value]);
  const reads = (): number => writes.filter(write => write.read).length;
  const applied = (): TableFilterState => session.applied();
  const draft = (): TableFilterState => session.values;
  const flags = (): boolean[] => [session.active(), session.pending(), session.valid()];

  const create = (option: SdTableOptionFilter, at: { columns?: SdTableColumn[]; view?: 'mobile'; filterDefs?: string[] } = {}): void => {
    filter = signal<SdTableOptionFilter | undefined>(option);
    columns = signal(at.columns ?? [column({ field: 'name' }), column({ field: 'qty', type: 'number' })]);
    screen = signal(at.view);
    hiddenColumns = signal<string[]>([]);
    filterDefs = signal<ReadonlySet<string>>(new Set(at.filterDefs ?? []));
    writes = [];
    dropped = [];
    calls = [];
    const view = (): TableFilterView => screen() ?? session.configuration()?.mode ?? filter()?.mode ?? 'search-bar';
    session = TestBed.runInInjectionContext(
      () =>
        new SdTableFilterSession({
          filter,
          columns,
          view: view as Signal<TableFilterView>,
          shownColumn: (() => (field: string) => !hiddenColumns().includes(field)) as Signal<(field: string) => boolean>,
          filterDefs,
          dates: TestBed.inject(SdDateTimeService),
          onDropped: titles => dropped.push(titles),
        })
    );
    register = TestBed.inject(SdTableFilterService).register(option, { id: `orders-${++nextTable}`, columns: columns() });
    session.connect(register);
    session.restore();
    register.value.observer.subscribe(value => writes.push({ value: tableFilterState(value), read: !value.notReload }));
    TestBed.flushEffects();
    writes.length = 0;
  };
  /** Người dùng đổi xong một ô của Search bar. */
  const pick = (field: string, value: unknown, edit: 'select' | 'enter' | 'blur' = 'select'): void => {
    session.values.search.filters[field] = value;
    session.change(`search:${field}`, edit);
  };
  const pickColumn = (field: string, value: unknown, edit: 'select' | 'enter' | 'blur' = 'enter'): void => {
    session.values.columnFilter[field] = value;
    session.change(`column:${field}`, edit);
  };
  /** Người dùng đang gõ, chưa Enter cũng chưa rời ô. */
  const typing = (field: string, value: unknown): void => {
    session.values.search.filters[field] = value;
    session.touch();
  };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [SdTableFilterService] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    localStorage.clear();
    sessionStorage.clear();
  });

  describe('what is entered and what is applied', () => {
    it('keeps the objects templates and inputs hold, whatever writes the values', () => {
      create({ key: 'k', savedFilters: { key: 's' }, search: { filters: [item({ field: 'code' })] } });
      const { values } = session;
      const { search, columnFilter, columnOperator } = values;
      const { filters } = search;
      pick('code', 'A');
      session.set({ search: { filters: { code: 'B' } }, columnFilter: { name: 'x' } });
      register.value.set({ columnFilter: { name: 'y' } });
      session.clear();
      session.reset();
      expect(session.values).toBe(values);
      expect(values.search).toBe(search);
      expect(values.search.filters).toBe(filters);
      expect(values.columnFilter).toBe(columnFilter);
      expect(values.columnOperator).toBe(columnOperator);
    });

    it('keeps an object value whose content did not change', () => {
      create({ search: { filters: [item({ field: 'day', type: 'daterange' }), item({ field: 'code' })] } });
      pick('day', { from: '2026/10/01', to: '2026/10/02' });
      const range = draft().search.filters['day'];
      session.set({ search: { filters: { day: { from: '2026/10/01', to: '2026/10/02' }, code: 'A' } } });
      expect(draft().search.filters['day']).toBe(range);
      expect(draft().search.filters['code']).toBe('A');
    });

    it('never shares an object between the two', () => {
      create({ search: { filters: [item(KIND)] } });
      pick('kind', ['a']);
      (draft().search.filters['kind'] as string[]).push('b');
      expect(applied().search.filters['kind']).toEqual(['a']);
    });

    it('revision moves with every edit; rebuilt only when the values change without the user editing a box', () => {
      create({ search: { filters: [item({ field: 'code' })] } });
      const [revision, rebuilt] = [session.revision(), session.rebuilt()];
      typing('code', 'A');
      pick('code', 'AB');
      expect(session.revision()).toBeGreaterThan(revision);
      expect(session.rebuilt()).toBe(rebuilt);
      session.clear();
      expect(session.rebuilt()).toBeGreaterThan(rebuilt);
    });
  });

  describe("applyOn: 'commit' works as 3.14", () => {
    beforeEach(() => create({ search: { filters: [item({ field: 'code' }), item({ field: 'note' }), item(KIND)] } }));

    it('a chosen value and Enter read at once; leaving a box only stores', () => {
      pick('kind', 'a');
      expect(reads()).toBe(1);
      pick('code', 'A', 'enter');
      expect(reads()).toBe(2);
      pick('note', 'x', 'blur');
      expect(reads()).toBe(2);
      expect(applied().search.filters).toEqual(jasmine.objectContaining({ kind: 'a', code: 'A', note: 'x' }));
    });

    it('leaving a box with nothing new writes nothing, so a read that is waiting goes on', () => {
      pick('code', 'A', 'enter');
      writes.length = 0;
      pick('code', 'A', 'blur');
      pickColumn('name', undefined, 'blur');
      expect(writes).toEqual([]);
    });

    it('does not apply a term that was not confirmed, nor a box with an error', () => {
      session.typeTerm('minh');
      session.setErrors(new Set(['search:note']));
      typing('note', 'bad');
      pick('kind', 'a');
      expect(applied().search).toEqual({ term: '', filters: jasmine.objectContaining({ kind: 'a' }) as never });
      expect(applied().search.filters['note']).toBeUndefined();
      expect(draft().search.term).toBe('minh');
      expect(draft().search.filters['note']).toBe('bad');
      pick('note', 'bad', 'enter');
      expect(applied().search.filters['note']).toBeUndefined();
    });

    it('Enter in the keyword box applies the trimmed term; its ✕ clears it at once', () => {
      session.typeTerm('  minh ');
      session.submit();
      expect(applied().search.term).toBe('minh');
      expect(draft().search.term).toBe('minh');
      expect(reads()).toBe(1);
      session.clearTerm();
      expect(applied().search.term).toBe('');
      expect(reads()).toBe(2);
    });

    it('an operator of an empty column is stored; with a value, or for NULL, it filters', () => {
      session.changeOperator('name', 'EQUAL');
      expect([reads(), applied().columnOperator['name']]).toEqual([0, 'EQUAL']);
      pickColumn('name', 'x');
      session.changeOperator('name', 'CONTAIN');
      expect(reads()).toBe(2);
      pickColumn('name', undefined);
      session.changeOperator('name', 'NULL');
      expect(reads()).toBe(4);
      session.changeOperator('name', 'EQUAL');
      expect(reads()).withContext('leaves NULL').toBe(5);
    });

    it('both reloads write what is left, without reading themselves and without the unconfirmed term', () => {
      for (const byUser of [true, false]) {
        writes.length = 0;
        typing('code', `A${byUser}`);
        session.typeTerm('minh');
        session.flush(byUser);
        expect(writes.map(write => write.read)).toEqual([false]);
        expect(applied().search.filters['code']).toBe(`A${byUser}`);
        expect(applied().search.term).toBe('');
      }
    });
  });

  describe("applyOn: 'search' waits", () => {
    beforeEach(() => create({ applyOn: 'search', search: { filters: [item({ field: 'code' }), item({ field: 'note' }), item(KIND)] } }));

    it('nothing applies until Search, then everything does in one read', () => {
      session.typeTerm('minh');
      pick('kind', 'a');
      pick('code', 'A', 'blur');
      pickColumn('name', 'x', 'select');
      session.changeOperator('name', 'EQUAL');
      expect(writes).toEqual([]);
      expect(flags()).toEqual([true, true, true]);
      session.submit();
      expect(writes.length).toBe(1);
      expect(reads()).toBe(1);
      expect(applied()).toEqual({
        search: { term: 'minh', filters: jasmine.objectContaining({ kind: 'a', code: 'A' }) as never },
        columnFilter: jasmine.objectContaining({ name: 'x' }) as never,
        columnOperator: { name: 'EQUAL' },
      });
      expect(flags()).toEqual([true, false, true]);
    });

    it('Enter in any box is Search', () => {
      typing('note', 'x');
      pick('code', 'A', 'enter');
      expect(applied().search.filters).toEqual(jasmine.objectContaining({ note: 'x', code: 'A' }));
      pickColumn('name', 'y', 'enter');
      expect(applied().columnFilter['name']).toBe('y');
      expect(reads()).toBe(2);
    });

    it('a box with an error blocks Search, Enter and the Reload button; the applied values stay', () => {
      pick('kind', 'a');
      session.setErrors(new Set(['search:note']));
      expect(session.valid()).toBeFalse();
      session.submit();
      pick('code', 'A', 'enter');
      session.flush(true);
      expect(writes).toEqual([]);
      session.setErrors(new Set());
      session.flush(true);
      expect(writes.map(write => write.read)).toEqual([false]);
      expect(applied().search.filters).toEqual(jasmine.objectContaining({ kind: 'a', code: 'A' }));
    });

    it('the Reload button applies what is entered; reload() of the application does not', () => {
      session.typeTerm('minh');
      pick('kind', 'a');
      session.flush(false);
      expect(writes).toEqual([]);
      expect(session.pending()).toBeTrue();
      session.flush(true);
      expect(applied().search).toEqual({ term: 'minh', filters: jasmine.objectContaining({ kind: 'a' }) as never });
    });

    it('works at once on a table that has no row to hold the Search button', () => {
      create({ applyOn: 'search' });
      expect(session.row()).toBeFalse();
      expect(session.applyOn()).toBe('commit');
      pickColumn('name', 'x');
      expect(reads()).toBe(1);
    });

    it('works at once on a phone', () => {
      screen.set('mobile');
      expect(session.applyOn()).toBe('commit');
      expect(session.actions.saved()).toBeUndefined();
    });
  });

  describe('filtering, waiting, ready (R-012, R-013)', () => {
    const required = item({ ...KIND, field: 'tenant', required: true });

    it('is not filtering at defaults that are not empty; any other value is', () => {
      create(
        { search: { filters: [item({ field: 'code', default: 'DH' })] } },
        { columns: [column({ field: 'name', filter: { default: 'x' } })] }
      );
      expect(flags()).toEqual([false, false, true]);
      pickColumn('name', '');
      expect(session.active()).toBeTrue();
      pickColumn('name', 'x');
      expect(session.active()).toBeFalse();
      pick('code', '');
      expect(session.active()).toBeTrue();
    });

    it('counts an operator only when it has an effect', () => {
      const operator = { enable: true, list: ['CONTAIN', 'EQUAL', 'NULL'], default: 'CONTAIN' };
      create({ applyOn: 'search', search: {} }, { columns: [column({ field: 'name', filter: { operator } })] });
      session.changeOperator('name', 'EQUAL');
      expect([session.active(), session.pending()]).toEqual([false, false]);
      session.changeOperator('name', 'NULL');
      expect([session.active(), session.pending()]).toEqual([true, true]);
    });

    it('waiting ends when the value is the applied one again', () => {
      create({ applyOn: 'search', search: { filters: [item(KIND), item({ field: 'day', type: 'date' })] } });
      pick('kind', ['a']);
      pick('day', new Date(2026, 9, 1));
      session.submit();
      expect([session.active(), session.pending()]).toEqual([true, false]);
      pick('kind', ['a', 'b']);
      expect(session.pending()).toBeTrue();
      pick('kind', ['a']);
      pick('day', '2026/10/01');
      expect(session.pending()).toBeFalse();
      pick('kind', []);
      pick('day', null);
      expect([session.active(), session.pending()]).withContext('emptied, not applied yet').toEqual([true, true]);
    });

    it('a required filter waits but never counts as filtering, and an empty one blocks Search', () => {
      create({ applyOn: 'search', search: { filters: [required, item({ field: 'code' })] } });
      expect([...flags(), session.searchValid()]).toEqual([false, false, false, false]);
      pick('code', 'A', 'enter');
      expect(writes).toEqual([]);
      pick('tenant', 't1');
      expect([...flags(), session.searchValid()]).toEqual([true, true, true, false]);
      session.submit();
      expect(session.searchValid()).toBeTrue();
      pick('code', '');
      session.submit();
      expect(flags()).toEqual([false, false, true]);
    });

    it('a hidden required filter blocks reading too', () => {
      create({ search: { filters: [{ ...required, hidden: true } as SdTableSearchFilter] } });
      expect(session.searchValid()).toBeFalse();
      session.set({ search: { filters: { tenant: 't1' } } });
      expect(session.searchValid()).toBeTrue();
    });

    it('what the application owns is never filtering: hidden or disabled filters, hidden columns, filter.disabled', () => {
      create(
        { search: { filters: [item({ field: 'a', hidden: true }), item({ field: 'b', disabled: signal(true) })] } },
        { columns: [column({ field: 'c', hidden: true }), column({ field: 'd', filter: { disabled: true } })] }
      );
      session.set({ search: { filters: { a: 1, b: 1 } }, columnFilter: { c: 1, d: 1 } });
      expect(session.active()).toBeFalse();
      register.value.set({ search: { term: '', filters: { unknown: 1 } } });
      expect(session.active()).withContext('not declared').toBeFalse();
    });

    it('no keyword box: a term set by the application is not filtering, and Clear leaves it', () => {
      create({ search: { hideKeyword: true, filters: [item({ field: 'code' })] } });
      session.set({ search: { term: 'app' } });
      expect([session.active(), session.pending()]).toEqual([false, false]);
      session.clear();
      expect(applied().search.term).toBe('app');
    });

    it('filter.disabled: no filter at all', () => {
      create({ disabled: true, search: { filters: [required] } });
      expect([session.row(), session.keyword(), session.searchValid(), session.fields().length]).toEqual([false, false, true, 0]);
    });
  });

  describe('Clear (R-016)', () => {
    for (const applyOn of ['commit', 'search'] as const) {
      it(`${applyOn}: defaults for all but required and app-owned, one read, one onClearFilter`, () => {
        const onClearFilter = jasmine.createSpy('onClearFilter');
        create(
          {
            applyOn,
            onClearFilter,
            search: {
              filters: [
                item({ field: 'code', default: 'DH' }),
                item({ field: 'tenant', required: true }),
                item({ field: 'owner', hidden: true }),
              ],
            },
          },
          { columns: [column({ field: 'name', filter: { operator: { enable: true, list: ['CONTAIN', 'EQUAL'], default: 'CONTAIN' } } })] }
        );
        session.set({ search: { term: 'x', filters: { code: 'A', tenant: 't1', owner: 'me' } }, columnFilter: { name: 'n' } });
        session.changeOperator('name', 'EQUAL');
        typing('tenant', 't2');
        writes.length = 0;

        session.actions.clear();
        expect(writes.map(write => write.read)).toEqual([true]);
        expect(onClearFilter).toHaveBeenCalledTimes(1);
        const expected = {
          search: { term: '', filters: { code: 'DH', tenant: 't2', owner: 'me' } },
          columnFilter: { name: undefined },
          columnOperator: { name: 'CONTAIN' },
        };
        expect(applied() as unknown).toEqual(expected);
        expect(draft() as unknown).toEqual(expected);
        expect([session.active(), session.pending()]).toEqual([false, false]);
      });
    }

    it('an emptied required box gets the applied value back', () => {
      create({ applyOn: 'search', search: { filters: [item({ field: 'tenant', required: true })] } });
      pick('tenant', 't1');
      session.submit();
      typing('tenant', '');
      session.clear();
      expect(draft().search.filters['tenant']).toBe('t1');
      expect(applied().search.filters['tenant']).toBe('t1');
    });

    it('clearFilter() of the table: everything to its default, no onClearFilter', () => {
      const onClearFilter = jasmine.createSpy('onClearFilter');
      create({ onClearFilter, search: { filters: [item({ field: 'tenant', required: true, default: 't0' })] } });
      pick('tenant', 't1');
      writes.length = 0;
      session.reset();
      expect(writes.map(write => write.read)).toEqual([true]);
      expect(draft().search.filters['tenant']).toBe('t0');
      expect(onClearFilter).not.toHaveBeenCalled();
    });
  });

  describe('writes that do not come from the user', () => {
    beforeEach(() =>
      create({ applyOn: 'search', search: { filters: [item({ field: 'code' }), item({ field: 'note' }), item({ field: 'ward' })] } })
    );

    it('setFilter() replaces both sides for what it is given; columns left out are emptied', () => {
      session.typeTerm('minh');
      pick('code', 'A');
      pickColumn('name', 'x', 'select');
      session.set({ search: { filters: { note: 'n' } } });
      expect(draft()).toEqual({ search: { term: 'minh', filters: { note: 'n' } }, columnFilter: {}, columnOperator: {} });
      expect(applied().search).toEqual({ term: '', filters: { note: 'n' } });
      session.set({ columnFilter: { name: 'y' } });
      expect(applied().search.filters).withContext('search left out').toEqual({ note: 'n' });
      expect(draft().columnFilter).toEqual({ name: 'y' });
      expect(reads()).toBe(2);
    });

    it('filterRegister.value.set(): a field it changes wins, the others keep what the user entered', () => {
      pick('code', 'A');
      pick('note', 'typed');
      for (const notReload of [true, false]) {
        register.value.set({ search: { term: '', filters: { ...applied().search.filters, note: `app ${notReload}` } }, notReload });
        expect(draft().search.filters).toEqual(jasmine.objectContaining({ code: 'A', note: `app ${notReload}` }));
        expect(applied().search.filters['code']).toBeUndefined();
      }
    });

    it('a Signal default: the new value comes in by itself, calls no onChange and leaves the rest waiting', () => {
      const tenant = signal<string | undefined>('t1');
      const onChange = jasmine.createSpy('onChange');
      create({
        applyOn: 'search',
        search: { filters: [item({ field: 'tenant', default: tenant, onChange }), item({ field: 'code' })] },
      });
      expect(draft().search.filters['tenant']).toBe('t1');
      pick('code', 'A');
      tenant.set('t2');
      TestBed.flushEffects();
      expect(reads()).toBe(1);
      expect([draft().search.filters['tenant'], applied().search.filters['tenant']]).toEqual(['t2', 't2']);
      expect(draft().search.filters['code']).toBe('A');
      expect(applied().search.filters['code']).toBeUndefined();
      expect(session.active()).withContext('code only').toBeTrue();
      expect(onChange).not.toHaveBeenCalled();
    });

    it('an outside write does not swallow the callback of a box still being typed in', () => {
      create({ search: { filters: [item({ field: 'code', onChange: called('code') }), item({ field: 'note' })] } });
      typing('code', 'A');
      register.value.set({ search: { term: '', filters: { note: 'app' } } });
      pick('code', 'A', 'enter');
      expect(calls).toEqual([['code', 'A']]);
    });
  });

  describe('callbacks', () => {
    const filters = [item({ field: 'code', onChange: called('code') }), item({ field: 'ward', onChange: called('ward') }), item(KIND)];

    it('run when the user finished a change, before it is applied, and only when the value is new', () => {
      for (const applyOn of ['commit', 'search'] as const) {
        const seen: unknown[] = [];
        create({
          applyOn,
          search: { filters: [item({ field: 'code', onChange: () => seen.push(session.applied().search.filters['code']) }), item(KIND)] },
        });
        typing('code', 'A');
        expect(seen).toEqual([]);
        pick('code', 'A', 'blur');
        expect(seen).withContext(applyOn).toEqual([undefined]);
        pick('code', 'A', 'blur');
        pick('kind', 'a');
        expect(seen.length).toBe(1);
      }
    });

    it('columns: operatorChange, then onChange with the column and the live values', () => {
      const operatorChange = jasmine.createSpy('operatorChange');
      const onChange = jasmine.createSpy('onChange');
      const name = column({ field: 'name', filter: { onChange, operator: { enable: true, list: ['CONTAIN', 'EQUAL'] } } });
      create({ operatorChange }, { columns: [name] });
      session.changeOperator('name', 'EQUAL');
      expect(operatorChange).toHaveBeenCalledOnceWith(name, 'EQUAL');
      expect(onChange).not.toHaveBeenCalled();
      pickColumn('name', 'x');
      expect(onChange).toHaveBeenCalledOnceWith('x', name, session.values.columnFilter);
      expect(onChange.calls.mostRecent().args[2]).toBe(session.values.columnFilter);
      expect(operatorChange).toHaveBeenCalledTimes(1);
    });

    it('do not run for Clear, setFilter(), clearFilter(), the cache or a link', () => {
      create({ key: 'k', savedFilters: { key: 's' }, search: { filters } });
      session.set({ search: { filters: { code: 'A' } } });
      session.clear();
      session.reset();
      session.restore({ search: { term: '', filters: { code: 'B' } }, columnFilter: {}, columnOperator: {} });
      expect(calls).toEqual([]);
    });

    it('setFilter() inside onChange empties a dependent box, also one that was waiting', () => {
      for (const applyOn of ['commit', 'search'] as const) {
        create({
          applyOn,
          search: {
            filters: [
              item({
                field: 'city',
                onChange: (city: string) => session.set({ search: { filters: { ...session.values.search.filters, city, ward: null } } }),
              }),
              item({ field: 'ward' }),
            ],
          },
        });
        typing('ward', 'w1');
        pick('city', 'hn');
        expect(draft().search.filters).withContext(applyOn).toEqual({ city: 'hn', ward: null });
        expect(applied().search.filters).withContext(applyOn).toEqual({ city: 'hn', ward: null });
      }
    });

    it('setFilter() inside onChange keeps its read when the user leaves the box', () => {
      create({ search: { filters: [item({ field: 'code', onChange: () => session.set({ columnFilter: {} }) })] } });
      pickColumn('name', 'An');
      writes.length = 0;
      pick('code', 'A', 'blur');
      expect(applied().columnFilter['name']).toBeUndefined();
      expect(applied().search.filters['code']).toBe('A');
      expect(writes[writes.length - 1].read).toBeTrue();
    });

    it('setFilter() inside operatorChange keeps its read when the column is empty', () => {
      const name = column({ field: 'name', filter: { operator: { enable: true, list: ['CONTAIN', 'EQUAL'] } } });
      create({ operatorChange: () => session.set({ search: { term: 'An' } }), search: {} }, { columns: [name] });
      session.changeOperator('name', 'EQUAL');
      expect(applied().search.term).toBe('An');
      expect(applied().columnOperator['name']).toBe('EQUAL');
      expect(writes[writes.length - 1].read).toBeTrue();
    });

    it('a value the application sets inside onChange does not run the callback of that field, on every form', () => {
      const ward = jasmine.createSpy('ward');
      const city = (value: string): void => session.set({ search: { filters: { city: value, ward: null } } });
      const option: SdTableOptionFilter = {
        mode: 'query-bar',
        savedFilters: { key: 's' },
        search: { filters: [item({ field: 'city', onChange: city }), item({ field: 'ward', onChange: ward })] },
      };
      const at = (filters: Record<string, unknown>): TableFilterState => ({
        search: { term: '', filters },
        columnFilter: {},
        columnOperator: {},
      });
      create(option);
      session.set({ search: { filters: { city: 'hn', ward: 'w1' } } });
      session.replace(at({ city: 'dn', ward: 'w1' }));
      expect(applied().search.filters).toEqual({ city: 'dn', ward: null });
      expect(writes[writes.length - 1].read).toBeTrue();
      session.set({ search: { filters: { city: 'hn', ward: 'w1' } } });
      session.applySheet(at({ city: 'dn', ward: 'w1' }));
      expect(applied().search.filters).toEqual({ city: 'dn', ward: null });
      expect(ward).not.toHaveBeenCalled();
    });
  });

  describe('the query bar and the phone sheet hand over all values at once', () => {
    beforeEach(() => create({ mode: 'query-bar', search: { filters: [item({ field: 'code', onChange: called('code') }), item(KIND)] } }));
    const next = (filters: Record<string, unknown>, term = ''): TableFilterState => ({
      search: { term, filters },
      columnFilter: {},
      columnOperator: {},
    });

    it('commit: applies a change with one read and nothing when nothing changed', () => {
      session.replace(next({ code: 'A' }));
      expect(reads()).toBe(1);
      session.replace(next({ code: 'A' }));
      expect(writes.length).toBe(1);
      session.replace(next({ code: 'A' }, 'minh'));
      expect(applied().search.term).toBe('minh');
      expect(calls).toEqual([['code', 'A']]);
    });

    it('waits for the submit that follows', () => {
      session.replace(next({ code: 'A' }), { wait: true });
      session.replace(next({ code: 'A' }, 'minh'), { wait: true });
      expect(writes).toEqual([]);
      session.submit();
      expect(reads()).toBe(1);
      expect(applied().search).toEqual({ term: 'minh', filters: jasmine.objectContaining({ code: 'A' }) as never });
    });

    it('a term chip entered while a required filter was empty is applied with the next change', () => {
      create({ mode: 'query-bar', search: { filters: [item({ field: 'tenant', required: true })] } });
      session.replace(next({}, 'minh'), { wait: true });
      session.submit();
      expect(writes).toEqual([]);
      session.replace(next({ tenant: 't1' }, 'minh'));
      expect(applied().search).toEqual({ term: 'minh', filters: { tenant: 't1' } });
    });

    it('phone sheet: Apply writes the copy and always reads once, then runs the callbacks', () => {
      const seen: unknown[] = [];
      const onChange = (value: unknown): void => void seen.push([value, applied().search.filters['code']]);
      create({ applyOn: 'search', search: { filters: [item({ field: 'code', onChange }), item(KIND)] } }, { view: 'mobile' });
      session.applySheet(next({ code: 'A', kind: ['a'] }));
      expect(applied().search.filters).toEqual({ code: 'A', kind: ['a'] });
      expect(reads()).toBe(1);
      expect(seen).toEqual([['A', 'A']]);
      session.applySheet(next({ code: 'A', kind: ['a'] }));
      expect(reads()).toBe(2);
      expect(seen.length).toBe(1);
    });

    it('phone sheet: leaves the term being typed and what the application changed meanwhile', () => {
      const owner = item({ field: 'owner', disabled: true });
      create({ search: { filters: [item({ field: 'code' }), owner] } }, { view: 'mobile' });
      session.typeTerm('min');
      const copy = next({ code: 'A', owner: 'u1' }, 'min');
      session.set({ search: { filters: { owner: 'u2' } } });
      session.applySheet(copy);
      expect(applied().search).toEqual({ term: '', filters: { code: 'A', owner: 'u2' } });
      expect(draft().search.term).toBe('min');
    });
  });

  describe('saved filters (R-017)', () => {
    const filters = [
      item({ field: 'code', onChange: called('code') }),
      item({ field: 'day', type: 'date', defaultOperator: 'GREATER_OR_EQUAL' }),
      item({ field: 'tenant', required: true }),
      item({ field: 'owner', hidden: true }),
    ];
    const source = () => session.actions.saved()!;
    const record = (): TableSavedFilter => ({ id: '1', name: 'Mới', ...source().content() }) as TableSavedFilter;

    it('needs filter.savedFilters and is for the table only', () => {
      create({ search: { filters } });
      expect(session.actions.saved()).toBeUndefined();
      create({ savedFilters: { key: 'orders' }, search: { filters } });
      expect(source().storageKey).toBe(tableSavedFiltersStorageKey('orders'));
      expect(source().isRecord({ id: '1', name: 'x', value: '{}' })).toBeTrue();
      const before = source();
      filter.update(option => ({ ...option, applyOn: 'search' }));
      expect(source()).withContext('the menu does not read its list again').toBe(before);
    });

    for (const applyOn of ['commit', 'search'] as const) {
      it(`${applyOn}: saves what is entered and gives it back with one read, in both forms`, () => {
        create({ applyOn, savedFilters: { key: 'orders' }, search: { filters } });
        pick('tenant', 't1');
        pick('day', new Date(2026, 9, 1));
        pickColumn('name', 'x', 'select');
        session.typeTerm('minh');
        const saved = record();
        session.clear();
        register.configuration.set({ mode: 'query-bar' });
        TestBed.flushEffects();
        writes.length = 0;
        calls.length = 0;

        source().apply(saved);
        expect(writes.map(write => write.read)).toEqual([true]);
        expect(applied().search.term).toBe('minh');
        expect(applied().search.filters['day']).toEqual(new Date(2026, 9, 1));
        expect(applied().columnFilter['name']).toBe('x');
        expect(session.pending()).toBeFalse();
      });
    }

    it('keeps required and app-owned values, calls onChange of what changed', () => {
      create({ savedFilters: { key: 'orders' }, search: { filters } });
      pick('code', 'A');
      const saved = record();
      session.set({ search: { filters: { code: 'B', tenant: 't2', owner: 'me' } } });
      calls.length = 0;
      source().apply(saved);
      expect(applied().search.filters).toEqual(jasmine.objectContaining({ code: 'A', tenant: 't2', owner: 'me' }));
      expect(calls).toEqual([['code', 'A']]);
    });

    it('a broken record changes nothing', () => {
      create({ savedFilters: { key: 'orders' }, search: { filters } });
      pick('code', 'A');
      writes.length = 0;
      source().apply({ id: '1', name: 'x', value: 'not json' });
      expect(writes).toEqual([]);
      expect(draft().search.filters['code']).toBe('A');
    });

    it('drops what the form cannot show and names it once', () => {
      create({ mode: 'query-bar', savedFilters: { key: 'orders' }, queryBar: { exclude: ['code'] }, search: { filters } });
      const saved = { id: '1', name: 'x', value: JSON.stringify({ q: { t: '', f: { code: 'A' } }, c: { name: 'n' }, o: {} }) };
      source().apply(saved);
      expect(applied().search.filters['code']).toBeUndefined();
      expect(applied().columnFilter['name']).toBe('n');
      expect(dropped).toEqual([['code']]);
      expect(writes.length).toBe(1);
    });
  });

  describe('saved filters of 3.14', () => {
    const oldKey = v314SavedFiltersStorageKey(V314_SAVED_KEY);
    const newKey = tableSavedFiltersStorageKey(V314_SAVED_KEY);
    const table = fromV314Table(V314_STORAGE_CASES[0].table);
    const OLD = V314_SAVED_RESULTS.raw;
    const COUNT = Object.keys(V314_SAVED_RESULTS.applied).length;
    const open = (option: Partial<SdTableOptionFilter> = {}): void =>
      create({ savedFilters: { key: V314_SAVED_KEY }, search: table.search, ...option }, { columns: table.columns as SdTableColumn[] });
    const list = (): TableSavedFilter[] => JSON.parse(localStorage.getItem(newKey) ?? '[]');

    it('are copied once, from either form, and the old list stays', () => {
      for (const option of [{}, { mode: 'query-bar', queryBar: { exclude: table.columns.map(({ field }) => field) } }] as const) {
        localStorage.clear();
        localStorage.setItem(oldKey, OLD);
        open(option as Partial<SdTableOptionFilter>);
        expect(list().length).toBe(COUNT);
        expect(localStorage.getItem(oldKey)).toBe(OLD);
      }
      const [, ...rest] = list();
      localStorage.setItem(newKey, JSON.stringify(rest));
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [SdTableFilterService] });
      open();
      expect(list()).withContext('a deleted one does not come back').toEqual(rest);
    });

    it('an empty new list counts as a list; without savedFilters nothing is copied', () => {
      localStorage.setItem(oldKey, OLD);
      localStorage.setItem(newKey, '[]');
      open();
      expect(list()).toEqual([]);
      localStorage.removeItem(newKey);
      open({ savedFilters: undefined });
      expect(localStorage.getItem(newKey)).toBeNull();
    });
  });

  describe('nothing filters without being seen (R-025, INV-002)', () => {
    const filters = [item({ field: 'code' }), item({ field: 'extra', type: 'custom' }), item({ field: 'tenant', required: true })];

    it('changing the form drops what the new one cannot show, in one read, and names it once', () => {
      create({ search: { filters } });
      session.set({ search: { filters: { code: 'A', extra: 1, tenant: 't1' } }, columnFilter: { name: 'x' } });
      writes.length = 0;
      session.configure({ mode: 'query-bar' });
      expect(writes.map(write => write.read)).toEqual([true]);
      expect(applied().search.filters).toEqual({ code: 'A', extra: undefined, tenant: 't1' });
      expect(applied().columnFilter['name']).toBe('x');
      expect(dropped).toEqual([['extra']]);
      TestBed.flushEffects();
      expect(writes.length).withContext('once').toBe(1);
    });

    it('changing the form with nothing to drop writes and reads nothing', () => {
      create({ applyOn: 'search', search: { filters } });
      pick('code', 'A');
      session.configure({ mode: 'query-bar' });
      TestBed.flushEffects();
      expect(writes).toEqual([]);
      expect(dropped).toEqual([]);
      expect(draft().search.filters['code']).withContext('still waiting').toBe('A');
      expect(session.pending()).toBeTrue();
    });

    it('a dropped value that was only entered needs no read', () => {
      create({ applyOn: 'search', search: { filters } });
      pick('extra', 1);
      session.configure({ mode: 'query-bar' });
      expect(writes).toEqual([]);
      expect(draft().search.filters['extra']).toBeUndefined();
      expect(dropped).toEqual([['extra']]);
    });

    it('columns go when the search bar has no filter row; on a phone everything has a place', () => {
      create({ mode: 'query-bar', hideInlineFilter: true, search: { filters } });
      pickColumn('name', 'x');
      screen.set('mobile');
      TestBed.flushEffects();
      expect(applied().columnFilter['name']).toBe('x');
      screen.set(undefined);
      TestBed.flushEffects();
      expect(dropped).toEqual([]);
      session.configure({ mode: 'search-bar' });
      expect(applied().columnFilter['name']).toBeUndefined();
      expect(dropped).toEqual([['name']]);
    });

    it('a column the user hides in the settings loses its value; one the application hides does not', () => {
      create({}, { columns: [column({ field: 'name' }), column({ field: 'owner', hidden: true })] });
      session.set({ columnFilter: { name: 'x', owner: 'me' } });
      hiddenColumns.set(['name', 'owner']);
      TestBed.flushEffects();
      expect(applied().columnFilter['name']).withContext('only Apply in the settings drops').toBe('x');
      session.settle();
      expect(applied().columnFilter).toEqual({ name: undefined, owner: 'me' });
      expect(dropped).toEqual([['name']]);
    });

    it('opening from the cache or a link drops before the first read', () => {
      create({ key: 'k', cacheable: true, search: { filters } });
      session.set({ search: { filters: { extra: 1, code: 'A' } } });
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [SdTableFilterService] });
      create({ key: 'k', cacheable: true, mode: 'query-bar', search: { filters } });
      expect(applied().search.filters).toEqual(jasmine.objectContaining({ code: 'A', extra: undefined }));
      expect(dropped).toEqual([['extra']]);

      dropped.length = 0;
      session.restore({ search: { term: '', filters: { extra: 2, code: 'B' } }, columnFilter: {}, columnOperator: {} });
      expect(applied().search.filters).toEqual(jasmine.objectContaining({ code: 'B', extra: undefined }));
      expect(writes.map(write => write.read))
        .withContext('the caller reads')
        .toEqual([false]);
      expect(dropped).toEqual([['extra']]);
    });

    it('placed() tells what restore() would keep, and changes nothing', () => {
      create({ mode: 'query-bar', search: { filters } });
      const state: TableFilterState = { search: { term: '', filters: { extra: 1, code: 'A' } }, columnFilter: {}, columnOperator: {} };
      expect(session.placed(state).search.filters).toEqual(jasmine.objectContaining({ code: 'A', extra: undefined }));
      expect(state.search.filters['extra']).toBe(1);
      expect(applied().search.filters['code']).toBeUndefined();
      expect(writes).toEqual([]);
      expect(dropped).toEqual([]);
    });

    it('setFilter() of the application is not checked', () => {
      create({ mode: 'query-bar', search: { filters } });
      session.set({ search: { filters: { extra: 1 } } });
      TestBed.flushEffects();
      expect(applied().search.filters['extra']).toBe(1);
      expect(dropped).toEqual([]);
    });
  });

  describe('the search bar row (R-021)', () => {
    const shown = (): string[] =>
      session
        .searchFields()
        .filter((field: TableSearchField) => field.shown)
        .map(({ field }) => field.field);

    it('is there with a keyword box, a visible filter or saved filters', () => {
      const rowOf = (option: SdTableOptionFilter): boolean => {
        create(option);
        return session.row();
      };
      expect(rowOf({})).toBeFalse();
      expect(rowOf({ search: {} })).toBeTrue();
      expect(rowOf({ search: { hideKeyword: true } })).toBeFalse();
      expect(rowOf({ search: { hideKeyword: true, filters: [item({ field: 'a', invisible: true })] } })).toBeFalse();
      expect(rowOf({ search: { hideKeyword: true, filters: [item({ field: 'a' })] } })).toBeTrue();
      expect(rowOf({ savedFilters: { key: 's' } })).toBeTrue();
      expect(rowOf({ mode: 'query-bar', search: {} })).toBeFalse();
    });

    it('turning off a field the application locks hides it and keeps its value', () => {
      create({
        search: { filters: [item({ field: 'tenant', disabled: true }), item({ field: 'code', invisible: true, disabled: true })] },
      });
      session.set({ search: { filters: { tenant: 'A', code: 'x' } } });
      const shown = (): boolean[] => session.searchFields().map(entry => entry.shown);
      expect(shown()).toEqual([true, true]);
      session.configure({ visible: { tenant: false } });
      expect(shown()).toEqual([false, true]);
      expect(applied().search.filters).toEqual({ tenant: 'A', code: 'x' });
      expect(dropped).toEqual([]);
    });

    it('hidden is never listed, invisible starts off, required is always on', () => {
      create({
        search: {
          filters: [
            item({ field: 'a' }),
            item({ field: 'b', invisible: true }),
            item({ field: 'c', hidden: signal(true) }),
            item({ field: 'd', invisible: true, required: true }),
          ],
        },
      });
      expect(session.searchFields().map(({ field }) => field.field)).toEqual(['a', 'b', 'd']);
      expect(shown()).toEqual(['a', 'd']);
      session.configure({ visible: { a: false, b: true } });
      expect(shown()).toEqual(['b', 'd']);
      expect(register.configuration.get().visible).toEqual(jasmine.objectContaining({ a: false, b: true, d: true }));
    });

    it('a filter that is off shows itself while it has a value, and turning it off drops the value', () => {
      create({ search: { filters: [item({ field: 'a' }), item({ field: 'b', invisible: true })] } });
      session.set({ search: { filters: { b: 'x' } } });
      expect(shown()).toEqual(['a', 'b']);
      expect(register.configuration.get().visible['b']).toBeFalse();
      session.clear();
      expect(shown()).toEqual(['a']);

      pick('a', 'x');
      writes.length = 0;
      session.configure({ visible: { a: false } });
      expect(shown()).toEqual([]);
      expect(applied().search.filters['a']).toBeUndefined();
      expect(writes.map(write => write.read)).toEqual([true]);
      expect(dropped).toEqual([['a']]);
    });

    it('losing the row ends the waiting: what was entered goes back to what is applied', () => {
      create({ applyOn: 'search', search: { hideKeyword: true, filters: [item({ field: 'a' })] } });
      pickColumn('name', 'x', 'select');
      expect(session.pending()).toBeTrue();
      session.configure({ visible: { a: false } });
      expect(session.applyOn()).toBe('commit');
      expect(draft().columnFilter['name']).toBeUndefined();
      expect(session.pending()).toBeFalse();
      expect(writes).toEqual([]);
    });
  });

  describe('a new option of the table: disconnect(), then connect() again', () => {
    const filters = [item({ field: 'code' }), item({ field: 'extra', type: 'custom' })];

    it('forgets the values and the choices of the old option', () => {
      create({ applyOn: 'search', search: { filters } });
      session.configure({ mode: 'query-bar' });
      pick('code', 'A');
      session.setErrors(new Set(['search:code']));
      const rebuilt = session.rebuilt();
      session.disconnect();
      expect(session.configuration()).toBeUndefined();
      expect([applied().search.filters, draft().search.filters]).toEqual([{}, {}]);
      expect(flags()).toEqual([false, false, true]);
      expect(session.rebuilt()).withContext('the controls are built again').toBeGreaterThan(rebuilt);
    });

    it('no longer follows the old register', () => {
      create({ search: { filters } });
      session.disconnect();
      register.value.set({ search: { term: '', filters: { code: 'late' } } });
      expect(applied().search.filters['code']).toBeUndefined();
    });

    it('the first change of the form after connecting still drops what has no place', () => {
      create({ search: { filters } });
      session.disconnect();
      TestBed.flushEffects();
      session.connect(register);
      session.restore();
      session.set({ search: { filters: { extra: 1, code: 'A' } } });
      session.configure({ mode: 'query-bar' });
      expect(applied().search.filters).toEqual(jasmine.objectContaining({ code: 'A', extra: undefined }));
      expect(dropped).toEqual([['extra']]);
    });
  });

  describe('templates of the application edit the values in place', () => {
    const filters = [item({ field: 'extra', type: 'custom' })];

    it('is noticed at the next check, once', () => {
      create({ applyOn: 'search', search: { filters } }, { columns: [column({ field: 'name' })], filterDefs: ['name'] });
      session.checkTemplates();
      const revision = session.revision();
      session.checkTemplates();
      expect(session.revision()).withContext('nothing new').toBe(revision);
      expect(session.pending()).toBeFalse();
      session.values.search.filters['extra'] = { tags: ['a'] };
      session.values.columnFilter['name'] = 'x';
      session.checkTemplates();
      expect([session.active(), session.pending()]).toEqual([true, true]);
      (session.values.search.filters['extra'] as { tags: string[] }).tags.push('b');
      const before = session.revision();
      session.checkTemplates();
      expect(session.revision()).toBe(before + 1);
    });

    it('is taken by Search, Save, and reload() of a commit table without waiting for a check', () => {
      create({ savedFilters: { key: 's' }, search: { filters } });
      session.values.search.filters['extra'] = 'x';
      expect((session.actions.saved()!.content() as { value: string }).value).toContain('"x"');
      session.flush(false);
      expect(applied().search.filters['extra']).toBe('x');
      session.values.search.filters['extra'] = 'y';
      session.submit();
      expect(applied().search.filters['extra']).toBe('y');
    });
  });

  it('stops listening to the register when the table goes or takes another one', () => {
    create({ search: { filters: [item({ field: 'code' })] } });
    const old = register;
    const other = TestBed.inject(SdTableFilterService).register(undefined, { id: 'other', columns: [] });
    session.connect(other);
    old.value.set({ columnFilter: { name: 'x' } } as TableFilterValue);
    expect(draft().columnFilter['name']).toBeUndefined();
  });
});
