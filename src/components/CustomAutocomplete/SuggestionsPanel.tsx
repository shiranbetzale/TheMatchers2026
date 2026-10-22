import React from 'react';
import {ScrollView, View} from 'react-native';

import CustomButton from '../CustomButton/CustomButton';
import CustomText from '../CustomText/CustomText';
import {Option} from '../../utils/FormFields.type';
import {styles} from './CustomAutocomplete.style';

type SuggestionsPanelProps = {
  isRTL: boolean;
  isLoading: boolean;
  filteredOptions: Option[];
  onSelect: (option: Option) => void;
};

const SuggestionsPanel = ({
  isRTL,
  isLoading,
  filteredOptions,
  onSelect,
}: SuggestionsPanelProps) => (
  <View style={styles.suggestionsPanel}>
    {isLoading ? (
      <View style={styles.emptyItem}>
        <CustomText
          text="loading"
          customStyle={[styles.emptyText, isRTL ? styles.textRight : styles.textLeft]}
        />
      </View>
    ) : filteredOptions.length > 0 ? (
      <ScrollView
        style={styles.suggestionsScroll}
        contentContainerStyle={styles.suggestionsScrollContent}
        keyboardShouldPersistTaps="always"
        nestedScrollEnabled
        scrollEnabled
        showsVerticalScrollIndicator>
        {filteredOptions.map(option => (
          <CustomButton
            unstyled
            key={`${option.name}_${option.id}_${option.label}`}
            onPress={() => onSelect(option)}
            style={styles.suggestionItem}>
            <CustomText
              text={String(option.label || '')}
              customStyle={[
                styles.suggestionText,
                isRTL ? styles.textRight : styles.textLeft,
              ]}
            />
          </CustomButton>
        ))}
      </ScrollView>
    ) : (
      <View style={styles.emptyItem}>
        <CustomText
          text="noResults"
          customStyle={[styles.emptyText, isRTL ? styles.textRight : styles.textLeft]}
        />
      </View>
    )}
  </View>
);

export default SuggestionsPanel;
