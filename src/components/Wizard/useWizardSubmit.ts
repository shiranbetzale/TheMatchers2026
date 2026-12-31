import {AxiosError} from 'axios';
import {CommonActions, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useLanguage} from '../../utils/LanguageProvider';
import {useMessage} from '../../utils/MessageProvider';
import api from '../../services/api';
import {endSession, getSessionRole} from '../../services/session';
import {clearCandidateWizardDraft} from '../../services/wizardDraft';
import {
  getImageUploadErrorKey,
  uploadProfileImages,
} from '../../services/uploads';
import {RootStackParamList} from '../MainStackNavigation/MainStackNavigation.type';
import {WizardFormValues} from './Wizard.type';
import {buildProfilePayload, normalizeName} from './Wizard.helpers';
import {isChildrenCountApplicable} from '../../utils/MatchFormFields/childrenCount';

type WizardNavigationProp = NativeStackNavigationProp<RootStackParamList>;

type UseWizardSubmitArgs = {
  formValues: WizardFormValues;
  isEditMode: boolean;
  shouldRestoreToAvailable: boolean;
  isMultipleRegistration: boolean;
  // True for an account holder creating a new candidate card: the candidate's
  // permission must be confirmed before the card is saved.
  needsCandidatePermission: boolean;
  hasCandidatePermission: boolean;
  partnerProfileByName: Record<string, string>;
  checkPartnerOutsideApp: (
    relationshipStatus: string,
    partnerName: string,
  ) => boolean;
  resolveEditProfileIdForSave: () => Promise<string>;
  isSubmitting: boolean;
  setIsSubmitting: (value: boolean) => void;
  setSubmitErrorKey: (key: string | null) => void;
  setWizardStep: (step: number) => void;
  resetForAnotherCandidate: () => void;
};

