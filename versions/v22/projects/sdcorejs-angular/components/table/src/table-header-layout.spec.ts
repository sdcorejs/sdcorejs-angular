import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { SdViewportService } from '@sdcorejs/angular/services/viewport';
import { SdTable } from './table.component';
import { SdMaterialFooterDefDirective } from './directives/sd-table-footer-def.directive';
import { SdTableOption } from './models/table-option.model';

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdTable, SdMaterialFooterDefDirective],
  template: `
    <sd-table [option]="option">
      <ng-template sdTableFooterDef="name"><span class="footer-name">Name total</span></ng-template>
      <ng-template sdTableFooterDef="amount"><div class="footer-amount text-right">66</div></ng-template>
      <ng-template sdTableFooterDef="code"><span class="footer-nested">Code total</span></ng-template>
    </sd-table>
  `,
})
class FooterHost {
  readonly option: SdTableOption = {
    type: 'local',
    items: () => Array.from({ length: 3 }, (_, id) => ({ id, name: `Item ${id}`, amount: id, code: `C${id}` })),
    columns: [
      { field: 'name', title: 'Name', type: 'string', width: '180px' },
      { field: 'amount', title: 'Amount', type: 'number', align: 'right', width: '140px' },
      { field: 'group', title: 'Group', type: 'children', children: [{ field: 'code', title: 'Code', type: 'string', width: '140px' }] },
    ],
    selector: { visible: true },
    index: { enabled: true },
    filler: { enabled: true },
  };
}

