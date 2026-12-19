import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, DebugElement } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { By } from '@angular/platform-browser';
import { Color } from '@sdcorejs/utils/models';
import { resolveSdIconConfig, SD_ICON_CONFIGURATION, type SdIconShape } from '@sdcorejs/angular/modules/icon';
import { SdSection, type SdSectionAppearance, type SdSectionDividers } from './section.component';
import { SdSectionItem } from './section-item/section-item.component';

// ---------------------------------------------------------------------------
// Host helpers — SdSection
// ---------------------------------------------------------------------------

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdSection, SdSectionItem],
  template: `
    <sd-section
      [title]="title"
      [subTitle]="subTitle"
      [icon]="icon"
      [collapsible]="collapsible"
      [(collapsed)]="collapsed"
      [hideHeader]="hideHeader">
      <sd-section-item label="Name">John Doe</sd-section-item>
      <span class="extra-content">extra</span>
    </sd-section>
  `,
})
class HostComponent {
  title: string | null | undefined = 'Section Title';
  subTitle: string | null | undefined = undefined;
  icon: string | null | undefined = undefined;
  collapsible = false;
  collapsed = false;
  hideHeader = false;
}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdSection],
  template: `
    <sd-section title="Custom heading" [collapsible]="true" [(collapsed)]="collapsed">
      <span sdHeaderLeft class="custom-header-left">Custom heading</span>
      <button sdHeaderRight>Action</button>
      <p class="body-content">Body text</p>
      <button sdFooterLeft>Back</button>
      <button sdFooterRight>Save</button>
    </sd-section>
  `,
})
class HostWithSlotsComponent {
  collapsed = false;
}

// why: sd-section có thể nằm trong một host đặt tabindex="0" (như sd-table bọc external filter ở 3.14). Phần tử cha
// có tabindex không phải là action của header.
@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdSection],
  template: `
    <div tabindex="0" class="focusable-parent">
      <sd-section title="Bộ lọc" [collapsible]="true" [(collapsed)]="collapsed">
        <button sdHeaderRight>Xoá bộ lọc</button>
        <p class="body-content">Body text</p>
      </sd-section>
    </div>
  `,
})
class HostInFocusableParentComponent {
  collapsed = false;
}

