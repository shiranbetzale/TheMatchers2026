import React from 'react';
import {View} from 'react-native';

import EmailSvg from '../../assets/images/email.svg';
import PhoneSvg from '../../assets/images/phone.svg';
import ShareSvg from '../../assets/images/share.svg';
import WhatsappSvg from '../../assets/images/whatsapp.svg';
import CustomText from '../CustomText/CustomText';
import CustomButton, {BUTTON_ICON_SIZE} from '../CustomButton/CustomButton';
import {styles} from './CurrentCard.style';

type CurrentCardInfoButtonsProps = {
  canSeeCandidatePhone: boolean;
  onMatcherCall: () => void;
  onCandidateCall: () => void;
  onWhatsapp: () => void;
  onSendEmail: () => void;
  onShare: () => void;
};

const CurrentCardInfoButtons = ({
  canSeeCandidatePhone,
  onMatcherCall,
  onCandidateCall,
  onWhatsapp,
  onSendEmail,
  onShare,
}: CurrentCardInfoButtonsProps) => (
  <View style={styles.infoButtons}>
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
      <CustomButton unstyled onPress={onSendEmail} customStyle={styles.icon}>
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
);

export default CurrentCardInfoButtons;