describe('sd-table grouped header layout', () => {
  let fixture: ComponentFixture<SdTable>;
  const option = (count = 12): SdTableOption => ({
    type: 'local',
    items: () => Array.from({ length: count }, (_, id) => ({ id, name: `Item ${id}`, amount: id })),
    columns: [
      { field: 'name', title: 'Name', type: 'string', width: '180px' },
      {
        field: 'metrics',
        title: 'Metrics',
        type: 'children',
        children: [{ field: 'amount', title: 'Amount', type: 'number', width: '140px' }],
      },
    ],
  });
  function render(value: SdTableOption): void {
    fixture.componentRef.setInput('option', value);
    fixture.detectChanges();
    tick(1000);
    flush();
    fixture.detectChanges();
  }
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SdTable],
      providers: [{ provide: SdViewportService, useValue: { isMobile: signal(false) } }],
    });
    fixture = TestBed.createComponent(SdTable);
    fixture.nativeElement.style.width = '600px';
  });

  it('lines the footer text up with the header and the cells, left and right', fakeAsync(() => {
    // Utility của Core không có trong Karma.
    const style = document.createElement('style');
    style.textContent =
      '.px-0 { padding-left: 0 !important; padding-right: 0 !important; } .px-8 { padding-left: 8px !important; padding-right: 8px !important; } .text-right { text-align: right; }';
    document.head.append(style);
    const host = TestBed.createComponent(FooterHost);
    host.nativeElement.style.width = '700px';
    host.detectChanges();
    tick(1000);
    flush();
    host.detectChanges();
    const edge = (selector: string, side: 'left' | 'right') => {
      const range = document.createRange();
      range.selectNodeContents(host.nativeElement.querySelector(selector)!);
      return range.getBoundingClientRect()[side];
    };
    const cells = 'tr.mat-mdc-row td.mat-column-';
    expect(Math.abs(edge('.footer-name', 'left') - edge(`${cells}name desktop-cell`, 'left'))).toBeLessThan(1);
    expect(Math.abs(edge('.footer-name', 'left') - edge('th.mat-column-name column-title', 'left'))).toBeLessThan(1);
    expect(Math.abs(edge('.footer-amount', 'right') - edge(`${cells}amount desktop-cell`, 'right'))).toBeLessThan(1);
    expect(Math.abs(edge('.footer-nested', 'left') - edge(`${cells}code desktop-cell`, 'left'))).toBeLessThan(1);
    for (const column of ['sdSelection', 'sdIndex', 'sdFiller']) {
      const footer = host.nativeElement.querySelector(`td.mat-mdc-footer-cell.mat-column-${column}`);
      expect(footer).withContext(column).not.toBeNull();
      expect(footer.classList).withContext(column).not.toContain('px-8');
    }
    style.remove();
  }));

  it('aligns filters across spanning and child headers', fakeAsync(() => {
    render(option());
    const filters = Array.from(fixture.nativeElement.querySelectorAll('thead column-filter')) as HTMLElement[];
    expect(filters.length).toBe(2);
    expect(Math.abs(filters[0].getBoundingClientRect().bottom - filters[1].getBoundingClientRect().bottom)).toBeLessThan(1);
  }));

  for (const grouped of [false, true]) {
    it(`keeps utility columns free of filters in a ${grouped ? 'grouped' : 'flat'} header`, fakeAsync(() => {
      const value = option();
      const columns = grouped ? value.columns : value.columns.slice(0, 1);
      render({
        ...value,
        columns: [...columns, { field: 'id', title: 'ID', type: 'number', filter: { disabled: true } }],
        selector: { visible: true },
        index: { enabled: true },
        commands: [{ icon: 'edit', title: 'Edit', click: () => undefined }],
        expand: { multiple: true },
        rowReorder: { enabled: true },
        filler: { enabled: true },
      });
      const table: HTMLElement = fixture.nativeElement;
      for (const field of ['sdSelection', 'sdIndex', 'sdCommand', 'sdSubInformationAction', 'sdReorder', 'sdFiller']) {
        const header = table.querySelector(`th.mat-column-${field}`)!;
        expect(header).withContext(field).toBeTruthy();
        expect(header.querySelector('column-filter, input:disabled')).withContext(field).toBeNull();
        if (grouped) {
          const slot = table.querySelector(`th.mat-column-sdFilter-${field}`)!;
          expect(slot.childElementCount).withContext(field).toBe(0);
        }
      }
      expect(table.querySelector('th.mat-column-sdSelection mat-checkbox')).toBeTruthy();
      expect(table.querySelector('td.mat-column-sdReorder .cdk-drag-handle')).toBeTruthy();
      for (const [cellSelector, controlSelector] of [
        ['th.mat-column-sdSelection', '.mdc-checkbox'],
        ['td.mat-column-sdReorder', '.cdk-drag-handle'],
      ]) {
        const cell = table.querySelector(cellSelector)!;
        const bounds = cell.getBoundingClientRect();
        const control = cell.querySelector(controlSelector)!.getBoundingClientRect();
        expect(Math.abs((bounds.left + bounds.right - control.left - control.right) / 2))
          .withContext(cellSelector)
          .toBeLessThan(2);
        expect(Math.abs((bounds.top + bounds.bottom - control.top - control.bottom) / 2))
          .withContext(cellSelector)
          .toBeLessThan(3);
      }
      const filterPrefix = grouped ? 'sdFilter-' : '';
      expect(table.querySelector(`th.mat-column-${filterPrefix}name input:enabled`)).toBeTruthy();
      expect(table.querySelector(`th.mat-column-${filterPrefix}id input:disabled`)).toBeTruthy();
    }));
  }

  it('centers standalone titles across both title rows, independently from the filters', fakeAsync(() => {
    render(option());
    const cell = fixture.nativeElement.querySelector('th.mat-column-name') as HTMLElement;
    const title = cell.querySelector('.c-header-title') as HTMLElement;
    const cellBox = cell.getBoundingClientRect();
    const titleBox = title.getBoundingClientRect();
    expect(Math.abs((titleBox.top + titleBox.bottom) / 2 - (cellBox.top + cellBox.bottom) / 2)).toBeLessThan(1);
    expect(cell.querySelector('column-filter')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('thead tr').length).toBe(3);
    const group = fixture.nativeElement.querySelector('th.mat-column-metrics') as HTMLElement;
    expect(group.getBoundingClientRect().height).toBeLessThanOrEqual(32);
  }));

  it('keeps centered standalone titles when the filter row is hidden', fakeAsync(() => {
    render({ ...option(), filter: { hideInlineFilter: true } });
    const cell = fixture.nativeElement.querySelector('th.mat-column-name') as HTMLElement;
    const title = cell.querySelector('.c-header-title') as HTMLElement;
    const cellBox = cell.getBoundingClientRect();
    const titleBox = title.getBoundingClientRect();
    expect(Math.abs((titleBox.top + titleBox.bottom) / 2 - (cellBox.top + cellBox.bottom) / 2)).toBeLessThan(1);
    const visibleRows = Array.from(fixture.nativeElement.querySelectorAll('thead tr') as NodeListOf<HTMLElement>).filter(
      row => getComputedStyle(row).display !== 'none'
    );
    expect(visibleRows.length).toBe(2);
  }));

  it('shows auto filters for both standalone and child columns above the threshold', fakeAsync(() => {
    render({ ...option(), filter: { hideInlineFilter: 'auto' } });
    expect(fixture.nativeElement.querySelectorAll('thead column-filter').length).toBe(2);
  }));

  it('hides all inline filters together for small auto tables and explicit hiding', fakeAsync(() => {
    render({ ...option(2), filter: { hideInlineFilter: 'auto' } });
    expect(fixture.nativeElement.querySelectorAll('thead column-filter').length).toBe(0);
    render({ ...option(), filter: { hideInlineFilter: true } });
    expect(fixture.nativeElement.querySelectorAll('thead column-filter').length).toBe(0);
    render(option());
    expect(fixture.nativeElement.querySelectorAll('thead column-filter').length).toBe(2);
    expect(fixture.nativeElement.querySelectorAll('thead tr').length).toBe(3);
  }));
});
