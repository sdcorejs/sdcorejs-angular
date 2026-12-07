import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SD_PAPERS, SdPrintSheet } from '@sdcorejs/angular/components/print-sheet';
import { PrintSheetDemoClosedComponent, PrintSheetDemoStage } from './print-sheet-demo.stage';

interface ReceiptLine {
  readonly name: string;
  readonly quantity: string;
  readonly amount: number;
}

@Component({
  selector: 'app-print-sheet-receipt-example',
  standalone: true,
  imports: [SdPrintSheet, PrintSheetDemoClosedComponent],
  templateUrl: './print-sheet-receipt.example.html',
  styleUrl: './print-sheet-example.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrintSheetReceiptExampleComponent {
  protected readonly stage = inject(PrintSheetDemoStage);
  protected readonly papers = [SD_PAPERS.A5, SD_PAPERS.A4];
  protected readonly lines: readonly ReceiptLine[] = [
    { name: 'Phí lưu kho pallet tháng 11', quantity: '120 pallet', amount: 18_000_000 },
    { name: 'Phí bốc xếp hàng nhập', quantity: '46 tấn', amount: 4_140_000 },
    { name: 'Phí dán nhãn và đóng gói lại', quantity: '1.250 kiện', amount: 2_500_000 },
  ];
  protected readonly total = this.lines.reduce((sum, line) => sum + line.amount, 0);

  constructor() {
    this.stage.join('receipt');
  }

  protected money(value: number): string {
    return `${value.toLocaleString('vi-VN')} đ`;
  }
}
