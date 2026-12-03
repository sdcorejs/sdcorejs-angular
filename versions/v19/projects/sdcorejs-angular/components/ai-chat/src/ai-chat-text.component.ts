import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { SdButton } from '@sdcorejs/angular/components/button';

interface Inline {
  kind: 'text' | 'bold' | 'code' | 'link';
  text: string;
  href?: string;
}
type MarkdownBlock =
  | { kind: 'paragraph'; content: Inline[] }
  | { kind: 'list'; ordered: boolean; items: Inline[][] }
  | { kind: 'code'; code: string };

export function safeAiLink(value?: string): string | null {
  const link = value?.trim();
  if (!link || link.includes('\\') || Array.from(link).some(char => char.charCodeAt(0) <= 32 || char.charCodeAt(0) === 127)) return null;
  if (/^https?:\/\//iu.test(link)) return link;
  if (link.startsWith('#') || (link.startsWith('/') && !link.startsWith('//'))) return link;
  return null;
}

function inline(text: string): Inline[] {
  const parts: Inline[] = [];
  const syntax = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)]+)\)/gu;
  let offset = 0;
  for (const match of text.matchAll(syntax)) {
    if (match.index > offset) parts.push({ kind: 'text', text: text.slice(offset, match.index) });
    if (match[1]) parts.push({ kind: 'code', text: match[1] });
    else if (match[2]) parts.push({ kind: 'bold', text: match[2] });
    else {
      const href = safeAiLink(match[4]);
      parts.push(href ? { kind: 'link', text: match[3], href } : { kind: 'text', text: match[3] });
    }
    offset = match.index + match[0].length;
  }
  if (offset < text.length) parts.push({ kind: 'text', text: text.slice(offset) });
  return parts;
}

function markdownBlocks(markdown: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = [];
  const lines = markdown.split(/\r?\n/u);
  const bullet = /^\s*(?:([-*])|(\d+)\.)\s+(.+)$/u;
  let index = 0;
  while (index < lines.length) {
    const line = lines[index++];
    if (line.startsWith('```')) {
      const contents: string[] = [];
      while (index < lines.length && !lines[index].startsWith('```')) contents.push(lines[index++]);
      if (index < lines.length) index++;
      blocks.push({ kind: 'code', code: contents.join('\n') });
    } else if (bullet.test(line)) {
      const [, , number, content] = line.match(bullet)!;
      const items = [inline(content)];
      while (index < lines.length) {
        const next = lines[index].match(bullet);
        if (!next || Boolean(next[2]) !== Boolean(number)) break;
        items.push(inline(next[3]));
        index++;
      }
      blocks.push({ kind: 'list', ordered: Boolean(number), items });
    } else if (line.trim()) {
      const paragraph = [line];
      while (index < lines.length && lines[index].trim() && !bullet.test(lines[index]) && !lines[index].startsWith('```')) {
        paragraph.push(lines[index++]);
      }
      blocks.push({ kind: 'paragraph', content: inline(paragraph.join('\n')) });
    }
  }
  return blocks;
}

@Component({
  selector: 'sd-ai-chat-text',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdButton, NgTemplateOutlet],
  template: `
    <ng-template #badges>
      @for (number of citations(); track $index) {
        <sup class="citation">{{ number }}</sup>
      }
    </ng-template>
    @for (block of blocks(); track $index) {
      @let cited = $index === citationBlock();
      @switch (block.kind) {
        @case ('paragraph') {
          <p>
            @for (run of block.content; track $index) {
              @switch (run.kind) {
                @case ('link') {
                  <a [href]="run.href" target="_blank" rel="noopener noreferrer">{{ run.text }}</a>
                }
                @case ('bold') {
                  <strong>{{ run.text }}</strong>
                }
                @case ('code') {
                  <code>{{ run.text }}</code>
                }
                @default {
                  {{ run.text }}
                }
              }
            }
            @if (cited) {
              <ng-container [ngTemplateOutlet]="badges" />
            }
          </p>
        }
        @case ('list') {
          <ul [class.ordered]="block.ordered" [attr.role]="block.ordered ? 'list' : null">
            @for (item of block.items; track $index) {
              <li>
                @for (run of item; track $index) {
                  @switch (run.kind) {
                    @case ('link') {
                      <a [href]="run.href" target="_blank" rel="noopener noreferrer">{{ run.text }}</a>
                    }
                    @case ('bold') {
                      <strong>{{ run.text }}</strong>
                    }
                    @case ('code') {
                      <code>{{ run.text }}</code>
                    }
                    @default {
                      {{ run.text }}
                    }
                  }
                }
                @if ($last && cited) {
                  <ng-container [ngTemplateOutlet]="badges" />
                }
              </li>
            }
          </ul>
        }
        @case ('code') {
          <div class="code-block">
            <sd-button type="text" prefixIcon="content_copy" [tooltip]="copyLabel()" (click)="copyCode.emit(block.code)" />
            <pre><code>{{ block.code }}</code></pre>
          </div>
          @if (cited) {
            <ng-container [ngTemplateOutlet]="badges" />
          }
        }
      }
    }
  `,
  styles: `
    :host {
      display: block;
      overflow-wrap: anywhere;
    }
    p,
    ul {
      margin: 0 0 6px;
    }
    p {
      white-space: pre-wrap;
    }
    p:last-child,
    ul:last-child {
      margin-bottom: 0;
    }
    ul {
      padding-inline-start: 16px;
    }
    .ordered {
      list-style: decimal;
    }
    a {
      color: var(--sd-ai-chat-ai, var(--sd-primary));
      text-decoration: underline;
    }
    code {
      font-family: 'Roboto Mono', monospace;
      background: var(--sd-ai-chat-sunken, var(--sd-surface-muted));
    }
    .citation {
      display: inline-grid;
      place-items: center;
      min-inline-size: 16px;
      height: 16px;
      vertical-align: text-top;
      border-radius: 8px;
      margin-inline-start: 3px;
      background: var(--sd-ai-chat-ai-bg, var(--sd-primary-light));
      color: var(--sd-ai-chat-primary, var(--sd-primary));
      font-size: 10.5px;
      line-height: 16px;
      font-weight: 500;
    }
    .code-block {
      background: var(--sd-ai-chat-sunken, var(--sd-surface-muted));
      border-radius: 8px;
      padding: 6px 8px;
    }
    .code-block sd-button {
      display: flex;
      justify-content: flex-end;
    }
    pre {
      margin: 0;
      overflow: auto;
    }
  `,
})
export class SdAiChatText {
  readonly markdown = input.required<string>();
  readonly citations = input<readonly number[]>([]);
  readonly copyLabel = input.required<string>();
  readonly copyCode = output<string>();
  protected readonly blocks = computed(() => markdownBlocks(this.markdown()));
  protected readonly citationBlock = computed(() => {
    const blocks = this.blocks();
    for (let i = blocks.length - 1; i >= 0; i--) if (blocks[i].kind !== 'code') return i;
    return blocks.length - 1;
  });
}
