import {useEffect} from 'react';
import {RouteProp} from '@react-navigation/native';
import {Option} from '../../utils/FormFields.type';
import api from '../../services/api';
import {RootStackParamList} from '../MainStackNavigation/MainStackNavigation.type';
import {WizardFormValues} from './Wizard.type';
import {
  applyCandidateRangeDefaults,
  buildMatchmakerOptions,
  clearRelationshipValues,
  getAllWizardFields,
  getInitialWizardValues,
  getProfileId,
  getWizardValuesFromCard,
  getWizardValuesFromProfile,
  normalizePhone,
} from './Wizard.helpers';

type WizardRouteParams = RouteProp<RootStackParamList, 'Wizard'>['params'];

type UseWizardProfileSyncArgs = {
  routeParams: WizardRouteParams;
  isEditMode: boolean;
  shouldRestoreToAvailable: boolean;
  routeEditProfileId: string;
  editProfileId: string;
  setWizardStep: (step: number) => void;
  setSubmitErrorKey: (key: string | null) => void;
  setFieldErrors: (errors: WizardFormValues) => void;
  setFormValues: (values: WizardFormValues) => void;
  setLoadedEditProfileId: (id: string) => void;
  setProfilesCache: (profiles: any[]) => void;
  setMatchmakerOptions: (options: Option[]) => void;
};

export const useWizardProfileSync = ({
  routeParams,
  isEditMode,
  shouldRestoreToAvailable,
  routeEditProfileId,
  editProfileId,
  setWizardStep,
  setSubmitErrorKey,
  setFieldErrors,
  setFormValues,
  setLoadedEditProfileId,
  setProfilesCache,
  setMatchmakerOptions,
}: UseWizardProfileSyncArgs) => {
  useEffect(() => {
    if (!routeParams?.resetToken || isEditMode) {
      return;
    }

    setWizardStep(1);
    setSubmitErrorKey(null);
    setFieldErrors({});
    setFormValues({
      ...applyCandidateRangeDefaults({
        ...getInitialWizardValues(getAllWizardFields()),
        ...(routeParams?.candidatePhone
          ? {phone: routeParams.candidatePhone}
          : {}),
        ...(routeParams?.matchmakerPhone
          ? {matcherPhone: routeParams.matchmakerPhone}
          : {}),
      }),
    });
  }, [isEditMode, routeParams?.resetToken]);

  useEffect(() => {
    if (!isEditMode) {
      return;
    }

    setLoadedEditProfileId('');
    setWizardStep(1);
    setSubmitErrorKey(null);
    setFieldErrors({});
    setFormValues(
      applyCandidateRangeDefaults({
        ...getInitialWizardValues(getAllWizardFields()),
        ...(shouldRestoreToAvailable
          ? clearRelationshipValues(getWizardValuesFromCard(routeParams?.card))
          : getWizardValuesFromCard(routeParams?.card)),
      }),
    );
  }, [
    isEditMode,
    routeParams?.card,
    routeParams?.card?.phone,
    routeEditProfileId,
    shouldRestoreToAvailable,
  ]);

  useEffect(() => {
    if (!isEditMode || !editProfileId) {
      return;
    }

    let isMounted = true;

    const loadProfileForEdit = async () => {
      try {
        const response = await api.get(`/api/profiles/${editProfileId}`);
        const profile = response.data?.profile;

        if (!isMounted || !profile) {
          return;
        }

        setLoadedEditProfileId(getProfileId(profile));
        setFormValues(
          applyCandidateRangeDefaults({
            ...getInitialWizardValues(getAllWizardFields()),
            ...(shouldRestoreToAvailable
              ? clearRelationshipValues(getWizardValuesFromProfile(profile))
              : getWizardValuesFromProfile(profile)),
          }),
        );
      } catch (error) {
        console.warn('Failed to load profile for wizard edit', error);
        if (isMounted) {
          setSubmitErrorKey('profileNotFoundForUpdate');
        }
      }
    };

    loadProfileForEdit();

    return () => {
      isMounted = false;
    };
  }, [editProfileId, isEditMode, shouldRestoreToAvailable]);

  useEffect(() => {
    if (!isEditMode) {
      return;
    }

    let isMounted = true;

    const loadProfilesForPartnerSearch = async () => {
      try {
        const [profilesResponse, matchmakersResponse] = await Promise.all([
          api.get('/api/profiles'),
          api.get('/api/users/matchmakers'),
        ]);
        const profiles = Array.isArray(profilesResponse.data?.profiles)
          ? profilesResponse.data.profiles
          : [];
        const matchmakers = Array.isArray(matchmakersResponse.data?.users)
          ? matchmakersResponse.data.users
          : [];

        if (isMounted) {
          setProfilesCache(profiles);
          setMatchmakerOptions(buildMatchmakerOptions(matchmakers, profiles));

          if (!editProfileId && routeParams?.card?.phone) {
            const matchedProfile = profiles.find(
              (profile: any) =>
                normalizePhone(profile.phone) ===
                normalizePhone(routeParams.card?.phone),
            );

            const matchedProfileId = getProfileId(matchedProfile);

            if (matchedProfileId) {
              setLoadedEditProfileId(matchedProfileId);
            }
          }
        }
      } catch (error) {
        console.warn('Failed to load profiles for partner search', error);
      }
    };

    loadProfilesForPartnerSearch();

    return () => {
      isMounted = false;
    };
  }, [editProfileId, isEditMode, routeParams?.card?.phone]);
};
