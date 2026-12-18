import { computed, DestroyRef, effect, inject, isSignal, signal, untracked, type Signal } from '@angular/core';
import type { ɵSdFilterActionsHost, ɵSdSavedFiltersSource } from '@sdcorejs/angular/components/query-bar';
import type { SdDateTimeService } from '@sdcorejs/angular/services/date-time';
import type { Operator } from '@sdcorejs/utils/models';
import type { Subscription } from 'rxjs';
import type { SdTableColumnAnyRow } from '../../models/table-column.model';
import {
  isTableSavedFilter,
  readTableSavedFilter,
  serializeTableSavedFilter,
  tableSavedFiltersStorageKey,
  type TableSavedFilter,
  type TableSavedFilterScope,
} from '../table-saved-filters/table-saved-filters.util';
import { runTableFilterCallbacks } from './table-filter-callbacks.util';
import {
  copyTableFilterField,
  copyTableFilterState,
  readTableFilterField,
  sameTableFilterField,
  tableFilterFields,
  tableFilterState,
  type TableFilterField,
  type TableFilterState,
  type TableFilterView,
} from './table-filter-place.util';
import { readV314SavedFilters, v314SavedFiltersStorageKey } from './table-filter-v314.util';
import { cloneTableFilterValue, isEmptyTableFilterValue, sameTableFilterValue, sameTableFilterValues } from './table-filter-value.util';
import type { SdTableOptionFilter, TableFilterConfiguration, TableFilterRegister } from './table-filter.model';
import { sdTableQueryFields } from './table-query-bar.util';
import type { SdTableSearchValue } from './table-search.model';
import { isSearchFilterHidden, isSearchValueComplete, searchFilterDefault } from './table-search.util';

/** Những gì phiên lọc đọc từ bảng. */
export interface TableFilterSessionSource {
  /** `filter` của option, đã gộp `SD_TABLE_CONFIGURATION.filter`. */
  filter: Signal<SdTableOptionFilter | undefined>;
  columns: Signal<readonly SdTableColumnAnyRow[] | undefined>;
  view: Signal<TableFilterView>;
  /** Cột lá đang hiện trên bảng. */
  shownColumn: Signal<(field: string) => boolean>;
  /** Field có template `sdTableFilterDef`. */
  filterDefs: Signal<ReadonlySet<string>>;
  dates: Pick<SdDateTimeService, 'toFormat' | 'parse'>;
  /** Những điều kiện vừa bị bỏ vì không có chỗ hiện. */
  onDropped(titles: string[]): void;
}

/**
 * Người dùng vừa đổi xong một giá trị bằng cách nào: chọn (hoặc xoá) giá trị, nhấn Enter trong ô, hay rời ô.
 */
export type TableFilterEdit = 'select' | 'enter' | 'blur';

/** Một ô của `filter.search.filters` trên Search bar và trong Thiết lập. */
export interface TableSearchField {
  field: TableFilterField & { kind: 'search' };
  /** Đang hiện trên hàng. */
  shown: boolean;
}

const NONE: ReadonlySet<string> = new Set();

const assign = (target: Record<string, unknown>, source: Record<string, unknown>): void => {
  for (const key of Object.keys(target)) if (!(key in source)) delete target[key];
  for (const [key, value] of Object.entries(source)) {
    const current = target[key];
    // why: ô nhập và template đang giữ object này; giá trị không đổi thì giữ nguyên object.
    const keep = !!current && typeof current === 'object' && !(current instanceof Date) && sameTableFilterValue(current, value);
    if (!keep) target[key] = value;
  }
};

/**
 * Phiên lọc của một bảng: nơi duy nhất giữ phần đang nhập, và quyết định lúc nào nó thành giá trị đã áp dụng. Search bar, lọc
 * dưới cột, Query bar, Thiết lập và giao diện điện thoại đều đọc, ghi ở đây; không nơi nào khác trong thư viện ghi vào
 * `TableFilterRegister`.
 *
 * - **Đang nhập** (`values`): chỉ để hiện lên các ô. `values`, `values.search.filters`, `values.columnFilter` và
 *   `values.columnOperator` không bao giờ đổi tham chiếu: ô nhập và template của ứng dụng sửa tại chỗ rồi báo bằng
 *   `touch()` / `change()`.
 * - **Đã áp dụng** (`applied`): giá trị trong register. Đọc dữ liệu, đổi trang, sắp xếp, xuất dữ liệu và URL dùng bản này.
 *
 * Nội bộ. Tạo trong injection context của bảng.
 */
