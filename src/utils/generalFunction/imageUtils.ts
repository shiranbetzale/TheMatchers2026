export const normalizeImages = (images: unknown): string[] => {
  if (typeof images === 'string') {
    try {
      return normalizeImages(JSON.parse(images));
    } catch {
      return images.trim() ? [images.trim()] : [];
    }
  }

  if (!Array.isArray(images)) {
    return [];
  }

  const normalizedImages = images
    .map(image => {
      if (typeof image === 'string') {
        return image.trim();
      }

      if (image && typeof image === 'object') {
        const imageObject = image as {
          uri?: string;
          url?: string;
          path?: string;
          base64?: string;
          type?: string;
        };
        const directUri = imageObject.uri || imageObject.url || imageObject.path;

        if (directUri) {
          return String(directUri).trim();
        }

        if (imageObject.base64) {
          return `data:${imageObject.type || 'image/jpeg'};base64,${
            imageObject.base64
          }`;
        }
      }

      return '';
    })
    .filter(Boolean);

  return Array.from(new Set(normalizedImages));
};
