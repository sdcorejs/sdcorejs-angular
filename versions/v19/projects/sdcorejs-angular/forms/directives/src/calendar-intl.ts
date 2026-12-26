import { ApplicationRef, inject, Provider } from '@angular/core';
import { MatDatepickerIntl } from '@angular/material/datepicker';
import { I18nService } from '@sdcorejs/angular/i18n';

const LABELS = {
  prevMonthLabel: 'core.form.calendar.prev-month',
  nextMonthLabel: 'core.form.calendar.next-month',
  prevYearLabel: 'core.form.calendar.prev-year',
  nextYearLabel: 'core.form.calendar.next-year',
  prevMultiYearLabel: 'core.form.calendar.prev-years',
  nextMultiYearLabel: 'core.form.calendar.next-years',
  switchToMonthViewLabel: 'core.form.calendar.choose-date',
  switchToMultiYearViewLabel: 'core.form.calendar.choose-month',
  closeCalendarLabel: 'core.form.calendar.close',
  comparisonDateLabel: 'core.form.calendar.comparison',
} as const;

/**
 * Tên các nút của lịch theo `I18nService`. Nhãn mà ứng dụng tự đặt trong `MatDatepickerIntl` của mình được giữ nguyên.
 *
 * Internal (`ɵ`): not covered by SemVer.
 */
export function ɵprovideSdCalendarIntl(): Provider {
  return {
    provide: MatDatepickerIntl,
    useFactory: () => {
      // why: `MatDatepickerModule` tự provide một MatDatepickerIntl mới trong injector của component standalone, che mất bản
      // ứng dụng khai ở gốc. Nên hỏi cả hai nơi: bản gần nhất rồi tới bản ở gốc.
      const sources = [inject(MatDatepickerIntl, { skipSelf: true }), inject(ApplicationRef).injector.get(MatDatepickerIntl)];
      const i18n = inject(I18nService);
      const defaults = new MatDatepickerIntl();
      const intl = new MatDatepickerIntl();
      const customized = <K extends keyof MatDatepickerIntl>(member: K) => sources.find(source => source[member] !== defaults[member]);
      for (const [label, key] of Object.entries(LABELS) as [keyof typeof LABELS, string][]) {
        // why: đọc lúc lịch cần nhãn, nên lần mở sau dùng ngôn ngữ mới mà không phải theo dõi việc đổi ngôn ngữ.
        Object.defineProperty(intl, label, { get: () => customized(label)?.[label] ?? i18n.t(key) });
      }
      intl.formatYearRange = (start, end) => (customized('formatYearRange') ?? defaults).formatYearRange(start, end);
      intl.formatYearRangeLabel = (start, end) => (customized('formatYearRangeLabel') ?? defaults).formatYearRangeLabel(start, end);
      return intl;
    },
  };
}
