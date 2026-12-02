import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { A11yModule } from '@angular/cdk/a11y';
import { Overlay, OverlayModule, type OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  TemplateRef,
  ViewContainerRef,
  afterRenderEffect,
  computed,
  contentChildren,
  effect,
  inject,
  input,
  isDevMode,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { SdButton } from '@sdcorejs/angular/components/button';
import { SD_ICON_CONFIGURATION, SdIcon } from '@sdcorejs/angular/modules/icon';
import { SdTooltipDirective } from '@sdcorejs/angular/directives';
import { Subscription, take } from 'rxjs';
import { SdAiBlockDirective } from './ai-chat.directives';
import {
  SD_AI_CHAT_ADAPTER,
  SD_AI_CHAT_I18N,
  type SdAiCapability,
  type SdAiContext,
  type SdAiFeedback,
  type SdAiLayout,
  type SdAiMentionItem,
  type SdAiMessage,
  type SdAiNotice,
  type SdAiPageActions,
  type SdAiPart,
  type SdAiProfile,
  type SdAiProposal,
  type SdAiProposalEvent,
  type SdAiTier,
} from './ai-chat.models';
import { SdAiChatStore } from './ai-chat.store';
import { SdAiChatText, safeAiLink } from './ai-chat-text.component';

const TIERS = [
  { key: 'fast', label: 'Nhanh', icon: 'bolt', description: 'Câu hỏi ngắn, trả lời ngay' },
  { key: 'standard', label: 'Chuẩn', icon: 'memory', description: 'Phù hợp phần lớn công việc' },
  { key: 'strong', label: 'Mạnh', icon: 'psychology', description: 'Suy luận sâu, chậm hơn' },
] as const;

const CAPABILITY: Partial<Record<SdAiPart['type'], SdAiCapability>> = {
  steps: 'show-steps',
  sources: 'cite',
  choices: 'ask-back',
  table: 'show-table',
  file: 'generate-file',
  proposal: 'propose',
};

const MENU_POSITION = [{ originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -6 }] as const;
let instance = 0;

@Component({
  selector: 'sd-ai-chat',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, OverlayModule, A11yModule, SdButton, SdIcon, SdTooltipDirective, SdAiChatText],
  templateUrl: './ai-chat.component.html',
  styleUrl: './ai-chat.component.scss',
  // The chat uses Material Symbols ligatures that are absent from the legacy Material Icons fonts.
  viewProviders: [
    {
      provide: SD_ICON_CONFIGURATION,
      useFactory: () => ({ ...inject(SD_ICON_CONFIGURATION, { skipSelf: true }), defaultFontSet: 'material-symbols-outlined' }),
    },
  ],
  host: {
    '[attr.data-layout]': 'layout()',
    '[attr.data-collapsed]': 'isCollapsed() || null',
  },
})
export class SdAiChat {
  readonly layout = input<SdAiLayout>('panel');
  readonly profile = input.required<SdAiProfile>();
  readonly context = input<readonly SdAiContext[]>([]);
  readonly sessionKey = input<string>();
  readonly tier = input<SdAiTier>();
  readonly tierChange = output<SdAiTier>();
  readonly collapsed = model<boolean>();
  readonly open = model(false);
  readonly notice = input<SdAiNotice | null>(null);
  readonly placeholder = input<string>();
  readonly pageActions = input<SdAiPageActions>();
  readonly apply = output<SdAiProposalEvent>();
  readonly undo = output<SdAiProposalEvent>();
  readonly feedback = output<SdAiFeedback>();
  readonly expand = output<{ sessionId: string; from: SdAiLayout }>();
  readonly retryConnect = output<void>();

