import { animate, state, style, transition, trigger } from '@angular/animations';
import {
  AfterViewInit,
  booleanAttribute,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Directive,
  DoCheck,
  ElementRef,
  Injectable,
  Injector,
  Input,
  NgZone,
  OnDestroy,
  OnInit,
  afterNextRender,
  computed,
  contentChild,
  contentChildren,
  effect,
  inject,
  input,
  isDevMode,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import { MatPaginator, MatPaginatorIntl, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortable, MatSortModule, SortDirection } from '@angular/material/sort';
import { MatTable, MatTableModule } from '@angular/material/table';
import { SdExcelColumn, SdNotifyService } from '@sdcorejs/angular/services';
import { EMPTY, Subject, Subscription, firstValueFrom, isObservable, timer } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { SdTableCellDefDirective } from './directives/sd-table-cell-def.directive';
import { SdTableExpandDefDirective } from './directives/sd-table-expand-def.directive';
import { SdTableGroupDefDirective, SdTableGroupDefContext } from './directives/sd-table-group-def.directive';
import { SdTableFilterDefDirective } from './directives/sd-table-filter-def.directive';
import { SdMaterialFooterDefDirective } from './directives/sd-table-footer-def.directive';
import { SdTableTitleDefDirective } from './directives/sd-table-title-def.directive';
import { SdTableCommandHeaderDefDirective } from './directives/sd-table-command-header-def.directive';
import { SdTableSearchRightDefDirective } from './directives/sd-table-search-right-def.directive';
import { TableSearchBarComponent } from './components/filter/search-bar/search-bar.component';
import {
  isTableFilterFieldActive,
  TableFilterField,
  TableFilterView,
  tableFilterState,
} from './services/table-filter/table-filter-place.util';
import { SdTableFilterSession } from './services/table-filter/table-filter-session';
import { isEmptyTableFilterValue } from './services/table-filter/table-filter-value.util';
import { SdTableSearchValue } from './services/table-filter/table-search.model';
import { isSearchValueComplete } from './services/table-filter/table-search.util';
import { SdQueryBar, SdQueryBarOption } from '@sdcorejs/angular/components/query-bar';
import {
  editTableFilterByQuery,
  SdTableQueryContext,
  sdTableActiveQueryKeys,
  sdTableQueryFields,
  sdTableQueryTriggerPopup,
  sdTableShownQueryFields,
  tableFilterToQuery,
} from './services/table-filter/table-query-bar.util';
import {
  sdTableMobileFilterLabel,
  type SdTableMobileFilterModel,
  sdTableMobileFilterModel,
} from './services/table-filter/table-mobile-filter.util';
import { SdTableMobileFilterChipsComponent } from './components/mobile-toolbar/mobile-filter-chips.component';
import { SdTablePullRefreshComponent } from './components/mobile-toolbar/pull-refresh.component';
import { SdTableMobileToolsSheetComponent } from './components/mobile-toolbar/mobile-tools-sheet.component';
import { SdTableMobileSortSheetComponent } from './components/mobile-sort/mobile-sort-sheet.component';
import { SdTableRowMobileDefDirective } from './directives/sd-table-row-mobile-def.directive';
import { SdTableMobileAction } from './components/mobile-cards/mobile-action.model';
import { SdTableMobileCardsComponent } from './components/mobile-cards/mobile-cards.component';
import { type SdTableMobileBody, warnMobileOnce } from './services/mobile/mobile-view.util';
import { SdDateTimeService } from '@sdcorejs/angular/services/date-time';
import { SdViewportService } from '@sdcorejs/angular/services/viewport';
import { SdTableColumn, SdTableColumnNormal } from './models/table-column.model';
import { SdTableCommand } from './models/table-command.model';
import { SdTableOption } from './models/table-option.model';
import {
  SdTableUnknownTotalPageEvent,
  SdTableUnknownTotalPagerState,
  SdTableUnknownTotalPaginator,
} from './components/unknown-total-paginator/unknown-total-paginator.component';
import {
  isUnknownTotal,
  readUnknownTotalPage,
  samePagePosition,
  SdTablePagePosition,
  SdTableShownPage,
} from './services/table-paging/unknown-total.util';
import {
  buildTableSkeleton,
  resolveTableLoading,
  SdTableLoadingView,
  pixelLength,
  skeletonFillRows,
  TABLE_GENERIC_SKELETON,
  TABLE_SKELETON_ROWS,
  TableRefreshTimer,
  tableLoadingView,
  TableSkeletonCell,
} from './services/table-loading/table-loading.util';
import {
  SdConvertToPagingReq,
  SdTableFilterRequest,
  SdTableOptionFilter,
  TableFilterConfiguration,
  TableFilterRegister,
} from './services/table-filter/table-filter.model';

import { CdkColumnDef } from '@angular/cdk/table';
import { CdkDrag, CdkDragDrop, CdkDropList, DragDropModule } from '@angular/cdk/drag-drop';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatRadioModule } from '@angular/material/radio';
import { SdButton, SdButtonItem } from '@sdcorejs/angular/components/button';
import { SdDataState, SdDataStateTemplateDirective } from '@sdcorejs/angular/components/data-state';
import { cloneReadRequest, SdReadChannel, SdReadState } from '@sdcorejs/angular/utilities/read-state';
import { SdQuickAction } from '@sdcorejs/angular/components/quick-action';
import { SdHoverCopyDirective, SdScrollDirective } from '@sdcorejs/angular/directives';
import { SdSafeHtmlPipe, SdFormatDatePipe, SdFormatDatetimePipe, SdFormatNumberPipe } from '@sdcorejs/angular/pipes';
import { EMPTY_STR } from '@sdcorejs/utils/constants';
import { AggregateRenderHost, SdAggregateRowsPipe } from './pipes/sd-aggregate-rows.pipe';
import { AggregateSnapshot, buildAggregateSnapshot } from './services/table-aggregate.util';
import { SdTableAggregateOperation, SdTableAggregateResult } from './models/table-aggregate.model';
import { SdAggregateLayoutDirective, SdTableFooterRowDefDirective } from './directives/sd-aggregate-layout.directive';

import { Filter, Operator } from '@sdcorejs/utils/models';
import { Utilities } from '@sdcorejs/utils/fns';
import { ArrayUtilities } from '@sdcorejs/utils/fns';

import { ColumnFilterComponent, ColumnTitleComponent, MobileFilterComponent } from './components';
import { ConfigComponent, ConfigFilterSetup } from './components/config/config.component';
import { DesktopCellComponent } from './components/desktop-cell/desktop-cell.component';
import { DesktopCommand } from './components/command/desktop-command.component';
import { SdPopupExport } from './components/popup-export/popup-export.component';
import { SelectorActionComponent } from './components/selector-action/selector-action.component';
import {
  DEFAULT_TABLE_CONFIG,
  ISdTableConfiguration,
  resolveTableColumnOperators,
  resolveTableConfiguration,
  SD_TABLE_CONFIGURATION,
  SD_TABLE_LAYOUT,
} from './configurations';
import { SdColumnResizeDirective, StickyShadowDirective } from './directives';
import { SdTableItem } from './models/table-item.model';
import { ConfiguredTable, ConfiguredTableResult } from './models/table-option-config.model';
import { SdGroupPipe } from './pipes/sd-group.pipe';
import { SdTreePipe } from './pipes/sd-tree.pipe';
import { SdTableRowLabelPipe } from './pipes/sd-row-label.pipe';
import { SdTableExportContext, TableExportService, TableFormatService } from './services';
import { ConfigService } from './services/config.service';
import { sdTableHasCustomSetup } from './services/config-custom.util';
import { buildColumnWidthMap } from './services/column-width.util';
import { leafColumns } from './services/column-leaf.util';
import {
  SdTableUrlStateContext,
  SdTableUrlState,
  parseTableQueryState,
  serializeTableQueryState,
} from './services/table-query-params/table-query-params.util';
import { ɵsdQueryParamState } from '@sdcorejs/angular/services/query-params';
import { filterLocalItems } from './services/table-local/table-local.util';
import { canSortReorder, isReorderDisabled as isReorderItemDisabled, reorderTableItems } from './services/table-reorder/table-reorder.util';
import {
  applyDefaultSelected,
  buildGroupHeaderContext,
  getSelectedRowData,
  getSelectionRows,
  resolveSelectAllState,
  restorePreservedSelection,
  SdGroupHeaderHost,
  syncGroupSelectionMeta,
  syncPreservedSelection,
} from './services/table-selection/table-selection.util';
import { prepareTableSelection, resolveSelectAllVisible } from './services/table-selection/selection-action.util';
import { SdTableFilterService } from './services/table-filter/table-filter.service';
import {
  clearTreeChildCache,
  collectFormattedTreeRows,
  countVisibleTreeRows,
  flattenDataTree,
  getChildrenFromData,
  getChildrenKey,
  getVisibleChildrenData,
  hasLazyChildren,
  initTreeMeta,
  isLazyTree,
  resolveHasChildren,
  saveTreeExpandState,
} from './services/tree/tree.util';
import { type I18nKey, I18nService, SdTranslatePipe } from '@sdcorejs/angular/i18n';
import { SdIcon } from '@sdcorejs/angular/modules/icon';

/** Internal title-only sort control. The semantic header cell owns aria-sort. */
@Directive({
  selector: '[sdTableSortHeader]',
  standalone: true,
  host: {
    class: 'sd-table-sort-header',
    role: 'button',
    '[attr.data-sort-id]': 'id',
    '[attr.tabindex]': 'sort.disabled ? -1 : 0',
    '[attr.aria-disabled]': 'sort.disabled ? "true" : null',
    '(click)': 'activate()',
    '(keydown)': 'onKeydown($event)',
  },
})
class SdTableSortHeaderDirective implements MatSortable, OnInit, OnDestroy {
  @Input({ required: true, alias: 'sdTableSortHeader' }) id!: string;
  start!: SortDirection;
  disableClear!: boolean;
  readonly sort = inject(MatSort);

  ngOnInit(): void {
    this.sort.register(this);
  }

  ngOnDestroy(): void {
    this.sort.deregister(this);
  }

  activate(): void {
    if (!this.sort.disabled) this.sort.sort(this);
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    this.activate();
  }
}

// why: tên cũ `MatPaginatorIntlCro` là vết copy-paste từ ví dụ locale Croatia — lớp này chỉ phục vụ
// nhãn phân trang của `<sd-table>` (VI/EN), không liên quan gì tới tiếng Croatia. Tên cũ lại còn
// mang tiền tố `Mat`, dễ bị hiểu nhầm là API của Angular Material thay vì export public của lib này.
interface ServerReadRequest<T> {
  filter: SdTableFilterRequest;
  paging: Parameters<Extract<SdTableOption<T>, { type: 'server' }>['items']>[1];
  option: Extract<SdTableOption<T>, { type: 'server' }>;
  valid: () => boolean;
}

interface TableReadResult<T> {
  items: SdTableItem<T>[];
  filteredItems?: SdTableItem<T>[];
  aggregateComplete?: boolean;
  total: number;
  /** Unknown-total mode: whether the loader proved a next page. */
  hasMore?: boolean;
  /** Page the read asked for; committed as the shown page by a successful unknown-total render. */
  page?: SdTablePagePosition;
  readRevision?: number;
}

interface ScheduledTableRead {
  force: boolean;
  revision: number;
  delay: number;
  source: 'filter' | 'read' | 'page';
}

@Injectable()
export class SdTablePaginatorIntl extends MatPaginatorIntl {
  readonly #i18n = inject(I18nService);
  readonly #totalFormat = computed(() => new Intl.NumberFormat(this.#i18n.locale()));

  constructor() {
    super();
    // Keep Material's names until the lazy catalog is available. An initialized host
    // must also be able to read the translated names synchronously, before the first effect.
    const label = (key: I18nKey, fallback: string) => {
      const text = this.#i18n.t(key);
      return text.trim() && text !== key ? text : fallback;
    };
    const labels = computed(() => ({
      firstPageLabel: label('core.component.table.paginator.first-page', this.firstPageLabel),
      lastPageLabel: label('core.component.table.paginator.last-page', this.lastPageLabel),
      itemsPerPageLabel: label('core.component.table.paginator.items-per-page', this.itemsPerPageLabel),
      nextPageLabel: label('core.component.table.paginator.next-page', this.nextPageLabel),
      previousPageLabel: label('core.component.table.paginator.previous-page', this.previousPageLabel),
    }));
    let current = labels();
    Object.assign(this, current);
    effect(() => {
      const next = labels();
      if (next === current) return;
      current = next;
      Object.assign(this, next);
      untracked(() => this.changes.next());
    });
  }

  override getRangeLabel = (page: number, pageSize: number, length: number) => {
    if (length === 0 || pageSize === 0) {
      return '';
    }
    const from = page * pageSize + 1;
    const to = from + (length - page * pageSize > pageSize ? pageSize : length - page * pageSize) - 1;
    return `${from}-${to}/${this.#totalFormat().format(length)}`;
  };
}

/** Mảng rỗng dùng chung — tránh cấp phát `[]` mới trong binding mỗi CD pass. */
const EMPTY_COMMANDS: SdTableCommand[] = [];

