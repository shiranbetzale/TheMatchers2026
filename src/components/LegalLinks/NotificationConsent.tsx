import React from 'react';
import {Pressable, Text, View} from 'react-native';

import {useLanguage} from '../../utils/LanguageProvider';
import Colors from '../../utils/Colors';
import {FontsStyle} from '../../utils/FontsStyle';

type NotificationConsentProps = {
  checked: boolean;
  isMatchmaker: boolean;
  onToggle: () => void;
};

// Shown until accepted once per device. Matchmakers confirm they may notify
// their candidates; candidates agree to receive notifications.
const NotificationConsent = ({
  checked,
  isMatchmaker,
  onToggle,
}: NotificationConsentProps) => {
  const {isRTL, t} = useLanguage();
  const sentence = [
    t(isMatchmaker ? 'notifConsentMatchmaker' : 'notifConsentCandidate'),
    t('notifConsentPrefix').trim(),
  ].join(' ');

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{checked}}
      onPress={onToggle}
      style={{
        flexDirection: isRTL ? 'row-reverse' : 'row',
        alignItems: 'flex-start',
        gap: 12,
        paddingHorizontal: 4,
      }}>
      <View
        style={{
          width: 22,
          height: 22,
          marginTop: 3,
          borderRadius: 6,
          borderWidth: 1.5,
          borderColor: Colors.darkGreen,
          backgroundColor: checked ? Colors.darkGreen : Colors.white,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {checked ? (
          <Text style={{color: Colors.white, fontSize: 14, lineHeight: 16}}>
            ✓
          </Text>
        ) : null}
      </View>

      <Text
        style={{
          ...FontsStyle.text,
          flex: 1,
          color: Colors.darkGreen,
          lineHeight: 22,
          textAlign: isRTL ? 'right' : 'left',
        }}>
        {sentence}
      </Text>
    </Pressable>
  );
};

export default NotificationConsent;
