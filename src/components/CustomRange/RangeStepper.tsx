import React from 'react';
import {TextInput, View} from 'react-native';

import CustomButton from '../CustomButton/CustomButton';
import CustomText from '../CustomText/CustomText';
import {styles} from './CustomRange.style';

type RangeStepperProps = {
  index: 0 | 1;
  value: number;
  inputValue: string;
  canDecrease: boolean;
  canIncrease: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
  onChangeInput: (index: 0 | 1, value: string) => void;
  onBlurInput: (index: 0 | 1) => void;
};

const RangeStepper = ({
  index,
  value,
  inputValue,
  canDecrease,
  canIncrease,
  onDecrease,
  onIncrease,
  onChangeInput,
  onBlurInput,
}: RangeStepperProps) => (
  <View style={styles.stepper}>
    <CustomButton
      unstyled
      disabled={!canDecrease}
      onPress={onDecrease}
      style={[styles.stepButton, !canDecrease && styles.stepButtonDisabled]}>
      <CustomText text="-" customStyle={styles.stepButtonText} />
    </CustomButton>
    <TextInput
      value={inputValue ?? String(value)}
      onChangeText={nextValue => onChangeInput(index, nextValue)}
      onBlur={() => onBlurInput(index)}
      keyboardType="number-pad"
      inputMode="numeric"
      selectTextOnFocus
      style={styles.stepValue}
    />
    <CustomButton
      unstyled
      disabled={!canIncrease}
      onPress={onIncrease}
      style={[styles.stepButton, !canIncrease && styles.stepButtonDisabled]}>
      <CustomText text="+" customStyle={styles.stepButtonText} />
    </CustomButton>
  </View>
);

export default RangeStepper;