// ---------------------------------------------------------------------------
// Host helper — SdSectionItem
// ---------------------------------------------------------------------------

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdSectionItem],
  template: `
    <sd-section-item [label]="label" [labelWidth]="labelWidth">
      <span class="value-content">{{ value }}</span>
    </sd-section-item>
  `,
})
class ItemHostComponent {
  label = 'Email';
  labelWidth: string | null | undefined = '150px';
  value = 'user@example.com';
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getSdSection(fixture: ComponentFixture<any>): SdSection {
  const de: DebugElement = fixture.debugElement.query(By.directive(SdSection));
  if (!de) throw new Error('SdSection not found in fixture');
  return de.componentInstance as SdSection;
}

function getSectionEl(fixture: ComponentFixture<any>): HTMLElement {
  return fixture.debugElement.query(By.directive(SdSection)).nativeElement as HTMLElement;
}

function getSdSectionItem(fixture: ComponentFixture<any>): SdSectionItem {
  const de: DebugElement = fixture.debugElement.query(By.directive(SdSectionItem));
  if (!de) throw new Error('SdSectionItem not found in fixture');
  return de.componentInstance as SdSectionItem;
}

// ---------------------------------------------------------------------------
// Suite: SdSection
// ---------------------------------------------------------------------------

describe('SdSection', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let component: SdSection;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent, NoopAnimationsModule],
    }).compileComponents();

    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
    component = getSdSection(fixture);
  });

  // -------------------------------------------------------------------------
  // Creation & rendering
  // -------------------------------------------------------------------------

  describe('creation & rendering', () => {
    it('creates the SdSection component', () => {
      expect(component).toBeTruthy();
    });

    it('renders the host element sd-section in the DOM', () => {
      const el = fixture.nativeElement.querySelector('sd-section');
      expect(el).not.toBeNull();
    });

    it('renders a child SdSectionItem inside the body', () => {
      const itemEl = getSectionEl(fixture).querySelector('sd-section-item');
      expect(itemEl).not.toBeNull();
    });

    it('projects default slot content into the body', () => {
      const el = getSectionEl(fixture);
      expect(el.textContent).toContain('extra');
    });
  });

  // -------------------------------------------------------------------------
  // Input: title
  // -------------------------------------------------------------------------

  describe('input: title', () => {
    it('renders title text in T16M div when title is set', () => {
      const el = getSectionEl(fixture);
      const titleDiv = el.querySelector('div.T16M') as HTMLElement;
      expect(titleDiv).not.toBeNull();
      expect(titleDiv.textContent?.trim()).toBe('Section Title');
    });

    it('does NOT render T16M div when title is null', () => {
      host.title = null;
      fixture.detectChanges();
      const el = getSectionEl(fixture);
      expect(el.querySelector('div.T16M')).toBeNull();
    });

    it('does NOT render T16M div when title is undefined', () => {
      host.title = undefined;
      fixture.detectChanges();
      const el = getSectionEl(fixture);
      expect(el.querySelector('div.T16M')).toBeNull();
    });
  });

  // -------------------------------------------------------------------------
  // Input: subTitle
  // -------------------------------------------------------------------------

  describe('input: subTitle', () => {
    it('renders subTitle in T12R div when set', () => {
      host.subTitle = 'Some subtitle';
      fixture.detectChanges();
      const el = getSectionEl(fixture);
      const subDiv = el.querySelector('div.T12R') as HTMLElement;
      expect(subDiv).not.toBeNull();
      expect(subDiv.textContent?.trim()).toBe('Some subtitle');
    });

    it('does NOT render T12R div when subTitle is not set', () => {
      host.subTitle = undefined;
      fixture.detectChanges();
      const el = getSectionEl(fixture);
      expect(el.querySelector('div.T12R')).toBeNull();
    });
  });

  // -------------------------------------------------------------------------
  // Input: collapsible + collapse behavior
  // -------------------------------------------------------------------------

  describe('input: collapsible + collapse behavior', () => {
    it('defaults collapsed to false', () => {
      expect(component.collapsed()).toBeFalse();
    });

    it('does NOT show chevron icon when collapsible is false', () => {
      const el = getSectionEl(fixture);
      const chevron = el.querySelector('mat-icon');
      expect(chevron).toBeNull();
    });

    it('shows chevron mat-icon when collapsible is true', () => {
      host.collapsible = true;
      fixture.detectChanges();
      const el = getSectionEl(fixture);
      const chevron = el.querySelector('mat-icon');
      expect(chevron).not.toBeNull();
    });

    it('toggleCollapse() sets collapsed to true when collapsible is true', () => {
      host.collapsible = true;
      fixture.detectChanges();
      component.toggleCollapse();
      fixture.detectChanges();
      expect(component.collapsed()).toBeTrue();
    });

    it('toggleCollapse() sets collapsed back to false on second call', () => {
      host.collapsible = true;
      fixture.detectChanges();
      component.toggleCollapse();
      fixture.detectChanges();
      component.toggleCollapse();
      fixture.detectChanges();
      expect(component.collapsed()).toBeFalse();
    });

    it('hides body content when collapsed is true', () => {
      host.collapsible = true;
      host.collapsed = true;
      fixture.detectChanges();
      const el = getSectionEl(fixture);
      // Body div is conditionally rendered — it should not contain projected content
      expect(el.querySelector('.extra-content')).toBeNull();
    });

    it('keeps the section frame when collapsed is true', () => {
      host.collapsible = true;
      host.collapsed = true;
      fixture.detectChanges();
      const frame = getSectionEl(fixture).querySelector('.sd-section') as HTMLElement;
      expect(frame.classList).toContain('c-shadow-section');
    });

    it('toggleCollapse() forces collapsed to false when collapsible is false but collapsed is true', () => {
      host.collapsed = true;
      fixture.detectChanges();
      component.toggleCollapse();
      fixture.detectChanges();
      expect(component.collapsed()).toBeFalse();
    });
  });

  // -------------------------------------------------------------------------
  // A11y — header từng là <div (click)> + aria-hidden="true"
  // -------------------------------------------------------------------------

  describe('accessibility: header', () => {
    const getHeader = () => getSectionEl(fixture).querySelector('.sd-section-header') as HTMLElement;
    const getTrigger = () => getSectionEl(fixture).querySelector('.sd-section-collapse-toggle') as HTMLButtonElement | null;

    it('header does not carry aria-hidden', () => {
      expect(getHeader().hasAttribute('aria-hidden')).toBe(false);
    });

    it('header stays non-interactive when the section is not collapsible', () => {
      const header = getHeader();
      expect(header.getAttribute('role')).toBeNull();
      expect(header.getAttribute('tabindex')).toBeNull();
      expect(header.getAttribute('aria-expanded')).toBeNull();
      expect(getTrigger()).toBeNull();
    });

    it('uses a named native button instead of making the whole header interactive', () => {
      host.collapsible = true;
      fixture.detectChanges();
      const header = getHeader();
      const trigger = getTrigger();

      expect(header.getAttribute('role')).toBeNull();
      expect(header.getAttribute('tabindex')).toBeNull();
      expect(trigger?.tagName).toBe('BUTTON');
      expect(trigger?.type).toBe('button');
      expect(trigger?.getAttribute('aria-label')?.trim()).toBeTruthy();
      expect(trigger?.getAttribute('aria-expanded')).toBe('true');
      expect(trigger?.getAttribute('aria-controls')).toBe(component.bodyId);
      expect(trigger?.querySelector('sd-icon')?.getAttribute('aria-hidden')).toBe('true');
    });

    it('aria-expanded follows the collapsed state and aria-controls points at the body', () => {
      host.collapsible = true;
      host.collapsed = true;
      fixture.detectChanges();
      expect(getTrigger()?.getAttribute('aria-expanded')).toBe('false');
      expect(getTrigger()?.getAttribute('aria-controls')).toBe(component.bodyId);

      host.collapsed = false;
      fixture.detectChanges();
      const body = getSectionEl(fixture).querySelector('.sd-section-body') as HTMLElement;
      expect(body.id).toBe(component.bodyId);
    });

    it('SEC-D-07 preserves a consumer-bound keyboard handler and leaves nested actions alone', () => {
      host.collapsible = true;
      fixture.detectChanges();
      const header = getHeader();
      header.addEventListener('keydown', component.onHeaderKeydown);
      const space = () => new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });

      expect(getTrigger()!.dispatchEvent(space())).toBeTrue();
      expect(component.collapsed()).toBeFalse();
      expect(header.dispatchEvent(space())).toBeFalse();
      expect(component.collapsed()).toBeTrue();
    });

    it('the native collapse button toggles the section exactly once', () => {
      host.collapsible = true;
      fixture.detectChanges();
      getTrigger()?.click();
      fixture.detectChanges();

      expect(component.collapsed()).toBeTrue();
      expect(
        getSectionEl(fixture).querySelector('[aria-hidden="true"] button, [aria-hidden="true"] a[href], [aria-hidden="true"] [tabindex]')
      ).toBeNull();
      expect(getSectionEl(fixture).querySelector('.extra-content')).toBeNull();
    });
  });

  // -------------------------------------------------------------------------
  // Input: hideHeader
  // -------------------------------------------------------------------------

  describe('input: hideHeader', () => {
    it('renders header by default (hideHeader=false)', () => {
      const el = getSectionEl(fixture);
      const header = el.querySelector('.sd-section-header') as HTMLElement;
      expect(header).not.toBeNull();
    });

    it('hides the header row when hideHeader is true', () => {
      host.hideHeader = true;
      fixture.detectChanges();
      const el = getSectionEl(fixture);
      const header = el.querySelector('.sd-section-header') as HTMLElement;
      expect(header).toBeNull();
    });

    it('still renders body when hideHeader is true (regardless of collapsed)', () => {
      host.hideHeader = true;
      host.collapsed = true;
      fixture.detectChanges();
      const el = getSectionEl(fixture);
      expect(el.textContent).toContain('extra');
    });
  });

  // -------------------------------------------------------------------------
  // Body/content padding
  // -------------------------------------------------------------------------

  describe('body/content padding', () => {
    it('renders the normalized body container', () => {
      const el = getSectionEl(fixture);
      const body = el.querySelector('.sd-section-body') as HTMLElement;
      expect(body).not.toBeNull();
    });

    it('does not apply legacy body padding classes', () => {
      const el = getSectionEl(fixture);
      const body = el.querySelector('.sd-section-body') as HTMLElement;
      expect(body.classList.contains('p-16')).toBeFalse();
      expect(body.classList.contains('c-no-padding-body')).toBeFalse();
    });
  });

  // -------------------------------------------------------------------------
  // Content projection: named slots
  // -------------------------------------------------------------------------

  describe('content projection: named slots', () => {
    let slotsFixture: ComponentFixture<HostWithSlotsComponent>;

    beforeEach(async () => {
      await TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [HostWithSlotsComponent, NoopAnimationsModule],
      }).compileComponents();

      slotsFixture = TestBed.createComponent(HostWithSlotsComponent);
      slotsFixture.detectChanges();
    });

    it('projects [sdHeaderLeft] slot content into the header left area', () => {
      const el = slotsFixture.debugElement.query(By.directive(SdSection)).nativeElement as HTMLElement;
      expect(el.querySelector('.sd-section-header-left .custom-header-left')?.textContent?.trim()).toBe('Custom heading');
    });

    it('projects [sdHeaderRight] slot content into the header right area', () => {
      const el = slotsFixture.debugElement.query(By.directive(SdSection)).nativeElement as HTMLElement;
      expect(el.querySelector('.sd-section-header-right button')?.textContent?.trim()).toBe('Action');
    });

    it('does not collapse when a projected header action is clicked', () => {
      const el = getSectionEl(slotsFixture);
      const projectedAction = el.querySelector('[sdHeaderRight]') as HTMLButtonElement;

      projectedAction.click();
      slotsFixture.detectChanges();

      expect(slotsFixture.componentInstance.collapsed).toBeFalse();
    });

    it('keeps header whitespace click collapse compatibility', () => {
      const header = getSectionEl(slotsFixture).querySelector('.sd-section-header') as HTMLElement;

      header.click();
      slotsFixture.detectChanges();

      expect(slotsFixture.componentInstance.collapsed).toBeTrue();
    });

    it('projects [sdFooterLeft] and [sdFooterRight] slots into the footer areas', () => {
      const el = slotsFixture.debugElement.query(By.directive(SdSection)).nativeElement as HTMLElement;
      expect(el.querySelector('.sd-section-footer-left button')?.textContent?.trim()).toBe('Back');
      expect(el.querySelector('.sd-section-footer-right button')?.textContent?.trim()).toBe('Save');
    });

    it('keeps right-only footer actions aligned to the end when the left slot is empty', () => {
      const styles = ((SdSection as any).ɵcmp.styles as string[]).join('\n');

      expect(styles).toContain('margin-left: auto');
    });

    it('projects default slot (body) content', () => {
      const el = slotsFixture.debugElement.query(By.directive(SdSection)).nativeElement as HTMLElement;
      expect(el.querySelector('p.body-content')).not.toBeNull();
    });
  });
});

