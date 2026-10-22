import React from 'react';
import {Image, View} from 'react-native';

import CustomButton from '../CustomButton/CustomButton';
import CustomText from '../CustomText/CustomText';
import CloseIcon from '../CloseIcon/CloseIcon';
import Colors from '../../utils/Colors';
import {UploadedPicture} from './UploadPictures.type';
import {styles} from './UploadPictures.style';

type UploadPicturesGridProps = {
  images: UploadedPicture[];
  t: (key: string) => string;
  onPreview: (index: number) => void;
  onRemove: (index: number) => void;
};

const UploadPicturesGrid = ({images, t, onPreview, onRemove}: UploadPicturesGridProps) =>
  images.length ? (
    <View style={styles.grid}>
      {images.map((image, index) => (
        <View key={`${image.uri}_${index}`} style={styles.tile}>
          <CustomButton
            accessibilityLabel={`${t('previewImage')} ${index + 1}`}
            variant="ghost"
            style={styles.previewButton}
            onPress={() => onPreview(index)}>
            <Image accessible={false} source={{uri: image.uri}} style={styles.image} />
          </CustomButton>
          <CustomButton
            accessibilityLabel={`${t('removeImage')} ${index + 1}`}
            unstyled
            style={styles.removeButton}
            onPress={() => onRemove(index)}>
            <CloseIcon color={Colors.danger} size={16} />
          </CustomButton>
        </View>
      ))}
    </View>
  ) : (
    <View style={styles.emptyState}>
      <CustomText text="noUploadedImages" customStyle={styles.emptyText} />
    </View>
  );

export default UploadPicturesGrid;
