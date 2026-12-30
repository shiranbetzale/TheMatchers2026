import React from 'react';
import {Modal, Pressable, ScrollView, Text, View} from 'react-native';

import CloseIcon from '../CloseIcon/CloseIcon';
import CustomButton from '../CustomButton/CustomButton';
import CustomText from '../CustomText/CustomText';
import {LEGAL_CONTENT, LegalDocKey} from '../../data/legalContent';
import {styles} from './LegalDocumentModal.style';
import {useLanguage} from '../../utils/LanguageProvider';
import SharedStyles from '../../utils/SharedStyles';

type LegalDocumentModalProps = {
  docKey: LegalDocKey | null;
  onClose: () => void;
};

const TITLE_KEYS: Record<LegalDocKey, string> = {
  terms: 'terms',
  privacy: 'privacyPolicy',
};

const LegalDocumentModal = ({docKey, onClose}: LegalDocumentModalProps) => {
  const {language, isRTL} = useLanguage();
  const lang = language === 'en' ? 'en' : 'he';
  const isHebrew = lang === 'he';
  const directionStyle = isHebrew ? styles.rtl : styles.ltr;

  const doc = docKey ? LEGAL_CONTENT[docKey][lang] : null;

  return (
    <Modal
      transparent
      visible={docKey !== null}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        {/* Backdrop sits behind the card, so the card never sits inside a touchable. */}
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel="close"
        />

        <View style={styles.card}>
          {docKey ? (
            <View
              style={[
                SharedStyles.modalHeader,
                isRTL ? SharedStyles.rowReverse : SharedStyles.row,
              ]}>
              <CustomText
                accessibilityRole="header"
                text={TITLE_KEYS[docKey]}
                customStyle={styles.title}
              />
              <CustomButton
                unstyled
                accessibilityLabel="close"
                customStyle={SharedStyles.modalCloseButton}
                icon={<CloseIcon />}
                onPress={onClose}
              />
            </View>
          ) : null}

          {doc ? (
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.content}
              showsVerticalScrollIndicator
              nestedScrollEnabled>
              <Text style={[styles.meta, directionStyle]}>{doc.meta}</Text>

              {doc.blocks.map((block, index) => {
                const key = `${docKey}-${index}`;

                if (block.type === 'heading') {
                  return (
                    <Text
                      key={key}
                      accessibilityRole="header"
                      style={[styles.heading, directionStyle]}>
                      {block.text}
                    </Text>
                  );
                }

                if (block.type === 'list') {
                  return (
                    <View key={key} style={styles.list}>
                      {block.items.map((item, itemIndex) => (
                        <Text
                          key={`${key}-${itemIndex}`}
                          style={[styles.item, directionStyle]}>
                          {`•  ${item}`}
                        </Text>
                      ))}
                    </View>
                  );
                }

                return (
                  <Text key={key} style={[styles.paragraph, directionStyle]}>
                    {block.text}
                  </Text>
                );
              })}
            </ScrollView>
          ) : null}
        </View>
      </View>
    </Modal>
  );
};

export default LegalDocumentModal;
