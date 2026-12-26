import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SdLayoutMenu } from '../services';
import { SdPageComponent } from './page/page.component';
import { SdLayoutUserMenuComponent } from './shared/user-menu/user-menu.component';
import { SdSidebarMobileV2 } from './sidebar-mobile-v2/main.component';
import { SdSidebarMobileV3 } from './sidebar-mobile-v3/main.component';
import { SdSidebarV2 } from './sidebar-v2/main.component';
import { SdSidebarV3 } from './sidebar-v3/main.component';

const WHITE = 'rgb(255, 255, 255)';
const DARK = 'rgb(29, 31, 35)';
const menus: SdLayoutMenu[] = [
  { id: 'work', title: 'Công việc', children: [{ id: 'dashboard', title: 'Tổng quan', path: '/dashboard', permission: true }] },
  { id: 'admin', title: 'Quản trị', children: [{ id: 'users', title: 'Người dùng', path: '/users', permission: true }] },
  { id: 'reports', title: 'Báo cáo', children: [{ id: 'sales', title: 'Doanh số', path: '/sales', permission: true }] },
  { id: 'help', title: 'Trợ giúp', children: [{ id: 'faq', title: 'FAQ', path: '/faq', permission: true }] },
];

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdPageComponent],
  template: `<sd-page title="Đơn hàng">Nội dung</sd-page>`,
})
class PageHost {}

// why: các nền này từng dùng utility `bg-white` hoặc `--sd-white`, trắng ở mọi mode, trong khi chữ trên đó đổi theo dark mode.
describe('Layout surfaces follow the theme', () => {
  const root = document.documentElement;
  let utilityStyles: HTMLStyleElement;

  beforeEach(async () => {
    localStorage.clear();
    // The library test target omits consumer global styles; load the Core utility declaration under test.
    utilityStyles = document.createElement('style');
    utilityStyles.textContent = '.bg-white { background: white !important; }';
    document.head.appendChild(utilityStyles);
    await TestBed.configureTestingModule({
      imports: [PageHost, SdLayoutUserMenuComponent, SdSidebarV2, SdSidebarV3, SdSidebarMobileV2, SdSidebarMobileV3],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => {
    utilityStyles.remove();
    root.style.removeProperty('--sd-sidebar-bg');
    root.style.removeProperty('--sd-page-header-bg');
    root.style.removeProperty('--sd-error-contrast');
    document.body.style.overflow = '';
    localStorage.clear();
  });

  function render<T>(type: Type<T>, version?: number): ComponentFixture<T> {
    const fixture = TestBed.createComponent(type);
    if (type !== (PageHost as Type<unknown>)) fixture.componentRef.setInput('userInfo', { fullName: 'Demo User' });
    if (version) {
      fixture.componentRef.setInput('menus', menus);
      fixture.componentRef.setInput('sidebar', { version });
    }
    fixture.detectChanges();
    return fixture;
  }

  function expectThemed(fixture: ComponentFixture<unknown>, token: string, selectors: string[]): void {
    fixture.detectChanges();
    for (const selector of selectors) {
      const element = fixture.nativeElement.querySelector(selector) as HTMLElement;
      expect(element).withContext(selector).toBeTruthy();
      expect(getComputedStyle(element).backgroundColor).withContext(`${selector}, light`).toBe(WHITE);
      root.style.setProperty(token, DARK);
      expect(getComputedStyle(element).backgroundColor).withContext(`${selector}, dark`).toBe(DARK);
      root.style.removeProperty(token);
    }
  }

  it('page header', () => {
    expectThemed(render(PageHost), '--sd-page-header-bg', ['.c-page-header']);
  });

  it('account menu', () => {
    const fixture = render(SdLayoutUserMenuComponent);
    fixture.componentInstance.open();
    expectThemed(fixture, '--sd-sidebar-bg', ['.sd-layout-user-menu__popup']);
  });

  // why: nền badge là `--sd-error`, ở dark mode là đỏ nhạt, nên chữ phải đi theo cặp `--sd-error-contrast`.
  it('notification count of the account menu', () => {
    const fixture = render(SdLayoutUserMenuComponent);
    fixture.componentRef.setInput('notification', { count: 6, action: () => undefined });
    fixture.componentInstance.open();
    fixture.detectChanges();
    const badge = fixture.nativeElement.querySelector('[data-notification-badge]') as HTMLElement;
    expect(getComputedStyle(badge).color).toBe(WHITE);
    root.style.setProperty('--sd-error-contrast', DARK);
    expect(getComputedStyle(badge).color).toBe(DARK);
  });

  it('sidebar V2', () => {
    const fixture = render(SdSidebarV2, 2);
    fixture.componentInstance.selectGroup(menus[0]);
    expectThemed(fixture, '--sd-sidebar-bg', ['.sd-sidebar-v2__rail', '.sd-sidebar-v2__flyout']);
  });

  it('sidebar V3', () => {
    expectThemed(render(SdSidebarV3, 3), '--sd-sidebar-bg', ['.sd-sidebar-v3__drawer']);
  });

  it('mobile sidebar V2', () => {
    const fixture = render(SdSidebarMobileV2, 2);
    fixture.componentInstance.openMore();
    expectThemed(fixture, '--sd-sidebar-bg', ['.sd-sidebar-mobile-v2__bar', '.sd-sidebar-mobile-v2__sheet']);
  });

  it('mobile sidebar V3', () => {
    const fixture = render(SdSidebarMobileV3, 3);
    fixture.componentInstance.openDrawer();
    expectThemed(fixture, '--sd-sidebar-bg', [
      '.sd-sidebar-mobile-v3__topbar',
      '.sd-sidebar-mobile-v3__drawer',
      '.sd-sidebar-mobile-v3__search',
    ]);
  });
});
