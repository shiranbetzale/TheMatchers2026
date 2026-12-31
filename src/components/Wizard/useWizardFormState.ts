import {useCallback, useEffect, useRef, useState} from 'react';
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
  DEPENDENTS,
  getInitialEditValues,
  getNewCandidateDefaultValues,
  EditBaseline,
  getProfileId,
  getWizardValuesFromCard,
  isEmptyValue,
  resolveDependentValues,
  UserEdits,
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
  const [editBaseline, setEditBaseline] = useState<EditBaseline | null>(null);
  const userEdits = useRef<UserEdits>({edited: new Set(), cleared: new Set()});
  const savedValues = useRef<WizardFormValues | undefined>(undefined);
  const onEditBaseline = useCallback((baseline: EditBaseline) => {
    savedValues.current = baseline.values;
    userEdits.current = {edited: new Set(), cleared: new Set()};
    setEditBaseline(baseline);
  }, []);
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [submitErrorKey, setSubmitErrorKey] = useState<string | null>(null);
  const [formValues, setFormValues] = useState<WizardFormValues>(() =>
    applyCandidateRangeDefaults({
      ...(isEditMode ? getInitialEditValues() : getNewCandidateDefaultValues()),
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

  // Called for one field the person typed in, ticked or dragged.
  const updateFormValue = (id: string, value: string) => {
    userEdits.current.edited.add(id);
    if (isEmptyValue(value)) {
      userEdits.current.cleared.add(id);
    } else {
      userEdits.current.cleared.delete(id);
    }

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

  // Called for changes that set several fields. A field emptied this way was
  // reset by the form, not cleared by the person.
  const updateFormValues = (values: WizardFormValues) => {
    setFormValues(currentValues => {
      const resolved = resolveDependentValues(
        values,
        currentValues,
        savedValues.current,
      );

      // Answers brought back to their saved state are no longer edits.
      Object.entries(DEPENDENTS).forEach(([source, dependents]) => {
        const key = `${source}OptionId`;
        const saved = savedValues.current?.[key];

        if (saved && values[key] === saved && currentValues[key] !== saved) {
          dependents.forEach(id => {
            userEdits.current.edited.delete(id);
            userEdits.current.cleared.delete(id);
          });
        }
      });

      Object.entries(resolved).forEach(([id, value]) => {
        if (!isEmptyValue(value)) {
          userEdits.current.cleared.delete(id);
        }
      });

      const normalizedValues = Object.fromEntries(
        Object.entries(resolved).map(([id, value]) => [
          id,
          normalizeWizardFieldValue(id, value),
        ]),
      );

      return applyCandidateRangeDefaults(
        {
          ...currentValues,
          ...normalizedValues,
        },
        currentValues,
      );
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
    onEditBaseline,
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
    editBaseline,
    userEdits,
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
