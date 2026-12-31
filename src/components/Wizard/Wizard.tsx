import React, {useEffect, useState, useRef} from 'react';
import {Pressable, View} from 'react-native';
import {
  CommonActions,
  useFocusEffect,
  useNavigation,
  useRoute,
  RouteProp,
} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {styles} from './Wizard.style';
import {WizardBtnType, WizardTxtType} from './Wizard.type';
import WizardHeader from './WizardHeader';
import HomeScreen from '../../screens/HomeScreen/HomeScreen';
import {RootStackParamList} from '../MainStackNavigation/MainStackNavigation.type';
import ErrorBanner from '../ErrorBanner/ErrorBanner';
import {useLanguage} from '../../utils/LanguageProvider';
import {useMessage} from '../../utils/MessageProvider';
import {startLoading, stopLoading} from '../../services/api.loader';
import {
  clearSession,
  getSessionRole,
  getSessionUser,
  hasAcceptedCommitment as isCommitmentSavedInSession,
  saveCommitmentAccepted,
  UserRole,
} from '../../services/session';
import LogoutSvg from '../../assets/images/logout.svg';
import {BUTTON_ICON_SIZE} from '../CustomButton/CustomButton';
import CustomButton from '../CustomButton/CustomButton';
import {getPartnerGenderFromValues} from './Wizard.helpers';
import {useWizardFormState} from './useWizardFormState';
import {useStep1DraftSync} from '../../screens/Step1Screen/useStep1DraftSync';
import {useRelationshipDraft} from './useRelationshipDraft';
import {useCandidatePermission} from './useCandidatePermission';
import {useWizardSubmit} from './useWizardSubmit';
import RelationshipModal from './RelationshipModal';
import RelationshipFloatingButton from './RelationshipFloatingButton';
import CommitmentGateModal from './CommitmentGateModal';
import RegistrationModeModal from './RegistrationModeModal';
import CheckIcon from '../CheckIcon/CheckIcon';
import CustomText from '../CustomText/CustomText';
import Colors from '../../utils/Colors';

type WizardNavigationProp = NativeStackNavigationProp<RootStackParamList>;
type WizardRouteProp = RouteProp<RootStackParamList, 'Wizard'>;

type WizardContentProps = {
  isMultipleRegistration: boolean;
};

