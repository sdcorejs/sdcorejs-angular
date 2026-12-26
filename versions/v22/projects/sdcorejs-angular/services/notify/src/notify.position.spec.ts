import { ApplicationRef, createEnvironmentInjector, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SD_VIEWPORT, SdViewport, SdViewportService } from '@sdcorejs/angular/services/viewport';

import { ISdNotifyConfiguration, SD_NOTIFY_CONFIGURATION, SdNotifyPosition } from './notify.configuration';
import { SdNotifyService } from './notify.service';

describe('SdNotifyService position', () => {
  let injector: EnvironmentInjector | undefined;
  let noAnimation: HTMLStyleElement;

  beforeEach(() => {
    // The enter animation moves the toast in from outside the screen; measure the resting place.
    noAnimation = document.createElement('style');
    noAnimation.textContent = 'toast { animation: none !important; }';
    document.head.append(noAnimation);
  });

  afterEach(() => {
    injector?.destroy();
    injector = undefined;
    noAnimation.remove();
  });

  // The width the breakpoints see. The Karma window keeps its size, so positions are still measured against it.
  const viewportOf = (innerWidth: number) => {
    const listeners = new Set<() => void>();
    const viewport = {
      innerWidth,
      addEventListener: (_: 'resize', listener: () => void) => void listeners.add(listener),
      removeEventListener: (_: 'resize', listener: () => void) => void listeners.delete(listener),
    };
    const resize = (value: number) => {
      viewport.innerWidth = value;
      listeners.forEach(listener => listener());
      TestBed.inject(ApplicationRef).tick();
    };
    return { viewport: viewport as SdViewport, resize };
  };

  const show = (configuration?: ISdNotifyConfiguration, viewport: SdViewport = viewportOf(1440).viewport) => {
    injector = createEnvironmentInjector(
      [
        SdNotifyService,
        SdViewportService,
        { provide: SD_VIEWPORT, useValue: viewport },
        ...(configuration ? [{ provide: SD_NOTIFY_CONFIGURATION, useValue: configuration }] : []),
      ],
      TestBed.inject(EnvironmentInjector)
    );
    const service = injector.get(SdNotifyService);
    service.success('Cũ');
    service.success('Mới');
    TestBed.inject(ApplicationRef).tick();
    const containers = document.querySelectorAll('toast-container');
    const container = containers[containers.length - 1];
    expect(container.querySelector('toast')!.textContent).toContain('Mới');
    const [newest, oldest] = Array.from(container.querySelectorAll('toast')).map(toast => toast.getBoundingClientRect());
    return { container, box: container.querySelector('.toast-container')! as HTMLElement, newest, oldest };
  };
  const width = () => document.documentElement.clientWidth;

  it('stays 20px from the top right corner without a configuration', () => {
    const { box, newest, oldest } = show();
    const style = getComputedStyle(box);
    expect(style.position).toBe('fixed');
    expect(style.top).toBe('20px');
    expect(style.right).toBe('20px');
    expect(newest.top).toBe(20);
    expect(newest.right).toBeCloseTo(width() - 20, 0);
    expect(oldest.top - newest.bottom).toBeCloseTo(12, 1);
  });

  it('lets the offset alone move the toasts under a header', () => {
    const { newest } = show({ offset: { block: '72px' } });
    expect(newest.top).toBe(72);
    expect(newest.right).toBeCloseTo(width() - 20, 0);
  });

  it('accepts a zero offset without a unit', () => {
    const { newest } = show({ position: 'bottom-left', offset: { block: '0', inline: '0' } });
    expect(newest.bottom).toBeCloseTo(window.innerHeight, 0);
    expect(newest.left).toBe(0);
  });

  const positions: SdNotifyPosition[] = ['top-right', 'top-left', 'top-center', 'bottom-right', 'bottom-left', 'bottom-center'];
  positions.forEach(position => {
    it(`puts the toasts at ${position}, the newest nearest the edge`, () => {
      const { newest, oldest } = show({ position, offset: { block: '30px', inline: '10px' } });
      if (position.startsWith('top')) {
        expect(newest.top).toBe(30);
        expect(oldest.top - newest.bottom).toBeCloseTo(12, 1);
      } else {
        expect(newest.bottom).toBeCloseTo(window.innerHeight - 30, 0);
        expect(newest.top - oldest.bottom).toBeCloseTo(12, 1);
      }
      if (position.endsWith('left')) expect(newest.left).toBe(10);
      if (position.endsWith('right')) expect(newest.right).toBeCloseTo(width() - 10, 0);
      if (position.endsWith('center')) expect((newest.left + newest.right) / 2).toBeCloseTo(width() / 2, 0);
      expect(newest.left).toBeGreaterThanOrEqual(0);
      expect(newest.right).toBeLessThanOrEqual(width());
    });
  });

  describe('on a phone', () => {
    const configuration: ISdNotifyConfiguration = {
      offset: { block: '120px', inline: '20px' },
      mobile: { offset: { block: '4px', inline: '8px' } },
    };

    it('uses the offset of `mobile`, and the common one from tablet up', () => {
      const phone = viewportOf(390);
      const { box } = show(configuration, phone.viewport);
      const style = getComputedStyle(box);
      expect([style.top, style.right]).toEqual(['4px', '8px']);

      phone.resize(768);
      expect([style.top, style.right]).toEqual(['120px', '20px']);

      phone.resize(767);
      expect([style.top, style.right]).toEqual(['4px', '8px']);
    });

    it('takes every value `mobile` leaves out from the common ones', () => {
      const { box } = show(
        { position: 'top-left', offset: { block: '72px', inline: '12px' }, mobile: { offset: { block: '4px' } } },
        viewportOf(390).viewport
      );
      const style = getComputedStyle(box);
      expect([style.top, style.left]).toEqual(['4px', '12px']);
    });

    it('can move the toasts to another edge and keep the common offset', () => {
      const { newest } = show({ offset: { block: '30px' }, mobile: { position: 'bottom-center' } }, viewportOf(390).viewport);
      expect(newest.bottom).toBeCloseTo(window.innerHeight - 30, 0);
      expect((newest.left + newest.right) / 2).toBeCloseTo(width() / 2, 0);
    });

    it('keeps the common place without `mobile`', () => {
      const { newest } = show({ offset: { block: '72px' } }, viewportOf(390).viewport);
      expect(newest.top).toBe(72);
    });
  });

  it('keeps both live regions whatever the position', () => {
    const { container } = show({ position: 'bottom-left' });
    expect(container.querySelector('[role="status"][aria-live="polite"]')).not.toBeNull();
    expect(container.querySelector('[role="alert"][aria-live="assertive"]')).not.toBeNull();
  });
});
