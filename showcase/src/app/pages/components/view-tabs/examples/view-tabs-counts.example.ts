import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { SdButton } from '@sdcorejs/angular/components/button';
import { SdViewTabs, type SdViewTab, type SdViewTabCountFn } from '@sdcorejs/angular/components/view-tabs';
import { wait } from './view-tabs-demo.data';

interface Shipment {
  stage: string;
}

const stage = (id: string, label: string): SdViewTab<Shipment> => ({
  id,
  label,
  query: { filters: [{ field: 'stage', operator: 'EQUAL', data: id }] },
  scope: 'system',
});

/** Fictional totals of the demo backend; "late" always fails to count. */
const TOTALS: Readonly<Record<string, number>> = { waiting: 18, stored: 1240, outbound: 125000 };

@Component({
  selector: 'app-view-tabs-counts-example',
  standalone: true,
  imports: [SdButton, SdViewTabs],
  templateUrl: './view-tabs-counts.example.html',
  styleUrl: './view-tabs-example.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ViewTabsCountsExampleComponent {
  readonly views: readonly SdViewTab<Shipment>[] = [
    { ...stage('waiting', 'Chờ lấy hàng'), default: true },
    stage('stored', 'Trong kho'),
    stage('outbound', 'Đã xuất kho'),
    stage('late', 'Giao trễ'),
  ];
  readonly selectedId = signal<string | null>('waiting');
  /** While true the demo backend never answers: every count stays "···". */
  readonly hold = signal(false);
  readonly viewTabs = viewChild.required<SdViewTabs<Shipment>>('viewTabs');

  readonly count: SdViewTabCountFn<Shipment> = async (view, signal) => {
    if (this.hold()) {
      await new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
    }
    await wait(500 + Object.keys(TOTALS).indexOf(view.id) * 300, signal);
    if (!(view.id in TOTALS)) throw new Error('count failed');
    return TOTALS[view.id];
  };

  toggleHold(): void {
    this.hold.update(value => !value);
    this.viewTabs().refreshCounts();
  }
}
