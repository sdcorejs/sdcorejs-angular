import { DestroyRef, Injectable, inject } from '@angular/core';
import { SdStorageService, SdStorageWithDefault } from '@sdcorejs/angular/services';
import { Utilities } from '@sdcorejs/utils/fns';
import { Operator } from '@sdcorejs/utils/models';
import { map } from 'rxjs/operators';
import { SdTableColumnAnyRow } from '../../models/table-column.model';
import { leafColumns } from '../column-leaf.util';
import { findV314FilterConfiguration, findV314FilterValue } from './table-filter-v314.util';
import { isEmptyTableFilterValue } from './table-filter-value.util';
import { SdTableOptionFilter, TableFilterConfiguration, TableFilterRegister, TableFilterValue } from './table-filter.model';
import { SdTableOptionSearch } from './table-search.model';
import { initialSearchValue } from './table-search.util';

/** Giá trị `mode` hợp lệ của thiết lập bộ lọc; giá trị lạ trong storage (sửa tay) bị bỏ. */
const isFilterMode = (value: unknown): value is NonNullable<SdTableOptionFilter['mode']> => value === 'search-bar' || value === 'query-bar';

const hasOwn = (values: Record<string, unknown> | undefined, field: string): boolean =>
  !!values && Object.prototype.hasOwnProperty.call(values, field);

interface FilterArgs {
  columns: SdTableColumnAnyRow[] | undefined;
  search: SdTableOptionSearch | undefined;
  /** Operator của từng cột khi mở bảng; bảng dùng chung object này và đọc lại operator mặc định từ nó. */
  columnOperator: Record<string, Operator>;
}

@Injectable()
export class SdTableFilterService {
  private storageService = inject(SdStorageService);
  readonly #destroyRef = inject(DestroyRef);

  // why: khoá gốc khác 3.14 (xem table-filter-v314.util.ts) — trùng khoá gốc thì SdStorageService tự chép bản ghi cũ, vốn có
  // dạng khác, sang khoá này.
  #filterConfiguration = 'SD-TABLE-FILTER-CONFIGURATION';
  #filterValue = 'SD-TABLE-FILTER-VALUE';
  #cache: Record<string, TableFilterRegister> = {};
  readonly #storageHandles = new Map<
    string,
    {
      configuration: SdStorageWithDefault<TableFilterConfiguration>;
      value: SdStorageWithDefault<TableFilterValue>;
    }
  >();

  /** Inserted by Angular inject() migration for backwards compatibility */
  constructor(...args: unknown[]);
  constructor() {
    this.#destroyRef.onDestroy(() => {
      for (const key of [...this.#storageHandles.keys()]) this.#destroyStorageHandles(key);
    });
  }

