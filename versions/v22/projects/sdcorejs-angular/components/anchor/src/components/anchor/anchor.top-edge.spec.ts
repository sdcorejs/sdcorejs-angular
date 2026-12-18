import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { SD_VIEWPORT, SdViewport } from '@sdcorejs/angular/services/viewport';
import { SdAnchorItem } from '../anchor-item/anchor-item.component';
import { SdAnchor } from './anchor.component';

// Rộng đủ để mục lục hiện: observer chỉ chạy khi có mục lục.
const desktop: SdViewport = { innerWidth: 1440, innerHeight: 900, addEventListener: () => undefined, removeEventListener: () => undefined };

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdAnchor, SdAnchorItem],
  template: `
    <div style="height: 200px">
      <sd-anchor>
        <sd-anchor-item title="Một"><div style="height: 300px">1</div></sd-anchor-item>
        <sd-anchor-item title="Hai"><div style="height: 300px">2</div></sd-anchor-item>
        <sd-anchor-item title="Ba"><div style="height: 300px">3</div></sd-anchor-item>
      </sd-anchor>
    </div>
  `,
})
class TopEdgeHost {
  readonly anchor = viewChild.required(SdAnchor);
}

// why: IntersectionObserver với threshold 0 coi một mục kết thúc ĐÚNG ở mép trên là vẫn giao nhau. Sau khi cuộn
// tới mục 2 (bấm mục lục hay mở link), mục 1 vẫn nằm trong danh sách đang thấy nên được đánh dấu — và ghi lên URL.
// Spec này dùng IntersectionObserver thật của trình duyệt.
describe('SdAnchor section that ends exactly at the top edge', () => {
  const frames = () => new Promise<void>(resolve => setTimeout(resolve, 300));

  it('marks the section below it, not the one above', async () => {
    await TestBed.configureTestingModule({
      imports: [TopEdgeHost, NoopAnimationsModule],
      providers: [{ provide: SD_VIEWPORT, useValue: desktop }],
    }).compileComponents();
    const fixture = TestBed.createComponent(TopEdgeHost);
    fixture.detectChanges();
    await fixture.whenStable();
    await frames();
    const anchor = fixture.componentInstance.anchor();
    const [first, second] = anchor.sections();
    expect(anchor.activeSectionId()).toBe(first.id);

    const wrapper = fixture.nativeElement.querySelector('.c-anchor-vertical') as HTMLElement;
    wrapper.scrollTop += second.elementRef.nativeElement.getBoundingClientRect().top - wrapper.getBoundingClientRect().top;
    await frames();
    fixture.detectChanges();

    expect(Math.round(first.elementRef.nativeElement.getBoundingClientRect().bottom)).toBe(Math.round(wrapper.getBoundingClientRect().top));
    expect(anchor.activeSectionId()).toBe(second.id);
    fixture.destroy();
  });
});
