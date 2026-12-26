import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { OverlayContainer } from '@angular/cdk/overlay';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Router, RouterLink, provideRouter, type Params } from '@angular/router';
import { SdButtonItem } from './button-item.component';
import { SdButton, SdButtonLink, SdButtonSize, SdButtonType } from './button.component';

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  template: '',
})
class PageComponent {}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdButton, SdButtonItem],
  template: `
    <sd-button
      title="Thêm"
      autoId="add"
      prefixIcon="add"
      [type]="type()"
      [size]="size()"
      [link]="link()"
      [queryParams]="queryParams()"
      [fragment]="fragment()"
      [target]="target()"
      [disabled]="disabled()"
      [loading]="loading()"
      (click)="clicks = clicks + 1">
      @if (menu()) {
        <sd-button-item autoId="copy" [link]="['/orders', 7]" [queryParams]="{ copy: 1 }" (click)="picked = picked + 1"
          >Sao chép</sd-button-item
        >
        <sd-button-item autoId="locked" link="/locked" disabled>Khoá</sd-button-item>
        <sd-button-item autoId="plain" (click)="picked = picked + 1">Lệnh</sd-button-item>
      }
    </sd-button>
  `,
})
class LinkHost {
  readonly type = signal<SdButtonType>('fill');
  readonly size = signal<SdButtonSize>('sm');
  readonly link = signal<SdButtonLink | null | undefined>('/orders/new');
  readonly queryParams = signal<Params | null | undefined>({ from: 'list' });
  readonly fragment = signal<string | null | undefined>('info');
  readonly target = signal<string | null | undefined>(null);
  readonly disabled = signal(false);
  readonly loading = signal(false);
  readonly menu = signal(false);
  clicks = 0;
  picked = 0;
}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdButton, RouterLink],
  template: `<sd-button title="Cũ" [routerLink]="to" />`,
})
class RouterLinkHost {
  to = '/old';
}

