import React from 'react';
import {View} from 'react-native';
import CustomButton from '../../components/CustomButton/CustomButton';
import CustomText from '../../components/CustomText/CustomText';
import ImagePreviewModal from '../ImagePreviewModal/ImagePreviewModal';
import {UploadPicturesType} from './UploadPictures.type';
import {styles} from './UploadPictures.style';
import {useLanguage} from '../../utils/LanguageProvider';
import {useUploadPicturesState} from './useUploadPicturesState';
import UploadPicturesGrid from './UploadPicturesGrid';

const UploadPictures = (props: UploadPicturesType) => {
  const {images, maxImages = 2, onChange, selectedIndex, onSelect} = props;
  const {t} = useLanguage();

  const {
    error,
    previewIndex,
    setPreviewIndex,
    isPreviewVisible,
    setIsPreviewVisible,
    chooseFromGallery,
    takePhoto,
    removeImage,
  } = useUploadPicturesState({images, maxImages, onChange});

  const isLimitReached = images.length >= maxImages;
  const previewImages = images.map(image => image.uri);

  return (
    <View style={styles.container}>
      <View style={styles.actionsRow}>
        <CustomButton
          text="fromGallery"
          customStyle={styles.actionButton}
          isDisabled={isLimitReached}
          onPress={chooseFromGallery}
        />
        <CustomButton
          text="camera"
          customStyle={styles.actionButton}
          isDisabled={isLimitReached}
          onPress={takePhoto}
        />
      </View>

      <UploadPicturesGrid
        images={images}
        t={t}
        onPreview={index => {
          setPreviewIndex(index);
          setIsPreviewVisible(true);
        }}
        onRemove={removeImage}
        selectedIndex={selectedIndex}
        onSelect={onSelect}
      />

      {onSelect && images.length ? (
        <CustomText text="defaultImageHint" customStyle={styles.hint} />
      ) : null}

      {error ? (
        <CustomText text={error} customStyle={styles.errorText} />
      ) : null}

      <ImagePreviewModal
        images={previewImages}
        initialIndex={previewIndex}
        visible={isPreviewVisible}
        onClose={() => setIsPreviewVisible(false)}
      />
    </View>
  );
};

export default UploadPictures;
