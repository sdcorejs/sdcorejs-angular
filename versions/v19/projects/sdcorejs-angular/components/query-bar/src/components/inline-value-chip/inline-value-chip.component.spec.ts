import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { I18nService } from '@sdcorejs/angular/i18n';

import { SdQueryInlineValueChip } from './inline-value-chip.component';
import { SdQueryField } from '../../query-bar.model';

const stringField = { key: 'name', label: 'Name', type: 'string' } as SdQueryField;
const numberField = { key: 'salary', label: 'Salary', type: 'number' } as SdQueryField;

describe('SdQueryInlineValueChip', () => {
  let fixture: ComponentFixture<SdQueryInlineValueChip>;
  let component: SdQueryInlineValueChip;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SdQueryInlineValueChip, NoopAnimationsModule],
    }).compileComponents();
    // why: I18nService lưu ngôn ngữ vào localStorage; spec khác chuyển sang 'en' trước đó (thứ tự ngẫu nhiên) làm các ca
    // vi-VN (dấu chấm phân nhóm) đỏ — ghim 'vi' như các spec query bar khác.
    TestBed.inject(I18nService).setLanguage('vi', { reload: false });
    fixture = TestBed.createComponent(SdQueryInlineValueChip);
    component = fixture.componentInstance;
  });

  function setup(field: SdQueryField, value: unknown = null, operator = 'CONTAIN'): void {
    fixture.componentRef.setInput('field', field);
    fixture.componentRef.setInput('operator', operator);
    fixture.componentRef.setInput('value', value);
    fixture.detectChanges();
  }

  it('creates', () => {
    setup(stringField);
    expect(component).toBeTruthy();
  });

  // Handoff sd-operator A2: the operator inside the seamless chip is a read-only xs glyph with a name.
  it('shows the operator as a read-only xs glyph', () => {
    fixture.componentRef.setInput('showOperator', true);
    setup(stringField, 'abc');
    const op = fixture.nativeElement.querySelector('sd-operator') as HTMLElement;
    expect(op).not.toBeNull();
    expect(op.querySelector('button')).toBeNull();
    const glyph = op.querySelector('[role="img"]')!;
    expect(glyph.getAttribute('aria-label')).toBeTruthy();
    expect(glyph.querySelector('svg')!.getAttribute('width')).toBe('14');
  });

  describe('state', () => {
    it('is pending when empty and not focused', () => {
      setup(stringField, null);
      expect(component.state()).toBe('pending');
    });

    it('is active when it has a value and not focused', () => {
      setup(stringField, 'abc');
      expect(component.state()).toBe('active');
    });

    it('is focus while focused', () => {
      setup(stringField, 'abc');
      component.onFocus();
      expect(component.state()).toBe('focus');
    });

    it('is error after a bad number commit', () => {
      setup(numberField, null, 'EQUAL');
      component.draft.set('abc');
      component.commitSingle();
      expect(component.state()).toBe('error');
    });
  });

  describe('draft seeding (format)', () => {
    it('formats a number value with vi-VN grouping', () => {
      setup(numberField, 25000000, 'EQUAL');
      expect(component.draft()).toBe((25000000).toLocaleString('vi-VN'));
    });

    it('shows a string value verbatim', () => {
      setup(stringField, 'Nguyễn');
      expect(component.draft()).toBe('Nguyễn');
    });

    it('seeds from/to drafts for a BETWEEN range', () => {
      setup(numberField, { from: 10, to: 50 }, 'BETWEEN');
      expect(component.draftFrom()).toBe((10).toLocaleString('vi-VN'));
      expect(component.draftTo()).toBe((50).toLocaleString('vi-VN'));
    });
  });

  describe('commit', () => {
    it('emits the trimmed string on single commit', () => {
      setup(stringField, null);
      const spy = jasmine.createSpy('valueChange');
      component.valueChange.subscribe(spy);
      component.draft.set('  hello ');
      component.commitSingle();
      expect(spy).toHaveBeenCalledWith('hello');
      expect(component.hasError()).toBe(false);
    });

    it('parses a vi-VN number (strips dot separators) on commit', () => {
      setup(numberField, null, 'EQUAL');
      const spy = jasmine.createSpy('valueChange');
      component.valueChange.subscribe(spy);
      component.draft.set('25.000.000');
      component.commitSingle();
      expect(spy).toHaveBeenCalledWith(25000000);
    });

    it('does NOT emit and flags error on a non-numeric number commit', () => {
      setup(numberField, null, 'EQUAL');
      const spy = jasmine.createSpy('valueChange');
      component.valueChange.subscribe(spy);
      component.draft.set('abc');
      component.commitSingle();
      expect(spy).not.toHaveBeenCalled();
      expect(component.hasError()).toBe(true);
    });

    it('emits null for an emptied number field', () => {
      setup(numberField, 5, 'EQUAL');
      const spy = jasmine.createSpy('valueChange');
      component.valueChange.subscribe(spy);
      component.draft.set('');
      component.commitSingle();
      expect(spy).toHaveBeenCalledWith(null);
    });

    it('emits { from, to } on a BETWEEN range commit', () => {
      setup(numberField, null, 'BETWEEN');
      const spy = jasmine.createSpy('valueChange');
      component.valueChange.subscribe(spy);
      component.draftFrom.set('10');
      component.draftTo.set('50');
      component.commitRange();
      expect(spy).toHaveBeenCalledWith({ from: 10, to: 50 });
    });
  });

  // The chip used to accept whole numbers only: 12.5 was 125 in Vietnamese and an error in English, with no way to filter by it.
  describe('decimals', () => {
    let i18n: I18nService;

    beforeEach(() => (i18n = TestBed.inject(I18nService)));

    afterEach(() => i18n.setLanguage('vi', { reload: false }));

    function commit(text: string): unknown[] {
      const emitted: unknown[] = [];
      const subscription = component.valueChange.subscribe(value => emitted.push(value));
      component.draft.set(text);
      component.commitSingle();
      subscription.unsubscribe();
      return emitted;
    }

    for (const [language, text, value] of [
      ['vi', '12,5', 12.5],
      ['vi', '12.5', 12.5],
      ['vi', '-0.125', -0.125],
      ['vi', '1.234', 1234],
      ['vi', '1.234,5', 1234.5],
      ['vi', '1,234.5', 1234.5],
      ['en', '12.5', 12.5],
      ['en', '12,5', 12.5],
      ['en', '1,234', 1234],
      ['en', '1.234,5', 1234.5],
    ] as const) {
      it(`reads ${text} as ${value} in ${language}`, () => {
        i18n.setLanguage(language, { reload: false });
        setup(numberField, null, 'EQUAL');
        expect(commit(text)).toEqual([value]);
        expect(component.hasError()).toBeFalse();
      });
    }

    for (const text of ['1.2.3', '1,2,3', '12abc', '1e3', '-']) {
      it(`flags ${text} instead of reading another number`, () => {
        setup(numberField, null, 'EQUAL');
        expect(commit(text)).toEqual([]);
        expect(component.hasError()).toBeTrue();
      });
    }

    it('keeps every decimal when a value is only looked at', () => {
      setup(numberField, 0.12345, 'EQUAL');
      expect(component.draft()).toBe('0,12345');
      expect(commit(component.draft())).toEqual([0.12345]);
    });

    it('shows a decimal stored as text as the same number', () => {
      setup(numberField, '12.5', 'EQUAL');
      expect(component.draft()).toBe('12,5');
    });

    it('reads both ends of a range', () => {
      setup(numberField, null, 'BETWEEN');
      const emitted: unknown[] = [];
      component.valueChange.subscribe(value => emitted.push(value));
      component.draftFrom.set('0.5');
      component.draftTo.set('1,5');
      component.commitRange();
      expect(emitted).toEqual([{ from: 0.5, to: 1.5 }]);
    });
  });

  describe('no-data operators', () => {
    it('hides the input segment for NULL / NOT_NULL', () => {
      setup(stringField, null, 'NULL');
      fixture.detectChanges();
      expect(component.isNoData()).toBe(true);
      expect(fixture.nativeElement.querySelector('.c-seamless__input')).toBeNull();
    });
  });

  describe('remove', () => {
    it('emits remove on × click', () => {
      setup(stringField, 'abc');
      const spy = jasmine.createSpy('remove');
      component.remove.subscribe(spy);
      const x = fixture.nativeElement.querySelector('.c-seamless__x') as HTMLButtonElement;
      x.click();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    // axe trên showcase (PR #143): nút × đọc "Remove filter" bằng tiếng Anh ở mọi ngôn ngữ và không nói bộ lọc nào.
    it('QB-B-09 names the remove button after the field, in the current language', () => {
      setup(stringField, 'abc');
      const x = fixture.nativeElement.querySelector('.c-seamless__x') as HTMLButtonElement;
      expect(x.getAttribute('aria-label')).toBe('Xoá bộ lọc Name');

      const i18n = TestBed.inject(I18nService);
      i18n.setLanguage('en', { reload: false });
      fixture.detectChanges();
      expect(x.getAttribute('aria-label')).toBe('Remove Name filter');
      i18n.setLanguage('vi', { reload: false });
    });
  });

  describe('revert (Esc)', () => {
    it('restores the draft from the committed value without emitting', () => {
      setup(stringField, 'kept');
      const spy = jasmine.createSpy('valueChange');
      component.valueChange.subscribe(spy);
      component.draft.set('typed-but-cancelled');
      component.revertAndBlur({ blur: () => {} });
      expect(component.draft()).toBe('kept');
      expect(spy).not.toHaveBeenCalled();
      expect(component.focused()).toBe(false);
    });
  });

  // why: bug "khoảng cách giữa label và value lớn / không đồng đều" do gap
  // bị cộng dồn (label padding-right + input padding-left = 8px) so với gap
  // nội bộ 4px. Fix: chỉ 1 nguồn khoảng cách (input padding-left = 4px).
  // Spec đo distance giữa `:` separator và input đầu tiên, assert ≤ 6px
  // (4px gap + tolerance), không double-padded.
  describe('label ↔ value spacing', () => {
    it('puts a single 4px gap between the ":" separator and the input (no double-padding)', () => {
      setup(stringField, 'abc');
      fixture.detectChanges();
      const sep = fixture.nativeElement.querySelector('.c-seamless__sep') as HTMLElement;
      const input = fixture.nativeElement.querySelector('sd-inline-text') as HTMLElement;
      expect(sep).not.toBeNull();
      expect(input).not.toBeNull();
      const gap = input.getBoundingClientRect().left - sep.getBoundingClientRect().right;
      // why: 4px gap from input padding-left + small font sub-pixel tolerance
      expect(gap).toBeGreaterThanOrEqual(2);
      expect(gap).toBeLessThanOrEqual(6);
    });
  });

  describe('i18n placeholders', () => {
    let i18n: I18nService;

    beforeEach(() => {
      i18n = TestBed.inject(I18nService);
      i18n.setLanguage('vi', { reload: false });
    });

    afterEach(() => {
      i18n.setLanguage('vi', { reload: false });
    });

    it('uses distinct catalogue keys for the number and string placeholder styles', () => {
      setup(numberField, null);
      expect(component.ph()).toBe('giá trị');

      setup(stringField, null);
      expect(component.ph()).toBe('nhập…');
    });

    it('translates the BETWEEN from/to placeholders per field type', () => {
      setup(numberField, null, 'BETWEEN');
      expect(component.phFrom()).toBe('Từ');
      expect(component.phTo()).toBe('Đến');

      setup(stringField, null, 'BETWEEN');
      expect(component.phFrom()).toBe('từ…');
      expect(component.phTo()).toBe('đến…');
    });

    it('follows a language switch', () => {
      setup(numberField, null, 'BETWEEN');
      i18n.setLanguage('en', { reload: false });
      expect(component.ph()).toBe('value');
      expect(component.phFrom()).toBe('From');
      expect(component.phTo()).toBe('To');
    });
  });

  describe('edge paths', () => {
    it('a click on the pill focuses the first input; a click on the input or the × does not move focus', () => {
      setup(stringField, 'abc');
      const host = fixture.nativeElement as HTMLElement;
      const input = host.querySelector('input')!;
      const outside = document.createElement('button');
      document.body.appendChild(outside);
      try {
        outside.focus();
        (host.querySelector('.c-seamless') as HTMLElement).click();
        expect(document.activeElement).toBe(input);

        outside.focus();
        input.click();
        expect(document.activeElement).toBe(outside);
        spyOn(component.remove, 'emit');
        host.querySelector<HTMLElement>('.c-seamless__x')!.click();
        expect(document.activeElement).toBe(outside);
        expect(component.remove.emit).toHaveBeenCalled();
      } finally {
        outside.remove();
      }
    });

    it('flags an error and emits nothing when one end of a number range is not a number', () => {
      setup(numberField, { from: 1, to: 2 }, 'BETWEEN');
      const emitted: unknown[] = [];
      component.valueChange.subscribe(value => emitted.push(value));
      component.draftTo.set('abc');
      component.commitRange();
      expect(component.state()).toBe('error');
      expect(emitted).toEqual([]);
    });

    it('formats a number stored as text with the locale grouping', () => {
      setup(numberField, '1234567', 'EQUAL');
      expect(component.draft()).toBe((1234567).toLocaleString('vi-VN'));
      setup(numberField, 'x1', 'EQUAL');
      expect(component.draft()).withContext('not a number: shown as is').toBe('x1');
    });
  });
});
