import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flush, flushMicrotasks, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { SdDataStateTemplateDirective } from '@sdcorejs/angular/components/data-state';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdViewportService } from '@sdcorejs/angular/services/viewport';
import { SdTableOption } from './models/table-option.model';
import { SdTable } from './table.component';

interface OrderRow {
  id: number;
  code: string;
}

const ROWS: OrderRow[] = [
  { id: 1, code: 'ĐH-1' },
  { id: 2, code: 'ĐH-2' },
];

type LocalOption = Extract<SdTableOption<OrderRow>, { type: 'local' }>;

function option(overrides: Partial<Omit<LocalOption, 'type'>> = {}): SdTableOption<OrderRow> {
  return {
    type: 'local',
    items: () => ROWS,
    columns: [{ field: 'code', type: 'string', title: 'Mã' }],
    filter: { disabled: true },
    ...overrides,
  } as SdTableOption<OrderRow>;
}

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdTable, SdDataStateTemplateDirective],
  template: `
    <sd-table [option]="option()" (sdDataStateAction)="actions = actions + 1">
      <ng-template sdDataStateTemplate let-action="action">
        <button type="button" data-empty-action (click)="action()">Tạo đơn hàng</button>
      </ng-template>
    </sd-table>
  `,
})
class RowLabelHost {
  option = signal<SdTableOption<OrderRow>>(option());
  actions = 0;
}

