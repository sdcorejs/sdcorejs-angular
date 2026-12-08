import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, EnvironmentProviders, PLATFORM_ID, Provider, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { LucideSearchX, LucideWifiOff } from '@lucide/angular';
import { I18N_MESSAGES, I18N_STORAGE_KEY, I18nService, SD_I18N_PRELOADED } from '@sdcorejs/angular/i18n';
import { SdIcon, provideSdIcon } from '@sdcorejs/angular/modules/icon';
import type { Language } from '@sdcorejs/utils/models';
import axe, { AxeResults, RunOptions } from 'axe-core';
import {
  SdDataState,
  SdDataStateKind,
  SdDataStatePresentationKind,
  SdDataStateTemplateContext,
  SdDataStateTemplateDirective,
} from './data-state.component';

// Spec of issue #185: the presentation-only `offline` and `not-found` states. The existing specs of this folder stay
// unchanged and keep covering loading / empty / error / forbidden / success.

const EXTRA_STATES = ['offline', 'not-found'] as const;
const DEFAULT_ICONS: Readonly<Record<(typeof EXTRA_STATES)[number], { material: string; lucide: string }>> = {
  offline: { material: 'wifi_off', lucide: 'wifi-off' },
  'not-found': { material: 'search_off', lucide: 'search-x' },
};
const LANGUAGES: readonly Language[] = ['vi', 'en', 'ja', 'ko', 'zh'];
const WCAG_21_AA_OPTIONS: RunOptions = { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } };
const THEME: Readonly<Record<string, string>> = {
  '--sd-text': 'rgb(26, 27, 31)',
  '--sd-text-secondary': 'rgb(68, 71, 79)',
  '--sd-surface-muted': 'rgb(231, 232, 237)',
  '--sd-warning-light': 'rgb(243, 233, 219)',
  '--sd-warning-dark': 'rgb(139, 83, 0)',
  '--sd-error': 'rgb(186, 26, 26)',
  '--sd-primary': 'rgb(42, 102, 244)',
};

function configure(providers: (Provider | EnvironmentProviders)[] = []): void {
  TestBed.configureTestingModule({
    imports: [SdDataState],
    providers: [{ provide: SD_I18N_PRELOADED, useValue: I18N_MESSAGES }, ...providers],
  });
}

function create(state: SdDataStatePresentationKind, inputs: Record<string, unknown> = {}): ComponentFixture<SdDataState> {
  const fixture = TestBed.createComponent(SdDataState);
  const host = fixture.nativeElement as HTMLElement;
  for (const [name, value] of Object.entries(THEME)) host.style.setProperty(name, value);
  fixture.componentRef.setInput('state', state);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  return fixture;
}

const section = (fixture: ComponentFixture<unknown>): HTMLElement => (fixture.nativeElement as HTMLElement).querySelector('section')!;
const text = (fixture: ComponentFixture<unknown>, part: 'title' | 'message'): string =>
  (fixture.nativeElement as HTMLElement).querySelector(`.sd-data-state__${part}`)?.textContent ?? '';
const onlineEvents = (spy: jasmine.Spy): unknown[][] => spy.calls.allArgs().filter(([type]) => type === 'online');
const goOnline = (): boolean => window.dispatchEvent(new Event('online'));