describe('SdButton link', () => {
  let fixture: ComponentFixture<LinkHost>;
  let host: LinkHost;
  let router: Router;
  const trigger = (): HTMLElement => fixture.nativeElement.querySelector('.c-button:not(.c-arrow)');
  /** Bấm chuột; trả về `true` khi nút đã tự xử lý (không để trình duyệt mở địa chỉ). */
  const press = (element: HTMLElement, init: MouseEventInit = {}): boolean => {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init });
    let handled = false;
    // why: chạy sau listener của nút, trên chính thẻ này vì nút chặn nổi bọt. Không có nó thì Ctrl + bấm mở thẻ mới thật và
    // trang test mất tiêu điểm.
    const guard = (late: Event): void => {
      handled = late.defaultPrevented;
      late.preventDefault();
    };
    element.addEventListener('click', guard, { once: true });
    element.dispatchEvent(event);
    element.removeEventListener('click', guard);
    return handled;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [LinkHost, RouterLinkHost],
      providers: [provideNoopAnimations(), provideRouter([{ path: '**', component: PageComponent }])],
    });
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(LinkHost);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  for (const type of ['fill', 'light', 'outline', 'text'] as const) {
    it(`renders ${type} as one <a> that carries the whole address and the hooks of a button`, () => {
      host.type.set(type);
      fixture.detectChanges();
      const link = trigger();
      expect(link.tagName).toBe('A');
      expect(fixture.nativeElement.querySelector('button')).toBeNull();
      expect(link.getAttribute('href')).toBe('/orders/new?from=list#info');
      expect(link.getAttribute('role')).toBeNull();
      expect(link.textContent!.trim()).toContain('Thêm');
      expect(link.tabIndex).toBe(0);
      expect((fixture.nativeElement.querySelector('sd-button') as HTMLElement).tabIndex).toBe(-1);
      expect(link.getAttribute('data-autoid')).toBe('components-button-add');
      expect(link.getAttribute('data-disabled')).toBe('false');
      expect(link.classList).toContain(`c-${type}`);
      expect(link.querySelector('sd-icon')).not.toBeNull();
    });
  }

  it('has the size and the look of a button', () => {
    const measure = () => {
      const box = trigger().getBoundingClientRect();
      const style = getComputedStyle(trigger());
      return [
        Math.round(box.width),
        box.height,
        style.color,
        style.backgroundColor,
        style.borderRadius,
        style.fontSize,
        style.textDecorationLine,
      ];
    };
    for (const type of ['fill', 'light', 'outline', 'text'] as const) {
      for (const size of ['sm', 'md', 'lg'] as const) {
        host.type.set(type);
        host.size.set(size);
        host.link.set('/orders/new');
        fixture.detectChanges();
        const link = measure();
        host.link.set(null);
        fixture.detectChanges();
        expect(trigger().tagName).toBe('BUTTON');
        expect(link).withContext(`${type} ${size}`).toEqual(measure());
      }
    }
  });

  it('navigates on a plain click, emits click and leaves Ctrl + click to the browser', fakeAsync(() => {
    expect(press(trigger())).toBeTrue();
    flush();
    expect(router.url).toBe('/orders/new?from=list#info');
    expect(host.clicks).toBe(1);
    tick(400);

    host.link.set(['/orders', 8]);
    fixture.detectChanges();
    expect(press(trigger(), { ctrlKey: true }))
      .withContext('the browser opens the new tab')
      .toBeFalse();
    flush();
    expect(router.url).toBe('/orders/new?from=list#info');
  }));

  it('takes router commands, a UrlTree and a target', () => {
    host.link.set(['/orders', 7]);
    host.fragment.set(null);
    host.queryParams.set(null);
    host.target.set('_blank');
    fixture.detectChanges();
    expect(trigger().getAttribute('href')).toBe('/orders/7');
    expect(trigger().getAttribute('target')).toBe('_blank');

    host.link.set(router.parseUrl('/report?year=2026#sum'));
    fixture.detectChanges();
    expect(trigger().getAttribute('href')).toBe('/report?year=2026#sum');
  });

  for (const state of ['disabled', 'loading'] as const) {
    it(`does not navigate while ${state} and says so`, fakeAsync(() => {
      host[state].set(true);
      fixture.detectChanges();
      const link = trigger();
      expect(link.hasAttribute('href')).toBeFalse();
      expect(link.getAttribute('role')).toBe('link');
      expect(link.getAttribute('aria-disabled')).toBe('true');
      // why: như <button>: disabled rời chuỗi Tab, loading giữ nguyên tiêu điểm.
      expect(link.tabIndex).toBe(state === 'disabled' ? -1 : 0);
      press(link);
      flush();
      expect(router.url).toBe('/');
      expect(host.clicks).toBe(0);

      host[state].set(false);
      fixture.detectChanges();
      expect(link.getAttribute('href')).toBe('/orders/new?from=list#info');
      expect(link.getAttribute('aria-disabled')).not.toBe('true');
      expect(link.getAttribute('role')).toBeNull();
    }));
  }

  it('keeps the menu in its own arrow button next to the link', () => {
    host.menu.set(true);
    fixture.detectChanges();
    expect(trigger().tagName).toBe('A');
    expect(trigger().hasAttribute('aria-haspopup')).toBeFalse();
    const arrow: HTMLButtonElement = fixture.nativeElement.querySelector('button.c-arrow');
    expect(arrow.getAttribute('aria-haspopup')).toBe('menu');
  });

  it('renders linked menu items as links that keyboard and mouse can follow', fakeAsync(() => {
    host.menu.set(true);
    fixture.detectChanges();
    const overlay = TestBed.inject(OverlayContainer).getContainerElement();
    const arrow: HTMLButtonElement = fixture.nativeElement.querySelector('button.c-arrow');
    const item = (id: string) => overlay.querySelector<HTMLElement>(`[data-autoid="${id}"]`)!;
    const key = (value: string) =>
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true }));
    press(arrow);
    fixture.detectChanges();
    expect(item('copy').tagName).toBe('A');
    expect(item('copy').getAttribute('href')).toBe('/orders/7?copy=1');
    expect(item('copy').getAttribute('role')).toBe('menuitem');
    expect(item('locked').hasAttribute('href')).toBeFalse();
    expect(item('locked').getAttribute('aria-disabled')).toBe('true');
    expect(item('plain').tagName).toBe('BUTTON');
    expect(document.activeElement).toBe(item('copy'));
    key('ArrowDown');
    expect(document.activeElement).withContext('skips the disabled link').toBe(item('plain'));
    key('ArrowUp');
    key(' ');
    flush();
    fixture.detectChanges();
    expect(router.url).toBe('/orders/7?copy=1');
    expect(host.picked).toBe(1);
    expect(overlay.querySelector('[role=menu]')).toBeNull();
    expect(document.activeElement).toBe(arrow);
  }));

  it('warns about [routerLink] on the host and drops the empty Tab stop it adds', () => {
    const warn = spyOn(console, 'warn');
    const old = TestBed.createComponent(RouterLinkHost);
    old.detectChanges();
    const element: HTMLElement = old.nativeElement.querySelector('sd-button');
    expect(warn).toHaveBeenCalledOnceWith(jasmine.stringContaining('Use [link]'), element);
    expect(element.hasAttribute('tabindex')).toBeFalse();
    old.componentInstance.to = '/other';
    old.changeDetectorRef.markForCheck();
    old.detectChanges();
    expect(element.hasAttribute('tabindex')).toBeFalse();
    expect(element.querySelector('button')!.tabIndex).toBe(0);
  });
});
