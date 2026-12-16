import { TestBed } from '@angular/core/testing';
import { PatternMockApiState } from '../../mock-api/mock-api.state';
import { PATTERN_ORDER_SETTINGS_DEFAULTS, PatternSettingsStore } from './pattern-settings.store';

const KEY = 'sd-pattern.order.settings';

describe('PatternSettingsStore', () => {
  let setReadOverride: jasmine.Spy;

  const create = (): PatternSettingsStore => {
    setReadOverride = jasmine.createSpy('setReadOverride');
    TestBed.configureTestingModule({
      providers: [PatternSettingsStore, { provide: PatternMockApiState, useValue: { setReadOverride } }],
    });
    return TestBed.inject(PatternSettingsStore);
  };

  const pageUrl = location.href;
  const openWith = (cfg: unknown): void => history.replaceState(history.state, '', `?cfg=${encodeURIComponent(JSON.stringify(cfg))}`);

  afterEach(() => {
    sessionStorage.removeItem(KEY);
    history.replaceState(history.state, '', pageUrl);
  });

  it('starts from the defaults and leaves the list request of the mock API alone', () => {
    const store = create();
    expect(store.settings()).toEqual(PATTERN_ORDER_SETTINGS_DEFAULTS);
    expect(setReadOverride).toHaveBeenCalledOnceWith('orders', undefined);
  });

  it('reads the settings the tab kept, over the defaults', () => {
    sessionStorage.setItem(KEY, JSON.stringify({ tabs: true, records: 3 }));
    const store = create();
    expect(store.settings()).toEqual({ ...PATTERN_ORDER_SETTINGS_DEFAULTS, tabs: true, records: 3 });
    expect(setReadOverride).toHaveBeenCalledOnceWith('orders', { limit: 3, mode: 'normal' });
  });

  it('reads manualFilter: true kept by an older build as applyOn search and drops the options that no longer apply', () => {
    sessionStorage.setItem(KEY, JSON.stringify({ tabs: true, manualFilter: true, externalFilterCollapsed: true, externalFilterPerRow: 4 }));
    const store = create();
    expect(store.settings()).toEqual({ ...PATTERN_ORDER_SETTINGS_DEFAULTS, tabs: true, applyOn: 'search' });
  });

  it('reads manualFilter: false kept by an older build as the default applyOn commit', () => {
    sessionStorage.setItem(KEY, JSON.stringify({ manualFilter: false, externalFilterPerRow: 6 }));
    const store = create();
    expect(store.settings()).toEqual(PATTERN_ORDER_SETTINGS_DEFAULTS);
    expect(store.settings().applyOn).toBe('commit');
  });

  it('starts from the defaults when the kept value or the link is not an object', () => {
    for (const value of [null, 'search', 3, [{ tabs: true }]]) {
      TestBed.resetTestingModule();
      sessionStorage.setItem(KEY, JSON.stringify(value));
      openWith(value);
      expect(create().settings()).withContext(JSON.stringify(value)).toEqual(PATTERN_ORDER_SETTINGS_DEFAULTS);
    }
  });

  it('lets an old link override the applyOn the tab kept, in both directions, and prefers applyOn over manualFilter', () => {
    sessionStorage.setItem(KEY, JSON.stringify({ applyOn: 'search' }));
    openWith({ manualFilter: false, externalFilterPerRow: 4 });
    expect(create().settings()).toEqual({ ...PATTERN_ORDER_SETTINGS_DEFAULTS, applyOn: 'commit' });

    TestBed.resetTestingModule();
    sessionStorage.setItem(KEY, JSON.stringify({ applyOn: 'commit' }));
    openWith({ manualFilter: true });
    expect(create().settings().applyOn).toBe('search');

    TestBed.resetTestingModule();
    openWith({ manualFilter: true, applyOn: 'commit' });
    expect(create().settings().applyOn).toBe('commit');
  });

  it('keeps a change for the tab, forces the read state on the mock API and goes back to the defaults', () => {
    const store = create();
    store.set('read', 'error');
    store.set('externalFilter', true);
    store.set('applyOn', 'search');
    expect(setReadOverride).toHaveBeenCalledWith('orders', { limit: 128, mode: 'error' });
    expect(JSON.parse(sessionStorage.getItem(KEY)!)).toEqual(
      jasmine.objectContaining({ read: 'error', externalFilter: true, applyOn: 'search' })
    );

    store.reset();
    expect(store.settings()).toEqual(PATTERN_ORDER_SETTINGS_DEFAULTS);
    expect(sessionStorage.getItem(KEY)).toBeNull();
    expect(setReadOverride).toHaveBeenCalledWith('orders', undefined);
  });
});
