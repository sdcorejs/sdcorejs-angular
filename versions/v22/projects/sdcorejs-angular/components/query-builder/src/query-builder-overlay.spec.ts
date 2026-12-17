import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { ApplicationRef, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { OverlayContainer } from '@angular/cdk/overlay';
import { LayoutTestTheme } from '../../../testing/layout-theme.spec';
import { SdQueryBuilder } from './query-builder.component';
import { SdQbGroup } from './query-builder.model';

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdQueryBuilder, LayoutTestTheme],
  template: `
    <sd-layout-test-theme />
    <div data-clip style="position: relative; overflow: hidden; height: 90px; width: 500px; margin: 80px 24px">
      <sd-query-builder [disabled]="disabled" />
    </div>
  `,
})
class ClippedBuilderHost {
  disabled = false;
}

describe('SdQueryBuilder icon buttons', () => {
  let fixture: ComponentFixture<ClippedBuilderHost>;
  let builder: SdQueryBuilder;
  let overlays: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ClippedBuilderHost, NoopAnimationsModule] });
    fixture = TestBed.createComponent(ClippedBuilderHost);
    fixture.detectChanges();
    builder = fixture.debugElement.query(By.directive(SdQueryBuilder)).componentInstance;
    overlays = TestBed.inject(OverlayContainer).getContainerElement();
  });

  const buttons = (selector: string): HTMLButtonElement[] => Array.from(fixture.nativeElement.querySelectorAll(`${selector} button`));
  const menus = (): HTMLElement[] => Array.from(overlays.querySelectorAll<HTMLElement>('[role="menu"]'));
  const actions = (): HTMLButtonElement[] => Array.from(menus()[0]?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []);

  function open(index = 0): HTMLButtonElement {
    const trigger = buttons('.qb-add')[index];
    trigger.focus();
    trigger.click();
    fixture.detectChanges();
    return trigger;
  }

  describe('add menu', () => {
    it('renders both actions outside the clipped container and keeps the lower action clickable', () => {
      // why: giữ chỗ cho menu phía dưới, không phụ thuộc vị trí host trong trang runner hoặc scroll từ spec trước.
      const clip = fixture.nativeElement.querySelector('[data-clip]') as HTMLElement;
      Object.assign(clip.style, { position: 'fixed', top: '80px', left: '24px', margin: '0' });
      open();
      expect(actions().length).toBe(2);
      const action = actions()[1];
      const lower = action.getBoundingClientRect();
      expect(lower.bottom).toBeGreaterThan(clip.getBoundingClientRect().bottom);
      expect(action.contains(document.elementFromPoint(lower.x + lower.width / 2, lower.y + lower.height / 2))).toBeTrue();
      action.click();
      fixture.detectChanges();
      expect(builder.tree().children[0].kind).toBe('group');
      expect(menus().length).toBe(0);
    });

    it('adds a condition to the group that owns the button', () => {
      builder.addGroup(builder.tree());
      fixture.detectChanges();
      open(1);
      actions()[0].click();
      fixture.detectChanges();
      expect((builder.tree().children[0] as SdQbGroup).children.length).toBe(2);
      expect(builder.tree().children.length).toBe(1);
    });

    it('is named by its tooltip', () => {
      const trigger = buttons('.qb-add')[0];
      expect(trigger.getAttribute('aria-label')).toBe(builder.addNodeLabel());
      expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    });

    it('closes on Escape without bubbling to the modal and restores focus to the trigger', () => {
      const trigger = open();
      expect(document.activeElement).toBe(actions()[0]);
      const escaped = jasmine.createSpy('document escape');
      document.addEventListener('keydown', escaped);
      try {
        actions()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        fixture.detectChanges();
        expect(menus().length).toBe(0);
        expect(document.activeElement).toBe(trigger);
        expect(escaped).not.toHaveBeenCalled();
      } finally {
        document.removeEventListener('keydown', escaped);
      }
    });

    it('closes when the builder is disabled or destroyed', () => {
      open();
      expect(menus().length).toBe(1);
      fixture.componentInstance.disabled = true;
      fixture.detectChanges();
      expect(menus().length).toBe(0);
      fixture.componentInstance.disabled = false;
      fixture.detectChanges();
      open();
      expect(menus().length).toBe(1);
      fixture.destroy();
      expect(menus().length).toBe(0);
    });
  });

  describe('focus after removing', () => {
    function remove(index: number): void {
      const button = buttons('.qb-remove')[index];
      button.focus();
      button.click();
      fixture.detectChanges();
      TestBed.inject(ApplicationRef).tick(); // chạy afterNextRender
    }

    it('moves to the remove button of the row that takes its place, then of the row before', () => {
      for (let i = 0; i < 3; i++) builder.addRule(builder.tree());
      fixture.detectChanges();
      const [, , third] = builder.tree().children;
      remove(1);
      expect(document.activeElement?.closest('[data-node-id]')?.getAttribute('data-node-id')).toBe(third.id);
      remove(1);
      expect(document.activeElement?.closest('[data-node-id]')?.getAttribute('data-node-id')).toBe(builder.tree().children[0].id);
    });

    it('moves to the remove button of a group, not of a condition inside it', () => {
      builder.addRule(builder.tree());
      builder.addGroup(builder.tree());
      fixture.detectChanges();
      const group = builder.tree().children[1];
      remove(0);
      expect(document.activeElement?.closest('[data-node-id]')?.getAttribute('data-node-id')).toBe(group.id);
    });

    it('moves to the add button when the group becomes empty', () => {
      builder.addRule(builder.tree());
      fixture.detectChanges();
      remove(0);
      expect(document.activeElement).toBe(buttons('.qb-add')[0]);
    });

    it('leaves focus alone when it is outside the builder', () => {
      builder.addRule(builder.tree());
      builder.addRule(builder.tree());
      fixture.detectChanges();
      (document.activeElement as HTMLElement | null)?.blur();
      builder.removeNode(builder.tree(), 0);
      fixture.detectChanges();
      TestBed.inject(ApplicationRef).tick();
      expect(document.activeElement).toBe(document.body);
    });
  });
});
