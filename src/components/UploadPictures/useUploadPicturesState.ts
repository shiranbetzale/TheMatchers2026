import {useState} from 'react';
import {Asset, launchCamera, launchImageLibrary} from 'react-native-image-picker';

import {UploadedPicture} from './UploadPictures.type';
import {
  MAX_UPLOAD_IMAGE_DIMENSION,
  pickerOptions,
  toUploadedPicture,
} from './UploadPictures.helpers';

type UseUploadPicturesStateArgs = {
  images: UploadedPicture[];
  maxImages: number;
  onChange: (images: UploadedPicture[]) => void;
};

export const useUploadPicturesState = ({
  images,
  maxImages,
  onChange,
}: UseUploadPicturesStateArgs) => {
  const [error, setError] = useState('');
  const [previewIndex, setPreviewIndex] = useState(0);
  const [isPreviewVisible, setIsPreviewVisible] = useState(false);

  const addImages = (assets: Asset[] = []) => {
    const nextImages = assets
      .map(toUploadedPicture)
      .filter((image): image is UploadedPicture => Boolean(image));

    if (!nextImages.length) {
      return;
    }

    const mergedImages = [...images, ...nextImages].slice(0, maxImages);
    onChange(mergedImages);
    setError('');
  };

  const chooseFromGallery = async () => {
    const response = await launchImageLibrary({
      ...pickerOptions,
      selectionLimit: Math.max(maxImages - images.length, 1),
    });

    if (response.didCancel) {
      return;
    }

    if (response.errorMessage) {
      setError(response.errorMessage);
      return;
    }

    addImages(response.assets);
  };

  const takePhoto = async () => {
    const response = await launchCamera({
      mediaType: 'photo',
      quality: 0.9,
      saveToPhotos: false,
      maxWidth: MAX_UPLOAD_IMAGE_DIMENSION,
      maxHeight: MAX_UPLOAD_IMAGE_DIMENSION,
    });

    if (response.didCancel) {
      return;
    }

    if (response.errorMessage) {
      setError(response.errorMessage);
      return;
    }

    addImages(response.assets);
  };

  const removeImage = (indexToRemove: number) => {
    onChange(images.filter((_image, index) => index !== indexToRemove));
  };

  return {
    error,
    previewIndex,
    setPreviewIndex,
    isPreviewVisible,
    setIsPreviewVisible,
    chooseFromGallery,
    takePhoto,
    removeImage,
  };
};