export class SdTableFilterSession {
  readonly values: TableFilterState = { search: { term: '', filters: {} }, columnFilter: {}, columnOperator: {} };

  readonly #source: TableFilterSessionSource;
  readonly #register = signal<TableFilterRegister | undefined>(undefined);
  readonly #configuration = signal<TableFilterConfiguration | undefined>(undefined);
  readonly #applied = signal<TableFilterState>(tableFilterState(undefined));
  readonly #errors = signal<ReadonlySet<string>>(NONE);
  readonly #revision = signal(0);
  readonly #rebuilt = signal(0);
  #subscriptions: Subscription[] = [];
  /** Giá trị lúc `onChange` / `operatorChange` của từng bộ lọc chạy gần nhất. */
  #reported: TableFilterState = tableFilterState(undefined);
  /** Giá trị của các field dùng template ở lần so trước. */
  #templates = new Map<string, unknown>();
  /** Số lần register nhận một giá trị làm bảng đọc lại. */
  #reads = 0;
  /** Phiên đang tự ghi vào register: phần đang nhập lấy gì từ giá trị vừa ghi. */
  #adopting?: (next: TableFilterState) => void;
  #seen?: { view: TableFilterView; applyOn: 'commit' | 'search' };

  /** Đổi mỗi khi phần đang nhập đổi; ô nhập đọc nó để vẽ lại giá trị sửa tại chỗ. */
  readonly revision = this.#revision.asReadonly();
  /** Đổi khi phần đang nhập đổi không phải do người dùng sửa ở ô: Bỏ lọc, bộ lọc đã lưu, `setFilter`… */
  readonly rebuilt = this.#rebuilt.asReadonly();
  readonly configuration = this.#configuration.asReadonly();
  readonly applied = this.#applied.asReadonly();