  #resolveKey = (filter: SdTableOptionFilter | undefined, args: FilterArgs & { id: string }) => {
    const { id, columns, search } = args;
    const tempKey = Utilities.hash({
      id,
      columns: columns?.map(e => e.field).filter(field => !!field) || [],
      ...(search
        ? {
            search: {
              containFields: search.containFields,
              equalFields: search.equalFields,
              filters: search.filters?.map(item => item.field),
            },
          }
        : {}),
    });
    return {
      tempKey,
      key: filter?.key || tempKey,
      cacheSession: !filter?.key,
    };
  };

  // why: `columns` khai báo `SdTableColumnAnyRow[]` (= `SdTableColumn<never>[]`) chứ không phải
  // `SdTableColumn[]`. Service filter chỉ đọc `field`/`type`/`filter` trên cột, không bao giờ chạm dữ
  // liệu hàng; sau khi default generic siết `any → unknown` thì `SdTableColumn<T>` hết tự khớp với
  // `SdTableColumn<unknown>` (T ở vị trí contravariant), nên đây là kiểu đúng thay vì quay lại `any`.
  register = (
    filter: SdTableOptionFilter | undefined,
    option: {
      id: string;
      columns: SdTableColumnAnyRow[] | undefined;
      columnOperator?: Record<string, Operator>;
      force?: boolean;
    }
  ): TableFilterRegister => {
    const args: FilterArgs & { id: string } = {
      id: option.id,
      columns: option.columns,
      search: filter?.disabled ? undefined : filter?.search,
      columnOperator: option.columnOperator ?? {},
    };
    const { key, tempKey, cacheSession } = this.#resolveKey(filter, args);
    if (option.force) {
      this.#destroyStorageHandles(key);
      delete this.#cache[key];
    }
    if (!this.#cache[key]) {
      const configuration = this.storageService.create<TableFilterConfiguration>(
        { prefix: this.#filterConfiguration, key },
        { default: { visible: {} }, type: cacheSession ? 'session' : undefined }
      );
      let value: SdStorageWithDefault<TableFilterValue> | undefined;
      try {
        // why: không có `filter.key` thì khoá đổi theo từng lần mount, không có bản ghi cũ nào để tìm.
        const oldConfiguration =
          cacheSession || configuration.has() ? undefined : findV314FilterConfiguration(this.storageService, { key, search: args.search });
        configuration.set(this.#toConfiguration(oldConfiguration ?? configuration.get()));

        const cacheable = !cacheSession && !!filter?.cacheable;
        const defaults = this.#defaultValue(args);
        value = this.storageService.create<TableFilterValue>(
          { prefix: this.#filterValue, key: filter?.cacheable ? key : tempKey },
          { default: defaults, type: cacheable ? undefined : 'session' }
        );
        const oldValue =
          !cacheable || value.has()
            ? undefined
            : findV314FilterValue(this.storageService, {
                key,
                columns: args.columns,
                search: args.search,
                columnOperator: defaults.columnOperator ?? {},
              });
        // Giá trị đã lưu, gộp với mặc định của những ô và cột chưa có trong bản ghi.
        value.set(this.#initialValue(args, oldValue ?? value.get()));
      } catch (error: unknown) {
        value?.destroy();
        configuration.destroy();
        throw error;
      }
      this.#storageHandles.set(key, { configuration, value });
      this.#cache[key] = this.#createRegister(args, configuration, value);
    }
    return this.#cache[key];
  };

  #createRegister = (
    args: FilterArgs,
    configuration: SdStorageWithDefault<TableFilterConfiguration>,
    value: SdStorageWithDefault<TableFilterValue>
  ): TableFilterRegister => ({
    configuration: {
      get: () => this.#resolveConfiguration(args, configuration.get()),
      set: next => {
        // why: mỗi nơi chỉ ghi phần của mình — phần không truyền giữ nguyên; `mode: undefined` truyền tường minh thì xoá
        // lựa chọn.
        const current = configuration.get();
        configuration.set(
          this.#toConfiguration({
            visible: next.visible ? this.#choices(args, next.visible) : current.visible,
            mode: 'mode' in next ? next.mode : current.mode,
          })
        );
        return this.#resolveConfiguration(args, configuration.get());
      },
      remove: () => configuration.set({ visible: {} }),
      observer: configuration.observer.pipe(map(stored => this.#resolveConfiguration(args, stored))),
    },
    value: {
      get: () => value.get(),
      set: next => {
        const current = value.get();
        const search = args.search && {
          term: next.search?.term ?? current.search?.term ?? '',
          filters: next.search?.filters ?? current.search?.filters ?? {},
        };
        const updated: TableFilterValue = {
          ...(search ? { search } : {}),
          columnOperator: 'columnOperator' in next ? next.columnOperator || {} : current.columnOperator,
          columnFilter: 'columnFilter' in next ? next.columnFilter || {} : current.columnFilter,
          notReload: !!next.notReload,
        };
        value.set({ ...updated, filtered: this.#filtered(updated) });
        return updated;
      },
      remove: () => value.set(this.#defaultValue(args)),
      default: () => this.#defaultValue(args),
      // Sử dụng mặc định nếu bị reset
      observer: value.observer.pipe(map(stored => stored || this.#defaultValue(args))),
    },
  });

  #destroyStorageHandles = (key: string): void => {
    const handles = this.#storageHandles.get(key);
    if (!handles) return;
    this.#storageHandles.delete(key);
    handles.configuration.destroy();
    handles.value.destroy();
  };

  #filtered = ({ search, columnFilter }: TableFilterValue): boolean =>
    !!search?.term?.trim() || Object.values({ ...columnFilter, ...search?.filters }).some(value => !isEmptyTableFilterValue(value));

  /** Bản ghi chỉ giữ lựa chọn của người dùng: ứng dụng thêm ô hay đổi `invisible` về sau thì ô chưa ai chọn theo option mới. */
  #toConfiguration = (configuration: TableFilterConfiguration): TableFilterConfiguration => ({
    visible: configuration.visible ?? {},
    ...(isFilterMode(configuration.mode) ? { mode: configuration.mode } : {}),
  });

  #choices = (args: FilterArgs, visible: Record<string, boolean>): Record<string, boolean> => {
    const declared = new Map((args.search?.filters ?? []).map(item => [item.field, !item.invisible]));
    return Object.fromEntries(Object.entries(visible).filter(([field, shown]) => shown !== declared.get(field)));
  };

  /** Ô nào đang bật: lựa chọn của người dùng, rồi `invisible` của option. Ô `required` luôn bật. */
  #resolveConfiguration = (args: FilterArgs, stored: TableFilterConfiguration | undefined): TableFilterConfiguration => {
    const { visible, mode } = this.#toConfiguration(stored ?? { visible: {} });
    return {
      visible: Object.fromEntries(
        (args.search?.filters ?? []).map(item => [item.field, !!item.required || (visible[item.field] ?? !item.invisible)])
      ),
      ...(mode ? { mode } : {}),
    };
  };

  #defaultOperators = (args: FilterArgs): Record<string, Operator> => {
    for (const item of leafColumns(args.columns)) {
      if (item.filter?.operator?.enable && item.filter.operator.default) args.columnOperator[item.field] = item.filter.operator.default;
    }
    return { ...args.columnOperator };
  };

  #defaultValue = (args: FilterArgs): TableFilterValue => ({
    // Cột lá, kể cả cột con của header nhóm.
    columnFilter: Object.fromEntries(leafColumns(args.columns).map(item => [item.field, item.filter?.default])),
    columnOperator: this.#defaultOperators(args),
    ...(args.search ? { search: initialSearchValue(args.search) } : {}),
  });

  #initialValue = (args: FilterArgs, stored: TableFilterValue): TableFilterValue => {
    const defaults = this.#defaultValue(args);
    const cached = stored.columnFilter;
    return {
      // why: null là người dùng cố ý xoá; chỉ khi không có khoá thì mới lấy mặc định.
      columnFilter: Object.fromEntries(
        Object.entries(defaults.columnFilter ?? {}).map(([field, value]) => [field, hasOwn(cached, field) ? cached![field] : value])
      ),
      columnOperator: defaults.columnOperator,
      ...(args.search ? { search: initialSearchValue(args.search, stored.search) } : {}),
    };
  };
}
