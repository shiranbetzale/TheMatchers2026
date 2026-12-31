import React from 'react';
import CustomCheckBox from '../../components/CustomCheckBox/CustomCheckBox';
import CustomAutocomplete from '../../components/CustomAutocomplete/CustomAutocomplete';
import CustomDatePicker from '../../components/CustomDatePicker/CustomDatePicker';
import CustomInput from '../../components/CustomInput/CustomInput';
import CustomRadioButton from '../../components/CustomRadioButton/CustomRadioButton';
import CustomRange from '../../components/CustomRange/CustomRange';
import CustomSelect from '../../components/CustomSelect/CustomSelect';
import CustomSwitch from '../../components/CustomSwitch/CustomSwitch';
import {FormField} from '../FormFields.type';
import {t, getFieldTextKey, translateOptions} from './translate';
import {parseArrayValue, parseRangeValue} from './parseValue';

const generateField = (props: FormField) => {
  const {
    maxLength,
    isSmallSize,
    defaultValue,
    value,
    isRequired,
    maxDate,
    isEditable,
    allowClear,
    errorText,
    minRange,
    maxRange,
    step,
    suggestedRange,
    unsavedNotice,
    isMultiline,
    text,
    keyboardTypeOption,
    inputMode,
    onlyDigits,
    formatWithCommas,
    fieldType,
    options,
    autocompleteSource,
    genderTextLabels,
    contextValues,
    onChangeText,
    onChangeDate,
    handlePress = () => {},
  } = props;
  const translatedText = t(
    getFieldTextKey(text, genderTextLabels, contextValues),
  );
  const fieldText = isRequired ? `* ${translatedText} ` : translatedText;
  const translatedOptions = translateOptions(options, contextValues);
  const checkboxValue = parseArrayValue(value);

  switch (fieldType) {
    case 'input':
      return (
        <CustomInput
          text={fieldText}
          maxLength={maxLength}
          isSmallSize={isSmallSize}
          isMultiline={isMultiline}
          defaultValue={defaultValue}
          value={value}
          placeholder={translatedText}
          isEditable={isEditable}
          errorText={errorText}
          keyboardType={keyboardTypeOption || 'default'}
          inputMode={inputMode}
          onlyDigits={onlyDigits}
          formatWithCommas={formatWithCommas}
          onChangeText={onChangeText}
        />
      );

    case 'radioButton':
      return (
        <CustomRadioButton
          isSmallSize={isSmallSize}
          text={fieldText}
          radiosArray={translatedOptions}
          value={value}
          isEditable={isEditable}
          onSelect={handlePress}
        />
      );

    case 'datePicker':
      return (
        <CustomDatePicker
          text={fieldText}
          value={value}
          maxDate={maxDate}
          isEditable={isEditable}
          onChangeDate={onChangeDate}
        />
      );

    case 'select':
      return (
        <CustomSelect
          text={fieldText}
          value={value}
          isEditable={isEditable}
          allowClear={allowClear}
          onSelect={handlePress}
          options={translatedOptions}
        />
      );

    case 'autocomplete':
      return (
        <CustomAutocomplete
          text={fieldText}
          value={value}
          isSmallSize={isSmallSize}
          isEditable={isEditable}
          options={translatedOptions}
          autocompleteSource={autocompleteSource}
          onChangeText={onChangeText}
          onSelect={handlePress}
        />
      );

    case 'switch':
      return (
        <CustomSwitch
          isSmallSize={isSmallSize}
          text={fieldText}
          value={value}
          isEditable={isEditable}
          handleToggle={handlePress}
        />
      );

    case 'checkbox':
      return (
        <CustomCheckBox
          isSmallSize={isSmallSize}
          text={fieldText}
          options={translatedOptions}
          value={checkboxValue}
          isEditable={isEditable}
          onChange={(option, isSelected) => {
            const optionValue = String(option.id);
            const nextValue = isSelected
              ? Array.from(new Set([...checkboxValue, optionValue]))
              : checkboxValue.filter(
                  item =>
                    item !== optionValue &&
                    item !== option.label &&
                    item !== option.name,
                );

            onChangeText?.(JSON.stringify(nextValue));
          }}
        />
      );

    case 'range':
      return (
        <CustomRange
          isSmallSize={isSmallSize}
          text={fieldText}
          step={step || 0}
          minRange={minRange || 0}
          maxRange={maxRange || 0}
          value={parseRangeValue(
            value || (suggestedRange && JSON.stringify(suggestedRange)),
            minRange || 0,
            maxRange || 0,
          )}
          unsavedNotice={unsavedNotice}
          onChange={nextValue => onChangeText?.(JSON.stringify(nextValue))}
        />
      );

    default:
      return null;
  }
};

export default generateField;
