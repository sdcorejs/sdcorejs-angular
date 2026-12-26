import { HashLocationStrategy, LocationStrategy } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  isDevMode,
  NgZone,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink, type UrlTree } from '@angular/router';
import { SdBadge, type SdBadgeData } from '@sdcorejs/angular/components/badge';
import { SD_SECTION_REGISTRY, type SdSection, type SdSectionRegistry } from '@sdcorejs/angular/components/section';
import { SdTranslatePipe } from '@sdcorejs/angular/i18n';
import { SdIcon } from '@sdcorejs/angular/modules/icon';

/** Bề rộng cột nội dung: `full` không giới hạn · `wide` 1200px · `medium` 960px · `narrow` 720px. */
export type SdPageWidth = 'full' | 'wide' | 'medium' | 'narrow';

/**
 * Đích của nút ←, như `routerLink`: đường dẫn, router commands, hoặc `UrlTree` khi cần giữ query params
 * (dấu `?` trong chuỗi bị mã hoá thành một phần của đường dẫn).
 */
export type SdPageBackLink = string | readonly unknown[] | UrlTree;

/** Vị trí cột phụ `[sdAside]` khi đủ chỗ đặt cạnh nội dung. */
export type SdPageAside = 'end' | 'start';

const SD_PAGE_MAX_BADGES = 2;
/** Section có mép trên cách mép trên vùng cuộn không quá số px này được coi là đã chạm đỉnh. */
const SD_PAGE_TOC_TOP_TOLERANCE = 8;
/** Không có sự kiện scroll trong khoảng này thì coi như cú cuộn do bấm mục lục đã dừng. */
const SD_PAGE_TOC_SCROLL_IDLE_MS = 150;

// why: một component cho cả ba selector, mặc định khác nhau theo tên thẻ host.
const SD_PAGE_DEFAULT_WIDTH: Record<string, SdPageWidth> = {
  'sd-page': 'full',
  'sd-page-detail': 'wide',
  'sd-page-form': 'medium',
};

interface SdPageTocItem {
  readonly title: string;
  readonly el: HTMLElement;
}

@Component({
  selector: 'sd-page, sd-page-detail, sd-page-form',
  templateUrl: './page.component.html',
  styleUrl: './page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SdBadge, SdIcon, SdTranslatePipe],
  host: {
    '[class.sd-page--wide]': "resolvedWidth() === 'wide'",
    '[class.sd-page--medium]': "resolvedWidth() === 'medium'",
    '[class.sd-page--narrow]': "resolvedWidth() === 'narrow'",
    '[class.sd-page--aside-start]': "aside() === 'start'",
  },
  providers: [{ provide: SD_SECTION_REGISTRY, useExisting: forwardRef(() => SdPageComponent) }],
})
export class SdPageComponent implements SdSectionRegistry {
  private el = inject(ElementRef);
  readonly #zone = inject(NgZone);
  readonly #destroyRef = inject(DestroyRef);
  readonly #injector = inject(Injector);
  readonly #hashRouting = inject(LocationStrategy, { optional: true }) instanceof HashLocationStrategy;
  readonly #defaultWidth = SD_PAGE_DEFAULT_WIDTH[(this.el.nativeElement as HTMLElement).tagName.toLowerCase()] ?? 'full';

  title = input<string>('', { alias: 'title' });
  description = input<string>('', { alias: 'description' });
  noHeader = input(false, { transform: booleanAttribute, alias: 'noHeader' });

  /** Hiện nút ← trước title; title, description và badges vẫn lấy từ input. */
  backLink = input<SdPageBackLink | null | undefined>();
  /** Tối đa 2 badge cạnh title: trạng thái trước, thuộc tính sau. Badge không có `title` bị bỏ qua. */
  badges = input<readonly SdBadgeData[] | null | undefined>();
  /** `null` / không truyền thì lấy mặc định theo selector: `sd-page` full · `sd-page-detail` wide · `sd-page-form` medium. */
  width = input<SdPageWidth | null | undefined>();
  /** Cột phụ ở cuối (mặc định) hay ở đầu. Viewport < 1200px thì cột phụ luôn xuống dưới nội dung. */
  aside = input<SdPageAside | null | undefined>();
  /** Mục lục ở cột phụ, liệt kê các `sd-section` có `title` ở cấp ngoài cùng của thân trang. */
  toc = input(false, { transform: booleanAttribute });