// ---------------------------------------------------------------------------
// Suite: SdSectionItem
// ---------------------------------------------------------------------------

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdSection, SdSectionItem],
  template: `
    <sd-section [appearance]="appearance" [dividers]="dividers" [collapsed]="collapsed" [hideHeader]="hideHeader">
      <sd-section-item label="Name">Example</sd-section-item>
      <span sdFooterRight>Footer</span>
    </sd-section>
    <sd-section-item label="Standalone">Example</sd-section-item>
  `,
})
class AppearanceHost {
  appearance: SdSectionAppearance = 'elevated';
  dividers: SdSectionDividers = 'all';
  collapsed = false;
  hideHeader = false;
}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdSection],
  template: `
    <sd-section title="Parent" collapsible>
      <sd-section title="Child" appearance="flush" dividers="none" collapsible>Details</sd-section>
    </sd-section>
  `,
})
class NestedHost {}

describe('SdSection frame and dividers', () => {
  let fixture: ComponentFixture<AppearanceHost>;
  let host: AppearanceHost;
  const element = (selector: string): HTMLElement => fixture.nativeElement.querySelector(selector);
  const style = (selector: string) => getComputedStyle(element(selector));

  beforeEach(() => {
    fixture = TestBed.createComponent(AppearanceHost);
    host = fixture.componentInstance;
    fixture.nativeElement.style.setProperty('--sd-border', 'rgb(10, 20, 30)');
    fixture.detectChanges();
  });

  it('SEC-D-01 defaults to the existing elevated frame, spacing and both rules', () => {
    expect(style('.sd-section-header').padding).toBe('8px 16px');
    expect(style('.sd-section-body').borderTopWidth).toBe('1px');
    expect(style('.sd-section-footer').borderTopWidth).toBe('1px');
    const plain = TestBed.createComponent(SdSection);
    plain.detectChanges();
    const frame = plain.nativeElement.querySelector('.sd-section') as HTMLElement;
    expect(frame.dataset['appearance']).toBe('elevated');
    expect(frame.dataset['dividers']).toBe('all');
    expect(getComputedStyle(frame).boxShadow.match(/inset/g)?.length).toBe(4);
    expect(getComputedStyle(plain.nativeElement.querySelector('.sd-section-footer')).display).toBe('none');
  });

  it('SEC-D-02/06 toggles just the requested rules at runtime', () => {
    for (const mode of ['all', 'header', 'footer', 'none'] as const) {
      host.dividers = mode;
      fixture.detectChanges();
      expect(style('.sd-section-body').borderTopWidth).toBe(['all', 'header'].includes(mode) ? '1px' : '0px');
      expect(style('.sd-section-footer').borderTopWidth).toBe(['all', 'footer'].includes(mode) ? '1px' : '0px');
    }
  });

  it('SEC-D-03/04 respects the footer setting with a collapsed body or a hidden header', () => {
    host.dividers = 'footer';
    host.collapsed = true;
    fixture.detectChanges();
    expect(element('.sd-section-body')).toBeNull();
    expect(style('.sd-section-footer').borderTopWidth).toBe('1px');
    host.dividers = 'header';
    host.hideHeader = true;
    fixture.detectChanges();
    expect(element('.sd-section-header')).toBeNull();
    expect(style('.sd-section-body').borderTopWidth).toBe('0px');
    expect(style('.sd-section-footer').borderTopWidth).toBe('0px');
  });

  it('SEC-D-05/08 keeps flush spacing and inherits the local padding inside the host', () => {
    host.appearance = 'flush';
    fixture.detectChanges();
    expect(style('.sd-section').boxShadow).toBe('none');
    expect(style('.sd-section').borderRadius).toBe('0px');
    expect(style('.sd-section').backgroundColor).toBe('rgba(0, 0, 0, 0)');
    const parts = ['.sd-section-header', '.sd-section-footer', 'sd-section .c-item'];
    for (const part of parts) expect(style(part).padding).toBe('8px 16px');
    element('sd-section').style.setProperty('--sd-section-padding-inline', '0');
    for (const part of parts) expect(style(part).padding).toBe('8px 0px');
    expect(style('sd-section + sd-section-item .c-item').padding).toBe('8px 16px');
  });

  it('keeps the parent expanded when interacting with a flush child or the body', () => {
    const nested = TestBed.createComponent(NestedHost);
    nested.detectChanges();
    const parent = nested.nativeElement.querySelector('sd-section') as HTMLElement;
    const child = parent.querySelector('sd-section')!;
    (child.querySelector('.sd-section-body') as HTMLElement).click();
    (child.querySelector('.sd-section-header') as HTMLElement).click();
    nested.detectChanges();
    expect(child.querySelector('.sd-section-body')).toBeNull();
    expect(parent.querySelector('.sd-section-body')).not.toBeNull();
  });

  it('SEC-D-09 changes to one inset border without resizing', () => {
    const before = element('.sd-section').getBoundingClientRect();
    host.appearance = 'outlined';
    fixture.detectChanges();
    expect(style('.sd-section').boxShadow).toBe('rgb(10, 20, 30) 0px 0px 0px 1px inset');
    const after = element('.sd-section').getBoundingClientRect();
    expect([after.width, after.height]).toEqual([before.width, before.height]);
  });

  it('SEC-D-10/11 renders invalid runtime values with the default frame and rules', () => {
    const shadow = style('.sd-section').boxShadow;
    // @ts-expect-error Unsupported appearance from an untyped consumer.
    host.appearance = 'shadow';
    // @ts-expect-error Unsupported divider from an untyped consumer.
    host.dividers = 'top';
    fixture.detectChanges();
    expect(style('.sd-section').boxShadow).toBe(shadow);
    expect(style('.sd-section-body').borderTopWidth).toBe('1px');
    expect(style('.sd-section-footer').borderTopWidth).toBe('1px');
  });
});

