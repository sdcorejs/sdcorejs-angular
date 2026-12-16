import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { I18nService } from '@sdcorejs/angular/i18n';

import { SdQueryActionsBar } from './actions-bar.component';

describe('SdQueryActionsBar', () => {
  let fixture: ComponentFixture<SdQueryActionsBar>;
  let component: SdQueryActionsBar;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SdQueryActionsBar, NoopAnimationsModule],
    }).compileComponents();
    fixture = TestBed.createComponent(SdQueryActionsBar);
    component = fixture.componentInstance;
  });

  it('hides AND/OR toggle by default', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.c-logic-toggle')).toBeNull();
  });

  it('shows the AND/OR toggle when showLogicToggle + ≥2 filters', () => {
    fixture.componentRef.setInput('showLogicToggle', true);
    fixture.componentRef.setInput('filtersCount', 3);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.c-logic-toggle')).not.toBeNull();
  });

  it('clicking AND/OR segments sets the logic model', () => {
    fixture.componentRef.setInput('showLogicToggle', true);
    fixture.componentRef.setInput('filtersCount', 2);
    fixture.detectChanges();
    const buttons = fixture.nativeElement.querySelectorAll('.c-logic-segment') as NodeListOf<HTMLButtonElement>;
    buttons[1].click(); // OR
    expect(component.logic()).toBe('OR');
    buttons[0].click(); // AND
    expect(component.logic()).toBe('AND');
  });

  it('a click on the segment already chosen emits no logic change', () => {
    fixture.componentRef.setInput('showLogicToggle', true);
    fixture.componentRef.setInput('filtersCount', 2);
    fixture.detectChanges();
    const changes: string[] = [];
    component.logic.subscribe(value => changes.push(value));
    (fixture.nativeElement.querySelectorAll('.c-logic-segment') as NodeListOf<HTMLButtonElement>)[0].click();
    expect(changes).toEqual([]);
  });

  it('the clear button is hidden until clearable, keeps its place, and emits (clear)', () => {
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('.c-clear-all button') as HTMLButtonElement;
    expect(getComputedStyle(button).visibility).toBe('hidden');
    expect(button.getBoundingClientRect().width).toBeGreaterThan(0);
    fixture.componentRef.setInput('clearable', true);
    fixture.detectChanges();
    expect(getComputedStyle(button).visibility).toBe('visible');
    const spy = jasmine.createSpy('clear');
    component.clear.subscribe(spy);
    button.click();
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('search button is disabled until canSearch=true and emits on click', () => {
    fixture.detectChanges();
    const btn = fixture.nativeElement.querySelector('.c-search-trigger button') as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    fixture.componentRef.setInput('canSearch', true);
    fixture.detectChanges();
    expect(btn.disabled).toBe(false);
    const spy = jasmine.createSpy('search');
    component.search.subscribe(spy);
    btn.click();
    expect(spy).toHaveBeenCalled();
  });

  it('shows the saved-filters menu right after Search, only with showSavedFilters and a key', () => {
    const menu = () => fixture.nativeElement.querySelector('sd-query-saved-filters-menu') as HTMLElement | null;
    fixture.componentRef.setInput('showSavedFilters', true);
    fixture.detectChanges();
    expect(menu()).withContext('no key: nowhere to keep them').toBeNull();
    fixture.componentRef.setInput('savedFiltersKey', 'demo');
    fixture.detectChanges();
    expect(menu()!.previousElementSibling!.classList).toContain('c-search-trigger');
    expect(fixture.nativeElement.querySelector('.c-clear-all')).withContext('Clear is in the menu').toBeNull();
  });

  it('hides the divider when the toolbar shows nothing', () => {
    const visibility = () => getComputedStyle(fixture.nativeElement.querySelector('.c-bar-divider')).visibility;
    fixture.detectChanges();
    expect(visibility()).toBe('visible');
    fixture.componentRef.setInput('showSearchButton', false);
    fixture.detectChanges();
    expect(visibility()).toBe('hidden');
    fixture.componentRef.setInput('clearable', true);
    fixture.detectChanges();
    expect(visibility()).toBe('visible');
  });

  // why: standalone save-filter button đã bị xóa — footer "Lưu bộ lọc hiện tại"
  // sống trong panel của saved-filters-menu (1 zone: list + save).
  it('does NOT render a standalone .c-save-filter button (footer moved into the saved-filters panel)', () => {
    fixture.componentRef.setInput('showSavedFilters', true);
    fixture.componentRef.setInput('savedFiltersKey', 'demo');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.c-save-filter')).toBeNull();
  });

  describe('i18n labels', () => {
    let i18n: I18nService;

    beforeEach(() => {
      i18n = TestBed.inject(I18nService);
      i18n.setLanguage('vi', { reload: false });
    });

    afterEach(() => {
      i18n.setLanguage('vi', { reload: false });
    });

    it('names Clear and the pending dot in the chosen language', () => {
      expect([component.clearLabel(), component.pendingLabel()]).toEqual(['Bỏ lọc', 'Có thay đổi chưa áp dụng']);
      i18n.setLanguage('en', { reload: false });
      expect([component.clearLabel(), component.pendingLabel()]).toEqual(['Clear filters', 'Unapplied changes']);
    });

    it('translates the logic-group aria-label and the search tooltip', () => {
      expect(component.logicGroupLabel()).toBe('Toán tử logic');
      expect(component.searchLabel()).toBe('Tìm kiếm');

      i18n.setLanguage('en', { reload: false });
      expect(component.logicGroupLabel()).toBe('Logic operator');
      expect(component.searchLabel()).toBe('Search');
    });

    // axe trên showcase (PR #143): nút Tìm kiếm chỉ có icon và tooltip, nên tên đọc ra là chữ ligature "search".
    it('QB-B-10 names the icon-only search button with the search label, not its icon ligature', () => {
      fixture.detectChanges();
      const button = fixture.nativeElement.querySelector('.c-search-trigger button') as HTMLButtonElement;
      expect(button.getAttribute('aria-label')).toBe('Tìm kiếm');

      i18n.setLanguage('en', { reload: false });
      fixture.detectChanges();
      expect(button.getAttribute('aria-label')).toBe('Search');
    });

    it('puts the translated aria-label on the rendered AND/OR group', () => {
      fixture.componentRef.setInput('showLogicToggle', true);
      fixture.componentRef.setInput('filtersCount', 2);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.c-logic-toggle').getAttribute('aria-label')).toBe('Toán tử logic');
    });
  });

  describe('host options (table query bar)', () => {
    beforeEach(() => TestBed.inject(I18nService).setLanguage('vi', { reload: false }));

    it('hides the search button when showSearchButton is false', () => {
      fixture.componentRef.setInput('showSearchButton', false);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.c-search-trigger button')).toBeNull();
    });
  });
});
