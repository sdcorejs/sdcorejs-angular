import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { SdButton } from '@sdcorejs/angular/components/button';
import { SdPrintLabelDirective, SdPrintSheet } from '@sdcorejs/angular/components/print-sheet';
import { PrintSheetDemoClosedComponent, PrintSheetDemoStage } from './print-sheet-demo.stage';

interface Sku {
  readonly code: string;
  readonly name: string;
  readonly bin: string;
}

const NAMES = [
  'Thùng carton 40×30',
  'Băng keo trong 5 cm',
  'Màng PE quấn pallet',
  'Túi khí chèn hàng',
  'Dây đai nhựa',
  'Nhãn cảnh báo dễ vỡ',
];

/** Sample stock items of one shelf. */
function skus(count: number): Sku[] {
  return Array.from({ length: count }, (_, index) => ({
    code: `SKU-${String(1001 + index)}`,
    name: NAMES[index % NAMES.length],
    bin: `Kệ ${String.fromCharCode(65 + (index % 6))}-${String(Math.floor(index / 6) + 1).padStart(2, '0')}`,
  }));
}

@Component({
  selector: 'app-print-sheet-sheet-of-labels-example',
  standalone: true,
  imports: [SdPrintSheet, SdPrintLabelDirective, SdButton, PrintSheetDemoClosedComponent],
  templateUrl: './print-sheet-sheet-of-labels.example.html',
  styleUrl: './print-sheet-example.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrintSheetSheetOfLabelsExampleComponent {
  protected readonly stage = inject(PrintSheetDemoStage);
  protected readonly count = signal(30);
  protected readonly items = computed(() => skus(this.count()));
  /** The first 5 cells of the sheet were used before. */
  protected readonly startAt = signal(5);
  protected readonly copies = signal(1);

  constructor() {
    this.stage.join('sheet');
  }
}