describe('SdDataState offline and not-found', () => {
  beforeEach(() => configure());
  afterEach(() => localStorage.removeItem(I18N_STORAGE_KEY));

  it('[DS-C-01] renders offline as an assertive alert with the wifi_off icon and no aria-busy', () => {
    const fixture = create('offline');
    const root = section(fixture);

    expect(root.getAttribute('data-state')).toBe('offline');
    expect(root.getAttribute('role')).toBe('alert');
    expect(root.getAttribute('aria-live')).toBe('assertive');
    expect(root.hasAttribute('aria-busy')).toBeFalse();
    expect(root.querySelector('mat-icon')?.textContent?.trim()).toBe('wifi_off');
    expect(root.textContent).not.toContain('core.component.data-state.');
  });

  it('[DS-C-02] renders not-found as an assertive alert with the search_off icon', () => {
    const fixture = create('not-found');
    const root = section(fixture);

    expect(root.getAttribute('data-state')).toBe('not-found');
    expect(root.getAttribute('role')).toBe('alert');
    expect(root.getAttribute('aria-live')).toBe('assertive');
    expect(root.hasAttribute('aria-busy')).toBeFalse();
    expect(root.querySelector('mat-icon')?.textContent?.trim()).toBe('search_off');
  });

  for (const language of LANGUAGES) {
    it(`[DS-C-03] shows the ${language} catalog text for both states`, () => {
      TestBed.inject(I18nService).setLanguage(language, { reload: false });
      for (const state of EXTRA_STATES) {
        const fixture = create(state);
        const catalog = I18N_MESSAGES[language];

        expect(text(fixture, 'title')).withContext(`${language} ${state}`).toBe(catalog[`core.component.data-state.${state}.title`]);
        expect(text(fixture, 'message')).withContext(`${language} ${state}`).toBe(catalog[`core.component.data-state.${state}.message`]);
        expect(section(fixture).textContent).not.toContain('core.component.data-state.');
        expect(text(fixture, 'title').trim()).not.toBe('');
        fixture.destroy();
      }
    });
  }

  it('uses the warning tile for offline and the neutral tile for not-found', () => {
    for (const state of EXTRA_STATES) {
      const fixture = create(state);
      const host = fixture.nativeElement as HTMLElement;
      const probe = host.appendChild(document.createElement('div'));
      probe.style.background =
        state === 'offline' ? 'color-mix(in srgb, var(--sd-warning-light) 40%, transparent)' : 'var(--sd-surface-muted)';
      probe.style.color = state === 'offline' ? 'var(--sd-warning-dark)' : 'var(--sd-text-secondary)';

      const symbol = host.querySelector('.sd-data-state__symbol')!;
      const icon = host.querySelector('sd-icon')!;
      expect(getComputedStyle(symbol).backgroundColor).withContext(state).toBe(getComputedStyle(probe).backgroundColor);
      expect(getComputedStyle(icon).color).withContext(state).toBe(getComputedStyle(probe).color);
      expect(getComputedStyle(icon).animationName).withContext(state).toBe('none');
      fixture.destroy();
    }
  });
});

describe('SdDataState offline and not-found with the Lucide font set', () => {
  beforeEach(() => configure([provideSdIcon({ defaultFontSet: 'lucide', lucideIcons: [LucideWifiOff, LucideSearchX] })]));

  it('[DS-C-03] resolves wifi-off and search-x', () => {
    for (const state of EXTRA_STATES) {
      const fixture = create(state);
      const icon = fixture.debugElement.query(By.directive(SdIcon)).componentInstance as SdIcon;

      expect(icon.resolvedName()).withContext(state).toBe(DEFAULT_ICONS[state].lucide);
      expect(section(fixture).querySelector('svg.sd-icon__svg path')).withContext(state).not.toBeNull();
      fixture.destroy();
    }
  });
});

