import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { SdButton } from '@sdcorejs/angular/components/button';
import { SdPrintLabelDirective, SdPrintSheet, type SdPrintSheetError } from '@sdcorejs/angular/components/print-sheet';
import { PrintSheetDemoClosedComponent, PrintSheetDemoStage } from './print-sheet-demo.stage';

interface Shelf {
  readonly code: string;
  readonly name: string;
}

const SHELVES: readonly Shelf[] = Array.from({ length: 12 }, (_, index) => ({
  // Items 4 and 9 carry a code with a letter: their labels fail.
  code: index === 3 || index === 8 ? `8930${index}X12` : `8930${String(1000 + index * 37).padStart(4, '0')}`,
  name: `Ô kệ A-${String(index + 1).padStart(2, '0')}`,
}));

/** Stands in for a barcode renderer: an 8-digit code, or `invalid` once. */
@Component({
  selector: 'app-print-sheet-code',
  standalone: true,
  template: `<div class="code">{{ code() }}</div>`,
  styles: `
    :host {
      display: flex;
      flex: 1;
    }
    .code {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 0.4mm dashed currentColor;
      font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
      font-size: 7pt;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrintSheetCodeComponent {
  readonly code = input.required<string>();
  readonly invalid = output<string>();

  constructor() {
    effect(() => {
      if (!/^\d{8}$/.test(this.code())) this.invalid.emit('mã không đủ 8 chữ số');
    });
  }
}

@Component({
  selector: 'app-print-sheet-states-example',
  standalone: true,
  imports: [SdPrintSheet, SdPrintLabelDirective, SdButton, PrintSheetCodeComponent, PrintSheetDemoClosedComponent],
  templateUrl: './print-sheet-states.example.html',
  styleUrl: './print-sheet-example.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrintSheetStatesExampleComponent {
  protected readonly stage = inject(PrintSheetDemoStage);
  protected readonly preparing = signal(false);
  protected readonly emptied = signal(false);
  protected readonly items = computed(() => (this.emptied() ? [] : SHELVES));
  protected readonly errors = signal<readonly SdPrintSheetError[]>([]);

  constructor() {
    this.stage.join('states');
  }

  protected onError(error: SdPrintSheetError): void {
    this.errors.update(list => [...list, error]);
  }
}
