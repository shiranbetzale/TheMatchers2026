import React from 'react';
import CustomButton from '../CustomButton/CustomButton';
import CustomModal from '../CustomModal/CustomModal';
import CloseIcon from '../CloseIcon/CloseIcon';
import {Keyboard, View} from 'react-native';
import {styles} from './CustomSelect.style';
import {CustomSelectType} from './CustomSelect.type';
import CustomText from '../CustomText/CustomText';
import Colors from '../../utils/Colors';
import {useLanguage} from '../../utils/LanguageProvider';
import {useSelectState} from './useSelectState';
import SelectOptionsList from './SelectOptionsList';

const CustomSelect = (props: CustomSelectType) => {
  const {
    isEditable = true,
    allowClear = false,
    layout = 'row',
    onSelect,
    options,
    presentation = 'modal',
    text,
    value,
  } = props;
  const {isRTL, t} = useLanguage();
  const isColumnLayout = layout === 'column';
  const canClear = Boolean(allowClear && isEditable && String(value || ''));

  const {isOpen, setIsOpen, displayOption, handleSelect, handleClear} =
    useSelectState({value, options, onSelect});

  const optionsList = (
    <SelectOptionsList
      options={options}
      text={text}
      isRTL={isRTL}
      t={t}
      displayOption={displayOption}
      onSelect={handleSelect}
    />
  );

  return (
    <View
      style={[
        styles.container,
        isColumnLayout ? styles.column : isRTL ? styles.rowReverse : styles.row,
      ]}>
      <View
        style={[
          styles.labelWrapper,
          isColumnLayout && styles.labelWrapperColumn,
        ]}>
        <CustomText
          text={text}
          customStyle={[
            styles.label,
            isRTL ? styles.textRight : styles.textLeft,
          ]}
        />
      </View>

      <CustomButton
        unstyled
        accessibilityLabel={`${t(text)}: ${t(
          String(displayOption?.label || value || 'selectPlaceholder'),
        )}`}
        accessibilityRole="button"
        accessibilityState={{disabled: !isEditable, expanded: isOpen}}
        style={[
          styles.select,
          isColumnLayout && styles.selectColumn,
          !isEditable && styles.readOnlySelect,
        ]}
        activeOpacity={0.8}
        disabled={!isEditable}
        onPress={() => {
          // Otherwise a focused text input gets focus back when the list closes.
          Keyboard.dismiss();
          setIsOpen(true);
        }}>
        <View style={[styles.selectContent, isRTL && styles.rowReverse]}>
          <CustomText
            text={displayOption?.label || value || 'selectPlaceholder'}
            customStyle={[
              styles.selectText,
              styles.selectContentText,
              isRTL ? styles.textRight : styles.textLeft,
            ]}
          />
          {canClear && (
            <CustomButton
              unstyled
              accessibilityRole="button"
              accessibilityLabel={t('clearSelection')}
              hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
              style={styles.clearButton}
              onPress={handleClear}>
              <CloseIcon color={Colors.inkMuted} size={14} />
            </CustomButton>
          )}
        </View>
      </CustomButton>

      {presentation === 'inline' ? (
        isEditable && isOpen ? (
          <View style={styles.inlineOptionsContainer}>{optionsList}</View>
        ) : null
      ) : (
        <CustomModal
          transparent
          visible={isEditable && isOpen}
          animationType="fade"
          onRequestClose={() => setIsOpen(false)}>
          <CustomButton
            unstyled
            style={styles.overlay}
            activeOpacity={1}
            onPressOut={() => setIsOpen(false)}>
            <View style={styles.optionsContainer}>{optionsList}</View>
          </CustomButton>
        </CustomModal>
      )}
    </View>
  );
};

export default CustomSelect;
