import { Pipe, PipeTransform } from '@angular/core';
import { Utilities } from '@sdcorejs/utils/fns';
import { SdTableOption } from '../models/table-option.model';

/**
 * Nhãn của một dòng trong tên truy cập (chọn dòng, mở rộng, lệnh dòng): `mobile.rowLabel`, rồi giá trị `rowKey` kiểu
 * nguyên thuỷ. Trả `''` khi không có; nơi gọi tự dùng "Dòng {n}" theo i18n vì số thứ tự phụ thuộc trang đang xem.
 */
export function sdTableRowLabel<T>(option: SdTableOption<T> | null | undefined, data: T): string {
  const custom = option?.mobile?.rowLabel?.(data)?.trim();
  if (custom) return custom;
  const rawKey = option?.rowKey ? Utilities.getNestedValue(data as Record<string, unknown>, option.rowKey) : undefined;
  return rawKey != null && ['string', 'number', 'bigint', 'boolean'].includes(typeof rawKey) ? String(rawKey) : '';
}

// why: pure pipe để callback `mobile.rowLabel` của consumer chỉ chạy khi dòng hoặc option đổi, không chạy ở mỗi lượt CD.
@Pipe({ name: 'sdTableRowLabel', standalone: true })
export class SdTableRowLabelPipe implements PipeTransform {
  transform<T>(data: T, option: SdTableOption<T> | null | undefined): string {
    return sdTableRowLabel(option, data);
  }
}
