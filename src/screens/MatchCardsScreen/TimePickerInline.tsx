import React from 'react';
import {Text, View} from 'react-native';
import CustomButton from '../../components/CustomButton/CustomButton';
import CustomText from '../../components/CustomText/CustomText';
import {formatTimePart} from '../../utils/generalFunction';
import {styles} from './MatchCardsScreen.style';

type TimePickerInlineProps = {
  timePickerValue: string;
  selectedHour: number;
  selectedMinute: number;
  onAdjust: (field: 'hour' | 'minute', step: number) => void;
  onConfirm: () => void;
};

const TimePickerInline = ({
  timePickerValue,
  selectedHour,
  selectedMinute,
  onAdjust,
  onConfirm,
}: TimePickerInlineProps) => (
  <View style={styles.inlineTimePicker}>
    <Text style={styles.timePickerValue}>{timePickerValue}</Text>

    <View style={styles.timePickerColumns}>
      <View style={styles.timePickerColumn}>
        <CustomText text="minutes" customStyle={styles.timePickerLabel} />
        <CustomButton
          unstyled
          style={styles.timePickerButton}
          onPress={() => onAdjust('minute', 5)}>
          <CustomText text="+" customStyle={styles.timePickerButtonText} />
        </CustomButton>
        <Text style={styles.timePickerPart}>
          {formatTimePart(selectedMinute)}
        </Text>
        <CustomButton
          unstyled
          style={styles.timePickerButton}
          onPress={() => onAdjust('minute', -5)}>
          <CustomText text="-" customStyle={styles.timePickerButtonText} />
        </CustomButton>
      </View>

      <View style={styles.timePickerSeparator} />

      <View style={styles.timePickerColumn}>
        <CustomText text="hour" customStyle={styles.timePickerLabel} />
        <CustomButton
          unstyled
          style={styles.timePickerButton}
          onPress={() => onAdjust('hour', 1)}>
          <CustomText text="+" customStyle={styles.timePickerButtonText} />
        </CustomButton>
        <Text style={styles.timePickerPart}>
          {formatTimePart(selectedHour)}
        </Text>
        <CustomButton
          unstyled
          style={styles.timePickerButton}
          onPress={() => onAdjust('hour', -1)}>
          <CustomText text="-" customStyle={styles.timePickerButtonText} />
        </CustomButton>
      </View>
    </View>

    <CustomButton
      text="confirmTime"
      customStyle={styles.timePickerConfirmButton}
      customTextStyle={styles.modalSaveText}
      onPress={onConfirm}
    />
  </View>
);

export default TimePickerInline;
