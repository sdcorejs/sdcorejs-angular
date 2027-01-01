/** Một file trong trình xem. `sd-upload-file` dùng cùng kiểu này cho danh sách của nó. */
export interface PreviewFile {
  idOrKey?: string | number;
  file?: File | null;
  src?: string | null;
  previewSrc: string | ArrayBuffer | null;
  isPreviewImage: boolean; // Chỉ preview nếu là ảnh, ngoại trừ định dạng ảnh TIFF (fileType: TIFF hoặc mimeType: image/tiff) do thẻ img không hỗ trợ
  fileName?: string | null;
  fileSize?: number | null;
  extension?: string | null;
  isImgError?: boolean;
}
