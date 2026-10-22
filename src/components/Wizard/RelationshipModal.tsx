import React from 'react';
import {TextInput, View} from 'react-native';
import CustomButton from '../CustomButton/CustomButton';
import CustomModal from '../CustomModal/CustomModal';
import CustomSelect from '../CustomSelect/CustomSelect';
import CustomText from '../CustomText/CustomText';
import Colors from '../../utils/Colors';
import {useLanguage} from '../../utils/LanguageProvider';
import {Option} from '../../utils/FormFields.type';
import {styles} from './Wizard.style';
import {WizardFormValues} from './Wizard.type';
import {getRelationshipStatusTextKey, normalizeName} from './Wizard.helpers';

type RelationshipModalProps = {
  isEditMode: boolean;
  isRelationshipModalOpen: boolean;
  onClose: () => void;
  isSubmitting: boolean;
  gender?: string;
  relationshipDraft: WizardFormValues;
  setRelationshipDraft: React.Dispatch<React.SetStateAction<WizardFormValues>>;
  updateRelationshipStatus: (status: 'engaged' | 'married') => void;
  matchmakerOptions: Option[];
  isPartnerSearchFocused: boolean;
  setIsPartnerSearchFocused: (value: boolean) => void;
  partnerProfileByName: Record<string, string>;
  checkPartnerOutsideApp: (
    relationshipStatus: string,
    partnerName: string,
  ) => boolean;
  filteredPartnerSuggestions: string[];
  selectPartner: (partnerName: string) => void;
  saveRelationshipDraft: () => void;
};

const RelationshipModal = ({
  isEditMode,
  isRelationshipModalOpen,
  onClose,
  isSubmitting,
  gender,
  relationshipDraft,
  setRelationshipDraft,
  updateRelationshipStatus,
  matchmakerOptions,
  isPartnerSearchFocused,
  setIsPartnerSearchFocused,
  partnerProfileByName,
  checkPartnerOutsideApp,
  filteredPartnerSuggestions,
  selectPartner,
  saveRelationshipDraft,
}: RelationshipModalProps) => {
  const {t, isRTL} = useLanguage();

  if (!isEditMode) {
    return null;
  }

  const isDraftEngaged = relationshipDraft.isEngaged === 'true';
  const isDraftMarried = relationshipDraft.isMarried === 'true';
  const draftRelationshipStatus = isDraftMarried
    ? 'married'
    : isDraftEngaged
      ? 'engaged'
      : '';
  const engagedStatusTextKey = getRelationshipStatusTextKey('engaged', gender);
  const marriedStatusTextKey = getRelationshipStatusTextKey('married', gender);
  const selectedCollaborationMatchmakerLabel =
    matchmakerOptions.find(
      option =>
        String(option.value || '') === relationshipDraft.collaborationMatchmaker,
    )?.label || '';
  const shouldShowPartnerSearch = Boolean(draftRelationshipStatus);

  return (
    <CustomModal
      visible={isRelationshipModalOpen}
      onClose={onClose}
      closeOnBackdropPress
      showCloseButton
      overlayStyle={styles.relationshipOverlay}
      contentStyle={styles.relationshipModal}
      headerStyle={styles.relationshipHeader}
      title="relationshipStatus"
      titleContainerStyle={styles.relationshipTitleBlock}
      titleStyle={[
        styles.relationshipTitle,
        isRTL ? styles.textRight : styles.textLeft,
      ]}
      closeButtonStyle={styles.relationshipCloseButton}>
      <View
        style={[styles.statusOptions, isRTL ? styles.rowReverse : styles.row]}>
        {[
          {
            value: 'engaged' as const,
            text: engagedStatusTextKey,
            selected: isDraftEngaged,
          },
          {
            value: 'married' as const,
            text: marriedStatusTextKey,
            selected: isDraftMarried,
          },
        ].map(option => (
          <CustomButton
            unstyled
            key={option.value}
            activeOpacity={0.85}
            isDisabled={isSubmitting}
            onPress={() => updateRelationshipStatus(option.value)}
            text={option.text}
            customStyle={[
              styles.statusOption,
              option.selected && styles.statusOptionActive,
            ]}
            customTextStyle={[
              styles.statusOptionText,
              option.selected && styles.statusOptionTextActive,
            ]}
          />
        ))}
      </View>

      {shouldShowPartnerSearch ? (
        <View style={styles.partnerSearchContainer}>
          <CustomSelect
            layout="column"
            text="collaborationMatchmaker"
            value={selectedCollaborationMatchmakerLabel}
            options={matchmakerOptions}
            onSelect={option =>
              setRelationshipDraft(currentDraft => ({
                ...currentDraft,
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
              isSubmitting && styles.readOnlyInput,
            ]}
            editable={!isSubmitting}
            value={String(relationshipDraft.partnerName || '')}
            placeholder={t('partnerSearchPlaceholder')}
            placeholderTextColor={Colors.placeholder}
            onFocus={() => setIsPartnerSearchFocused(true)}
            onChangeText={value => {
              const matchedPartnerProfileId =
                partnerProfileByName[normalizeName(value)] || '';

              setRelationshipDraft(currentDraft => ({
                ...currentDraft,
                partnerName: value,
                partnerProfileId: matchedPartnerProfileId,
                partnerOutsideApp: String(
                  checkPartnerOutsideApp(draftRelationshipStatus, value.trim()),
                ),
              }));
              setIsPartnerSearchFocused(true);
            }}
          />

          {!isSubmitting && isPartnerSearchFocused ? (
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
          ) : null}
        </View>
      ) : null}

      <View
        style={[
          styles.relationshipActions,
          isRTL ? styles.rowReverse : styles.row,
        ]}>
        <CustomButton
          unstyled
          activeOpacity={0.85}
          isDisabled={isSubmitting}
          text="cancel"
          customStyle={[styles.relationshipActionButton, styles.cancelButton]}
          customTextStyle={styles.relationshipActionText}
          onPress={onClose}
        />

        <CustomButton
          unstyled
          activeOpacity={0.85}
          isDisabled={isSubmitting}
          text="save"
          customStyle={[styles.relationshipActionButton, styles.saveButton]}
          customTextStyle={[
            styles.relationshipActionText,
            styles.saveButtonText,
          ]}
          onPress={saveRelationshipDraft}
        />
      </View>
    </CustomModal>
  );
};

export default RelationshipModal;