describe('SdTable row accessible names', () => {
  let fixture: ComponentFixture<RowLabelHost>;
  let i18n: I18nService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RowLabelHost, NoopAnimationsModule],
      providers: [{ provide: SdViewportService, useValue: { isMobile: signal(false) } }],
    });
    fixture = TestBed.createComponent(RowLabelHost);
    i18n = TestBed.inject(I18nService);
  });

  function settle(next: SdTableOption<OrderRow>): void {
    fixture.componentInstance.option.set(next);
    fixture.detectChanges();
    tick(800);
    flushMicrotasks();
    fixture.detectChanges();
    flush();
    fixture.detectChanges();
  }

  function all<E extends Element>(selector: string): E[] {
    return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<E>(selector));
  }

  const selectRow = (row: string) => i18n.t('core.component.table.mobile.select-row', { row });

  it('names the select-all checkbox and each row checkbox after the row label', fakeAsync(() => {
    settle(option({ selector: { visible: true }, mobile: { rowLabel: row => row.code } }));

    const header = fixture.nativeElement.querySelector('th.sd-selection-cell input[type="checkbox"]') as HTMLInputElement;
    expect(header.getAttribute('aria-label')).toBe(i18n.t('core.component.table.mobile.select-page'));

    const rows = all<HTMLInputElement>('td.sd-selection-cell input[type="checkbox"]');
    expect(rows.map(input => input.getAttribute('aria-label'))).toEqual([selectRow('ĐH-1'), selectRow('ĐH-2')]);
  }));

  it('falls back to rowKey, then to the row number', fakeAsync(() => {
    settle(option({ selector: { visible: true }, rowKey: 'id' }));
    expect(all<HTMLInputElement>('td.sd-selection-cell input[type="checkbox"]').map(input => input.getAttribute('aria-label'))).toEqual([
      selectRow('1'),
      selectRow('2'),
    ]);

    settle(option({ selector: { visible: true } }));
    const rowNumber = (index: number) => i18n.t('core.component.table.mobile.row', { index });
    expect(all<HTMLInputElement>('td.sd-selection-cell input[type="checkbox"]').map(input => input.getAttribute('aria-label'))).toEqual([
      selectRow(rowNumber(1)),
      selectRow(rowNumber(2)),
    ]);
  }));

  it('names the group checkbox and the collapse button after the group values', fakeAsync(() => {
    settle(option({ selector: { visible: true }, group: { fields: ['code'], collapsible: true } } as Partial<Omit<LocalOption, 'type'>>));
    const i18n = TestBed.inject(I18nService);
    const selectGroup = (group: string) => i18n.t('core.component.table.select-group', { group });
    const toggleGroup = (group: string) => i18n.t('core.component.table.toggle-group', { group });
    const groups = all<HTMLInputElement>('.sd-group-row input[type="checkbox"]');
    expect(groups.map(input => input.getAttribute('aria-label'))).toEqual([selectGroup('ĐH-1'), selectGroup('ĐH-2')]);
    expect(all<HTMLButtonElement>('.sd-group-row sd-button button').map(button => button.getAttribute('aria-label'))).toEqual([
      toggleGroup('ĐH-1'),
      toggleGroup('ĐH-2'),
    ]);
  }));

  it('numbers grouped rows among data rows only, like the phone cards', fakeAsync(() => {
    settle(
      option({
        selector: { visible: true },
        expand: { onExpand: () => undefined },
        commands: [{ icon: 'edit', title: 'Sửa', click: () => undefined }],
        group: { fields: ['code'] },
      } as Partial<Omit<LocalOption, 'type'>>)
    );
    const rowNumber = (index: number) => i18n.t('core.component.table.mobile.row', { index });
    const labels = (selector: string) => all(selector).map(element => element.getAttribute('aria-label'));
    expect(all('.sd-group-row').length).withContext('two groups of one row').toBe(2);
    expect(labels('td.sd-selection-cell input[type="checkbox"]')).toEqual([selectRow(rowNumber(1)), selectRow(rowNumber(2))]);
    expect(labels('td.mat-column-sdSubInformationAction sd-button button')).toEqual([
      i18n.t('core.component.table.mobile.expand-row', { row: rowNumber(1) }),
      i18n.t('core.component.table.mobile.expand-row', { row: rowNumber(2) }),
    ]);
    expect(labels('td.mat-column-sdCommand desktop-command button[mat-icon-button]')).toEqual([
      `Sửa, ${rowNumber(1)}`,
      `Sửa, ${rowNumber(2)}`,
    ]);
  }));

  it('adds the page offset to the ordinal of grouped rows on later pages', fakeAsync(() => {
    const rows: OrderRow[] = [1, 2, 3, 4].map(id => ({ id, code: `ĐH-${id}` }));
    settle({
      type: 'server',
      items: (_filter, paging) => {
        const start = (paging.pageNumber ?? 0) * 2;
        return Promise.resolve({ items: rows.slice(start, start + 2), total: rows.length });
      },
      columns: [{ field: 'code', type: 'string', title: 'Mã' }],
      filter: { disabled: true },
      paginate: { pageSize: 2 },
      index: { enabled: true },
      selector: { visible: true },
      group: { fields: ['code'] },
    } as SdTableOption<OrderRow>);
    const table = fixture.debugElement.query(By.directive(SdTable)).componentInstance as SdTable<OrderRow>;
    table.paginator()!.nextPage();
    tick(800);
    flushMicrotasks();
    fixture.detectChanges();
    flush();
    fixture.detectChanges();

    const rowNumber = (index: number) => i18n.t('core.component.table.mobile.row', { index });
    expect(table.pageOffset()).toBe(2);
    expect(all('td.mat-column-sdIndex').map(cell => cell.textContent?.trim())).toEqual(['3', '4']);
    expect(all('.sd-group-row').length).toBe(2);
    expect(all<HTMLInputElement>('td.sd-selection-cell input[type="checkbox"]').map(input => input.getAttribute('aria-label'))).toEqual([
      selectRow(rowNumber(3)),
      selectRow(rowNumber(4)),
    ]);
  }));

  it('reads only plain group values, so an empty or object value does not end up in the name', fakeAsync(() => {
    settle(option());
    const table = fixture.debugElement.query(By.directive(SdTable)).componentInstance as SdTable<OrderRow>;
    const header = (values: Record<string, unknown>) => ({ meta: { group: { values } } }) as never;
    expect(table.groupLabel(header({ code: 'ĐH-1', total: 2, active: true }))).toBe('ĐH-1, 2, true');
    expect(table.groupLabel(header({ code: null, customer: { id: 1 }, at: new Date(0), note: ' ' }))).toBe('—');
  }));

  it('names the single-select radio after the row label', fakeAsync(() => {
    settle(option({ selector: { visible: true, single: true }, mobile: { rowLabel: row => row.code } }));
    expect(all<HTMLInputElement>('td.sd-selection-cell input[type="radio"]').map(input => input.getAttribute('aria-label'))).toEqual([
      selectRow('ĐH-1'),
      selectRow('ĐH-2'),
    ]);
  }));

  it('names the expand button after the row label', fakeAsync(() => {
    settle(option({ expand: { onExpand: () => undefined }, mobile: { rowLabel: row => row.code } }));
    const buttons = all<HTMLButtonElement>('td.mat-column-sdSubInformationAction sd-button button');
    expect(buttons.map(button => button.getAttribute('aria-label'))).toEqual([
      i18n.t('core.component.table.mobile.expand-row', { row: 'ĐH-1' }),
      i18n.t('core.component.table.mobile.expand-row', { row: 'ĐH-2' }),
    ]);
  }));

  it('says which row an icon command acts on', fakeAsync(() => {
    settle(option({ commands: [{ icon: 'edit', title: 'Sửa', click: () => undefined }], mobile: { rowLabel: row => row.code } }));
    const buttons = all<HTMLButtonElement>('td.mat-column-sdCommand desktop-command button[mat-icon-button]');
    expect(buttons.map(button => button.getAttribute('aria-label'))).toEqual(['Sửa, ĐH-1', 'Sửa, ĐH-2']);
  }));

  it('re-emits the action of a custom empty template as sdDataStateAction', fakeAsync(() => {
    // why: chỉ bảng server đi qua sdDataStateTemplate khi rỗng; bảng local giữ ba nhánh rỗng mặc định.
    settle({
      type: 'server',
      items: () => Promise.resolve({ items: [], total: 0 }),
      columns: [{ field: 'code', type: 'string', title: 'Mã' }],
      filter: { disabled: true },
    });
    const button = fixture.nativeElement.querySelector('[data-empty-action]') as HTMLButtonElement;
    expect(button).withContext('custom empty template').not.toBeNull();
    button.click();
    expect(fixture.componentInstance.actions).toBe(1);
  }));
});