const WizardContent = ({isMultipleRegistration}: WizardContentProps) => {
  const navigation = useNavigation<WizardNavigationProp>();
  const {t, isRTL} = useLanguage();
  const {showMessage} = useMessage();

  const [sessionRole, setSessionRole] = useState<UserRole | null>(null);
  const [sessionUserId, setSessionUserId] = useState('');
  // An account that registers a candidate confirms the candidate's permission
  // to submit their details. Required on every new card, shown inline on the
  // last step, so no separate question is asked before the wizard.
  const {
    hasCandidatePermission,
    toggleCandidatePermission,
    resetCandidatePermission,
  } = useCandidatePermission();

  useEffect(() => {
    let isMounted = true;

    Promise.all([getSessionRole(), getSessionUser()]).then(
      ([role, sessionUser]) => {
        if (isMounted) {
          setSessionRole(role);
          setSessionUserId(sessionUser?.id || '');
        }
      },
    );

    return () => {
      isMounted = false;
    };
  }, []);

  const {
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
  } = useWizardFormState();

  // Here, so answers from every step are kept, not only the first one's.
  useStep1DraftSync({
    values: formValues,
    onChangeMany: updateFormValues,
    isEnabled: !isEditMode,
    resetKey: routeParams?.resetToken,
  });

  const {
    relationshipDraft,
    setRelationshipDraft,
    isPartnerSearchFocused,
    setIsPartnerSearchFocused,
    isRelationshipModalOpen,
    typePartnerName,
    openRelationshipModal,
    closeRelationshipModal,
    saveRelationshipDraft,
    updateRelationshipStatus,
    filteredPartnerSuggestions,
    selectPartner,
  } = useRelationshipDraft({
    formValues,
    updateFormValues,
    editProfileId,
    profilesCache,
  });

  const needsCandidatePermission = !isEditMode && sessionRole === 'user';

  // A new candidate starts with an empty form and its own, unconfirmed,
  // permission. Nothing from the previous candidate is kept.
  const startAnotherCandidate = () => {
    resetCandidatePermission();
    return resetForAnotherCandidate();
  };

  const {finishWizard} = useWizardSubmit({
    formValues,
    isEditMode,
    editBaseline,
    userEdits,
    shouldRestoreToAvailable,
    isMultipleRegistration,
    needsCandidatePermission,
    hasCandidatePermission,
    resolveEditProfileIdForSave,
    isSubmitting,
    setIsSubmitting,
    setSubmitErrorKey,
    setWizardStep,
    resetForAnotherCandidate: startAnotherCandidate,
  });

  useFocusEffect(
    React.useCallback(() => {
      setWizardStep(1);
    }, [setWizardStep]),
  );

  const isEngaged = formValues.isEngaged === 'true';
  const isMarried = formValues.isMarried === 'true';
  const relationshipStatus = isMarried ? 'married' : isEngaged ? 'engaged' : '';

  // Only the candidate's own assigned matchmaker (or an admin) may open the
  // relationship/meeting-status flow — otherwise any matchmaker who opens a
  // colleague's candidate would see and could edit it.
  const canManageRelationship =
    sessionRole === 'admin' ||
    (sessionRole === 'matchmaker' &&
      Boolean(sessionUserId) &&
      String(sessionUserId) === String(formValues.assignedMatchmaker || ''));

  // A collaborating matchmaker may not change the candidate's details.
  const isCollaborator =
    isEditMode &&
    sessionRole === 'matchmaker' &&
    Boolean(sessionUserId) &&
    String(sessionUserId) !== String(formValues.assignedMatchmaker || '');

  const exitEditWithoutSaving = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }

    navigation.navigate('AllCardsScreen');
  };

  const showExitConfirmation = () => {
    showMessage({
      type: 'info',
      title: t('exitWithoutSaving'),
      message: t('exitEditWithoutSavingConfirm'),
      cancelText: t('continueEditing'),
      confirmText: t('exitWithoutSaving'),
      onConfirm: exitEditWithoutSaving,
    });
  };

  const exitAction = isEditMode ? (
    <CustomButton
      variant="secondary"
      text="exitEdit"
      accessibilityLabel={t('exitEdit')}
      customStyle={styles.formExitButton}
      customTextStyle={styles.formExitButtonText}
      icon={<LogoutSvg width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />}
      onPress={showExitConfirmation}
    />
  ) : undefined;

  const renderComp = () => {
    const SpecificStep = currentStep?.comp;
    return SpecificStep ? (
      <SpecificStep
        values={formValues}
        fieldErrors={fieldErrors}
        onChange={updateFormValue}
        onChangeMany={updateFormValues}
        headerAction={exitAction}
        isRestoring={shouldRestoreToAvailable}
        isEditMode={isEditMode}
        canCheckDuplicates={
          sessionRole === 'admin' || sessionRole === 'matchmaker'
        }
      />
    ) : null;
  };

  const btnAProps: WizardBtnType = {
    isBtnDis: wizardStep <= 1,
    btnTxt: 'previous',
    btnFunc: () => goToStep(wizardStep - 1),
  };

  const isLastStep = wizardStep === wizardSteps.length;
  const isPermissionMissing =
    isLastStep && needsCandidatePermission && !hasCandidatePermission;

  const btnBProps: WizardBtnType = {
    isBtnDis:
      isSubmitting ||
      !isStepComplete(wizardStep, {checkFields: !isCollaborator}) ||
      isPermissionMissing,
    btnTxt:
      wizardStep === wizardSteps.length
        ? isEditMode
          ? 'save'
          : 'finish'
        : 'next',
    btnFunc: () =>
      wizardStep === wizardSteps.length
        ? finishWizard()
        : goToStep(wizardStep + 1),
  };

  const txtProps: WizardTxtType = {
    text:
      currentStep?.id === 2 && getPartnerGenderFromValues(formValues)
        ? getPartnerGenderFromValues(formValues) === 'female'
          ? 'wizardPartnerFemale'
          : 'wizardPartnerMale'
        : currentStep?.title || '',
  };

  return (
    <HomeScreen
      disableScroll
      pinChildren={
        <WizardHeader
          btnAProps={btnAProps}
          btnBProps={btnBProps}
          textProps={txtProps}
          currentStep={wizardStep}
          totalSteps={wizardSteps.length}
        />
      }>
      <View style={styles.containerDynamicComp}>
        {submitErrorKey && (
          <View style={styles.errorContainer}>
            <ErrorBanner message={submitErrorKey} />
          </View>
        )}
        <RelationshipModal
          isEditMode={isEditMode}
          isRelationshipModalOpen={isRelationshipModalOpen}
          onClose={closeRelationshipModal}
          isSubmitting={isSubmitting}
          gender={formValues.gender}
          relationshipDraft={relationshipDraft}
          setRelationshipDraft={setRelationshipDraft}
          updateRelationshipStatus={updateRelationshipStatus}
          matchmakerOptions={matchmakerOptions}
          isPartnerSearchFocused={isPartnerSearchFocused}
          setIsPartnerSearchFocused={setIsPartnerSearchFocused}
          typePartnerName={typePartnerName}
          filteredPartnerSuggestions={filteredPartnerSuggestions}
          selectPartner={selectPartner}
          saveRelationshipDraft={saveRelationshipDraft}
        />
        {renderComp()}
        {isLastStep && needsCandidatePermission ? (
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{checked: hasCandidatePermission}}
            onPress={toggleCandidatePermission}
            style={[
              styles.permissionConsent,
              isRTL ? styles.rowReverse : styles.row,
            ]}>
            <View style={styles.permissionCheckbox}>
              {hasCandidatePermission ? (
                <CheckIcon color={Colors.goldDark} size={18} />
              ) : null}
            </View>
            <CustomText
              text="candidatePermissionConfirm"
              customStyle={[
                styles.permissionConsentText,
                isRTL ? styles.textRight : styles.textLeft,
              ]}
            />
          </Pressable>
        ) : null}
      </View>
      <RelationshipFloatingButton
        isEditMode={isEditMode}
        canManage={canManageRelationship}
        shouldRestoreToAvailable={shouldRestoreToAvailable}
        relationshipStatus={relationshipStatus}
        onPress={openRelationshipModal}
      />
    </HomeScreen>
  );
};