  readonly #search = computed(() => {
    const filter = this.#source.filter();
    return filter?.disabled ? undefined : filter?.search;
  });
  readonly searchOption = this.#search;
  /** Bảng có ô từ khoá. */
  readonly keyword = computed(() => !!this.#search() && !this.#search()!.hideKeyword);

  readonly fields = computed(() =>
    tableFilterFields({
      filter: this.#source.filter(),
      columns: this.#source.columns(),
      view: this.#source.view(),
      shownColumn: this.#source.shownColumn(),
      filterDefs: this.#source.filterDefs(),
    })
  );

  /** Phần đang nhập: object ngoài luôn mới để nơi đọc tính lại, các object bên trong vẫn là của `values`. */
  readonly draft = computed<TableFilterState>(() => {
    this.#revision();
    return { ...this.values, search: { ...this.values.search } };
  });

  readonly defaults = computed(() => tableFilterState(this.#register()?.value.default?.()));

  /** Mọi ô của `filter.search.filters` trừ ô `hidden`, theo thứ tự khai báo. */
  readonly searchFields = computed<TableSearchField[]>(() => {
    const visible = this.#configuration()?.visible ?? {};
    return this.fields()
      .filter((field): field is TableSearchField['field'] => field.kind === 'search' && !isSearchFilterHidden(field.item))
      .map(field => ({
        field,
        // why: ô đang tắt mà có giá trị thì phải hiện, nếu không bảng lọc theo thứ người dùng không thấy. Không ghi vào lựa
        // chọn đã lưu, nên giá trị về mặc định là ô lại ẩn. Ô bị ứng dụng khoá thì tắt không làm mất giá trị, nên người dùng
        // đã tắt nó là ẩn thật.
        shown:
          field.required ||
          (visible[field.field] ?? !field.item.invisible) ||
          (this.#isChanged(field) && !(field.appOwned && !field.item.invisible)),
      }));
  });

  /**
   * Những ô nằm ở hàng Search bar. Điện thoại chỉ giữ ở đây ô chọn bắt buộc, vì thiếu nó thì bảng không đọc được dữ liệu; các
   * ô khác nằm trong bottom sheet.
   */
  readonly rowFields = computed<TableSearchField['field'][]>(() => {
    const fields = this.searchFields().flatMap(({ field, shown }) => (shown ? [field] : []));
    if (this.#source.view() !== 'mobile') return fields;
    return fields.filter(({ required, item }) => required && (item.type === 'values' || item.type === 'lazy-values'));
  });

  /** Có hàng Search bar hay không. */
  readonly row = computed(() => {
    const filter = this.#source.filter();
    if (!filter || filter.disabled || this.#source.view() !== 'search-bar') return false;
    return this.keyword() || !!filter.savedFilters || !!this.rowFields().length;
  });

  /** `applyOn` đang có tác dụng: điện thoại, và bảng không có hàng nào để đặt nút Tìm kiếm, luôn áp dụng ngay. */
  readonly applyOn = computed<'commit' | 'search'>(() => {
    const view = this.#source.view();
    if (view === 'mobile' || (view === 'search-bar' && !this.row())) return 'commit';
    return this.#source.filter()?.applyOn ?? 'commit';
  });

  /** Đang lọc: có bộ lọc người dùng đổi được khác mặc định, đã áp dụng hay chưa. */
  readonly active = computed(() => {
    if (this.keyword() && (this.draft().search.term.trim() || this.#applied().search.term)) return true;
    return this.fields().some(field => !field.required && !field.appOwned && this.#isChanged(field));
  });

  /** Phần đang nhập khác phần đã áp dụng. */
  readonly pending = computed(() => {
    const draft = this.draft();
    const applied = this.#applied();
    if (this.keyword() && draft.search.term.trim() !== applied.search.term) return true;
    return this.fields().some(field => !this.#same(field, draft, applied));
  });

  /** Phần đang nhập đủ field bắt buộc. */
  readonly complete = computed(() => isSearchValueComplete(this.#search(), this.draft().search));
  /** Áp dụng được phần đang nhập: đủ field bắt buộc, không ô nào báo lỗi. */
  readonly valid = computed(() => !this.#errors().size && this.complete());
  /** Phần đã áp dụng đủ field bắt buộc: bảng đọc được dữ liệu. */
  readonly searchValid = computed(() => isSearchValueComplete(this.#search(), this.#applied().search));

  // why: tách riêng để nguồn chỉ là object mới khi đổi khoá; menu đọc lại danh sách mỗi khi nguồn đổi.
  readonly #savedKey = computed(() =>
    this.#register() && this.#source.view() !== 'mobile' ? this.#source.filter()?.savedFilters?.key : undefined
  );
  readonly #saved = computed<ɵSdSavedFiltersSource<TableSavedFilter> | undefined>(() => {
    const key = this.#savedKey();
    if (!key) return undefined;
    return {
      storageKey: tableSavedFiltersStorageKey(key),
      isRecord: isTableSavedFilter,
      content: () => {
        this.checkTemplates();
        return { value: serializeTableSavedFilter(this.values, untracked(this.#savedScope)) };
      },
      apply: record => this.#applySaved(record.value),
    };
  });
  readonly #savedScope = computed<TableSavedFilterScope>(() => ({ fields: this.fields(), term: this.keyword() }));

  /** Cho khối nút lọc, ở cả Search bar và Query bar. */
  readonly actions: ɵSdFilterActionsHost = {
    applyOn: this.applyOn,
    active: this.active,
    canClear: this.active,
    pending: this.pending,
    valid: this.valid,
    clearable: signal(true).asReadonly(),
    saved: this.#saved,
    submit: () => this.submit(),
    clear: () => this.clear(),
  };

  constructor(source: TableFilterSessionSource) {
    this.#source = source;
    inject(DestroyRef).onDestroy(() => this.#disconnect());

    // `default` dạng Signal: giá trị dùng chung của ứng dụng, đổi lúc nào thì bảng nhận lúc đó.
    effect(() => {
      const register = this.#register();
      const live = (this.#search()?.filters ?? [])
        .filter(item => isSignal(item.default))
        .map(item => ({ field: item.field, type: item.type, value: searchFilterDefault(item) }));
      untracked(() => {
        const { search } = this.#applied();
        const changed = live.filter(
          ({ field, type, value }) => !sameTableFilterValue(search.filters[field], value, { type, dates: source.dates })
        );
        if (!register || !changed.length) return;
        register.value.set({
          search: {
            term: search.term,
            filters: { ...search.filters, ...Object.fromEntries(changed.map(item => [item.field, item.value])) },
          },
        });
      });
    });

    effect(() => {
      source.view();
      this.applyOn();
      untracked(() => this.#followView());
    });
  }

  /** Nhận register của bảng. Giá trị trong đó (cache hoặc mặc định) thành phần đang nhập. */
  connect(register: TableFilterRegister): void {
    this.#disconnect();
    // why: menu bộ lọc đã lưu đọc danh sách ngay khi có `saved`, nên danh sách của 3.14 phải được chép trước.
    untracked(() => this.#copyV314SavedFilters());
    this.#subscriptions = [
      register.configuration.observer.subscribe(configuration => this.#configuration.set(configuration)),
      register.value.observer.subscribe(value => {
        if (!value.notReload) this.#reads++;
        this.#onRegister(tableFilterState(value));
      }),
    ];
    this.#register.set(register);
    untracked(() => {
      this.#take(this.#applied());
      // why: effect theo dõi dạng lọc chỉ chạy khi dạng lọc đổi; không ghi ở đây thì lần đổi đầu tiên sau khi nối không biết
      // dạng cũ và bỏ qua những điều kiện không còn chỗ hiện.
      this.#seen = { view: this.#source.view(), applyOn: this.applyOn() };
    });
  }

  /** Bảng nhận option mới: quên giá trị và lựa chọn của option cũ cho tới lần `connect()` sau. */
  disconnect(): void {
    this.#disconnect();
    this.#configuration.set(undefined);
    this.#applied.set(tableFilterState(undefined));
    this.#errors.set(NONE);
    this.#reported = tableFilterState(undefined);
    this.#templates.clear();
    this.#seen = undefined;
    this.#put(tableFilterState(undefined));
    this.#rebuilt.update(value => value + 1);
    this.touch();
  }

  /**
   * Giá trị lúc mở bảng (bỏ trống `state`: từ cache), hoặc từ liên kết. Ghi mà không đọc: nơi gọi tự đọc. Điều kiện không
   * có chỗ hiện thì bỏ ngay ở đây, nên lần đọc đầu đã không có nó.
   */
  restore(state?: TableFilterState): void {
    untracked(() => {
      const { next, dropped } = this.#withoutUnplaced(state ?? this.#applied());
      this.#take(next);
      this.#write(next, { read: false });
      this.#announce(dropped);
    });
  }

  /** Phần của `state` mà dạng lọc đang dùng hiện được: giá trị sẽ có sau `restore(state)`. */
  placed(state: TableFilterState): TableFilterState {
    return untracked(() => this.#withoutUnplaced(state).next);
  }

  // ---------------------------------------------------------------------------
  // Người dùng sửa
  // ---------------------------------------------------------------------------

  /** Ô vừa sửa `values` tại chỗ, người dùng chưa đổi xong (đang gõ). */
  touch(): void {
    this.#revision.update(value => value + 1);
  }

  /** Chữ trong ô từ khoá của Search bar. Chưa phải từ khoá cho tới khi Enter hoặc Tìm kiếm. */
  typeTerm(term: string): void {
    this.values.search.term = term;
    this.touch();
  }

  /** Nút xoá chữ của ô từ khoá. */
  clearTerm(): void {
    this.typeTerm('');
    if (untracked(this.applyOn) === 'commit') this.#apply({ read: true, term: true });
  }

  /** Những bộ lọc (theo `key`) mà ô đang vẽ báo lỗi nhập. Field bắt buộc còn trống không phải lỗi nhập. */
  setErrors(keys: ReadonlySet<string>): void {
    const current = untracked(this.#errors);
    if (current.size !== keys.size || [...keys].some(key => !current.has(key))) this.#errors.set(keys);
  }

  /** Người dùng đổi xong giá trị của một bộ lọc: gọi callback của nó, rồi áp dụng theo `applyOn`. */
  change(key: string, edit: TableFilterEdit): void {
    this.touch();
    untracked(() => {
      // why: ô đang báo lỗi thì chưa phải đổi xong; giá trị ở lại trong ô.
      if (this.#errors().has(key)) return;
      const asked = this.#runCallbacks(this.fields().filter(field => field.key === key));
      if (this.applyOn() === 'commit') this.#apply({ read: asked || edit !== 'blur' });
      else if (edit === 'enter') this.submit();
    });
  }

  changeOperator(field: string, operator: Operator | undefined): void {
    if (operator === undefined || operator === null) return;
    this.values.columnOperator[field] = operator;
    this.touch();
    untracked(() => {
      const changed = this.fields().filter(item => item.key === `column:${field}`);
      const asked = this.#runCallbacks(changed);
      // why: operator mới đổi nghĩa của giá trị đang có nên lọc lại ngay; ô trống (trừ khi vào hoặc ra khỏi NULL / NOT_NULL)
      // thì chỉ lưu operator.
      const read = asked || changed.some(item => !this.#same(item, this.values, this.#applied()));
      if (this.applyOn() === 'commit') this.#apply({ read });
    });
  }

  /**
   * Query bar đưa lại cả phần đang nhập sau một thao tác. `wait`: thanh sẽ gọi `submit()` ngay sau đó, nên không tự áp
   * dụng.
   */
  replace(next: TableFilterState, options: { wait?: boolean } = {}): void {
    untracked(() => {
      this.#put(next);
      this.touch();
      const asked = this.#runCallbacks(this.fields());
      if (options.wait || this.applyOn() === 'search') return;
      this.#apply({ read: asked || this.pending(), term: true });
    });
  }

  /** Nút Áp dụng của bottom sheet: ghi bản sao mà sheet đã sửa rồi đọc một lần. Callback chạy sau khi ghi, như 3.14. */
  applySheet(copy: TableFilterState): void {
    untracked(() => {
      const next = copyTableFilterState(copy);
      // why: lúc sheet đang mở, ứng dụng có thể đã đổi field nó giữ (tenant…); bản sao vẫn còn giá trị cũ.
      for (const field of this.fields()) if (field.appOwned) copyTableFilterField(field, next, this.values);
      next.search.term = this.values.search.term;
      this.#put(next);
      this.touch();
      this.#apply({ read: true });
      this.#runCallbacks(this.fields());
    });
  }

  // ---------------------------------------------------------------------------
  // Áp dụng
  // ---------------------------------------------------------------------------

  /** Tìm kiếm, hoặc Enter: áp dụng cả phần đang nhập. Còn thiếu field bắt buộc thì không làm gì. */
  submit(): void {
    untracked(() => {
      this.checkTemplates();
      // why: 'commit' áp dụng những phần hợp lệ, ô đang báo lỗi ở lại trong ô; 'search' áp dụng tất cả hoặc không gì cả.
      const ready = this.applyOn() === 'commit' ? isSearchValueComplete(this.#search(), this.values.search) : this.valid();
      if (ready) this.#apply({ read: true, term: true });
    });
  }

  /**
   * Trước khi bảng đọc lại theo yêu cầu: nút Tải lại (`byUser`) hay hàm `reload()`. Ghi phần chưa áp dụng, không tự đọc.
   * Với `'search'`, `reload()` của ứng dụng không áp dụng hộ người dùng.
   */
  flush(byUser: boolean): void {
    untracked(() => {
      this.checkTemplates();
      const search = this.applyOn() === 'search';
      if (search && (!byUser || !this.valid())) return;
      this.#apply({ read: false, term: search });
    });
  }

  /** Bỏ lọc. Field bắt buộc và field do ứng dụng giữ không đổi. */
  clear(): void {
    untracked(() => {
      this.checkTemplates();
      const applied = this.#applied();
      const next = cloneTableFilterValue(this.defaults());
      for (const field of this.fields()) {
        if (field.appOwned) copyTableFilterField(field, next, applied);
        else if (field.required) {
          copyTableFilterField(field, next, isEmptyTableFilterValue(readTableFilterField(field, this.values)) ? applied : this.values);
        }
      }
      if (!this.keyword()) next.search.term = applied.search.term;
      this.#take(next);
      this.#write(next, { read: true });
      this.#source.filter()?.onClearFilter?.();
    });
  }

  /** `clearFilter()` của bảng: mọi thứ về mặc định, kể cả field bắt buộc. */
  reset(): void {
    untracked(() =>
      this.#writing(
        next => this.#take(next),
        register => register.value.remove()
      )
    );
  }

  /** `setFilter()` của bảng: phần được truyền ghi đè cả phần đang nhập. */
  set(value: { columnFilter?: Record<string, any>; search?: Partial<SdTableSearchValue> } = {}): void {
    untracked(() => {
      const { term, filters } = value.search ?? {};
      const { search } = this.#applied();
      this.#writing(
        next =>
          this.#take({
            search: {
              term: term === undefined ? this.values.search.term : next.search.term,
              filters: filters === undefined ? this.values.search.filters : next.search.filters,
            },
            columnFilter: next.columnFilter,
            columnOperator: this.values.columnOperator,
          }),
        register =>
          register.value.set({
            columnFilter: value.columnFilter ?? {},
            search: { term: term ?? search.term, filters: filters ?? search.filters },
          })
      );
    });
  }

  /** Thiết lập › Bộ lọc: `visible` gồm những ô người dùng vừa bật hoặc tắt. Ô vừa tắt thì giá trị về mặc định. */
  configure(next: Partial<TableFilterConfiguration>): void {
    untracked(() => {
      const off = new Set(Object.entries(next.visible ?? {}).flatMap(([field, shown]) => (shown ? [] : [field])));
      this.#register()?.configuration.set({
        ...next,
        ...(next.visible ? { visible: { ...this.#configuration()?.visible, ...next.visible } } : {}),
      });
      this.#followView({ off });
    });
  }

  /** Bỏ những điều kiện không có chỗ hiện (INV-002). Gọi sau khi người dùng đổi cột ở Thiết lập. */
  settle(off: ReadonlySet<string> = NONE): void {
    untracked(() => {
      this.checkTemplates();
      const defaults = this.defaults();
      const dropped = this.fields().filter(field => this.#isUnplaced(field, off) && this.#isChanged(field));
      if (!dropped.length) return;
      const applied = this.#applied();
      const next = copyTableFilterState(applied);
      const draft = copyTableFilterState(this.values);
      for (const field of dropped) {
        copyTableFilterField(field, next, defaults);
        copyTableFilterField(field, draft, defaults);
      }
      this.#take(draft);
      if (!this.#sameState(next, applied)) this.#write(next, { read: true });
      this.#announce(dropped);
    });
  }

  /**
   * Template của ứng dụng sửa `values` tại chỗ mà không báo. Bảng gọi ở mỗi vòng change detection; phiên tự gọi trước khi áp
   * dụng, lưu hay bỏ lọc.
   */
  checkTemplates(): void {
    untracked(() => {
      const templates = this.fields().filter(field => field.template);
      const changed = templates.filter(
        field =>
          !sameTableFilterValue(this.#templates.get(field.key), readTableFilterField(field, this.values), {
            type: field.type,
            dates: this.#source.dates,
          })
      );
      if (!changed.length) return;
      for (const field of changed) {
        this.#templates.set(field.key, cloneTableFilterValue({ value: readTableFilterField(field, this.values) }).value);
      }
      this.touch();
    });
  }

  // ---------------------------------------------------------------------------
  // Bên trong
  // ---------------------------------------------------------------------------

  #same(field: TableFilterField, left: TableFilterState, right: TableFilterState): boolean {
    return sameTableFilterField(field, left, right, this.#source.dates);
  }

  /** Khác mặc định, ở phần đang nhập hoặc phần đã áp dụng. */
  #isChanged(field: TableFilterField): boolean {
    const defaults = this.defaults();
    return !this.#same(field, this.draft(), defaults) || !this.#same(field, this.#applied(), defaults);
  }

  /** Bằng nhau hoàn toàn: cả operator của ô trống, cả khoá không khai báo mà ứng dụng đưa vào bằng `setFilter()`. */
  #sameState(left: TableFilterState, right: TableFilterState): boolean {
    const types = new Map(this.fields().map(field => [field.key, field.type]));
    const same = (kind: string, a: Record<string, unknown>, b: Record<string, unknown>): boolean =>
      sameTableFilterValues(a, b, { typeOf: field => types.get(`${kind}:${field}`), dates: this.#source.dates });
    return (
      left.search.term === right.search.term &&
      same('search', left.search.filters, right.search.filters) &&
      same('column', left.columnFilter, right.columnFilter) &&
      same('operator', left.columnOperator, right.columnOperator)
    );
  }

  /** Ghi phần đang nhập xuống register. `term`: từ khoá đã được xác nhận. */
  #apply(options: { read: boolean; term?: boolean }): void {
    const applied = this.#applied();
    const next = copyTableFilterState(this.values);
    if (this.applyOn() === 'commit') {
      for (const field of this.fields()) if (this.#errors().has(field.key)) copyTableFilterField(field, next, applied);
      // why: chữ trong ô từ khoá chờ Enter. Trên Query bar từ khoá là một chip, và chỉ thành chip khi đã Enter.
      if (!options.term && this.#source.view() !== 'query-bar') next.search.term = applied.search.term;
    }
    next.search.term = next.search.term.trim();
    if (options.term && this.values.search.term !== next.search.term) this.typeTerm(next.search.term);
    this.#write(next, options);
  }

  #write(next: TableFilterState, options: { read: boolean }): void {
    // why: ghi không kèm đọc mà không có gì mới thì bỏ qua, vì lần ghi đó huỷ lần đọc đang chờ của người dùng.
    if (!options.read && this.#sameState(next, this.#applied())) return;
    this.#writing(
      () => undefined,
      register => register.value.set({ ...next, notReload: !options.read })
    );
  }

  /** Phiên tự ghi vào register; `adopt` cho biết phần đang nhập lấy gì từ giá trị vừa ghi. */
  #writing(adopt: (next: TableFilterState) => void, write: (register: TableFilterRegister) => void): void {
    const register = this.#register();
    if (!register) return;
    const outer = this.#adopting;
    this.#adopting = adopt;
    try {
      write(register);
    } finally {
      this.#adopting = outer;
    }
  }

  #onRegister(next: TableFilterState): void {
    untracked(() => {
      const previous = this.#applied();
      this.#applied.set(next);
      if (!this.#register()) return;
      if (this.#adopting) this.#adopting(next);
      else this.#adoptChanges(previous, next);
    });
  }

  /**
   * Ứng dụng ghi thẳng vào register. Không biết nó muốn đặt field nào, nên chỉ field khác giá trị đã áp dụng trước đó mới
   * vào phần đang nhập; field giống thì giữ những gì người dùng đang nhập.
   */
  #adoptChanges(previous: TableFilterState, next: TableFilterState): void {
    const merge = (kind: string, current: Record<string, any>, before: Record<string, any>, after: Record<string, any>) => {
      const types = new Map(this.fields().map(field => [field.key, field.type]));
      const result = { ...current };
      for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
        if (sameTableFilterValue(before[key], after[key], { type: types.get(`${kind}:${key}`), dates: this.#source.dates })) continue;
        if (key in after) result[key] = after[key];
        else delete result[key];
      }
      return result;
    };
    this.#take({
      search: {
        term: previous.search.term === next.search.term ? this.values.search.term : next.search.term,
        filters: merge('search', this.values.search.filters, previous.search.filters, next.search.filters),
      },
      columnFilter: merge('column', this.values.columnFilter, previous.columnFilter, next.columnFilter),
      columnOperator: merge('operator', this.values.columnOperator, previous.columnOperator, next.columnOperator),
    });
  }

  /** `next` thành phần đang nhập. Đây không phải người dùng sửa, nên field nào đổi thì coi như đã báo cho callback. */
  #take(next: TableFilterState): void {
    const before = cloneTableFilterValue(this.values);
    this.#put(next);
    const after = cloneTableFilterValue(this.values);
    const reported = copyTableFilterState(this.#reported);
    for (const field of this.fields()) {
      const changed =
        !sameTableFilterValue(readTableFilterField(field, before), readTableFilterField(field, after), {
          type: field.type,
          dates: this.#source.dates,
        }) ||
        (field.kind === 'column' && before.columnOperator[field.field] !== after.columnOperator[field.field]);
      // why: field không đổi có thể đang có chữ người dùng gõ dở; callback của nó vẫn phải chạy khi họ gõ xong.
      if (changed) copyTableFilterField(field, reported, after);
    }
    this.#reported = reported;
    this.#rebuilt.update(value => value + 1);
    this.touch();
  }

  /** Ghi `next` vào `values` mà giữ nguyên mọi tham chiếu. */
  #put(next: TableFilterState): void {
    const { search, columnFilter, columnOperator } = cloneTableFilterValue(next);
    this.values.search.term = search.term;
    assign(this.values.search.filters, search.filters);
    assign(this.values.columnFilter, columnFilter);
    assign(this.values.columnOperator, columnOperator);
  }

  /**
   * Callback của những bộ lọc trong `fields` đã đổi kể từ lần báo trước. Trả về `true` khi callback vừa yêu cầu đọc lại
   * (`setFilter()`, hay ghi `filterRegister`): lần ghi ngay sau đó cũng phải đọc, nếu không nó huỷ lần đọc đang chờ ấy.
   */
  #runCallbacks(fields: readonly TableFilterField[]): boolean {
    const reads = this.#reads;
    const previous = this.#reported;
    // why: đặt trước khi gọi, vì callback có thể gọi `setFilter()` và lượt đó tự ghi lại `#reported`.
    const reported = copyTableFilterState(previous);
    const draft = cloneTableFilterValue(this.values);
    for (const field of fields) copyTableFilterField(field, reported, draft);
    this.#reported = reported;
    runTableFilterCallbacks({
      fields,
      previous,
      next: this.values,
      operatorChange: this.#source.filter()?.operatorChange,
      dates: this.#source.dates,
    });
    return this.#reads !== reads;
  }

  #applySaved(raw: string): void {
    untracked(() => {
      this.checkTemplates();
      const saved = readTableSavedFilter(raw, this.#savedScope(), { defaults: this.defaults(), current: this.values });
      if (!saved) return;
      const { next, dropped } = this.#withoutUnplaced(saved);
      this.#put(next);
      this.#rebuilt.update(value => value + 1);
      this.touch();
      this.#runCallbacks(this.fields());
      this.#write(copyTableFilterState(this.values), { read: true });
      this.#announce(dropped);
    });
  }

  #isUnplaced(field: TableFilterField, off: ReadonlySet<string> = NONE): boolean {
    if (field.required || field.appOwned) return false;
    return !field.placed || (field.kind === 'search' && off.has(field.field));
  }

  #withoutUnplaced(state: TableFilterState): { next: TableFilterState; dropped: TableFilterField[] } {
    const defaults = this.defaults();
    const next = copyTableFilterState(state);
    const dropped = this.fields().filter(field => this.#isUnplaced(field) && !this.#same(field, state, defaults));
    for (const field of dropped) copyTableFilterField(field, next, defaults);
    return { next, dropped };
  }

  #announce(dropped: readonly TableFilterField[]): void {
    if (dropped.length) this.#source.onDropped([...new Set(dropped.map(field => field.title))]);
  }

  /** Dạng lọc hoặc `applyOn` có hiệu lực vừa đổi. */
  #followView(settings?: { off: ReadonlySet<string> }): void {
    const seen = this.#seen;
    const view = this.#source.view();
    const applyOn = this.applyOn();
    this.#seen = { view, applyOn };
    if (!this.#register() || !seen) return;
    const viewChanged = seen.view !== view;
    if (viewChanged) this.setErrors(NONE);
    // why: hết chỗ để bấm Tìm kiếm, hoặc chữ và ô lỗi đang nhập dở không còn ô chứa, thì phần chưa áp dụng không được ở lại.
    if (seen.applyOn !== applyOn || (viewChanged && applyOn === 'commit')) this.#take(this.#applied());
    if (viewChanged || settings) this.settle(settings?.off);
  }

  /** Danh sách bộ lọc lưu từ Query bar của 3.14: chép một lần, bản cũ giữ nguyên. */
  #copyV314SavedFilters(): void {
    const filter = this.#source.filter();
    const key = filter?.savedFilters?.key;
    if (!filter || filter.disabled || !key) return;
    try {
      const storageKey = tableSavedFiltersStorageKey(key);
      if (localStorage.getItem(storageKey) !== null) return;
      const filterDefs = this.#source.filterDefs();
      const shownColumn = () => true;
      // why: theo mọi cột và mọi ô của option, không theo dạng đang dùng: bảng có thể đang ở Search bar hoặc đang ẩn cột.
      const filters = tableFilterFields({
        filter: { ...filter, queryBar: undefined },
        columns: this.#source.columns(),
        view: 'query-bar',
        shownColumn,
        filterDefs,
      });
      const context = sdTableQueryFields({ filters, search: this.#search(), shownColumn, labels: { filters: '', columns: '' } });
      const saved = readV314SavedFilters(localStorage.getItem(v314SavedFiltersStorageKey(key)), context);
      if (!saved.length) return;
      const scope = { fields: filters.filter(field => context.sources.has(field.key)), term: this.keyword() };
      const records = saved.map<TableSavedFilter>(({ id, name, state }) => ({ id, name, value: serializeTableSavedFilter(state, scope) }));
      localStorage.setItem(storageKey, JSON.stringify(records));
    } catch {
      // Storage bị chặn hoặc đầy: danh sách cũ vẫn còn nguyên, lần mở sau thử lại.
    }
  }

  #disconnect(): void {
    for (const subscription of this.#subscriptions) subscription.unsubscribe();
    this.#subscriptions = [];
    this.#register.set(undefined);
  }
}