describe('SdDataState offline auto-retry', () => {
  let addSpy: jasmine.Spy;
  let removeSpy: jasmine.Spy;

  beforeEach(() => {
    configure();
    addSpy = spyOn(window, 'addEventListener').and.callThrough();
    removeSpy = spyOn(window, 'removeEventListener').and.callThrough();
  });

  function offline(inputs: Record<string, unknown> = { retryable: true }): { fixture: ComponentFixture<SdDataState>; retry: jasmine.Spy } {
    const fixture = create('offline', inputs);
    const retry = jasmine.createSpy('sdRetry');
    fixture.componentInstance.sdRetry.subscribe(retry);
    return { fixture, retry };
  }

  it('[DS-C-04] emits sdRetry once for two online events', () => {
    const { fixture, retry } = offline();

    expect(onlineEvents(addSpy)).toHaveSize(1);
    goOnline();
    goOnline();

    expect(retry).toHaveBeenCalledOnceWith(undefined);
    fixture.destroy();
  });

  it('[DS-C-05] re-arms after the state leaves offline and comes back', () => {
    const { fixture, retry } = offline();
    goOnline();
    goOnline();

    fixture.componentRef.setInput('state', 'loading');
    fixture.detectChanges();
    goOnline();
    expect(retry).toHaveBeenCalledTimes(1);

    fixture.componentRef.setInput('state', 'offline');
    fixture.detectChanges();
    goOnline();
    goOnline();

    expect(retry).toHaveBeenCalledTimes(2);
    fixture.destroy();
  });

  it('[DS-C-06] does not listen without retryable, nor for not-found', () => {
    const plain = offline({});
    const notFound = create('not-found', { retryable: true });
    const notFoundRetry = jasmine.createSpy('not-found sdRetry');
    notFound.componentInstance.sdRetry.subscribe(notFoundRetry);

    goOnline();

    expect(onlineEvents(addSpy)).toEqual([]);
    expect(plain.retry).not.toHaveBeenCalled();
    expect(notFoundRetry).not.toHaveBeenCalled();
    expect(notFound.nativeElement.querySelector('sd-button[data-state-retry]')).not.toBeNull();
    plain.fixture.destroy();
    notFound.destroy();
  });

  it('[DS-C-07] removes the listener on destroy and ignores later online events', () => {
    const { fixture, retry } = offline();
    const [, listener] = onlineEvents(addSpy)[0];

    fixture.destroy();
    goOnline();

    expect(removeSpy).toHaveBeenCalledWith('online', listener);
    expect(retry).not.toHaveBeenCalled();
  });

  it('removes the listener when retryable turns off', () => {
    const { fixture, retry } = offline();
    const [, listener] = onlineEvents(addSpy)[0];

    fixture.componentRef.setInput('retryable', false);
    fixture.detectChanges();
    goOnline();

    expect(removeSpy).toHaveBeenCalledWith('online', listener);
    expect(retry).not.toHaveBeenCalled();
    fixture.destroy();
  });

  it('keeps the Retry button, whose clicks do not consume the automatic retry', () => {
    const { fixture, retry } = offline();
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('sd-button[data-state-retry] button')!;

    expect(button.type).toBe('button');
    button.click();
    expect(retry).toHaveBeenCalledTimes(1);
    goOnline();
    goOnline();

    expect(retry).toHaveBeenCalledTimes(2);
    fixture.destroy();
  });
});

describe('SdDataState offline auto-retry on the server', () => {
  it('does not register a listener outside the browser', () => {
    configure([{ provide: PLATFORM_ID, useValue: 'server' }]);
    const addSpy = spyOn(window, 'addEventListener').and.callThrough();
    const fixture = create('offline', { retryable: true });
    const retry = jasmine.createSpy('sdRetry');
    fixture.componentInstance.sdRetry.subscribe(retry);

    goOnline();

    expect(onlineEvents(addSpy)).toEqual([]);
    expect(retry).not.toHaveBeenCalled();
    fixture.destroy();
  });
});

describe('[DS-T-01] SdDataState types', () => {
  // Type contract: this block only has to compile; each `@ts-expect-error` proves a rejection.
  it('keeps SdDataStateKind and the template context closed while the input accepts the new states', () => {
    // @ts-expect-error `offline` is a presentation-only state, not a read state.
    const offline: SdDataStateKind = 'offline';
    // @ts-expect-error `not-found` is a presentation-only state, not a read state.
    const notFound: SdDataStateKind = 'not-found';
    // @ts-expect-error the custom template context keeps `SdDataStateKind`.
    const contextState: SdDataStateTemplateContext['state'] = 'offline';
    const labels: Record<SdDataStateKind, string> = { loading: 'L', empty: 'E', error: 'X', forbidden: 'F', success: 'S' };
    const read: SdDataStateKind = 'error';
    const presented: SdDataStatePresentationKind = read;
    const input: SdDataStatePresentationKind = 'not-found';

    expect(Object.keys(labels)).toHaveSize(5);
    const values: string[] = [offline, notFound, contextState, presented, input];
    expect(values).toEqual(['offline', 'not-found', 'offline', 'error', 'not-found']);
  });
});

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdDataState, SdDataStateTemplateDirective],
  template: `
    <sd-data-state [state]="state()" retryable>
      <ng-template sdDataStateTemplate let-current let-retry="retry">
        <button class="custom-state" type="button" (click)="retry()">Custom {{ current }}</button>
      </ng-template>
    </sd-data-state>
  `,
})
class TemplateHost {
  readonly state = signal<SdDataStatePresentationKind>('offline');
}

