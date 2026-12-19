import { DateUtilities } from '@sdcorejs/utils/fns';
import { Filter, NestedKeyOf, Operator, Order, PagingReq } from '@sdcorejs/utils/models';
import { Observable } from 'rxjs';
import { SdTableColumn, SdTableColumnAnyRow } from '../../models/table-column.model';
import { SdTableOptionSearch, SdTableSearchValue } from './table-search.model';
import { searchFilterConditions, searchTermConditions, tableFilterDates, type TableFilterDateTime } from './table-search.util';
import { isNoDataColumnOperator } from './table-filter-operator.util';
import { leafColumns } from '../column-leaf.util';
export type { SdTableOptionSearch, SdTableSearchFilter, SdTableSearchValue } from './table-search.model';

/** Lựa chọn về bộ lọc của người dùng trong modal Thiết lập, lưu theo `filter.key`. */
export interface TableFilterConfiguration {
  /** Ô lọc của Search bar đang bật (`true`) hay tắt, theo `field`. */
  visible: Record<string, boolean>;
  /** Giao diện lọc người dùng chọn; thắng `filter.mode` khi `filter.modeSelectable` khác `false`. */
  mode?: SdTableOptionFilter['mode'];
}

/** Giá trị lọc của bảng, trước khi đổi thành `pagingReq`. */
export interface TableFilterValue {
  /** Từ khoá và các ô của `filter.search`; không có khi bảng không khai `filter.search`. */
  search?: SdTableSearchValue;

  columnOperator?: Record<string, Operator>;

  columnFilter?: Record<string, any>; // Giá trị filter column

  notReload?: boolean; // Để nhận biết là chỉ set giá trị, không trigger change

  filtered?: boolean; // Để nhận biết là có đang lọc hay không
}

export interface SdTableFilterRequest<T = unknown> {
  /** Từ khoá và giá trị các ô của `filter.search` đang áp dụng; không có khi bảng không khai `filter.search`. */
  search?: SdTableSearchValue;
  columnOperator: Record<NestedKeyOf<T>, Operator>;
  rawColumnFilter: Record<NestedKeyOf<T>, any>;
  pageNumber: number;
  pageSize: number;
  orderBy?: string;
  orderDirection?: Order['direction'];
  isExported?: boolean;
  visibledColumns?: SdTableColumn[];
}

export interface SdTableOptionFilter<T = unknown> {
  /**
   * Từ khoá và các ô lọc phía trên bảng. `mode` quyết định chúng hiện thành một hàng ô (Search bar) hay thành điều kiện
   * trong một ô nhập (Query bar). Khác `SdQueryBarOption.search`, vốn chỉ là chuỗi từ khoá.
   */
  search?: SdTableOptionSearch;
  /** Key định danh nếu muốn lưu cache */
  key?: string;

  /** Có bật cache giá trị filter hay không */
  cacheable?: boolean;

  /** Vô hiệu toàn bộ filter */
  disabled?: boolean;

  /**
   * Ẩn hàng lọc dưới tiêu đề cột. `'auto'`: ẩn khi bảng có từ 10 dòng trở xuống, phù hợp các màn chi tiết có ít dữ liệu.
   * Chỉ có tác dụng với Search bar; Query bar không có hàng này và luôn nhận mọi cột lọc được làm điều kiện.
   */
  hideInlineFilter?: boolean | 'auto';

  /** Hàm xử lý khi đổi Operator của filter column */
  operatorChange?: (column?: SdTableColumn, operator?: Operator) => void;

  /**
   * Khi nào giá trị lọc được áp dụng, ở cả Search bar, Query bar và hàng lọc dưới tiêu đề cột.
   * - `'commit'`: chọn hoặc xác nhận giá trị là lọc ngay, không có nút Tìm kiếm.
   * - `'search'`: mọi thay đổi chờ nút Tìm kiếm hoặc Enter. Bỏ lọc, chọn bộ lọc đã lưu và nút Tải lại áp dụng ngay; hàm
   *   `reload()` đọc bằng giá trị đã áp dụng. Bảng không có hàng phía trên, và giao diện điện thoại, luôn chạy như
   *   `'commit'`.
   *
   * `SD_TABLE_CONFIGURATION.filter.applyOn` đặt cho mọi bảng; option thắng.
   * @defaultValue 'commit'
   */
  applyOn?: 'commit' | 'search';

