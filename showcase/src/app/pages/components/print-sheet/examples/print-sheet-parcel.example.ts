import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { SdButton } from '@sdcorejs/angular/components/button';
import { SdPrintLabelDirective, SdPrintSheet } from '@sdcorejs/angular/components/print-sheet';
import { PrintSheetDemoClosedComponent, PrintSheetDemoStage } from './print-sheet-demo.stage';

interface Parcel {
  readonly code: string;
  readonly stop: string;
  readonly route: string;
  readonly weight: string;
  readonly position: string;
}

const STOPS = ['Điểm giao 14 · Cửa hàng số 3', 'Điểm giao 21 · Kho lẻ phía bắc', 'Điểm giao 08 · Siêu thị mẫu'];

/** Sample parcels of one shipment. */
function parcels(count: number): Parcel[] {
  return Array.from({ length: count }, (_, index) => ({
    code: `VD-2026-${String(index + 1).padStart(6, '0')}`,
    stop: STOPS[index % STOPS.length],
    route: `T-${String((index % 9) + 1).padStart(2, '0')}`,
    weight: `${(8 + ((index * 7) % 23) / 2).toLocaleString('vi-VN')} kg`,
    position: `${index + 1}/${count}`,
  }));
}

@Component({
  selector: 'app-print-sheet-parcel-example',
  standalone: true,
  imports: [SdPrintSheet, SdPrintLabelDirective, SdButton, PrintSheetDemoClosedComponent],
  templateUrl: './print-sheet-parcel.example.html',
  styleUrl: './print-sheet-example.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrintSheetParcelExampleComponent {
  protected readonly stage = inject(PrintSheetDemoStage);
  protected readonly count = signal(3);
  protected readonly items = computed(() => parcels(this.count()));

  constructor() {
    this.stage.join('parcel');
  }
}
