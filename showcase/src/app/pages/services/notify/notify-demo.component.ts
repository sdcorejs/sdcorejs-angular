import { ChangeDetectionStrategy, Component, createEnvironmentInjector, DestroyRef, EnvironmentInjector, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { DemoPageComponent, DemoSectionComponent } from '../../../shared/demo-page.component';
import { ISdNotifyConfiguration, SD_NOTIFY_CONFIGURATION, SdNotifyPosition, SdNotifyService } from '@sdcorejs/angular/services/notify';
import type { SdIconShape } from '@sdcorejs/angular/modules/icon';

@Component({
  selector: 'app-notify-demo',
  standalone: true,
  imports: [DemoPageComponent, DemoSectionComponent, MatButtonModule],
  template: `
    <demo-page #demoPage title="Notify" description="SdNotifyService – toast container được mount một lần ở &lt;body&gt;. Thông báo success/info hiển thị ngay, warning/error gom nhóm 500ms (debounce) để tránh spam.">
      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-4-loai-toast') {
      <demo-section heading="4 loại toast" [props]="[{ name: 'type', value: 'success / error / info / warning' }]" note="success / info / warning / error với thông điệp ngắn.">
        <button mat-flat-button color="primary" (click)="onInfo()">info</button>
        <button mat-flat-button style="background:#2e7d32;color:#fff" (click)="onSuccess()">success</button>
        <button mat-flat-button style="background:#ed6c02;color:#fff" (click)="onWarning()">warning</button>
        <button mat-flat-button color="warn" (click)="onError()">error</button>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-thoi-luong-tuy-chinh') {
      <demo-section heading="Thời lượng tùy chỉnh" [props]="[{ name: 'duration', value: 'ms' }]" note="duration tính bằng ms. Mặc định 3000ms cho success/info, 5000ms cho warning/error.">
        <button mat-stroked-button (click)="onShort()">Toast 1.5 giây</button>
        <button mat-stroked-button (click)="onLong()">Toast 8 giây</button>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-toast-co-action') {
      <demo-section heading="Toast có action" [props]="[{ name: 'actionLabel', value: 'text' }]" note="actionLabel + onAction để gắn nút bấm vào toast.">
        <button mat-stroked-button color="primary" (click)="onAction()">Toast có nút "Hoàn tác"</button>
      </demo-section>
      }

      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-don-dep') {
      <demo-section heading="Dọn dẹp" [props]="[{ name: 'clearAll()', value: 'method' }]" note="clearAll() xóa toàn bộ; clearByType('error') xóa theo loại.">
        <button mat-stroked-button (click)="onSpam()">Tạo 3 toast cùng lúc</button>
        <button mat-stroked-button color="warn" (click)="onClear()">Xóa tất cả</button>
      </demo-section>
      }
      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-icon-shape') {
        <demo-section
          heading="Icon shape"
          [props]="[
            { name: 'iconShape', value: 'square / circle / none' },
            { name: 'provideSdIcon', value: '{ defaultShape }' },
          ]"
          note="Mặc định square bo 8px (token --sd-icon-shape-radius). circle giữ kiểu tròn cũ; none bỏ nền, giữ kích thước ô.">
          <button mat-stroked-button (click)="onShape('square')">square</button>
          <button mat-stroked-button (click)="onShape('circle')">circle</button>
          <button mat-stroked-button (click)="onShape('none')">none</button>
        </demo-section>
      }
      @if (!demoPage.focusedSectionId || demoPage.focusedSectionId === 'example-vi-tri') {
        <demo-section
          heading="Vị trí"
          [props]="[
            { name: 'position', value: 'top-right / top-left / top-center / bottom-right / bottom-left / bottom-center' },
            { name: 'offset', value: '{ block, inline }' },
            { name: 'mobile', value: '{ position, offset }' },
          ]"
          note="Đặt một lần cho cả ứng dụng bằng SD_NOTIFY_CONFIGURATION. Chỉ cần offset.block lớn hơn chiều cao header là toast không che nút của header.">
          @for (position of positions; track position) {
            <button mat-stroked-button (click)="onPosition({ position })">{{ position }}</button>
          }
          <button mat-stroked-button (click)="onPosition({ offset: { block: '96px' } })">offset.block 96px</button>
          <button mat-stroked-button (click)="onPosition({ offset: { block: '96px' }, mobile: { offset: { block: '4px', inline: '8px' } } })">
            offset.block 96px, mobile 4px
          </button>
        </demo-section>
      }
    </demo-page>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotifyDemoComponent {
  readonly #notify = inject(SdNotifyService);
  readonly #environment = inject(EnvironmentInjector);
  #positioned?: EnvironmentInjector;

  readonly positions: SdNotifyPosition[] = ['top-right', 'top-left', 'top-center', 'bottom-right', 'bottom-left', 'bottom-center'];

  constructor() {
    inject(DestroyRef).onDestroy(() => this.#positioned?.destroy());
  }

  /** Ứng dụng khai SD_NOTIFY_CONFIGURATION một lần ở root; demo dựng một service riêng cho mỗi vị trí để thử tại chỗ. */
  onPosition(configuration: ISdNotifyConfiguration) {
    this.#positioned?.destroy();
    this.#positioned = createEnvironmentInjector(
      [SdNotifyService, { provide: SD_NOTIFY_CONFIGURATION, useValue: configuration }],
      this.#environment,
    );
    const notify = this.#positioned.get(SdNotifyService);
    notify.info('Thông báo trước');
    const mobile = configuration.mobile?.offset?.block;
    notify.success(configuration.position ?? `offset.block: ${configuration.offset?.block}${mobile ? `, mobile: ${mobile}` : ''}`);
  }

  onInfo() { this.#notify.info('Đã tải dữ liệu xong.'); }
  onSuccess() { this.#notify.success('Lưu bản ghi thành công.'); }
  onWarning() { this.#notify.warning('Dung lượng tệp gần đạt giới hạn.'); }
  onError() { this.#notify.error('Không thể kết nối tới máy chủ.'); }

  onShort() { this.#notify.info('Toast biến mất sau 1.5 giây.', { duration: 1500 }); }
  onLong() { this.#notify.success('Toast ở lại 8 giây.', { duration: 8000 }); }

  onShape(iconShape: SdIconShape) { this.#notify.success(`Toast với iconShape: '${iconShape}'.`, { iconShape }); }

  onAction() {
    this.#notify.success('Đã xóa 1 bản ghi.', {
      actionLabel: 'Hoàn tác',
      onAction: () => this.#notify.info('Đã khôi phục bản ghi.'),
    });
  }

  onSpam() {
    this.#notify.info('Thông báo 1');
    this.#notify.success('Thông báo 2');
    this.#notify.warning('Thông báo 3');
  }

  onClear() { this.#notify.clearAll(); }
}
