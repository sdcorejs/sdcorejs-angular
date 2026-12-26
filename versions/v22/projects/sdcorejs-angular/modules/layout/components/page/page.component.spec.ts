import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { HashLocationStrategy, LocationStrategy, PlatformLocation } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ComponentFixture, DeferBlockState, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { SdBadge, type SdBadgeData } from '@sdcorejs/angular/components/badge';
import { SdSection } from '@sdcorejs/angular/components/section';
import { I18nService } from '@sdcorejs/angular/i18n';

import { SdPageComponent, type SdPageAside, type SdPageBackLink, type SdPageWidth } from './page.component';

const page = (fixture: ComponentFixture<unknown>): HTMLElement => fixture.nativeElement.querySelector('sd-page');

// why: màn cũ (generic-list, not-found, consumer) chỉ dùng title/description và slot headerLeft/headerRight.
// Chúng phải render y như trước khi chưa có P0.
@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdPageComponent],
  template: `
    <sd-page [title]="title()" [description]="description()">
      <div id="body">Nội dung</div>
    </sd-page>
  `,
})
class PlainHost {
  readonly title = signal('Đơn hàng');
  readonly description = signal('Đơn bán lẻ từ mọi kênh.');
}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdPageComponent],
  template: `<sd-page [backLink]="backLink()" [title]="'Đơn ĐH-2400'" description="Tạo lúc 08:30"></sd-page>`,
})
class BackLinkHost {
  readonly backLink = signal<SdPageBackLink | null>('/orders');
}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdPageComponent],
  template: `
    <sd-page backLink="/orders" title="Đơn ĐH-2400">
      <div headerLeft id="custom-left">Khác</div>
    </sd-page>
  `,
})
class BackLinkWithLeftHost {}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdPageComponent],
  template: `
    <sd-page>
      <div headerLeft class="d-flex flex-column" id="legacy-left"><h1 class="T20M m-0">Danh sách</h1></div>
      <div headerRight id="legacy-right">Tạo mới</div>
    </sd-page>
    <sd-page>
      <div sdHeaderLeft id="alias-left">Trái</div>
      <div sdHeaderRight id="alias-right">Phải</div>
    </sd-page>
  `,
})
class HeaderSlotHost {}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdPageComponent],
  template: `<sd-page title="Đơn ĐH-2400" [badges]="badges()"></sd-page>`,
})
class BadgeHost {
  readonly badges = signal<readonly SdBadgeData[] | null>(null);
}

// why: khung Karma thấp; host 360px để max-height: 100vh (giữ từ bản cũ) của vùng cuộn không chặn chiều cao.
@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdPageComponent],
  template: `
    <div style="width: 1600px; height: 360px; display: flex; flex-direction: column">
      <sd-page title="Sản phẩm" [width]="width()">
        <div sdSubheader id="subheader">Tab</div>
        <div id="body" style="height: 40px">Nội dung</div>
        @if (withFooter()) {
          <div sdFooterRight id="footer-right"><button type="button">Tiếp</button></div>
        }
      </sd-page>
    </div>
  `,
})
class LayoutHost {
  readonly width = signal<SdPageWidth | null>(null);
  readonly withFooter = signal(false);
}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdPageComponent],
  template: `
    <div style="width: 1600px; height: 360px; display: flex; flex-direction: column">
      <sd-page title="Sản phẩm">
        <div id="body" style="height: 40px">Nội dung</div>
        <div sdAside id="aside">Tóm tắt</div>
      </sd-page>
    </div>
  `,
})
class AsideHost {}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdPageComponent],
  template: `
    <div style="width: 1600px; height: 360px; display: flex; flex-direction: column">
      <sd-page-detail title="Chi tiết sản phẩm" [aside]="aside()">
        <div id="body" style="height: 40px">Nội dung</div>
        @if (withAside()) {
          <div sdAside id="aside">Tóm tắt</div>
        }
      </sd-page-detail>
    </div>
  `,
})
class DetailHost {
  readonly aside = signal<SdPageAside>('end');
  readonly withAside = signal(true);
}