  readonly #store = inject(SdAiChatStore);
  readonly #adapter = inject(SD_AI_CHAT_ADAPTER, { optional: true });
  readonly #labels = inject(SD_AI_CHAT_I18N, { optional: true });
  readonly #document = inject(DOCUMENT);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #router = inject(Router, { optional: true });
  readonly #overlay = inject(Overlay);
  readonly #views = inject(ViewContainerRef);
  protected readonly blocks = contentChildren(SdAiBlockDirective);
  protected readonly composer = viewChild<ElementRef<HTMLTextAreaElement>>('composer');
  protected readonly scroll = viewChild<ElementRef<HTMLElement>>('scroll');
  protected readonly floating = viewChild<TemplateRef<unknown>>('floating');
  protected readonly picker = viewChild<ElementRef<HTMLInputElement>>('picker');
  readonly #id = ++instance;
  #overlayRef?: OverlayRef;
  #focus?: HTMLElement;
  #panelFocus?: HTMLElement;
  #mentionTimer?: ReturnType<typeof setTimeout>;
  #mentionRequest?: Subscription;
  #toastTimer?: ReturnType<typeof setTimeout>;
  #anchor?: { start: number; end: number };
  #stick = true;
  #mentionFloor = 0;

  protected readonly floatingId = `sd-ai-chat-${this.#id}`;
  protected readonly config = this.#store.config;
  protected readonly tiers = TIERS;
  protected readonly menuPositions = [...MENU_POSITION];
  protected readonly key = computed(() => this.sessionKey() ?? this.profile().key);
  protected readonly channel = computed(() => this.#store.channel(this.key(), this.#adapter));
  protected readonly messages = computed(() => this.channel().messages());
  protected readonly running = computed(() => this.channel().running());
  protected readonly currentTier = computed(() => this.tier() ?? this.channel().tier() ?? this.profile().tier ?? 'standard');
  protected readonly tierInfo = computed(() => TIERS.find(item => item.key === this.currentTier()) ?? TIERS[1]);
  protected readonly effectiveNotice = computed<SdAiNotice | null>(
    () =>
      this.notice() ??
      (this.#adapter
        ? null
        : {
            kind: 'offline',
            text: this.t('offline', 'Chưa kết nối AI. Quản trị viên cần cấu hình nhà cung cấp AI.'),
            actionLabel: this.t('retry', 'Thử lại'),
          })
  );
  protected readonly disabled = computed(() => this.effectiveNotice()?.kind === 'offline' || !!this.effectiveNotice()?.lockInput);
  protected readonly primaryContext = computed(() => this.context()[0]);
  protected readonly mentioned = signal<readonly SdAiMentionItem[]>([]);
  protected readonly mentions = signal<readonly SdAiMentionItem[]>([]);
  protected readonly mentionedCount = computed(() => Math.max(0, this.context().length - 1) + this.mentioned().length);
  protected readonly menu = signal<'tier' | 'attach' | 'mention' | null>(null);
  protected readonly highlight = signal(0);
  protected readonly history = signal(false);
  protected readonly teaser = signal(true);
  protected readonly toast = signal('');
  protected readonly photo = signal<{ name: string; url: string } | null>(null);
  protected readonly dragging = signal(false);
  protected readonly conflict = signal<string | null>(null);
  protected readonly pending = signal<ReadonlySet<string>>(new Set());
  protected readonly excluded = signal<ReadonlyMap<string, ReadonlySet<string>>>(new Map());
  protected readonly fullMessages = signal<ReadonlySet<string>>(new Set());
  protected readonly changedSteps = signal<ReadonlyMap<string, boolean>>(new Map());
  protected readonly feedbackReasons = ['Sai thông tin', 'Không đúng ý', 'Thiếu nguồn', 'Khác'];
  protected readonly following = computed(() => {
    const answer = this.channel().lastAi();
    if (this.running() || !answer || answer.status !== 'done') return [];
    return answer.followups?.length
      ? answer.followups
      : this.profile()
          .suggestions.slice(0, 2)
          .map(item => item.label);
  });
  protected readonly sessions = computed(() =>
    this.channel()
      .sessions()
      .filter(item => this.layout() === 'page' || !item.closed)
  );
  protected readonly safeLink = safeAiLink;
  protected readonly isCollapsed = computed(() => {
    if (this.layout() !== 'panel') return false;
    const current = this.collapsed();
    if (current !== undefined) return current;
    try {
      const previous = this.#document.defaultView?.localStorage.getItem(this.storageKey());
      if (previous === 'true' || previous === 'false') return previous === 'true';
    } catch {
      /* Storage may be unavailable. */
    }
    return this.#document.defaultView?.matchMedia('(max-width: 1199px)').matches ?? false;
  });

  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(() => {
      this.#overlayRef?.dispose();
      this.#mentionRequest?.unsubscribe();
      clearTimeout(this.#mentionTimer);
      clearTimeout(this.#toastTimer);
    });
    effect(() => {
      const mode = this.layout();
      const template = this.floating();
      const visible = this.open();
      untracked(() => {
        this.#overlayRef?.dispose();
        this.#overlayRef = undefined;
        if (template && visible && (mode === 'command' || mode === 'bubble')) {
          const position = this.#overlay.position().global();
          if (mode === 'command') position.centerHorizontally().top('min(72px, 9dvh)');
          else position.right('min(24px, 3vw)').bottom('min(96px, 13dvh)');
          const overlay = this.#overlay.create({
            positionStrategy: position,
            hasBackdrop: mode === 'command',
            backdropClass: 'cdk-overlay-dark-backdrop',
            width: mode === 'command' ? 'min(640px, calc(100vw - 24px))' : 'min(380px, 100vw)',
            scrollStrategy: mode === 'command' ? this.#overlay.scrollStrategies.block() : this.#overlay.scrollStrategies.noop(),
          });
          this.#focus = this.#document.activeElement as HTMLElement | undefined;
          overlay.backdropClick().subscribe(() => this.closeFloating());
          overlay.attach(new TemplatePortal(template, this.#views));
          this.#overlayRef = overlay;
          this.focusInput();
        }
      });
    });
    effect(() => {
      const channel = this.channel();
      const mode = this.layout();
      untracked(() => {
        this.history.set(false);
        this.mentioned.set([]);
        this.#mentionFloor = 0;
        this.dismissMenu();
        this.#stick = true;
        if (mode === 'page') channel.refreshSessions();
      });
    });
    afterRenderEffect(() => {
      this.messages();
      const scroll = this.scroll()?.nativeElement;
      if (scroll && this.#stick) scroll.scrollTop = scroll.scrollHeight;
    });
  }

  protected t(key: string, fallback: string): string {
    return this.#labels?.[key] ?? fallback;
  }

  protected can(capability: SdAiCapability): boolean {
    return this.profile().capabilities.includes(capability);
  }

  protected fieldPlaceholder(): string {
    if (this.disabled()) return this.t('offline-placeholder', 'Chưa kết nối AI');
    return (
      this.placeholder() ??
      (this.layout() === 'command'
        ? this.t('command-placeholder', 'Hỏi {name} về trang này…')
        : this.t('placeholder', 'Nhắn cho {name}…')
      ).replace('{name}', this.profile().name)
    );
  }

  protected visibleParts(message: SdAiMessage): readonly SdAiPart[] {
    return message.parts.flatMap(part => {
      const capability = CAPABILITY[part.type];
      if (part.type === 'proposal' && this.effectiveNotice()?.kind === 'readonly') {
        return [{ type: 'text', markdown: this.t('readonly-proposal', 'Bạn chỉ có quyền xem nên không dùng được đề xuất này.') } as const];
      }
      const enabled =
        part.type === 'custom'
          ? this.can(part.block as SdAiCapability) && Boolean(this.customTemplate(part.block))
          : !capability || this.can(capability) || (part.type === 'proposal' && (this.can('fill-form') || this.can('run-action')));
      return enabled ? [part] : part.fallbackText ? [{ type: 'text', markdown: part.fallbackText } as const] : [];
    });
  }

  protected customTemplate(name: string): TemplateRef<{ $implicit: unknown }> | undefined {
    return this.blocks().find(block => block.name() === name)?.template;
  }

  protected showHistory(value: boolean): void {
    this.history.set(value);
    if (value) this.channel().refreshSessions();
    else this.focusInput();
  }

  protected selectSession(id: string): void {
    this.mentioned.set([]);
    this.channel().openSession(id);
    this.showHistory(false);
  }

  protected newSession(): void {
    this.mentioned.set([]);
    this.channel().newSession();
    this.showHistory(false);
  }

  protected canSend(): boolean {
    return this.channel().canSend({ notice: this.effectiveNotice() });
  }

  protected send(text?: string): void {
    if (this.channel().uploading()) {
      this.flash(this.t('wait-upload', 'Chờ tệp tải xong rồi gửi'));
      return;
    }
    if (this.channel().send({ ...this.options(), text })) this.afterSend();
  }

  protected pickChoice(message: SdAiMessage, option: { id: string; label: string }): void {
    if (this.channel().pickChoice(message.id, option, this.options())) this.afterSend();
  }

  protected chooseFeedback(messageId: string, value: SdAiFeedback['value'], reason?: string): void {
    const old = this.channel().feedback().get(messageId);
    const feedback = { messageId, value: !reason && old?.value === value ? null : value, reason };
    this.channel().setFeedback(feedback);
    this.feedback.emit(feedback);
    if (feedback.value) this.flash(this.t('thanks', 'Cảm ơn bạn đã góp ý'));
  }

  protected proposalState(message: SdAiMessage, part: SdAiProposal) {
    return this.channel().proposalState(message.id, part.id);
  }

  protected proposalKey(message: SdAiMessage, part: SdAiProposal): string {
    return `${message.id}/${part.id}`;
  }

  protected selectedChanges(message: SdAiMessage, part: SdAiProposal) {
    const excluded = this.excluded().get(this.proposalKey(message, part));
    return part.changes.filter(change => !excluded?.has(change.key));
  }

  protected selectChange(message: SdAiMessage, part: SdAiProposal, key: string): void {
    const id = this.proposalKey(message, part);
    this.excluded.update(parts => {
      const next = new Set(parts.get(id));
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return new Map(parts).set(id, next);
    });
  }

  protected differentRoute(part: SdAiProposal): string | null {
    const target = safeAiLink(part.targetRoute);
    const path = this.#router?.url ?? this.#document.location?.pathname;
    return target && target !== path ? target : null;
  }

  protected applyProposal(message: SdAiMessage, part: SdAiProposal, force = false): void {
    if (
      this.disabled() ||
      this.effectiveNotice()?.kind === 'readonly' ||
      (part.targetRoute && !safeAiLink(part.targetRoute)) ||
      this.differentRoute(part)
    )
      return;
    const changes = this.selectedChanges(message, part);
    if (!changes.length) return;
    const actions = this.pageActions();
    if (!force && actions?.currentValue && changes.some(change => actions.currentValue?.(change.key) !== change.from)) {
      this.conflict.set(this.proposalKey(message, part));
      return;
    }
    this.conflict.set(null);
    this.changeProposal(message, part, 'apply', changes, force);
  }

  protected revertProposal(message: SdAiMessage, part: SdAiProposal): void {
    if (this.effectiveNotice()?.kind === 'readonly') return;
    const changes = this.channel().appliedChanges(message.id, part.id) ?? this.selectedChanges(message, part);
    this.changeProposal(message, part, 'undo', changes, false);
  }

  protected async saveDrafts(): Promise<void> {
    const channel = this.channel();
    const session = channel.activeSessionId();
    try {
      if (!(await this.pageActions()?.save?.()) || channel.activeSessionId() !== session || this.channel() !== channel) return;
      this.markDraftsSaved();
    } catch {
      /* The page reports its own save error. */
    }
  }

  markDraftsSaved(): void {
    this.markDrafts('saved');
  }

  markDraftsDiscarded(): void {
    this.markDrafts('discarded');
  }

  undoDraftField(field: string): void {
    const channel = this.channel();
    for (const message of [...channel.messages()].reverse()) {
      const part = message.parts.find(
        part =>
          part.type === 'proposal' &&
          this.proposalState(message, part) === 'used' &&
          (channel.appliedChanges(message.id, part.id) ?? part.changes).some(change => change.key === field)
      );
      if (part?.type === 'proposal') {
        this.revertProposal(message, part);
        return;
      }
    }
  }

  protected closeSession(): void {
    this.channel().closeSession();
    this.newSession();
  }

  protected shouldCloseSession(): boolean {
    const parts = this.messages().flatMap(message =>
      message.parts.filter(part => part.type === 'proposal').map(part => ({ message, part }))
    );
    return parts.length > 0 && parts.every(({ message, part }) => this.proposalState(message, part) === 'saved');
  }

  protected setProposal(message: SdAiMessage, part: SdAiProposal, state: 'pending' | 'skipped'): void {
    this.conflict.set(null);
    this.channel().setProposalState(message.id, part.id, state);
  }

  protected stepsOpen(message: SdAiMessage): boolean {
    return this.changedSteps().get(message.id) ?? message.status === 'running';
  }

  protected toggleSteps(message: SdAiMessage): void {
    const open = this.stepsOpen(message);
    this.changedSteps.update(states => new Map(states).set(message.id, !open));
  }

  protected trackScroll(event: Event): void {
    const scroller = event.target as HTMLElement;
    this.#stick = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 80;
  }

  protected async copy(text: string): Promise<void> {
    try {
      const clipboard = this.#document.defaultView?.navigator.clipboard;
      if (!clipboard) return;
      await clipboard.writeText(text);
      this.flash(this.t('copied', 'Đã sao chép'));
    } catch {
      this.flash(this.t('copy-error', 'Chưa sao chép được'));
    }
  }

  protected copyMessage(message: SdAiMessage): void {
    const lines = this.visibleParts(message).flatMap(part => {
      if (part.type === 'text') return [part.markdown];
      if (part.type === 'sources')
        return part.items.map(item => `[${item.n}] ${item.label}${item.href ? ' · ' + (safeAiLink(item.href) ?? '') : ''}`);
      if (part.type === 'table') return [part.head.join('\t'), ...part.rows.map(row => row.join('\t'))];
      return [];
    });
    void this.copy(lines.join('\n\n'));
  }

  protected showLocalPhoto(name: string, url: string): void {
    this.photo.set({ name, url });
  }

  protected toggleSize(id: string): void {
    this.fullMessages.update(items => {
      const next = new Set(items);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  protected showPhoto(name: string, href?: string): void {
    const url = safeAiLink(href);
    if (url) this.photo.set({ name, url });
  }

  protected togglePanel(): void {
    const value = !this.isCollapsed();
    this.collapsed.set(value);
    try {
      this.#document.defaultView?.localStorage.setItem(this.storageKey(), String(value));
    } catch {
      /* Optional persistence. */
    }
    if (!value) {
      const active = this.#document.activeElement;
      if (active && !this.#host.contains(active)) this.#panelFocus = active as HTMLElement;
      this.focusInput();
    }
  }

  protected toggleFloating(): void {
    if (this.open()) this.closeFloating();
    else {
      this.open.set(true);
      this.teaser.set(false);
    }
  }

  protected closeFloating(): void {
    this.dismissMenu();
    this.photo.set(null);
    this.open.set(false);
    this.#focus?.focus();
  }

  protected expandView(): void {
    this.expand.emit({ sessionId: this.channel().activeSessionId(), from: this.layout() });
    if (this.layout() === 'command' || this.layout() === 'bubble') this.closeFloating();
  }

  protected onDraft(event: Event): void {
    const textarea = event.target as HTMLTextAreaElement;
    this.channel().draft.set(textarea.value);
    if (globalThis.CSS?.supports('field-sizing', 'content') === false) {
      textarea.style.height = 'auto';
      textarea.style.height = Math.min(120, textarea.scrollHeight) + 'px';
    }
    if ((event as InputEvent).isComposing) return;
    this.updateMentions(textarea);
  }

  protected onCompose(event: CompositionEvent): void {
    this.updateMentions(event.target as HTMLTextAreaElement);
  }

  protected onComposerKey(event: KeyboardEvent): void {
    if (event.isComposing || event.keyCode === 229) return;
    if (this.menu() === 'mention' && (event.key === 'ArrowDown' || event.key === 'ArrowUp') && this.mentions().length) {
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      this.highlight.update(index => (index + direction + this.mentions().length) % this.mentions().length);
    } else if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (this.menu() === 'mention') {
        const mention = this.mentions()[this.highlight()];
        if (mention) this.chooseMention(mention);
      } else this.send();
    }
  }

  protected insertMention(): void {
    if (!this.can('mention') || this.disabled()) return;
    if (this.menu() === 'mention') {
      this.dismissMenu();
      return;
    }
    const area = this.composer()?.nativeElement;
    if (!area) return;
    const position = area.selectionStart ?? area.value.length;
    const prefix = position > 0 && !/\s/u.test(area.value[position - 1]) ? ' @' : '@';
    area.setRangeText(prefix, position, area.selectionEnd ?? position, 'end');
    this.channel().draft.set(area.value);
    area.focus();
    this.updateMentions(area);
  }

  protected chooseMention(mention: SdAiMentionItem): void {
    const area = this.composer()?.nativeElement;
    if (!area || !this.#anchor) return;
    area.setRangeText(`@${mention.label} `, this.#anchor.start, this.#anchor.end, 'end');
    this.channel().draft.set(area.value);
    this.#mentionFloor = area.selectionStart;
    this.mentioned.update(items =>
      items.some(item => item.id === mention.id && item.kind === mention.kind) ? items : [...items, mention]
    );
    this.dismissMenu();
    area.focus();
  }

  protected chooseTier(tier: SdAiTier): void {
    this.channel().tier.set(tier);
    this.tierChange.emit(tier);
    this.dismissMenu();
  }

  protected toggleMenu(menu: 'tier' | 'attach'): void {
    const current = this.menu();
    this.dismissMenu();
    if (current !== menu) this.menu.set(menu);
  }

  protected chooseFiles(image: boolean): void {
    const picker = this.picker()?.nativeElement;
    if (!picker) return;
    picker.accept = image
      ? 'image/png,image/jpeg,image/gif,image/webp'
      : this.config.accept
          .split(',')
          .filter(item => !/\.(png|jpe?g|gif|webp)$/iu.test(item))
          .join(',');
    this.dismissMenu();
    picker.click();
  }

  protected addFiles(files: FileList | null): void {
    if (this.disabled() || !files?.length) return;
    for (const file of Array.from(files)) {
      if (!this.can(file.type.startsWith('image/') ? 'attach-image' : 'attach-file')) continue;
      if (this.channel().addAttachment(file) === 'limit') {
        this.flash(
          this.t('image-limit', 'Tối đa {n} ảnh mỗi tin nhắn. Các ảnh còn lại chưa được thêm.').replace(
            '{n}',
            String(this.config.maxImages)
          )
        );
      }
    }
  }

  protected onFiles(event: Event): void {
    const picker = event.target as HTMLInputElement;
    this.addFiles(picker.files);
    picker.value = '';
  }

  protected drag(event: DragEvent, over: boolean): void {
    if (!this.can('attach-file') && !this.can('attach-image')) return;
    if (!event.dataTransfer?.types.includes('Files')) return;
    event.preventDefault();
    this.dragging.set(over);
    if (event.type === 'drop') this.addFiles(event.dataTransfer.files);
  }

  protected fileSize(size: number): string {
    return size < 1024 ? `${size} B` : size < 1024 ** 2 ? `${(size / 1024).toFixed(1)} KB` : `${(size / 1024 ** 2).toFixed(1)} MB`;
  }

  protected dismissMenu(): void {
    this.menu.set(null);
    this.#anchor = undefined;
    clearTimeout(this.#mentionTimer);
    this.#mentionRequest?.unsubscribe();
  }

  @HostListener('document:keydown', ['$event'])
  protected handleShortcuts(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.isComposing) return;
    if (event.key === 'Escape') {
      if (this.photo()) {
        this.photo.set(null);
        event.preventDefault();
      } else if (this.menu()) {
        this.dismissMenu();
        this.focusInput();
        event.preventDefault();
      } else if (this.open() && ['command', 'bubble'].includes(this.layout())) {
        this.closeFloating();
        event.preventDefault();
      } else if (this.layout() === 'panel' && !this.isCollapsed() && this.#host.contains(this.#document.activeElement)) {
        if (this.#panelFocus?.isConnected) this.#panelFocus.focus();
        else (this.#document.activeElement as HTMLElement | null)?.blur();
      }
      return;
    }
    if (this.shortcutMatches(event, this.config.shortcuts.command) && this.layout() === 'command') {
      event.preventDefault();
      this.toggleFloating();
    } else if (this.shortcutMatches(event, this.config.shortcuts.panel)) {
      if (this.layout() === 'command' && this.open()) {
        event.preventDefault();
        this.expandView();
      } else if (this.layout() === 'panel') {
        event.preventDefault();
        this.togglePanel();
      }
    }
  }

  private shortcutMatches(event: KeyboardEvent, shortcut: string): boolean {
    const parts = shortcut.toLowerCase().split('+');
    return (
      event.key.toLowerCase() === parts.at(-1) &&
      (!parts.includes('mod') || event.ctrlKey || event.metaKey) &&
      (!parts.includes('shift') || event.shiftKey) &&
      (!parts.includes('alt') || event.altKey)
    );
  }

  private storageKey(): string {
    return 'sd.aiChat.' + this.key();
  }

  private options() {
    return {
      profile: this.profile(),
      context: [...this.context(), ...this.mentioned()],
      tier: this.currentTier(),
      notice: this.effectiveNotice(),
      replace: this.layout() === 'command',
    };
  }

  private afterSend(): void {
    this.mentioned.set([]);
    this.#mentionFloor = 0;
    this.dismissMenu();
    this.#stick = true;
    const scroll = this.scroll()?.nativeElement;
    if (scroll) scroll.scrollTop = scroll.scrollHeight;
  }

  private focusInput(): void {
    this.#document.defaultView?.requestAnimationFrame(() => this.composer()?.nativeElement.focus());
  }

  private updateMentions(area: HTMLTextAreaElement): void {
    if (!this.can('mention') || !this.#adapter) return;
    const end = area.selectionStart ?? area.value.length;
    if (end <= this.#mentionFloor) this.#mentionFloor = 0;
    const match = /(?:^|\s)@([^@\n]{0,40})$/u.exec(area.value.slice(this.#mentionFloor, end));
    if (!match) {
      if (this.menu() === 'mention') this.dismissMenu();
      return;
    }
    const query = match[1];
    this.#anchor = { start: end - query.length - 1, end };
    this.menu.set('mention');
    this.highlight.set(0);
    this.mentions.set([]);
    this.#mentionRequest?.unsubscribe();
    clearTimeout(this.#mentionTimer);
    this.#mentionTimer = setTimeout(
      () => {
        this.#mentionRequest = this.#adapter
          ?.mention(query, this.context())
          .pipe(take(1))
          .subscribe({
            next: matches => this.mentions.set(matches),
            error: () => this.mentions.set([]),
          });
      },
      query ? 120 : 0
    );
  }

  private changeProposal(
    message: SdAiMessage,
    part: SdAiProposal,
    action: 'apply' | 'undo',
    changes: SdAiProposal['changes'],
    force: boolean
  ): void {
    const id = this.proposalKey(message, part);
    if (this.pending().has(id)) return;
    const channel = this.channel();
    const session = channel.activeSessionId();
    const result = action === 'apply' ? this.apply : this.undo;
    let answered = false;
    result.emit({
      messageId: message.id,
      proposalId: part.id,
      changes,
      force,
      complete: value => {
        if (answered) return;
        answered = true;
        this.pending.update(current => new Set(current).add(id));
        Promise.resolve(value)
          .then(accepted => {
            if (!accepted || channel.activeSessionId() !== session) return;
            channel.setProposalState(message.id, part.id, action === 'apply' ? 'used' : 'undone', changes);
            if (action === 'undo') this.flash(this.t('undone', 'Đã hoàn tác'));
          })
          .catch(() => undefined)
          .finally(() =>
            this.pending.update(current => {
              const next = new Set(current);
              next.delete(id);
              return next;
            })
          );
      },
    });
    if (!answered && action === 'apply' && isDevMode()) {
      console.warn('[sd-ai-chat] The apply handler must call event.complete() to confirm the draft change.');
    }
  }

  private markDrafts(state: 'saved' | 'discarded'): void {
    const channel = this.channel();
    for (const message of channel.messages())
      for (const part of message.parts) {
        if (part.type === 'proposal' && this.proposalState(message, part) === 'used') channel.setProposalState(message.id, part.id, state);
      }
  }

  private flash(text: string): void {
    clearTimeout(this.#toastTimer);
    this.toast.set(text);
    this.#toastTimer = setTimeout(() => this.toast.set(''), 1600);
  }
}
