import { inject, Injectable } from '@angular/core';
import { NativeDateAdapter } from '@angular/material/core';
import { I18nService } from '@sdcorejs/angular/i18n';

type SdCalendarNameStyle = 'long' | 'short' | 'narrow';

/**
 * Tên thứ, tên tháng, nhãn ngày và ngày đầu tuần của lịch theo `I18nService`. Lịch hỏi lại mỗi lần mở nên đổi ngôn ngữ
 * lúc đang chạy có hiệu lực từ lần mở sau. Internal (`ɵ`): not covered by SemVer.
 */
export interface ɵSdCalendarLanguage {
  /** Bắt đầu từ Chủ nhật, như `DateAdapter.getDayOfWeekNames()`. */
  weekdays(style: SdCalendarNameStyle): string[];
  months(style: SdCalendarNameStyle): string[];
  /** 0 là Chủ nhật. */
  firstDayOfWeek(): number;
  format(date: Date, options: Intl.DateTimeFormatOptions): string;
}

// why: `Intl.Locale.getWeekInfo()` chưa có ở Firefox. Ngôn ngữ không ở đây bắt đầu từ Chủ nhật.
const MONDAY_FIRST = /^(vi|zh)\b/;

/** MUST be called from an injection context. */
export function ɵsdInjectCalendarLanguage(): ɵSdCalendarLanguage {
  const i18n = inject(I18nService);
  const format = (date: Date, options: Intl.DateTimeFormatOptions): string => {
    // why: định dạng phần ngày theo UTC, như NativeDateAdapter: múi giờ cũ có độ lệch lẻ giây làm Intl ra ngày trước đó.
    const day = new Date(0);
    day.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate());
    return new Intl.DateTimeFormat(i18n.locale(), { ...options, timeZone: 'UTC' }).format(day);
  };
  return {
    format,
    // 01/01/2017 là Chủ nhật.
    weekdays: style => Array.from({ length: 7 }, (_, day) => format(new Date(2017, 0, day + 1), { weekday: style })),
    months: style =>
      Array.from({ length: 12 }, (_, month) =>
        // why: `Intl` không rút gọn tên tháng tiếng Việt đứng một mình ("Tháng 12"), quá dài cho ô của bảng chọn tháng.
        style !== 'long' && i18n.locale().startsWith('vi') ? `Thg ${month + 1}` : format(new Date(2017, month, 1), { month: style })
      ),
    firstDayOfWeek: () => (MONDAY_FIRST.test(i18n.locale()) ? 1 : 0),
  };
}

/** `NativeDateAdapter` có lịch theo ngôn ngữ của `I18nService`. Internal (`ɵ`): not covered by SemVer. */
@Injectable()
export class ɵSdCalendarDateAdapter extends NativeDateAdapter {
  readonly #language = ɵsdInjectCalendarLanguage();

  override getDayOfWeekNames(style: SdCalendarNameStyle): string[] {
    return this.#language.weekdays(style);
  }

  override getMonthNames(style: SdCalendarNameStyle): string[] {
    return this.#language.months(style);
  }

  override getFirstDayOfWeek(): number {
    return this.#language.firstDayOfWeek();
  }

  // why: ô ngày của lịch chỉ có số. `Intl` tiếng Nhật, Hàn, Trung thêm chữ "ngày" vào từng ô.
  override getDateNames(): string[] {
    return Array.from({ length: 31 }, (_, day) => String(day + 1));
  }

  override format(date: Date, displayFormat: Intl.DateTimeFormatOptions): string {
    if (!this.isValid(date)) throw new Error('ɵSdCalendarDateAdapter: Cannot format invalid date.');
    return this.#language.format(date, displayFormat);
  }
}
