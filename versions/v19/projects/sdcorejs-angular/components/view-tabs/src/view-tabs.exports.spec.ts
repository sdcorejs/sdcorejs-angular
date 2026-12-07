import {
  SdViewTabStoreError,
  SdViewTabs,
  sdLocalViewStore,
  sdViewQueryEquals,
  sdViewsFromSavedFilters,
  type SdViewTab,
  type SdViewTabCount,
  type SdViewTabCountFn,
  type SdViewTabLocalStoreOption,
  type SdViewTabScope,
  type SdViewTabShareScope,
  type SdViewTabStorage,
  type SdViewTabStore,
  type SdViewTabStoreErrorCode,
  type SdViewTabStoreErrorEvent,
  type SdViewTabsAppearance,
  type SdViewTabsDensity,
} from '@sdcorejs/angular/components/view-tabs';
import * as entry from '@sdcorejs/angular/components/view-tabs';
import { i18nParityProblems } from '../../../testing/schedule-testing';

describe('sd-view-tabs entry point', () => {
  it('[VTB-U-01] exports the component, the stores, the helpers and the types', () => {
    expect(SdViewTabs).toBeDefined();
    expect(typeof sdLocalViewStore).toBe('function');
    expect(typeof sdViewsFromSavedFilters).toBe('function');
    expect(typeof sdViewQueryEquals).toBe('function');
    expect(new SdViewTabStoreError('unknown')).toBeInstanceOf(Error);

    // Type-only exports: these lines compile only when the types are exported.
    const scope: SdViewTabScope = 'shared';
    const view: SdViewTab<{ status: string }> = { id: 'a', label: 'A', query: { filters: [] }, scope };
    const count: SdViewTabCount = 'loading';
    const countFn: SdViewTabCountFn = async () => 1;
    const share: SdViewTabShareScope = { id: 'team', label: 'Team' };
    const store: SdViewTabStore = sdLocalViewStore();
    const storage: SdViewTabStorage | null = null;
    const option: SdViewTabLocalStoreOption = { storage: () => storage };
    const code: SdViewTabStoreErrorCode = 'name-taken';
    const event: SdViewTabStoreErrorEvent = { action: 'list', error: code };
    const appearance: SdViewTabsAppearance = 'pill';
    const density: SdViewTabsDensity = 'compact';
    expect([view.id, count, typeof countFn, share.id, typeof store.list, typeof option.storage, event.action, appearance, density]).toEqual(
      ['a', 'loading', 'function', 'team', 'function', 'function', 'list', 'pill', 'compact']
    );
  });

  it('keeps internals (ɵ) and the save dialog out of the public surface', () => {
    const names = Object.keys(entry);
    expect(names.filter(name => name.startsWith('ɵ'))).toEqual([]);
    expect(names.sort()).toEqual(['SdViewTabStoreError', 'SdViewTabs', 'sdLocalViewStore', 'sdViewQueryEquals', 'sdViewsFromSavedFilters']);
  });

  it('has every core.component.view-tabs key in vi, en, ja, ko and zh with the same placeholders', () => {
    expect(i18nParityProblems('core.component.view-tabs.')).toEqual([]);
  });
});
