import React from 'react';
import {View} from 'react-native';

import CloseIcon from '../../components/CloseIcon/CloseIcon';
import CustomButton from '../../components/CustomButton/CustomButton';
import CustomInput from '../../components/CustomInput/CustomInput';
import CustomModal from '../../components/CustomModal/CustomModal';
import CustomText from '../../components/CustomText/CustomText';
import {styles} from './Login.style';

type CandidateCodeModalProps = {
  visible: boolean;
  code: string;
  isFallbackCode: boolean;
  resendCooldown: number;
  isSubmitting: boolean;
  isRTL: boolean;
  t: (key: string) => string;
  onClose: () => void;
  onChangeCode: (value: string) => void;
  onResendCode: () => void;
  onVerifyCode: () => void;
};

const CandidateCodeModal = ({
  visible,
  code,
  isFallbackCode,
  resendCooldown,
  isSubmitting,
  isRTL,
  t,
  onClose,
  onChangeCode,
  onResendCode,
  onVerifyCode,
}: CandidateCodeModalProps) => (
  <CustomModal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
    <View style={styles.codeModalOverlay}>
      <View style={styles.codeModalContent}>
        <View style={styles.codeModalHeader}>
          <CustomText text="candidateCodeTitle" customStyle={styles.codeModalTitle} />
          <CustomButton
            variant="icon"
            accessibilityLabel={t('close')}
            style={styles.codeModalCloseButton}
            onPress={onClose}>
            <CloseIcon />
          </CustomButton>
        </View>

        <CustomText
          text={
            isFallbackCode ? 'candidateFallbackCodeSubtitle' : 'candidateCodeSubtitle'
          }
          customStyle={[
            styles.codeModalSubtitle,
            isRTL ? styles.textRight : styles.textLeft,
          ]}
        />

        <View style={styles.space}>
          <CustomInput
            placeholder="candidateCodePlaceholder"
            keyboardType="number-pad"
            inputMode="numeric"
            onlyDigits
            maxLength={10}
            value={code}
            onChangeText={onChangeCode}
          />
        </View>

        {!isFallbackCode && (
          <View style={styles.verificationAlternatives}>
            <CustomButton
              variant="ghost"
              text={
                resendCooldown > 0
                  ? `${t('resendSms')} (${resendCooldown})`
                  : t('resendSms')
              }
              onPress={onResendCode}
              isDisabled={isSubmitting || resendCooldown > 0}
              customStyle={styles.resendButton}
              customTextStyle={styles.resendButtonText}
            />
          </View>
        )}

        <View
          style={[styles.codeModalActions, isRTL ? styles.rowReverse : styles.row]}>
          <CustomButton
            variant="secondary"
            text="cancel"
            onPress={onClose}
            isDisabled={isSubmitting}
            customStyle={styles.codeCancelButton}
            customTextStyle={styles.codeCancelButtonText}
          />
          <CustomButton
            text="confirm"
            onPress={onVerifyCode}
            isDisabled={isSubmitting}
            customStyle={styles.codeConfirmButton}
            customTextStyle={styles.codeConfirmButtonText}
          />
        </View>
      </View>
    </View>
  </CustomModal>
);

export default CandidateCodeModal;
