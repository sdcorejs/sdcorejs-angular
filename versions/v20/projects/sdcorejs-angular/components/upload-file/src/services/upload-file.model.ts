export type { ɵSdPreviewFile as PreviewFile } from '@sdcorejs/angular/components/file-viewer';

const IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'heic', 'heif'];
export const IsImage = (extension: string | undefined | null) => {
  if (!extension) {
    return false;
  }
  return IMAGE_EXTENSIONS.includes(extension?.toLowerCase());
};
