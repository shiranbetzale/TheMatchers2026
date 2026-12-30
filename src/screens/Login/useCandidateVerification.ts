import {AxiosError} from 'axios';
import {useLanguage} from '../../utils/LanguageProvider';
import {useMessage} from '../../utils/MessageProvider';
import {sendCandidateCode, verifyCandidateCode} from '../../services/auth';
import {saveSession} from '../../services/session';
import {resetToHomeRoute} from '../../services/postLoginRoute';
import {registerForPushNotifications} from '../../services/pushNotifications';
import {startLoading, stopLoading} from '../../services/api.loader';
import {getFirebasePhoneErrorKey, getVerificationErrorKey} from './Login.helpers';
import {useLoginState} from './useLoginState';

type UseCandidateVerificationArgs = ReturnType<typeof useLoginState>;

export const useCandidateVerification = (
  state: UseCandidateVerificationArgs,
  onAuthenticated: () => void = () => undefined,
) => {
  const {t} = useLanguage();
  const {showMessage} = useMessage();
  const {
    navigation,
    isSubmitting,
    setIsSubmitting,
    setMobile,
    setPassword,
    setMatchmakerCode,
    candidateCode,
    setCandidateCode,
    setCandidateCodeModalVisible,
    pendingCandidatePhone,
    pendingMatchmakerPhone,
    setCandidateSendErrorKey,
    resendCooldown,
    setResendCooldown,
    candidateConfirmation,
    setCandidateConfirmation,
  } = state;

  // Sending failures stay inside the modal (as a translation key) so the user
  // can retry without losing the typed phone numbers.
  const handleResendCandidateCode = async () => {
    if (isSubmitting || resendCooldown > 0) {
      return;
    }

    try {
      setIsSubmitting(true);
      startLoading();

      const confirmation = await sendCandidateCode(
        pendingCandidatePhone,
        pendingMatchmakerPhone,
      );

      setCandidateConfirmation(confirmation);
      setCandidateCode('');
      setCandidateSendErrorKey('');
      setResendCooldown(30);
      showMessage({type: 'success', message: t('candidateCodeResent')});
    } catch (error) {
      setCandidateSendErrorKey(getVerificationErrorKey(error));
    } finally {
      setIsSubmitting(false);
      stopLoading();
    }
  };

  const handleVerifyCandidateCode = async () => {
    if (isSubmitting) {
      return;
    }

    const cleanCandidatePhone = pendingCandidatePhone.trim();
    const cleanMatchmakerPhone = pendingMatchmakerPhone.trim();
    const cleanCode = candidateCode.trim();

    if (!cleanCode) {
      showMessage({type: 'error', message: t('errorRequiredFields')});
      return;
    }

    try {
      setIsSubmitting(true);
      startLoading();

      const candidateAuth = candidateConfirmation
        ? await verifyCandidateCode({
            confirmation: candidateConfirmation,
            phone: cleanCandidatePhone,
            matchmakerPhone: cleanMatchmakerPhone,
            code: cleanCode,
          })
        : null;

      if (!candidateAuth) {
        showMessage({
          type: 'error',
          message: t('firebasePhoneAuthUnknownError'),
        });
        return;
      }

      await saveSession('user', {
        id: candidateAuth.user.id,
        phone: cleanCandidatePhone,
      });
      onAuthenticated();
      registerForPushNotifications();

      setMobile('');
      setPassword('');
      setMatchmakerCode('');
      setCandidateCode('');
      setCandidateConfirmation(null);
      setCandidateSendErrorKey('');
      setResendCooldown(0);
      setCandidateCodeModalVisible(false);

      // A candidate lands on "My Candidates", the same as a restored session.
      // The Wizard opens only when the candidate adds or edits a card.
      resetToHomeRoute(navigation, 'user');
    } catch (err) {
      const error = err as AxiosError<{message?: string}>;
      const firebaseErrorKey = getFirebasePhoneErrorKey(err);

      if (__DEV__) {
        console.warn('Candidate verification failed', error.response?.status);
      }

      if (firebaseErrorKey) {
        showMessage({type: 'error', message: t(firebaseErrorKey)});
      } else if (error.response?.status === 401) {
        showMessage({type: 'error', message: t('invalidCandidateCode')});
      } else if (error.response?.status === 404) {
        showMessage({type: 'error', message: t('matchmakerNotFound')});
      } else if (error.response) {
        showMessage({type: 'error', message: t('errorServer')});
      } else if (error.request) {
        showMessage({type: 'error', message: t('errorNoResponse')});
      } else {
        showMessage({type: 'error', message: t('firebasePhoneAuthUnknownError')});
      }
    } finally {
      setIsSubmitting(false);
      stopLoading();
    }
  };

  const closeCandidateCodeModal = () => {
    setCandidateCodeModalVisible(false);
    setCandidateCode('');
    setCandidateConfirmation(null);
    setCandidateSendErrorKey('');
    setResendCooldown(0);
  };

  return {
    handleResendCandidateCode,
    handleVerifyCandidateCode,
    closeCandidateCodeModal,
  };
};
