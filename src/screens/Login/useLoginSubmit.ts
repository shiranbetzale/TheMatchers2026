import {AxiosError} from 'axios';
import {CommonActions} from '@react-navigation/native';
import {Platform} from 'react-native';
import {useLanguage} from '../../utils/LanguageProvider';
import {useMessage} from '../../utils/MessageProvider';
import {loginWithPassword, sendCandidateCode} from '../../services/auth';
import {registerForPushNotifications} from '../../services/pushNotifications';
import {startLoading, stopLoading} from '../../services/api.loader';
import {getFirebasePhoneErrorKey, showCandidateAuthError} from './Login.helpers';
import {useLoginState} from './useLoginState';

type UseLoginSubmitArgs = ReturnType<typeof useLoginState>;

export const useLoginSubmit = (state: UseLoginSubmitArgs) => {
  const {t} = useLanguage();
  const {showMessage} = useMessage();
  const {
    navigation,
    isSubmitting,
    setIsSubmitting,
    mobile,
    setMobile,
    password,
    setPassword,
    matchmakerCode,
    setMatchmakerCode,
    isMatchmakerLogin,
    setPendingCandidatePhone,
    setPendingMatchmakerPhone,
    setCandidateConfirmation,
    setIsCandidateFallbackCode,
    setResendCooldown,
    setCandidateCode,
    setCandidateCodeModalVisible,
  } = state;

  const handleLoginApp = async () => {
    if (isSubmitting) {
      return;
    }

    const cleanMobile = mobile.trim();
    const cleanPassword = password.trim();
    const cleanMatchmakerCode = matchmakerCode.trim();

    const requiredSecret = isMatchmakerLogin
      ? cleanPassword
      : cleanMatchmakerCode;

    if (!cleanMobile || !requiredSecret) {
      showMessage({type: 'error', message: t('errorRequiredFields')});
      return;
    }

    if (!/^05\d{8}$/.test(cleanMobile)) {
      showMessage({type: 'error', message: t('invalidPhone')});
      return;
    }

    if (!isMatchmakerLogin && !/^05\d{8}$/.test(cleanMatchmakerCode)) {
      showMessage({type: 'error', message: t('invalidPhone')});
      return;
    }

    try {
      setIsSubmitting(true);
      startLoading();

      let hasBackendSession = false;

      if (isMatchmakerLogin) {
        await loginWithPassword(cleanMobile, cleanPassword);
        hasBackendSession = true;
      } else {
        try {
          const confirmation = await sendCandidateCode(
            cleanMobile,
            cleanMatchmakerCode,
          );
          setPendingCandidatePhone(cleanMobile);
          setPendingMatchmakerPhone(cleanMatchmakerCode);
          setCandidateConfirmation(confirmation);
          setIsCandidateFallbackCode(false);
          setResendCooldown(30);
          setCandidateCode('');
          setCandidateCodeModalVisible(true);
        } catch (firebaseError) {
          const firebaseErrorKey = getFirebasePhoneErrorKey(firebaseError);

          if (!firebaseErrorKey || (firebaseError as AxiosError).response) {
            throw firebaseError;
          }

          if (__DEV__) {
            console.warn(
              'Firebase candidate SMS failed, opening fallback code flow',
              firebaseError,
            );
          }

          setPendingCandidatePhone(cleanMobile);
          setPendingMatchmakerPhone(cleanMatchmakerCode);
          setCandidateConfirmation(null);
          setIsCandidateFallbackCode(true);
          setCandidateCode('');
          setCandidateCodeModalVisible(true);
          showMessage({
            type: 'error',
            message: t(firebaseErrorKey),
          });
        }
        return;
      }

      if (hasBackendSession) {
        registerForPushNotifications().then(pushResult => {
          if (!__DEV__) {
            return;
          }

          const platformLabel = Platform.OS;

          const message = pushResult.ok
            ? `FCM token created (${platformLabel})`
            : pushResult.reason === 'permission_denied'
              ? `Notifications permission denied on ${platformLabel}`
              : pushResult.reason === 'token_missing'
                ? `No FCM token on ${platformLabel}`
                : `Push registration failed on ${platformLabel}${
                    pushResult.details ? `\n${pushResult.details}` : ''
                  }`;

          console.log('Push Debug', message);
        });
      } else if (__DEV__) {
        console.warn(
          'Skipping push registration because no backend session exists',
        );
      }

      setMobile('');
      setPassword('');
      setMatchmakerCode('');

      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [
            {
              name: 'MainScreen',
            },
          ],
        }),
      );
    } catch (err) {
      const error = err as AxiosError<{message?: string}>;
      const isCandidateLoginAttempt =
        !isMatchmakerLogin || Boolean(cleanMatchmakerCode);

      if (__DEV__) {
        console.warn('Login failed', error);
      }

      showCandidateAuthError(
        error,
        err,
        isCandidateLoginAttempt,
        t,
        showMessage,
      );
    } finally {
      setIsSubmitting(false);
      stopLoading();
    }
  };

  return {handleLoginApp};
};
