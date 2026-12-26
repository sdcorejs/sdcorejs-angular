/**
 * Đọc chuỗi số do người dùng dán hoặc gõ, theo cả hai cách viết `1.234,5` và `1,234.5`.
 *
 * `decimal` là dấu thập phân của định dạng đang dùng. Chuỗi được đọc theo định dạng đó trước, không khớp mới đọc theo cách
 * còn lại, nên `1.234` là 1234 khi `decimal` là `,` và là 1.234 khi `decimal` là `.`.
 *
 * Trả về chữ số với `.` là dấu thập phân (`-1234.5`), hoặc `undefined` khi chuỗi không phải một số viết đúng.
 */
export function ɵsdReadNumberText(text: string, decimal: '.' | ','): string | undefined {
  const compact = text.replace(/\s/g, '');
  const other = decimal === '.' ? ',' : '.';
  for (const [point, group] of [
    [decimal, other],
    [other, decimal],
  ]) {
    // why: nhóm nghìn không bao giờ mở đầu bằng 0, nên `0.125` là phần thập phân ở cả hai định dạng.
    const pattern = new RegExp(`^-?(?:[0-9]+|[1-9][0-9]{0,2}(?:[${group}][0-9]{3})+)(?:[${point}][0-9]+)?$`);
    if (pattern.test(compact)) return compact.split(group).join('').replace(point, '.');
  }
  return undefined;
}