  /**
   * Bật bộ lọc đã lưu: khối nút cuối hàng có menu Bỏ lọc / Lưu bộ lọc hiện tại / các bộ lọc đã lưu (tối đa 10). Lưu trên
   * trình duyệt (localStorage) dưới khoá `sd-table:savedFilters:<key>`, dùng chung cho Search bar và Query bar: từ khoá,
   * các ô của `search.filters`, lọc theo cột và operator — không lưu sắp xếp, cột, số dòng hay trang, cũng không lưu ô
   * `hidden` / `disabled`. Chọn một bộ lọc đọc dữ liệu một lần, kể cả khi `applyOn` là `'search'`; field bảng không còn có
   * thì bị bỏ. Không có trên giao diện điện thoại.
   * Chỉ đọc từ option của bảng, không từ `SD_TABLE_CONFIGURATION` (một key chung sẽ trộn bộ lọc của mọi bảng).
   */
  savedFilters?: { key: string };

  /** Chạy khi người dùng bấm Bỏ lọc, sau khi mọi bộ lọc đã về mặc định. */
  onClearFilter?: () => void;

  /**
   * Giao diện lọc phía trên bảng.
   * - `'search-bar'`: các ô lọc và ô từ khoá của `search` trên một hàng, cùng hàng lọc dưới tiêu đề cột.
   * - `'query-bar'`: một ô nhập; từ khoá, các ô của `search` và cột đều thành chip trong ô đó.
   *
   * Giá trị lọc, cache và `pagingReq` giống nhau ở hai dạng. Giao diện điện thoại luôn dùng `'search-bar'`.
   * @defaultValue 'search-bar'
   */
  mode?: 'search-bar' | 'query-bar';

  /**
   * Cho người dùng chọn giao diện lọc trong modal Thiết lập. Lựa chọn được lưu cùng thiết lập bộ lọc (theo `filter.key`)
   * và thắng `mode`; **Khôi phục mặc định** xoá nó. `false`: luôn dùng `mode` và bỏ qua lựa chọn đã lưu.
   * `SD_TABLE_CONFIGURATION.filter.modeSelectable` đặt cho mọi bảng; option thắng.
   * @defaultValue true
   */
  modeSelectable?: boolean;

  /** Chỉ dùng khi `mode` là `'query-bar'`. */
  queryBar?: SdTableOptionFilterQueryBar;
}

/** Tuỳ chọn của `filter.mode: 'query-bar'`. */
export interface SdTableOptionFilterQueryBar {
  /**
   * Cách sửa chip: control ngay trên thanh (`sd-query-bar` mode `'inline'`) hoặc popover. `sd-query-bar` đứng riêng
   * vẫn mặc định `'popover'`.
   * @defaultValue 'inline'
   */
  editor?: 'popover' | 'inline';
  /**
   * Field có sẵn chip trên thanh dù chưa có giá trị. Phần tử là `field` của `search.filters` hoặc `columns`. Field
   * `required` luôn có sẵn chip, dù có nằm trong danh sách này hay không.
   */
  pinned?: string[];
  /** Field không đưa vào danh sách điều kiện. */
  exclude?: string[];
}

const hasFilterValue = (value: unknown): boolean => value !== undefined && value !== null && value !== '';

