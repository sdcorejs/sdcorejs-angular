import { Directive, HostBinding, HostListener, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { SD_NON_BROWSER_ORIGIN, sdIsExternalHttpUrl, sdOpenExternal, sdParseUrl } from '@sdcorejs/angular/utilities';

@Directive({
  selector: 'a[sdHref]',
  standalone: true,
})
export class SdHrefDirective {
  readonly #router = inject(Router);
  // Nhận vào url đã được xử lý (từ Pipe của bạn)
  readonly url = input.required<string>({ alias: 'sdHref' });
  // Tự động bind giá trị url vào thuộc tính href của thẻ <a>
  // why: fallback cũ là `'javascript:;'` — Angular URL sanitizer chặn giá trị này và log cảnh báo
  // "sanitizing unsafe URL value" mỗi lần render. Nhưng bỏ hẳn attribute (`null`) cũng sai: một
  // `<a>` KHÔNG có `href` thì không Tab tới được và không kích hoạt được bằng Enter, trong khi
  // click handler vẫn gắn — chỉ chuột dùng được. `'#'` giữ nguyên ngữ nghĩa link (focusable +
  // Enter) mà sanitizer không đụng tới; `onClick` chặn hành vi mặc định nên không nhảy fragment.
  @HostBinding('attr.href') get href(): string {
    return this.url() || '#';
  }

  @HostListener('click', ['$event'])
  onClick(event: Event) {
    const url = this.url();
    if (!url) {
      // why: href fallback là `'#'`. Không chặn thì trình duyệt nhảy tới fragment rỗng và ghi thêm
      // một entry vào history mỗi lần bấm.
      event.preventDefault();
      return;
    }
    // why: điều kiện cũ `url.startsWith('http')` nhận cả `'httpfoo'`, và `window.open(url, '_blank')`
    // thiếu `noopener` nên trang mở ra giữ được `window.opener` (reverse tabnabbing).
    // `sdOpenExternal` chỉ mở khi parse ra scheme http:/https: và luôn truyền `noopener,noreferrer`.
    if (sdIsExternalHttpUrl(url)) {
      // Nếu là link ngoài -> Mở tab mới và ngăn chặn hành vi mặc định của thẻ a (để không chuyển trang hiện tại)
      sdOpenExternal(url);
      event.preventDefault();
      return;
    }
    // why: mọi địa chỉ khác từng đi thẳng vào router như một path — `#b` thành `/%23b`, `mailto:` và
    // `javascript:` thành một trang không tồn tại. Mail và điện thoại để trình duyệt mở ứng dụng của nó; script,
    // file, data và scheme lạ không mở gì.
    const absolute = sdParseUrl(url);
    if (absolute) {
      if (absolute.protocol !== 'mailto:' && absolute.protocol !== 'tel:') event.preventDefault();
      return;
    }
    // Nếu là link nội bộ -> Ngăn chặn full-page reload, dùng Angular Router để điều hướng
    event.preventDefault();
    // why: `//host/x` và `/\host/x` trông như đường dẫn nhưng trình duyệt hiểu là site khác.
    if (sdParseUrl(url, SD_NON_BROWSER_ORIGIN)?.origin !== SD_NON_BROWSER_ORIGIN) return;
    const hash = url.indexOf('#');
    const address = hash >= 0 ? url.slice(0, hash) : url;
    const fragment = hash >= 0 ? url.slice(hash + 1) : undefined;
    if (!address) {
      // Chỉ có fragment: ở lại trang hiện tại, giữ query của nó.
      this.#router.navigate([], { fragment, queryParamsHandling: 'preserve' });
      return;
    }
    const [path, queryString] = address.split('?');
    const params = new URLSearchParams(queryString || '');
    const queryParams: Record<string, string> = {};
    params.forEach((value, key) => (queryParams[key] = value));
    this.#router.navigate([path], fragment === undefined ? { queryParams } : { queryParams, fragment });
  }
}