/** A form group in its own component, as the blueprint splits a form: its section is still in the table of contents. */
@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  selector: 'app-lines-form',
  imports: [SdSection],
  template: `<sd-section title="Dòng hàng" id="lines"><div style="height: 300px"></div></sd-section>`,
})
class LinesForm {}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdPageComponent, SdSection, LinesForm],
  template: `
    <div style="width: 1600px; height: 360px; display: flex; flex-direction: column">
      <sd-page-form title="Tạo đơn hàng" toc>
        <sd-section title="Thông tin chung" id="general"><div style="height: 300px"></div></sd-section>
        <app-lines-form />
        <sd-section title="Ghi chú" id="note"><div style="height: 300px"></div></sd-section>
      </sd-page-form>
    </div>
  `,
})
class ChildSectionHost {}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdPageComponent, SdSection],
  template: `
    <div style="height: 360px; display: flex; flex-direction: column">
      <sd-page toc>
        <sd-section title="General"><div [style.height.px]="generalHeight()"></div></sd-section>
        <sd-section title="Debt" id="công nợ"><div style="height: 400px"></div></sd-section>
        @defer (when false) {
          <sd-section title="Documents" id="documents"><div style="height: 400px"></div></sd-section>
        }
      </sd-page>
    </div>
  `,
})
class FragmentHost {
  readonly generalHeight = signal(400);
}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdPageComponent, SdSection],
  template: `
    <div style="width: 1600px; height: 360px; display: flex; flex-direction: column">
      <sd-page-form title="Cập nhật sản phẩm" [toc]="toc()" [width]="width()">
        <form>
          @if (showGeneral()) {
            <sd-section title="Thông tin chung" id="general">
              <div [style.height.px]="generalHeight()"></div>
              <sd-section title="Nhóm con"><div style="height: 20px"></div></sd-section>
            </sd-section>
          }
          <sd-section title="Giá" id="price"><div style="height: 300px"></div></sd-section>
          <sd-section><div style="height: 50px">Không có title</div></sd-section>
          <sd-section title="Kho" id="stock"><div style="height: 300px"></div></sd-section>
          <!-- why: chừa chỗ để section cuối cuộn được lên mép trên và bỏ section khác không kéo scrollTop về. -->
          <div style="height: 600px"></div>
        </form>
      </sd-page-form>
    </div>
  `,
})
class FormHost {
  readonly toc = signal(true);
  readonly width = signal<SdPageWidth | null>(null);
  readonly showGeneral = signal(true);
  readonly generalHeight = signal(300);
}