describe('SdSection inside a focusable parent', () => {
  let parentFixture: ComponentFixture<HostInFocusableParentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostInFocusableParentComponent, NoopAnimationsModule],
    }).compileComponents();
    parentFixture = TestBed.createComponent(HostInFocusableParentComponent);
    parentFixture.detectChanges();
  });

  it('still collapses on a header whitespace click', () => {
    const header = parentFixture.nativeElement.querySelector('.sd-section-header') as HTMLElement;

    header.click();
    parentFixture.detectChanges();

    expect(parentFixture.componentInstance.collapsed).toBeTrue();
  });

  it('still collapses on a click on the title', () => {
    const title = parentFixture.nativeElement.querySelector('.sd-section-title') as HTMLElement;

    title.click();
    parentFixture.detectChanges();

    expect(parentFixture.componentInstance.collapsed).toBeTrue();
  });

  it('does not collapse when a projected header action is clicked', () => {
    (parentFixture.nativeElement.querySelector('[sdHeaderRight]') as HTMLButtonElement).click();
    parentFixture.detectChanges();

    expect(parentFixture.componentInstance.collapsed).toBeFalse();
  });
});

describe('SdSectionItem', () => {
  let fixture: ComponentFixture<ItemHostComponent>;
  let host: ItemHostComponent;
  let component: SdSectionItem;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ItemHostComponent, NoopAnimationsModule],
    }).compileComponents();

    fixture = TestBed.createComponent(ItemHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
    component = getSdSectionItem(fixture);
  });

  // -------------------------------------------------------------------------
  // Creation & rendering
  // -------------------------------------------------------------------------

  describe('creation & rendering', () => {
    it('creates the SdSectionItem component', () => {
      expect(component).toBeTruthy();
    });

    it('renders the c-item wrapper div', () => {
      const el = fixture.debugElement.query(By.directive(SdSectionItem)).nativeElement as HTMLElement;
      expect(el.querySelector('div.c-item')).not.toBeNull();
    });

    it('projects default slot content (value) into the right column', () => {
      const el = fixture.debugElement.query(By.directive(SdSectionItem)).nativeElement as HTMLElement;
      expect(el.querySelector('span.value-content')).not.toBeNull();
      expect(el.textContent).toContain('user@example.com');
    });
  });

  // -------------------------------------------------------------------------
  // Input: label
  // -------------------------------------------------------------------------

  describe('input: label', () => {
    it('renders the label text in T14R div', () => {
      const el = fixture.debugElement.query(By.directive(SdSectionItem)).nativeElement as HTMLElement;
      const labelDiv = el.querySelector('div.T14R') as HTMLElement;
      expect(labelDiv).not.toBeNull();
      expect(labelDiv.textContent?.trim()).toBe('Email');
    });

    it('updates label text when input changes', () => {
      host.label = 'Phone';
      fixture.detectChanges();
      const el = fixture.debugElement.query(By.directive(SdSectionItem)).nativeElement as HTMLElement;
      expect(el.querySelector('div.T14R')!.textContent?.trim()).toBe('Phone');
    });
  });

  // -------------------------------------------------------------------------
  // Input: labelWidth
  // -------------------------------------------------------------------------

  describe('input: labelWidth', () => {
    it('defaults labelWidth to 150px', () => {
      expect(component.labelWidth()).toBe('150px');
    });

    it('applies labelWidth as inline style on the label div', () => {
      host.labelWidth = '200px';
      fixture.detectChanges();
      const el = fixture.debugElement.query(By.directive(SdSectionItem)).nativeElement as HTMLElement;
      const labelDiv = el.querySelector('div.T14R') as HTMLElement;
      expect(labelDiv.style.width).toBe('200px');
    });

    it('coerces null labelWidth back to 150px', () => {
      host.labelWidth = null;
      fixture.detectChanges();
      expect(component.labelWidth()).toBe('150px');
    });

    it('coerces undefined labelWidth back to 150px', () => {
      host.labelWidth = undefined;
      fixture.detectChanges();
      expect(component.labelWidth()).toBe('150px');
    });
  });
});

