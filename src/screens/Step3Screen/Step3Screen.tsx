import React from 'react';
import {View} from 'react-native';
import UploadPictures from '../../components/UploadPictures/UploadPictures';
import {UploadedPicture} from '../../components/UploadPictures/UploadPictures.type';
import {WizardStepComponentProps} from '../../components/Wizard/Wizard.type';
import {styles} from './Step3Screen.style';

// '-1' means no picture is chosen for sharing. It is stored as a value (not an
// empty string) so the payload keeps it and an earlier choice is cleared.
const NO_SELECTION = -1;

const defaultImageIndex = (count: number, index: number) => {
  if (count === 1) {
    return 0;
  }

  return index >= 0 && index < count ? index : NO_SELECTION;
};

const parseImages = (value?: string): UploadedPicture[] => {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map(image => {
        if (typeof image === 'string') {
          return {uri: image};
        }

        if (image && typeof image === 'object' && 'uri' in image) {
          return image as UploadedPicture;
        }

        return null;
      })
      .filter((image): image is UploadedPicture => Boolean(image?.uri));
  } catch {
    return [];
  }
};

const Step3Screen = (props: WizardStepComponentProps) => {
  const {values, onChangeMany, headerAction} = props;
  const images = parseImages(values.images);
  const storedIndex = Number.parseInt(String(values.mainImageIndex ?? ''), 10);
  const selectedIndex = defaultImageIndex(images.length, storedIndex);

  return (
    <View style={styles.container}>
      {headerAction ? (
        <View style={styles.headerAction}>{headerAction}</View>
      ) : null}
      <UploadPictures
        images={images}
        selectedIndex={selectedIndex}
        onSelect={index => onChangeMany({mainImageIndex: String(index)})}
        onChange={nextImages => {
          // Keep the choice on the same picture when others are added or removed.
          const previous = selectedIndex >= 0 ? images[selectedIndex] : undefined;
          const nextIndex = previous
            ? nextImages.findIndex(image => image.uri === previous.uri)
            : NO_SELECTION;

          onChangeMany({
            images: JSON.stringify(nextImages),
            mainImageIndex: String(defaultImageIndex(nextImages.length, nextIndex)),
          });
        }}
      />
    </View>
  );
};

export default Step3Screen;
