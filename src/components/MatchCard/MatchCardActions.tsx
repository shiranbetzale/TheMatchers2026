import React from 'react';
import {View} from 'react-native';
import PhoneSvg from '../../assets/images/phone.svg';
import WhatsappSvg from '../../assets/images/whatsapp.svg';
import EmailSvg from '../../assets/images/email.svg';
import ShareSvg from '../../assets/images/share.svg';
import CustomButton, {BUTTON_ICON_SIZE} from '../CustomButton/CustomButton';
import CustomText from '../CustomText/CustomText';
import CustomSingleCheckBox from '../CustomCheckBox/CustomSingleCheckBox';
import {styles} from './MatchCard.style';

type MatchCardActionsProps = {
  isRTL: boolean;
  shareWithoutImages: boolean;
  onChangeShareWithoutImages: (value: boolean) => void;
  canSeeCandidatePhone: boolean;
  onMatcherCall: () => void;
  onCandidateCall: () => void;
  onWhatsapp: () => void;
  onSendEmail: () => void;
  onShare: () => void;
};

const MatchCardActions = ({
  isRTL,
  shareWithoutImages,
  onChangeShareWithoutImages,
  canSeeCandidatePhone,
  onMatcherCall,
  onCandidateCall,
  onWhatsapp,
  onSendEmail,
  onShare,
}: MatchCardActionsProps) => (
  <>
    <View
      style={[
        styles.shareOptions,
        isRTL ? styles.shareOptionsRtl : styles.shareOptionsLtr,
      ]}>
      <View style={[styles.shareOptionRow, isRTL ? styles.rtlRow : styles.ltrRow]}>
        <CustomSingleCheckBox
          id={1}
          name="shareWithoutImages"
          label="shareWithoutImages"
          isSelected={shareWithoutImages}
          isRTL={isRTL}
          isSmallSize
          onChange={(_option, nextValue) => onChangeShareWithoutImages(nextValue)}
        />
      </View>
    </View>

    <View style={[styles.infoButtons, isRTL ? styles.rtlRow : styles.ltrRow]}>
      <View style={styles.actionItem}>
        <CustomButton unstyled onPress={onMatcherCall} customStyle={styles.icon}>
          <PhoneSvg width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />
        </CustomButton>
        <CustomText text="cardMatchmaker" customStyle={styles.actionLabel} />
      </View>

      {canSeeCandidatePhone && (
        <View style={styles.actionItem}>
          <CustomButton unstyled onPress={onCandidateCall} customStyle={styles.icon}>
            <PhoneSvg width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />
          </CustomButton>
          <CustomText text="candidate" customStyle={styles.actionLabel} />
        </View>
      )}

      <View style={styles.actionItem}>
        <CustomButton unstyled onPress={onWhatsapp} customStyle={styles.icon}>
          <WhatsappSvg width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />
        </CustomButton>
        <CustomText text="whatsapp" customStyle={styles.actionLabel} />
      </View>

      <View style={styles.actionItem}>
        <CustomButton unstyled onPress={onSendEmail} customStyle={styles.mailIcon}>
          <EmailSvg width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />
        </CustomButton>
        <CustomText text="email" customStyle={styles.actionLabel} />
      </View>

      <View style={styles.actionItem}>
        <CustomButton unstyled onPress={onShare} customStyle={styles.icon}>
          <ShareSvg width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />
        </CustomButton>
        <CustomText text="share" customStyle={styles.actionLabel} />
      </View>
    </View>
  </>
);

export default MatchCardActions;