// ---------------------------------------------------------------------------
// Suite: header icon shape
// ---------------------------------------------------------------------------

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdSection],
  template: `<sd-section title="Shape" icon="info" [iconColor]="iconColor" [iconShape]="iconShape"></sd-section>`,
})
class ShapeHostComponent {
  iconColor: Color = 'primary';
  iconShape: SdIconShape | null | undefined = undefined;
}

const SECTION_TONES: Color[] = ['primary', 'secondary', 'info', 'success', 'warning', 'error'];

function createShapeHost(defaultShape?: SdIconShape): ComponentFixture<ShapeHostComponent> {
  TestBed.configureTestingModule({
    imports: [ShapeHostComponent, NoopAnimationsModule],
    providers: defaultShape ? [{ provide: SD_ICON_CONFIGURATION, useValue: resolveSdIconConfig({ defaultShape }) }] : [],
  });
  const fixture = TestBed.createComponent(ShapeHostComponent);
  // why: the isolated test runner does not load the app-level theme, so give every tone a visible background.
  SECTION_TONES.forEach((tone, index) => fixture.nativeElement.style.setProperty(`--sd-${tone}-light`, `rgb(${10 + index}, 20, 30)`));
  fixture.detectChanges();
  return fixture;
}

function headerIcon(fixture: ComponentFixture<unknown>): HTMLElement {
  return (fixture.nativeElement as HTMLElement).querySelector('.sd-section-header-icon') as HTMLElement;
}

