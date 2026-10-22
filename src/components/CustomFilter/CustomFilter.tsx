import React from 'react';
import {ScrollView, View} from 'react-native';
import generateField from '../../utils/GenerateField';
import CustomButton from '../CustomButton/CustomButton';
import CustomText from '../CustomText/CustomText';
import {filterStyles as styles} from '../SelectionPanelStyles';
import {CustomFilterType} from './CustomFilter.type';
import {useCustomFilterState} from './useCustomFilterState';

const CustomFilter = (props: CustomFilterType) => {
  const {
    values = {},
    isMyCards = false,
    matcherName,
    nameOptions = [],
    matcherOptions = [],
    onApply = () => {},
    onReset = () => {},
  } = props;

  const {filterFields, handleApply, handleReset} = useCustomFilterState({
    values,
    isMyCards,
    matcherName,
    nameOptions,
    matcherOptions,
    onApply,
    onReset,
  });

  return (
    <View style={styles.container}>
      <View style={styles.panel}>
        <View style={styles.header}>
          <CustomText text="filter" customStyle={styles.title} />
        </View>

        <ScrollView
          style={styles.fieldsScroll}
          contentContainerStyle={styles.fields}
          keyboardShouldPersistTaps="handled">
          {filterFields.map(field => (
            <View
              key={field.id}
              style={[
                styles.filterField,
                field.fieldType === 'range' && styles.rangeField,
              ]}>
              {generateField(field)}
            </View>
          ))}
        </ScrollView>

        <View style={styles.actions}>
          <CustomButton
            customStyle={styles.actionButton}
            customTextStyle={styles.actionButtonText}
            text="startSearch"
            onPress={handleApply}
          />
          <CustomButton
            variant="secondary"
            customStyle={styles.resetButton}
            customTextStyle={styles.resetButtonText}
            text="reset"
            onPress={handleReset}
          />
        </View>
      </View>
    </View>
  );
};

export default CustomFilter;
