// Entry nội bộ: trình xem file dùng chung cho các component của Core. Mọi tên có tiền tố `ɵ`, không cam kết với ứng dụng và
// không có trong `components/index.ts`. Entry này không import ngược lại component nào dùng nó.
export { SdUploadFileTypeIcon as ɵSdFileTypeIcon } from './src/components/file-type-icon/file-type-icon.component';
export { PreviewComponent as ɵSdFileViewer } from './src/components/preview/preview.component';
export type { PreviewFile as ɵSdPreviewFile } from './src/file-viewer.model';
export { sdIsOwnLink as ɵsdIsOwnLink, sdLinkFileName as ɵsdLinkFileName, sdReadOwnLink as ɵsdReadOwnLink } from './src/helpers/file-tab';
export { sdFileExtension as ɵsdFileExtension, sdFileMeta as ɵsdFileMeta } from './src/helpers/file-type';