describe('SdPageComponent', () => {
  let warn: jasmine.Spy;
  let originalUrl: string;
  let originalState: unknown;

  beforeEach(async () => {
    originalUrl = location.href;
    originalState = history.state;
    warn = spyOn(console, 'warn');
    await TestBed.configureTestingModule({
      imports: [
        PlainHost,
        BackLinkHost,
        BackLinkWithLeftHost,
        HeaderSlotHost,
        BadgeHost,
        LayoutHost,
        AsideHost,
        DetailHost,
        FormHost,
        ChildSectionHost,
        FragmentHost,
      ],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => history.replaceState(originalState, '', originalUrl));

  describe('without the new inputs and slots', () => {
    let fixture: ComponentFixture<PlainHost>;

    beforeEach(() => {
      fixture = TestBed.createComponent(PlainHost);
      fixture.detectChanges();
    });

    it('keeps the old header DOM in a <header> element, with the title in an h1', () => {
      const header = page(fixture).querySelector(':scope > .c-page-header') as HTMLElement;
      expect(header.tagName).toBe('HEADER');
      expect(header.className).toBe('c-page-header bg-white');
      expect(header.children.length).toBe(1);

      const row = header.children[0] as HTMLElement;
      expect(row.className).toBe('p-16 d-flex align-items-center w-full justify-content-between');
      const left = row.children[0] as HTMLElement;
      expect(left.className).toBe('d-flex');
      expect(left.children.length).toBe(1);

      const block = left.children[0] as HTMLElement;
      expect(block.className).toBe('d-flex flex-column');
      expect(block.children[0].tagName).toBe('H1');
      expect(block.children[0].className).toBe('T20M');
      expect(block.children[0].textContent?.trim()).toBe('Đơn hàng');
      expect(block.children[1].className).toBe('T14R text-secondary mt-4');
      expect(getComputedStyle(block.children[0]).marginTop).toBe('0px');
    });

    it('keeps the old body DOM and adds no host class', () => {
      const host = page(fixture);
      expect(host.classList.length).toBe(0);

      const wrapper = host.querySelector(':scope > .c-page-wrapper') as HTMLElement;
      expect(wrapper.className).toBe('c-page-wrapper px-0');
      expect(wrapper.children.length).toBe(1);
      expect(wrapper.children[0].className).toBe('c-page-content');
      expect(wrapper.children[0].querySelector('#body')).not.toBeNull();
    });

    it('renders no back link, no badge and a hidden empty footer', () => {
      const host = page(fixture);
      expect(host.querySelector('a')).toBeNull();
      expect(host.querySelector('sd-badge')).toBeNull();

      const footer = host.querySelector(':scope > footer') as HTMLElement;
      expect(footer.childElementCount).toBe(0);
      expect(getComputedStyle(footer).display).toBe('none');
    });

    it('lets a long title wrap as before', () => {
      fixture.componentInstance.title.set('Một tiêu đề rất dài '.repeat(20));
      fixture.detectChanges();
      expect(getComputedStyle(page(fixture).querySelector('h1')!).whiteSpace).toBe('normal');
    });
  });

  describe('headerLeft / headerRight and their sd aliases', () => {
    let fixture: ComponentFixture<HeaderSlotHost>;

    beforeEach(() => {
      fixture = TestBed.createComponent(HeaderSlotHost);
      fixture.detectChanges();
    });

    it('replaces the whole left area with headerLeft, as generic-list does', () => {
      const [legacy] = fixture.nativeElement.querySelectorAll('sd-page');
      const row = legacy.querySelector('.c-page-header > div') as HTMLElement;
      expect(row.children[0].className).toBe('d-flex');
      expect(row.children[0].children[0].id).toBe('legacy-left');
      expect(row.children[1].id).toBe('legacy-right');
      expect(legacy.querySelectorAll('h1').length).toBe(1);
    });

    it('treats sdHeaderLeft and sdHeaderRight like headerLeft and headerRight', () => {
      const [, alias] = fixture.nativeElement.querySelectorAll('sd-page');
      const row = alias.querySelector('.c-page-header > div') as HTMLElement;
      expect(row.children[0].children[0].id).toBe('alias-left');
      expect(row.children[1].id).toBe('alias-right');
      expect(alias.querySelector('h1')).toBeNull();
    });
  });

  describe('backLink', () => {
    let fixture: ComponentFixture<BackLinkHost>;
    const link = () => page(fixture).querySelector('a.c-page-back') as HTMLAnchorElement | null;

    beforeEach(() => {
      fixture = TestBed.createComponent(BackLinkHost);
      fixture.detectChanges();
    });

    it('renders a real link before the title, which stays an input', () => {
      expect(link()!.getAttribute('href')).toBe('/orders');
      expect(link()!.getAttribute('aria-label')).toBe(TestBed.inject(I18nService).t('core.common.back'));
      expect(link()!.querySelector('sd-icon')).not.toBeNull();
      expect(page(fixture).querySelector('h1')!.textContent?.trim()).toBe('Đơn ĐH-2400');
      expect(page(fixture).querySelector('.T14R')!.textContent?.trim()).toBe('Tạo lúc 08:30');
      expect(link()!.compareDocumentPosition(page(fixture).querySelector('h1')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('accepts router commands', () => {
      fixture.componentInstance.backLink.set(['/orders', 5]);
      fixture.detectChanges();
      expect(link()!.getAttribute('href')).toBe('/orders/5');
    });

    it('keeps the query params of a UrlTree', () => {
      const url = '/orders?table-orders=' + encodeURIComponent('{"c":{"year":2026}}') + '&tab-orders=open';
      fixture.componentInstance.backLink.set(TestBed.inject(Router).parseUrl(url));
      fixture.detectChanges();
      const target = new URL(link()!.href);
      expect(target.pathname).toBe('/orders');
      expect(target.searchParams.get('table-orders')).toBe('{"c":{"year":2026}}');
      expect(target.searchParams.get('tab-orders')).toBe('open');
    });

    it('does not warn about a backLink that is shown', async () => {
      await fixture.whenStable();
      expect(warn).not.toHaveBeenCalled();
    });

    it('cuts a long title to one line', () => {
      const h1 = page(fixture).querySelector('h1')!;
      expect(getComputedStyle(h1).whiteSpace).toBe('nowrap');
      expect(getComputedStyle(h1).textOverflow).toBe('ellipsis');
    });

    it('is dropped with a dev warning when headerLeft replaces the left area', async () => {
      const withLeft = TestBed.createComponent(BackLinkWithLeftHost);
      withLeft.detectChanges();
      await withLeft.whenStable();
      expect(page(withLeft).querySelector('a')).toBeNull();
      expect(page(withLeft).querySelector('#custom-left')).not.toBeNull();
      expect(warn).toHaveBeenCalledWith(jasmine.stringMatching(/backLink/));
    });
  });

  describe('badges', () => {
    let fixture: ComponentFixture<BadgeHost>;
    const badges = () => fixture.debugElement.queryAll(By.directive(SdBadge)).map(el => el.componentInstance as SdBadge);

    beforeEach(() => {
      fixture = TestBed.createComponent(BadgeHost);
      fixture.detectChanges();
    });

    it('renders up to two md badges next to the title, round by default', () => {
      fixture.componentInstance.badges.set([
        { title: 'Chờ duyệt', color: 'warning' },
        { title: 'Online', type: 'pair', label: 'Kênh', color: 'info', tooltip: 'Đặt trên web' },
      ]);
      fixture.detectChanges();

      const [status, channel] = badges();
      expect(status.type()).toBe('round');
      expect(status.size()).toBe('md');
      expect(status.title()).toBe('Chờ duyệt');
      expect(channel.type()).toBe('pair');
      expect(channel.label()).toBe('Kênh');
      expect(channel.tooltip()).toBe('Đặt trên web');

      const row = page(fixture).querySelector('h1')!.parentElement!;
      expect(row.querySelectorAll('sd-badge').length).toBe(2);
      expect(warn).not.toHaveBeenCalled();
    });

    it('skips a badge without a title but keeps the number 0', () => {
      fixture.componentInstance.badges.set([{ color: 'success' }, { title: 0, type: 'tag' }]);
      fixture.detectChanges();
      expect(badges().map(b => b.title())).toEqual([0]);
    });

    it('warns in dev mode for more than two badges and still renders them', () => {
      fixture.componentInstance.badges.set([{ title: 'A' }, { title: 'B', type: 'tag' }, { title: 'C', type: 'pair' }]);
      fixture.detectChanges();
      expect(badges().length).toBe(3);
      expect(warn).toHaveBeenCalledWith(jasmine.stringMatching(/badges/));
    });

    it('warns in dev mode when two badges share a type, counting the default round', () => {
      fixture.componentInstance.badges.set([{ title: 'A' }, { title: 'B', type: 'round' }]);
      fixture.detectChanges();
      expect(warn).toHaveBeenCalledWith(jasmine.stringMatching(/badges/));
    });
  });

  describe('width, subheader and footer', () => {
    let fixture: ComponentFixture<LayoutHost>;
    const rect = (selector: string) => page(fixture).querySelector(selector)!.getBoundingClientRect();

    beforeEach(() => {
      fixture = TestBed.createComponent(LayoutHost);
      fixture.detectChanges();
    });

    it('keeps the full width by default', () => {
      expect(rect('.c-page-content').width).toBe(1600);
    });

    for (const [width, max] of [
      ['wide', 1200],
      ['medium', 960],
      ['narrow', 720],
    ] as const) {
      it(`limits the column to ${max}px with 24px side padding for width="${width}"`, () => {
        fixture.componentInstance.width.set(width);
        fixture.detectChanges();
        expect(page(fixture).classList).toContain(`sd-page--${width}`);
        expect(rect('.c-page-content').width).toBe(max - 48);
        expect(rect('.c-page-content').left - rect('.c-page-wrapper').left).toBe((1600 - max) / 2 + 24);
      });
    }

    it('renders the subheader inside the header block, outside the scroll area', () => {
      const subheader = page(fixture).querySelector('#subheader') as HTMLElement;
      expect(subheader.parentElement!.classList).toContain('c-page-header');
      expect(page(fixture).querySelector('.c-page-wrapper #subheader')).toBeNull();
      expect(getComputedStyle(subheader).borderTopWidth).toBe('1px');
    });

    it('aligns the subheader and footer with the content column', () => {
      fixture.componentInstance.width.set('medium');
      fixture.componentInstance.withFooter.set(true);
      fixture.detectChanges();

      const subheader = page(fixture).querySelector('#subheader') as HTMLElement;
      const contentLeft = rect('.c-page-content').left;
      expect(subheader.getBoundingClientRect().left + parseFloat(getComputedStyle(subheader).paddingLeft)).toBe(contentLeft);
      expect(rect('#footer-right').right).toBe(rect('.c-page-content').right);
    });

    it('shows the footer as a labelled group when one footer slot is used', () => {
      fixture.componentInstance.withFooter.set(true);
      fixture.detectChanges();

      const footer = page(fixture).querySelector(':scope > footer') as HTMLElement;
      expect(getComputedStyle(footer).display).not.toBe('none');
      expect(footer.getAttribute('role')).toBe('group');
      expect(footer.getAttribute('aria-label')).toBeTruthy();
      expect(footer.getBoundingClientRect().bottom).toBe(page(fixture).getBoundingClientRect().bottom);
    });
  });

  describe('aside', () => {
    it('puts the aside in a 320px column, or under the content below 1200px of viewport', () => {
      const fixture = TestBed.createComponent(AsideHost);
      fixture.detectChanges();

      const content = page(fixture).querySelector('.c-page-content')!.getBoundingClientRect();
      const aside = page(fixture).querySelector('#aside')!.getBoundingClientRect();
      if (matchMedia('(max-width: 1199.98px)').matches) {
        expect(aside.top).toBeGreaterThanOrEqual(content.bottom);
        expect(aside.width).toBe(content.width);
      } else {
        expect(aside.width).toBe(320);
        expect(aside.left - content.right).toBe(16);
      }
    });
  });

  describe('sd-page-detail', () => {
    let fixture: ComponentFixture<DetailHost>;
    const detail = () => fixture.nativeElement.querySelector('sd-page-detail') as HTMLElement;
    const stacked = () => matchMedia('(max-width: 1199.98px)').matches;

    beforeEach(() => {
      fixture = TestBed.createComponent(DetailHost);
      fixture.detectChanges();
    });

    it('is wide by default, with the aside at the end', () => {
      expect(detail().classList).toContain('sd-page--wide');
      expect(detail().classList).not.toContain('sd-page--aside-start');
      expect(detail().querySelector('.c-page-content')!.getBoundingClientRect().width).toBe(stacked() ? 1152 : 1152 - 16 - 320);
    });

    it('puts the aside first with aside="start", and still under the content below 1200px', () => {
      fixture.componentInstance.aside.set('start');
      fixture.detectChanges();

      expect(detail().classList).toContain('sd-page--aside-start');
      const content = detail().querySelector('.c-page-content')!.getBoundingClientRect();
      const aside = detail().querySelector('#aside')!.getBoundingClientRect();
      if (stacked()) {
        expect(aside.top).toBeGreaterThanOrEqual(content.bottom);
      } else {
        expect(content.left - aside.right).toBe(16);
      }
    });

    it('keeps one column without [sdAside]', () => {
      fixture.componentInstance.withAside.set(false);
      fixture.detectChanges();

      expect(detail().querySelector('#aside')).toBeNull();
      expect(detail().querySelector('.c-page-content')!.getBoundingClientRect().width).toBe(1152);
    });
  });

  describe('table of contents with a section inside a child component', () => {
    it('lists it in document order', async () => {
      const fixture = TestBed.createComponent(ChildSectionHost);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      const titles = [...fixture.nativeElement.querySelectorAll('.c-page-toc button')].map((button: HTMLElement) =>
        button.textContent?.trim()
      );
      expect(titles).toEqual(['Thông tin chung', 'Dòng hàng', 'Ghi chú']);
    });
  });

  describe('section fragment links', () => {
    async function open(fragment: string) {
      history.replaceState({ record: 13 }, '', '?customer=example#' + fragment);
      const fixture = TestBed.createComponent(FragmentHost);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      const wrapper = page(fixture).querySelector<HTMLElement>('.c-page-wrapper')!;
      const buttons = page(fixture).querySelectorAll<HTMLButtonElement>('.c-page-toc button');
      return { fixture, wrapper, buttons };
    }

    it('replaces only the fragment and keeps the history state, length and query', async () => {
      const { buttons } = await open('');
      const { pathname, search } = location;
      const length = history.length;
      buttons[1].click();
      expect(decodeURIComponent(location.hash)).toBe('#công nợ');
      expect(location.pathname).toBe(pathname);
      expect(location.search).toBe(search);
      expect(history.length).toBe(length);
      expect(history.state).toEqual({ record: 13 });
      buttons[0].click();
      expect(decodeURIComponent(location.hash)).toBe('#công nợ');
    });

    it('restores an encoded id after render, inside the page without moving focus', async () => {
      const focus = document.activeElement;
      const { fixture, wrapper } = await open(encodeURIComponent('công nợ'));
      const debt = page(fixture).querySelector('[id="công nợ"]')!;
      expect(wrapper.scrollTop).toBeGreaterThan(0);
      expect(debt.getBoundingClientRect().top).toBeCloseTo(wrapper.getBoundingClientRect().top, 0);
      expect(document.activeElement).toBe(focus);
      wrapper.scrollTop = 0;
      wrapper.dispatchEvent(new Event('scroll'));
      expect(decodeURIComponent(location.hash)).toBe('#công nợ');
    });

    it('waits for a deferred section to register before restoring the fragment', async () => {
      const { fixture, wrapper } = await open('documents');
      expect(wrapper.scrollTop).toBe(0);
      const [deferred] = await fixture.getDeferBlocks();
      await deferred.render(DeferBlockState.Complete);
      fixture.detectChanges();
      await fixture.whenStable();
      const target = page(fixture).querySelector('#documents')!;
      expect(wrapper.scrollTop).toBeGreaterThan(0);
      expect(target.getBoundingClientRect().top).toBeCloseTo(wrapper.getBoundingClientRect().top, 0);
    });

    it('keeps the scroll position for an unknown fragment', async () => {
      const { wrapper } = await open('missing');
      expect(wrapper.scrollTop).toBe(0);
    });

    it('keeps a deep link aligned as earlier sections grow, then leaves the reader at their own scroll position', async () => {
      const { fixture, wrapper } = await open(encodeURIComponent('công nợ'));
      const section = page(fixture).querySelector('[id="công nợ"]')!;
      const afterResize = async (height: number) => {
        fixture.componentInstance.generalHeight.set(height);
        fixture.detectChanges();
        await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      };
      await afterResize(1400);
      expect(section.getBoundingClientRect().top).toBeCloseTo(wrapper.getBoundingClientRect().top, 0);
      wrapper.scrollTop = 100;
      wrapper.dispatchEvent(new Event('scroll'));
      await afterResize(2400);
      expect(wrapper.scrollTop).toBe(100);
    });

    it('preserves the hash-based route and its query when changing the section', async () => {
      TestBed.overrideProvider(LocationStrategy, { useFactory: () => new HashLocationStrategy(inject(PlatformLocation)) });
      const route = '/customer/example/sheet?view=full';
      const { wrapper, buttons } = await open(route + '#' + encodeURIComponent('công nợ'));
      expect(wrapper.scrollTop).toBeGreaterThan(0);
      buttons[1].click();
      expect(decodeURIComponent(location.hash)).toBe('#' + route + '#công nợ');
    });
  });

  describe('sd-page-form', () => {
    let fixture: ComponentFixture<FormHost>;
    const form = () => fixture.nativeElement.querySelector('sd-page-form') as HTMLElement;
    const items = () => [...form().querySelectorAll<HTMLButtonElement>('.c-page-toc button')];
    const wrapper = () => form().querySelector('.c-page-wrapper') as HTMLElement;

    beforeEach(async () => {
      fixture = TestBed.createComponent(FormHost);
      await settle();
    });

    // why: mục lục được thu thập sau khi render (section lồng chỉ vào DOM khi view của section cha render).
    const settle = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };

    it('is medium by default and keeps an explicit width', () => {
      expect(form().classList).toContain('sd-page--medium');
      fixture.componentInstance.width.set('narrow');
      fixture.detectChanges();
      expect(form().classList).toContain('sd-page--narrow');
      expect(form().classList).not.toContain('sd-page--medium');
    });

    it('lists the titled top-level sections in a labelled table of contents', () => {
      const nav = form().querySelector('nav.c-page-toc') as HTMLElement;
      expect(nav.getAttribute('aria-label')).toBe(TestBed.inject(I18nService).t('core.module.layout.page.toc'));
      expect(items().map(item => item.textContent?.trim())).toEqual(['Thông tin chung', 'Giá', 'Kho']);
      expect(items()[0].getAttribute('aria-current')).toBe('true');
    });

    it('scrolls to a section when its entry is clicked', () => {
      const stock = form().querySelector('#stock') as HTMLElement;
      const top = wrapper().scrollTop + stock.getBoundingClientRect().top - wrapper().getBoundingClientRect().top;
      const scroll = spyOn(wrapper(), 'scrollTo');
      items()[2].click();
      expect(scroll.calls.mostRecent().args[0]).toEqual(jasmine.objectContaining({ top }));
    });

    it('marks the section at the top of the scroll area as current', () => {
      const price = form().querySelector('#price') as HTMLElement;
      wrapper().scrollTop += price.getBoundingClientRect().top - wrapper().getBoundingClientRect().top;
      wrapper().dispatchEvent(new Event('scroll'));
      fixture.detectChanges();

      expect(items().map(item => item.getAttribute('aria-current'))).toEqual([null, 'true', null]);
    });

    it('renders no table of contents without toc', async () => {
      fixture.componentInstance.toc.set(false);
      await settle();
      expect(form().querySelector('.c-page-toc')).toBeNull();
    });

    describe('current entry', () => {
      const current = () => items().map(item => item.getAttribute('aria-current'));
      /** Cuộn để mép trên của section `id` cách mép trên vùng cuộn `offset` px, như một bước của cú cuộn. */
      const scrollTo = (id: string, offset = 0) => {
        const section = form().querySelector(`#${id}`) as HTMLElement;
        wrapper().scrollTop += section.getBoundingClientRect().top - wrapper().getBoundingClientRect().top - offset;
        wrapper().dispatchEvent(new Event('scroll'));
        fixture.detectChanges();
      };
      const nextFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
      // why: đặt scrollTop làm trình duyệt bắn thêm một sự kiện scroll thật ở frame sau; chờ nó qua đi để bước kế
      // tiếp đo đúng trường hợp "section đổi chỗ mà không có sự kiện scroll nào".
      const flushNativeScroll = async () => {
        await nextFrame();
        await nextFrame();
        fixture.detectChanges();
      };

      // why: bỏ hay giãn nội dung phía trên không được làm trình duyệt tự chỉnh scrollTop (scroll anchoring), nếu
      // không sẽ có sự kiện scroll và spec không còn đo trường hợp "section đổi chỗ mà không cuộn".
      beforeEach(() => (wrapper().style.overflowAnchor = 'none'));

      it('moves with the sections when one above the current one is removed', async () => {
        scrollTo('stock');
        await flushNativeScroll();
        expect(current()).toEqual([null, null, 'true']);

        fixture.componentInstance.showGeneral.set(false);
        await settle();

        expect(items().map(item => item.textContent?.trim())).toEqual(['Giá', 'Kho']);
        expect(current()).toEqual([null, 'true']);
      });

      it('moves when a section above grows without a scroll', async () => {
        scrollTo('price');
        await flushNativeScroll();
        expect(current()).toEqual([null, 'true', null]);

        fixture.componentInstance.generalHeight.set(800);
        fixture.detectChanges();
        await flushNativeScroll();

        expect(current()).toEqual(['true', null, null]);
      });

      describe('after a click on an entry', () => {
        // why: Karma không chờ cuộn mượt; tự đặt scrollTop theo từng bước của cú cuộn.
        beforeEach(() => {
          spyOn(wrapper(), 'scrollTo');
          items()[2].click();
          fixture.detectChanges();
        });

        it('stays on the clicked entry while the scroll passes the sections above it', () => {
          scrollTo('price');
          expect(current()).toEqual([null, null, 'true']);
        });

        it('follows the scroll again after scrollend', () => {
          scrollTo('price');
          wrapper().dispatchEvent(new Event('scrollend'));
          fixture.detectChanges();
          expect(current()).toEqual([null, 'true', null]);
        });

        it('follows the scroll again once scrolling stops, in a browser without scrollend', async () => {
          fixture.nativeElement.addEventListener('scrollend', (event: Event) => event.stopPropagation(), { capture: true });
          scrollTo('price');
          await new Promise(resolve => setTimeout(resolve, 300));
          fixture.detectChanges();
          expect(current()).toEqual([null, 'true', null]);
        });

        it('keeps the clicked entry when the scroll stops with its section in view below the top', () => {
          scrollTo('stock', 100);
          wrapper().dispatchEvent(new Event('scrollend'));
          fixture.detectChanges();
          expect(current()).toEqual([null, null, 'true']);
        });
      });
    });
  });
});
