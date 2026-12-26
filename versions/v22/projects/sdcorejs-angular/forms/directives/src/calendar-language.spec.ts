import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { OverlayContainer } from '@angular/cdk/overlay';
import { Component, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDatepickerIntl } from '@angular/material/datepicker';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { SdChipCalendar } from '@sdcorejs/angular/forms/chip-calendar';
import { SdDate } from '@sdcorejs/angular/forms/date';
import { SdDateRange } from '@sdcorejs/angular/forms/date-range';
import { SdDatetime } from '@sdcorejs/angular/forms/datetime';
import { I18nService } from '@sdcorejs/angular/i18n';
import type { Language } from '@sdcorejs/utils/models';

// #232: the calendars follow I18nService, not the locale fixed in the providers of each component.

interface Openable {
  open(): void;
}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdDate, SdDateRange, SdDatetime, SdChipCalendar],
  template: `
    @switch (type) {
      @case ('date') {
        <sd-date #field model="2026/12/24" />
      }
      @case ('date-range') {
        <sd-date-range #field [model]="{ from: '2026/12/24', to: '2026/12/24' }" />
      }
      @case ('datetime') {
        <sd-datetime #field model="2026/12/24 08:30:00" />
      }
      @case ('chip-calendar') {
        <sd-chip-calendar #field [model]="['2026/12/24']" />
      }
    }
  `,
})
class Host {
  readonly field = viewChild.required<Openable>('field');
  type = 'date';
}

const EXPECTED: Record<Language, { week: string; months: string; previous: string; choose: string; next: string; day: RegExp }> = {
  vi: {
    week: 'T2 T3 T4 T5 T6 T7 CN',
    months: 'THG 1 THG 2 THG 12',
    previous: 'Tháng trước',
    choose: 'Chọn tháng và năm',
    next: 'Tháng sau',
    day: /^24 (thg|tháng) 12, 2026$/,
  },
  en: {
    week: 'S M T W T F S',
    months: 'JAN FEB DEC',
    previous: 'Previous month',
    choose: 'Choose month and year',
    next: 'Next month',
    day: /^Dec(ember)? 24, 2026$/,
  },
  ja: {
    week: '日 月 火 水 木 金 土',
    months: '1月 2月 12月',
    previous: '前の月',
    choose: '年月を選択',
    next: '次の月',
    day: /^2026年12月24日$/,
  },
  ko: {
    week: '일 월 화 수 목 금 토',
    months: '1월 2월 12월',
    previous: '이전 달',
    choose: '연도와 월 선택',
    next: '다음 달',
    day: /^2026년 12월 24일$/,
  },
  zh: {
    week: '一 二 三 四 五 六 日',
    months: '1月 2月 12月',
    previous: '上个月',
    choose: '选择年月',
    next: '下个月',
    day: /^2026年12月24日$/,
  },
};

const wait = (ms = 20) => new Promise<void>(resolve => setTimeout(resolve, ms));

describe('Calendars follow the I18nService language', () => {
  let fixture: ComponentFixture<Host>;
  let overlay: HTMLElement;

  beforeEach(() => TestBed.configureTestingModule({ imports: [Host, NoopAnimationsModule] }));

  function create(type: string): void {
    overlay = TestBed.inject(OverlayContainer).getContainerElement();
    fixture = TestBed.createComponent(Host);
    fixture.componentInstance.type = type;
    fixture.detectChanges();
  }

  async function open(): Promise<void> {
    fixture.componentInstance.field().open();
    fixture.detectChanges();
    await wait();
    fixture.detectChanges();
  }

  const all = (selector: string) => Array.from(overlay.querySelectorAll<HTMLElement>(selector));
  const text = (elements: HTMLElement[]) => elements.map(element => element.textContent?.trim());
  const week = () => text(all('.mat-calendar-table-header th [aria-hidden="true"]')).join(' ');
  const headerButtons = () => all('.sd-calendar-header button').map(button => button.getAttribute('aria-label'));
  const setLanguage = (language: Language) => TestBed.inject(I18nService).setLanguage(language, { reload: false });

  for (const type of ['date', 'date-range', 'datetime', 'chip-calendar']) {
    for (const language of Object.keys(EXPECTED) as Language[]) {
      it(`sd-${type} in ${language}`, async () => {
        const expected = EXPECTED[language];
        setLanguage(language);
        create(type);
        await open();

        expect(week()).toBe(expected.week);
        expect(headerButtons()).toEqual([expected.previous, expected.choose, expected.next]);
        const day = all('.mat-calendar-body-cell').find(cell => expected.day.test(cell.getAttribute('aria-label') ?? ''));
        expect(day?.textContent?.trim()).withContext('the cell itself holds only the number').toBe('24');
        // 24/12/2026 là Thứ Năm.
        const column = Array.from(day!.closest('tr')!.querySelectorAll('.mat-calendar-body-cell')).indexOf(day!);
        expect(column).toBe(language === 'vi' || language === 'zh' ? 3 : 4);

        const choose = () => all('.sd-calendar-header__period')[0].click();
        choose();
        fixture.detectChanges();
        await wait();
        all('.mat-calendar-body-cell')
          .find(cell => cell.textContent?.includes('2026'))!
          .click();
        fixture.detectChanges();
        await wait();
        fixture.detectChanges();
        const months = text(all('mat-year-view .mat-calendar-body-cell-content'));
        expect([months[0], months[1], months[11]].join(' ')).toBe(expected.months);
      });
    }
  }

  it('uses the new language the next time the calendar opens', async () => {
    create('date');
    await open();
    expect(week()).toBe(EXPECTED.vi.week);
    all('.cdk-overlay-backdrop')[0].click();
    fixture.detectChanges();
    await wait();

    setLanguage('en');
    await open();
    expect(week()).toBe(EXPECTED.en.week);
    expect(headerButtons()[0]).toBe('Previous month');
  });

  it('keeps the text of the input and the model in dd/MM/yyyy and yyyy/MM/dd', async () => {
    for (const language of ['vi', 'en'] as const) {
      setLanguage(language);
      create('date');
      await wait();
      expect(fixture.nativeElement.querySelector('input').value).toBe('24/12/2026');
      fixture.destroy();
    }
  });

  it('keeps the labels an application sets in its own MatDatepickerIntl and translates the others', async () => {
    const intl = new MatDatepickerIntl();
    intl.nextMonthLabel = 'Sang tháng sau';
    TestBed.configureTestingModule({ providers: [{ provide: MatDatepickerIntl, useValue: intl }] });
    create('date');
    await open();
    expect(headerButtons()).toEqual(['Tháng trước', 'Chọn tháng và năm', 'Sang tháng sau']);
  });
});