// why: `columns` nhận `SdTableColumnAnyRow[]` (= `SdTableColumn<never>[]`). Hàm chỉ đọc
// `field` / `type` / `filter.operator.default` — không bao giờ chạm dữ liệu hàng — nên không cần generic
// theo `T`; `never` ở vị trí contravariant khiến mọi `SdTableColumn<T>` vẫn truyền vào được sau khi
// default generic siết từ `any` sang `unknown`.
export const SdConvertToPagingReq = (
  filterRequest: SdTableFilterRequest,
  args: {
    columns?: SdTableColumnAnyRow[];
    /** `filter.search` của bảng: cần để biết loại và operator của từng ô, và field của từ khoá. */
    search?: SdTableOptionSearch;
    fieldMapping?: Record<string, string>;
    orders?: Order[];
    /**
     * `inject(SdDateTimeService)` makes date filters follow `ISdCoreConfiguration.timeZone`: a day is
     * [its first instant, the first instant of the next calendar day) in the zone, and a zone-less
     * datetime is wall clock there. Omitted or `'local'`: the machine zone, as before.
     */
    dateTime?: TableFilterDateTime;
  }
): PagingReq => {
  const { columns, fieldMapping } = args;
  const dates = tableFilterDates(args.dateTime);
  const req: PagingReq = {
    filters: [],
    orders: args?.orders || [],
    pageNumber: filterRequest.pageNumber,
    pageSize: filterRequest.pageSize,
  };
  const { filters } = req;
  const { rawColumnFilter, columnOperator, orderBy, orderDirection } = filterRequest;
  filters!.push(...searchFilterConditions(args.search, filterRequest.search, { dates, fieldMapping }));
  // Xử lý column filter — cột lá: cột con của header nhóm có filter riêng, header nhóm thì không.
  for (const column of leafColumns(columns)) {
    const value = rawColumnFilter?.[column.field];
    const field = fieldMapping?.[column.field] || column.field;
    const operator = columnOperator?.[column.field] || column.filter?.operator?.default;
    // why: NULL / NOT_NULL trên control mặc định — ô bị khoá và để trống — là filter không cần giá trị.
    if (isNoDataColumnOperator(column, operator)) {
      filters!.push({ field, operator });
      continue;
    }
    // Nếu có giá trị thì mới xử lý filter
    if (value !== undefined && value !== null && value !== '') {
      if (column.type === 'string') {
        filters!.push({
          field,
          operator: operator || 'CONTAIN',
          data: value,
        } as Filter);
      } else if (column.type === 'boolean') {
        filters!.push({
          field,
          operator: 'EQUAL',
          data: value === true || value === 1 || value === 'true' || value === '1',
        });
      } else if (column.type === 'date' || column.type === 'datetime') {
        if (typeof value === 'object' && 'from' in value && 'to' in value) {
          if (value?.from && value?.to) {
            filters!.push({
              field,
              operator: 'BETWEEN',
              data: {
                from: dates.begin(value?.from)!.toISOString(),
                to: dates.end(value?.to)!.toISOString(),
              },
            });
          } else if (value?.from) {
            filters!.push({
              field,
              operator: 'GREATER_OR_EQUAL',
              data: dates.begin(value?.from)!.toISOString(),
            });
          } else if (value?.to) {
            filters!.push({
              field,
              operator: 'LESS_THAN',
              data: dates.beginOfNextDay(value?.to)!.toISOString(),
            });
          }
        } else {
          if (DateUtilities.isDate(value)) {
            filters!.push({
              field,
              operator: 'BETWEEN',
              data: {
                from: dates.begin(value)!.toISOString(),
                to: dates.end(value)!.toISOString(),
              },
            });
          }
        }
      } else if (column.type === 'number' && typeof value === 'object' && !Array.isArray(value) && ('from' in value || 'to' in value)) {
        // why: the split-number filter emits an inclusive `{ from, to }`; a missing end leaves that side open, and 0 is a bound.
        const hasFrom = hasFilterValue(value.from);
        const hasTo = hasFilterValue(value.to);
        if (hasFrom && hasTo) {
          filters!.push({
            field,
            operator: 'BETWEEN',
            data: { from: value.from, to: value.to },
          });
        } else if (hasFrom) {
          filters!.push({
            field,
            operator: 'GREATER_OR_EQUAL',
            data: value.from,
          });
        } else if (hasTo) {
          filters!.push({
            field,
            operator: 'LESS_OR_EQUAL',
            data: value.to,
          });
        }
      } else {
        if (Array.isArray(value)) {
          if (value.length) {
            filters!.push({
              field,
              operator: 'IN',
              data: value,
            });
          }
        } else {
          filters!.push({
            field,
            operator: operator || 'EQUAL',
            data: value,
          } as Filter);
        }
      }
    }
  }
  filters!.push(...searchTermConditions(args.search, filterRequest.search, fieldMapping));
  // Xử lý orders
  if (orderBy && orderDirection) {
    req.orders!.push({
      field: orderBy,
      direction: orderDirection,
    });
  }
  return req;
};

export interface TableFilterRegister {
  configuration: {
    get: () => TableFilterConfiguration;
    set: (configuration: Partial<TableFilterConfiguration>) => TableFilterConfiguration;
    remove: () => void;
    observer: Observable<TableFilterConfiguration>;
  };
  value: {
    get: () => TableFilterValue;
    set: (value: Partial<TableFilterValue>) => TableFilterValue;
    remove: () => void;
    observer: Observable<TableFilterValue>;
    /** Giá trị mà `remove()` sẽ đặt — default của cột và của `search` (signal đọc tại lúc gọi). Không ghi cache. */
    default?: () => TableFilterValue;
  };
}
