import { ChangeDetectionStrategy, Component, Injector, afterNextRender, computed, inject, signal } from '@angular/core';
import { SdButton } from '@sdcorejs/angular/components/button';
import {
  SdMapPanel,
  SdMapPanelDetailTemplateDirective,
  SdMapPanelItemTemplateDirective,
  type SdMapPanelItem,
  type SdMapPanelSelectEvent,
} from '@sdcorejs/angular/components/map-panel';
import { SdSegmentedComponent, type SdSegmentedItem, type SdSegmentedModel } from '@sdcorejs/angular/forms/segmented';
import { DemoPageComponent, DemoSectionComponent } from '../../../shared/demo-page.component';
import { DemoFakeMapAdapter, type FakeMapMode } from './examples/fake-map-adapter';
import { DEMO_LAYERS, DEMO_STALE_AFTER, type DemoStop, demoFleet, demoLargeFleet } from './examples/map-panel-demo.data';

type MapStateChoice = FakeMapMode | 'disabled';

@Component({
  selector: 'app-map-panel-demo',
  standalone: true,
  imports: [
    DemoPageComponent,
    DemoSectionComponent,
    SdButton,
    SdMapPanel,
    SdMapPanelDetailTemplateDirective,
    SdMapPanelItemTemplateDirective,
    SdSegmentedComponent,
  ],
  template: `
    <demo-page
      #demoPage
      title="Map Panel"
      description="SdMapPanel – danh sách đồng bộ với khe bản đồ do adapter của ứng dụng vẽ. Core UI không gắn nhà cung cấp bản đồ, không nhận khoá API. Trang này dùng adapter giả (SVG tự vẽ, không gọi mạng) và dữ liệu mẫu hư cấu.">
      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-van-tai') {
        <demo-section
          heading="Vận tải"
          [props]="[
            { name: 'adapter', value: 'adapter giả (SVG)' },
            { name: 'layers', value: '3 lớp' },
            { name: 'staleAfter', value: '10 phút' },
            { name: 'sdMapPanelDetailTemplate', value: 'Mở chuyến' },
          ]"
          note="Chọn ở danh sách (chuột, Enter, Space) thì bản đồ pan tới marker; bấm marker thì danh sách chọn theo, focus không đổi. Esc lần 1 đóng thẻ, lần 2 bỏ chọn. Xe 04 chưa có vị trí; Xe 03, Xe 07 có vị trí cũ.">
          <div class="map-example">
            <sd-map-panel
              class="map-example__panel"
              ariaLabel="Đội xe và điểm giao"
              autoId="fleet"
              [items]="fleetItems()"
              [adapter]="fleetAdapter"
              [layers]="layers"
              [staleAfter]="staleAfter"
              [(selectedId)]="selectedId"
              [(visibleLayers)]="visibleLayers"
              (sdSelect)="onSelect($event)">
              <div sdMapPanelToolbar class="map-example__toolbar">
                <input
                  class="map-example__search"
                  type="search"
                  placeholder="Tìm theo tên"
                  aria-label="Tìm theo tên"
                  [value]="keyword()"
                  (input)="keyword.set($any($event.target).value)" />
              </div>
              <ng-template [sdMapPanelItemTemplate]="fleetItems()" let-item>
                <span class="map-item">
                  <span class="map-item__title">{{ item.title }}</span>
                  <span class="map-item__status">{{ item.data.status }}</span>
                </span>
                @if (item.subtitle) {
                  <span class="map-item__subtitle">{{ item.subtitle }}</span>
                }
              </ng-template>
              <ng-template [sdMapPanelDetailTemplate]="fleetItems()" let-item let-close="close">
                <dl class="map-detail">
                  <dt>Mã</dt>
                  <dd>{{ item.data.code }}</dd>
                  <dt>Trạng thái</dt>
                  <dd>{{ item.data.status }}</dd>
                  @if (item.data.progress) {
                    <dt>Điểm đã giao</dt>
                    <dd>{{ item.data.progress }}</dd>
                  }
                </dl>
                @if (item.data.kind === 'vehicle') {
                  <div class="map-detail__footer">
                    <sd-button type="fill" color="primary" title="Mở chuyến" autoId="map-open-trip" (click)="openTrip(item)" />
                  </div>
                }
              </ng-template>
            </sd-map-panel>
            <p class="map-example__log" data-select-log>{{ log() }}</p>
          </div>
        </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-trang-thai-ban-do') {
        <demo-section
          heading="Trạng thái bản đồ"
          [props]="[
            { name: 'mapState', value: 'auto | disabled' },
            { name: 'sdMapError', value: 'unknown' },
          ]"
          note="Đang tải: mount chưa xong, danh sách vẫn dùng được. Lỗi: mount bị từ chối, bấm Thử lại thì mount lại (adapter giả thành công ở lần 2). Tắt: mapState=disabled, danh sách chiếm toàn bộ.">
          <div class="map-example">
            <sd-segmented label="Trạng thái" size="sm" [items]="stateChoices" [model]="mapChoice()" (sdChange)="chooseState($event)" />
            <sd-map-panel
              class="map-example__panel map-example__panel--short"
              ariaLabel="Đội xe"
              autoId="states"
              [items]="stateItems"
              [adapter]="stateAdapter()"
              [mapState]="mapChoice() === 'disabled' ? 'disabled' : 'auto'"
              [staleAfter]="staleAfter"
              (sdMapError)="mapErrors.set(mapErrors() + 1)" />
            <p class="map-example__log" data-error-log>sdMapError: {{ mapErrors() }}</p>
          </div>
        </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-danh-sach-rong') {
        <demo-section
          heading="Danh sách rỗng"
          [props]="[{ name: 'items', value: '[]' }]"
          note="Không có mục: cột danh sách hiện trạng thái rỗng, bản đồ nhận setItems([]).">
          <div class="map-example">
            <sd-map-panel class="map-example__panel map-example__panel--short" ariaLabel="Đội xe" autoId="empty" [items]="[]" [adapter]="emptyAdapter" />
          </div>
        </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-bo-cuc-hep') {
        <demo-section
          heading="Bố cục hẹp"
          [props]="[
            { name: 'host', value: '< 900px' },
            { name: 'sd-segmented', value: 'Danh sách | Bản đồ' },
          ]"
          note="Khung rộng 420px: mỗi lúc một vùng. Bản đồ chỉ mount khi chuyển sang Bản đồ lần đầu; chọn marker mở thẻ chi tiết dạng bottom sheet trong khung.">
          <div class="map-example map-example--narrow">
            <sd-map-panel
              class="map-example__panel"
              ariaLabel="Đội xe"
              autoId="narrow"
              [items]="narrowItems"
              [adapter]="narrowAdapter"
              [layers]="layers"
              [staleAfter]="staleAfter" />
          </div>
        </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-500-muc') {
        <demo-section
          heading="500 mục"
          [props]="[
            { name: 'items', value: '500' },
            { name: 'density', value: 'compact' },
          ]"
          note="Danh sách không ảo hoá: đo thời gian từ lúc đặt items tới khi render xong. Dữ liệu lớn hơn nên lọc phía server.">
          <div class="map-example">
            <sd-button type="light" color="primary" title="Nạp 500 mục" autoId="map-load-500" (click)="loadLarge()" />
            <sd-map-panel
              class="map-example__panel"
              ariaLabel="500 xe"
              autoId="large"
              density="compact"
              [items]="largeItems()"
              [adapter]="largeAdapter" />
            <p class="map-example__log" data-render-time>{{ renderTime() }}</p>
          </div>
        </demo-section>
      }
    </demo-page>
  `,
  styles: [
    `
      .map-example {
        display: flex;
        flex-direction: column;
        gap: 12px;
        width: 100%;
        min-width: 0;
      }
      .map-example--narrow {
        max-width: 420px;
      }
      .map-example__panel {
        height: 560px;
      }
      .map-example__panel--short {
        height: 420px;
      }
      .map-example__toolbar {
        display: flex;
      }
      .map-example__search {
        box-sizing: border-box;
        width: 100%;
        height: var(--sd-control-height-sm, 32px);
        padding: 0 10px;
        border: 1px solid var(--sd-control-border, var(--sd-border));
        border-radius: var(--sd-control-radius, 8px);
        background: var(--sd-surface);
        color: var(--sd-text);
        font: inherit;
      }
      .map-example__log {
        margin: 0;
        color: var(--sd-text-secondary);
        font-size: var(--sd-font-size-12, 12px);
      }
      .map-item {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 8px;
      }
      .map-item__title {
        font-weight: var(--sd-font-weight-medium, 500);
        overflow-wrap: anywhere;
      }
      .map-item__status,
      .map-item__subtitle {
        color: var(--sd-text-secondary);
        font-size: var(--sd-font-size-12, 12px);
        white-space: nowrap;
      }
      .map-detail {
        display: grid;
        grid-template-columns: auto 1fr;
        gap: 4px 12px;
        margin: 0;
        font-size: var(--sd-font-size-14, 14px);
      }
      .map-detail dt {
        color: var(--sd-text-secondary);
      }
      .map-detail dd {
        margin: 0;
      }
      .map-detail__footer {
        display: flex;
        justify-content: flex-end;
        margin: 12px -16px -12px;
        padding: 12px 16px;
        border-top: 1px solid var(--sd-border);
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapPanelDemoComponent {
  readonly #injector = inject(Injector);
  readonly #now = Date.now();
  protected readonly layers = DEMO_LAYERS;
  protected readonly staleAfter = DEMO_STALE_AFTER;

  // Vận tải
  protected readonly fleetAdapter = new DemoFakeMapAdapter();
  readonly #fleet = demoFleet(this.#now);
  protected readonly keyword = signal('');
  protected readonly fleetItems = computed(() => {
    const keyword = this.keyword().trim().toLocaleLowerCase('vi');
    return keyword ? this.#fleet.filter(item => item.title.toLocaleLowerCase('vi').includes(keyword)) : this.#fleet;
  });
  protected readonly selectedId = signal<string | null>(null);
  protected readonly visibleLayers = signal<readonly string[] | null>(null);
  protected readonly log = signal('sdSelect: —');

  // Trạng thái bản đồ
  protected readonly stateChoices: readonly SdSegmentedItem<MapStateChoice>[] = [
    { value: 'ready', label: 'Đã tải' },
    { value: 'loading', label: 'Đang tải' },
    { value: 'fail-once', label: 'Lỗi' },
    { value: 'disabled', label: 'Tắt' },
  ];
  protected readonly mapChoice = signal<MapStateChoice>('ready');
  protected readonly stateAdapter = signal(new DemoFakeMapAdapter());
  protected readonly stateItems = demoFleet(this.#now).slice(0, 6);
  protected readonly mapErrors = signal(0);

  // Danh sách rỗng, bố cục hẹp
  protected readonly emptyAdapter = new DemoFakeMapAdapter();
  protected readonly narrowAdapter = new DemoFakeMapAdapter();
  protected readonly narrowItems = demoFleet(this.#now);

  // 500 mục
  protected readonly largeAdapter = new DemoFakeMapAdapter();
  protected readonly largeItems = signal<readonly SdMapPanelItem<DemoStop>[]>(demoLargeFleet(20, this.#now));
  protected readonly renderTime = signal('Bấm “Nạp 500 mục” để đo.');

  protected onSelect(event: SdMapPanelSelectEvent<DemoStop>): void {
    this.log.set(`sdSelect: ${event.item.title} (${event.source === 'map' ? 'từ bản đồ' : 'từ danh sách'})`);
  }

  protected openTrip(item: SdMapPanelItem<DemoStop>): void {
    this.log.set(`Mở chuyến của ${item.title} (${item.data.code})`);
  }

  protected chooseState(value: SdSegmentedModel<MapStateChoice>): void {
    if (typeof value !== 'string') return;
    this.mapChoice.set(value);
    // A new adapter for each choice: the panel destroys the old handle and mounts the new adapter.
    if (value !== 'disabled') this.stateAdapter.set(new DemoFakeMapAdapter({ mode: value }));
  }

  /** MP-E-03: time from setting 500 items to the end of the render that shows them. */
  protected loadLarge(): void {
    const start = performance.now();
    this.largeItems.set(demoLargeFleet(500));
    afterNextRender(
      () => {
        const options = document.querySelectorAll('[data-autoid="components-map-panel-large"] [role="option"]').length;
        this.renderTime.set(`Render ${options} mục: ${Math.round(performance.now() - start)} ms`);
      },
      { injector: this.#injector }
    );
  }
}
