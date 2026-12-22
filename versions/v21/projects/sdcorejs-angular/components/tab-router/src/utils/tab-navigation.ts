import { NavigationExtras } from '@angular/router';
import { SdTabRouterTab } from '../models';

/** Restore the same view from the tab bar, its menu or a neighboring tab. */
export const tabNavigationExtras = ({ queryParams, fragment }: SdTabRouterTab): NavigationExtras => ({
  queryParams,
  ...(fragment != null ? { fragment } : {}),
  state: { switchTab: true },
});