  readonly resolvedWidth = computed<SdPageWidth>(() => this.width() ?? this.#defaultWidth);
  protected readonly visibleBadges = computed(() =>
    (this.badges() ?? []).filter(badge => badge.title !== null && badge.title !== undefined && badge.title !== '')
  );
  /** Header có nút ← hoặc badge: title một dòng, cắt bằng dấu "…". Màn cũ giữ title xuống dòng như trước. */
  protected readonly hasLead = computed(() => !!this.backLink() || this.visibleBadges().length > 0);

  // why: section tự đăng ký qua SD_SECTION_REGISTRY, kể cả section nằm trong component con của thân trang (form
  // tách theo nhóm), điều mà contentChildren không thấy được.
  readonly #sections = signal<readonly { readonly section: SdSection; readonly el: HTMLElement }[]>([]);
  // why: section lồng được chèn vào section cha khi view của section cha render, tức sau template của sd-page,
  // nên danh sách tính lại sau mỗi lần render chứ không tính ngay trong computed.
  protected readonly tocItems = signal<readonly SdPageTocItem[]>([]);
  protected readonly activeTocIndex = signal(0);
  // why: cuộn mượt tới section vừa bấm đi ngang các section ở giữa; giữ mục vừa bấm tới khi cuộn dừng thay vì
  // để mục lục nháy qua từng mục. Lưu phần tử, không lưu chỉ số, vì danh sách có thể đổi trong lúc cuộn.
  #clickTarget: HTMLElement | null = null;
  #clickScrollTimer: ReturnType<typeof setTimeout> | undefined;
  #tocResize: ResizeObserver | null = null;
  // Keep the deep link aligned as placeholder sections are replaced and data above it expands.
  // An empty string releases the anchor when the reader scrolls or selects another entry.
  #pendingFragment: string | undefined;
  #fragmentScrollTop = 0;

  // why: fallback của slot headerLeft chỉ render khi không có headerLeft/sdHeaderLeft, nên vắng nó nghĩa là
  // vùng trái đã bị thay và backLink không có chỗ hiện.
  private readonly titleBlock = viewChild<ElementRef<HTMLElement>>('titleBlock');
  private readonly wrapper = viewChild.required<ElementRef<HTMLElement>>('wrapper');

  constructor() {
    effect(() => {
      if (this.title()) {
        this.el.nativeElement.removeAttribute('title');
      }
    });

    effect(() => {
      const enabled = this.toc();
      const entries = this.#sections().map(entry => ({ title: entry.section.title(), el: entry.el }));
      afterNextRender(
        () => {
          this.tocItems.set(enabled ? this.#collectToc(entries) : []);
          this.#observeTocLayout();
          // why: thêm/bớt section làm chỉ số cũ trỏ sai mục (hoặc ra ngoài danh sách) mà không có sự kiện scroll nào.
          this.#syncActiveToc();
        },
        { injector: this.#injector }
      );
    });

    // Restoring on the render after the list changes accounts for the width taken by the TOC itself.
    effect(() => {
      const items = this.tocItems();
      if (items.length) afterNextRender(() => this.#restoreFragment(items), { injector: this.#injector });
    });

    afterNextRender(() => {
      const wrapper = this.wrapper().nativeElement;
      const onScroll = (): void => {
        if (this.#pendingFragment && wrapper.scrollTop !== this.#fragmentScrollTop) this.#releaseFragment();
        if (this.#clickTarget) this.#armClickScrollEnd();
        this.#syncActiveToc();
      };
      const onScrollEnd = (): void => {
        if (this.#clickTarget) this.#endClickScroll();
      };
      // why: scroll bắn liên tục; chỉ signal đổi mới cần render lại, không cần chạy change detection mỗi lần.
      this.#zone.runOutsideAngular(() => {
        wrapper.addEventListener('scroll', onScroll, { passive: true });
        wrapper.addEventListener('scrollend', onScrollEnd);
      });
      this.#destroyRef.onDestroy(() => {
        wrapper.removeEventListener('scroll', onScroll);
        wrapper.removeEventListener('scrollend', onScrollEnd);
      });
    });
    this.#destroyRef.onDestroy(() => {
      this.#tocResize?.disconnect();
      clearTimeout(this.#clickScrollTimer);
    });

    if (isDevMode()) {
      effect(() => {
        const badges = this.badges() ?? [];
        const types = badges.map(badge => badge.type ?? 'round');
        if (badges.length > SD_PAGE_MAX_BADGES || new Set(types).size !== types.length) {
          console.warn(
            `[sd-page] badges nhận tối đa ${SD_PAGE_MAX_BADGES} badge và không trùng type (mặc định 'round'): badge đầu là trạng thái, badge sau là thuộc tính. Đang có: ${JSON.stringify(types)}.`
          );
        }
      });
      effect(() => {
        const backLink = this.backLink();
        const noHeader = this.noHeader();
        // why: the effect of a routed page runs before its view exists, when titleBlock is still undefined; read it
        // after render, or every page with a backLink warns once.
        afterNextRender(
          () => {
            if (backLink && !noHeader && !this.titleBlock()) {
              console.warn('[sd-page] backLink bị bỏ qua vì headerLeft/sdHeaderLeft đã thay cả vùng trái của header.');
            }
          },
          { injector: this.#injector }
        );
      });
    }
  }

  /** Cuộn tới section của mục lục thứ `index`. */
  protected scrollToSection(index: number): void {
    const item = this.tocItems()[index];
    if (!item) return;
    this.#releaseFragment();
    this.activeTocIndex.set(index);
    this.#clickTarget = item.el;
    this.#armClickScrollEnd();
    const reduceMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.#scrollWithinPage(item.el, reduceMotion ? 'instant' : 'smooth');
    if (item.el.id) {
      const routeHash = this.#hashRouting ? location.hash.split('#', 2).join('#') || '#/' : '';
      const url = new URL(location.href);
      url.hash = routeHash + '#' + encodeURIComponent(item.el.id);
      history.replaceState(history.state, '', url);
    }
  }

  #scrollWithinPage(section: HTMLElement, behavior: ScrollBehavior): void {
    const wrapper = this.wrapper().nativeElement;
    const top = wrapper.scrollTop + section.getBoundingClientRect().top - wrapper.getBoundingClientRect().top - wrapper.clientTop;
    wrapper.scrollTo({ top, behavior });
  }

  #releaseFragment(): void {
    this.#pendingFragment = '';
    this.wrapper().nativeElement.classList.remove('c-page-wrapper--fragment');
  }

  #restoreFragment(items: readonly SdPageTocItem[]): void {
    if (this.#pendingFragment === undefined) {
      // HashLocationStrategy keeps the route in the first hash and the section id in the second.
      const hash = location.hash.slice(1);
      const fragment = this.#hashRouting ? (hash.split('#')[1] ?? '') : hash;
      try {
        this.#pendingFragment = decodeURIComponent(fragment);
      } catch {
        this.#pendingFragment = '';
      }
    }
    if (!this.#pendingFragment) return;
    const target = items.find(item => item.el.id === this.#pendingFragment);
    if (!target) return;
    const wrapper = this.wrapper().nativeElement;
    wrapper.classList.add('c-page-wrapper--fragment');
    this.#scrollWithinPage(target.el, 'instant');
    this.#fragmentScrollTop = wrapper.scrollTop;
  }

  /** Thêm một section ngoài cùng của thân trang vào mục lục (gọi bởi `sd-section`). */
  register(section: SdSection, el: HTMLElement): () => void {
    this.#sections.update(entries => [...entries, { section, el }]);
    return () => this.#sections.update(entries => entries.filter(entry => entry.section !== section));
  }

  #collectToc(entries: readonly { readonly title: string | null | undefined; readonly el: HTMLElement }[]): SdPageTocItem[] {
    const content = (this.el.nativeElement as HTMLElement).querySelector(':scope > .c-page-wrapper > .c-page-content');
    return entries
      .filter((entry): entry is SdPageTocItem => !!entry.title && !!content?.contains(entry.el))
      .sort((left, right) => (left.el.compareDocumentPosition(right.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  }

  // why: section đổi chiều cao (bảng tải xong, section mở ra hay thu lại) hay khung cuộn đổi cỡ làm section đổi chỗ mà
  // không có sự kiện scroll. `.c-page-content` không giãn theo nội dung nên phải theo dõi chính các section. Trang
  // không có mục lục thì không giữ observer nào.
  #observeTocLayout(): void {
    this.#tocResize?.disconnect();
    const items = this.tocItems();
    if (!items.length || typeof ResizeObserver === 'undefined') return;
    this.#tocResize ??= this.#zone.runOutsideAngular(
      () =>
        new ResizeObserver(() => {
          if (this.#pendingFragment) this.#restoreFragment(this.tocItems());
          this.#syncActiveToc();
        })
    );
    this.#tocResize.observe(this.wrapper().nativeElement);
    for (const item of items) this.#tocResize.observe(item.el);
  }

  // why: `scrollend` chưa có ở mọi trình duyệt. Hẹn giờ lại sau mỗi sự kiện scroll nên cú cuộn coi như dừng khi
  // không còn sự kiện nào, kể cả khi section đã ở sẵn vị trí và không cuộn chút nào.
  #armClickScrollEnd(): void {
    clearTimeout(this.#clickScrollTimer);
    this.#zone.runOutsideAngular(() => {
      this.#clickScrollTimer = setTimeout(() => this.#endClickScroll(), SD_PAGE_TOC_SCROLL_IDLE_MS);
    });
  }

  #endClickScroll(): void {
    clearTimeout(this.#clickScrollTimer);
    const target = this.#clickTarget;
    this.#clickTarget = null;
    if (!target) return;
    const index = this.tocItems().findIndex(item => item.el === target);
    const area = this.wrapper().nativeElement.getBoundingClientRect();
    const top = target.getBoundingClientRect().top;
    // why: section gần cuối trang không cuộn lên tới mép trên được; còn nằm trong vùng nhìn thì giữ mục vừa bấm.
    // Người dùng đã cuộn đi chỗ khác trong lúc đó thì tính lại theo vị trí cuộn.
    if (index >= 0 && top >= area.top - SD_PAGE_TOC_TOP_TOLERANCE && top < area.bottom) {
      this.activeTocIndex.set(index);
      return;
    }
    this.#syncActiveToc();
  }

  #syncActiveToc(): void {
    const items = this.tocItems();
    if (!items.length) return;
    if (this.#clickTarget) {
      const clicked = items.findIndex(item => item.el === this.#clickTarget);
      if (clicked >= 0) {
        this.activeTocIndex.set(clicked);
        return;
      }
      // why: section vừa bấm đã bị gỡ khỏi trang; thôi giữ nó và tính theo vị trí cuộn.
      this.#clickTarget = null;
      clearTimeout(this.#clickScrollTimer);
    }
    const wrapper = this.wrapper().nativeElement;
    // why: cuộn tới đáy thì section cuối có thể không bao giờ chạm mép trên; khi đó nó là section đang đọc.
    if (wrapper.scrollTop + wrapper.clientHeight >= wrapper.scrollHeight - 1) {
      this.activeTocIndex.set(items.length - 1);
      return;
    }
    const top = wrapper.getBoundingClientRect().top;
    let active = 0;
    items.forEach((item, index) => {
      if (item.el.getBoundingClientRect().top - top <= SD_PAGE_TOC_TOP_TOLERANCE) active = index;
    });
    this.activeTocIndex.set(active);
  }
}
