import React from 'react';
import {Linking, View} from 'react-native';

import EmailSvg from '../../assets/images/email.svg';
import PhoneSvg from '../../assets/images/phone.svg';
import WhatsappSvg from '../../assets/images/whatsapp.svg';
import CustomButton, {
  BUTTON_ICON_SIZE,
} from '../../components/CustomButton/CustomButton';
import {styles} from './ContactRequestsScreen.style';

type ContactActionsRowProps = {
  isRTL: boolean;
  t: (key: string) => string;
  phone: string;
  whatsappPhone: string;
  email?: string;
};

const openContactUrl = (url: string) => {
  Linking.openURL(url).catch(() => undefined);
};

const ContactActionsRow = ({isRTL, t, phone, whatsappPhone, email}: ContactActionsRowProps) => (
  <View style={[styles.contactActions, isRTL ? styles.rowReverse : styles.row]}>
    {phone ? (
      <CustomButton
        unstyled
        accessibilityLabel={t('call')}
        customStyle={styles.contactAction}
        onPress={() => openContactUrl(`tel:${phone}`)}>
        <PhoneSvg width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />
      </CustomButton>
    ) : null}

    {whatsappPhone ? (
      <CustomButton
        unstyled
        accessibilityLabel={t('whatsapp')}
        customStyle={styles.contactAction}
        onPress={() => openContactUrl(`whatsapp://send?phone=${whatsappPhone}`)}>
        <WhatsappSvg width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />
      </CustomButton>
    ) : null}

    {email ? (
      <CustomButton
        unstyled
        accessibilityLabel={t('email')}
        customStyle={styles.contactAction}
        onPress={() => openContactUrl(`mailto:${email.trim()}`)}>
        <EmailSvg width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />
      </CustomButton>
    ) : null}
  </View>
);

export default ContactActionsRow;