describe('SdSection header icon shape', () => {
  it('defaults to square without a provider', () => {
    const fixture = createShapeHost();
    expect(headerIcon(fixture).getAttribute('data-icon-shape')).toBe('square');
  });

  it('follows the app default', () => {
    const fixture = createShapeHost('circle');
    expect(headerIcon(fixture).getAttribute('data-icon-shape')).toBe('circle');
  });

  it('lets the instance input win over the app default', () => {
    const fixture = createShapeHost('circle');
    fixture.componentInstance.iconShape = 'none';
    fixture.detectChanges();
    expect(headerIcon(fixture).getAttribute('data-icon-shape')).toBe('none');
    fixture.componentInstance.iconShape = null;
    fixture.detectChanges();
    expect(headerIcon(fixture).getAttribute('data-icon-shape')).toBe('circle');
  });

  it('renders square with an 8px radius that the token can change', () => {
    const fixture = createShapeHost();
    const icon = headerIcon(fixture);
    expect(getComputedStyle(icon).borderTopLeftRadius).toBe('8px');
    expect(getComputedStyle(icon).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
    fixture.nativeElement.style.setProperty('--sd-icon-shape-radius', '4px');
    expect(getComputedStyle(icon).borderTopLeftRadius).toBe('4px');
  });

  it('renders circle like before and none without a background at the same size, for every tone', () => {
    const fixture = createShapeHost();
    const icon = headerIcon(fixture);
    for (const tone of SECTION_TONES) {
      fixture.componentInstance.iconColor = tone;
      fixture.componentInstance.iconShape = 'square';
      fixture.detectChanges();
      const square = getComputedStyle(icon);
      const squareBackground = square.backgroundColor;
      const squareSize = [square.width, square.height];

      fixture.componentInstance.iconShape = 'circle';
      fixture.detectChanges();
      expect(getComputedStyle(icon).borderTopLeftRadius).withContext(tone).toBe('50%');
      expect(getComputedStyle(icon).backgroundColor).withContext(tone).toBe(squareBackground);

      fixture.componentInstance.iconShape = 'none';
      fixture.detectChanges();
      expect(getComputedStyle(icon).backgroundColor).withContext(tone).toBe('rgba(0, 0, 0, 0)');
      expect([getComputedStyle(icon).width, getComputedStyle(icon).height])
        .withContext(tone)
        .toEqual(squareSize);
    }
  });
});
