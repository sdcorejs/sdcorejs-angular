import { Directive, inject, TemplateRef } from '@angular/core';

/** Nội dung của ứng dụng ở cuối hàng Search bar, sau khối nút. Có nội dung này thì hàng vẫn cần `filter.search`. */
@Directive({ selector: '[sdTableSearchRightDef]' })
export class SdTableSearchRightDefDirective {
  readonly templateRef = inject<TemplateRef<unknown>>(TemplateRef);
}
