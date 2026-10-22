import React from 'react';
import {TextInput, View} from 'react-native';
import {useLanguage} from '../../utils/LanguageProvider';
import CustomText from '../CustomText/CustomText';
import CustomButton from '../CustomButton/CustomButton';
import CloseIcon from '../CloseIcon/CloseIcon';
import {styles} from './CustomAutocomplete.style';
import {CustomAutocompleteType} from './CustomAutocomplete.type';
import Colors from '../../utils/Colors';
import {useAutocompleteOptions} from './useAutocompleteOptions';
import SuggestionsPanel from './SuggestionsPanel';

const CustomAutocomplete = (props: CustomAutocompleteType) => {
  const {
    text,
    value,
    options = [],
    autocompleteSource,
    isSmallSize = false,
    isEditable = true,
    onChangeText = () => {},
    onSelect = () => {},
  } = props;

  const {isRTL, t} = useLanguage();

  const {
    isOpen,
    setIsOpen,
    isLoading,
    filteredOptions,
    valueText,
    setSelectedText,
    handleSelect,
    handleClear,
    handleBlur,
    inputRef,
  } = useAutocompleteOptions({
    value,
    options,
    autocompleteSource,
    isEditable,
    onChangeText,
    onSelect,
  });

  return (
    <View
      style={[
        isSmallSize ? styles.smallContainer : styles.container,
        isRTL ? styles.rowReverse : styles.row,
      ]}>
      <View style={styles.labelWrapper}>
        <CustomText
          text={text}
          customStyle={[
            styles.label,
            isRTL ? styles.textRight : styles.textLeft,
          ]}
        />
      </View>

      <View style={styles.inputWrapper}>
        <TextInput
          ref={inputRef}
          style={[
            isSmallSize ? styles.smallInput : styles.input,
            styles.baseInput,
            isRTL ? styles.textRight : styles.textLeft,
            !isEditable && styles.readOnlyInput,
          ]}
          editable={isEditable}
          value={valueText}
          placeholder={t('selectPlaceholder')}
          placeholderTextColor={Colors.placeholder}
          onFocus={() => setIsOpen(true)}
          onBlur={handleBlur}
          onChangeText={nextValue => {
            setSelectedText(nextValue);
            onChangeText(nextValue);
            setIsOpen(true);
          }}
        />

        {isEditable && valueText ? (
          <CustomButton
            unstyled
            accessibilityLabel={t('clearSelection')}
            hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
            style={[styles.clearButton, isRTL && styles.clearButtonRtl]}
            onPress={handleClear}>
            <CloseIcon color={Colors.inkMuted} size={14} />
          </CustomButton>
        ) : null}

        {isEditable && isOpen && (
          <SuggestionsPanel
            isRTL={isRTL}
            isLoading={isLoading}
            filteredOptions={filteredOptions}
            onSelect={handleSelect}
          />
        )}
      </View>
    </View>
  );
};

export default CustomAutocomplete;
