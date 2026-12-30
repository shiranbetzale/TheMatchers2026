import React from 'react';
import {Image, View} from 'react-native';

import CustomButton from '../CustomButton/CustomButton';
import CustomText from '../CustomText/CustomText';
import CloseIcon from '../CloseIcon/CloseIcon';
import CheckIcon from '../../assets/images/check.svg';
import Colors from '../../utils/Colors';
import {UploadedPicture} from './UploadPictures.type';
import {styles} from './UploadPictures.style';

type UploadPicturesGridProps = {
  images: UploadedPicture[];
  t: (key: string) => string;
  onPreview: (index: number) => void;
  onRemove: (index: number) => void;
  selectedIndex?: number;
  onSelect?: (index: number) => void;
};

const UploadPicturesGrid = ({
  images,
  t,
  onPreview,
  onRemove,
  selectedIndex,
  onSelect,
}: UploadPicturesGridProps) =>
  images.length ? (
    <View style={styles.grid}>
      {images.map((image, index) => {
        const isSelected = index === selectedIndex;

        return (
          <View key={`${image.uri}_${index}`} style={styles.item}>
            <View
              style={[styles.tile, isSelected && styles.tileSelected]}>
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
            {onSelect ? (
              <View style={styles.selectFooter}>
                <CustomButton
                  accessibilityLabel={t('selectForShare')}
                  accessibilityState={{selected: isSelected}}
                  testID={`button-selectForShare-${index}`}
                  unstyled
                  style={[
                    styles.selectButton,
                    isSelected && styles.selectButtonSelected,
                  ]}
                  onPress={() => onSelect(index)}>
                  {isSelected ? (
                    <CheckIcon width={14} height={14} color={Colors.premiumLine} />
                  ) : null}
                </CustomButton>
                <CustomText
                  text={isSelected ? 'defaultImageLabel' : 'setAsDefaultImage'}
                  customStyle={[
                    styles.selectCaption,
                    isSelected && styles.selectCaptionSelected,
                  ]}
                />
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  ) : (
    <View style={styles.emptyState}>
      <CustomText text="noUploadedImages" customStyle={styles.emptyText} />
    </View>
  );

export default UploadPicturesGrid;
