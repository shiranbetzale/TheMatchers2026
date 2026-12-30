import React, {useState} from 'react';
import {Text, View} from 'react-native';

import CustomText from '../CustomText/CustomText';
import LegalDocumentModal from './LegalDocumentModal';
import {LegalDocKey} from '../../data/legalContent';
import {useLanguage} from '../../utils/LanguageProvider';
import Colors from '../../utils/Colors';
import {FontsStyle} from '../../utils/FontsStyle';

const LegalLinks = () => {
  const {isRTL, t} = useLanguage();
  const [openDoc, setOpenDoc] = useState<LegalDocKey | null>(null);

  const linkStyle = {
    ...FontsStyle.text,
    color: Colors.darkGreen,
    textDecorationLine: 'underline' as const,
  };

  return (
    <View style={{alignItems: 'center', marginTop: 12}}>
      <CustomText
        text="legalAgreement"
        customStyle={{color: Colors.darkGreen, textAlign: 'center'}}
      />
      <View
        style={{
          flexDirection: isRTL ? 'row-reverse' : 'row',
          flexWrap: 'wrap',
          justifyContent: 'center',
        }}>
        <Text
          accessibilityRole="link"
          style={linkStyle}
          onPress={() => setOpenDoc('terms')}>
          {t('terms')}
        </Text>
        <Text style={{...linkStyle, textDecorationLine: 'none'}}>
          {` ${t('legalAnd')} `}
        </Text>
        <Text
          accessibilityRole="link"
          style={linkStyle}
          onPress={() => setOpenDoc('privacy')}>
          {t('privacyPolicy')}
        </Text>
      </View>

      <LegalDocumentModal docKey={openDoc} onClose={() => setOpenDoc(null)} />
    </View>
  );
};

export default LegalLinks;