const Wizard = () => {
  const navigation = useNavigation<WizardNavigationProp>();
  const route = useRoute<WizardRouteProp>();
  const [isCheckingAccess, setIsCheckingAccess] = useState(true);
  const [requiresCommitment, setRequiresCommitment] = useState(false);
  const [sessionRole, setSessionRole] = useState<UserRole | null>(null);
  const [hasAcceptedCommitment, setHasAcceptedCommitment] = useState(false);
  const [registrationMode, setRegistrationMode] = useState<
    'single' | 'multiple' | null
  >(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const isEditMode = route.params?.mode === 'edit';

  // This screen stays mounted between visits. Each navigation to it brings new
  // params, and each edit visit starts a fresh form that loads the card again.
  const visit = useRef({params: route.params, count: 0});
  if (visit.current.params !== route.params) {
    visit.current = {params: route.params, count: visit.current.count + 1};
  }

  useEffect(() => {
    let isMounted = true;

    Promise.all([getSessionRole(), isCommitmentSavedInSession()])
      .then(([role, isAccepted]) => {
        if (isMounted) {
          setSessionRole(role);
          setRequiresCommitment(role === 'user');
          setHasAcceptedCommitment(isAccepted);
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsCheckingAccess(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(
    () => navigation.addListener('blur', () => setRegistrationMode(null)),
    [navigation],
  );

  const declineCommitment = async () => {
    if (isLeaving) {
      return;
    }

    setIsLeaving(true);
    startLoading();
    try {
      await clearSession();
    } finally {
      stopLoading();
    }
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{name: 'Login'}],
      }),
    );
  };

  if (isCheckingAccess) {
    return <View style={styles.commitmentGateScreen} />;
  }

  if (requiresCommitment && !hasAcceptedCommitment) {
    return (
      <CommitmentGateModal
        isLeaving={isLeaving}
        onAccept={async () => {
          await saveCommitmentAccepted();
          setHasAcceptedCommitment(true);
        }}
        onDecline={declineCommitment}
      />
    );
  }

  // A parent adding a child from its children list has already chosen to
  // add one, so the single-or-multiple question is not asked again.
  if (
    sessionRole === 'user' &&
    !isEditMode &&
    !registrationMode &&
    !route.params?.fromChildrenList
  ) {
    return (
      <RegistrationModeModal
        onSelectSingle={() => setRegistrationMode('single')}
        onSelectMultiple={() => setRegistrationMode('multiple')}
      />
    );
  }

  return (
    <WizardContent
      key={isEditMode ? `edit-${visit.current.count}` : 'create'}
      isMultipleRegistration={registrationMode === 'multiple'}
    />
  );
};

export default Wizard;
