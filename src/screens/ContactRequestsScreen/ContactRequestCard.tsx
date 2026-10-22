import React from 'react';
import {Text, View} from 'react-native';
import CustomButton from '../../components/CustomButton/CustomButton';
import CustomText from '../../components/CustomText/CustomText';
import WhiteCard from '../../components/WhiteCard/WhiteCard';
import {useLanguage} from '../../utils/LanguageProvider';
import {styles} from './ContactRequestsScreen.style';
import {
  ContactRequest,
  formatDateTime,
  getPhoneDigits,
  getStatusKey,
  getWhatsAppPhone,
} from './ContactRequestCard.helpers';
import ContactActionsRow from './ContactActionsRow';

export type {ContactRequest} from './ContactRequestCard.helpers';

type ContactRequestCardProps = {
  isUpdating: boolean;
  request: ContactRequest;
  onUpdate: (request: ContactRequest) => void;
};

const ContactRequestCard = ({
  isUpdating,
  onUpdate,
  request,
}: ContactRequestCardProps) => {
  const {t, isRTL} = useLanguage();
  const isHandled = request.status === 'handled';
  const createdAtText = formatDateTime(request.createdAt);
  const phone = getPhoneDigits(request.phone);
  const whatsappPhone = getWhatsAppPhone(request.phone);

  return (
    <WhiteCard customStyle={styles.card}>
      <View style={[styles.cardHeader, isRTL ? styles.rowReverse : styles.row]}>
        <View style={styles.titleBlock}>
          <Text
            accessibilityRole="header"
            style={[
              styles.requestName,
              isRTL ? styles.textRight : styles.textLeft,
            ]}>
            {request.name || t('unknown')}
          </Text>
          {[request.email, request.phone, createdAtText]
            .filter(Boolean)
            .map((value, index) => (
              <Text
                key={`${index}_${value}`}
                style={[
                  styles.requestMeta,
                  isRTL ? styles.textRight : styles.textLeft,
                ]}>
                {value}
              </Text>
            ))}
        </View>

        <View
          style={[
            styles.statusBadge,
            request.status === 'new' && styles.statusBadgeNew,
            isHandled && styles.statusBadgeHandled,
          ]}>
          <CustomText
            text={getStatusKey(request.status)}
            customStyle={styles.statusText}
          />
        </View>
      </View>

      <Text
        style={[
          styles.messageText,
          isRTL ? styles.textRight : styles.textLeft,
        ]}>
        {request.message}
      </Text>

      {!request.emailSent && request.emailError ? (
        <CustomText
          text={`${t('contactRequestEmailFailed')}: ${request.emailError}`}
          customStyle={styles.emailError}
        />
      ) : null}

      <ContactActionsRow
        isRTL={isRTL}
        t={t}
        phone={phone}
        whatsappPhone={whatsappPhone}
        email={request.email}
      />

      <View style={[styles.actions, isRTL ? styles.rowReverse : styles.row]}>
        <CustomButton
          text="markAsReadAndHandled"
          isDisabled={isHandled || isUpdating}
          customStyle={[styles.actionButton, styles.handledButton]}
          onPress={() => onUpdate(request)}
        />
      </View>
    </WhiteCard>
  );
};

export default ContactRequestCard;
