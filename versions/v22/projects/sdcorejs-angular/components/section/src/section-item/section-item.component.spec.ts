import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { SdSectionItem } from './section-item.component';

describe('SdSectionItem', () => {
  let fixture: ComponentFixture<SdSectionItem>;
  let component: SdSectionItem;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [SdSectionItem] });
    fixture = TestBed.createComponent(SdSectionItem);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('label', 'My Label');
    fixture.detectChanges();
  });

  describe('creation', () => {
    it('creates the component', () => {
      expect(component).toBeTruthy();
    });

    it('renders the .c-item wrapper', () => {
      const wrapper = fixture.nativeElement.querySelector('.c-item');
      expect(wrapper).not.toBeNull();
    });
  });

  describe('label() input', () => {
    it('renders the bound label text', () => {
      const label = fixture.nativeElement.querySelector('.c-item > div') as HTMLElement;
      expect(label.textContent?.trim()).toBe('My Label');
    });

    it('updates the rendered text when label changes', () => {
      fixture.componentRef.setInput('label', 'Updated');
      fixture.detectChanges();
      const label = fixture.nativeElement.querySelector('.c-item > div') as HTMLElement;
      expect(label.textContent?.trim()).toBe('Updated');
    });
  });

  describe('labelWidth() input + transform', () => {
    it('defaults to "150px"', () => {
      expect(component.labelWidth()).toBe('150px');
    });

    it('applies default width as inline style.width', () => {
      const label = fixture.nativeElement.querySelector('.c-item > div') as HTMLElement;
      expect(label.style.width).toBe('150px');
    });

    it('reflects an explicit width', () => {
      fixture.componentRef.setInput('labelWidth', '200px');
      fixture.detectChanges();
      expect(component.labelWidth()).toBe('200px');
      const label = fixture.nativeElement.querySelector('.c-item > div') as HTMLElement;
      expect(label.style.width).toBe('200px');
    });

    it('switches between a flexible label with an end-aligned value and a fixed-width label', () => {
      const host: HTMLElement = fixture.nativeElement;
      const label = host.querySelector<HTMLElement>('.c-item-label')!;
      const content = host.querySelector<HTMLElement>('.c-item-content')!;
      const value = content.appendChild(document.createElement('span'));
      value.textContent = '42';
      content.style.width = '120px';

      for (const width of ['auto', '200px', 'auto']) {
        fixture.componentRef.setInput('labelWidth', width);
        fixture.detectChanges();
        expect(host.classList.contains('sd-section-item--auto')).toBe(width === 'auto');
        expect(label.style.width).toBe(width === 'auto' ? '' : width);
        if (width === 'auto') {
          expect(getComputedStyle(label).flexGrow).toBe('1');
          expect(getComputedStyle(label).minWidth).toBe('0px');
          const bounds = content.getBoundingClientRect();
          const valueBounds = value.getBoundingClientRect();
          expect(valueBounds.width).toBeGreaterThan(0);
          expect(valueBounds.width).toBeLessThan(bounds.width);
          expect(valueBounds.right).toBe(bounds.right);
        }
      }
    });

    it('keeps the value inside a 360px row with a 400-character label', () => {
      const host: HTMLElement = fixture.nativeElement;
      host.style.width = '360px';
      fixture.componentRef.setInput('labelWidth', 'auto');
      fixture.componentRef.setInput('label', 'a'.repeat(400));
      fixture.detectChanges();
      const content = host.querySelector<HTMLElement>('.c-item-content')!;
      content.textContent = '1,250,000 ₫';
      const bounds = host.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(content);
      const value = range.getBoundingClientRect();
      expect(value.width).toBeGreaterThan(0);
      expect(value.left).toBeGreaterThan(host.querySelector('.c-item-label')!.getBoundingClientRect().right);
      expect(value.right).toBeLessThanOrEqual(bounds.right);
      expect(host.scrollWidth).toBe(host.clientWidth);
    });

    it('transform: falsy ("", null, undefined) falls back to "150px"', () => {
      fixture.componentRef.setInput('labelWidth', '');
      fixture.detectChanges();
      expect(component.labelWidth()).toBe('150px');

      fixture.componentRef.setInput('labelWidth', null);
      fixture.detectChanges();
      expect(component.labelWidth()).toBe('150px');

      fixture.componentRef.setInput('labelWidth', undefined);
      fixture.detectChanges();
      expect(component.labelWidth()).toBe('150px');
    });
  });

  describe('content projection', () => {
    @Component({
      changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
      standalone: true,
      imports: [SdSectionItem],
      template: `
        <sd-section-item [label]="'Email'" [labelWidth]="'120px'">
          <input class="proj" value="x@y.com" />
        </sd-section-item>
      `,
    })
    class Host {}

    it('projects child content into the value slot', () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [Host] });
      const hostFixture = TestBed.createComponent(Host);
      hostFixture.detectChanges();
      const input = hostFixture.debugElement.query(By.css('input.proj')).nativeElement as HTMLInputElement;
      expect(input).not.toBeNull();
      expect(input.value).toBe('x@y.com');
    });
  });

  describe('label-only left column', () => {
    it('keeps the c-item-label sd-view-label T14R classes, the width and the label text', () => {
      fixture.componentRef.setInput('labelWidth', '180px');
      fixture.detectChanges();
      const left = fixture.nativeElement.querySelector('.c-item > .c-item-label') as HTMLElement;
      expect(left.classList).toContain('T14R');
      expect(left.classList).toContain('sd-view-label');
      expect(left.style.width).toBe('180px');
      expect(left.textContent?.trim()).toBe('My Label');
    });
  });

  describe('[itemLeft] slot', () => {
    @Component({
      changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
      standalone: true,
      imports: [SdSectionItem],
      template: `
        <sd-section-item [label]="'Plain label'" [labelWidth]="'120px'">
          <span itemLeft class="T14M custom-left">General info</span>
          <input class="proj" value="value" />
        </sd-section-item>
      `,
    })
    class SlotWithLabelHost {}

    @Component({
      changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
      standalone: true,
      imports: [SdSectionItem],
      template: `
        <sd-section-item>
          <span itemLeft class="custom-left">Deal value</span>
        </sd-section-item>
      `,
    })
    class SlotOnlyHost {}

    const leftColumn = (hostFixture: ComponentFixture<unknown>): HTMLElement =>
      hostFixture.nativeElement.querySelector('.c-item > .c-item-label') as HTMLElement;

    it('renders projected [itemLeft] content in the left column instead of the label', () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [SlotWithLabelHost] });
      const hostFixture = TestBed.createComponent(SlotWithLabelHost);
      hostFixture.detectChanges();
      const left = leftColumn(hostFixture);
      const span = left.querySelector('span.custom-left') as HTMLElement;
      expect(span).not.toBeNull();
      expect(span.classList).toContain('T14M');
      expect(left.textContent?.trim()).toBe('General info');
      expect(left.textContent).not.toContain('Plain label');
      expect(left.style.width).toBe('120px');
    });

    it('keeps the value slot working alongside [itemLeft]', () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [SlotWithLabelHost] });
      const hostFixture = TestBed.createComponent(SlotWithLabelHost);
      hostFixture.detectChanges();
      const left = leftColumn(hostFixture);
      const content = hostFixture.nativeElement.querySelector('.c-item > .c-item-content') as HTMLElement;
      expect(left.querySelector('span.custom-left')).not.toBeNull();
      expect(left.querySelector('input.proj')).toBeNull();
      const input = content.querySelector('input.proj') as HTMLInputElement;
      expect(input).not.toBeNull();
      expect(input.value).toBe('value');
    });

    it('creates without label when only [itemLeft] is projected', () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [SlotOnlyHost] });
      const hostFixture = TestBed.createComponent(SlotOnlyHost);
      expect(() => hostFixture.detectChanges()).not.toThrow();
      const item = hostFixture.debugElement.query(By.directive(SdSectionItem)).componentInstance as SdSectionItem;
      expect(item.label()).toBe('');
      expect(leftColumn(hostFixture).textContent?.trim()).toBe('Deal value');
    });
  });

  describe('optional label', () => {
    it('defaults label() to an empty string when not set', () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [SdSectionItem] });
      const bare = TestBed.createComponent(SdSectionItem);
      expect(() => bare.detectChanges()).not.toThrow();
      expect(bare.componentInstance.label()).toBe('');
    });
  });
});
