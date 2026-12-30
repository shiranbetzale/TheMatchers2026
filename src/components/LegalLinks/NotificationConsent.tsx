import React from 'react';
import {Pressable, Text, View} from 'react-native';

import {useLanguage} from '../../utils/LanguageProvider';
import SharedStyles from '../../utils/SharedStyles';
import {styles} from './NotificationConsent.style';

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
      style={[
        styles.container,
        isRTL ? SharedStyles.rowReverse : SharedStyles.row,
      ]}>
      <View style={[styles.checkbox, checked && styles.checked]}>
        {checked ? <Text style={styles.checkmark}>✓</Text> : null}
      </View>

      <Text style={[styles.label, isRTL ? styles.labelRtl : styles.labelLtr]}>
        {sentence}
      </Text>
    </Pressable>
  );
};

export default NotificationConsent;
