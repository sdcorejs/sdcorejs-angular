import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Component, signal, TemplateRef, viewChild } from '@angular/core';
import { SdOperator, ɵSdOperatorChip } from '@sdcorejs/angular/components/operator';
import { ColumnFilterComponent } from './column-filter.component';
import { SdTableColumn } from '../../../models/table-column.model';

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  template: '<ng-template #tpl>@if (visible()) { <span class="custom-filter">custom</span> }</ng-template>',
})
class FilterDefHost {
  readonly visible = signal(true);
  readonly template = viewChild.required<TemplateRef<unknown>>('tpl');
}

describe('ColumnFilterComponent', () => {
  let fixture: ComponentFixture<ColumnFilterComponent>;
  let component: ColumnFilterComponent;

  function bootstrap(column: SdTableColumn, columnFilter: Record<string, any> = {}) {
    fixture = TestBed.createComponent(ColumnFilterComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('column', column);
    fixture.componentRef.setInput('columnFilter', columnFilter);
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ColumnFilterComponent] });
  });

  describe('onFilterChange', () => {
    it('emits filterChange', () => {
      bootstrap({ field: 'name', type: 'string', title: 'Name' } as SdTableColumn, { name: '' });
      const spy = jasmine.createSpy('filterChange');
      component.filterChange.subscribe(spy);

      component.onFilterChange();

      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('does NOT emit filterCommit', () => {
      bootstrap({ field: 'name', type: 'string' } as SdTableColumn, { name: '' });
      const spy = jasmine.createSpy('filterCommit');
      component.filterCommit.subscribe(spy);

      component.onFilterChange();

      expect(spy).not.toHaveBeenCalled();
    });

    it('calls column filter onChange once when committed value changed', () => {
      const onChange = jasmine.createSpy('onChange');
      const columnFilter = { name: '' };
      const column = { field: 'name', type: 'string', title: 'Name', filter: { onChange } } as SdTableColumn;
      bootstrap(column, columnFilter);

      columnFilter.name = 'abc';
      component.onFilterChange();

      expect(onChange).toHaveBeenCalledOnceWith('abc', column, columnFilter);
    });

    it('does not call column filter onChange when value did not change', () => {
      const onChange = jasmine.createSpy('onChange');
      bootstrap({ field: 'name', type: 'string', title: 'Name', filter: { onChange } } as SdTableColumn, { name: '' });

      component.onFilterChange();

      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('syncRevision', () => {
    it('treats a value the table restored, and reported itself, as already reported', () => {
      const onChange = jasmine.createSpy('onChange');
      const columnFilter: Record<string, unknown> = { name: '' };
      const column = { field: 'name', type: 'string', title: 'Name', filter: { onChange } } as SdTableColumn;
      bootstrap(column, columnFilter);

      columnFilter['name'] = 'saved';
      fixture.componentRef.setInput('syncRevision', 1);
      fixture.detectChanges();
      component.onFilterCommit();
      expect(onChange).not.toHaveBeenCalled();

      columnFilter['name'] = 'typed';
      component.onFilterCommit();
      expect(onChange).toHaveBeenCalledOnceWith('typed', column, columnFilter);
    });

    it('gives a split filter its { from, to } back after the table restored an empty value', () => {
      const columnFilter: Record<string, unknown> = { price: { from: 1, to: 2 } };
      bootstrap({ field: 'price', type: 'number', title: 'Price', filter: { type: 'split-number' } } as SdTableColumn, columnFilter);

      columnFilter['price'] = null;
      fixture.componentRef.setInput('syncRevision', 1);
      fixture.detectChanges();
      expect(columnFilter['price']).toEqual({ from: null, to: null });
    });
  });

  describe('onFilterCommit', () => {
    it('emits filterCommit', () => {
      bootstrap({ field: 'name', type: 'string' } as SdTableColumn, { name: '' });
      const spy = jasmine.createSpy('filterCommit');
      component.filterCommit.subscribe(spy);

      component.onFilterCommit();

      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('does NOT emit filterChange (blur không trigger reload)', () => {
      bootstrap({ field: 'name', type: 'string' } as SdTableColumn, { name: '' });
      const spy = jasmine.createSpy('filterChange');
      component.filterChange.subscribe(spy);

      component.onFilterCommit();

      expect(spy).not.toHaveBeenCalled();
    });

    it('calls column filter onChange on blur commit when input value changed', () => {
      const onChange = jasmine.createSpy('onChange');
      const columnFilter = { name: '' };
      const column = { field: 'name', type: 'string', title: 'Name', filter: { onChange } } as SdTableColumn;
      bootstrap(column, columnFilter);

      columnFilter.name = 'blurred';
      component.onFilterCommit();
      component.onFilterCommit();

      expect(onChange).toHaveBeenCalledOnceWith('blurred', column, columnFilter);
    });
  });

  describe('template binding', () => {
    const expectClearable = (selector: string) => {
      const controls = fixture.debugElement.queryAll(By.css(selector));
      expect(controls.length).withContext(`${selector} rendered`).toBeGreaterThan(0);
      for (const control of controls) {
        expect(control.componentInstance.clearable()).withContext(`${selector} opts into clear`).toBeTrue();
      }
    };

    it('opts string, number and date controls into clearable behavior', () => {
      bootstrap({ field: 'name', type: 'string' } as SdTableColumn, { name: 'A' });
      expectClearable('sd-input');

      bootstrap({ field: 'age', type: 'number' } as SdTableColumn, { age: 18 });
      expectClearable('sd-input-number');

      bootstrap({ field: 'createdAt', type: 'date', filter: { type: 'date' } } as SdTableColumn, {
        createdAt: new Date(2026, 0, 1),
      });
      expectClearable('sd-date');
    });

    it('opts every split number and split date control into clearable behavior', () => {
      bootstrap({ field: 'price', type: 'number', filter: { type: 'split-number' } } as SdTableColumn, {
        price: { from: 1, to: 2 },
      });
      expectClearable('sd-input-number');

      bootstrap({ field: 'createdAt', type: 'date', filter: { type: 'split-date' } } as SdTableColumn, {
        createdAt: { from: new Date(2026, 0, 1), to: new Date(2026, 0, 2) },
      });
      expectClearable('sd-date');
    });

    it('binds (keyupEnter) sd-input → onFilterChange', () => {
      bootstrap({ field: 'name', type: 'string' } as SdTableColumn, { name: '' });
      const filterChangeSpy = jasmine.createSpy('filterChange');
      const filterCommitSpy = jasmine.createSpy('filterCommit');
      component.filterChange.subscribe(filterChangeSpy);
      component.filterCommit.subscribe(filterCommitSpy);

      const debugInput = fixture.debugElement.query(By.css('sd-input'));
      expect(debugInput).withContext('sd-input rendered for type=string').toBeTruthy();

      debugInput.triggerEventHandler('keyupEnter', null);

      expect(filterChangeSpy).toHaveBeenCalledTimes(1);
      expect(filterCommitSpy).not.toHaveBeenCalled();
    });

    it('binds (sdBlur) sd-input → onFilterCommit (không trigger filterChange)', () => {
      bootstrap({ field: 'name', type: 'string' } as SdTableColumn, { name: '' });
      const filterChangeSpy = jasmine.createSpy('filterChange');
      const filterCommitSpy = jasmine.createSpy('filterCommit');
      component.filterChange.subscribe(filterChangeSpy);
      component.filterCommit.subscribe(filterCommitSpy);

      const debugInput = fixture.debugElement.query(By.css('sd-input'));
      debugInput.triggerEventHandler('sdBlur', null);

      expect(filterCommitSpy).toHaveBeenCalledTimes(1);
      expect(filterChangeSpy).not.toHaveBeenCalled();
    });

    it('binds (keyupEnter) sd-input-number → onFilterChange, (sdBlur) → onFilterCommit', () => {
      bootstrap({ field: 'age', type: 'number' } as SdTableColumn, { age: null });
      const filterChangeSpy = jasmine.createSpy('filterChange');
      const filterCommitSpy = jasmine.createSpy('filterCommit');
      component.filterChange.subscribe(filterChangeSpy);
      component.filterCommit.subscribe(filterCommitSpy);

      const debugInputNumber = fixture.debugElement.query(By.css('sd-input-number'));
      expect(debugInputNumber).withContext('sd-input-number rendered for type=number').toBeTruthy();

      debugInputNumber.triggerEventHandler('keyupEnter', null);
      expect(filterChangeSpy).toHaveBeenCalledTimes(1);
      expect(filterCommitSpy).not.toHaveBeenCalled();

      debugInputNumber.triggerEventHandler('sdBlur', null);
      expect(filterCommitSpy).toHaveBeenCalledTimes(1);
      expect(filterChangeSpy).toHaveBeenCalledTimes(1);
    });

    it('calls column filter onChange for sd-input-number only on Enter or blur commit', () => {
      const onChange = jasmine.createSpy('onChange');
      const columnFilter: Record<string, any> = { age: null };
      const column = { field: 'age', type: 'number', title: 'Age', filter: { onChange } } as SdTableColumn;
      bootstrap(column, columnFilter);

      const debugInputNumber = fixture.debugElement.query(By.css('sd-input-number'));
      columnFilter['age'] = 18;
      debugInputNumber.triggerEventHandler('keyupEnter', null);
      debugInputNumber.triggerEventHandler('sdBlur', null);

      expect(onChange).toHaveBeenCalledOnceWith(18, column, columnFilter);

      columnFilter['age'] = 19;
      debugInputNumber.triggerEventHandler('sdBlur', null);

      expect(onChange).toHaveBeenCalledTimes(2);
      expect(onChange).toHaveBeenCalledWith(19, column, columnFilter);
    });
  });

  describe('computed autoId', () => {
    it('autoId = `${base}-inline-${column.field}`', () => {
      fixture = TestBed.createComponent(ColumnFilterComponent);
      component = fixture.componentInstance;
      fixture.componentRef.setInput('column', { field: 'price', type: 'number' } as SdTableColumn);
      fixture.componentRef.setInput('columnFilter', { price: null });
      fixture.componentRef.setInput('autoId', 'tbl');
      fixture.detectChanges();

      expect(component.autoId()).toBe('tbl-inline-price');
    });

    it('autoId rỗng khi base autoId không truyền', () => {
      bootstrap({ field: 'name', type: 'string' } as SdTableColumn);
      expect(component.autoId()).toBe('');
    });
  });

  describe('computed templateRef', () => {
    it('undefined khi column không có filter.filterDef', () => {
      bootstrap({ field: 'name', type: 'string' } as SdTableColumn);
      expect(component.templateRef()).toBeUndefined();
    });

    it('trả filterDef khi column khai báo (không render template để tránh outlet crash)', () => {
      // Tạo fixture không detectChanges để computed đọc input không kéo theo ngTemplateOutlet
      fixture = TestBed.createComponent(ColumnFilterComponent);
      component = fixture.componentInstance;
      const fakeTpl = {} as any;
      fixture.componentRef.setInput('column', {
        field: 'name',
        type: 'string',
        filter: { filterDef: fakeTpl },
      } as SdTableColumn);
      expect(component.templateRef()).toBe(fakeTpl);
    });
  });

  describe('computed operators', () => {
    it('rỗng khi filter.operator.enable = false', () => {
      bootstrap({ field: 'name', type: 'string', filter: { operator: { enable: false } } } as SdTableColumn);
      expect(component.operators().length).toBe(0);
    });

    it('lọc theo column.filter.operator.list', () => {
      bootstrap({
        field: 'price',
        type: 'number',
        filter: { operator: { enable: true, list: ['EQUAL', 'GREATER_THAN'] } },
      } as SdTableColumn);

      const values = component.operators().map(e => e.value);
      expect(values).toContain('EQUAL');
      expect(values).toContain('GREATER_THAN');
      expect(values).not.toContain('LESS_THAN');
    });

    // Handoff sd-operator B3: the menu follows the column configuration, not the order of OPERATORS.
    it('follows the order of column.filter.operator.list and drops unknown entries', () => {
      bootstrap({
        field: 'price',
        type: 'number',
        filter: { operator: { enable: true, list: ['LESS_THAN', 'NOT_AN_OPERATOR', 'EQUAL', 'GREATER_THAN'] } },
      } as unknown as SdTableColumn);
      expect(component.operatorValues()).toEqual(['LESS_THAN', 'EQUAL', 'GREATER_THAN']);
    });
  });

  // Handoff sd-operator B5 / mục 7: the separate sd-operator (split filter, filterDef, single operator) is the 24px
  // chip, tinted while the column has a filter value. Without an operator it stays undefined (option b).
  describe('separate sd-operator look', () => {
    const split = {
      field: 'price',
      type: 'number',
      filter: { type: 'split-number', operator: { enable: true, list: ['EQUAL', 'GREATER_THAN'] } },
    } as unknown as SdTableColumn;
    const separate = () => fixture.debugElement.query(By.directive(SdOperator)).componentInstance as SdOperator;

    it('uses size sm, grey while the column has no value', () => {
      bootstrap(split, {});
      expect(separate().size()).toBe('sm');
      expect(separate().active()).toBeFalse();
      expect(component.operator()).withContext('no default operator is picked (option b)').toBeUndefined();
    });

    it('is active while the column has a value', () => {
      bootstrap(split, { price: { from: 10, to: null } });
      expect(separate().active()).toBeTrue();
    });
  });

  // Wave 2 · G: the operator is a prefix chip inside the default control; a custom filterDef template and the
  // split filters (two controls) keep the separate sd-operator.
  describe('operator placement', () => {
    const withOperators = (extra: Record<string, unknown> = {}) =>
      ({
        field: 'name',
        type: 'string',
        ...extra,
        filter: { operator: { enable: true, list: ['EQUAL', 'CONTAIN'] }, ...((extra['filter'] as object) ?? {}) },
      }) as unknown as SdTableColumn;

    it('puts the chip inside the default control and renders no separate sd-operator', () => {
      bootstrap(withOperators());
      expect(fixture.nativeElement.querySelector('sd-operator')).toBeNull();
      const chip = fixture.debugElement.query(By.directive(ɵSdOperatorChip));
      expect(chip).withContext('chip').not.toBeNull();
      expect(chip.nativeElement.closest('sd-input')).withContext('inside sd-input').not.toBeNull();
      expect((chip.componentInstance as ɵSdOperatorChip).operators()).toEqual(['EQUAL', 'CONTAIN']);
      expect(component.operatorInControl()).toBeTrue();
    });

    it('does NOT render an operator when none is configured', () => {
      bootstrap({ field: 'name', type: 'string' } as SdTableColumn);
      expect(fixture.nativeElement.querySelector('sd-operator')).toBeNull();
      // sd-operator rời cũng render chip (standalone) cho trigger của nó; ở đây chỉ hỏi chip nằm trong control.
      expect(fixture.nativeElement.querySelector('sd-operator-chip:not(.sd-operator-chip--standalone)')).toBeNull();
    });

    it('two-way model round-trip: the chip operatorChange updates operator', () => {
      bootstrap(withOperators());
      fixture.debugElement.query(By.directive(ɵSdOperatorChip)).triggerEventHandler('operatorChange', 'CONTAIN');
      fixture.detectChanges();
      expect(component.operator()).toBe('CONTAIN');
    });

    // A control given one operator sets it on its own, which would emit operatorChange at start-up; the column
    // filter keeps its emit timing, so a single operator stays on the separate sd-operator.
    it('keeps the separate sd-operator for a single configured operator and emits nothing at start-up', () => {
      const emitted: unknown[] = [];
      fixture = TestBed.createComponent(ColumnFilterComponent);
      component = fixture.componentInstance;
      // `operator` is a model: subscribing listens to its operatorChange output.
      component.operator.subscribe(value => emitted.push(value));
      fixture.componentRef.setInput('column', {
        field: 'name',
        type: 'string',
        filter: { operator: { enable: true, list: ['EQUAL'] } },
      } as unknown as SdTableColumn);
      fixture.componentRef.setInput('columnFilter', {});
      fixture.detectChanges();
      fixture.detectChanges();
      // sd-operator rời cũng render chip (standalone) cho trigger của nó; ở đây chỉ hỏi chip nằm trong control.
      expect(fixture.nativeElement.querySelector('sd-operator-chip:not(.sd-operator-chip--standalone)')).toBeNull();
      expect(fixture.nativeElement.querySelector('sd-operator')).not.toBeNull();
      expect(emitted).toEqual([]);
      expect(component.operator()).toBeUndefined();
    });

    it('keeps the separate sd-operator for a split filter, bound to operatorValues()', () => {
      bootstrap(withOperators({ field: 'price', type: 'number', filter: { type: 'split-number' } }));
      const op = fixture.debugElement.query(By.directive(SdOperator));
      expect(op).withContext('separate sd-operator').not.toBeNull();
      expect((op.componentInstance as SdOperator).operators()).toEqual(['EQUAL', 'CONTAIN']);
      // sd-operator rời cũng render chip (standalone) cho trigger của nó; ở đây chỉ hỏi chip nằm trong control.
      expect(fixture.nativeElement.querySelector('sd-operator-chip:not(.sd-operator-chip--standalone)')).toBeNull();
      op.triggerEventHandler('modelChange', 'CONTAIN');
      fixture.detectChanges();
      expect(component.operator()).toBe('CONTAIN');
    });

    it('shows a disabled placeholder while a desktop custom filter renders no content', () => {
      const templateHost = TestBed.createComponent(FilterDefHost);
      templateHost.detectChanges();
      bootstrap({ field: 'name', type: 'string', title: 'Name', filter: { filterDef: templateHost.componentInstance.template() } });
      const placeholder = fixture.nativeElement.querySelector('input:disabled') as HTMLInputElement;
      expect(getComputedStyle(placeholder).display).toBe('none');
      templateHost.componentInstance.visible.set(false);
      fixture.detectChanges();
      expect(placeholder.getBoundingClientRect().height).toBeGreaterThan(0);
      templateHost.componentInstance.visible.set(true);
      fixture.detectChanges();
      expect(getComputedStyle(placeholder).display).toBe('none');
    });

    it('keeps the separate sd-operator next to a custom filterDef template', () => {
      const templateHost = TestBed.createComponent(FilterDefHost);
      templateHost.detectChanges();
      bootstrap(withOperators({ filter: { filterDef: templateHost.componentInstance.template() } }));
      expect(fixture.nativeElement.querySelector('sd-operator')).not.toBeNull();
      expect(fixture.nativeElement.querySelector('.custom-filter')).not.toBeNull();
      expect(component.operatorInControl()).toBeFalse();
    });
  });

  describe('effect khởi tạo default cho split filter', () => {
    it('date + daterange (default) → khởi tạo { from: null, to: null }', () => {
      const filter: Record<string, any> = {};
      bootstrap({ field: 'createdAt', type: 'date' } as SdTableColumn, filter);
      expect(filter['createdAt']).toEqual({ from: null, to: null });
    });

    it('date + filter.type = "date" → KHÔNG khởi tạo { from, to }', () => {
      const filter: Record<string, any> = {};
      bootstrap({ field: 'createdAt', type: 'date', filter: { type: 'date' } } as SdTableColumn, filter);
      expect(filter['createdAt']).toBeUndefined();
    });

    it('number + split-number → khởi tạo { from: null, to: null }', () => {
      const filter: Record<string, any> = {};
      bootstrap({ field: 'price', type: 'number', filter: { type: 'split-number' } } as SdTableColumn, filter);
      expect(filter['price']).toEqual({ from: null, to: null });
    });

    it('number plain → KHÔNG khởi tạo { from, to }', () => {
      const filter: Record<string, any> = {};
      bootstrap({ field: 'price', type: 'number' } as SdTableColumn, filter);
      expect(filter['price']).toBeUndefined();
    });
  });

  // Bug: the table resets its shared columnFilter object in place (clearFilter, setFilter, reset to the defaults), so
  // the { from, to } of a split filter can disappear after the init effect ran. The split template then read
  // `undefined.from` and change detection threw "Cannot read properties of undefined (reading 'from')".
  describe('split filter whose range object disappears in place', () => {
    const splitNumber = { field: 'price', type: 'number', title: 'Giá', filter: { type: 'split-number' } } as SdTableColumn;
    const splitDate = { field: 'createdAt', type: 'date', title: 'Ngày', filter: { type: 'split-date' } } as SdTableColumn;

    for (const [name, column] of [
      ['split-number', splitNumber],
      ['split-date', splitDate],
    ] as const) {
      // why: component OnPush — sửa object tại chỗ không làm view dirty; đổi một input khác (như bảng re-render header)
      // để template đọc lại `columnFilter` mà không đổi ref của nó (đổi ref sẽ chạy lại effect khởi tạo và che lỗi).
      const rerender = (pass: number) => {
        fixture.componentRef.setInput('autoId', `tbl-${pass}`);
        fixture.detectChanges();
      };

      it(`renders an empty ${name} instead of throwing when the key is removed`, () => {
        const filter: Record<string, any> = {};
        bootstrap(column, filter);
        filter[column.field] = { from: 5, to: 9 };
        rerender(1);

        delete filter[column.field];
        expect(() => rerender(2)).not.toThrow();
      });

      it(`renders an empty ${name} instead of throwing when the key is set to undefined`, () => {
        const filter: Record<string, any> = {};
        bootstrap(column, filter);
        filter[column.field] = undefined;
        expect(() => rerender(1)).not.toThrow();
      });
    }

    it('writes a typed end into a new { from, to } on the shared object', () => {
      const filter: Record<string, any> = {};
      bootstrap(splitNumber, filter);
      delete filter['price'];
      fixture.componentRef.setInput('autoId', 'tbl');
      fixture.detectChanges();
      const change = jasmine.createSpy('filterChange');
      component.filterChange.subscribe(change);

      const from = fixture.debugElement.queryAll(By.css('sd-input-number'))[0];
      from.triggerEventHandler('modelChange', 7);
      from.triggerEventHandler('sdChange', 7);

      expect(filter['price']).toEqual({ from: 7, to: null });
      expect(change).toHaveBeenCalledTimes(1);
    });

    it('keeps writing into the existing range object, as before', () => {
      const filter: Record<string, any> = {};
      bootstrap(splitNumber, filter);
      const range = filter['price'];
      const to = fixture.debugElement.queryAll(By.css('sd-input-number'))[1];
      to.triggerEventHandler('modelChange', 20);
      expect(filter['price']).toBe(range);
      expect(range).toEqual({ from: null, to: 20 });
    });
  });
});