@Component({
  selector: 'sd-table',
  templateUrl: './table.component.html',
  styleUrls: ['./table.component.scss', 'table-sticky-shadow.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('detailExpand', [
      state('collapsed', style({ height: '0', minHeight: '0', visibility: 'hidden' })),
      state('expanded', style({ height: '*', visibility: 'visible' })),
      transition('expanded <=> collapsed', animate('225ms cubic-bezier(0.4, 0.0, 0.2, 1)')),
    ]),
  ],
  host: {
    '[attr.data-autoid]': 'autoId()',
    tabindex: '0',
    '[attr.data-loading]': 'loading() ? "true" : "false"',
    '[attr.data-loading-view]': 'loadingView()',
    '[attr.data-filter-mode]': 'effectiveFilterMode()',
    '[class.sd-table--fill]': 'fill()',
    '[class.sd-table--cards]': 'mobileCards()',
  },
  providers: [
    DatePipe,
    DecimalPipe,
    CdkColumnDef,
    SdTableFilterService,
    TableFormatService,
    TableExportService,
    ConfigService,
    {
      provide: MatPaginatorIntl,
      useClass: SdTablePaginatorIntl,
    },
  ],
  imports: [
    SdIcon,
    SdDataState,
    SdDataStateTemplateDirective,
    CommonModule,
    FormsModule,

    MatPaginatorModule,
    MatTableModule,
    MatSortModule,
    MatButtonModule,
    MatCheckboxModule,
    MatRadioModule,
    DragDropModule,
    SdButton,
    SdButtonItem,
    DesktopCommand,
    DesktopCellComponent,
    ColumnTitleComponent,
    TableSearchBarComponent,
    SdQueryBar,
    ConfigComponent,
    ColumnFilterComponent,
    MobileFilterComponent,
    SdGroupPipe,
    SdTreePipe,
    SdTableRowLabelPipe,
    SdAggregateRowsPipe,
    SdAggregateLayoutDirective,
    SdTableFooterRowDefDirective,
    SdSafeHtmlPipe,
    SdScrollDirective,
    SdHoverCopyDirective,
    SelectorActionComponent,
    StickyShadowDirective,
    SdColumnResizeDirective,
    SdTableSortHeaderDirective,
    SdTranslatePipe,
    SdTableMobileCardsComponent,
    SdTableMobileFilterChipsComponent,
    SdTablePullRefreshComponent,
    SdTableMobileToolsSheetComponent,
    SdTableMobileSortSheetComponent,
    SdTableUnknownTotalPaginator,
  ],
})
export class SdTable<T = unknown> implements AfterViewInit, DoCheck, OnDestroy {
  // ... (Giữ nguyên toàn bộ phần khai báo biến, constructor, lifecycle hooks và các hàm filter, load, export, v.v...)
  // ==========================================
  // 1. SIGNAL INPUTS
  // ==========================================
  autoIdInput = input<string | undefined | null>(undefined, { alias: 'autoId' });
  autoId = computed(() => (this.autoIdInput() ? `components-table-${this.autoIdInput()}` : undefined));
  option = input.required<SdTableOption<T>>();
  /** Hide the integrated error region while retaining read state, events and retry. */
  readonly hideReadError = input(false, { transform: booleanAttribute });
  /**
   * Ghi bộ lọc (từ khoá, các ô của `filter.search`, lọc dưới cột và operator), sort và trang lên query param
   * `table-<autoId>`, rồi đọc lại khi mở link — copy link giữ đúng bảng đang xem. Cần `autoId`. State mặc định thì param
   * bị xoá. Mặc định tắt.
   */
  readonly syncQueryParams = input(false, { transform: booleanAttribute });
  readonly sdReadStateChange = output<SdReadState>();
  /**
   * Fires when a custom `sdDataStateTemplate` calls its `action()` context function (an empty or error state button such
   * as "Create order"). Same meaning as `sdAction` of `sd-data-state`.
   */
  readonly sdDataStateAction = output<void>();
  readonly #read = new SdReadChannel('TABLE', state => {
    if (!this.#destroyed) {
      this.loadError.set(state.status === 'error');
      this.sdReadStateChange.emit(state);
    }
  });
  readonly readState = this.#read.state;
  readonly dataStateTemplate = contentChild(SdDataStateTemplateDirective);
  #destroyed = false;
  #failedRead?: ServerReadRequest<T>;

  // ==========================================
  // 2. SIGNAL QUERIES
  // ==========================================
  table = viewChild(MatTable);
  configComponent = viewChild(ConfigComponent);
  sdPopupExport = viewChild(SdPopupExport);
  scroll = viewChild(SdScrollDirective);
  quickAction = viewChild(SdQuickAction);
  mobileFilter = viewChild(MobileFilterComponent);
  paginator = viewChild(MatPaginator);
  sort = viewChild(MatSort);

  sdSubInformation = contentChild(SdTableExpandDefDirective);
  sdGroupDef = contentChild(SdTableGroupDefDirective);
  sdCellDefs = contentChildren(SdTableCellDefDirective);
  /** Nội dung tuỳ chọn cho ô header của cột command (mặc định ô này để trống). */
  sdCommandHeaderDef = contentChild(SdTableCommandHeaderDefDirective);
  readonly sdSearchRightDef = contentChild(SdTableSearchRightDefDirective);
  sdFooterDefs = contentChildren(SdMaterialFooterDefDirective);
  sdFilterDefs = contentChildren(SdTableFilterDefDirective);
  sdTitleDefs = contentChildren(SdTableTitleDefDirective);
  readonly sdRowMobileDef = contentChild<SdTableRowMobileDefDirective<T>>(SdTableRowMobileDefDirective, { descendants: false });
  readonly isMobile = inject(SdViewportService).isMobile;
  /**
   * Body of the phone cards, by priority: `sdTableRowMobileDef`, then `mobile.template` (a template or `{ data }`),
   * then `SD_TABLE_CONFIGURATION.mobile.autoTemplate`. `undefined`: phones show the desktop table.
   */
  protected readonly mobileBody = computed<SdTableMobileBody<T> | undefined>(() => {
    const directive = this.sdRowMobileDef();
    const template = this.tableOption()?.mobile?.template;
    if (directive) {
      if (template !== undefined && template !== false)
        untracked(() =>
          warnMobileOnce(this, 'directive-and-template', 'sdTableRowMobileDef and mobile.template are both set; the directive is used.')
        );
      return { kind: 'template', templateRef: directive.templateRef };
    }
    if (template === false) return undefined;
    if (template instanceof TemplateRef) return { kind: 'template', templateRef: template };
    if (template && typeof template === 'object' && typeof template.data === 'function')
      return { kind: 'data', layout: template.layout, data: template.data };
    if (template !== undefined && template !== null) {
      untracked(() =>
        warnMobileOnce(this, 'template', 'mobile.template must be a TemplateRef, { data } or false; the desktop table is used.', template)
      );
      return undefined;
    }
    return this.tableConfiguration?.mobile?.autoTemplate ? { kind: 'auto' } : undefined;
  });
  readonly mobileCards = computed(() => this.isMobile() && !!this.mobileBody());
  /**
   * The footer settings button carries a dot while the table uses a setup of its own: stored columns that differ from
   * the option (settings modal or a resize on the table), filters of the search bar turned on or off against their
   * `invisible`, or a stored filter mode that differs from `filter.mode`.
   */
  readonly hasCustomSetup = computed(() =>
    sdTableHasCustomSetup({
      option: this.tableOption(),
      configuration: this.#configuredTable(),
      filterConfiguration: this.filterSession.configuration(),
    })
  );

  // ==========================================
  // 3. COMPUTED FROM QUERIES
  // ==========================================
  cellDef = computed(() => {
    const map: Record<string, SdTableCellDefDirective> = {};
    for (const def of this.sdCellDefs()) {
      const field = def.sdTableCellDef();
      if (field) map[field] = def;
    }
    return map;
  });

  footerDef = computed(() => {
    const map: Record<string, SdMaterialFooterDefDirective> = {};
    for (const def of this.sdFooterDefs()) {
      const field = def.sdTableFooterDef();
      if (field) map[field] = def;
    }
    return map;
  });

  hasFooter = computed(() => Object.keys(this.footerDef()).length > 0);
  readonly mobileColumns = computed<SdTableColumn[]>(() => {
    const config = this.configuration();
    return [...(config?.firstColumns ?? []), ...(config?.secondColumns ?? [])].filter(column => column.type !== 'children');
  });
  readonly mobileFooterColumns = computed(() => {
    const config = this.configuration();
    const footers = this.footerDef();
    return [...(config?.firstColumns ?? []), ...(config?.secondColumns ?? [])].filter(
      column => !!footers[column.field] && config?.displayedFooters.includes(column.field)
    );
  });

  titleDef = computed(() => {
    const map: Record<string, SdTableTitleDefDirective> = {};
    for (const def of this.sdTitleDefs()) {
      const field = def.sdTableTitleDef();
      if (field) map[field] = def;
    }
    return map;
  });

  // ==========================================
  // 4. SIGNAL STATE
  // ==========================================
  tableOption = signal<SdTableOption<T> | undefined>(undefined);
  configuration = signal<ConfiguredTableResult | undefined>(undefined);

  items = signal<SdTableItem<T>[]>([]);
  selectedTableItems = signal<SdTableItem<T>[]>([]);
  /** Record count of a known-total table; stays `undefined` with `paginate.total: 'unknown'`. */
  total = signal<number | undefined>(undefined);

  loading = signal(false);
  loadError = signal(false);

  /** `paginate.total: 'unknown'` on a server table. */
  readonly unknownTotal = computed(() => isUnknownTotal(this.tableOption()));
  // why: unknown-total paging separates the page a read asks for from the page whose rows are on
  // screen. Requests use the target; range, row numbers and Next only use the shown page, which a
  // successful render alone may write, so a failed or stale read can never relabel the rows.
  readonly #pageTarget = signal<SdTablePagePosition | undefined>(undefined);
  readonly #shownPage = signal<SdTableShownPage | undefined>(undefined);
  /** A read is waiting in the schedule (debounce) and has not started loading yet. */
  readonly #readScheduled = signal(false);

  /** `option.loading`, then `SD_TABLE_CONFIGURATION.loading`, then the defaults, field by field. */
  readonly loadingSettings = computed(() => resolveTableLoading(this.tableOption()?.loading, this.tableConfiguration?.loading));
  readonly #refresh = new TableRefreshTimer((callback, ms) => {
    // why: a waiting timer outside the zone keeps it stable (whenStable, hydration); the callback runs inside it,
    // so its signal write also renders in zone apps that ignore changes outside the zone.
    const id = this.#zone.runOutsideAngular(() => setTimeout(() => this.#zone.run(callback), ms));
    return () => clearTimeout(id);
  });
  /** The skeleton showed for a read that a scheduled read now replaces (sort, page, filter during the read). */
  readonly #skeletonHeld = signal(false);
  /**
   * Nothing to show yet but something is on its way: the configuration (column lookups) is not ready, the first
   * read of the option waits in the schedule, or a read replaces one that showed the skeleton. Without it the
   * empty-state block shows during that debounce.
   */
  readonly #readPending = computed(
    () =>
      this.readState().status !== 'error' &&
      (!this.configuration() ||
        (this.#readScheduled() && ((this.total() === undefined && this.#shownPage() === undefined) || this.#skeletonHeld())))
  );
  /**
   * What the loading layer draws (host `data-loading-view`). Derived only; `loading()`, `data-loading` and
   * `aria-busy` keep following every read at once.
   */
  readonly loadingView = computed<SdTableLoadingView>(() =>
    tableLoadingView({
      skeleton: this.loadingSettings().skeleton,
      loading: this.loading(),
      pending: this.#readPending(),
      scheduled: this.#readScheduled(),
      rows: this.items().length > 0,
      refresh: this.#refresh.shown(),
    })
  );
  readonly #liveMessage = signal('');
  /** Text of the `.sd-table-live` status region: "loading" once the loading layer shows, then the result. */
  protected readonly liveMessage = this.#liveMessage.asReadonly();
  #liveLoading = false;
  /**
   * i18n key of the empty block on screen, for the status region: the title of the default block, also under a
   * custom `sdDataStateTemplate`; `undefined` while rows, a read, the loading layer or an error region show.
   */
  readonly #emptyKey = computed(() => {
    const status = this.readState().status;
    const noRows = status !== 'error' && !this.loading() && !this.total() && !this.items().length && this.loadingView() === 'none';
    if (!noRows || (this.loadError() && !(status === 'empty' && this.dataStateTemplate()))) return undefined;
    if (this.isFiltered()) return 'core.component.table.no-results';
    return this.requireFiltered() ? 'core.component.table.choose-filter-hint' : 'core.component.table.no-data';
  });
  /** Text of that block for the status region: the required hint wins over the title, as on screen. */
  readonly #emptyText = computed(() => {
    const key = this.#emptyKey();
    if (!key) return '';
    return this.requiredHint() || this.#i18n.t(key);
  });
  /** Rows that fill a table with a fixed height, measured when the skeleton shows. */
  readonly #skeletonFill = signal<number | undefined>(undefined);
  /** Skeleton rows of the desktop table (`matNoDataRow`) while `loadingView()` is `skeleton`; empty otherwise. */
  protected readonly skeleton = computed<TableSkeletonCell[][]>(() => {
    const config = this.configuration();
    if (!config || this.loadingView() !== 'skeleton') return [];
    const columns = new Map([...config.firstColumns, ...config.secondColumns].map(column => [column.field, column]));
    const cellDef = this.cellDef();
    const pageSize = this.tableOption()?.paginate?.pageSize;
    const rows =
      this.loadingSettings().skeletonRows ??
      this.#skeletonFill() ??
      Math.min(TABLE_SKELETON_ROWS, pageSize && pageSize > 0 ? pageSize : TABLE_SKELETON_ROWS);
    return buildTableSkeleton(
      config.displayedColumns.map(field => {
        const column = columns.get(field);
        return {
          field,
          type: column?.type,
          align: column?.align,
          badge: !!column && 'useBadge' in column && !!column.useBadge,
          template: !!column?.cell?.templateRef || !!cellDef[field],
        };
      }),
      rows
    );
  });
  /** What the table shows before its configuration is ready: 5 rows × 4 bars, without a header. */
  protected readonly genericSkeleton = TABLE_GENERIC_SKELETON;
  readonly unknownTotalPager = computed<SdTableUnknownTotalPagerState | undefined>(() => {
    if (!this.unknownTotal()) return undefined;
    const target = this.#unknownTarget();
    const shown = this.#shownPage();
    const busy = this.loading() || this.#readScheduled();
    const settled = this.readState().status !== 'error' && samePagePosition(shown, target);
    const offset = shown ? shown.pageIndex * shown.pageSize : 0;
    return {
      pageIndex: target.pageIndex,
      pageSize: target.pageSize,
      // why: rows stay on screen while the next page loads and are removed when it fails, so the
      // range follows the rendered rows of the shown page, never the target.
      range: shown?.count && this.items().length ? { from: offset + 1, to: offset + shown.count } : undefined,
      hasPrevious: !busy && target.pageIndex > 0,
      hasNext: !busy && settled && !!shown?.hasMore,
      busy,
    };
  });
  /** Hidden until a page has loaded, and while the first page is the only page (same rule as `total <= pageSize`). */
  readonly unknownTotalPagerVisible = computed(() => !!this.#shownPage() && this.knownRowCount() === undefined);
  /**
   * Size of the whole result when it is known: the total, or an unknown-total result whose first page is
   * the only page. Drives `filter.hideInlineFilter: 'auto'`.
   */
  readonly knownRowCount = computed(() => {
    if (!this.unknownTotal()) return this.total();
    const shown = this.#shownPage();
    return shown && shown.pageIndex === 0 && !shown.hasMore && this.#unknownTarget().pageIndex === 0 ? shown.count : undefined;
  });
  /** Rows of a single-page unknown-total result, for the "Đang hiển thị" summary. */
  readonly unknownTotalSingleCount = computed(() =>
    this.unknownTotal() && !this.unknownTotalPagerVisible() && this.items().length ? (this.#shownPage()?.count ?? 0) : 0
  );
  readonly aggregateSnapshot = signal<AggregateSnapshot<T>>({ groups: new Map(), branches: new Map() });
  readonly aggregateRenderHost: AggregateRenderHost<T> = { rows: new WeakMap(), indices: new WeakMap(), ordinals: new WeakMap() };
  #aggregateFilteredItems: SdTableItem<T>[] = [];
  #aggregateReady = false;
  #aggregateScopeComplete = false;
  readonly #aggregateLoadedChildren = new Set<T>();
  readonly #layoutColumns = computed(() => {
    const config = this.configuration();
    if (!config) return [];
    const commandRight = this.tableOption()?.command?.align === 'right';
    const columns = new Map([...config.firstColumns, ...config.secondColumns].map(column => [column.field, column]));
    return config.displayedColumns.map(field => ({
      field,
      column: columns.get(field),
      hidden: columns.get(field)?.type === 'children',
      sticky: !!config.fixedColumn[field] || field === 'sdSelection' || field === 'sdIndex' || (field === 'sdCommand' && !commandRight),
      stickyEnd: field === 'sdSubInformationAction' || (field === 'sdCommand' && commandRight),
    }));
  });
  readonly aggregateColumns = computed(() => this.#layoutColumns().map(column => ({ ...column, id: `sdAggregate-${column.field}` })));
  readonly aggregateColumnIds = computed(() => this.aggregateColumns().map(column => column.id));
  // why: filter có hàng riêng để title rowspan căn giữa mà không kéo control lệch theo.
  readonly headerFilterColumns = computed(() =>
    this.#layoutColumns()
      .filter(column => !column.hidden)
      .map(column => ({ ...column, id: `sdFilter-${column.field}` }))
  );
  readonly headerFilterColumnIds = computed(() => this.headerFilterColumns().map(column => column.id));
  isSelectAll = signal(false);
  isSelectIndeterminate = signal(false);
  readonly sortState = signal<{ active: string; direction: SortDirection }>({ active: '', direction: '' });
  /**
   * Columns of the phone sort sheet: sortable leaf columns of the option in their order, `invisible` and
   * settings-hidden ones included, `hidden: true` ones left out (handoff table-mobile 6), with the settings title when
   * the column is on screen.
   */
  readonly mobileSortColumns = computed(() => {
    const configured = new Map(this.mobileColumns().map(column => [column.field, column]));
    const state = this.sortState();
    return leafColumns(this.tableOption()?.columns ?? [])
      .filter(column => column.sortable && !column.hidden)
      .map(column => {
        const shown = configured.get(column.field) ?? column;
        return {
          field: column.field as string,
          title: (typeof shown.title === 'string' ? shown.title : shown.title?.title) || column.field,
          direction: state.active === column.field ? state.direction : '',
        };
      });
  });
  /** The phone shows a sort chip / button: `sort.enable` and at least one sortable column. */
  protected readonly mobileSortAvailable = computed(() => !!this.tableOption()?.sort?.enable && this.mobileSortColumns().length > 0);
  /** Accessible name of the phone sort chip / button: "Sort", or the column and direction while sorted. */
  protected readonly mobileSortLabel = computed(() => {
    const state = this.sortState();
    const column = state.direction ? this.mobileSortColumns().find(entry => entry.field === state.active) : undefined;
    if (!column) return this.#i18n.t('core.component.table.mobile.sort');
    const direction = this.#i18n.t(`core.component.table.mobile.sort-${state.direction}`);
    return this.#i18n.t('core.component.table.mobile.sort-active', { column: column.title, direction });
  });

  /**
   * Tools sheet of the phone (⋮): export and settings. Filter, sort and reload live in the chip row, the sort sheet and
   * pull to refresh. The exports are laid out flat (two at most).
   */
  readonly mobileToolsActions = computed<SdTableMobileAction[]>(() => {
    const option = this.tableOption();
    if (!option) return [];
    const t = (key: string) => this.#i18n.t('core.component.table.' + key);
    const actions: SdTableMobileAction[] = [];
    const exporting = option.export;
    if (exporting && this.items().length) {
      if (exporting.type === 'custom')
        actions.push({ key: 'tool-export', title: this.exportTitle(), icon: 'download', run: () => this.exportCustom() });
      else if (exporting.visible) {
        const disabled = this.exporting();
        if (exporting.visible === 'ALL' || exporting.visible === 'EXCEL')
          actions.push({ key: 'tool-export-excel', title: t('export-excel'), icon: 'table_view', disabled, run: () => this.exportExcel() });
        if (exporting.visible === 'ALL' || exporting.visible === 'CSV')
          actions.push({ key: 'tool-export-csv', title: t('export-csv'), icon: 'description', disabled, run: () => this.exportCSV() });
      }
    }
    if (this.configComponent())
      actions.push({
        key: 'tool-config',
        title: t('setup-short'),
        icon: 'settings',
        closeBeforeRun: true,
        run: () => this.configComponent()?.open(),
      });
    return actions;
  });

  readonly pageRevision = signal(0);
  readonly dataRevision = signal(0);

  /**
   * Checkbox "chọn tất cả" ở header có hiển thị không.
   *
   * why: trước đây là `_items | selectionVisibleSelectAll: … | async` — pipe `async`
   * với `await setTimeout(500)` bên trong. Sleep đó CHE một vấn đề thứ tự
   * change-detection: pipe đọc `meta.selector.actions`, mảng chỉ được `SdSelectionVisiblePipe`
   * ghi khi cell BODY render, mà CDK dựng header TRƯỚC body → pass đầu luôn đọc ra rỗng.
   * Hệ quả: checkbox hiện trễ 500ms, và vì `transform` là `async` nên MỖI lần re-eval lại
   * trả một Promise mới + đặt thêm một timer không ai dọn. Computed tự tính từ
   * `items()` + `selector` nên không phụ thuộc pipe nào chạy trước → bỏ hẳn timer.
   */
  visibleSelectAll = computed(() => {
    this.selectedTableItems();
    this.treeRevision();
    return resolveSelectAllVisible(
      this.#getSelectionRows().filter(row => row.meta.selector?.selectable),
      this.tableOption()?.selector
    );
  });

  /**
   * Danh sách command của row, memoize theo option.
   * why: template cũ bind `_tableOption.command?.commands || _tableOption.commands || []`
   * — nhánh `[]` cấp phát mảng MỚI mỗi CD pass và đẩy vào `input()` của `desktop-command`,
   * làm child OnPush bị đánh dấu dirty mỗi pass cho từng dòng.
   */
  rowCommands = computed(() => {
    const opt = this.tableOption();
    return opt?.command?.commands || opt?.commands || EMPTY_COMMANDS;
  });

  isFiltered = signal(false);
  requireFiltered = signal(false);

  #tableId = Utilities.generateUuid();
  filterRegister!: TableFilterRegister;

  // ==========================================
  // LỌC: một phiên lọc cho Search bar, lọc dưới cột, Query bar, Thiết lập và giao diện điện thoại
  // ==========================================
  /**
   * Dạng lọc đã chọn: lựa chọn đã lưu của người dùng (trừ khi `filter.modeSelectable` là `false`), rồi `filter.mode` sau
   * khi gộp `SD_TABLE_CONFIGURATION.filter.mode`.
   */
  readonly filterMode = computed<NonNullable<SdTableOptionFilter['mode']>>(() => {
    const filter = this.tableOption()?.filter;
    return (filter?.modeSelectable !== false ? this.filterSession.configuration()?.mode : undefined) ?? filter?.mode ?? 'search-bar';
  });
  /** Dạng lọc đang hiển thị: điện thoại không có Query bar. */
  readonly effectiveFilterMode = computed<NonNullable<SdTableOptionFilter['mode']>>(() =>
    this.isMobile() ? 'search-bar' : this.filterMode()
  );
  /** Query bar thay Search bar và lọc dưới cột. */
  readonly queryBarMode = computed<boolean>(() => this.effectiveFilterMode() === 'query-bar' && !this.tableOption()?.filter?.disabled);
  /** Field của các cột lá đang hiện, theo thứ tự trên bảng; `undefined` khi chưa có cấu hình cột. */
  readonly #shownColumns = computed<ReadonlySet<string> | undefined>(
    () => {
      const config = this.configuration();
      return config && new Set(leafColumns([...config.firstColumns, ...config.secondColumns]).map(column => column.field));
    },
    // why: đổi độ rộng cột cũng phát cấu hình mới; danh sách cột y nguyên thì điều kiện trên thanh không phải dựng lại.
    { equal: (a, b) => a === b || (!!a && !!b && [...a].join('\n') === [...b].join('\n')) }
  );
  readonly #shownColumn = computed(() => {
    const shown = this.#shownColumns();
    return (field: string): boolean => !shown || shown.has(field);
  });
  /** Nơi duy nhất giữ phần đang nhập và ghi vào `filterRegister`. */
  protected readonly filterSession: SdTableFilterSession = new SdTableFilterSession({
    filter: computed(() => this.tableOption()?.filter),
    columns: computed(() => this.tableOption()?.columns),
    view: computed<TableFilterView>(() => (this.isMobile() ? 'mobile' : this.effectiveFilterMode())),
    shownColumn: this.#shownColumn,
    filterDefs: computed(() => new Set(this.sdFilterDefs().map(def => def.sdTableFilterDef()))),
    dates: inject(SdDateTimeService),
    onDropped: titles => this.#notifyService.info(this.#i18n.t('core.component.table.filters-dropped', { titles: titles.join(', ') })),
  });
  /** Giá trị đang nhập ở các ô lọc dưới cột; luôn là một object, ô lọc và template sửa tại chỗ. */
  readonly columnFilter: Record<string, any> = this.filterSession.values.columnFilter;
  readonly columnOperator: Record<string, Operator> = this.filterSession.values.columnOperator;

  /** Hàng đầu trên điện thoại có gì để hiện: ô từ khoá, ô chọn bắt buộc, hoặc slot phải. */
  protected readonly mobileSearchRow = computed(
    () =>
      this.isMobile() &&
      !!this.filterSession.searchOption() &&
      (this.filterSession.keyword() || !!this.filterSession.rowFields().length || !!this.sdSearchRightDef())
  );
  /** Card có một hàng lọc nằm liền trên bảng: hàng đó mang góc bo trên của card thay cho bảng. */
  protected readonly filterRowVisible = computed(() =>
    this.queryBarMode() ? !!this.queryBarOption() : this.filterSession.row() || (this.mobileSearchRow() && !this.mobileCards())
  );

  /**
   * Tab "Bộ lọc" của modal Thiết lập: dạng lọc và những ô hiện trên Search bar. Không có tab khi `filter.disabled`, trên
   * điện thoại, khi bảng không có bộ lọc nào, hoặc khi không chọn được dạng lọc mà cũng không có ô nào. `barBlockedBy`: ô
   * bắt buộc mà Query bar không hiện được; chọn Query bar thì bảng không đọc được dữ liệu mà người dùng không có chỗ nhập.
   */
  protected readonly configFilter = computed<ConfigFilterSetup | undefined>(() => {
    const filter = this.tableOption()?.filter;
    if (!filter || filter.disabled || this.isMobile()) return undefined;
    const session = this.filterSession;
    const filters = session.searchFields();
    if (!session.searchOption() && session.fields().every(field => field.appOwned)) return undefined;
    const modeSelectable = filter.modeSelectable !== false;
    if (!modeSelectable && !filters.length) return undefined;
    return {
      mode: filter.mode ?? 'search-bar',
      storedMode: session.configuration()?.mode,
      modeSelectable,
      filters: filters.map(({ field: { field, title, required }, shown }) => ({ field, title, required, shown })),
      barBlockedBy: filters.filter(({ field }) => field.required && !field.appOwned && !!field.offBar).map(({ field }) => field.title),
    };
  });

  readonly queryBar = viewChild(SdQueryBar);
  /** Chip và từ khoá trên thanh: bản chiếu của phần đang nhập trong phiên lọc, cộng những chip còn trống. */
  readonly barFilters = signal<Filter[]>([]);
  readonly barSearch = signal('');
  /** Chip trên thanh đang theo phiên bản nào của phiên lọc; `undefined` là chưa dựng. */
  #barSynced?: { ctx: SdTableQueryContext; rebuilt: number };
  #barWarned = false;
  /** Id of the required hint in the empty block; `aria-describedby` of empty required chips and of the keyword box. */
  readonly requiredHintId = `sd-table-${Utilities.generateUuid()}-required-hint`;

  // syncQueryParams: bật sau khi cấu hình + filter register sẵn sàng và state từ URL đã áp cho lần đọc đầu.
  readonly #queryReady = signal(false);
  readonly #queryParamState = ɵsdQueryParamState({
    selector: 'sd-table',
    prefix: 'table',
    enabled: this.syncQueryParams,
    autoId: this.autoIdInput,
    ready: this.#queryReady,
    state: () => {
      // why: paginator không phải signal; các signal dưới đây phát mỗi lần bộ lọc, sort hoặc trang đổi.
      this.filterSession.applied();
      this.sortState();
      this.pageRevision();
      this.#pageTarget();
      if (!this.#queryReady()) return null;
      const context = this.#queryContext();
      return context ? serializeTableQueryState(this.#currentQueryState(), context) : null;
    },
    apply: value => this.#applyQueryState(value),
  });
  /** Column setup the table reads from storage; the settings button dot compares it with the option. */
  readonly #configuredTable = signal<ConfiguredTable | undefined>(undefined);
  #configStorage?: { get: () => ConfiguredTable };

  readonly #filterLabels = computed(() => ({
    filters: this.#i18n.t('core.component.table.query-bar.filters'),
    columns: this.#i18n.t('core.component.table.query-bar.columns'),
  }));

  /** Điều kiện của Query bar và bảng tra nguồn; `undefined` khi bảng không dùng Query bar. */
  readonly queryBarModel = computed<SdTableQueryContext | undefined>(() => {
    const shown = this.#shownColumns();
    if (!this.queryBarMode() || !shown) return undefined;
    // why: thứ tự của danh sách điều kiện là các ô, rồi các cột như trên bảng; cột người dùng đã ẩn đứng cuối.
    const order = new Map([...shown].map((field, index) => [field, index]));
    const rank = ({ kind, field }: TableFilterField): number => (kind === 'search' ? -1 : (order.get(field) ?? order.size));
    return sdTableQueryFields({
      filters: [...this.filterSession.fields()].sort((a, b) => rank(a) - rank(b)),
      search: this.filterSession.searchOption(),
      shownColumn: this.#shownColumn(),
      queryBar: this.tableOption()?.filter?.queryBar,
      labels: this.#filterLabels(),
      cacheValues: this.cacheValues,
      defaultColumnOperator: this.filterSession.defaults().columnOperator,
    });
  });
  readonly #queryBarFields = computed(
    () => {
      const ctx = this.queryBarModel();
      if (!ctx) return [];
      const shown = new Set(sdTableShownQueryFields(ctx, this.filterSession.draft()));
      // why: người dùng vừa xoá trắng chip của một cột đang ẩn thì chip đó còn trên thanh cho tới khi được gỡ.
      const chips = new Set(this.barFilters().map(filter => (filter as { field?: string }).field));
      return ctx.fields.filter(field => shown.has(field) || chips.has(field.key as string));
    },
    { equal: (a, b) => a.length === b.length && a.every((field, index) => field === b[index]) }
  );
  readonly queryBarOption = computed<SdQueryBarOption | undefined>(() => {
    const ctx = this.queryBarModel();
    if (!ctx) return undefined;
    const autoId = this.autoId();
    return {
      autoId: autoId ? `${autoId}-query-bar` : undefined,
      fields: this.#queryBarFields(),
      mode: this.tableOption()?.filter?.queryBar?.editor ?? 'inline',
      density: 'compact',
      showSearch: ctx.search,
      searchPlaceholder: this.filterSession.searchOption()?.placeholder,
      showOperatorOnChip: 'auto',
      appearance: 'flush',
      invalidHintId: this.requiredHintId,
    };
  });

  /** Khoá thanh của các field đang lọc theo giá trị đã áp dụng — icon lọc ở header của chúng luôn hiện. */
  readonly queryBarActiveKeys = computed(() => {
    const ctx = this.queryBarModel();
    return ctx ? sdTableActiveQueryKeys(this.filterSession.applied(), ctx) : new Set<string>();
  });

  /** `aria-haspopup` của icon lọc ở header, theo khoá thanh: cái mà mở field trên thanh sẽ hiện ra. */
  readonly #queryBarTriggerPopups = computed(() => {
    const ctx = this.queryBarModel();
    const editor = this.queryBarOption()?.mode ?? 'popover';
    const chips = new Set(this.barFilters().map(filter => (filter as { field?: string }).field));
    return new Map(ctx?.fields.map(field => [field.key, sdTableQueryTriggerPopup(field, editor, chips.has(field.key))]));
  });

  queryBarTriggerPopup = (key: string) => this.#queryBarTriggerPopups().get(key) ?? null;

  /** `aria-label` của icon lọc ở header: "Lọc theo …" / "Đang lọc theo …". */
  filterTriggerLabel(column: SdTableColumn, active: boolean): string {
    const title = typeof column.title === 'string' ? column.title : column.title?.title || column.field;
    return this.#i18n.t(active ? 'core.component.table.filtering-by' : 'core.component.table.filter-by', { title });
  }

  /** Icon lọc ở header: mở chip của field trên thanh (tạo chip nếu chưa có); đóng popover thì focus về icon. */
  openQueryBarField(key: string, trigger: EventTarget | null): void {
    this.queryBar()?.openField(key, trigger instanceof HTMLElement ? trigger : undefined);
  }

  /** Chip trên thanh vừa đổi. Đang Tìm kiếm hoặc Enter thì phiên chờ `submit()` mà thanh gọi ngay sau đó. */
  onQueryBarFilters(filters: Filter[]): void {
    const previous = this.barFilters();
    this.barFilters.set(filters);
    const ctx = this.queryBarModel();
    if (!ctx) return;
    this.filterSession.replace(editTableFilterByQuery(previous, filters, ctx, this.filterSession.values), {
      wait: this.queryBar()?.ɵsubmitting,
    });
  }

  onQueryBarSearch(term: string): void {
    this.barSearch.set(term);
    const { values } = this.filterSession;
    this.filterSession.replace({ ...values, search: { ...values.search, term } }, { wait: this.queryBar()?.ɵsubmitting });
  }

  protected readonly mobileFilterLabel = computed(() => sdTableMobileFilterLabel(this.#i18n));

  /**
   * Filters of the phone UI (filter sheet, and the chip row with cards): those that are not in the first row, in the fixed
   * order filters, `sdTableFilterDef`, columns. `undefined` on desktop, with `filter.disabled`, or before the configuration
   * is known.
   */
  protected readonly mobileFilterModel = computed<SdTableMobileFilterModel | undefined>(() => {
    const option = this.tableOption();
    const shown = this.#shownColumns();
    if (!this.isMobile() || !option || !shown || option.filter?.disabled) return undefined;
    return sdTableMobileFilterModel({
      filter: option.filter,
      columns: option.columns,
      shownColumn: this.#shownColumn(),
      columnOrder: [...shown],
      filterDefs: this.sdFilterDefs(),
      value: this.filterSession.applied(),
      onRow: new Set(this.filterSession.rowFields().map(field => field.key)),
      labels: this.#filterLabels(),
      cacheValues: this.cacheValues,
      defaultColumnOperator: this.filterSession.defaults().columnOperator,
    });
  });

  /**
   * "Chọn {label} để xem dữ liệu" for the required filters that are still empty, hidden ones included, or `''`. The empty
   * block of the body shows it in place of `choose-filter-hint` (the read is blocked, so that block is on screen): a line
   * under the filter row would push the table down and back up once the value is chosen.
   */
  readonly requiredHint = computed(() => {
    const { filters } = this.filterSession.applied().search;
    const labels = (this.filterSession.searchOption()?.filters ?? [])
      .filter(item => item.required && isEmptyTableFilterValue(filters[item.field]))
      .map(item => item.title);
    return labels.length ? this.#i18n.t('core.component.query-bar.required', { label: labels.join(', ') }) : '';
  });
  key = Utilities.generateUuid();

  /** Operator mặc định của từng cột theo option đang dùng. */
  #defaultColumnOperator: Record<string, Operator> = {};

  #localItems: SdTableItem<T>[] = [];
  #subscription = new Subscription();
  #configurationSubscription?: Subscription;
  #filterRegisterSubscription?: Subscription;
  #optionInstance?: SdTableOption<T>;
  #optionRevision = 0;
  #configurationRevision = 0;
  #configurationReady = false;
  #preparingFilterRequest?: SdTableFilterRequest;
  #hydration?: Promise<void>;
  #retryConfiguration?: () => Promise<void>;
  #pendingReload?: ScheduledTableRead;
  /** Bộ lọc đã áp dụng có thay đổi mà chưa lần đọc nào dùng: rời ô chữ, hoặc áp dụng ngay trước khi đọc. */
  #filterUnread = false;
  #reload = new Subject<ScheduledTableRead | undefined>();
  #loadCompleted = false;

  cacheValues: Record<string, unknown[]> = {};
  #cacheObjValues: Record<string, Record<string, string>> = {};
  #itemIndexMap = new WeakMap<SdTableItem<T>, number>();
  #treeExpandState = new Map<string, boolean>();
  treeRevision = signal(0);
  readonly expandRevision = signal(0);
  // Search ở cấp con (static tree + type 'local'): predicate khớp 1 dòng theo
  // column filter hiện hành. Set ở #filterLocal khi có filter active, đọc lại ở
  // #render/#ensureChildItemsFormatted dùng predicate này để prune + auto-expand các
  // nhánh có node con khớp. undefined = không search → cây render bình thường.
  #treeSearchPredicate?: (data: T) => boolean;
  // Lần render trước có đang ở chế độ search hay không (để xử lý chuyển trạng thái).
  #treeSearchActive = false;

  // 1. Private Services
  #ref = inject(ChangeDetectorRef);
  readonly #zone = inject(NgZone);
  readonly #injector = inject(Injector);

  #configService = inject(ConfigService);
  #gridFilterService = inject(SdTableFilterService);
  #notifyService = inject(SdNotifyService);
  readonly #i18n = inject(I18nService);
  #tableFormatService = inject(TableFormatService);
  #tableExportService = inject(TableExportService);
  readonly #aggregateNumber = inject(SdFormatNumberPipe);
  readonly #aggregateDate = inject(SdFormatDatePipe);
  readonly #aggregateDatetime = inject(SdFormatDatetimePipe);
  readonly #dateTime = inject(SdDateTimeService);

  #refreshAggregate(): void {
    const configuredOption = this.tableOption();
    if (!configuredOption || !this.#aggregateReady) return;
    const inputOption = this.option();
    const option = { ...configuredOption, aggregate: inputOption.aggregate };
    const config = this.configuration();
    const sourceColumns = new Map<string, SdTableColumnNormal<T>>(
      inputOption.columns.flatMap(column => (column.type === 'children' ? column.children : [column])).map(column => [column.field, column])
    );
    const leaves = [...(config?.firstColumns ?? []), ...(config?.secondColumns ?? [])]
      .filter(column => column.type !== 'children')
      .map(column => ({ ...column, aggregate: sourceColumns.get(column.field)?.aggregate })) as SdTableColumnNormal<T>[];
    const roots = (option.aggregate?.scope === 'filtered' && option.type === 'local' ? this.#aggregateFilteredItems : this.items()).map(
      row => row.data
    );
    this.aggregateSnapshot.set(
      buildAggregateSnapshot({
        columns: leaves,
        roots,
        option,
        complete: !this.loadError() && this.#aggregateScopeComplete,
        loadedChildren: this.#aggregateLoadedChildren,
        predicate: this.#treeSearchPredicate,
        format: (value, column, operation) => this.#formatAggregate(value, column, operation),
        diagnose: error => console.error(error),
        dateTime: this.#dateTime,
      })
    );
    this.#ref.markForCheck();
  }

  #formatAggregate(value: SdTableAggregateResult, column: SdTableColumnNormal<T>, operation?: SdTableAggregateOperation): string {
    if (value == null) return EMPTY_STR;
    if (typeof value === 'number') return this.#aggregateNumber.transform(value, operation === 'COUNT' ? 0 : undefined) ?? EMPTY_STR;
    if (value instanceof Date)
      return (column.type === 'datetime' ? this.#aggregateDatetime.transform(value) : this.#aggregateDate.transform(value)) ?? EMPTY_STR;
    return String(value);
  }

  #clearAggregate(): void {
    this.#aggregateReady = false;
    this.aggregateSnapshot.set({ groups: new Map(), branches: new Map() });
  }

  // Expose state signals từ TableExportService cho template binding.
  exporting = this.#tableExportService.exporting;
  exportTitle = this.#tableExportService.exportTitle;

  // 2. Public & Optional Token
  // why: token nhận một cấu hình hoặc mảng cấu hình theo key (multi: true), nên kiểu thật rộng hơn kiểu của token.
  readonly #tableConfigurations = inject<ISdTableConfiguration | ISdTableConfiguration[] | null>(SD_TABLE_CONFIGURATION, {
    optional: true,
  });
  readonly #tableConfiguration = computed(() => resolveTableConfiguration(this.#tableConfigurations, this.tableOption()?.configurationKey));
  /** Cấu hình áp cho bảng này: cấu hình trùng `option.configurationKey` gộp lên cấu hình mặc định của portal. */
  get tableConfiguration(): ISdTableConfiguration | null {
    return this.#tableConfiguration();
  }

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #layout = inject(SD_TABLE_LAYOUT, { optional: true });
  /**
   * Bảng chính của khung trang (sd-page-list): lấp phần chiều cao còn lại, giữ tối thiểu header + 5 dòng. Không áp
   * dụng khi điện thoại hiện thẻ: thẻ nằm theo trang và vùng cuộn của trang cuộn một lần, thay vì cuộn trong một hộp
   * thấp giữa header và paginator (và cuộn lồng với trang khi màn thấp).
   */
  readonly fill = computed(() => {
    const target = this.#layout?.fillTarget();
    return !!target && (target === this.#host || target.contains(this.#host)) && !this.mobileCards();
  });

  constructor() {
    // why: ở chế độ fill bảng co theo chỗ còn lại nhưng vùng dữ liệu giữ tối thiểu header + 5 dòng. Header cao khác
    // nhau (hàng filter dưới cột, header nhóm) và phần cố định của bảng (Search bar, Query bar, thanh chọn,
    // footer) đổi theo cấu hình, nên đo lại mỗi khi DOM của bảng đổi. min-height: auto không dùng được: nó lấy chiều
    // cao của toàn bộ dòng đang có chứ không phải 5 dòng.
    effect(onCleanup => {
      if (!this.fill()) return;
      const host = this.#host;
      const sync = (): void => {
        const data = host.querySelector<HTMLElement>('.c-container > .c-table');
        const head = data?.querySelector<HTMLElement>('thead')?.offsetHeight ?? 0;
        const row = parseFloat(getComputedStyle(host).getPropertyValue('--mat-table-row-item-container-height')) || 36;
        const dataMin = head + 5 * row;
        const fixed = data ? host.offsetHeight - data.offsetHeight : 0;
        host.style.setProperty('--sd-table-fill-head', `${head}px`);
        host.style.setProperty('--sd-table-fill-min', `${fixed + dataMin}px`);
      };
      const observer = new MutationObserver(sync);
      observer.observe(host, { childList: true, subtree: true });
      // why: chiều cao phần cố định còn đổi mà không đổi DOM (class fill vừa gắn, chữ xuống dòng khi hẹp).
      const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(sync) : null;
      resize?.observe(host);
      sync();
      onCleanup(() => {
        observer.disconnect();
        resize?.disconnect();
        host.style.removeProperty('--sd-table-fill-head');
        host.style.removeProperty('--sd-table-fill-min');
      });
    });

    // why: the loading layer follows `loading()` and the read schedule; the progress bar timer and the status
    // region only change on those transitions, so rows, settings and errors are read untracked.
    effect(() => {
      const loading = this.loading();
      const scheduled = this.#readScheduled();
      const view = this.loadingView();
      untracked(() => {
        const rows = this.items().length > 0;
        this.#refresh.update({ loading, scheduled, skeleton: view === 'skeleton', rows }, this.loadingSettings());
        if (view === 'skeleton' && loading) this.#skeletonHeld.set(true);
        else if (!scheduled || rows) this.#skeletonHeld.set(false);
        // why: "loading" is announced only once a read really runs, so a skeleton that resolves at once (column
        // lookups, synchronous local data) says nothing; it stays active through the debounce of a replacing read.
        const active = view !== 'none' && (loading || (this.#liveLoading && scheduled));
        // A new read clears an earlier "loaded N", so the virtual cursor never reads a count that is out of date.
        if (loading && !active && this.#liveMessage()) this.#liveMessage.set('');
        this.#announceLoading(active);
        // why: measured before the skeleton renders, under the header that is already on screen, so the row
        // count is right in the first frame instead of jumping from 5.
        if (view === 'skeleton') this.#skeletonFill.set(this.#measureSkeletonFill());
      });
    });

    // why: the empty block has no live role (content inserted together with its region is not read reliably), so
    // the status region says it, also after a read too fast to show the loading layer. Defined after the loading
    // effect, which clears the region when a read starts, so the same text is read again for the next empty result.
    effect(() => {
      const text = this.#emptyText();
      if (text) untracked(() => this.#liveMessage.set(text));
    });

    // why: the progress bar sits in .c-container (so it does not scroll sideways with the table) right under the
    // last header row; that row's bottom depends on grouped headers, the filter row and wrapping titles. Only
    // measured while the bar shows.
    effect(onCleanup => {
      if (this.loadingView() !== 'refresh' || this.mobileCards()) return;
      const host = this.#host;
      let resize: ResizeObserver | null = null;
      const measure = (): boolean => {
        const data = host.querySelector<HTMLElement>('.c-container > .c-table');
        const head = data?.querySelector<HTMLElement>(':scope > table > thead');
        if (!data || !head) return false;
        const sync = (): void => host.style.setProperty('--sd-table-head-h', `${data.offsetTop + head.offsetHeight}px`);
        resize = typeof ResizeObserver === 'function' ? new ResizeObserver(sync) : null;
        resize?.observe(head);
        sync();
        return true;
      };
      // why: right after a mobile → desktop switch the table is not in the DOM yet when this runs.
      const later = measure() ? undefined : afterNextRender(() => void measure(), { injector: this.#injector });
      onCleanup(() => {
        later?.destroy();
        resize?.disconnect();
        host.style.removeProperty('--sd-table-head-h');
      });
    });

    effect(() => {
      const option = this.option();
      if (option) {
        untracked(() => {
          if (this.#optionInstance !== option) {
            this.#optionInstance = option;
            this.#resetStateForNewOption();
          }
          const optionRevision = this.#optionRevision;
          const initOpt = this.#initConfiguration({ ...option });
          this.tableOption.set(initOpt);
          this.#loadCompleted = false;

          const storage = this.#configService.init(initOpt);
          this.#configStorage = storage;
          this.#configurationSubscription?.unsubscribe();
          this.#configurationSubscription = storage.observer.subscribe(configuration => {
            this.#configuredTable.set(configuration);
            const configurationRevision = ++this.#configurationRevision;
            const valid = () =>
              !this.#destroyed &&
              optionRevision === this.#optionRevision &&
              configurationRevision === this.#configurationRevision &&
              this.option() === option;
            this.#hydration = this.#hydrateConfiguration(initOpt, configuration, valid);
          });
          this.#subscription.add(this.#configurationSubscription);
        });
      }
    });

    // Query bar: dựng lại chip khi vừa vào dạng này, khi điều kiện đổi (cột, ngôn ngữ) và khi phần đang nhập đổi mà không
    // phải do người dùng sửa trên thanh (Bỏ lọc, bộ lọc đã lưu, setFilter…). Đang nhập dở một chip thì chờ nhập xong.
    effect(() => {
      const ctx = this.queryBarModel();
      const rebuilt = this.filterSession.rebuilt();
      const bar = this.queryBar();
      if (!ctx) {
        this.#barSynced = undefined;
        return;
      }
      if (bar && (bar.editingIndex() !== null || bar.building())) return;
      if (this.#barSynced?.ctx === ctx && this.#barSynced.rebuilt === rebuilt) return;
      this.#barSynced = { ctx, rebuilt };
      untracked(() => {
        const chips = this.barFilters();
        const query = tableFilterToQuery(this.filterSession.draft(), ctx, chips);
        if (query.filters.length !== chips.length || query.filters.some((filter, index) => filter !== chips[index])) {
          this.barFilters.set(query.filters);
        }
        this.barSearch.set(query.search ?? '');
      });
    });

    // Query bar: bộ lọc không lên được thanh vẫn gửi giá trị — báo cho dev một lần mỗi bảng.
    effect(() => {
      const ctx = this.queryBarModel();
      if (!ctx?.excluded.length || this.#barWarned || !isDevMode()) return;
      const appOwned = new Set(this.filterSession.fields().flatMap(field => (field.appOwned ? [field.key] : [])));
      const excluded = ctx.excluded.filter(({ field }) => !appOwned.has(field));
      if (!excluded.length) return;
      this.#barWarned = true;
      console.warn(
        '[sd-table] filter.mode "query-bar": these filters are not on the query bar. Their values are still sent; keep filter.mode "search-bar" if users must edit them.',
        excluded
      );
    });

    effect(onCleanup => {
      const paginator = this.paginator();
      if (paginator) {
        untracked(() => {
          const subscription = paginator.page.subscribe(() => {
            this.pageRevision.update(n => n + 1);
            this.#requestReload(false, 200, 'page');
          });
          onCleanup(() => subscription.unsubscribe());
        });
      }
    });

    effect(onCleanup => {
      const sort = this.sort();
      if (sort) {
        untracked(() => {
          const subscription = sort.sortChange.subscribe(state => {
            this.sortState.set(state);
            this.#ref.markForCheck();
            // why: without a total, page N of the old order says nothing about the new order.
            this.#resetUnknownTotalPage();
            this.#requestReload(false);
          });
          onCleanup(() => subscription.unsubscribe());
        });
      }
    });

    effect(() => {
      this.mobileCards();
      untracked(() => this.mobileFilter()?.close());
    });

    effect(() => {
      const items = this.items();
      this.#itemIndexMap = new WeakMap();
      items.forEach((item, idx) => this.#itemIndexMap.set(item, idx));
    });

    this.#subscription.add(
      this.#configService.widthChange$.subscribe(({ field, width }) => {
        // why: persistColumnWidth ghi storage im lặng (observer không phát) nên đọc lại để chấm trên nút Thiết lập bật.
        this.#configuredTable.set(this.#configStorage?.get());
        // Update configuration signal local — KHÔNG gọi loadValues/reload
        const conf = this.configuration();
        if (!conf) return;
        const firstColumns = conf.firstColumns.map(c => (c.field === field ? { ...c, width } : c));
        const column = { ...conf.column };
        if (column[field]) {
          column[field] = { ...column[field], width };
        }
        const fixedColumn = { ...conf.fixedColumn };
        if (fixedColumn[field]) {
          fixedColumn[field] = { ...fixedColumn[field], width };
        }
        this.configuration.set({ ...conf, firstColumns, column, fixedColumn });
      })
    );
  }

  ngAfterViewInit() {
    this.#subscription.add(
      this.#reload
        .pipe(
          // why: mọi ý định đọc dùng chung lịch; filter mới hoặc refresh hủy được cả initial read đang chờ.
          switchMap(data =>
            data
              ? timer(data.delay).pipe(
                  switchMap(async () => {
                    if (data !== this.#pendingReload || data.revision !== this.#optionRevision || !this.#configurationReady)
                      return undefined;
                    this.#pendingReload = undefined;
                    // #load raises `loading` synchronously, so the pager stays busy without a gap.
                    this.#readScheduled.set(false);
                    const filterInfo = this.getFilterRequest();
                    const result = await this.#load(filterInfo, !this.#loadCompleted || data.force);
                    if (data.revision !== this.#optionRevision || !result) return undefined;
                    // why: a blocked initial local read must still load its source after required values arrive.
                    if (isSearchValueComplete(this.filterSession.searchOption(), filterInfo.search)) this.#loadCompleted = true;
                    return { result, revision: data.revision, paged: data.source === 'page' };
                  })
                )
              : EMPTY
          )
        )
        .subscribe(loadResult => {
          if (!loadResult || loadResult.revision !== this.#optionRevision) return;
          this.#render(loadResult.result);
          if (loadResult.paged && this.isMobile()) afterNextRender(() => this.#revealTop(), { injector: this.#injector });
        })
    );
  }

  ngDoCheck() {
    // why: template lọc của ứng dụng sửa giá trị tại chỗ mà không báo.
    this.filterSession.checkTemplates();
  }

  ngOnDestroy() {
    this.#destroyed = true;
    this.#refresh.destroy();
    this.#cancelReload();
    this.#retryConfiguration = undefined;
    this.#read.invalidate();
    this.#failedRead = undefined;
    this.#subscription.unsubscribe();
  }

  /**
   * "Loading" when the loading layer shows; once the read ends, the row count, or the text of the empty block.
   * The default error region announces itself (`role="alert"`), so the region is cleared; a custom
   * `sdDataStateTemplate` may have no role, so the region reads the error. Reads faster than `showDelay` announce
   * only an empty result (see the empty effect).
   */
  #announceLoading(active: boolean): void {
    if (active === this.#liveLoading) return;
    this.#liveLoading = active;
    if (active) {
      this.#liveMessage.set(this.#i18n.t('core.component.table.loading'));
      return;
    }
    // Rows on screen: a tree also shows the children of its expanded rows.
    const count = this.tableOption()?.tree ? countVisibleTreeRows(this.items()) : this.items().length;
    const failed = this.readState().status === 'error' || this.loadError();
    if (count)
      this.#liveMessage.set(this.#i18n.t(count === 1 ? 'core.component.table.loaded-one' : 'core.component.table.loaded', { count }));
    else if (failed && !!this.dataStateTemplate() && !this.hideReadError())
      this.#liveMessage.set(this.#i18n.t('core.component.table.error-occurred'));
    else this.#liveMessage.set(this.#emptyText());
  }

  /** Skeleton rows that fill a table with a fixed height (fill mode, `style.maxHeight`); `undefined` otherwise. */
  #measureSkeletonFill(): number | undefined {
    const option = this.tableOption();
    const fill = this.fill();
    if ((!fill && !option?.style?.maxHeight) || this.mobileCards()) return undefined;
    const data = this.#host.querySelector<HTMLElement>('.c-container > .c-table');
    if (!data) return undefined;
    // A percentage max-height resolves to a percentage, not pixels: fall back to the default count.
    const box = fill ? data.clientHeight : pixelLength(getComputedStyle(data).maxHeight);
    if (box === undefined) return undefined;
    const head = data.querySelector<HTMLElement>(':scope > table > thead')?.offsetHeight ?? 0;
    const row = parseFloat(getComputedStyle(this.#host).getPropertyValue('--mat-table-row-item-container-height')) || 36;
    return skeletonFillRows(box - head, row, option?.paginate?.pageSize);
  }

  // --- GIỮ NGUYÊN TẤT CẢ CÁC HÀM FILTER VÀ EXPORT CŨ CỦA BẠN ---
  /** Phần lọc của request: giá trị đã áp dụng. */
  #requestFilter = (): Pick<SdTableFilterRequest, 'columnOperator' | 'rawColumnFilter' | 'search'> => {
    const { columnOperator, columnFilter, search } = tableFilterState(this.filterRegister.value.get());
    return { columnOperator, rawColumnFilter: columnFilter, ...(this.filterSession.searchOption() ? { search } : {}) };
  };

  #filterExportInfo = (pageNumber: number, pageSize: number): SdTableFilterRequest => {
    return {
      ...this.#requestFilter(),
      orderBy: this.sort()?.active || '',
      orderDirection: this.sort()?.direction === 'asc' ? 'ASC' : this.sort()?.direction === 'desc' ? 'DESC' : undefined,
      pageNumber,
      pageSize,
      isExported: true,
    };
  };

  #cancelReload = () => {
    this.#pendingReload = undefined;
    this.#readScheduled.set(false);
    this.#reload.next(undefined);
  };

  #requestReload = (force: boolean, delay = 200, source: ScheduledTableRead['source'] = 'read') => {
    if (this.#destroyed || !this.#configurationReady) return;
    if (this.#preparingFilterRequest) {
      Object.assign(this.#preparingFilterRequest, this.getFilterRequest());
      return;
    }
    this.#read.invalidate();
    this.#failedRead = undefined;
    this.loading.set(false);
    this.#pendingReload = { force: force || !!this.#pendingReload?.force, revision: this.#optionRevision, delay, source };
    this.#readScheduled.set(true);
    this.#reload.next(this.#pendingReload);
  };

  /** Unknown-total mode: the page a read asks for; the first page until the user pages. */
  #unknownTarget = (): SdTablePagePosition =>
    this.#pageTarget() ?? { pageIndex: 0, pageSize: this.tableOption()?.paginate?.pageSize || 50 };

  #toFirstPage = () => {
    if (this.paginator()) this.paginator()!.pageIndex = 0;
    this.#resetUnknownTotalPage();
  };

  /** Filter and sort changes restart unknown-total paging at the first page, keeping the page size. */
  #resetUnknownTotalPage = () => {
    if (!this.unknownTotal()) return;
    this.#pageTarget.set({ pageIndex: 0, pageSize: this.#unknownTarget().pageSize });
  };

  #warnedMissingTotal = false;
  /** Known-total tables keep `total || 0`; a `{ items, hasMore }` result there is a missing `paginate.total: 'unknown'`. */
  #warnMissingTotal = (response: unknown) => {
    const result = response as { total?: unknown; hasMore?: unknown } | null | undefined;
    if (this.#warnedMissingTotal || !result || typeof result.total === 'number' || typeof result.hasMore !== 'boolean') return;
    this.#warnedMissingTotal = true;
    console.warn(
      `sd-table: items() resolved { items, hasMore } without a total; declare paginate: { total: 'unknown' } to page without a total.`
    );
  };

  /** A requested page will not be read after all: point the target back at the shown page. */
  #settleUnknownTotalTarget = () => {
    const shown = this.#shownPage();
    if (!this.unknownTotal() || !shown) return;
    this.#pageTarget.set({ pageIndex: shown.pageIndex, pageSize: shown.pageSize });
  };

  /** Previous/Next/First and page-size changes of the unknown-total paginator. */
  onUnknownTotalPage = (event: SdTableUnknownTotalPageEvent) => {
    const pager = this.unknownTotalPager();
    if (!pager || pager.busy) return;
    const sizeChanged = event.pageSize !== pager.pageSize;
    if (!sizeChanged) {
      if (event.pageIndex === pager.pageIndex || event.pageIndex < 0) return;
      if (event.pageIndex > pager.pageIndex && (!pager.hasNext || event.pageIndex !== pager.pageIndex + 1)) return;
      if (event.pageIndex < pager.pageIndex && !pager.hasPrevious) return;
    }
    this.#pageTarget.set(
      sizeChanged ? { pageIndex: 0, pageSize: event.pageSize } : { pageIndex: event.pageIndex, pageSize: pager.pageSize }
    );
    this.pageRevision.update(n => n + 1);
    this.#requestReload(false, 200, 'page');
  };

  #resetStateForNewOption = () => {
    this.#clearAggregate();
    this.#aggregateLoadedChildren.clear();
    this.#aggregateFilteredItems = [];
    this.#configurationReady = false;
    this.#queryReady.set(false);
    this.#cancelReload();
    this.#hydration = undefined;
    this.#retryConfiguration = undefined;
    this.#read.invalidate();
    this.#failedRead = undefined;
    this.#optionRevision += 1;
    this.#configurationSubscription?.unsubscribe();
    this.#configurationSubscription = undefined;
    this.#filterRegisterSubscription?.unsubscribe();
    this.#filterRegisterSubscription = undefined;
    this.filterRegister = undefined!;
    this.filterSession.disconnect();
    this.barFilters.set([]);
    this.barSearch.set('');

    this.#tableId = Utilities.generateUuid();
    this.key = Utilities.generateUuid();
    this.#loadCompleted = false;

    this.tableOption.set(undefined);
    this.configuration.set(undefined);
    this.items.set([]);
    this.selectedTableItems.set([]);
    this.total.set(undefined);
    this.#pageTarget.set(undefined);
    this.#shownPage.set(undefined);
    this.loading.set(false);
    this.isSelectAll.set(false);
    this.isSelectIndeterminate.set(false);
    this.loadError.set(false);
    this.sortState.set({ active: '', direction: '' });
    this.pageRevision.update(n => n + 1);
    this.isFiltered.set(false);
    this.requireFiltered.set(false);

    this.#defaultColumnOperator = {};
    this.#localItems = [];
    this.cacheValues = {};
    this.#cacheObjValues = {};
    this.#itemIndexMap = new WeakMap();
    this.#treeExpandState.clear();
    this.#treeSearchPredicate = undefined;
    this.#treeSearchActive = false;
    this.groupExpandState.clear();
    this.#preservedSelectedMap.clear();
    this.treeRevision.update(n => n + 1);

    if (this.paginator()) {
      this.paginator()!.pageIndex = 0;
    }
    const sort = this.sort();
    if (sort) {
      sort.active = '';
      sort.direction = '';
    }
  };

  #initConfiguration = (option: SdTableOption): SdTableOption => {
    // why: chạy trước khi tableOption nhận option mới, nên chọn cấu hình theo key của chính option đang khởi tạo.
    const tableConfiguration = resolveTableConfiguration(this.#tableConfigurations, option.configurationKey);
    option.paginate = {
      total: option?.paginate?.total,
      hidden: option?.paginate?.hidden,
      pageSize: option?.paginate?.pageSize ?? tableConfiguration?.paginate?.pageSize ?? DEFAULT_TABLE_CONFIG.paginate?.pageSize,
      pages: option?.paginate?.pages ?? tableConfiguration?.paginate?.pages ?? DEFAULT_TABLE_CONFIG.paginate?.pages,
      showFirstLastButtons: option?.paginate?.showFirstLastButtons ?? tableConfiguration?.paginate?.showFirstLastButtons ?? false,
      hidePageSize: option?.paginate?.hidePageSize ?? false,
    };
    option.filter = option.filter || {};
    option.filter.hideInlineFilter = option?.filter?.hideInlineFilter ?? tableConfiguration?.filter?.hideInlineFilter;
    // why: chỉ ghi khi configuration có giá trị — bảng không dùng mode mới giữ nguyên object filter của consumer. Mặc định
    // (applyOn 'commit') áp khi đọc, không ghi literal vào option.
    const filterConfiguration = tableConfiguration?.filter;
    if (option.filter.applyOn === undefined && filterConfiguration?.applyOn) option.filter.applyOn = filterConfiguration.applyOn;
    if (option.filter.mode === undefined && filterConfiguration?.mode) option.filter.mode = filterConfiguration.mode;
    if (option.filter.modeSelectable === undefined && filterConfiguration?.modeSelectable !== undefined) {
      option.filter.modeSelectable = filterConfiguration.modeSelectable;
    }
    if (filterConfiguration?.queryBar) {
      option.filter.queryBar = { ...filterConfiguration.queryBar, ...option.filter.queryBar };
    }
    // why: cột con của header nhóm cũng có filter và operator riêng.
    for (const column of leafColumns(option.columns)) {
      if (column.filter?.operator?.enable) {
        // why: cột không khai danh sách thì lấy theo type — cấu hình của ứng dụng trước, rồi bộ mặc định của thư viện.
        const typeOperators = resolveTableColumnOperators(column.type, tableConfiguration, column.filter.operator.list);
        column.filter.operator.list = typeOperators.list;

        const defaultOperator = typeOperators.default;
        if (defaultOperator) {
          this.#defaultColumnOperator[column.field] = defaultOperator;
        }
        if (column.filter.operator.default && column.filter.operator.list?.some(el => el === column.filter?.operator?.default)) {
          this.#defaultColumnOperator[column.field] = column.filter.operator.default;
        }
      }
    }
    return option;
  };

  #hydrateConfiguration = async (option: SdTableOption, configuration: ConfiguredTable, valid: () => boolean): Promise<void> => {
    if (!valid()) return;
    this.#clearAggregate();
    this.#configurationReady = false;
    this.#cancelReload();
    this.#failedRead = undefined;
    this.#retryConfiguration = undefined;
    this.#read.invalidate();
    this.loading.set(false);
    try {
      const result = this.#configService.loadConfigurationResult(option, configuration);
      // why: lookup cũ có thể hoàn tất sau cấu hình/scope mới; chỉ commit cache của lần hydrate còn hiệu lực.
      const values = cloneReadRequest(this.cacheValues);
      const objectValues = cloneReadRequest(this.#cacheObjValues);
      // why: cột lá — cột `values` nằm dưới header nhóm (`type: 'children'`) cũng cần danh sách để hiện nhãn và để lọc.
      await this.#tableFormatService.loadValues(
        leafColumns(option.columns).filter(column => result.displayedColumns.includes(column.field)),
        values,
        objectValues
      );
      if (!valid()) return;
      this.cacheValues = values;
      this.#cacheObjValues = objectValues;
      this.configuration.set(result);
      // syncQueryParams: state trên URL thắng cache và vào ngay lần đọc đầu — không đọc hai lần.
      const url = this.#loadFilterRegister();
      // why: form/required controls phải nhận snapshot đã hydrate trước khi cho phép đọc.
      this.#ref.detectChanges();
      if (!valid()) return;
      if (url) this.#placeQueryState(url);
      this.#configurationReady = true;
      this.#queryReady.set(true);
      this.#requestReload(true);
    } catch (error) {
      if (!valid()) return;
      this.#retryConfiguration = () => (this.#hydration = this.#hydrateConfiguration(option, configuration, valid));
      const revision = this.#read.begin(valid);
      this.#clearRowsForError();
      this.#read.fail(revision, error);
      this.loading.set(false);
    } finally {
      if (valid()) this.#ref.markForCheck();
    }
  };

  /** Mặc định và field hợp lệ để serialize/parse state URL; `undefined` khi chưa có filter register. */
  #queryContext = (): SdTableUrlStateContext | undefined => {
    const option = this.tableOption();
    if (!option || !this.filterRegister) return undefined;
    const defaults = tableFilterState(this.filterRegister.value.default?.());
    const columns = leafColumns(option.columns);
    const search = this.filterSession.searchOption();
    const filterEnabled = !option.filter?.disabled;
    return {
      defaults: {
        search: search ? defaults.search : undefined,
        columnOperator: defaults.columnOperator,
        columnFilter: defaults.columnFilter,
        pageSize: option.paginate?.pageSize || 50,
      },
      // why: URL là input không tin cậy — chỉ nhận field có khai trong option, cột không bị `filter.disabled`, bảng không tắt
      // filter, và operator nằm trong danh sách của chính cột đó. Ô `hidden` hay `disabled` của `filter.search` vẫn nhận, vì ứng
      // dụng tạo liên kết mang giá trị của chúng bằng `sdTableQueryParams()`.
      fields: {
        column: new Set(filterEnabled ? columns.filter(column => !column.filter?.disabled).map(column => column.field) : []),
        operator: new Map(
          filterEnabled
            ? columns
                .filter(column => !column.filter?.disabled && column.filter?.operator?.enable)
                .map(column => [column.field, new Set<string>(column.filter?.operator?.list ?? [])] as const)
            : []
        ),
        search: new Set((search?.filters ?? []).map(filter => filter.field)),
        sort: new Set(option.sort?.enable ? columns.filter(column => column.sortable).map(column => column.field) : []),
      },
      pageSizes: option.paginate?.pages || [],
      pageIndex: !this.unknownTotal(),
    };
  };

  #currentQueryState = (): SdTableUrlState => {
    const { search, columnOperator, columnFilter } = tableFilterState(this.filterRegister.value.get());
    const target = this.unknownTotal() ? this.#unknownTarget() : undefined;
    const paginator = this.paginator();
    const { active, direction } = this.sortState();
    return {
      search: this.filterSession.searchOption() ? search : undefined,
      columnOperator,
      columnFilter,
      sort: { active, direction },
      pageIndex: target ? target.pageIndex : paginator?.pageIndex || 0,
      pageSize: target ? target.pageSize : paginator?.pageSize || this.tableOption()?.paginate?.pageSize || 50,
    };
  };

  /**
   * Query param `table-<autoId>` đổi sau khi bảng đã mở: nhận state đó rồi đọc lại đúng một lần. Giá trị hỏng hoặc trùng
   * state hiện tại thì không làm gì.
   */
  #applyQueryState = (raw: string): void => {
    const context = this.#queryContext();
    const parsed = context && parseTableQueryState(raw, context);
    if (!context || !parsed) return;
    const filter = tableFilterState(parsed);
    // why: so với phần bảng hiện được. Liên kết có điều kiện không hiện được thì lúc mở đã bỏ và báo rồi; so cả liên kết thì
    // luôn khác, nên sẽ áp và báo thêm lần nữa.
    const next = { ...parsed, ...this.filterSession.placed(filter) };
    if (serializeTableQueryState(next, context) === serializeTableQueryState(this.#currentQueryState(), context)) return;
    this.filterSession.restore(filter);
    this.#placeQueryState(parsed);
    this.#ref.markForCheck();
    this.#requestReload(false);
  };

  /** Sort và trang của state trên URL; bộ lọc thì phiên lọc đã nhận. */
  #placeQueryState = (state: SdTableUrlState): void => {
    const sort = this.sort();
    if (sort) {
      sort.active = state.sort.active;
      sort.direction = state.sort.direction;
    }
    this.sortState.set({ ...state.sort });

    if (this.unknownTotal()) {
      this.#pageTarget.set({ pageIndex: 0, pageSize: state.pageSize });
    } else {
      const paginator = this.paginator();
      if (paginator) {
        paginator.pageSize = state.pageSize;
        paginator.pageIndex = state.pageIndex;
      }
    }
    this.pageRevision.update(n => n + 1);
  };

  /**
   * Lần đầu: nối phiên lọc vào filter register, lấy bộ lọc từ URL hoặc cache; trả về state của URL nếu có. Những lần sau là
   * người dùng vừa đổi cột ở Thiết lập: chỉ bỏ điều kiện của cột họ vừa ẩn.
   */
  #loadFilterRegister = (): SdTableUrlState | undefined => {
    const option = this.tableOption();
    if (!option) return undefined;
    if (this.filterRegister) {
      this.filterSession.settle();
      return undefined;
    }

    this.filterRegister = this.#gridFilterService.register(option.filter, {
      id: this.#tableId,
      columns: option.columns,
      columnOperator: this.#defaultColumnOperator,
      force: true,
    });
    this.filterSession.connect(this.filterRegister);

    this.#filterRegisterSubscription?.unsubscribe();
    this.#filterRegisterSubscription = this.filterRegister.value.observer.subscribe(value => {
      // why: hydrate ban đầu và onFilter chuẩn bị chính request hiện tại; không phát lịch đọc tự hủy nhánh đang chờ render.
      if (!this.#configurationReady) return;
      if (this.#preparingFilterRequest) {
        Object.assign(this.#preparingFilterRequest, this.getFilterRequest());
        return;
      }
      if (value.notReload) {
        this.#filterUnread = true;
        if (this.#pendingReload?.source === 'filter' && !this.#pendingReload.force) {
          this.#cancelReload();
          // why: the cancelled filter read had moved the target to the first page; without a read the
          // paginator must point at the rows still on screen again, not stay locked between two pages.
          this.#settleUnknownTotalTarget();
        }
        return;
      }
      this.#toFirstPage();
      // Giữ thời gian chờ tương tác cũ: filter 500ms + reload 200ms, trên cùng một lịch có thể hủy.
      this.#requestReload(false, 700, 'filter');
    });
    this.#subscription.add(this.#filterRegisterSubscription);

    const raw = this.#queryParamState.value();
    const context = raw ? this.#queryContext() : undefined;
    const url = raw && context ? parseTableQueryState(raw, context) : undefined;
    this.filterSession.restore(url ? tableFilterState(url) : undefined);
    return url ?? undefined;
  };

  #filterLocal = <TItem extends SdTableItem<T> | T>(localItems: TItem[], filterInfo: SdTableFilterRequest<T>) => {
    const result = filterLocalItems(localItems, { ...this.tableOption()!, dateTime: this.#dateTime }, filterInfo);
    this.#treeSearchPredicate = result.treeSearchPredicate;
    return {
      items: result.items,
      filteredItems: result.filteredItems,
      total: result.total,
    };
  };

  getFilterRequest = (): SdTableFilterRequest => {
    const target = this.unknownTotal() ? this.#unknownTarget() : undefined;
    return {
      ...this.#requestFilter(),
      orderBy: this.sort()?.active || '',
      orderDirection: this.sort()?.direction === 'asc' ? 'ASC' : this.sort()?.direction === 'desc' ? 'DESC' : undefined,
      pageNumber: target ? target.pageIndex : this.paginator()?.pageIndex || 0,
      pageSize: target ? target.pageSize : this.paginator()?.pageSize || this.tableOption()?.paginate?.pageSize || 50,
      visibledColumns: ArrayUtilities.union('field', this.configuration()?.firstColumns || [], this.configuration()?.secondColumns || []),
    };
  };

  #isFiltered = ({ pageNumber, search, rawColumnFilter, columnOperator }: SdTableFilterRequest): boolean => {
    const state = tableFilterState({ search, columnFilter: rawColumnFilter, columnOperator });
    return (
      pageNumber !== 0 ||
      !!state.search.term.trim() ||
      Object.values(state.columnFilter).some(value => !isEmptyTableFilterValue(value)) ||
      this.filterSession.fields().some(field => isTableFilterFieldActive(field, state))
    );
  };

  #checkFilter = (filterReq: SdTableFilterRequest) => {
    this.isFiltered.set(this.#isFiltered(filterReq));
    this.requireFiltered.set(!isSearchValueComplete(this.filterSession.searchOption(), filterReq.search));
  };

  #load = async (filterReq: SdTableFilterRequest, force = true): Promise<TableReadResult<T> | undefined> => {
    this.#filterUnread = false;
    this.#clearAggregate();
    this.loading.set(true);
    if (force || this.tableOption()?.type === 'server') this.loadError.set(false);
    this.#ref.detectChanges();
    this.#checkFilter(filterReq);

    const opt = this.tableOption()!;
    const search = this.filterSession.searchOption();
    if (opt.type === 'local' && !isSearchValueComplete(search, filterReq.search)) {
      this.loading.set(false);
      return { items: [], total: 0, aggregateComplete: false };
    }
    if (opt.type === 'server') {
      const { items, onFilter } = opt;
      this.#preparingFilterRequest = filterReq;
      try {
        onFilter?.(filterReq, { searchValid: isSearchValueComplete(search, filterReq.search) });
      } catch (err) {
        console.error(err);
      } finally {
        this.#preparingFilterRequest = undefined;
      }
      this.#checkFilter(filterReq);
      // why: onFilter có thể hydrate tenant/filter từ URL trước khi chụp snapshot; kiểm tra giá trị đã áp dụng.
      if (!isSearchValueComplete(search, filterReq.search)) {
        this.#read.invalidate();
        this.#failedRead = undefined;
        this.loading.set(false);
        this.#ref.detectChanges();
        return {
          items: [],
          total: 0,
          aggregateComplete: false,
          page: { pageIndex: filterReq.pageNumber, pageSize: filterReq.pageSize },
        };
      }
      const snapshot = cloneReadRequest(filterReq);
      const pagingReq = SdConvertToPagingReq(snapshot, {
        columns: opt.columns,
        search,
        dateTime: this.#dateTime,
      });
      const optionRevision = this.#optionRevision;
      const sourceOption = this.option();
      const context = this.#readContext();
      const valid = () =>
        !this.#destroyed &&
        optionRevision === this.#optionRevision &&
        this.tableOption()?.items === items &&
        this.option() === sourceOption &&
        this.option().items === items &&
        context === this.#readContext();
      return this.#runServerRead({ filter: snapshot, paging: cloneReadRequest(pagingReq), option: { ...opt, items }, valid });
    }
    if (force) {
      const { items } = opt;
      let data: T[];
      try {
        data = await items();
      } catch (err) {
        this.loadError.set(true);
        this.#notifyService.warning(this.#i18n.t('core.component.table.error-occurred'));
        console.error(err);
        data = [];
      }
      if (!Array.isArray(data)) {
        this.loadError.set(true);
        this.#notifyService.warning(this.#i18n.t('core.component.table.not-an-array'));
        data = [];
      }
      this.#localItems = await this.#tableFormatService.format(data, opt.columns, this.cacheValues, this.#cacheObjValues, opt.rowKey);
    }
    this.loading.set(false);
    if (!this.#destroyed) this.#ref.detectChanges();
    return this.#filterLocal(this.#localItems, filterReq);
  };

  #readContext = () => {
    const request = this.getFilterRequest();
    // why: resize/đổi nhãn cột không reload dữ liệu; chỉ field ảnh hưởng nội dung truy vấn.
    return Utilities.hash({ ...request, visibledColumns: request.visibledColumns?.map(column => column.field) });
  };

  #runServerRead = async (request: ServerReadRequest<T>): Promise<TableReadResult<T> | undefined> => {
    this.#clearAggregate();
    const revision = this.#read.begin(request.valid);
    this.#failedRead = undefined;
    this.loading.set(true);
    try {
      // why: mỗi lần gọi nhận bản sao riêng; loader không được sửa snapshot dành cho retry.
      const response = await request.option.items(cloneReadRequest(request.filter), cloneReadRequest(request.paging));
      if (!this.#read.isCurrent(revision)) return undefined;
      const page = { pageIndex: request.filter.pageNumber, pageSize: request.filter.pageSize };
      // why: unknown-total loaders must prove the next page; a malformed result fails this read (with retry).
      const unknown = isUnknownTotal(request.option) ? readUnknownTotalPage<T>(response, page.pageSize) : undefined;
      const rows = unknown ? unknown.items : response?.items;
      // why: formatter có await và ghi cache; chỉ commit bản riêng khi request còn hiện hành.
      const values = cloneReadRequest(this.cacheValues);
      const objectValues = cloneReadRequest(this.#cacheObjValues);
      const formatted = await this.#tableFormatService.format(rows, request.option.columns, values, objectValues, request.option.rowKey);
      if (!this.#read.succeed(revision, rows?.length || 0)) return undefined;
      if (!this.#read.isCurrent(revision)) return undefined;
      this.cacheValues = values;
      this.#cacheObjValues = objectValues;
      if (!unknown) this.#warnMissingTotal(response);
      const total = unknown ? 0 : (response as { total?: number } | undefined)?.total || 0;
      return { items: formatted, total, hasMore: unknown?.hasMore, page, readRevision: revision };
    } catch (error) {
      if (this.#read.isCurrent(revision)) {
        this.#failedRead = request;
        this.#clearRowsForError();
        this.#read.fail(revision, error);
      }
      return undefined;
    } finally {
      if (this.#read.isCurrent(revision)) {
        this.loading.set(false);
        this.#ref.markForCheck();
      } else if (this.#read.isLatest(revision) && !this.#destroyed) {
        // why: a filter commit without reload (`notReload`) moves the read context, so this response is
        // dropped although no newer read will follow; release loading instead of locking the table.
        this.#read.invalidate();
        this.loading.set(false);
        this.#settleUnknownTotalTarget();
        this.#ref.markForCheck();
      }
    }
  };

  // why: end user thấy dòng dữ liệu là hiểu "không lỗi"; lần đọc hiện hành lỗi phải gỡ dòng/total của
  // lần đọc trước để dữ liệu và vùng lỗi không bao giờ cùng hiển thị (NSP-4877). Retry vẫn dùng snapshot cũ.
  #clearRowsForError = () => {
    this.items.set([]);
    this.total.set(undefined);
    this.#updateSelectedItems();
    this.#syncSelectAllState();
  };

  /** Retry current hydration or the still-valid failed server request, without resetting filters or paging. */
  retryRead = async (): Promise<void> => {
    if (this.#destroyed) return;
    if (this.#retryConfiguration) {
      await this.#retryConfiguration();
      return;
    }
    const request = this.#failedRead;
    if (!request || this.readState().status !== 'error') return;
    if (!request.valid()) {
      this.#failedRead = undefined;
      this.#read.invalidate();
      return;
    }
    const result = await this.#runServerRead(request);
    if (result) await this.#render(result, false, { fromSource: 'RELOAD' });
  };

  /**
   * Điện thoại, sau khi sang trang: đưa đầu bảng vào tầm nhìn khi nó đang bị cuộn khuất phía trên. Danh sách dài theo
   * trang nên vùng cuộn là một phần tử bên ngoài; `SdScrollDirective` chỉ đưa vùng cuộn của chính bảng về đầu.
   */
  #revealTop(): void {
    const surface = this.#host.querySelector<HTMLElement>(':scope > .sd-table-surface');
    if (!surface) return;
    const root = this.#host.ownerDocument.scrollingElement;
    // why: không dùng `scrollIntoView`: nó dời cả những vùng cuộn ngoài đang hiện sẵn đầu bảng.
    for (let box: Element | null = this.#host; box; box = box.parentElement) {
      if (!box.scrollTop) continue;
      const edge = (box === root ? 0 : box.getBoundingClientRect().top) + (parseFloat(getComputedStyle(box).scrollPaddingTop) || 0);
      const hidden = edge - surface.getBoundingClientRect().top;
      // `instant`: với `scroll-behavior: smooth`, vùng ngoài sẽ đo khi vùng trong chưa cuộn xong.
      if (hidden > 0) box.scrollTo({ top: box.scrollTop - hidden, behavior: 'instant' });
    }
  }

  #render = async (args: TableReadResult<T> | undefined, scrollTop = true, additionArgs?: { fromSource?: 'PAGING' | 'RELOAD' }) => {
    if (this.#destroyed) return;
    if (!args || (args.readRevision !== undefined && !this.#read.isCurrent(args.readRevision))) return;
    const optionRevision = this.#optionRevision;
    if (scrollTop) {
      this.scroll()?.scrollTop();
    }

    const treeOpt = this.tableOption()?.tree;
    const searchNow = !!this.#treeSearchPredicate;
    if (treeOpt) {
      // why: KHÔNG persist trạng thái bung bị ÉP trong lúc search (tránh nhánh
      // tự bung do search bị ghi nhầm thành lựa chọn của user sau khi clear).
      if (!this.#treeSearchActive) {
        saveTreeExpandState(this.items(), this.#treeExpandState);
      }
      // why: search vừa tắt → childItems đang là tập đã prune theo từ khoá cũ;
      // xoá cache để dựng lại đầy đủ children ở chế độ thường.
      if (this.#treeSearchActive && !searchNow) {
        clearTreeChildCache(this.#localItems);
      }
    }

    this.items.set(args?.items || []);
    if (this.unknownTotal()) {
      // why: rows and their page label change in the same synchronous step; nothing else writes the shown page.
      this.total.set(undefined);
      const items = this.items();
      this.#shownPage.set({ ...(args.page ?? this.#unknownTarget()), count: items.length, hasMore: !!args.hasMore && items.length > 0 });
    } else {
      this.total.set(args?.total || 0);
    }

    if (treeOpt) {
      initTreeMeta(this.items(), treeOpt, {
        expandState: this.#treeExpandState,
        treeSearchPredicate: this.#treeSearchPredicate,
      });
      await this.#expandDefaultBranches(this.items(), treeOpt);
      if (optionRevision !== this.#optionRevision) return;
      if (args.readRevision !== undefined && !this.#read.isCurrent(args.readRevision)) return;
      this.treeRevision.update(n => n + 1);
    }
    this.#treeSearchActive = searchNow;

    // why: lựa chọn được giữ qua các trang ưu tiên hơn default của lần tải mới.
    this.#applyDefaultSelected();
    this.#restorePreservedSelection();
    if (this.tableOption()?.selector?.single) {
      const rows = collectFormattedTreeRows(this.items());
      const chosen = this.#preservedSelectedMap.values().next().value ?? rows.find(row => row.meta.selector?.isSelected);
      for (const row of rows) row.meta.selector!.isSelected = row.meta.id === chosen?.meta.id;
    }

    // Resolve style.rowCss 1 lần/row cho lần render này (xem #applyRowStyles).
    this.#applyRowStyles();

    await this.tableOption()?.reload?.onReload?.(this.items(), additionArgs);
    if (optionRevision !== this.#optionRevision) return;
    if (args.readRevision !== undefined && !this.#read.isCurrent(args.readRevision)) return;
    this.#aggregateFilteredItems = args.filteredItems ?? args.items;
    this.#aggregateScopeComplete = args.aggregateComplete !== false;
    this.#aggregateReady = true;
    this.#refreshAggregate();
    this.#updateSelectedItems();
    this.#syncSelectAllState();

    setTimeout(() => {
      if (this.#destroyed || (args.readRevision !== undefined && !this.#read.isCurrent(args.readRevision))) return;
      this.table()?.updateStickyColumnStyles();
      this.table()?.updateStickyFooterRowStyles();
    }, 0);
  };

  /** Đọc lại theo giá trị đã áp dụng. Với `filter.applyOn: 'search'`, phần người dùng đang nhập vẫn chờ Tìm kiếm. */
  reload = (force = true, scrollTop = true): Promise<void> => this.#readAgain(force, scrollTop, false);

  /** Nút Tải lại, và kéo để tải lại trên điện thoại: áp dụng cả phần đang nhập rồi đọc. */
  protected onReload(): void {
    void this.#readAgain(true, true, true);
  }

  #readAgain = async (force: boolean, scrollTop: boolean, byUser: boolean): Promise<void> => {
    if (this.#destroyed) return;
    const optionRevision = this.#optionRevision;
    const sourceOption = this.option();
    // why: input có thể đã đổi trước khi effect reset cấu hình/filter của option cũ.
    if (this.#optionInstance !== sourceOption) return;
    if (!this.#configurationReady) {
      if (this.#retryConfiguration) await this.#retryConfiguration();
      while (
        !this.#configurationReady &&
        this.#hydration &&
        !this.#retryConfiguration &&
        !this.#destroyed &&
        optionRevision === this.#optionRevision &&
        sourceOption === this.option()
      )
        await this.#hydration;
    }
    if (this.#destroyed || optionRevision !== this.#optionRevision || sourceOption !== this.option() || !this.#configurationReady) return;
    this.#cancelReload();
    // Giá trị gõ dở chưa Enter, chưa rời ô phải vào filterRegister trước khi dựng request.
    this.filterSession.flush(byUser);
    // why: trang đang xem là trang của bộ lọc cũ; bộ lọc mới có thể không có tới trang đó và bảng sẽ trống trơn.
    if (byUser && this.#filterUnread) this.#toFirstPage();
    const data = await this.#load(this.getFilterRequest(), force);
    await this.#render(data, scrollTop, { fromSource: 'RELOAD' });
  };

  #exportedItems = async (pageNumber = 0, pageSize = 100) => {
    const opt = this.tableOption()!;
    if (!this.filterSession.searchValid()) return { items: [], total: 0 };
    if (opt.export?.type === 'default' && opt.export?.items) {
      let result = opt.export?.items(this.#filterExportInfo(pageNumber, pageSize));
      if (Array.isArray(result)) {
        return result;
      }
      if (isObservable(result)) {
        result = firstValueFrom(result) as typeof result;
      }
      if (isObservable(result)) {
        result = firstValueFrom(result) as typeof result;
      }
      return await result;
    } else {
      const filterReq = this.#filterExportInfo(pageNumber, pageSize);
      if (opt.type === 'server') {
        const pagingReq = SdConvertToPagingReq(filterReq, {
          columns: opt.columns,
          search: this.filterSession.searchOption(),
          dateTime: this.#dateTime,
        });
        const result = await opt.items(filterReq, pagingReq);
        // why: a lookahead row past the chunk would be exported twice once the next chunk starts at its offset.
        return isUnknownTotal(opt) ? readUnknownTotalPage<T>(result, pageSize) : result;
      } else {
        let exportedItems: T[] = [];
        if (typeof opt.items === 'function') {
          const results = opt.items();
          if (results instanceof Promise) {
            exportedItems = await results;
          } else {
            exportedItems = results;
          }
        } else {
          exportedItems = opt.items;
        }
        if (opt.tree) {
          exportedItems = flattenDataTree(exportedItems, opt.tree);
        }
        return this.#filterLocal(exportedItems, filterReq);
      }
    }
  };

  // Helper tạo Context truyền cho Service
  #createExportContext = (): SdTableExportContext => {
    return {
      option: this.tableOption()!,
      configuration: this.configuration(),
      total: this.unknownTotal() ? undefined : this.total() || 0,
      cacheObjValues: this.#cacheObjValues,
      getFilterInfo: () => this.getFilterRequest(),
      fetchChunk: (pageNumber: number, pageSize: number) => this.#exportedItems(pageNumber, pageSize),
    };
  };

  /**
   * Reads the first page again with the current filters and sort. For a condition the table does not own (status
   * tabs, score cards above the table): changing it must restart paging, as a filter of the table does.
   */
  reloadFirstPage = async (): Promise<void> => {
    this.#toFirstPage();
    await this.reload(true, true);
  };

  exportExcel = (columns?: SdExcelColumn[]) => {
    this.#tableExportService.exportExcel(this.#createExportContext(), columns);
  };

  exportCSV = (columns?: SdExcelColumn[]) => {
    this.#tableExportService.exportCSV(this.#createExportContext(), columns);
  };

  exportCustom = () => {
    this.#tableExportService.exportCustom(this.#createExportContext());
  };

  #ensureChildItemsFormatted = async (row: SdTableItem<T>) => {
    const opt = this.tableOption()!;
    const treeOpt = opt.tree!;
    const searchActive = !!this.#treeSearchPredicate;
    // Bình thường cache childItems. Khi search, LUÔN dựng lại theo tập đã prune
    // vì tập này phụ thuộc từ khoá (đổi mỗi lần gõ) nên không thể cache.
    if (!searchActive && row.meta.tree?.childItems?.length) return;
    const raw = getVisibleChildrenData(row.data, treeOpt, this.#treeSearchPredicate);
    if (!raw.length) {
      if (searchActive && row.meta.tree) row.meta.tree.childItems = [];
      return;
    }
    const formatted = await this.#tableFormatService.format(raw, opt.columns, this.cacheValues, this.#cacheObjValues, opt.rowKey);
    row.meta.tree!.childItems = formatted;
    initTreeMeta(formatted, treeOpt, {
      level: (row.meta.tree!.level ?? 0) + 1,
      parentId: row.meta.id,
      expandState: this.#treeExpandState,
      treeSearchPredicate: this.#treeSearchPredicate,
    });
  };

  #expandDefaultBranches = async (rows: SdTableItem<T>[], option: NonNullable<SdTableOption<T>['tree']>) => {
    const maxDepth = option.maxDepth;
    for (const row of rows) {
      if (!row.meta.tree?.isExpanded || !row.meta.tree.hasChildren) continue;
      const level = row.meta.tree.level ?? 0;
      const depthOk = maxDepth === undefined || level < maxDepth;
      if (!depthOk) continue;
      await this.#ensureChildItemsFormatted(row);
      const children = row.meta.tree.childItems ?? [];
      if (children.length) {
        await this.#expandDefaultBranches(children, option);
      }
    }
  };

  onTreeToggle = async (row: SdTableItem<T>) => {
    const treeOpt = this.tableOption()?.tree;
    if (!treeOpt || !row.meta.tree?.hasChildren || row.meta.tree.isExpanding) return;

    if (row.meta.tree.isExpanded) {
      row.meta.tree.isExpanded = false;
      this.#treeExpandState.delete(row.meta.id);
      // why: `rowCss` nhận ctx `{ level, hasChildren, isExpanded }`, nên style của row PHẢI được
      // tính lại khi collapse — không chỉ khi expand. Thiếu dòng này thì `meta.rowStyle` giữ mãi
      // style của trạng thái đang mở.
      this.#applyRowStyles();
      this.treeRevision.update(n => n + 1);
      this.#updateSelectedItems();
      this.#syncSelectAllState();
      this.#ref.markForCheck();
      return;
    }

    let loadedChildren = false;
    try {
      // isLazyTree() narrow treeOpt về TableOptionTreeLazy → truy cập onExpandChildren an toàn.
      if (isLazyTree(treeOpt) && hasLazyChildren(row, treeOpt)) {
        row.meta.tree.isExpanding = true;
        this.#ref.markForCheck();
        const key = getChildrenKey(treeOpt);
        const result = await Promise.resolve(treeOpt.onExpandChildren(row.data));
        if (this.#destroyed || treeOpt !== this.tableOption()?.tree) return;
        (row.data as Record<string, unknown>)[key] = Array.isArray(result) ? result : [];
        this.#aggregateLoadedChildren.add(row.data);
        loadedChildren = true;
        row.meta.tree.hasChildren = resolveHasChildren(row, treeOpt);
      }
      await this.#ensureChildItemsFormatted(row);
      if (!row.meta.tree.childItems?.length && getChildrenFromData(row.data, treeOpt).length === 0) {
        row.meta.tree.hasChildren = false;
        return;
      }
      row.meta.tree.isExpanded = true;
      this.#treeExpandState.set(row.meta.id, true);
      const maxDepth = treeOpt.maxDepth;
      const level = row.meta.tree.level ?? 0;
      if (maxDepth === undefined || level + 1 < maxDepth) {
        await this.#expandDefaultBranches(row.meta.tree.childItems ?? [], treeOpt);
      }
    } catch (err) {
      console.error(err);
      this.#notifyService.warning(this.#i18n.t('core.component.table.error-occurred'));
    } finally {
      if (row.meta.tree) {
        row.meta.tree.isExpanding = false;
      }
      // Children mới format + level/isExpanded vừa đổi → refresh cache rowStyle.
      this.#applyRowStyles();
      this.treeRevision.update(n => n + 1);
      if (loadedChildren) this.#refreshAggregate();
      this.#restorePreservedSelection();
      this.#updateSelectedItems();
      this.#syncSelectAllState();
      this.#ref.markForCheck();
    }
  };

  onExpand = async (row: SdTableItem<T>) => {
    const option = this.tableOption()?.expand;
    const meta = row.meta.expand!;
    if (option?.always || meta.isExpanding || option?.disabled?.(row.data)) return;
    if (meta.isExpanded) {
      meta.isExpanded = false;
      this.expandRevision.update(n => n + 1);
      this.#ref.markForCheck();
      return;
    }
    if (!option?.multiple) {
      collectFormattedTreeRows(this.items()).forEach(item => (item.meta.expand!.isExpanded = false));
    }
    try {
      const result = option?.onExpand?.(row.data);
      meta.isExpanding = result instanceof Promise;
      this.expandRevision.update(n => n + 1);
      this.#ref.markForCheck();
      meta.data = await result;
      meta.isExpanded = true;
    } catch (error) {
      console.error(error);
      this.#notifyService.warning(this.#i18n.t('core.component.table.error-occurred'));
    } finally {
      meta.isExpanding = false;
      this.expandRevision.update(n => n + 1);
      this.#ref.markForCheck();
    }
  };

  onSelect = (rowData: SdTableItem<T>) => {
    const opt = this.tableOption()!;
    if (rowData.meta.group?.items?.length) {
      this.onSelectGroup(rowData, !!rowData.meta.selector?.isSelected);
      opt.selector?.onSelect?.(rowData.data, this.selectedItems);
      return;
    }
    if (opt.selector?.single) {
      this.#getSelectionRows()
        .filter(row => row !== rowData)
        .forEach(row => (row.meta.selector!.isSelected = false));
      this.#preservedSelectedMap.clear();
    }
    if (this.#preserveEnabled()) {
      if (rowData.meta.selector?.isSelected) this.#preservedSelectedMap.set(rowData.meta.id, rowData);
      else this.#preservedSelectedMap.delete(rowData.meta.id);
    }
    this.#updateSelectedItems();
    this.#syncSelectAllState();
    opt.selector?.onSelect?.(rowData.data, this.selectedItems);
  };

  onSelectAll = () => {
    const checked = this.isSelectAll();
    this.#getSelectionRows().forEach(row => {
      if (row.meta.selector?.selectable || (!checked && row.meta.selector?.isSelected)) {
        row.meta.selector!.isSelected = checked;
      }
    });
    this.#updateSelectedItems();
    this.#syncSelectAllState();
    this.tableOption()?.selector?.onSelectAll?.(this.selectedItems);
  };

  onClearSelection = (_items?: SdTableItem<T>[]) => {
    // why: clear is global, including cached tree children and rows outside this page.
    const rows = [
      ...collectFormattedTreeRows(this.items()),
      ...collectFormattedTreeRows(this.#localItems),
      ...this.#preservedSelectedMap.values(),
    ];
    rows.forEach(row => (row.meta.selector!.isSelected = false));
    this.#preservedSelectedMap.clear();
    this.#updateSelectedItems();
    this.#syncSelectAllState();
  };

  #getSelectionRows = (): SdTableItem<T>[] => {
    return getSelectionRows(this.items(), this.tableOption()?.tree);
  };

  #getSelectedRowData = (): T[] => getSelectedRowData(this.#getSelectionRows());

  #applyDefaultSelected = () => {
    applyDefaultSelected(this.items(), this.tableOption()?.tree, this.tableOption()?.selector?.defaultSelected);
  };

  #syncSelectAllState = () => {
    const rows = this.#getSelectionRows().filter(row => row.meta.selector?.selectable);
    const all = resolveSelectAllState(rows);
    this.isSelectAll.set(all);
    this.isSelectIndeterminate.set(!all && rows.some(row => row.meta.selector?.isSelected));
  };

  // ==========================================
  // GROUP HELPERS — sync selection + expand state cho group header rows
  // ==========================================

  /** Children selectable của 1 group header (lọc bỏ children không selectable). */
  #groupSelectableChildren = (header: SdTableItem<T>): SdTableItem<T>[] => {
    const children = header.meta.group?.items || [];
    return children.filter(c => c.meta.selector?.selectable !== false);
  };

  /** true nếu MỌI selectable child trong group đều selected. Group rỗng (không child) → false. */
  isGroupAllSelected = (header: SdTableItem<T>): boolean => {
    const sel = this.#groupSelectableChildren(header);
    return sel.length > 0 && sel.every(c => c.meta.selector!.isSelected);
  };

  /** true nếu CÓ MỘT VÀI selectable child selected nhưng KHÔNG phải tất cả. */
  isGroupIndeterminate = (header: SdTableItem<T>): boolean => {
    const sel = this.#groupSelectableChildren(header);
    if (sel.length === 0) return false;
    const some = sel.some(c => c.meta.selector!.isSelected);
    const all = sel.every(c => c.meta.selector!.isSelected);
    return some && !all;
  };

  /** Toggle select-all cho 1 group: set isSelected cho mọi selectable child, sync state. */
  onSelectGroup = (header: SdTableItem<T>, checked: boolean) => {
    const sel = this.#groupSelectableChildren(header);
    sel.forEach(c => (c.meta.selector!.isSelected = checked));
    const opt = this.tableOption();
    this.#updateSelectedItems();
    this.#syncSelectAllState();
    opt?.selector?.onSelectAll?.(this.selectedItems);
  };

  // Map<groupKey, isExpanded> — table own state, pass vào SdGroupPipe arg 3.
  // why: pipe stateless, persist toggle qua các lần re-eval bằng Map external. Mutate Map
  // KHÔNG tự re-trigger pipe (default pure: true) — gọi items.update để invalidate input.
  groupExpandState = new Map<string, boolean>();

  /**
   * Cầu nối tới SdGroupPipe (arg 4) — object DUY NHẤT, tạo một lần.
   * why: pipe sinh group header nhưng component mới là nơi biết selection đổi. Pipe đổ
   * header vào `headers` để `#syncGroupSelectionState` cập nhật `meta.group.isSelected` /
   * `indeterminate`, thay cho việc template gọi `isGroupAllSelected()`/`isGroupIndeterminate()`
   * (duyệt toàn bộ children) ở MỖI CD pass.
   */
  readonly groupHost: SdGroupHeaderHost<T> = {
    headers: [],
    toggleExpand: header => this.toggleGroupExpand(header),
    // why: hướng toggle phải tính LIVE. Đọc `meta.group.isSelected` (cache do pipe ghi lúc
    // dựng header, trước khi `selectable` của children được đặt) làm click đầu tiên sau mỗi
    // lần render toggle ngược chiều.
    toggleSelect: header => this.onSelectGroup(header, !this.isGroupAllSelected(header)),
  };

  /**
   * Tính lại selection state cho mọi group header của lần render gần nhất.
   *
   * why: giữ `meta.group.isSelected`/`indeterminate` đúng cho consumer đọc meta trực tiếp.
   * Template và `groupContext()` KHÔNG dựa vào nó (chúng tính live) — vì hàm này chạy trong
   * `#render`, trước khi CD kế tiếp cho `SdGroupPipe` dựng lại `groupHost.headers`, nên nó
   * luôn thao tác trên danh sách header của lần render TRƯỚC (rỗng ở lần render đầu).
   */
  #syncGroupSelectionState = () => {
    for (const header of this.groupHost.headers) {
      syncGroupSelectionMeta(header);
    }
  };

  /** Toggle expand/collapse cho 1 group (chỉ ý nghĩa khi option.group.collapsible). */
  toggleGroupExpand = (header: SdTableItem<T>) => {
    if (!header.meta.group?.key) return;
    const key = header.meta.group.key;
    const defaultExpanded = !this.tableOption()?.group?.defaultCollapsed;
    const current = this.groupExpandState.has(key) ? !!this.groupExpandState.get(key) : defaultExpanded;
    this.groupExpandState.set(key, !current);
    header.meta.group.isExpanded = !current;
    // why: trigger pipe re-eval — Map mutation không thay đổi reference items() nên cần update.
    this.items.update(arr => [...arr]);
  };

  /**
   * Predicate cho matRowDef.when — phân biệt group header row vs data row.
   * Group header row dùng matRowDef riêng với column list ['sdGroupHeader'] (1 cell duy nhất).
   * Data row dùng displayedColumns nguyên vẹn.
   */
  isGroupHeaderRow = (_idx: number, row: SdTableItem<T>): boolean => row?.meta?.group?.isGroupHeader === true;
  isAggregateRow = (_idx: number, row: SdTableItem<T>): boolean => this.aggregateRenderHost.rows.has(row);
  isDataRow = (_idx: number, row: SdTableItem<T>): boolean => row?.meta?.group?.isGroupHeader !== true && !this.isAggregateRow(_idx, row);

  /**
   * Colspan cho cell sdGroupHeader trên group row = displayedColumns.length.
   * Span TOÀN BỘ width data row vì group row chỉ có 1 cell.
   */
  sdGroupColspan = computed(() => this.configuration()?.displayedColumns?.length || 1);

  /**
   * Context truyền vào template `sdTableGroupDef`.
   *
   * why: bản cũ dựng object MỚI (kèm `items.map(i => i.data)` mới và 2 lần duyệt children
   * qua `isGroupAllSelected`/`isGroupIndeterminate`) ở MỖI CD pass, cho MỖI group row —
   * `ngTemplateOutlet` thấy context đổi reference nên phải dựng lại embedded view. Giờ
   * context được `SdGroupPipe` precompute và cache trên `meta.group`; ở đây chỉ đọc ra
   * (fallback `??=` cho header không do pipe sinh) nên reference ổn định qua các pass.
   *
   * why: 3 field selection/expand thì phải làm TƯƠI mỗi lần đọc — `SdGroupPipe` dựng context
   * lúc header được sinh ra, thời điểm đó `selector.selectable` của children vẫn còn là mặc
   * định `false` (chỉ `SdSelectionVisiblePipe` ở cell BODY mới đặt đúng, mà CDK dựng header
   * trước body). Cache lại giá trị tính ở thời điểm đó là khoá cứng `isSelected = false`.
   * Mutate TẠI CHỖ để `ngTemplateOutlet` vẫn thấy cùng một reference và không dựng lại view.
   */
  groupContext = (header: SdTableItem<T>): SdTableGroupDefContext<T> => {
    const group = header.meta.group;
    if (!group) return buildGroupHeaderContext(header, this.groupHost);
    const context = (group.context ??= buildGroupHeaderContext(header, this.groupHost));
    context.isSelected = this.isGroupAllSelected(header);
    context.indeterminate = this.isGroupIndeterminate(header);
    context.isExpanded = group.isExpanded ?? true;
    return context;
  };

  /** Group name for the group checkbox label: the resolved group values, e.g. "Hà Nội, Online". */
  // why: giá trị nhóm có thể là object/Date/null; chỉ đọc giá trị nguyên thủy để không ra "[object Object]" hay chuỗi
  // ngày tiếng Anh. Nhóm không có giá trị đọc được thì dùng "—".
  groupLabel = (header: SdTableItem<T>): string =>
    Object.values(header.meta.group?.values ?? {})
      .filter(value => (typeof value === 'string' && value.trim() !== '') || typeof value === 'number' || typeof value === 'boolean')
      .map(value => String(value))
      .join(', ') || '—';

  rowStyle = (row: SdTableItem<T>, index?: number): Record<string, string> | null => {
    const fn = this.tableOption()?.style?.rowCss;
    if (!fn) return null;
    const tree = row.meta?.tree;
    const ctx =
      this.tableOption()?.tree && tree ? { level: tree.level, hasChildren: tree.hasChildren, isExpanded: tree.isExpanded } : undefined;
    return fn(row.data, index, ctx);
  };

  /**
   * Resolve `style.rowCss` MỘT LẦN cho mỗi row và cache vào `meta.rowStyle`.
   *
   * why: template cũ bind `[ngStyle]="rowStyle(row)"` — mỗi CD pass là một lần gọi callback
   * của consumer cho TỪNG dòng, và callback trả object MỚI nên `NgStyle` phải chạy
   * KeyValueDiffer trên mọi dòng ở mọi pass. Gọi ở cuối `#render` và sau mỗi lần tree
   * toggle (level / isExpanded / children mới format đều là input của `rowCss`).
   */
  #applyRowStyles = () => {
    const hasRowCss = !!this.tableOption()?.style?.rowCss;
    const roots = this.items();
    const rows = this.tableOption()?.tree ? collectFormattedTreeRows(roots) : roots;
    for (const row of rows) {
      row.meta.rowStyle = hasRowCss ? this.rowStyle(row) : null;
    }
  };

  // why: khi preserveSelection bật, giữ map nội bộ id → SdTableItem để selection
  // không mất qua filter / paginate / sort / reload (kể cả server re-fetch tạo refs mới).
  // Map chỉ bị clear khi user gọi onClearSelection (nút X) hoặc bỏ chọn từng item.
  #preservedSelectedMap = new Map<string, SdTableItem<T>>();

  #preserveEnabled = () => this.tableOption()?.selector?.preserveSelection === true;

  // Restore isSelected cho item visible nào id đã có trong preserved map.
  // Đồng thời update reference trong map sang SdTableItem mới (cần thiết khi server
  // re-fetch tạo refs mới, ta muốn map giữ ref hiện hành để các tham chiếu downstream OK).
  #restorePreservedSelection = () => {
    if (!this.#preserveEnabled()) return;
    restorePreservedSelection(this.#getSelectionRows(), this.#preservedSelectedMap);
  };

  #updateSelectedItems = () => {
    const rows = this.#getSelectionRows();

    if (this.#preserveEnabled()) {
      // Sync map theo state visible: add nếu selected, remove nếu deselected.
      // Off-page items giữ nguyên trong map (không bị visit ở đây).
      this.selectedTableItems.set(syncPreservedSelection(rows, this.#preservedSelectedMap));
    } else {
      this.selectedTableItems.set(rows.filter(item => item.meta.selector!.isSelected));
    }
    prepareTableSelection(collectFormattedTreeRows(this.items()), this.selectedTableItems(), this.tableOption()?.selector);
    this.#syncGroupSelectionState();
    this.#ref.detectChanges();
  };

  /** Đưa mọi bộ lọc về mặc định, kể cả ô bắt buộc, rồi đọc lại. */
  clearFilter = (): void => this.filterSession.reset();

  /**
   * Đặt bộ lọc rồi đọc lại; ghi đè cả phần người dùng đang nhập. Bỏ trống `columnFilter` thì lọc dưới cột về trống, bỏ trống
   * `search` (hoặc một phần của nó) thì phần đó giữ nguyên. `search.filters` thay cả bộ: ô không nêu thì trống.
   */
  setFilter = (value?: { columnFilter?: Record<string, any>; search?: Partial<SdTableSearchValue> }): void => this.filterSession.set(value);

  get dataItems(): T[] {
    return this.items().map(item => item.data);
  }

  get selectedItems(): T[] {
    return this.selectedTableItems().map(item => item.data);
  }

  detectChanges = () => {
    this.dataRevision.update(value => value + 1);
    this.#refreshAggregate();
    this.#updateSelectedItems();
    this.#syncSelectAllState();
  };

  /** "Về mặc định" in the settings modal also forgets the filter form and the filters of the search bar the user chose. */
  onConfigDefaultsRestored = () => {
    this.filterRegister?.configuration.remove();
    this.filterSession.settle();
  };

  /** Apply in the settings modal with a changed "Bộ lọc" tab. */
  onConfigFilterApplied = (configuration: Partial<TableFilterConfiguration>) => this.filterSession.configure(configuration);

  onColumnResize = (field: string, width: string) => {
    // persistColumnWidth ghi storage (silent) và emit widthChange$,
    // subscriber trong constructor đã update configuration() signal đồng bộ.
    this.#configService.persistColumnWidth(field, width);

    const onResize = this.tableOption()?.config?.onResize;
    if (!onResize) return;
    onResize(field, width, buildColumnWidthMap(this.configuration()?.column));
  };

  getSortAria = (field: string): 'none' | 'ascending' | 'descending' => {
    const sort = this.sort();
    if (sort?.active !== field) return 'none';
    if (sort.direction === 'asc') return 'ascending';
    if (sort.direction === 'desc') return 'descending';
    return 'none';
  };

  trackBy = (index: number, item: SdTableItem) => {
    return item.meta.id;
  };

  // Offset STT theo paging — computed memoize, không tính lại trừ khi paginator đổi.
  // Template chỉ cần đọc pageOffset() rồi cộng `i + 1` (rẻ hơn gọi function).
  pageOffset = computed(() => {
    this.pageRevision();
    if (this.unknownTotal()) {
      // why: row numbers belong to the rows on screen, not to a page that is still loading or failed.
      const shown = this.#shownPage();
      return shown ? shown.pageIndex * shown.pageSize : 0;
    }
    const p = this.paginator();
    return (p?.pageIndex ?? 0) * (p?.pageSize ?? 0);
  });

  isReorderDisabled(item: SdTableItem<T>): boolean {
    const opt = this.tableOption()?.rowReorder;
    const idx = this.#itemIndexMap.get(item) ?? -1;
    return isReorderItemDisabled(item, opt, idx);
  }

  reorderSortPredicate = (index: number, drag: CdkDrag<SdTableItem<T>>, drop: CdkDropList<SdTableItem<T>[]>): boolean => {
    const opt = this.tableOption()?.rowReorder;
    return canSortReorder({
      enabled: opt?.enabled,
      index,
      dragItem: drag.data,
      allItems: drop.data,
      hasGroup: !!this.tableOption()?.group,
    });
  };

  onReorderDrop(event: CdkDragDrop<SdTableItem<T>[]>): void {
    const { previousIndex, currentIndex } = event;
    if (previousIndex === currentIndex) return;
    const result = reorderTableItems({
      items: this.items(),
      renderedItems: event.container.data,
      previousRenderedIndex: previousIndex,
      currentRenderedIndex: currentIndex,
      localItems: this.tableOption()?.type === 'local' ? this.#localItems : undefined,
    });
    this.items.set(result.items);
    if (this.tableOption()?.type === 'local' && result.localItems) {
      this.#localItems = result.localItems;
    }
    this.table()?.renderRows();
    this.tableOption()?.rowReorder?.onChange?.(
      result.items.map(i => i.data),
      event.item.data.data,
      result.fromIndex,
      result.toIndex
    );
    this.#refreshAggregate();
  }
}
