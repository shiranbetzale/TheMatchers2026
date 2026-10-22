import {useEffect, useMemo, useState} from 'react';
import {RouteProp, useRoute} from '@react-navigation/native';
import {RootStackParamList} from '../../components/MainStackNavigation/MainStackNavigation.type';
import {Option} from '../../utils/FormFields.type';
import api from '../../services/api';
import {calculateAge, formatHebrewDate} from '../../utils/generalFunction';
import {
  buildMatchmakerOptions,
  getProfileId,
  normalizeName,
  normalizePhone,
} from './EditFormScreen.helpers';
import {getInitialFormValues, getProfileFormValues} from './EditFormScreen.formValues';

type EditFormRouteProp = RouteProp<RootStackParamList, 'EditFormScreen'>;

export const useEditFormState = () => {
  const route = useRoute<EditFormRouteProp>();
  const card = route.params?.card;

  const [isSaving, setIsSaving] = useState(false);
  const [loadedProfileId, setLoadedProfileId] = useState('');
  const [isPartnerSearchFocused, setIsPartnerSearchFocused] = useState(false);
  const [profilesCache, setProfilesCache] = useState<any[]>([]);
  const [matchmakerOptions, setMatchmakerOptions] = useState<Option[]>([]);
  const [formValues, setFormValues] = useState<Record<string, string>>(() =>
    getInitialFormValues(card),
  );

  useEffect(() => {
    setFormValues(getInitialFormValues(card));
  }, [card]);

  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      try {
        const [profilesResponse, matchmakersResponse] = await Promise.all([
          api.get<{profiles: Record<string, unknown>[]}>('/api/profiles'),
          api.get<{users: Record<string, unknown>[]}>(
            '/api/users/matchmakers',
          ),
        ]);
        const profiles = Array.isArray(profilesResponse.data?.profiles)
          ? profilesResponse.data.profiles
          : [];
        const matchmakers = Array.isArray(matchmakersResponse.data?.users)
          ? matchmakersResponse.data.users
          : [];

        let profile: Record<string, unknown> | undefined;

        const cardProfileId = getProfileId(card);

        if (cardProfileId) {
          profile = profiles.find(
            (item: any) =>
              String(item._id || item.id || '') === String(cardProfileId),
          );
        } else if (card?.phone) {
          profile = profiles.find(
            (item: any) =>
              normalizePhone(item.phone) === normalizePhone(card.phone),
          );
        }

        if (!isMounted) {
          return;
        }

        setProfilesCache(profiles);
        setMatchmakerOptions(buildMatchmakerOptions(matchmakers, profiles));

        if (profile) {
          setLoadedProfileId(getProfileId(profile));
          setFormValues(prev => ({
            ...prev,
            ...getProfileFormValues(profile),
          }));
        }
      } catch (error) {
        console.warn('Failed to load profile for edit', error);
      }
    };

    fetchProfile();

    return () => {
      isMounted = false;
    };
  }, [card]);

  const updateField = (id: string, value: string) => {
    setFormValues(prev => ({
      ...prev,
      [id]: value,
    }));
  };

  const updateBirthDate = (date: Date) => {
    setFormValues(prev => ({
      ...prev,
      birthDate: date.toISOString(),
      birthDateHe: formatHebrewDate(date),
      age: String(calculateAge(date)),
    }));
  };

  const updateRelationshipStatus = (status: 'engaged' | 'married') => {
    const shouldClear =
      status === 'engaged'
        ? formValues.isEngaged === 'true'
        : formValues.isMarried === 'true';

    if (shouldClear) {
      updateField('isEngaged', 'false');
      updateField('isMarried', 'false');
      updateField('partnerName', '');
      updateField('partnerOutsideApp', 'false');
      updateField('collaborationMatchmaker', '');
      return;
    }

    updateField('isEngaged', String(status === 'engaged'));
    updateField('isMarried', String(status === 'married'));
  };

  const resolveProfileId = () => {
    const cardProfileId = getProfileId(card);

    if (cardProfileId) {
      return cardProfileId;
    }

    if (loadedProfileId) {
      return loadedProfileId;
    }

    if (!card?.phone) {
      return '';
    }

    const matched = profilesCache.find(
      (item: any) => normalizePhone(item.phone) === normalizePhone(card.phone),
    );

    return String(matched?._id || matched?.id || '');
  };

  const partnerSuggestions = useMemo(() => {
    const currentProfileId = String(card?.profileId || '');
    const currentPhone = normalizePhone(card?.phone);
    const selectedMatchmakerId = String(
      formValues.collaborationMatchmaker || '',
    ).trim();

    return profilesCache
      .filter(profile => {
        const profileId = String(profile._id || profile.id || '');
        const phone = normalizePhone(profile.phone);
        const relationshipStatus = String(profile.relationshipStatus || '');
        const assignedMatchmaker = String(
          profile.assignedMatchmaker || '',
        ).trim();

        return (
          profileId !== currentProfileId &&
          phone !== currentPhone &&
          (!selectedMatchmakerId ||
            assignedMatchmaker === selectedMatchmakerId) &&
          relationshipStatus !== 'engaged' &&
          relationshipStatus !== 'married'
        );
      })
      .map(profile => String(profile.fullName || profile.name || '').trim())
      .filter(Boolean);
  }, [
    card?.phone,
    card?.profileId,
    formValues.collaborationMatchmaker,
    profilesCache,
  ]);

  const partnerProfileByName = useMemo(
    () =>
      profilesCache.reduce<Record<string, string>>((profilesByName, profile) => {
        const name = normalizeName(profile.fullName || profile.name);
        const profileId = String(profile._id || profile.id || '');

        if (name && profileId) {
          profilesByName[name] = profileId;
        }

        return profilesByName;
      }, {}),
    [profilesCache],
  );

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

  const selectPartner = (partnerName: string) => {
    updateField('partnerName', partnerName);
    setIsPartnerSearchFocused(false);
  };

  return {
    card,
    isSaving,
    setIsSaving,
    isPartnerSearchFocused,
    setIsPartnerSearchFocused,
    profilesCache,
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
    filteredPartnerSuggestions: partnerSuggestions.filter(partnerName => {
      const searchValue = normalizeName(formValues.partnerName);

      if (!searchValue) {
        return true;
      }

      return normalizeName(partnerName).includes(searchValue);
    }),
  };
};
