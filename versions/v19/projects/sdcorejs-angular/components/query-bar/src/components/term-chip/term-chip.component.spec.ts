import { ComponentFixture, TestBed } from '@angular/core/testing';
import { I18nService } from '@sdcorejs/angular/i18n';

import { SdQueryTermChip } from './term-chip.component';

describe('SdQueryTermChip', () => {
  let fixture: ComponentFixture<SdQueryTermChip>;
  let i18n: I18nService;

  const host = (): HTMLElement => fixture.nativeElement;
  const text = (): HTMLButtonElement => host().querySelector('.c-term-text')!;
  const remove = (): HTMLButtonElement => host().querySelector('.c-term-remove')!;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SdQueryTermChip] }).compileComponents();
    i18n = TestBed.inject(I18nService);
    i18n.setLanguage('vi', { reload: false });
    fixture = TestBed.createComponent(SdQueryTermChip);
    fixture.componentRef.setInput('term', 'laptop');
    fixture.detectChanges();
  });

  it('shows the term after a search icon; both buttons say what they do', () => {
    expect(text().textContent).toContain('laptop');
    expect(text().querySelector('sd-icon')).not.toBeNull();
    expect(text().getAttribute('aria-label')).toBe(i18n.t('core.component.query-bar.edit-term', { term: 'laptop' }));
    expect(remove().getAttribute('aria-label')).toBe(i18n.t('core.component.query-bar.search-clear'));
    expect(text().type).toBe('button');
    expect(remove().type).toBe('button');
  });

  it('emits edit from the text and remove from the ×, never both', () => {
    const events: string[] = [];
    fixture.componentInstance.edit.subscribe(() => events.push('edit'));
    fixture.componentInstance.remove.subscribe(() => events.push('remove'));
    text().click();
    remove().click();
    expect(events).toEqual(['edit', 'remove']);
  });

  it('cuts a long term and keeps all of it in the title', () => {
    const long = 'một từ khoá rất dài '.repeat(10).trim();
    fixture.componentRef.setInput('term', long);
    fixture.detectChanges();
    const label = host().querySelector<HTMLElement>('.c-term-label')!;
    expect(label.getBoundingClientRect().width).toBeLessThanOrEqual(240);
    expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
    expect(text().title).toBe(long);
  });

  it('is as high as the bar asks, 24px by default', () => {
    const chip = host().querySelector<HTMLElement>('.c-term')!;
    expect(chip.getBoundingClientRect().height).toBe(24);
    host().style.setProperty('--qb-chip-height', '28px');
    expect(chip.getBoundingClientRect().height).toBe(28);
  });

  it('marks the selected state and carries both data-autoid', () => {
    const chip = host().querySelector<HTMLElement>('.c-term')!;
    expect(chip.classList).not.toContain('c-term--selected');
    expect(text().hasAttribute('data-autoid')).toBeFalse();
    expect(remove().hasAttribute('data-autoid')).toBeFalse();
    fixture.componentRef.setInput('selected', true);
    fixture.componentRef.setInput('autoId', 'qb-term');
    fixture.detectChanges();
    expect(chip.classList).toContain('c-term--selected');
    expect(text().getAttribute('data-autoid')).toBe('qb-term');
    expect(remove().getAttribute('data-autoid')).toBe('qb-term-clear');
  });
});
