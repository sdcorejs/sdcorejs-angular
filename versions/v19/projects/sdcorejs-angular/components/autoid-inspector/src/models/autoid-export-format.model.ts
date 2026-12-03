import type { AutoidElement, AutoidRegion } from './autoid-element.model';

export interface AutoidExportMeta {
  pageUrl: string;
  pageTitle: string;
  timestamp: string;
  url: string;
  pathname: string;
  search: string;
  queryParams: Record<string, string>;
  params?: Record<string, string>;
}

export type AutoidExportFormat = 'md' | 'json' | 'csv';

export interface AutoidStep {
  id: string;
  label: string;
  tabName?: string;
  meta: AutoidExportMeta;
  regions: AutoidRegion[];
  elements: AutoidElement[];
}

export interface AutoidBundle {
  steps: AutoidStep[];
  requirement?: string;
  generatedAt: string;
  origin: string;
}
