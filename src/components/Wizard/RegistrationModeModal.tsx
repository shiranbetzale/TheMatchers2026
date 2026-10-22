import React from 'react';
import {View} from 'react-native';
import CustomButton, {BUTTON_ICON_SIZE} from '../CustomButton/CustomButton';
import CustomModal from '../CustomModal/CustomModal';
import CloseIcon from '../CloseIcon/CloseIcon';
import CustomText from '../CustomText/CustomText';
import MoreInfoIcon from '../../assets/images/moreInfo.svg';
import Colors from '../../utils/Colors';
import {useLanguage} from '../../utils/LanguageProvider';
import {styles} from './Wizard.style';

type RegistrationModeModalProps = {
  onSelectSingle: () => void;
  onSelectMultiple: () => void;
};

const RegistrationModeModal = ({
  onSelectSingle,
  onSelectMultiple,
}: RegistrationModeModalProps) => {
  const {t, isRTL} = useLanguage();

  return (
    <View style={styles.commitmentGateScreen}>
      <CustomModal
        transparent
        visible
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => undefined}>
        <View style={styles.commitmentOverlay}>
          <View style={styles.registrationModeModal}>
            <CustomButton
              variant="icon"
              accessibilityLabel={t('close')}
              customStyle={styles.registrationModeClose}
              onPress={onSelectSingle}>
              <CloseIcon />
            </CustomButton>
            <View style={styles.registrationModeIconWrap}>
              <MoreInfoIcon
                width={BUTTON_ICON_SIZE}
                height={BUTTON_ICON_SIZE}
                fill={Colors.info}
              />
            </View>
            <CustomText
              text="registrationModeTitle"
              customStyle={styles.registrationModeTitle}
            />
            <CustomText
              text="registrationModeDescription"
              customStyle={styles.registrationModeDescription}
            />
            <View
              style={[
                styles.registrationModeActions,
                isRTL ? styles.rowReverse : styles.row,
              ]}>
              <CustomButton
                variant="primary"
                text="multipleRegistration"
                customStyle={styles.registrationModeButton}
                onPress={onSelectMultiple}
              />
              <CustomButton
                variant="secondary"
                text="singleRegistration"
                customStyle={styles.registrationModeButton}
                onPress={onSelectSingle}
              />
            </View>
          </View>
        </View>
      </CustomModal>
    </View>
  );
};

export default RegistrationModeModal;
