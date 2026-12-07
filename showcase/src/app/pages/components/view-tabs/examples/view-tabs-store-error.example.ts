import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { SdButton } from '@sdcorejs/angular/components/button';
import { SdViewTabs, type SdViewTabStore, type SdViewTabStoreErrorEvent } from '@sdcorejs/angular/components/view-tabs';
import { ORDER_VIEWS, wait, type DemoOrder, type DemoQuery } from './view-tabs-demo.data';

/** A backend that is down: every call fails after a short delay. */
const offline: SdViewTabStore<DemoOrder> = {
  list: async (_key, signal) => {
    await wait(400, signal);
    throw new Error('503 Service Unavailable');
  },
  save: async () => {
    await wait(400);
    throw new Error('503 Service Unavailable');
  },
  remove: async () => {
    await wait(400);
    throw new Error('503 Service Unavailable');
  },
};

@Component({
  selector: 'app-view-tabs-store-error-example',
  standalone: true,
  imports: [SdButton, SdViewTabs],
  templateUrl: './view-tabs-store-error.example.html',
  styleUrl: './view-tabs-example.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ViewTabsStoreErrorExampleComponent {
  readonly views = ORDER_VIEWS.slice(0, 3);
  readonly store = offline;
  readonly selectedId = signal<string | null>('pending');
  /** The filters on screen differ from the open view, so "Save as new…" shows. */
  readonly current = signal<DemoQuery>({
    filters: [
      { field: 'status', operator: 'EQUAL', data: 'pending' },
      { field: 'carrier', operator: 'EQUAL', data: 'post' },
    ],
  });
  readonly log = signal<string[]>([]);

  onError(event: SdViewTabStoreErrorEvent): void {
    const message = event.error instanceof Error ? event.error.message : String(event.error);
    this.log.update(lines => [`sdStoreError · ${event.action} · ${message}`, ...lines].slice(0, 3));
  }
}
