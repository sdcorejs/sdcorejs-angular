import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { SdViewTabs, type SdViewTab, type SdViewTabStore } from '@sdcorejs/angular/components/view-tabs';
import type { DemoOrder } from './view-tabs-demo.data';

const view = (
  id: string,
  label: string,
  scope: SdViewTab<DemoOrder>['scope'],
  extra: Partial<SdViewTab<DemoOrder>> = {}
): SdViewTab<DemoOrder> => ({
  id,
  label,
  query: { filters: [{ field: 'status', operator: 'EQUAL', data: id }] },
  scope,
  ...extra,
});

/** A custom store kept in memory: the contract an application implements against its own backend. */
function memoryStore(initial: readonly SdViewTab<DemoOrder>[]): SdViewTabStore<DemoOrder> {
  let views = [...initial];
  return {
    list: async () => views,
    save: async (_key, saved) => {
      views = views.some(item => item.id === saved.id) ? views.map(item => (item.id === saved.id ? saved : item)) : [...views, saved];
      return saved;
    },
    remove: async (_key, id) => {
      views = views.filter(item => item.id !== id);
    },
  };
}

@Component({
  selector: 'app-view-tabs-pill-example',
  standalone: true,
  imports: [SdViewTabs],
  templateUrl: './view-tabs-pill.example.html',
  styleUrl: './view-tabs-example.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ViewTabsPillExampleComponent {
  readonly views: readonly SdViewTab<DemoOrder>[] = [
    view('inbound', 'Nhập kho', 'system', { default: true }),
    view('outbound', 'Xuất kho', 'system'),
    view('audit', 'Kiểm kê', 'system', { disabled: true, disabledReason: 'Chỉ trưởng ca được mở kiểm kê' }),
    view('transfer', 'Chuyển kho', 'system'),
  ];
  readonly store = memoryStore([view('night', 'Ca đêm', 'personal'), view('dock', 'Cửa nhận hàng 3', 'shared', { shareScopeId: 'team' })]);
  readonly counts = { inbound: 12, outbound: 7, audit: 0, transfer: 3, night: 4, dock: 9 };
  readonly selectedId = signal<string | null>('night');
}
