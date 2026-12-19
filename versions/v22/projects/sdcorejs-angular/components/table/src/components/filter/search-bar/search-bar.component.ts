import { InteractivityChecker } from '@angular/cdk/a11y';
import { AsyncPipe, NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  TemplateRef,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormGroup } from '@angular/forms';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ɵSdFilterActions } from '@sdcorejs/angular/components/query-bar';
import { SdDate } from '@sdcorejs/angular/forms/date';
import { SdDateRange } from '@sdcorejs/angular/forms/date-range';
import { SdDatetime } from '@sdcorejs/angular/forms/datetime';
import { ɵSdSearchField, ɵSdSearchFieldInputDirective } from '@sdcorejs/angular/forms/directives';
import { SdInput } from '@sdcorejs/angular/forms/input';
import { SdInputNumber } from '@sdcorejs/angular/forms/input-number';
import { SdSelect } from '@sdcorejs/angular/forms/select';
import { I18nService, SdTranslatePipe } from '@sdcorejs/angular/i18n';
import { Utilities } from '@sdcorejs/utils/fns';
import { FilterValuesPipe } from '../../../pipes';
import type { SdTableFilterSession, TableFilterEdit } from '../../../services/table-filter/table-filter-session';
import type { SdTableSearchFilter } from '../../../services/table-filter/table-search.model';
import { isSearchFilterDisabled } from '../../../services/table-filter/table-search.util';

interface SearchBarCell {
  key: string;
  item: SdTableSearchFilter;
  value: unknown;
  disabled: boolean;
  autoId: string | undefined;
}

/**
 * Search bar của `sd-table`: hàng đầu tiên trong card, gồm các ô của `filter.search`, ô từ khoá, khối nút lọc và slot phải.
 * Không giữ giá trị nào: đọc và ghi qua phiên lọc, phiên quyết định lúc áp dụng.
 *
 * `mobile`: hàng đầu trên điện thoại, chỉ có ô từ khoá, các ô chọn bắt buộc và slot phải. Nội bộ.
 */
@Component({
  selector: 'sd-table-search-bar',
  templateUrl: './search-bar.component.html',
  styleUrl: './search-bar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  host: {
    role: 'search',
    '[attr.aria-label]': 'label()',
  },
  imports: [
    AsyncPipe,
    NgTemplateOutlet,
    MatTooltipModule,
    SdInput,
    SdInputNumber,
    SdSelect,
    SdDate,
    SdDatetime,
    SdDateRange,
    ɵSdSearchField,
    ɵSdSearchFieldInputDirective,
    ɵSdFilterActions,
    FilterValuesPipe,
    SdTranslatePipe,
  ],
})
export class TableSearchBarComponent {
  readonly #i18n = inject(I18nService);
  readonly #checker = inject(InteractivityChecker);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly session = input.required<SdTableFilterSession>();
  readonly autoId = input<string | null | undefined>(undefined);
  readonly rightTemplate = input<TemplateRef<unknown> | undefined>(undefined);
  readonly mobile = input(false, { transform: booleanAttribute });
  /** Id câu nhắc của bảng (trong khối trạng thái rỗng); ô từ khoá trỏ tới nó khi còn ô bắt buộc trống. */
  readonly requiredHintId = input<string | undefined>(undefined);

  /** Template của ứng dụng (`filterDef`) đăng ký control của nó vào đây. */
  readonly form = new FormGroup({});
  readonly #formVersion = signal(0);

  protected readonly hintId = `sd-table-search-hint-${Utilities.generateUuid()}`;
  protected readonly label = computed(() => this.#i18n.t('core.component.table.filter'));

  readonly cells = computed<SearchBarCell[]>(() => {
    const session = this.session();
    const base = this.autoId();
    const { filters } = session.draft().search;
    return session.rowFields().map(({ key, field, item }) => ({
      key,
      item,
      value: filters[field],
      disabled: isSearchFilterDisabled(item),
      autoId: base ? `${base}-search-${field}` : undefined,
    }));
  });

  protected readonly placeholder = computed(
    () => this.session().searchOption()?.placeholder || this.#i18n.t('core.component.table.quick-search.placeholder')
  );

  /** Đường ngăn chỉ có khi khối nút đang có nút nhìn thấy được. Đệm của slot không đổi theo, để slot không nhảy. */
  protected readonly divided = computed(() => {
    const { applyOn, saved, canClear } = this.session().actions;
    return !this.mobile() && (applyOn() === 'search' || !!saved() || canClear());
  });

  constructor() {
    this.form.statusChanges.pipe(takeUntilDestroyed()).subscribe(() => this.#formVersion.update(version => version + 1));
    effect(() => {
      this.#formVersion();
      const session = this.session();
      const cells = this.cells();
      untracked(() => session.setErrors(this.#inputErrors(cells)));
    });
  }

  /** Giá trị trong ô vừa đổi: người dùng đang gõ hoặc vừa chọn. */
  edit(item: SdTableSearchFilter, value: unknown): void {
    this.session().values.search.filters[item.field] = value;
    this.session().touch();
  }

  /** Người dùng đổi xong giá trị của một ô. */
  confirm(key: string, edit: TableFilterEdit): void {
    if (edit === 'enter') this.#showErrors();
    this.session().change(key, edit);
  }

  onTermKeydown(event: KeyboardEvent): void {
    // why: Enter lúc bộ gõ còn đang soạn là chốt chữ, không phải tìm.
    if (event.key !== 'Enter' || event.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    this.#showErrors();
    this.session().submit();
  }

  clearTerm(input: HTMLInputElement): void {
    this.session().clearTerm();
    input.focus();
  }

  /** Nút Bỏ lọc vừa ẩn đi lúc đang giữ tiêu điểm: chuyển sang ô đầu tiên của hàng. */
  focusFirst(): void {
    Array.from(this.#host.querySelectorAll<HTMLElement>('.sd-search-bar-fields :is(input, textarea, button, [tabindex])'))
      .find(element => this.#checker.isFocusable(element) && this.#checker.isTabbable(element))
      ?.focus();
  }

  #showErrors(): void {
    if (this.form.invalid) this.form.markAllAsTouched();
  }

  /** Những ô đang báo lỗi nhập. Ô bắt buộc còn trống không tính: phiên tự xét theo giá trị. */
  #inputErrors(cells: readonly SearchBarCell[]): ReadonlySet<string> {
    const errors = new Set<string>();
    const own = new Set(cells.map(cell => cell.key));
    for (const [name, control] of Object.entries(this.form.controls) as [string, { errors: object | null; invalid: boolean }][]) {
      if (own.has(name)) {
        if (Object.keys(control.errors ?? {}).some(error => error !== 'required')) errors.add(name);
      } else if (control.invalid) {
        // why: control do template của ứng dụng đăng ký, không biết thuộc ô `custom` nào nên tính cho cả loại này.
        for (const cell of cells) if (cell.item.type === 'custom') errors.add(cell.key);
      }
    }
    return errors;
  }
}
