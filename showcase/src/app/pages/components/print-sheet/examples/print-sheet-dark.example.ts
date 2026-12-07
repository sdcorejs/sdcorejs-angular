import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SdPrintSheet } from '@sdcorejs/angular/components/print-sheet';
import { PrintSheetDemoClosedComponent, PrintSheetDemoStage } from './print-sheet-demo.stage';

@Component({
  selector: 'app-print-sheet-dark-example',
  standalone: true,
  imports: [SdPrintSheet, PrintSheetDemoClosedComponent],
  templateUrl: './print-sheet-dark.example.html',
  styleUrl: './print-sheet-example.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrintSheetDarkExampleComponent {
  protected readonly stage = inject(PrintSheetDemoStage);
  protected readonly checks = ['Niêm phong còn nguyên', 'Đủ 24 kiện theo phiếu xuất', 'Không có kiện móp, ướt'];

  constructor() {
    this.stage.join('dark');
  }
}
