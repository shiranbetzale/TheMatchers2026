import {useEffect, useState} from 'react';
import {Keyboard} from 'react-native';
import {RouteProp, useRoute} from '@react-navigation/native';
import Step1Screen from '../../screens/Step1Screen/Step1Screen';
import Step2Screen from '../../screens/Step2Screen/Step2Screen';
import Step3Screen from '../../screens/Step3Screen/Step3Screen';
import detailsFormArray from '../../utils/DetailsFormFields';
import matchFormArray from '../../utils/MatchFormFields';
import {
  hasVisibleFieldErrors,
  isFormComplete,
  normalizeWizardFieldValue,
} from '../../utils/formCompletion';
import {RootStackParamList} from '../MainStackNavigation/MainStackNavigation.type';
import {getSessionUser} from '../../services/session';
import {Option} from '../../utils/FormFields.type';
import {WizardFormValues, WizardStep} from './Wizard.type';
import {
  applyCandidateRangeDefaults,
  clearRelationshipValues,
  getAllWizardFields,
  getInitialWizardValues,
  getNewCandidateDefaultValues,
  getProfileId,
  getWizardValuesFromCard,
  validateWizardValues,
} from './Wizard.helpers';
import {useWizardProfileSync} from './useWizardProfileSync';

type WizardRouteProp = RouteProp<RootStackParamList, 'Wizard'>;

const wizardSteps: WizardStep[] = [
  {id: 1, name: 'Step1', title: 'wizardAboutMe', comp: Step1Screen},
  {id: 2, name: 'Step2', title: 'wizardPartner', comp: Step2Screen},
  {id: 3, name: 'Step3', title: 'uploadPictures', comp: Step3Screen},
];

export const useWizardFormState = () => {
  const route = useRoute<WizardRouteProp>();
  const routeParams = route.params;
  const isEditMode = routeParams?.mode === 'edit';
  const shouldRestoreToAvailable = Boolean(routeParams?.restoreToAvailable);
  const routeEditProfileId =
    routeParams?.profileId || getProfileId(routeParams?.card);
  const [loadedEditProfileId, setLoadedEditProfileId] = useState('');
  const editProfileId = routeEditProfileId || loadedEditProfileId;
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [submitErrorKey, setSubmitErrorKey] = useState<string | null>(null);
  const [formValues, setFormValues] = useState<WizardFormValues>(() =>
    applyCandidateRangeDefaults({
      ...getInitialWizardValues(getAllWizardFields()),
      ...(routeParams?.restoreToAvailable
        ? clearRelationshipValues(getWizardValuesFromCard(routeParams?.card))
        : getWizardValuesFromCard(routeParams?.card)),
      ...(routeParams?.candidatePhone
        ? {phone: routeParams.candidatePhone}
        : {}),
      ...(routeParams?.matchmakerPhone
        ? {matcherPhone: routeParams.matchmakerPhone}
        : {}),
    }),
  );
  // The signed-in account's phone, used to prefill a new candidate's phone.
  const [accountPhone, setAccountPhone] = useState('');
  const [fieldErrors, setFieldErrors] = useState<WizardFormValues>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [profilesCache, setProfilesCache] = useState<any[]>([]);
  const [matchmakerOptions, setMatchmakerOptions] = useState<Option[]>([]);

  const currentStep =
    wizardSteps.find(step => step.id === wizardStep) ?? wizardSteps[0];

  // Every candidate starts empty. The account phone is prefilled again, as for
  // the first candidate, and the candidate may replace it.
  const resetForAnotherCandidate = () => {
    setWizardStep(1);
    setSubmitErrorKey(null);
    setFieldErrors({});
    setFormValues(
      applyCandidateRangeDefaults({
        ...getNewCandidateDefaultValues(),
        ...(accountPhone ? {phone: accountPhone} : {}),
        ...(routeParams?.matchmakerPhone
          ? {matcherPhone: routeParams.matchmakerPhone}
          : {}),
      }),
    );
  };

  useEffect(() => {
    let isMounted = true;

    getSessionUser().then(sessionUser => {
      if (isMounted) {
        setAccountPhone(String(sessionUser?.phone || '').trim());
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    setFieldErrors(validateWizardValues(formValues));
  }, [formValues]);

  const isStepComplete = (step: number) => {
    // Until the whole card has loaded, the form holds only its summary. Moving
    // on or saving from it could replace saved values with defaults.
    if (isEditMode && !loadedEditProfileId) {
      return false;
    }

    if (step === 1) {
      return (
        isFormComplete(detailsFormArray, formValues) &&
        !hasVisibleFieldErrors(detailsFormArray, formValues, fieldErrors)
      );
    }

    if (step === 2) {
      return (
        isFormComplete(matchFormArray, formValues) &&
        !hasVisibleFieldErrors(matchFormArray, formValues, fieldErrors)
      );
    }

    return step === 3;
  };

  const updateFormValue = (id: string, value: string) => {
    setFormValues(currentValues => {
      const normalizedValue = normalizeWizardFieldValue(id, value);
      const nextValues = applyCandidateRangeDefaults(
        {
          ...currentValues,
          [id]: normalizedValue,
        },
        currentValues,
      );

      return nextValues;
    });
  };

  const updateFormValues = (values: WizardFormValues) => {
    setFormValues(currentValues => {
      const normalizedValues = Object.fromEntries(
        Object.entries(values).map(([id, value]) => [
          id,
          normalizeWizardFieldValue(id, value),
        ]),
      );

      const nextValues = applyCandidateRangeDefaults(
        {
          ...currentValues,
          ...normalizedValues,
        },
        currentValues,
      );

      return nextValues;
    });
  };

  useWizardProfileSync({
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
    setProfilesCache,
    setMatchmakerOptions,
  });

  // Children can share a phone number, so the save always targets the profile
  // id the wizard was opened with. A phone match could update the wrong child.
  const resolveEditProfileIdForSave = async () => {
    if (!isEditMode) {
      return '';
    }

    return editProfileId;
  };

  const goToStep = (step: number) => {
    if (step >= 1 && step <= wizardSteps.length) {
      Keyboard.dismiss();
      setWizardStep(step);
    }
  };

  return {
    routeParams,
    isEditMode,
    shouldRestoreToAvailable,
    editProfileId,
    wizardStep,
    setWizardStep,
    submitErrorKey,
    setSubmitErrorKey,
    formValues,
    fieldErrors,
    isSubmitting,
    setIsSubmitting,
    profilesCache,
    matchmakerOptions,
    wizardSteps,
    currentStep,
    resetForAnotherCandidate,
    isStepComplete,
    updateFormValue,
    updateFormValues,
    resolveEditProfileIdForSave,
    goToStep,
  };
};
