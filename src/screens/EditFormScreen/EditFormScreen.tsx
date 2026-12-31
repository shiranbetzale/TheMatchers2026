import React from 'react';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';

import CustomHeader from '../../components/CustomHeader/CustomHeader';
import SaveSvg from '../../assets/images/save.svg';
import HomeScreen from '../HomeScreen/HomeScreen';
import {RootStackParamList} from '../../components/MainStackNavigation/MainStackNavigation.type';
import {useLanguage} from '../../utils/LanguageProvider';
import {useMessage} from '../../utils/MessageProvider';
import api from '../../services/api';
import {useEditFormState} from './useEditFormState';
import RelationshipSection from './RelationshipSection';
import DetailsFieldsList from './DetailsFieldsList';
import {
  denormalizeGender,
  denormalizeStatus,
  normalizeName,
  safeNumber,
} from './EditFormScreen.helpers';
import {
  applyNameToPayload,
  composeFullName,
  isLegacyNameUntouched,
} from '../../utils/personName';

type EditFormNavigationProp = NativeStackNavigationProp<RootStackParamList>;

const EditFormScreen = () => {
  const navigation = useNavigation<EditFormNavigationProp>();
  const {t} = useLanguage();
  const {showMessage} = useMessage();

  const {
    isSaving,
    setIsSaving,
    isPartnerSearchFocused,
    setIsPartnerSearchFocused,
    matchmakerOptions,
    formValues,
    setFormValues,
    updateField,
    updateBirthDate,
    updateRelationshipStatus,
    resolveProfileId,
    partnerProfileByName,
    checkPartnerOutsideApp,
    selectPartner,
    filteredPartnerSuggestions,
  } = useEditFormState();

  const handleSave = async () => {
    if (isSaving) {
      return;
    }

    try {
      setIsSaving(true);

      const profileId = resolveProfileId();

      if (!profileId) {
        showMessage({type: 'error', message: t('profileNotFoundForUpdate')});
        return;
      }

      const relationshipStatus =
        formValues.isMarried === 'true'
          ? 'married'
          : formValues.isEngaged === 'true'
            ? 'engaged'
            : '';

      const partnerName = String(formValues.partnerName || '').trim();

      if (
        !composeFullName(formValues.firstName, formValues.lastName) &&
        !isLegacyNameUntouched(formValues)
      ) {
        showMessage({type: 'error', message: t('errorRequiredFields')});
        return;
      }

      if (relationshipStatus && !partnerName) {
        showMessage({type: 'error', message: t('partnerRequired')});
        return;
      }

      const partnerOutsideApp = checkPartnerOutsideApp(
        relationshipStatus,
        partnerName,
      );
      const partnerProfileId =
        partnerProfileByName[normalizeName(partnerName)] || undefined;

      const payload: Record<string, unknown> = {
        ...formValues,
        fullName: formValues.fullName || '',
        gender: denormalizeGender(formValues.gender),
        status: denormalizeStatus(formValues.status),
        maritalStatus: denormalizeStatus(formValues.status),
        countOfChildren: safeNumber(formValues.countOfChildren),
        age: safeNumber(formValues.age),
        relationshipStatus: relationshipStatus || undefined,
        partnerName: partnerName || '',
        partnerProfileId,
        partnerOutsideApp,
        collaborationMatchmaker: formValues.collaborationMatchmaker || undefined,
      };

      applyNameToPayload(payload, formValues);

      Object.keys(payload).forEach(key => {
        if (key.endsWith('OptionId')) {
          delete payload[key];
        }
      });

      delete payload.isEngaged;
      delete payload.isMarried;

      await api.put(`/api/profiles/${profileId}`, payload);

      showMessage({type: 'success', message: t('saveChangesSuccess')});

      if (navigation.canGoBack()) {
        navigation.goBack();
        return;
      }

      navigation.navigate('MainScreen');
    } catch (error) {
      console.warn('Failed to save profile edit', error);
      const status = (error as any)?.response?.status;
      const messageKey =
        status === 403
          ? 'errorProfileAccessDenied'
          : status === 404
            ? 'profileNotFoundForUpdate'
            : 'saveChangesError';

      showMessage({type: 'error', message: t(messageKey)});
    } finally {
      setIsSaving(false);
    }
  };

  const headerBtns = [{comp: <SaveSvg />, onPress: handleSave}];

  return (
    <HomeScreen pinChildren={<CustomHeader headerBtns={headerBtns} />}>
      <RelationshipSection
        isSaving={isSaving}
        formValues={formValues}
        setFormValues={setFormValues}
        updateRelationshipStatus={updateRelationshipStatus}
        updateField={updateField}
        matchmakerOptions={matchmakerOptions}
        isPartnerSearchFocused={isPartnerSearchFocused}
        setIsPartnerSearchFocused={setIsPartnerSearchFocused}
        filteredPartnerSuggestions={filteredPartnerSuggestions}
        selectPartner={selectPartner}
      />
      <DetailsFieldsList
        isSaving={isSaving}
        formValues={formValues}
        setFormValues={setFormValues}
        updateField={updateField}
        updateBirthDate={updateBirthDate}
      />
    </HomeScreen>
  );
};

export default EditFormScreen;
