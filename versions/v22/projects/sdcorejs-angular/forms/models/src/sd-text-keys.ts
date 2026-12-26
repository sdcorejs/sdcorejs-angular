/**
 * Phím gõ ra một ký tự mà ô không dùng tới, ví dụ chữ cái trong ô ngày. Phím chức năng, phím điều hướng, Delete và mọi tổ
 * hợp với Ctrl, Cmd hoặc Alt không phải là gõ ký tự nên luôn đi qua. Internal (`ɵ`): not covered by SemVer.
 */
export function ɵsdIsUnusedCharacterKey(event: KeyboardEvent, usedCharacters: RegExp): boolean {
  // why: khi trình duyệt tự điền ô, Chrome phát `keydown` không có `key`.
  return event.key?.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && !usedCharacters.test(event.key);
}
