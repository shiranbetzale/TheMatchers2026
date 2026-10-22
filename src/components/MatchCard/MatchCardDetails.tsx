import React from 'react';
import {View} from 'react-native';
import CustomButton from '../CustomButton/CustomButton';
import CustomImage from '../CustomImage/CustomImage';
import CustomText from '../CustomText/CustomText';
import {FontsStyle} from '../../utils/FontsStyle';
import {styles} from './MatchCard.style';

export type MatchCardDetailItem = {
  text: string;
  info: string;
  isShow: boolean;
};

type MatchCardDetailsProps = {
  isRTL: boolean;
  name: string;
  statusPillText: string;
  details: MatchCardDetailItem[];
  isImagePreviewEnabled: boolean;
  displayImage: string;
  onOpenImagePreview: () => void;
};

const MatchCardDetails = ({
  isRTL,
  name,
  statusPillText,
  details,
  isImagePreviewEnabled,
  displayImage,
  onOpenImagePreview,
}: MatchCardDetailsProps) => (
  <View style={[styles.content, isRTL ? styles.rtlRow : styles.ltrRow]}>
    {isImagePreviewEnabled ? (
      <CustomButton
        unstyled
        onPress={onOpenImagePreview}
        style={[
          styles.imgContainer,
          isRTL ? styles.imgContainerRtl : styles.imgContainerLtr,
        ]}>
        <CustomImage customImgStyle={styles.img} src={displayImage} />
      </CustomButton>
    ) : (
      <View
        style={[
          styles.imgContainer,
          isRTL ? styles.imgContainerRtl : styles.imgContainerLtr,
        ]}>
        <CustomImage customImgStyle={styles.img} src={displayImage} />
      </View>
    )}

    <View style={styles.detailsContainer}>
      <View
        style={[
          styles.cardHeader,
          isRTL ? styles.cardHeaderRtl : styles.cardHeaderLtr,
        ]}>
        <CustomText
          text={name}
          customStyle={[
            styles.cardName,
            isRTL ? styles.textRight : styles.textLeft,
          ]}
        />

        {statusPillText ? (
          <View
            style={[
              styles.statusPill,
              isRTL ? styles.statusPillRtl : styles.statusPillLtr,
            ]}>
            <CustomText text={statusPillText} customStyle={styles.statusPillText} />
          </View>
        ) : null}
      </View>

      {details.map(
        infoItem =>
          infoItem.isShow && (
            <View
              key={infoItem.text}
              style={[
                styles.info,
                isRTL ? styles.rtlRow : styles.ltrRow,
                isRTL ? styles.infoRtl : styles.infoLtr,
              ]}>
              <CustomText
                text={infoItem.text}
                customStyle={[
                  FontsStyle.subTitle,
                  isRTL ? styles.textRight : styles.textLeft,
                ]}
              />
              <CustomText text=": " customStyle={FontsStyle.subTitle} />
              <CustomText
                text={infoItem.info ?? ''}
                customStyle={[
                  FontsStyle.text,
                  isRTL ? styles.textRight : styles.textLeft,
                ]}
              />
            </View>
          ),
      )}
    </View>
  </View>
);

export default MatchCardDetails;
