import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { SdButton } from '@sdcorejs/angular/components/button';
import { SD_AI_CHAT_I18N, type SdAiAnswer, type SdAiAsk } from './ai-chat.models';

@Component({
  selector: 'sd-ai-chat-ask',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdButton],
  template: `
    @if (ask().intro) {
      <p>{{ ask().intro }}</p>
    }
    @for (question of ask().questions; track question.key) {
      @let answer = byKey().get(question.key);
      @let otherSelected = (answer?.otherText ?? null) !== null;
      <fieldset [disabled]="closed() || busy()">
        <legend>{{ $index + 1 }}. {{ question.question }}</legend>
        <div class="options" role="radiogroup" tabindex="-1" [attr.aria-label]="question.question" (keydown)="moveOption($event)">
          @for (option of question.options; track option.id) {
            <button
              type="button"
              role="radio"
              [attr.aria-checked]="answer?.optionId === option.id"
              [tabIndex]="answer?.optionId === option.id || ($first && !answer?.optionId && !otherSelected) ? 0 : -1"
              (click)="select(question.key, option.id)">
              {{ option.label }}
            </button>
          }
          @if (question.allowOther) {
            <button
              type="button"
              role="radio"
              [attr.aria-checked]="otherSelected"
              [tabIndex]="otherSelected || !question.options.length ? 0 : -1"
              (click)="select(question.key)">
              {{ (labels?.['other'] ?? 'Khác') + (closed() && answer?.otherText ? ': ' + answer?.otherText : '') }}
            </button>
          }
        </div>
        @if (otherSelected && !closed()) {
          <input
            #other
            maxlength="200"
            [placeholder]="labels?.['answer-placeholder'] ?? 'Nhập câu trả lời'"
            [attr.aria-label]="question.question"
            [value]="answer?.otherText ?? ''"
            (input)="update.emit({ questionKey: question.key, otherText: other.value })" />
        }
      </fieldset>
    }
    <footer>
      @if (closed()) {
        <small>{{
          submitted() ? (labels?.['answers-sent'] ?? 'Đã gửi câu trả lời') : (labels?.['ask-closed'] ?? 'Câu hỏi đã đóng')
        }}</small>
      } @else {
        <small>{{
          (labels?.['answered'] ?? 'Đã trả lời {k}/{n}')
            .replace('{k}', count().toString())
            .replace('{n}', ask().questions.length.toString())
        }}</small>
        <sd-button
          type="fill"
          color="primary"
          prefixIcon="send"
          [title]="labels?.['send-answers'] ?? 'Gửi câu trả lời'"
          [tooltip]="ready() ? null : (labels?.['required-answers'] ?? 'Trả lời đủ các câu để gửi')"
          [disabled]="!ready() || busy()"
          (click)="submit.emit()" />
      }
    </footer>
  `,
  styles: `
    :host {
      display: grid;
      gap: 12px;
    }
    p,
    fieldset {
      margin: 0;
    }
    fieldset {
      min-inline-size: 0;
      padding: 0;
      border: 0;
    }
    legend {
      padding: 0;
      margin-bottom: 6px;
      font-weight: 500;
    }
    .options,
    footer {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    button,
    input {
      font: inherit;
      color: inherit;
      background: var(--ai-chat-raised);
      border: 1px solid var(--ai-chat-border);
    }
    button {
      border-radius: 16px;
      padding: 5px 12px;
      min-height: 32px;
      cursor: pointer;
    }
    button[aria-checked='true'] {
      background: var(--sd-ai-chat-ai-bg);
      border-color: var(--sd-ai-chat-primary);
      font-weight: 500;
    }
    input {
      box-sizing: border-box;
      margin-top: 6px;
      width: 100%;
      border-radius: 8px;
      padding: 7px;
    }
    footer {
      justify-content: space-between;
      padding-top: 10px;
      border-top: 1px solid var(--ai-chat-border);
    }
    small {
      color: var(--ai-chat-muted);
    }
  `,
})
export class SdAiChatAsk {
  readonly ask = input.required<SdAiAsk>();
  readonly answers = input.required<readonly SdAiAnswer[]>();
  readonly closed = input(false);
  readonly busy = input(false);
  readonly submitted = input(false);
  readonly update = output<SdAiAnswer>();
  readonly submit = output<void>();
  protected readonly labels = inject(SD_AI_CHAT_I18N, { optional: true });
  protected readonly byKey = computed(() => new Map(this.answers().map(answer => [answer.questionKey, answer])));
  protected readonly answered = computed(() =>
    this.ask().questions.filter(question => {
      const answer = this.byKey().get(question.key);
      return question.options.some(option => option.id === answer?.optionId) || (question.allowOther && !!answer?.otherText?.trim());
    })
  );
  protected readonly count = computed(() => this.answered().length);
  protected readonly ready = computed(
    () => this.count() > 0 && this.ask().questions.every(q => q.required === false || this.answered().includes(q))
  );
  protected moveOption(event: KeyboardEvent): void {
    const step = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 0;
    if (!step) return;
    const radios = Array.from((event.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>('[role="radio"]'));
    const current = radios.indexOf(event.target as HTMLButtonElement);
    if (current < 0) return;
    event.preventDefault();
    const next = radios[(current + step + radios.length) % radios.length];
    next.focus();
    if (next.getAttribute('aria-checked') !== 'true') next.click();
  }

  protected select(questionKey: string, optionId?: string): void {
    const old = this.byKey().get(questionKey);
    const deselect = optionId === undefined ? old?.otherText !== undefined : old?.optionId === optionId;
    this.update.emit(deselect ? { questionKey } : optionId === undefined ? { questionKey, otherText: '' } : { questionKey, optionId });
  }
}
