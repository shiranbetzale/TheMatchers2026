import {useMemo, useState} from 'react';
import {useLanguage} from '../../utils/LanguageProvider';
import {useMessage} from '../../utils/MessageProvider';
import {WizardFormValues} from './Wizard.type';
import {
  getGenderKey,
  getPartnerGenderFromValues,
  getProfileId,
  getRelationshipValues,
  normalizeName,
  normalizePhone,
} from './Wizard.helpers';

type UseRelationshipDraftArgs = {
  formValues: WizardFormValues;
  updateFormValues: (values: WizardFormValues) => void;
  editProfileId: string;
  profilesCache: any[];
  cardPhone?: string;
};

export const useRelationshipDraft = ({
  formValues,
  updateFormValues,
  editProfileId,
  profilesCache,
  cardPhone,
}: UseRelationshipDraftArgs) => {
  const {t} = useLanguage();
  const {showMessage} = useMessage();
  const [isPartnerSearchFocused, setIsPartnerSearchFocused] = useState(false);
  const [isRelationshipModalOpen, setIsRelationshipModalOpen] = useState(false);
  const [relationshipDraft, setRelationshipDraft] = useState<WizardFormValues>(
    () => getRelationshipValues(formValues),
  );

  const eligiblePartnerProfiles = useMemo(() => {
    const currentProfileId = String(editProfileId || '');
    const currentPhone = normalizePhone(formValues.phone || cardPhone);
    const requiredPartnerGender = getPartnerGenderFromValues(formValues);
    const selectedMatchmakerId = String(
      relationshipDraft.collaborationMatchmaker || '',
    ).trim();

    return profilesCache.filter(profile => {
      const profileId = getProfileId(profile);
      const profilePhone = normalizePhone(profile.phone);
      const profileGender = getGenderKey(profile.gender);
      const relationshipStatus = String(profile.relationshipStatus || '');
      const assignedMatchmaker = String(profile.assignedMatchmaker || '').trim();

      return (
        profileId !== currentProfileId &&
        (!currentPhone || profilePhone !== currentPhone) &&
        Boolean(requiredPartnerGender) &&
        profileGender === requiredPartnerGender &&
        (!selectedMatchmakerId || assignedMatchmaker === selectedMatchmakerId) &&
        relationshipStatus !== 'engaged' &&
        relationshipStatus !== 'married'
      );
    });
  }, [
    editProfileId,
    formValues,
    profilesCache,
    relationshipDraft.collaborationMatchmaker,
    cardPhone,
  ]);

  const partnerSuggestions = useMemo(() => {
    return eligiblePartnerProfiles
      .map(profile => String(profile.fullName || profile.name || '').trim())
      .filter(Boolean);
  }, [eligiblePartnerProfiles]);

  const filteredPartnerSuggestions = useMemo(() => {
    const searchValue = normalizeName(relationshipDraft.partnerName);

    return partnerSuggestions.filter(partnerName => {
      if (!searchValue) {
        return true;
      }

      return normalizeName(partnerName).includes(searchValue);
    });
  }, [relationshipDraft.partnerName, partnerSuggestions]);

  const partnerProfileByName = useMemo(() => {
    return eligiblePartnerProfiles.reduce<Record<string, string>>(
      (profilesByName, profile) => {
        const name = normalizeName(profile.fullName || profile.name);
        const profileId = getProfileId(profile);

        if (name && profileId) {
          profilesByName[name] = profileId;
        }

        return profilesByName;
      },
      {},
    );
  }, [eligiblePartnerProfiles]);

  const checkPartnerOutsideApp = (
    relationshipStatus: string,
    partnerName: string,
  ) => {
    if (!relationshipStatus || !partnerName) {
      return false;
    }

    const partnerExists = profilesCache.some(
      (item: any) =>
        normalizeName(item.fullName || item.name) === normalizeName(partnerName),
    );

    return !partnerExists;
  };

  const openRelationshipModal = () => {
    setRelationshipDraft(getRelationshipValues(formValues));
    setIsPartnerSearchFocused(false);
    setIsRelationshipModalOpen(true);
  };

  const closeRelationshipModal = () => {
    setRelationshipDraft(getRelationshipValues(formValues));
    setIsPartnerSearchFocused(false);
    setIsRelationshipModalOpen(false);
  };

  const saveRelationshipDraft = () => {
    const partnerName = normalizeName(relationshipDraft.partnerName);
    const matchedProfile = profilesCache.find(
      profile => normalizeName(profile.fullName || profile.name) === partnerName,
    );
    const isEligibleProfile = matchedProfile
      ? eligiblePartnerProfiles.some(
          profile => getProfileId(profile) === getProfileId(matchedProfile),
        )
      : true;

    if (partnerName && !isEligibleProfile) {
      showMessage({
        type: 'error',
        message: t('invalidRelationshipPartner'),
      });
      return;
    }

    updateFormValues(relationshipDraft);
    setIsPartnerSearchFocused(false);
    setIsRelationshipModalOpen(false);
  };

  const updateRelationshipStatus = (status: 'engaged' | 'married') => {
    const shouldClear =
      status === 'engaged'
        ? relationshipDraft.isEngaged === 'true'
        : relationshipDraft.isMarried === 'true';

    if (shouldClear) {
      setRelationshipDraft(currentDraft => ({
        ...currentDraft,
        isEngaged: 'false',
        isMarried: 'false',
        partnerName: '',
        partnerProfileId: '',
        partnerOutsideApp: 'false',
        collaborationMatchmaker: '',
      }));
      setIsPartnerSearchFocused(false);
      return;
    }

    setRelationshipDraft(currentDraft => ({
      ...currentDraft,
      isEngaged: String(status === 'engaged'),
      isMarried: String(status === 'married'),
    }));
  };

  const selectPartner = (partnerName: string) => {
    const partnerProfileId =
      partnerProfileByName[normalizeName(partnerName)] || '';

    setRelationshipDraft(currentDraft => ({
      ...currentDraft,
      partnerName,
      partnerProfileId,
      partnerOutsideApp: 'false',
    }));
    setIsPartnerSearchFocused(false);
  };

  return {
    relationshipDraft,
    setRelationshipDraft,
    isPartnerSearchFocused,
    setIsPartnerSearchFocused,
    isRelationshipModalOpen,
    eligiblePartnerProfiles,
    filteredPartnerSuggestions,
    partnerProfileByName,
    checkPartnerOutsideApp,
    openRelationshipModal,
    closeRelationshipModal,
    saveRelationshipDraft,
    updateRelationshipStatus,
    selectPartner,
  };
};
