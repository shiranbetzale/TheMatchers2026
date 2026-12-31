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
  EditBaseline,
  getAllWizardFields,
  getInitialWizardValues,
  getNewCandidateDefaultValues,
  getProfileId,
  getWizardValuesFromCard,
  getWizardValuesFromProfile,
  isEmptyValue,
  RANGE_FIELD_IDS,
} from './Wizard.helpers';

type WizardRouteParams = RouteProp<RootStackParamList, 'Wizard'>['params'];

type UseWizardProfileSyncArgs = {
  routeParams: WizardRouteParams;
  // The signed-in account's phone, empty until it has loaded.
  accountPhone: string;
  isEditMode: boolean;
  shouldRestoreToAvailable: boolean;
  routeEditProfileId: string;
  editProfileId: string;
  setWizardStep: (step: number) => void;
  setSubmitErrorKey: (key: string | null) => void;
  setFieldErrors: (errors: WizardFormValues) => void;
  setFormValues: (values: WizardFormValues) => void;
  setLoadedEditProfileId: (id: string) => void;
  onEditBaseline: (baseline: EditBaseline) => void;
  setProfilesCache: (profiles: any[]) => void;
  setMatchmakerOptions: (options: Option[]) => void;
};

export const useWizardProfileSync = ({
  routeParams,
  accountPhone,
  isEditMode,
  shouldRestoreToAvailable,
  routeEditProfileId,
  editProfileId,
  setWizardStep,
  setSubmitErrorKey,
  setFieldErrors,
  setFormValues,
  setLoadedEditProfileId,
  onEditBaseline,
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
        ...getNewCandidateDefaultValues(),
        // The account phone prefills a new candidate; Step 1 does the same on
        // first open once the saved draft has loaded.
        ...(accountPhone ? {phone: accountPhone} : {}),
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
        const loadedValues = applyCandidateRangeDefaults({
          ...getInitialWizardValues(getAllWizardFields()),
          ...(shouldRestoreToAvailable
            ? clearRelationshipValues(getWizardValuesFromProfile(profile))
            : getWizardValuesFromProfile(profile)),
        });
        onEditBaseline({
          values: loadedValues,
          storedRanges: RANGE_FIELD_IDS.filter(id => !isEmptyValue(profile[id])),
        });
        setFormValues(loadedValues);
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
        }
      } catch (error) {
        console.warn('Failed to load profiles for partner search', error);
      }
    };

    loadProfilesForPartnerSearch();

    return () => {
      isMounted = false;
    };
  }, [isEditMode]);
};
