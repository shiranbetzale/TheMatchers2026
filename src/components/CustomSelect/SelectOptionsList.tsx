import React from 'react';
import {ScrollView} from 'react-native';

import CustomButton from '../CustomButton/CustomButton';
import CustomText from '../CustomText/CustomText';
import {Option} from '../../utils/FormFields.type';
import {styles} from './CustomSelect.style';

type SelectOptionsListProps = {
  options: Option[];
  text: string;
  isRTL: boolean;
  t: (key: string) => string;
  displayOption?: Option;
  onSelect: (option: Option) => void;
};

const SelectOptionsList = ({
  options,
  text,
  isRTL,
  t,
  displayOption,
  onSelect,
}: SelectOptionsListProps) => (
  <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="always">
    {options.map(option => (
      <CustomButton
        unstyled
        accessibilityLabel={`${t(text)}: ${t(option.label)}`}
        accessibilityRole="radio"
        accessibilityState={{selected: option === displayOption}}
        key={`${option.name}_${option.id}_${option.value || option.label}`}
        style={styles.option}
        onPress={() => onSelect(option)}>
        <CustomText
          text={option.label}
          customStyle={[
            styles.optionText,
            isRTL ? styles.textRight : styles.textLeft,
          ]}
        />
      </CustomButton>
    ))}
  </ScrollView>
);

export default SelectOptionsList;
