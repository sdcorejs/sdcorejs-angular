import { Directive, ElementRef, Renderer2, TemplateRef, booleanAttribute, effect, inject, input, output } from '@angular/core';
import { SD_AI_CHAT_I18N, type SdAiMessage } from './ai-chat.models';

@Directive({ selector: 'ng-template[sdAiBlock]', standalone: true })
export class SdAiBlockDirective {
  readonly name = input.required<string>({ alias: 'sdAiBlock' });
  readonly template = inject<TemplateRef<{ $implicit: unknown }>>(TemplateRef);

  static ngTemplateContextGuard(_directive: SdAiBlockDirective, context: unknown): context is { $implicit: unknown } {
    return true;
  }
}

@Directive({ selector: 'ng-template[sdAiComposerTools]', standalone: true })
export class SdAiComposerToolsDirective {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

@Directive({ selector: 'ng-template[sdAiMessageActions]', standalone: true })
export class SdAiMessageActionsDirective {
  readonly template = inject<TemplateRef<{ $implicit: SdAiMessage }>>(TemplateRef);
  static ngTemplateContextGuard(_directive: SdAiMessageActionsDirective, context: unknown): context is { $implicit: SdAiMessage } {
    return true;
  }
}

@Directive({
  selector: '[sdAiDraftField]',
  standalone: true,
  host: {
    '[attr.data-ai-draft]': 'used() ? "" : null',
    '[style.outline]': 'used() ? "1px solid var(--sd-ai-chat-ai-line, var(--sd-border-strong))" : null',
  },
})
export class SdAiDraftFieldDirective {
  readonly used = input(false, { alias: 'sdAiDraftField', transform: booleanAttribute });
  readonly sdAiDraftUndo = output<void>();
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);
  readonly #labels = inject(SD_AI_CHAT_I18N, { optional: true });

  constructor() {
    effect(onCleanup => {
      if (!this.used()) return;
      const badge = this.#renderer.createElement('span');
      const undo = this.#renderer.createElement('button');
      this.#renderer.setAttribute(undo, 'type', 'button');
      this.#renderer.setAttribute(badge, 'data-role', 'ai-draft-badge');
      this.#renderer.setStyle(badge, 'display', 'inline-flex');
      this.#renderer.setStyle(badge, 'align-items', 'center');
      this.#renderer.setStyle(badge, 'gap', '6px');
      this.#renderer.setStyle(badge, 'padding', '2px 8px');
      this.#renderer.setStyle(badge, 'borderRadius', '11px');
      this.#renderer.setStyle(badge, 'background', 'var(--sd-ai-chat-ai-bg, var(--sd-primary-light))');
      this.#renderer.setStyle(badge, 'color', 'var(--sd-ai-chat-ai, var(--sd-text))');
      this.#renderer.setStyle(badge, 'fontSize', '12px');
      this.#renderer.appendChild(badge, this.#renderer.createText(this.#labels?.['aiDraft'] ?? 'Từ AI'));
      this.#renderer.appendChild(undo, this.#renderer.createText(this.#labels?.['undo'] ?? 'Hoàn tác'));
      this.#renderer.appendChild(badge, undo);
      this.#renderer.appendChild(this.#host, badge);
      const unlisten = this.#renderer.listen(undo, 'click', () => this.sdAiDraftUndo.emit());
      onCleanup(() => {
        unlisten();
        this.#renderer.removeChild(this.#host, badge);
      });
    });
  }
}
