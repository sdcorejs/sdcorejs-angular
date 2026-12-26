import { Injectable } from '@angular/core';
import { ɵsdInjectCalendarLanguage } from '@sdcorejs/angular/forms/models';
import { ɵsdInjectDateTime } from '@sdcorejs/angular/services/date-time';
import { SdNativeDateAdapter } from '@sdcorejs/angular-material-datetime';

/**
 * `SdNativeDateAdapter` whose `today()` follows `ISdCoreConfiguration.timeZone`.
 *
 * The picker's Now button and the calendar's today marker both come from `today()`, and Now uses it
 * as date AND time, so this returns the current wall clock in the zone (not 00:00). Without a zone it
 * is the base adapter unchanged.
 *
 * The calendar (weekdays, months, day labels, first day of the week) follows `I18nService`; the text formats of the input
 * keep `MAT_DATE_LOCALE`.
 */
@Injectable()
export class SdDatetimeTimeZoneAdapter extends SdNativeDateAdapter {
  readonly #dateTime = ɵsdInjectDateTime();
  readonly #language = ɵsdInjectCalendarLanguage();

  override getDayOfWeekNames(style: 'long' | 'short' | 'narrow'): string[] {
    return this.#language.weekdays(style);
  }

  override getMonthNames(style: 'long' | 'short' | 'narrow'): string[] {
    return this.#language.months(style);
  }

  override getFirstDayOfWeek(): number {
    return this.#language.firstDayOfWeek();
  }

  override format(date: Date, displayFormat: string | Intl.DateTimeFormatOptions): string {
    return typeof displayFormat !== 'string' && this.isValid(date)
      ? this.#language.format(date, displayFormat)
      : super.format(date, displayFormat);
  }

  override today(): Date {
    return this.#dateTime && this.#dateTime.timeZone !== 'local' ? this.#dateTime.now() : super.today();
  }
}
