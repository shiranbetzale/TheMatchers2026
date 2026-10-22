import {AxiosError} from 'axios';
import {CommonActions} from '@react-navigation/native';
import {useLanguage} from '../../utils/LanguageProvider';
import {useMessage} from '../../utils/MessageProvider';
import {
  sendCandidateCode,
  verifyCandidateCode,
  verifyCandidateFallbackCode,
} from '../../services/auth';
import {saveSession} from '../../services/session';
import {registerForPushNotifications} from '../../services/pushNotifications';
import {startLoading, stopLoading} from '../../services/api.loader';
import {getFirebasePhoneErrorKey, getFirebasePhoneFallbackMessage} from './Login.helpers';
import {useLoginState} from './useLoginState';

type UseCandidateVerificationArgs = ReturnType<typeof useLoginState>;

export const useCandidateVerification = (state: UseCandidateVerificationArgs) => {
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
    isCandidateFallbackCode,
    setIsCandidateFallbackCode,
    resendCooldown,
    setResendCooldown,
    candidateConfirmation,
    setCandidateConfirmation,
  } = state;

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
      setResendCooldown(30);
      showMessage({type: 'success', message: t('candidateCodeResent')});
    } catch (error) {
      const firebaseErrorKey = getFirebasePhoneErrorKey(error);

      showMessage({
        type: 'error',
        message: t(firebaseErrorKey || 'firebasePhoneAuthUnknownError'),
      });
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
        : isCandidateFallbackCode
          ? await verifyCandidateFallbackCode({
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
      registerForPushNotifications();

      setMobile('');
      setPassword('');
      setMatchmakerCode('');
      setCandidateCode('');
      setCandidateConfirmation(null);
      setIsCandidateFallbackCode(false);
      setResendCooldown(0);
      setCandidateCodeModalVisible(false);

      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [
            {
              name: 'Wizard',
              params: {
                resetToken: Date.now(),
                mode: 'create',
                candidatePhone: cleanCandidatePhone,
                matchmakerPhone: cleanMatchmakerPhone,
              },
            },
          ],
        }),
      );
    } catch (err) {
      const error = err as AxiosError<{message?: string}>;
      const firebaseErrorKey = getFirebasePhoneErrorKey(err);
      const firebaseFallbackMessage = getFirebasePhoneFallbackMessage(err);

      if (__DEV__) {
        console.warn('Candidate verification failed', error);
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
        showMessage({
          type: 'error',
          message:
            firebaseFallbackMessage || t('firebasePhoneAuthUnknownError'),
        });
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
    setIsCandidateFallbackCode(false);
    setResendCooldown(0);
  };

  return {
    handleResendCandidateCode,
    handleVerifyCandidateCode,
    closeCandidateCodeModal,
  };
};
