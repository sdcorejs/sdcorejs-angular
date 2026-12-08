import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { SdViewTabs, type SdViewTab } from '@sdcorejs/angular/components/view-tabs';

interface Trip {
  route: string;
}

const ROUTES: readonly SdViewTab<Trip>[] = Array.from({ length: 50 }, (_, index) => {
  const id = `route-${String(index + 1).padStart(2, '0')}`;
  return {
    id,
    label: `Tuyến ${String(index + 1).padStart(2, '0')}`,
    query: { filters: [{ field: 'route', operator: 'EQUAL', data: id }] },
    scope: 'system',
  };
});

@Component({
  selector: 'app-view-tabs-many-example',
  standalone: true,
  imports: [SdViewTabs],
  templateUrl: './view-tabs-many.example.html',
  styleUrl: './view-tabs-example.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ViewTabsManyExampleComponent {
  readonly views = ROUTES;
  /** Counts the application already has: no count() call. */
  readonly counts = Object.fromEntries(ROUTES.map((route, index) => [route.id, (index * 37) % 140]));
  readonly selectedId = signal<string | null>('route-01');
}
