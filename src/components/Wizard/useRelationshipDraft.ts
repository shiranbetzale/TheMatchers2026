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
} from './Wizard.helpers';

type UseRelationshipDraftArgs = {
  formValues: WizardFormValues;
  updateFormValues: (values: WizardFormValues) => void;
  editProfileId: string;
  profilesCache: any[];
};

export const useRelationshipDraft = ({
  formValues,
  updateFormValues,
  editProfileId,
  profilesCache,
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
    const requiredPartnerGender = getPartnerGenderFromValues(formValues);
    const selectedMatchmakerId = String(
      relationshipDraft.collaborationMatchmaker || '',
    ).trim();

    return profilesCache.filter(profile => {
      const profileId = getProfileId(profile);
      const linkedId = String(profile.partnerProfileId || '');
      const linkedToCurrent =
        Boolean(linkedId) && linkedId === currentProfileId;
      const profileGender = getGenderKey(profile.gender);
      const relationshipStatus = String(profile.relationshipStatus || '');
      const assignedMatchmaker = String(
        profile.assignedMatchmaker || '',
      ).trim();

      return (
        profileId !== currentProfileId &&
        Boolean(requiredPartnerGender) &&
        profileGender === requiredPartnerGender &&
        (!selectedMatchmakerId ||
          assignedMatchmaker === selectedMatchmakerId) &&
        (linkedToCurrent ||
          (!linkedId &&
            relationshipStatus !== 'engaged' &&
            relationshipStatus !== 'married'))
      );
    });
  }, [
    editProfileId,
    formValues,
    profilesCache,
    relationshipDraft.collaborationMatchmaker,
  ]);

  // Suggestions are chosen by profile id: two candidates can share a name. Age
  // and city tell such namesakes apart.
  const partnerSuggestions = useMemo(() => {
    const named = eligiblePartnerProfiles
      .map(profile => ({
        id: getProfileId(profile),
        name: String(profile.fullName || profile.name || '').trim(),
        details: [profile.age, profile.city].filter(Boolean).join(', '),
      }))
      .filter(suggestion => suggestion.id && suggestion.name);

    return named.map(suggestion => {
      const hasNamesake = named.some(
        other =>
          other.id !== suggestion.id &&
          normalizeName(other.name) === normalizeName(suggestion.name),
      );

      return {
        ...suggestion,
        label:
          hasNamesake && suggestion.details
            ? `${suggestion.name} (${suggestion.details})`
            : suggestion.name,
      };
    });
  }, [eligiblePartnerProfiles]);

  const filteredPartnerSuggestions = useMemo(() => {
    const searchValue = normalizeName(relationshipDraft.partnerName);

    return partnerSuggestions.filter(
      suggestion =>
        !searchValue || normalizeName(suggestion.name).includes(searchValue),
    );
  }, [relationshipDraft.partnerName, partnerSuggestions]);

  // A typed name never links a profile; only choosing a suggestion does. Typing
  // the saved partner's name back keeps the saved link.
  const typePartnerName = (partnerName: string) => {
    const savedId = formValues.partnerProfileId || '';
    const isSavedPartner =
      Boolean(savedId) &&
      normalizeName(partnerName) === normalizeName(formValues.partnerName);

    setRelationshipDraft(currentDraft => ({
      ...currentDraft,
      partnerName,
      partnerProfileId: isSavedPartner ? savedId : '',
      partnerOutsideApp: String(!isSavedPartner && Boolean(partnerName.trim())),
    }));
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
    const partnerId = relationshipDraft.partnerProfileId;
    const matchedProfile = partnerId
      ? profilesCache.find(profile => getProfileId(profile) === partnerId)
      : undefined;
    const isEligibleProfile = matchedProfile
      ? eligiblePartnerProfiles.some(
          profile => getProfileId(profile) === partnerId,
        )
      : true;

    if (!isEligibleProfile) {
      showMessage({
        type: 'error',
        message: t(
          matchedProfile?.partnerProfileId &&
            String(matchedProfile.partnerProfileId) !== editProfileId
            ? 'partnerAlreadyLinked'
            : 'invalidRelationshipPartner',
        ),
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

  const selectPartner = (partnerProfileId: string) => {
    const suggestion = partnerSuggestions.find(
      item => item.id === partnerProfileId,
    );

    if (!suggestion) {
      return;
    }

    setRelationshipDraft(currentDraft => ({
      ...currentDraft,
      partnerName: suggestion.name,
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
    typePartnerName,
    openRelationshipModal,
    closeRelationshipModal,
    saveRelationshipDraft,
    updateRelationshipStatus,
    selectPartner,
  };
};
