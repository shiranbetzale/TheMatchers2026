import React from 'react';
import {Text, View} from 'react-native';
import CustomButton, {
  BUTTON_ICON_SIZE,
} from '../../components/CustomButton/CustomButton';
import CustomText from '../../components/CustomText/CustomText';
import ClockSvg from '../../assets/images/clock.svg';
import DatePickerSvg from '../../assets/images/datePicker.svg';
import {styles} from './MatchCardsScreen.style';
import TimePickerInline from './TimePickerInline';

type MeetingScheduleFieldsProps = {
  isRTL: boolean;
  t: (key: string) => string;
  currentMeetingDateText: string;
  onOpenDatePicker: () => void;
  hasInvalidMeetingTime: boolean;
  hasPastMeetingDateTime: boolean;
  currentMeetingTimeText: string;
  onOpenTimePicker: () => void;
  isMeetingTimeOpen: boolean;
  timePickerValue: string;
  selectedHour: number;
  selectedMinute: number;
  onAdjustTime: (field: 'hour' | 'minute', step: number) => void;
  onConfirmTime: () => void;
};

const MeetingScheduleFields = ({
  isRTL,
  t,
  currentMeetingDateText,
  onOpenDatePicker,
  hasInvalidMeetingTime,
  hasPastMeetingDateTime,
  currentMeetingTimeText,
  onOpenTimePicker,
  isMeetingTimeOpen,
  timePickerValue,
  selectedHour,
  selectedMinute,
  onAdjustTime,
  onConfirmTime,
}: MeetingScheduleFieldsProps) => (
  <>
    <View style={styles.fieldGroup}>
      <CustomText
        text="meetingDate"
        customStyle={[
          styles.fieldLabel,
          isRTL ? styles.textRight : styles.textLeft,
        ]}
      />
      <CustomButton
        unstyled
        activeOpacity={0.85}
        style={[styles.meetingField, isRTL ? styles.rowReverse : styles.row]}
        onPress={onOpenDatePicker}>
        <View style={styles.meetingIconBox}>
          <DatePickerSvg width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />
        </View>
        <Text
          style={[
            styles.meetingFieldText,
            isRTL ? styles.textRight : styles.textLeft,
          ]}>
          {currentMeetingDateText === 'meetingDate'
            ? t('meetingDate')
            : currentMeetingDateText}
        </Text>
      </CustomButton>
    </View>
    <View style={styles.fieldGroup}>
      <CustomText
        text="meetingTime"
        customStyle={[
          styles.fieldLabel,
          isRTL ? styles.textRight : styles.textLeft,
        ]}
      />
      <CustomButton
        unstyled
        activeOpacity={0.85}
        style={[
          styles.meetingField,
          isRTL ? styles.rowReverse : styles.row,
          hasInvalidMeetingTime && styles.invalidMeetingField,
        ]}
        onPress={onOpenTimePicker}>
        <View style={styles.meetingIconBox}>
          <ClockSvg width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />
        </View>
        <Text
          style={[
            styles.meetingFieldText,
            currentMeetingTimeText !== 'meetingTime' && styles.meetingTimeText,
            isRTL ? styles.textRight : styles.textLeft,
          ]}>
          {currentMeetingTimeText === 'meetingTime'
            ? t('meetingTime')
            : currentMeetingTimeText}
        </Text>
      </CustomButton>
    </View>
    {isMeetingTimeOpen && (
      <TimePickerInline
        timePickerValue={timePickerValue}
        selectedHour={selectedHour}
        selectedMinute={selectedMinute}
        onAdjust={onAdjustTime}
        onConfirm={onConfirmTime}
      />
    )}
    {hasInvalidMeetingTime && (
      <CustomText text="invalidMeetingTime" customStyle={styles.validationText} />
    )}
    {hasPastMeetingDateTime && (
      <CustomText text="meetingTimeInPast" customStyle={styles.validationText} />
    )}
  </>
);

export default MeetingScheduleFields;