describe('[DS-C-08] SdDataState custom template with the new states', () => {
  it('keeps the default presentation for offline and not-found, and the custom template for error', () => {
    TestBed.configureTestingModule({ imports: [TemplateHost], providers: [{ provide: SD_I18N_PRELOADED, useValue: I18N_MESSAGES }] });
    const fixture = TestBed.createComponent(TemplateHost);
    const element = fixture.nativeElement as HTMLElement;

    for (const state of EXTRA_STATES) {
      fixture.componentInstance.state.set(state);
      fixture.detectChanges();
      expect(element.querySelector(`section[data-state="${state}"]`))
        .withContext(state)
        .not.toBeNull();
      expect(element.querySelector('.custom-state')).withContext(state).toBeNull();
    }

    fixture.componentInstance.state.set('error');
    fixture.detectChanges();
    expect(element.querySelector('section')).toBeNull();
    expect(element.querySelector('.custom-state')?.textContent).toContain('Custom error');
  });
});

describe('[DS-C-09] SdDataState layout options with the new states', () => {
  beforeEach(() => configure());

  for (const state of EXTRA_STATES) {
    it(`supports compact, fullPage, iconShape, hidden text, a custom icon and actionLabel for ${state}`, () => {
      const fixture = create(state, { compact: true, fullPage: true, actionLabel: 'Back to list' });
      const element = fixture.nativeElement as HTMLElement;
      const action = jasmine.createSpy('sdAction');
      fixture.componentInstance.sdAction.subscribe(action);

      expect(section(fixture).classList).toContain('sd-data-state--compact');
      expect(section(fixture).classList).toContain('sd-data-state--full-page');
      expect(parseFloat(getComputedStyle(section(fixture)).minHeight)).toBe(window.innerHeight);
      for (const shape of ['square', 'circle', 'none'] as const) {
        fixture.componentRef.setInput('iconShape', shape);
        fixture.detectChanges();
        expect(element.querySelector('.sd-data-state__symbol')?.getAttribute('data-icon-shape')).withContext(shape).toBe(shape);
      }
      expect(getComputedStyle(element.querySelector('.sd-data-state__symbol')!).backgroundColor).toBe('rgba(0, 0, 0, 0)');

      fixture.componentRef.setInput('title', '');
      fixture.componentRef.setInput('message', '');
      fixture.componentRef.setInput('icon', 'cloud_off');
      fixture.detectChanges();
      expect(text(fixture, 'title')).toBe('');
      expect(text(fixture, 'message')).toBe('');
      expect(getComputedStyle(element.querySelector('.sd-data-state__title')!).display).toBe('none');
      expect(element.querySelector('mat-icon')?.textContent?.trim()).toBe('cloud_off');

      const button = element.querySelector<HTMLButtonElement>('sd-button[data-state-action] button')!;
      expect(button.type).toBe('button');
      expect(button.textContent).toContain('Back to list');
      button.click();
      expect(action).toHaveBeenCalledOnceWith(undefined);

      fixture.componentRef.setInput('icon', '');
      fixture.detectChanges();
      expect(element.querySelector('.sd-data-state__symbol')).toBeNull();
      fixture.destroy();
    });
  }
});

describe('[DS-A-01] SdDataState offline and not-found accessibility', () => {
  beforeEach(() => configure());

  const summary = (violations: AxeResults['violations']): string =>
    violations.map(violation => `${violation.id}: ${violation.nodes.map(node => node.target.join(' ')).join(', ')}`).join('\n');

  for (const state of EXTRA_STATES) {
    for (const compact of [false, true]) {
      it(`has no WCAG 2.1 A/AA violations for ${state} (compact=${compact})`, async () => {
        const fixture = create(state, { compact, retryable: true, actionLabel: 'Back to list' });

        const results = await axe.run(section(fixture), WCAG_21_AA_OPTIONS);
        expect(results.violations).withContext(summary(results.violations)).toEqual([]);
        fixture.destroy();
      });
    }
  }
});
