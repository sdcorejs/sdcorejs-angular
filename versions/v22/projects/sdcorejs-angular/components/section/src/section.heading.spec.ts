import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SdSection, type SdSectionAppearance, type SdSectionHeadingLevel } from './section.component';

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdSection],
  template: `
    <sd-section id="plain" title="Thông tin chung" subTitle="Hồ sơ" [appearance]="appearance()" [collapsible]="collapsible()">
      <sd-section id="nested" title="Địa chỉ" [headingLevel]="3">Nội dung</sd-section>
    </sd-section>
    <sd-section id="decorative" title="Trang trí" headingLevel="none">Nội dung</sd-section>
    <sd-section id="level" title="Đổi cấp" [headingLevel]="level()">Nội dung</sd-section>
    <sd-section id="untitled" subTitle="Chỉ có dòng phụ">Nội dung</sd-section>
    <sd-section id="slot" title="Bị thay" [headingLevel]="2"><b sdHeaderLeft>Tiêu đề riêng</b>Nội dung</sd-section>
    <sd-section id="hidden" title="Ẩn header" hideHeader>Nội dung</sd-section>
  `,
})
class HeadingHost {
  readonly appearance = signal<SdSectionAppearance>('elevated');
  readonly collapsible = signal(false);
  readonly level = signal<SdSectionHeadingLevel>(4);
}

describe('SdSection heading', () => {
  let fixture: ComponentFixture<HeadingHost>;
  const headings = (id: string) =>
    Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll(`#${id} [role="heading"]`)).map(heading => [
      heading.textContent?.trim(),
      heading.getAttribute('aria-level'),
    ]);

  beforeEach(() => {
    fixture = TestBed.createComponent(HeadingHost);
    fixture.detectChanges();
  });

  it('gives the title a heading role, level 2 by default; a nested section states its own level', () => {
    expect(headings('plain')).toEqual([
      ['Thông tin chung', '2'],
      ['Địa chỉ', '3'],
    ]);
  });

  it('follows headingLevel', () => {
    expect(headings('level')).toEqual([['Đổi cấp', '4']]);
    fixture.componentInstance.level.set('none');
    fixture.detectChanges();
    expect(headings('level')).toEqual([]);
  });

  it('adds no heading for a decorative section, a section without a title, a replaced header or a hidden header', () => {
    for (const id of ['decorative', 'untitled', 'slot', 'hidden']) {
      expect(headings(id)).withContext(id).toEqual([]);
    }
    expect(fixture.nativeElement.querySelector('#decorative .sd-section-title').hasAttribute('aria-level')).toBeFalse();
  });

  it('keeps the same title block in every appearance, collapsible or not', () => {
    for (const appearance of ['elevated', 'outlined', 'flush'] as const) {
      for (const collapsible of [false, true]) {
        fixture.componentInstance.appearance.set(appearance);
        fixture.componentInstance.collapsible.set(collapsible);
        fixture.detectChanges();
        const title = fixture.nativeElement.querySelector('#plain .sd-section-title') as HTMLElement;
        expect(title.tagName).toBe('DIV');
        expect(title.className).toBe('sd-section-title T16M');
        expect(headings('plain')[0]).toEqual(['Thông tin chung', '2']);
      }
    }
  });
});