export const useWizardSubmit = ({
  formValues,
  isEditMode,
  shouldRestoreToAvailable,
  isMultipleRegistration,
  needsCandidatePermission,
  hasCandidatePermission,
  partnerProfileByName,
  checkPartnerOutsideApp,
  resolveEditProfileIdForSave,
  isSubmitting,
  setIsSubmitting,
  setSubmitErrorKey,
  setWizardStep,
  resetForAnotherCandidate,
}: UseWizardSubmitArgs) => {
  const navigation = useNavigation<WizardNavigationProp>();
  const {t} = useLanguage();
  const {showMessage} = useMessage();

  // An account holder goes back to its children list after saving, and stays signed in.
  const returnParentToChildren = () => {
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{name: 'ChildrenScreen'}],
      }),
    );
  };

  const finishCreateFlow = async (sessionRole: string | null) => {
    if (sessionRole === 'user') {
      returnParentToChildren();
      return;
    }

    navigation.navigate('AllCardsScreen');
  };

  const finishWizard = async () => {
    if (isSubmitting) {
      return;
    }

    if (needsCandidatePermission && !hasCandidatePermission) {
      setSubmitErrorKey('candidatePermissionRequired');
      showMessage({type: 'error', message: t('candidatePermissionRequired')});
      return;
    }

    setIsSubmitting(true);

    try {
      const currentRelationshipStatus =
        formValues.isMarried === 'true'
          ? 'married'
          : formValues.isEngaged === 'true'
            ? 'engaged'
            : '';
      const currentPartnerName = String(formValues.partnerName || '').trim();

      if (isEditMode && currentRelationshipStatus && !currentPartnerName) {
        setSubmitErrorKey('partnerRequired');
        showMessage({type: 'error', message: t('partnerRequired')});
        return;
      }

      const payload = buildProfilePayload(formValues);

      const targetProfileId = isEditMode
        ? await resolveEditProfileIdForSave()
        : '';

      if (isEditMode && !targetProfileId) {
        setSubmitErrorKey('profileNotFoundForUpdate');
        showMessage({type: 'error', message: t('profileNotFoundForUpdate')});
        return;
      }

      const payloadFullName = String(
        payload.fullName || payload.name || '',
      ).trim();
      const payloadPhone = String(payload.phone || '').trim();

      if (!payloadFullName || !payloadPhone) {
        const messageKey = !payloadFullName
          ? 'candidateNameRequired'
          : 'candidatePhoneRequired';
        setSubmitErrorKey(messageKey);
        showMessage({type: 'error', message: t(messageKey)});
        setWizardStep(1);
        return;
      }

      if (Array.isArray(payload.images) && payload.images.length) {
        try {
          payload.images = await uploadProfileImages(
            payload.images,
            targetProfileId || undefined,
          );
        } catch (uploadError) {
          const messageKey = getImageUploadErrorKey(uploadError);

          setSubmitErrorKey(messageKey);
          showMessage({type: 'error', message: t(messageKey)});
          setWizardStep(3);
          return;
        }
      }

      if (isEditMode && currentRelationshipStatus) {
        const matchedPartnerProfileId =
          partnerProfileByName[normalizeName(currentPartnerName)] || '';

        payload.partnerProfileId = matchedPartnerProfileId || undefined;
        payload.partnerOutsideApp = checkPartnerOutsideApp(
          currentRelationshipStatus,
          currentPartnerName,
        );
      }

      if (isEditMode && shouldRestoreToAvailable) {
        payload.status = 'active';
        payload.relationshipStatus = '';
        payload.archivedReason = '';
        payload.partnerName = '';
        payload.partnerProfileId = undefined;
        payload.partnerOutsideApp = false;
      }

      // An update keeps every field it does not mention, so a count that no
      // longer applies is cleared explicitly. The key is present only when the
      // card had a count.
      if (
        isEditMode &&
        formValues.matchCountOfChildren !== undefined &&
        // An empty status means it was not loaded or was reset by the form,
        // and the stored statuses stay, so the count stays with them.
        Boolean(formValues.matchStatus) &&
        !isChildrenCountApplicable(formValues)
      ) {
        payload.matchCountOfChildren = '';
      }

      if (isEditMode) {
        await api.put(`/api/profiles/${targetProfileId}`, payload);
      } else {
        if (needsCandidatePermission) {
          // Sent for this candidate only; the server checks it on every create.
          payload.candidatePermissionConfirmed = true;
        }
        await api.post('/api/profiles', payload);
        // The saved card is no longer a draft; the next card starts empty.
        await clearCandidateWizardDraft().catch(() => undefined);
      }

      setSubmitErrorKey(null);
      const sessionRole = await getSessionRole();

      if (!isEditMode && isMultipleRegistration) {
        showMessage({
          type: 'success',
          title: t('candidateRegistrationSuccessTitle'),
          message: t('candidateRegistrationSuccessMessage'),
          autoDismissMs: false,
          confirmText: t('registerAnotherCandidate'),
          cancelText: t('finishRegistration'),
          onConfirm: resetForAnotherCandidate,
          onCancel: () => finishCreateFlow(sessionRole),
          onClose: () => finishCreateFlow(sessionRole),
        });
        return;
      }

      if (!isEditMode && sessionRole === 'user') {
        showMessage({
          type: 'success',
          message: t('candidateDetailsSavedSuccess'),
          autoDismissMs: false,
          onClose: returnParentToChildren,
        });
        return;
      }

      showMessage({
        type: 'success',
        message: t('saveChangesSuccess'),
      });

      if (sessionRole === 'user') {
        returnParentToChildren();
        return;
      }

      navigation.navigate('AllCardsScreen');
    } catch (error) {
      const axiosError = error as AxiosError<{
        message?: string;
        field?: string;
        error?: string;
      }>;
      const serverMessage = axiosError.response?.data?.message;
      const errorField = axiosError.response?.data?.field;

      const errorCode = axiosError.response?.data?.error;
      const status = axiosError.response?.status;

      // The session no longer names a valid matchmaker link (or has expired).
      // Nothing is created without it: the user signs in again.
      // A 401 ends the session but keeps the encrypted drafts, so the same
      // account can continue after signing in again.
      if (status === 401 || errorCode === 'matchmaker_link_required') {
        await endSession();
        setSubmitErrorKey('sessionReauthRequired');
        showMessage({type: 'error', message: t('sessionReauthRequired')});
        navigation.dispatch(
          CommonActions.reset({index: 0, routes: [{name: 'Login'}]}),
        );
        return;
      }

      // Temporary server or storage failure: the session and the draft stay.
      if (status === 503) {
        setSubmitErrorKey('temporarilyUnavailable');
        showMessage({type: 'error', message: t('temporarilyUnavailable')});
        return;
      }

      if (errorCode === 'partner_sync_required') {
        setSubmitErrorKey('partnerSyncRequired');
        showMessage({type: 'error', message: t('partnerSyncRequired')});
        return;
      }

      if (errorCode === 'partner_forbidden') {
        setSubmitErrorKey('partnerForbidden');
        showMessage({type: 'error', message: t('partnerForbidden')});
        return;
      }

      if (status === 409) {
        setSubmitErrorKey('candidateAlreadyExists');
        showMessage({type: 'error', message: t('candidateAlreadyExists')});
        return;
      }

      if (axiosError.response?.status === 400) {
        const messageKey =
          axiosError.response?.data?.error === 'candidate_permission_required'
            ? 'candidatePermissionRequired'
            : errorField === 'fullName'
              ? 'candidateNameRequired'
              : errorField === 'phone'
                ? 'candidatePhoneRequired'
                : 'errorRequiredFields';
        setSubmitErrorKey(messageKey);
        showMessage({type: 'error', message: t(messageKey)});
        setWizardStep(1);
        return;
      }

      if (axiosError.response?.status === 403) {
        setSubmitErrorKey('errorProfileCreateDenied');
        showMessage({type: 'error', message: t('errorProfileCreateDenied')});
        return;
      }

      if (isEditMode && axiosError.response?.status === 404) {
        setSubmitErrorKey('profileNotFoundForUpdate');
        showMessage({type: 'error', message: t('profileNotFoundForUpdate')});
        return;
      }

      const messageKey = isEditMode ? 'saveChangesError' : 'errorServer';
      // A 5xx message is server-side detail: the app shows its own text.
      const shownServerMessage = (status ?? 0) >= 500 ? undefined : serverMessage;
      setSubmitErrorKey(messageKey);
      showMessage({
        type: 'error',
        message: shownServerMessage || t(messageKey),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return {finishWizard};
};
