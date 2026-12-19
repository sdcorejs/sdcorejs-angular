import { Directive, TemplateRef, booleanAttribute, inject, input } from '@angular/core';
import type { FormGroup } from '@angular/forms';

interface Context {
  /** Form của các ô đang vẽ; control đăng ký vào đây thì lỗi của nó khoá nút Tìm kiếm. */
  form?: FormGroup;
  /** Giá trị các ô của `filter.search` theo `field`; template đọc và ghi thẳng vào đây. */
  filters?: Record<string, any>;
  /** `data-autoid` dành cho ô đang vẽ; không có khi bảng không đặt `autoId`. */
  autoId?: string;
}

@Directive({
  selector: '[sdTableFilterDef]',
})
export class SdTableFilterDefDirective {
  static ngTemplateContextGuard(_dir: SdTableFilterDefDirective, _ctx: unknown): _ctx is Context {
    return true;
  }

  sdTableFilterDef = input.required<string>();
  /** @deprecated Không có tác dụng: bảng không đọc input này. Ẩn lúc đầu thì đặt `invisible: true` ở ô của `filter.search.filters`. */
  defaultShowing = input(false, { transform: booleanAttribute });
  templateRef: TemplateRef<Context> | null = inject(TemplateRef, { optional: true });
}
