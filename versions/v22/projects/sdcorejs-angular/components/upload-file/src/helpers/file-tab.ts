import { sdIsAllowedOrigin, sdIsExternalHttpUrl, sdIsSafeResourceUrl, sdParseUrl } from '@sdcorejs/angular/utilities/extensions';

/**
 * Các đuôi file có nút "Mở tab mới" khi nguồn là `File`, `blob:` hay link cùng origin, và kiểu nội dung Core đặt cho tab.
 *
 * why: đây là các loại mọi trình duyệt tự hiển thị được. Danh sách cố định: loại khác luôn tải xuống. Kiểu lấy theo đuôi
 * file nên tab không phụ thuộc `type` của `File`, vốn có thể trống.
 */
const TAB_TYPES: ReadonlyMap<string, string> = new Map([
  ['pdf', 'application/pdf'],
  ['png', 'image/png'],
  ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'],
  ['gif', 'image/gif'],
  ['webp', 'image/webp'],
  ['bmp', 'image/bmp'],
]);

/** Kiểu nội dung để mở tab mới cho một đuôi file; `null` khi loại đó chỉ tải xuống. */
export const sdFileTabType = (extension: string | null | undefined): string | null => TAB_TYPES.get(extension?.toLowerCase() ?? '') ?? null;

/** Cùng nội dung, kiểu do Core đặt. */
export const sdTypedBlob = (blob: Blob, type: string): Blob => blob.slice(0, blob.size, type);

/** URL tuyệt đối của `src` (giải theo `<base href>`, như `<img src>`); `null` khi trống hoặc scheme không an toàn. */
export const sdFileHref = (src: string | null | undefined): string | null =>
  sdIsSafeResourceUrl(src) ? (sdParseUrl(src, typeof document === 'undefined' ? undefined : document.baseURI)?.href ?? src!) : null;

/** Link http(s) của origin khác: mở nguyên trạng ở tab mới. `href` là URL tuyệt đối. */
export const sdIsCrossOriginHref = (href: string): boolean => sdIsExternalHttpUrl(href) && !sdIsAllowedOrigin(href, []);

/** Link http(s) tuyệt đối của chính origin này. */
export const sdIsOwnLink = (src: string): boolean => sdIsExternalHttpUrl(src) && sdIsAllowedOrigin(src, []);

/**
 * Nội dung của một link từ origin này, để lưu hoặc mở với kiểu do Core đặt. `null` khi máy chủ chuyển hướng sang origin
 * khác không cho đọc (kho lưu trữ không bật CORS): link đó dẫn ra ngoài nên mở nguyên trạng như mọi link khác origin.
 */
export const sdReadOwnLink = async (href: string): Promise<Blob | null> => {
  let response: Response;
  try {
    response = await fetch(href);
  } catch (error) {
    const redirected = await fetch(href, { redirect: 'manual' }).then(
      ({ type }) => type === 'opaqueredirect',
      () => false
    );
    if (redirected) return null;
    throw error;
  }
  if (!response.ok) throw new Error(String(response.status));
  return response.blob();
};

/** Tên để lưu file của một link: tên đã có, hoặc đoạn cuối của đường dẫn khi file chỉ được biết qua link. */
export const sdLinkFileName = (fileName: string | null | undefined, src: string): string | undefined => {
  if (fileName && fileName !== src) return fileName;
  const segment = sdParseUrl(src)?.pathname.split('/').pop();
  try {
    return segment ? decodeURIComponent(segment) : undefined;
  } catch {
    return segment;
  }
};
