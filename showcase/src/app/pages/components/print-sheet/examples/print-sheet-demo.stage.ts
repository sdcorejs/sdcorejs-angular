import { ChangeDetectionStrategy, Component, DestroyRef, Injectable, inject, input, output, signal } from '@angular/core';
import { SdButton } from '@sdcorejs/angular/components/button';

/**
 * Showcase only. A page prints with one `sd-print-sheet` at a time, and the docs keep several examples alive at
 * once, so the examples share this stage: the first example that opens holds the sheet, the others show a button
 * that moves the sheet to them.
 */
@Injectable({ providedIn: 'root' })
export class PrintSheetDemoStage {
  readonly #open = signal<string | null>(null);
  readonly #waiting: string[] = [];

  /** Id of the example that shows its sheet. */
  readonly open = this.#open.asReadonly();

  /** Joins the stage for the lifetime of the calling component; the first one in opens. */
  join(id: string, destroyRef = inject(DestroyRef)): void {
    if (!this.#waiting.includes(id)) this.#waiting.push(id);
    if (this.#open() === null) this.#open.set(id);
    destroyRef.onDestroy(() => this.#leave(id));
  }

  show(id: string): void {
    this.#open.set(id);
  }

  #leave(id: string): void {
    const index = this.#waiting.indexOf(id);
    if (index >= 0) this.#waiting.splice(index, 1);
    if (this.#open() === id) this.#open.set(this.#waiting[0] ?? null);
  }
}

/** What an example shows while another example holds the sheet. */
@Component({
  selector: 'app-print-sheet-demo-closed',
  standalone: true,
  imports: [SdButton],
  template: `
    <p>Mỗi trang chỉ có một khung in hoạt động. Khung in đang mở ở ví dụ khác.</p>
    <sd-button type="outline" prefixIcon="print" title="Mở khung in ở đây" [autoId]="autoId()" (click)="opened.emit()" />
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
      padding: 16px;
      border: 1px dashed var(--sd-border);
      border-radius: 8px;
      color: var(--sd-text-secondary);
    }
    p {
      margin: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrintSheetDemoClosedComponent {
  readonly autoId = input<string>();
  readonly opened = output<void>();
}
