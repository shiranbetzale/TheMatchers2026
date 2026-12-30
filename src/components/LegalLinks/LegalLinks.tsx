import React, {useState} from 'react';
import {Text, View} from 'react-native';

import CustomText from '../CustomText/CustomText';
import LegalDocumentModal from './LegalDocumentModal';
import {LegalDocKey} from '../../data/legalContent';
import {useLanguage} from '../../utils/LanguageProvider';
import SharedStyles from '../../utils/SharedStyles';
import {styles} from './LegalLinks.style';

const LegalLinks = () => {
  const {isRTL, t} = useLanguage();
  const [openDoc, setOpenDoc] = useState<LegalDocKey | null>(null);

  return (
    <View style={styles.container}>
      <CustomText text="legalAgreement" customStyle={styles.agreement} />
      <View
        style={[
          styles.links,
          isRTL ? SharedStyles.rowReverse : SharedStyles.row,
        ]}>
        <Text
          accessibilityRole="link"
          style={styles.link}
          onPress={() => setOpenDoc('terms')}>
          {t('terms')}
        </Text>
        <Text style={styles.separator}>{` ${t('legalAnd')} `}</Text>
        <Text
          accessibilityRole="link"
          style={styles.link}
          onPress={() => setOpenDoc('privacy')}>
          {t('privacyPolicy')}
        </Text>
      </View>

      <LegalDocumentModal docKey={openDoc} onClose={() => setOpenDoc(null)} />
    </View>
  );
};

export default LegalLinks;
