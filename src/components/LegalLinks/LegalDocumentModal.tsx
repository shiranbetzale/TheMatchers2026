import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import CloseIcon from '../CloseIcon/CloseIcon';
import CustomButton from '../CustomButton/CustomButton';
import CustomText from '../CustomText/CustomText';
import {LEGAL_CONTENT, LegalDocKey} from '../../data/legalContent';
import Colors from '../../utils/Colors';
import {FontsStyle} from '../../utils/FontsStyle';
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
  const textAlign = isHebrew ? 'right' : 'left';
  const writingDirection = isHebrew ? 'rtl' : 'ltr';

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
          style={StyleSheet.absoluteFill}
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
              <Text style={[styles.meta, {textAlign, writingDirection}]}>
                {doc.meta}
              </Text>

              {doc.blocks.map((block, index) => {
                const key = `${docKey}-${index}`;

                if (block.type === 'heading') {
                  return (
                    <Text
                      key={key}
                      accessibilityRole="header"
                      style={[styles.heading, {textAlign, writingDirection}]}>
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
                          style={[styles.item, {textAlign, writingDirection}]}>
                          {`•  ${item}`}
                        </Text>
                      ))}
                    </View>
                  );
                }

                return (
                  <Text
                    key={key}
                    style={[styles.paragraph, {textAlign, writingDirection}]}>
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

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: Colors.overlay,
  },
  card: {
    width: '100%',
    height: '85%',
    backgroundColor: Colors.white,
    borderRadius: 18,
    padding: 20,
  },
  title: {
    ...FontsStyle.textDecoration,
    color: Colors.darkGreen,
    flex: 1,
  },
  scroll: {
    flex: 1,
    marginTop: 12,
  },
  content: {
    paddingBottom: 16,
  },
  meta: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
    opacity: 0.7,
    marginBottom: 12,
  },
  heading: {
    ...FontsStyle.textDecoration,
    color: Colors.darkGreen,
    marginTop: 14,
    marginBottom: 4,
  },
  paragraph: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
    lineHeight: 22,
    marginBottom: 6,
  },
  list: {
    marginBottom: 6,
  },
  item: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
    lineHeight: 22,
    marginBottom: 4,
  },
});

export default LegalDocumentModal;
