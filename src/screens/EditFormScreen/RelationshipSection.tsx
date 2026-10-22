import React from 'react';
import {TextInput, View} from 'react-native';
import CustomButton from '../../components/CustomButton/CustomButton';
import CustomSelect from '../../components/CustomSelect/CustomSelect';
import CustomText from '../../components/CustomText/CustomText';
import WhiteCard from '../../components/WhiteCard/WhiteCard';
import Colors from '../../utils/Colors';
import {useLanguage} from '../../utils/LanguageProvider';
import {Option} from '../../utils/FormFields.type';
import {styles} from './EditFormScreen.style';
import {getRelationshipStatusTextKey} from './EditFormScreen.helpers';

type RelationshipSectionProps = {
  isSaving: boolean;
  formValues: Record<string, string>;
  setFormValues: React.Dispatch<
    React.SetStateAction<Record<string, string>>
  >;
  updateRelationshipStatus: (status: 'engaged' | 'married') => void;
  updateField: (id: string, value: string) => void;
  matchmakerOptions: Option[];
  isPartnerSearchFocused: boolean;
  setIsPartnerSearchFocused: (value: boolean) => void;
  filteredPartnerSuggestions: string[];
  selectPartner: (partnerName: string) => void;
};

const RelationshipSection = ({
  isSaving,
  formValues,
  setFormValues,
  updateRelationshipStatus,
  updateField,
  matchmakerOptions,
  isPartnerSearchFocused,
  setIsPartnerSearchFocused,
  filteredPartnerSuggestions,
  selectPartner,
}: RelationshipSectionProps) => {
  const {t, isRTL} = useLanguage();

  const isEngaged = formValues.isEngaged === 'true';
  const isMarried = formValues.isMarried === 'true';
  const relationshipStatus = isMarried ? 'married' : isEngaged ? 'engaged' : '';
  const relationshipStatusTextKey = getRelationshipStatusTextKey(
    relationshipStatus,
    formValues.gender,
  );
  const engagedStatusTextKey = getRelationshipStatusTextKey(
    'engaged',
    formValues.gender,
  );
  const marriedStatusTextKey = getRelationshipStatusTextKey(
    'married',
    formValues.gender,
  );
  const selectedCollaborationMatchmakerLabel =
    matchmakerOptions.find(
      option => String(option.value || '') === formValues.collaborationMatchmaker,
    )?.label || '';
  const shouldShowPartnerSearch = isEngaged || isMarried;

  return (
    <WhiteCard customStyle={styles.whiteCardContainer}>
      <View style={styles.relationshipHeader}>
        <CustomText
          text="relationshipStatus"
          customStyle={styles.relationshipTitle}
        />

        {relationshipStatus && (
          <CustomText
            text={relationshipStatusTextKey}
            customStyle={styles.relationshipBadge}
          />
        )}
      </View>

      <View
        style={[styles.statusOptions, isRTL ? styles.rowReverse : styles.row]}>
        <CustomButton
          unstyled
          activeOpacity={0.85}
          disabled={isSaving}
          onPress={() => updateRelationshipStatus('engaged')}
          style={[
            styles.statusOption,
            isEngaged && styles.statusOptionActive,
            isSaving && styles.disabledOption,
          ]}>
          <CustomText
            text={engagedStatusTextKey}
            customStyle={[
              styles.statusOptionText,
              isEngaged && styles.statusOptionTextActive,
            ]}
          />
        </CustomButton>

        <CustomButton
          unstyled
          activeOpacity={0.85}
          disabled={isSaving}
          onPress={() => updateRelationshipStatus('married')}
          style={[
            styles.statusOption,
            isMarried && styles.statusOptionActive,
            isSaving && styles.disabledOption,
          ]}>
          <CustomText
            text={marriedStatusTextKey}
            customStyle={[
              styles.statusOptionText,
              isMarried && styles.statusOptionTextActive,
            ]}
          />
        </CustomButton>
      </View>

      {shouldShowPartnerSearch && (
        <View style={styles.partnerSearchContainer}>
          <CustomSelect
            layout="column"
            text="collaborationMatchmaker"
            value={selectedCollaborationMatchmakerLabel}
            options={matchmakerOptions}
            onSelect={option =>
              setFormValues(prev => ({
                ...prev,
                collaborationMatchmaker: option?.value || '',
                partnerName: '',
                partnerProfileId: '',
                partnerOutsideApp: 'false',
              }))
            }
          />

          <CustomText
            text="partnerLink"
            customStyle={[
              styles.partnerSearchLabel,
              isRTL ? styles.textRight : styles.textLeft,
            ]}
          />

          <TextInput
            style={[
              styles.partnerSearchInput,
              isRTL ? styles.textRight : styles.textLeft,
              isSaving && styles.readOnlyInput,
            ]}
            editable={!isSaving}
            value={formValues.partnerName}
            placeholder={t('partnerSearchPlaceholder')}
            placeholderTextColor={Colors.placeholder}
            onFocus={() => setIsPartnerSearchFocused(true)}
            onChangeText={value => {
              updateField('partnerName', value);
              setIsPartnerSearchFocused(true);
            }}
          />

          {!isSaving && isPartnerSearchFocused && (
            <View style={styles.suggestionsPanel}>
              {filteredPartnerSuggestions.length > 0 ? (
                filteredPartnerSuggestions.slice(0, 5).map(partnerName => (
                  <CustomButton
                    unstyled
                    key={partnerName}
                    activeOpacity={0.82}
                    onPress={() => selectPartner(partnerName)}
                    style={styles.suggestionItem}>
                    <CustomText
                      text={partnerName}
                      customStyle={[
                        styles.suggestionText,
                        isRTL ? styles.textRight : styles.textLeft,
                      ]}
                    />
                  </CustomButton>
                ))
              ) : (
                <CustomText
                  text="noPartnerResults"
                  customStyle={[
                    styles.emptySuggestion,
                    isRTL ? styles.textRight : styles.textLeft,
                  ]}
                />
              )}
            </View>
          )}
        </View>
      )}
    </WhiteCard>
  );
};

export default RelationshipSection;
