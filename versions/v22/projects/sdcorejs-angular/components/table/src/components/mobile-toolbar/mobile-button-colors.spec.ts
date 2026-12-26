import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, ViewEncapsulation } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { SdTableMobileCardDataComponent } from '../mobile-cards/mobile-card-data.component';
import { SdTableMobileFilterChipsComponent } from './mobile-filter-chips.component';

const TOKENS = {
  '--sd-text': 'rgb(1, 1, 1)',
  '--sd-text-secondary': 'rgb(2, 2, 2)',
  '--sd-primary': 'rgb(3, 3, 3)',
  '--sd-primary-dark': 'rgb(4, 4, 4)',
  '--mat-sys-primary': 'rgb(0, 92, 187)',
};

// The compiled styles of a component, with the emulated attribute replaced by a class of the same specificity. Angular 22
// also marks every custom property with `%NS%`, which its renderer fills in.
const stylesOf = (component: unknown): string =>
  (component as { ɵcmp: { styles: string[] } }).ɵcmp.styles
    .join('\n')
    .replace(/\[_ng(?:host|content)-%COMP%\]/g, '.core')
    .replace(/%NS%/g, '');

// why: Material's button styles are added to the page with its first mat-button, after the styles of the component that
// holds that button. This host repeats that order: the Core styles come first in <head>, Material's rules come later.
@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [MatButtonModule, MatIconModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <button mat-button class="core sd-mobile-chip" id="idle">Idle</button>
    <button mat-button class="core sd-mobile-chip sd-mobile-chip--filter" id="filter">Filter</button>
    <button mat-button class="core sd-mobile-chip sd-mobile-chip--sort sd-mobile-chip--sorted" id="sorted">Sorted</button>
    <button mat-button class="core sd-mobile-chip sd-mobile-chip--field sd-mobile-chip--active" id="active">Active</button>
    <button mat-button class="core sd-mobile-data-more" id="more">More</button>
  `,
})
class ButtonsHost {}

// Material pads a text button with an icon by another rule, `.mat-mdc-button:has(mat-icon)`. The icon sits in a wrapper, as
// `sd-icon` renders it.
@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [MatButtonModule, MatIconModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <button mat-button class="core sd-mobile-chip sd-mobile-chip--filter" id="filter">
      <span><mat-icon [style]="icon">tune</mat-icon></span
      >Filter
    </button>
    <button mat-button class="core sd-mobile-chip sd-mobile-chip--sort" id="sort">
      <span><mat-icon [style]="icon">sort</mat-icon></span>
    </button>
    <button mat-button class="core sd-mobile-chip sd-mobile-chip--sort sd-mobile-chip--sorted" id="sorted">
      <span><mat-icon [style]="icon">sort</mat-icon></span
      >Sorted
    </button>
    <button mat-button class="core sd-mobile-chip sd-mobile-chip--field" id="field">
      Field<span><mat-icon [style]="icon">arrow_drop_down</mat-icon></span>
    </button>
    <button mat-button class="core sd-mobile-data-more" id="more">
      More<span><mat-icon [style]="icon">expand_more</mat-icon></span>
    </button>
  `,
})
class IconButtonsHost {
  readonly icon = 'display: block; width: 18px; height: 18px; overflow: hidden';
}

describe('Table mobile buttons: colours and spacing do not depend on the stylesheet order', () => {
  let coreStyles: HTMLStyleElement;

  beforeEach(() => {
    coreStyles = document.createElement('style');
    coreStyles.textContent = [SdTableMobileFilterChipsComponent, SdTableMobileCardDataComponent].map(stylesOf).join('\n');
    document.head.prepend(coreStyles);
    Object.entries(TOKENS).forEach(([name, value]) => document.documentElement.style.setProperty(name, value));
  });

  afterEach(() => {
    coreStyles.remove();
    Object.keys(TOKENS).forEach(name => document.documentElement.style.removeProperty(name));
  });

  it('takes the text and the state layer from Core tokens', () => {
    const fixture = TestBed.createComponent(ButtonsHost);
    fixture.detectChanges();
    const button = (id: string) => fixture.nativeElement.querySelector('#' + id) as HTMLElement;
    const color = (id: string) => getComputedStyle(button(id)).color;

    expect(color('idle')).toBe(TOKENS['--sd-text-secondary']);
    expect(color('filter')).toBe(TOKENS['--sd-text']);
    expect(color('sorted')).toBe(TOKENS['--sd-text']);
    expect(color('active')).toBe(TOKENS['--sd-primary-dark']);
    expect(color('more')).toBe(TOKENS['--sd-primary']);

    for (const id of ['idle', 'filter', 'sorted', 'active', 'more']) {
      const layer = button(id).querySelector('.mat-mdc-button-persistent-ripple')!;
      expect(getComputedStyle(layer, '::before').backgroundColor).withContext(id).toBe(TOKENS['--sd-primary']);
    }
  });

  it('keeps its own padding with an icon, and the sort icon in the middle of a 32px chip', () => {
    const fixture = TestBed.createComponent(IconButtonsHost);
    fixture.detectChanges();
    const button = (id: string) => fixture.nativeElement.querySelector('#' + id) as HTMLElement;
    const padding = (id: string) => {
      const style = getComputedStyle(button(id));
      return [style.paddingLeft, style.paddingRight];
    };

    expect(padding('filter')).toEqual(['8px', '8px']);
    expect(padding('sort')).toEqual(['0px', '0px']);
    expect(padding('sorted')).toEqual(['6px', '10px']);
    expect(padding('field')).toEqual(['12px', '4px']);
    expect(padding('more')).toEqual(['0px', '0px']);

    const chip = button('sort').getBoundingClientRect();
    const icon = button('sort').querySelector('mat-icon')!.getBoundingClientRect();
    expect(chip.width).toBe(32);
    expect((icon.left + icon.right) / 2).toBeCloseTo((chip.left + chip.right) / 2, 0);
  });
});
