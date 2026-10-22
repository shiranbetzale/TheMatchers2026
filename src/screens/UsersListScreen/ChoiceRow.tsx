import React from 'react';
import {View} from 'react-native';

import CustomButton from '../../components/CustomButton/CustomButton';
import CustomText from '../../components/CustomText/CustomText';
import CheckIcon from '../../components/CheckIcon/CheckIcon';
import Colors from '../../utils/Colors';
import {styles} from './UsersListScreen.style';

type ChoiceRowProps = {
  titleKey: string;
  options: string[];
  value: string;
  onSelect: (nextValue: any) => void;
  isRTL: boolean;
  t: (key: string) => string;
};

const ChoiceRow = ({titleKey, options, value, onSelect, isRTL, t}: ChoiceRowProps) => (
  <View style={styles.choiceRow}>
    <CustomText text={titleKey} customStyle={styles.choiceLabel} />
    <View style={[styles.choiceOptions, isRTL ? styles.rowReverse : styles.row]}>
      {options.map(option => {
        const isActive = value === option;
        return (
          <CustomButton
            unstyled
            key={option}
            accessibilityLabel={`${t(titleKey)}: ${t(option)}`}
            accessibilityRole="radio"
            accessibilityState={{selected: isActive}}
            onPress={() => onSelect(option)}
            style={[styles.choiceChip, isActive && styles.choiceChipActive]}>
            {isActive ? (
              <CheckIcon color={Colors.premiumLine} size={16} />
            ) : null}
            <CustomText
              text={option}
              customStyle={[
                styles.choiceChipText,
                isActive && styles.choiceChipTextActive,
              ]}
            />
          </CustomButton>
        );
      })}
    </View>
  </View>
);

export default ChoiceRow;
