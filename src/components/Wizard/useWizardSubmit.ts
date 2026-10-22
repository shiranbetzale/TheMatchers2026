import {AxiosError} from 'axios';
import {CommonActions, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useLanguage} from '../../utils/LanguageProvider';
import {useMessage} from '../../utils/MessageProvider';
import api from '../../services/api';
import {clearSession, getSessionRole} from '../../services/session';
import {uploadProfileImages} from '../../services/uploads';
import {RootStackParamList} from '../MainStackNavigation/MainStackNavigation.type';
import {WizardFormValues} from './Wizard.type';
import {buildProfilePayload, normalizeName} from './Wizard.helpers';

type WizardNavigationProp = NativeStackNavigationProp<RootStackParamList>;

type UseWizardSubmitArgs = {
  formValues: WizardFormValues;
  isEditMode: boolean;
  shouldRestoreToAvailable: boolean;
  isMultipleRegistration: boolean;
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

  const finishCreateFlow = async (sessionRole: string | null) => {
    if (sessionRole === 'user') {
      await clearSession();
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{name: 'Login'}],
        }),
      );
      return;
    }

    navigation.navigate('AllCardsScreen');
  };

  const finishWizard = async () => {
    if (isSubmitting) {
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
          payload.images = await uploadProfileImages(payload.images);
        } catch (uploadError) {
          const uploadAxiosError = uploadError as AxiosError<{
            error?: string;
            message?: string;
          }>;
          const messageKey =
            uploadAxiosError.response?.data?.error === 'storage_not_configured'
              ? 'errorImageStorageNotConfigured'
              : 'errorImageUpload';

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

      if (isEditMode) {
        await api.put(`/api/profiles/${targetProfileId}`, payload);
      } else {
        await api.post('/api/profiles', payload);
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
          onClose: async () => {
            await clearSession();
            navigation.dispatch(
              CommonActions.reset({
                index: 0,
                routes: [{name: 'Login'}],
              }),
            );
          },
        });
        return;
      }

      showMessage({
        type: 'success',
        message: t('saveChangesSuccess'),
      });
      navigation.navigate('AllCardsScreen');
    } catch (error) {
      const axiosError = error as AxiosError<{
        message?: string;
        field?: string;
        error?: string;
      }>;
      const serverMessage = axiosError.response?.data?.message;
      const errorField = axiosError.response?.data?.field;

      if (axiosError.response?.status === 409) {
        setSubmitErrorKey('candidateAlreadyExists');
        showMessage({type: 'error', message: t('candidateAlreadyExists')});
        return;
      }

      if (axiosError.response?.status === 400) {
        const messageKey =
          errorField === 'fullName'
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
      setSubmitErrorKey(messageKey);
      showMessage({
        type: 'error',
        message: serverMessage || t(messageKey),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return {finishWizard};
};
