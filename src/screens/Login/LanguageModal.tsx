import React from 'react';
import {Text, View} from 'react-native';

import CloseIcon from '../../components/CloseIcon/CloseIcon';
import CustomButton from '../../components/CustomButton/CustomButton';
import CustomModal from '../../components/CustomModal/CustomModal';
import CustomText from '../../components/CustomText/CustomText';
import {styles} from './Login.style';

const LANGUAGES = [
  {code: 'he', label: 'עברית'},
  {code: 'en', label: 'English'},
];

type LanguageModalProps = {
  visible: boolean;
  language: string;
  changeLanguage: (code: string) => void;
  t: (key: string) => string;
  onClose: () => void;
};

const LanguageModal = ({
  visible,
  language,
  changeLanguage,
  t,
  onClose,
}: LanguageModalProps) => (
  <CustomModal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
    <CustomButton
      unstyled
      style={styles.modalOverlay}
      activeOpacity={1}
      onPressOut={onClose}>
      <View style={styles.modalContent}>
        <View style={styles.codeModalHeader}>
          <CustomText text="selectLanguage" customStyle={styles.modalTitle} />
          <CustomButton
            unstyled
            accessibilityLabel={t('close')}
            style={styles.codeModalCloseButton}
            onPress={onClose}>
            <CloseIcon />
          </CustomButton>
        </View>
        <View style={styles.languageOptions}>
          {LANGUAGES.map(item => {
            const isSelected = language === item.code;

            return (
              <CustomButton
                unstyled
                key={item.code}
                accessibilityRole="radio"
                accessibilityState={{selected: isSelected}}
                style={[
                  styles.modalOption,
                  isSelected && styles.modalOptionSelected,
                ]}
                onPress={async () => {
                  await changeLanguage(item.code);
                  onClose();
                }}>
                <Text
                  style={[
                    styles.modalOptionText,
                    isSelected && styles.modalOptionTextSelected,
                  ]}>
                  {item.label}
                </Text>
                <Text
                  style={[
                    styles.languageCode,
                    isSelected && styles.modalOptionTextSelected,
                  ]}>
                  {item.code.toUpperCase()}
                </Text>
              </CustomButton>
            );
          })}
        </View>
      </View>
    </CustomButton>
  </CustomModal>
);

export default LanguageModal;
