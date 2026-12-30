import type {AxiosError} from 'axios';
import api from './api';

type UploadableImage = {
  uri?: string;
  fileName?: string;
  type?: string;
};

const isRemoteImage = (uri: string) => /^https?:\/\//i.test(uri);

const getImageUri = (image: unknown) => {
  if (typeof image === 'string') {
    return image;
  }

  if (image && typeof image === 'object' && 'uri' in image) {
    return String((image as UploadableImage).uri || '');
  }

  return '';
};

const getUploadableImages = (images: unknown[]) =>
  images
    .map(image => {
      const uri = getImageUri(image).trim();

      if (!uri || isRemoteImage(uri)) {
        return null;
      }

      if (typeof image === 'string') {
        return {
          uri,
          fileName: `profile-${Date.now()}.jpg`,
          type: 'image/jpeg',
        };
      }

      const imageObject = image as UploadableImage;

      return {
        uri,
        fileName: imageObject.fileName || `profile-${Date.now()}.jpg`,
        type: imageObject.type || 'image/jpeg',
      };
    })
    .filter((image): image is Required<UploadableImage> => Boolean(image));

export const uploadProfileImages = async (
  images: unknown,
  profileId?: string,
) => {
  if (!Array.isArray(images)) {
    return [];
  }

  const remoteImages = images
    .map(getImageUri)
    .filter(uri => uri && isRemoteImage(uri));
  const uploadableImages = getUploadableImages(images);

  if (!uploadableImages.length) {
    return remoteImages;
  }

  const formData = new FormData();

  uploadableImages.forEach(image => {
    formData.append('images', {
      uri: image.uri,
      name: image.fileName,
      type: image.type,
    } as any);
  });

  // The server checks that the signed-in account may add photos to this
  // profile. Without a profileId the photos belong to a card not saved yet.
  const uploadPath = profileId
    ? `/api/uploads/profile-images?profileId=${encodeURIComponent(profileId)}`
    : '/api/uploads/profile-images';
  const response = await api.post<{urls?: unknown[]}>(
    uploadPath,
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    },
  );
  const uploadedUrls = Array.isArray(response.data?.urls)
    ? response.data.urls.map((url: unknown) => String(url)).filter(Boolean)
    : [];

  // Keep the order of the input so a stored image index still points at the
  // same picture after upload.
  let uploadedIndex = 0;

  return images
    .map(image => {
      const uri = getImageUri(image).trim();

      if (!uri) return null;
      if (isRemoteImage(uri)) return uri;

      return uploadedUrls[uploadedIndex++] || null;
    })
    .filter((url): url is string => Boolean(url));
};

type UploadErrorBody = {error?: string};

// Maps a failed photo upload to the translation key that explains it. The
// server sends a specific error code for each known failure; anything else
// falls back to the generic upload message.
export const getImageUploadErrorKey = (error: unknown): string => {
  const uploadError = error as AxiosError<UploadErrorBody>;

  if (!uploadError?.response) {
    return 'errorImageNetwork';
  }

  if (uploadError.response.status === 401) {
    return 'errorImageSessionExpired';
  }

  switch (uploadError.response.data?.error) {
    case 'storage_not_configured':
      return 'errorImageStorageNotConfigured';
    case 'profile_forbidden':
      return 'errorImageForbidden';
    case 'profile_not_found':
      return 'profileNotFoundForUpdate';
    case 'file_too_large':
      return 'errorImageTooLarge';
    case 'unsupported_file_type':
      return 'errorImageUnsupportedType';
    case 'too_many_files':
      return 'errorImageTooMany';
    default:
      return 'errorImageUpload';
  }
};
