import { DOCUMENT, NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  PLATFORM_ID,
  TemplateRef,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  output,
} from '@angular/core';
import { SdTranslatePipe } from '@sdcorejs/angular/i18n';
import { SdButton } from '@sdcorejs/angular/components/button';
import { SD_ICON_CONFIGURATION, SdIcon, SdIconSet, type SdIconShape } from '@sdcorejs/angular/modules/icon';

/** Read states shared with `sd-table`, `sd-select`, `sd-autocomplete` and the `sdDataStateTemplate` context. */
export type SdDataStateKind = 'loading' | 'empty' | 'error' | 'forbidden' | 'success';

/**
 * Every state `sd-data-state` can present. `offline` and `not-found` exist only on this presentation
 * component; read-state controls (`sd-table`, `sd-select`, `sd-autocomplete`) never emit them.
 */
export type SdDataStatePresentationKind = SdDataStateKind | 'offline' | 'not-found';

export interface SdDataStateTemplateContext {
  readonly $implicit: SdDataStateKind;
  readonly state: SdDataStateKind;
  readonly retry: () => void;
  readonly action: () => void;
}

@Directive({
  selector: 'ng-template[sdDataStateTemplate]',
  standalone: true,
})
export class SdDataStateTemplateDirective {
  readonly template = inject<TemplateRef<SdDataStateTemplateContext>>(TemplateRef);

  static ngTemplateContextGuard(_directive: SdDataStateTemplateDirective, _context: unknown): _context is SdDataStateTemplateContext {
    return true;
  }
}

const DEFAULT_ICON: Readonly<Record<SdDataStatePresentationKind, string | null>> = {
  loading: 'autorenew',
  empty: 'inbox',
  error: 'error_outline',
  forbidden: 'lock',
  offline: 'wifi_off',
  'not-found': 'search_off',
  success: null,
};

// why: the `sdDataStateTemplate` context only carries `SdDataStateKind`, so the two presentation-only states
// always use the default presentation instead of widening the context type for every consumer.
function isSdDataStateKind(state: SdDataStatePresentationKind): state is SdDataStateKind {
  return state !== 'offline' && state !== 'not-found';
}

@Component({
  selector: 'sd-data-state',
  standalone: true,
  imports: [NgTemplateOutlet, SdTranslatePipe, SdIcon, SdButton],
  templateUrl: './data-state.component.html',
  styleUrl: './data-state.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SdDataState {
  readonly state = input<SdDataStatePresentationKind>('success');
  readonly title = input<string | null | undefined>();
  readonly message = input<string | null | undefined>();
  readonly icon = input<string | null | undefined>();
  readonly fontSet = input<SdIconSet | undefined>();
  /** Hình nền ô icon; bỏ trống thì dùng `defaultShape` của `provideSdIcon` (mặc định `square`). */
  readonly iconShape = input<SdIconShape | null | undefined>();
  readonly retryable = input(false, { transform: booleanAttribute });
  readonly retryLabel = input<string | null | undefined>();
  readonly actionLabel = input<string | null | undefined>();
  readonly compact = input(false, { transform: booleanAttribute });
  readonly fullPage = input(false, { transform: booleanAttribute });
  readonly sdRetry = output<void>();
  readonly sdAction = output<void>();

  protected readonly customTemplate = contentChild(SdDataStateTemplateDirective);
  protected readonly effectiveIcon = computed(() => this.icon() ?? DEFAULT_ICON[this.state()]);
  readonly #iconConfig = inject(SD_ICON_CONFIGURATION);
  protected readonly resolvedIconShape = computed<SdIconShape>(() => this.iconShape() ?? this.#iconConfig.defaultShape);
  protected readonly titleKey = computed(() => `core.component.data-state.${this.state()}.title`);
  protected readonly messageKey = computed(() => `core.component.data-state.${this.state()}.message`);
  protected readonly role = computed<'alert' | 'status'>(() => {
    const state = this.state();
    return state === 'error' || state === 'forbidden' || state === 'offline' || state === 'not-found' ? 'alert' : 'status';
  });

  protected readonly retry = (): void => this.sdRetry.emit();
  protected readonly action = (): void => this.sdAction.emit();
  /** `null` for `offline` / `not-found`: those states never render the custom template. */
  protected readonly templateContext = computed<SdDataStateTemplateContext | null>(() => {
    const state = this.state();
    return isSdDataStateKind(state) ? { $implicit: state, state, retry: this.retry, action: this.action } : null;
  });

  readonly #document = inject(DOCUMENT);
  readonly #platformId = inject(PLATFORM_ID);

  constructor() {
    // Offline auto-retry: while `offline` + `retryable`, the first `online` event emits `sdRetry` once. The listener
    // is removed when the state or `retryable` changes and on destroy; leaving `offline` and coming back re-arms it.
    effect(onCleanup => {
      const view = isPlatformBrowser(this.#platformId) ? this.#document.defaultView : null;
      if (!view || this.state() !== 'offline' || !this.retryable()) return;
      const listener = (): void => {
        view.removeEventListener('online', listener);
        this.sdRetry.emit();
      };
      view.addEventListener('online', listener);
      onCleanup(() => view.removeEventListener('online', listener));
    });
  }
}
