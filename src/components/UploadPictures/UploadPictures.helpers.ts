import {Asset, ImageLibraryOptions} from 'react-native-image-picker';

import {UploadedPicture} from './UploadPictures.type';

export const toUploadedPicture = (asset: Asset): UploadedPicture | null => {
  if (!asset.uri) {
    return null;
  }

  return {
    uri: asset.uri,
    fileName: asset.fileName,
    type: asset.type,
    fileSize: asset.fileSize,
  };
};

// Caps the long edge at 1600px so full-resolution camera photos (12MP+)
// don't get uploaded and stored at their original multi-megabyte size.
export const MAX_UPLOAD_IMAGE_DIMENSION = 1600;

export const pickerOptions: ImageLibraryOptions = {
  mediaType: 'photo',
  selectionLimit: 0,
  quality: 0.9,
  maxWidth: MAX_UPLOAD_IMAGE_DIMENSION,
  maxHeight: MAX_UPLOAD_IMAGE_DIMENSION,
};
