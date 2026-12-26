import { InjectionToken } from '@angular/core';

/** Góc hoặc cạnh màn hình đặt toast. Vị trí phía dưới xếp toast mới gần mép dưới nhất. */
export type SdNotifyPosition = 'top-right' | 'top-left' | 'top-center' | 'bottom-right' | 'bottom-left' | 'bottom-center';

/** Cấu hình chung cho mọi toast của `SdNotifyService`. */
export interface ISdNotifyConfiguration {
  /** Mặc định `'top-right'`. */
  position?: SdNotifyPosition;
  /** Khoảng cách tới mép màn hình, là độ dài CSS. Mặc định `20px` cho cả hai chiều. */
  offset?: {
    /** Tới mép trên hoặc mép dưới, theo `position`. Đặt bằng chiều cao header để toast nằm dưới các nút của header. */
    block?: string;
    /** Tới mép trái hoặc mép phải. Không dùng cho vị trí `*-center`; ở màn hẹp không vượt quá 20px. */
    inline?: string;
  };
  /** Chỗ đặt riêng cho điện thoại, theo breakpoint của `SdViewportService`. Giá trị nào bỏ trống thì dùng giá trị chung. */
  mobile?: Pick<ISdNotifyConfiguration, 'position' | 'offset'>;
}

export const SD_NOTIFY_CONFIGURATION = new InjectionToken<ISdNotifyConfiguration>('sd-notify.configuration');
