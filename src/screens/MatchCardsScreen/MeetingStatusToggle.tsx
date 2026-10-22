import React from 'react';
import {View} from 'react-native';
import CustomButton from '../../components/CustomButton/CustomButton';
import CustomText from '../../components/CustomText/CustomText';
import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import {styles} from './MatchCardsScreen.style';

type MeetingStatus = NonNullable<MatchCardType['meetingStatus']>;

type MeetingStatusToggleProps = {
  isRTL: boolean;
  meetingStatus?: MatchCardType['meetingStatus'];
  onSelect: (status: MeetingStatus) => void;
};

const MeetingStatusToggle = ({
  isRTL,
  meetingStatus,
  onSelect,
}: MeetingStatusToggleProps) => (
  <View
    style={[styles.meetingStatusRow, isRTL ? styles.rowReverse : styles.row]}>
    <CustomButton
      unstyled
      activeOpacity={0.85}
      style={[
        styles.statusButton,
        meetingStatus === 'available' && styles.statusButtonActive,
      ]}
      onPress={() => onSelect('available')}>
      <View style={styles.statusDot} />
      <CustomText
        text="available"
        customStyle={[
          styles.statusButtonText,
          meetingStatus === 'available' && styles.statusButtonTextActive,
        ]}
      />
    </CustomButton>
    <CustomButton
      unstyled
      activeOpacity={0.85}
      style={[
        styles.statusButton,
        meetingStatus === 'busy' && styles.statusButtonActive,
      ]}
      onPress={() => onSelect('busy')}>
      <View style={styles.statusDot} />
      <CustomText
        text="busy"
        customStyle={[
          styles.statusButtonText,
          meetingStatus === 'busy' && styles.statusButtonTextActive,
        ]}
      />
    </CustomButton>
  </View>
);

export default MeetingStatusToggle;
